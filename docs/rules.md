# Rules

Every rule can be set to `"off"`, `"warning"` or `"error"` in `.mtakitrc.json`.

## meta/invalid-xml

`meta.xml` must be well-formed XML with a single `<meta>` root. MTA refuses to load a
resource whose `meta.xml` it cannot parse, so mtakit stops checking that resource here.

```xml
<meta>
    <script src="main.lua" type="server">   <!-- never closed -->
</meta>
```

## meta/missing-src

`<script>`, `<file>`, `<map>`, `<config>` and `<html>` need a `src` attribute.

## meta/file-not-found

The file in `src` does not exist, or a wildcard pattern matches no file.

## meta/case-mismatch

The file exists, but its name differs in letter case. Windows file systems ignore case, so the
resource works locally. Linux servers do not, so it fails in production.

```xml
<script src="Client/GUI.lua" type="client" />   <!-- on disk: client/gui.lua -->
```

## meta/path-outside-resource

`src` is an absolute path, or uses `..` to leave the resource folder. Paths that start with `:`
point to another resource and are not checked.

## meta/invalid-script-type

`type` must be `server` (the default), `client` or `shared`.

## meta/duplicate-entry

The same file is listed twice with the same type. Listing a file once as `server` and once as
`client` is allowed.

## meta/invalid-min-version

`<min_mta_version>` values need a full version, such as `1.6.0` or `1.6.0-9.22204`.

## meta/export-not-found

An `<export>` names a function that no script of that side defines. Functions count as defined
when a script declares `function name()`, assigns `name = ...` or `_G.name = ...`, or when the name
is a known MTA built-in. Exports of type `shared` must exist on both sides.

## meta/export-local-function

An `<export>` names a function declared with `local`. Other resources call exports through the
global environment, so local functions cannot be exported.

```lua
local function getScore(player) ... end   -- exports.myres:getScore() fails
```

## meta/unreferenced-script

A `.lua` file in the resource is not listed in `meta.xml` (or matched by a wildcard), so MTA never
loads it. Files in nested resources, hidden folders and next to an `edf:definition` are skipped.

## lua/server-function-in-client

A client script calls a function that only exists on the server, such as `dbQuery`,
`getAccountData` or `triggerClientEvent`. The call errors with "attempt to call a nil value".

## lua/client-function-in-server

A server script calls a function that only exists on the client, such as `dxDrawText`,
`guiCreateWindow` or `triggerServerEvent`.

## lua/localplayer-in-server

`localPlayer` is a client-only variable. On the server, use the `client` or `source` of the event,
or pass the player as an argument.

## How Lua is analyzed

mtakit removes comments and strings, then looks for plain calls (`name(...)`). Method calls
(`obj:name()`), field calls (`obj.name()`) and definitions are ignored. A function you define with
the same name, globally in any script of that side or locally in the same file, shadows the
built-in. Shared scripts are not checked against one side, because they often branch on
`triggerServerEvent ~= nil` or similar.

The client and server lists are curated and only contain functions that exist on one side.
v0.2 will generate them from the MTA wiki.
