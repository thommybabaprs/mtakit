import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../dist/cli.js", import.meta.url));
const fixtures = fileURLToPath(new URL("./fixtures/", import.meta.url));
const run = (...args) =>
  spawnSync(process.execPath, [cli, ...args], { cwd: fixtures, encoding: "utf8", env: { ...process.env, NO_COLOR: "1" } });

test("exit code 0 for a clean resource", () => {
  const r = run("check", "good");
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /No problems found in 1 resource/);
});

test("exit code 1 and readable output for problems", () => {
  const r = run("check", "bad");
  assert.equal(r.status, 1);
  assert.match(r.stdout, /bad\/server\.lua/);
  assert.match(r.stdout, /lua\/client-function-in-server/);
});

test("github format emits workflow commands", () => {
  const r = run("check", "bad", "--format", "github");
  assert.match(r.stdout, /^::error file=bad\/server\.lua,line=6,col=5,title=mtakit lua\/client-function-in-server::/m);
  assert.match(r.stdout, /^::warning file=bad\/unused\.lua,title=/m);
});

test("json format is parseable", () => {
  const r = run("check", "bad", "-f", "json");
  const data = JSON.parse(r.stdout);
  assert.equal(data.resources, 1);
  assert.equal(data.errors + data.warnings, data.diagnostics.length);
});

test("--quiet hides warnings", () => {
  const out = run("check", "bad", "-q").stdout;
  assert.ok(!/\swarning\s/.test(out));
  assert.match(out, /0 warnings/);
});

test("--max-warnings fails when warnings exceed the limit", () => {
  assert.equal(run("check", "good", "--max-warnings", "0").status, 0);
  assert.equal(run("check", "warn-only", "--max-warnings", "0").status, 1);
  assert.equal(run("check", "warn-only").status, 0);
  assert.equal(run("check", "good", "--max-warnings", "-1").status, 2);
});

test("usage errors exit with 2", () => {
  assert.equal(run("check", "nope").status, 2);
  assert.equal(run("frobnicate").status, 2);
  assert.equal(run("check", "good", "--format", "xml").status, 2);
});

test("rules and version commands work", () => {
  assert.match(run("rules").stdout, /meta\/case-mismatch/);
  assert.match(run("--version").stdout, /^\d+\.\d+\.\d+/);
});
