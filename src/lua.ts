import { blankRange, LineIndex } from "./text.js";

/** Returns the level of a long bracket (`[[` = 0, `[==[` = 2) starting at `pos`, or -1. */
function longBracketLevel(src: string, pos: number): number {
  if (src[pos] !== "[") return -1;
  let level = 0;
  while (src[pos + 1 + level] === "=") level++;
  return src[pos + 1 + level] === "[" ? level : -1;
}

function longBracketEnd(src: string, from: number, level: number): number {
  const close = "]" + "=".repeat(level) + "]";
  const idx = src.indexOf(close, from);
  return idx < 0 ? src.length : idx + close.length;
}

/**
 * Replaces comments and string literals with spaces while keeping every line
 * break, so offsets and line numbers in the result match the original file.
 */
export function stripLua(src: string, options: { keepStrings?: boolean } = {}): string {
  const out = src.split("");
  const n = src.length;
  let i = 0;
  while (i < n) {
    const c = src[i];
    if (c === "-" && src[i + 1] === "-") {
      const level = longBracketLevel(src, i + 2);
      const end = level >= 0 ? longBracketEnd(src, i + 4 + level, level) : nextLineBreak(src, i);
      blankRange(out, i, end);
      i = end;
      continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < n && src[j] !== c && src[j] !== "\n") {
        if (src[j] === "\\") j++;
        j++;
      }
      j = Math.min(j + 1, n);
      if (!options.keepStrings) blankRange(out, i, j);
      i = j;
      continue;
    }
    if (c === "[") {
      const level = longBracketLevel(src, i);
      if (level >= 0) {
        const end = longBracketEnd(src, i + level + 2, level);
        if (!options.keepStrings) blankRange(out, i, end);
        i = end;
        continue;
      }
    }
    i++;
  }
  return out.join("");
}

function nextLineBreak(src: string, from: number): number {
  const idx = src.indexOf("\n", from);
  return idx < 0 ? src.length : idx;
}

const KEYWORDS = new Set([
  "and", "break", "do", "else", "elseif", "end", "false", "for", "function", "goto", "if",
  "in", "local", "nil", "not", "or", "repeat", "return", "then", "true", "until", "while",
]);

export interface LuaLocation {
  line: number;
  column: number;
}

export interface LuaCall extends LuaLocation {
  name: string;
}

export interface LuaFacts {
  /** Names declared with `local` anywhere in the file (file-level approximation). */
  localNames: Set<string>;
  /** Functions defined as locals: `local function x` / `local x = function`. */
  localDefs: Map<string, LuaLocation>;
  /** Functions assigned to globals. */
  globalDefs: Map<string, LuaLocation>;
  /** Plain calls `name(...)`, excluding method and field calls. */
  calls: LuaCall[];
  /** References to the client-only `localPlayer` variable that are not locals. */
  localPlayerUses: LuaLocation[];
}

const LOCAL_FUNCTION = /\blocal\s+function\s+([A-Za-z_]\w*)/g;
const LOCAL_NAMES = /\blocal\s+(?!function\b)([A-Za-z_]\w*(?:\s*(?:<\s*\w+\s*>)?\s*,\s*[A-Za-z_]\w*)*)/g;
const LOCAL_FUNCTION_VALUE = /\blocal\s+([A-Za-z_]\w*)\s*=\s*function\b/g;
const GLOBAL_FUNCTION = /(?<![\w.:])(?<!local\s+)function\s+([A-Za-z_]\w*)\s*\(/g;
const GLOBAL_ASSIGN = /(?<![\w.:])(?<!local\s+)([A-Za-z_]\w*)\s*=(?!=)/g;
const G_ASSIGN = /(?<![\w.:])_G\s*(?:\.\s*([A-Za-z_]\w*)|\[\s*["']([A-Za-z_]\w*)["']\s*\])\s*=(?!=)/g;
const CALL = /(?<![\w.:])(?<!function\s+)([A-Za-z_]\w*)\s*\(/g;
const LOCAL_PLAYER = /(?<![\w.:])localPlayer\b/g;

export function analyzeLua(src: string): LuaFacts {
  const code = stripLua(src);
  const lines = new LineIndex(code);
  const pos = (offset: number) => lines.position(offset);

  const localNames = new Set<string>();
  const localDefs = new Map<string, LuaLocation>();
  const globalDefs = new Map<string, LuaLocation>();

  for (const m of code.matchAll(LOCAL_FUNCTION)) {
    localNames.add(m[1]);
    if (!localDefs.has(m[1])) localDefs.set(m[1], pos(m.index!));
  }
  for (const m of code.matchAll(LOCAL_NAMES)) {
    for (const name of m[1].split(",")) {
      localNames.add(name.replace(/<\s*\w+\s*>/, "").trim());
    }
  }
  for (const m of code.matchAll(LOCAL_FUNCTION_VALUE)) {
    if (!localDefs.has(m[1])) localDefs.set(m[1], pos(m.index!));
  }

  const addGlobal = (name: string, offset: number) => {
    if (localNames.has(name)) {
      // `local helper` followed by `function helper()` assigns the local.
      if (!localDefs.has(name)) localDefs.set(name, pos(offset));
      return;
    }
    if (!globalDefs.has(name)) globalDefs.set(name, pos(offset));
  };
  for (const m of code.matchAll(GLOBAL_FUNCTION)) addGlobal(m[1], m.index!);
  // Any global assignment may hold a function: `exportName = internalFn`.
  for (const m of code.matchAll(GLOBAL_ASSIGN)) {
    if (!KEYWORDS.has(m[1])) addGlobal(m[1], m.index!);
  }
  // `_G["name"] = ...` needs the string contents, so scan with comments removed only.
  const withStrings = stripLua(src, { keepStrings: true });
  for (const m of withStrings.matchAll(G_ASSIGN)) {
    const name = m[1] ?? m[2];
    if (!globalDefs.has(name)) globalDefs.set(name, pos(m.index!));
  }

  const calls: LuaCall[] = [];
  for (const m of code.matchAll(CALL)) {
    if (KEYWORDS.has(m[1])) continue;
    calls.push({ name: m[1], ...pos(m.index!) });
  }

  let localPlayerUses: LuaLocation[] = [];
  if (!localNames.has("localPlayer")) {
    for (const m of code.matchAll(LOCAL_PLAYER)) {
      // A file that assigns `localPlayer = ...` itself defines it; trust it.
      if (/^\s*=(?!=)/.test(code.slice(m.index! + "localPlayer".length))) {
        localPlayerUses = [];
        break;
      }
      localPlayerUses.push(pos(m.index!));
    }
  }

  return { localNames, localDefs, globalDefs, calls, localPlayerUses };
}
