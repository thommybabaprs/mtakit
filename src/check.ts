import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join, relative } from "node:path";
import { type Config, isIgnored } from "./config.js";
import { CLIENT_ONLY, SERVER_ONLY, SHARED_BUILTINS } from "./functions.js";
import { analyzeLua, type LuaFacts } from "./lua.js";
import type { Diagnostic } from "./rules.js";
import { globToRegExp, isGlob, toPosix } from "./text.js";
import { scanXml, type XmlElement } from "./xml.js";

type Side = "server" | "client" | "shared";
const SIDES: ReadonlySet<string> = new Set(["server", "client", "shared"]);
const SRC_TAGS: ReadonlySet<string> = new Set(["script", "file", "map", "config", "html"]);
const MIN_VERSION = /^\d+\.\d+\.\d+(-\d+\.\d+(\.\d+)?)?$/;

interface Location {
  line?: number;
  column?: number;
}

interface ScriptRef {
  /** Path relative to the resource, as it exists on disk. */
  path: string;
  side: Side;
}

type Resolution =
  | { status: "ok"; paths: string[] }
  | { status: "case"; paths: string[] }
  | { status: "missing" };

export interface CheckContext {
  cwd: string;
  config: Config;
}

/** Runs every rule against one resource folder. */
export function checkResource(resourceDir: string, ctx: CheckContext): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const resource = basename(resourceDir);
  const rel = (abs: string) => toPosix(relative(ctx.cwd, abs)) || ".";
  const metaPath = join(resourceDir, "meta.xml");
  const metaRel = rel(metaPath);

  const report = (rule: string, file: string, loc: Location, message: string) => {
    const setting = ctx.config.rules[rule];
    if (!setting || setting === "off") return;
    if (isIgnored(ctx.config, file)) return;
    diagnostics.push({ rule, severity: setting, message, file, line: loc.line, column: loc.column, resource });
  };

  let source: string;
  try {
    source = readFileSync(metaPath, "utf8");
  } catch (err) {
    report("meta/invalid-xml", metaRel, {}, `Could not read meta.xml: ${(err as Error).message}`);
    return diagnostics;
  }

  const scan = scanXml(source);
  for (const e of scan.errors) report("meta/invalid-xml", metaRel, e, e.message);
  if (scan.errors.length > 0) return diagnostics;
  if (scan.root !== "meta") {
    report("meta/invalid-xml", metaRel, { line: 1, column: 1 }, `The root element must be <meta>, found <${scan.root}>.`);
    return diagnostics;
  }

  const files = new ResourceFiles(resourceDir);
  const children = scan.elements.filter((e) => e.depth === 1);
  const referenced = new Set<string>();
  const scripts: ScriptRef[] = [];
  const seen = new Map<string, number>();

  for (const el of children) {
    if (SRC_TAGS.has(el.name)) {
      checkSrcEntry(el);
    } else if (el.name === "min_mta_version") {
      for (const side of ["server", "client"]) {
        const value = el.attrs[side];
        if (value !== undefined && !MIN_VERSION.test(value.trim())) {
          report("meta/invalid-min-version", metaRel, el, `min_mta_version ${side}="${value}" is not a valid version. Use a form like 1.6.0 or 1.6.0-9.22204.`);
        }
      }
    }
  }

  function checkSrcEntry(el: XmlElement) {
    const src = el.attrs.src;
    if (src === undefined || src.trim() === "") {
      report("meta/missing-src", metaRel, el, `<${el.name}> has no src attribute.`);
      return;
    }
    if (src.startsWith(":")) return; // Refers to another resource; out of scope.

    let side: Side | undefined;
    if (el.name === "script") {
      const type = (el.attrs.type ?? "server").trim().toLowerCase();
      if (SIDES.has(type)) side = type as Side;
      else report("meta/invalid-script-type", metaRel, el, `Script "${src}" has type="${el.attrs.type}". Use server, client or shared.`);
    }

    const normalized = normalizeSrc(src);
    if (normalized === undefined) {
      report("meta/path-outside-resource", metaRel, el, `"${src}" points outside the resource folder.`);
      return;
    }

    const key = `${el.name}:${side ?? ""}:${normalized.toLowerCase()}`;
    const firstLine = seen.get(key);
    if (firstLine !== undefined) {
      report("meta/duplicate-entry", metaRel, el, `"${src}" is already listed on line ${firstLine}.`);
    } else {
      seen.set(key, el.line);
    }

    const resolved = files.resolve(normalized);
    if (resolved.status === "missing") {
      report("meta/file-not-found", metaRel, el, isGlob(normalized) ? `No file matches "${src}".` : `File "${src}" does not exist.`);
      return;
    }
    if (resolved.status === "case") {
      const actual = resolved.paths.length === 1 ? `"${resolved.paths[0]}"` : `${resolved.paths.length} files`;
      report("meta/case-mismatch", metaRel, el, `"${src}" matches ${actual} on disk only when letter case is ignored. Linux servers will not find it.`);
    }
    for (const path of resolved.paths) {
      referenced.add(path.toLowerCase());
      if (side) scripts.push({ path, side });
    }
  }

  // Pass 1: analyze every script and collect definitions per side.
  const facts = new Map<string, LuaFacts>();
  const globals = { server: new Set<string>(), client: new Set<string>() };
  const locals = { server: new Set<string>(), client: new Set<string>() };
  for (const script of scripts) {
    if (!facts.has(script.path)) {
      try {
        facts.set(script.path, analyzeLua(readFileSync(join(resourceDir, script.path), "utf8")));
      } catch {
        continue;
      }
    }
    const f = facts.get(script.path)!;
    for (const side of sidesOf(script.side)) {
      for (const name of f.globalDefs.keys()) globals[side].add(name);
      for (const name of f.localDefs.keys()) locals[side].add(name);
    }
  }

  // Pass 2: side-specific checks.
  const checked = new Set<string>();
  for (const script of scripts) {
    const f = facts.get(script.path);
    const id = `${script.side}:${script.path}`;
    if (!f || script.side === "shared" || checked.has(id)) continue;
    checked.add(id);
    const file = rel(join(resourceDir, script.path));
    const forbidden = script.side === "client" ? SERVER_ONLY : CLIENT_ONLY;
    const rule = script.side === "client" ? "lua/server-function-in-client" : "lua/client-function-in-server";
    const other = script.side === "client" ? "server" : "client";
    for (const call of f.calls) {
      if (!forbidden.has(call.name) || globals[script.side].has(call.name) || f.localNames.has(call.name)) continue;
      report(rule, file, call, `${call.name} is ${other}-only and is nil in this ${script.side} script.`);
    }
    if (script.side === "server") {
      for (const use of f.localPlayerUses) {
        report("lua/localplayer-in-server", file, use, "localPlayer only exists on the client. Pass the player as an argument or use the event's client/source.");
      }
    }
  }

  // Exports.
  for (const el of children) {
    if (el.name !== "export") continue;
    const fn = el.attrs.function?.trim();
    if (!fn) {
      report("meta/export-not-found", metaRel, el, "<export> has no function attribute.");
      continue;
    }
    const type = (el.attrs.type ?? "server").trim().toLowerCase();
    if (!SIDES.has(type)) continue;
    for (const side of sidesOf(type as Side)) {
      if (globals[side].has(fn) || isBuiltin(fn, side)) continue;
      if (locals[side].has(fn)) {
        report("meta/export-local-function", metaRel, el, `Exported function "${fn}" is local in the ${side} scripts. Remove "local" so other resources can call it.`);
      } else {
        report("meta/export-not-found", metaRel, el, `Exported function "${fn}" is not defined in any ${side} script. If it is an MTA built-in, please report a false positive.`);
      }
    }
  }

  // Map editor definitions (edf:definition) load the .lua files beside them.
  const edf = children.find((e) => e.name === "info")?.attrs["edf:definition"];
  const edfDir = edf ? normalizeSrc(edf)?.split("/").slice(0, -1).join("/") : undefined;
  if (edfDir !== undefined) {
    for (const path of files.list()) {
      if (path.split("/").slice(0, -1).join("/").toLowerCase() === edfDir.toLowerCase()) referenced.add(path.toLowerCase());
    }
  }

  // Lua files that meta.xml never loads.
  for (const path of files.list()) {
    if (!path.toLowerCase().endsWith(".lua") || referenced.has(path.toLowerCase())) continue;
    report("meta/unreferenced-script", rel(join(resourceDir, path)), {}, `"${path}" is not listed in meta.xml, so MTA never loads it.`);
  }

  return diagnostics.sort(compareDiagnostics);
}

function isBuiltin(name: string, side: "server" | "client"): boolean {
  return SHARED_BUILTINS.has(name) || (side === "server" ? SERVER_ONLY : CLIENT_ONLY).has(name);
}

function sidesOf(side: Side): Array<"server" | "client"> {
  return side === "shared" ? ["server", "client"] : [side];
}

/** Normalizes a meta.xml src to a resource-relative posix path, or undefined if it escapes. */
function normalizeSrc(src: string): string | undefined {
  const posix = toPosix(src.trim());
  if (posix.startsWith("/") || /^[A-Za-z]:/.test(posix)) return undefined;
  const parts: string[] = [];
  for (const seg of posix.split("/")) {
    if (seg === "" || seg === ".") continue;
    if (seg === "..") {
      if (parts.length === 0) return undefined;
      parts.pop();
    } else {
      parts.push(seg);
    }
  }
  return parts.join("/");
}

function compareDiagnostics(a: Diagnostic, b: Diagnostic): number {
  return a.file.localeCompare(b.file) || (a.line ?? 0) - (b.line ?? 0) || (a.column ?? 0) - (b.column ?? 0);
}

/** Case-aware view of the files inside one resource. */
class ResourceFiles {
  private readonly dirs = new Map<string, string[] | null>();
  private all?: string[];

  constructor(private readonly root: string) {}

  private entries(relDir: string): string[] | null {
    if (!this.dirs.has(relDir)) {
      try {
        this.dirs.set(relDir, readdirSync(join(this.root, relDir)));
      } catch {
        this.dirs.set(relDir, null);
      }
    }
    return this.dirs.get(relDir)!;
  }

  resolve(path: string): Resolution {
    if (isGlob(path)) {
      const exact = globToRegExp(path);
      const loose = new RegExp(exact.source, "i");
      const hits = this.list().filter((f) => exact.test(f));
      if (hits.length > 0) return { status: "ok", paths: hits };
      const looseHits = this.list().filter((f) => loose.test(f));
      if (looseHits.length > 0) return { status: "case", paths: looseHits };
      // A name such as "img[1].png" may be literal rather than a pattern.
      return path.includes("[") ? this.resolveLiteral(path) : { status: "missing" };
    }
    return this.resolveLiteral(path);
  }

  private resolveLiteral(path: string): Resolution {

    const actual: string[] = [];
    let mismatch = false;
    for (const seg of path.split("/")) {
      const list = this.entries(actual.join("/"));
      if (!list) return { status: "missing" };
      if (list.includes(seg)) {
        actual.push(seg);
        continue;
      }
      const match = list.find((e) => e.toLowerCase() === seg.toLowerCase());
      if (!match) return { status: "missing" };
      mismatch = true;
      actual.push(match);
    }
    const full = actual.join("/");
    try {
      if (!statSync(join(this.root, full)).isFile()) return { status: "missing" };
    } catch {
      return { status: "missing" };
    }
    return { status: mismatch ? "case" : "ok", paths: [full] };
  }

  /** Every file in the resource, excluding hidden folders, node_modules and nested resources. */
  list(): string[] {
    if (this.all) return this.all;
    const out: string[] = [];
    const walk = (relDir: string) => {
      for (const name of this.entries(relDir) ?? []) {
        const relPath = relDir ? `${relDir}/${name}` : name;
        const abs = join(this.root, relPath);
        let stat;
        try {
          stat = statSync(abs);
        } catch {
          continue;
        }
        if (stat.isDirectory()) {
          if (name.startsWith(".") || name === "node_modules" || existsSync(join(abs, "meta.xml"))) continue;
          walk(relPath);
        } else {
          out.push(relPath);
        }
      }
    };
    walk("");
    this.all = out.sort();
    return out;
  }
}

