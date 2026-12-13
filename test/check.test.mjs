import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { check, defaultConfig, RULES } from "../dist/index.js";

const fixtures = fileURLToPath(new URL("./fixtures/", import.meta.url));
const run = (name, config) => check([name], { cwd: fixtures, config });
const rulesOf = (result) => result.diagnostics.map((d) => d.rule);

test("a correct resource has no findings", () => {
  const result = run("good");
  assert.equal(result.resources.length, 1);
  assert.deepEqual(result.diagnostics, []);
});

test("the bad resource triggers every rule", () => {
  const found = new Set(rulesOf(run("bad")));
  const expected = RULES.map((r) => r.id).filter((id) => id !== "meta/invalid-xml");
  for (const id of expected) assert.ok(found.has(id), `expected ${id} to fire`);
});

test("findings carry file, line and column", () => {
  const d = run("bad").diagnostics.find((x) => x.rule === "lua/client-function-in-server");
  assert.equal(d.file, "bad/server.lua");
  assert.equal(d.line, 6);
  assert.equal(d.column, 5);
  assert.equal(d.severity, "error");
  assert.equal(d.resource, "bad");
});

test("case mismatch still analyzes the script it found", () => {
  const result = run("bad");
  assert.ok(result.diagnostics.some((d) => d.rule === "lua/server-function-in-client" && d.file === "bad/client/gui.lua"));
});

test("invalid XML stops further checks", () => {
  const result = run("broken");
  assert.deepEqual(rulesOf(result), ["meta/invalid-xml"]);
  assert.equal(result.diagnostics[0].line, 3);
});

test("rules can be turned off or downgraded", () => {
  const config = defaultConfig();
  config.rules["meta/unreferenced-script"] = "off";
  config.rules["meta/file-not-found"] = "warning";
  const result = run("bad", config);
  assert.ok(!rulesOf(result).includes("meta/unreferenced-script"));
  assert.equal(result.diagnostics.find((d) => d.rule === "meta/file-not-found").severity, "warning");
});

test("discovery walks category folders and skips nested resources", () => {
  const root = mkdtempSync(join(tmpdir(), "mtakit-"));
  try {
    const res = join(root, "[gameplay]", "race");
    mkdirSync(join(res, "inner"), { recursive: true });
    writeFileSync(join(res, "meta.xml"), '<meta><script src="s.lua" /></meta>');
    writeFileSync(join(res, "s.lua"), "");
    writeFileSync(join(res, "inner", "meta.xml"), "<meta></meta>");
    writeFileSync(join(res, "inner", "x.lua"), "");
    const result = check(["."], { cwd: root });
    assert.equal(result.resources.length, 1);
    assert.deepEqual(result.diagnostics, []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("wildcards in src match files and report when nothing matches", () => {
  const root = mkdtempSync(join(tmpdir(), "mtakit-"));
  try {
    mkdirSync(join(root, "client", "ui"), { recursive: true });
    writeFileSync(join(root, "client", "ui", "a.lua"), "");
    writeFileSync(
      join(root, "meta.xml"),
      '<meta><script src="client/**/*.lua" type="client"/><file src="img/*.png"/></meta>',
    );
    const result = check(["."], { cwd: root });
    assert.deepEqual(rulesOf(result), ["meta/file-not-found"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
