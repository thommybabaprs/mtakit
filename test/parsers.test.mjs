import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzeLua, scanXml, stripLua } from "../dist/index.js";

test("stripLua blanks comments and strings but keeps line breaks", () => {
  const src = 'a("x") -- c\n--[==[ long\n ]==] b = [[s\ns]] .. \'q\\\'\'';
  const out = stripLua(src);
  assert.equal(out.length, src.length);
  assert.equal(out.split("\n").length, src.split("\n").length);
  assert.ok(!/[xcqs]|long/.test(out.replace(/\s/g, "").replace("a", "").replace("b", "")));
  assert.match(out, /^a\(\s+\)/);
});

test("analyzeLua separates global and local definitions", () => {
  const f = analyzeLua(`
local function helper() end
local cached
function cached() end
function publicFn() end
other = function() end
_G["dynamic"] = function() end
_G.viaField = print
function Obj.method() end
function Obj:method2() end
`);
  assert.deepEqual([...f.globalDefs.keys()].sort(), ["dynamic", "other", "publicFn", "viaField"]);
  assert.ok(f.localDefs.has("helper"));
  assert.ok(f.localDefs.has("cached"), "function assigned to a declared local is local");
});

test("analyzeLua finds plain calls only", () => {
  const f = analyzeLua(`
dxDrawText("a")
obj.dxDrawRectangle()
obj:guiCreateWindow()
function dxDrawLine() end
if (x) then end
-- dbQuery()
local s = "dbExec()"
`);
  assert.deepEqual(f.calls.map((c) => c.name), ["dxDrawText"]);
  assert.equal(f.calls[0].line, 2);
});

test("localPlayer uses respect locals and assignments", () => {
  assert.equal(analyzeLua("print(localPlayer)").localPlayerUses.length, 1);
  assert.equal(analyzeLua("local localPlayer = p\nprint(localPlayer)").localPlayerUses.length, 0);
  assert.equal(analyzeLua("localPlayer = getRandomPlayer()\nprint(localPlayer)").localPlayerUses.length, 0);
  assert.equal(analyzeLua("print(self.localPlayer)").localPlayerUses.length, 0);
});

test("scanXml reports positions, depth and decoded attributes", () => {
  const scan = scanXml('<?xml version="1.0"?>\n<meta>\n  <!-- <bad -->\n  <info name="A &amp; B" />\n</meta>');
  assert.deepEqual(scan.errors, []);
  assert.equal(scan.root, "meta");
  const info = scan.elements.find((e) => e.name === "info");
  assert.equal(info.attrs.name, "A & B");
  assert.equal(info.line, 4);
  assert.equal(info.column, 3);
  assert.equal(info.depth, 1);
});

test("scanXml catches malformed documents", () => {
  assert.match(scanXml("<meta><a></b></meta>").errors[0].message, /Expected <\/a>/);
  assert.match(scanXml("<meta>").errors[0].message, /never closed/);
  assert.match(scanXml("<meta><x a=1/></meta>").errors[0].message, /Malformed tag/);
  assert.match(scanXml("<meta/><meta/>").errors[0].message, /one root/);
  assert.match(scanXml("<meta><!-- open").errors[0].message, /Unclosed comment/);
  assert.match(scanXml("").errors[0].message, /no XML element/);
});
