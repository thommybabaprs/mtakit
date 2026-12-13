# mtakit

Static checks for [Multi Theft Auto: San Andreas](https://multitheftauto.com) resources.
Catch broken `meta.xml` files and client/server mix-ups before you restart the server.

```sh
npx mtakit check
```

```
[gameplay]/shop/meta.xml
  5:5   error    "Client/GUI.lua" matches "client/gui.lua" on disk only when letter case is ignored. Linux servers will not find it.  meta/case-mismatch
  10:5  error    Exported function "buyItem" is local in the server scripts. Remove "local" so other resources can call it.  meta/export-local-function

[gameplay]/shop/server.lua
  6:5   error    dxDrawText is client-only and is nil in this server script.  lua/client-function-in-server
  7:25  error    localPlayer only exists on the client. Pass the player as an argument or use the event's client/source.  lua/localplayer-in-server

4 problems (4 errors, 0 warnings) in 1 resource.
```

## Why

Most MTA bugs that reach players are not logic errors. They are small mistakes the server
only reports at runtime, or never reports at all:

- A file named `GUI.lua` listed as `gui.lua` works on your Windows machine and fails on the Linux host.
- `dxDrawText` in a server script, or `dbQuery` in a client script, is `nil` and errors the first time that code runs.
- An `<export>` that points to a `local function`, or to a function that was renamed, breaks every resource that calls it.
- A new `.lua` file that never made it into `meta.xml` silently does nothing.

mtakit finds these in seconds, in your editor's terminal or on every pull request.

On the official [multitheftauto/mtasa-resources](https://github.com/multitheftauto/mtasa-resources)
repository (205 resources) it reports 8 exports that point to functions that do not exist,
one of which is called by the map editor.

## Install

Requires Node.js 18 or newer. No other dependencies.

```sh
npx mtakit check                  # check the current folder
npm install --save-dev mtakit     # or pin it in a project
```

## Usage

```sh
mtakit check [paths...]           # resources, category folders like [gameplay], or a whole server
mtakit check --format github      # annotations for GitHub Actions
mtakit check --format json        # machine-readable output
mtakit check --max-warnings 0     # fail on any warning
mtakit check --quiet              # errors only
mtakit rules                      # list every rule
```

mtakit finds every folder that contains a `meta.xml`. It walks category folders such as
`[gameplay]` and skips `node_modules` and hidden folders.

Exit codes: `0` no errors, `1` problems found, `2` invalid usage or configuration.

## Rules

| Rule | Default | What it catches |
| --- | --- | --- |
| `meta/invalid-xml` | error | `meta.xml` is not well-formed, or its root is not `<meta>` |
| `meta/missing-src` | error | `<script>`, `<file>`, `<map>`, `<config>` or `<html>` without `src` |
| `meta/file-not-found` | error | A listed file, or a wildcard pattern, matches nothing |
| `meta/case-mismatch` | error | Path case differs from disk: works on Windows, fails on Linux |
| `meta/path-outside-resource` | error | Absolute paths or `..` that leave the resource |
| `meta/invalid-script-type` | error | `type` other than `server`, `client` or `shared` |
| `meta/duplicate-entry` | warning | The same file listed twice |
| `meta/invalid-min-version` | warning | `<min_mta_version>` that MTA cannot parse |
| `meta/export-not-found` | error | `<export>` of a function no script defines |
| `meta/export-local-function` | error | `<export>` of a `local` function |
| `meta/unreferenced-script` | warning | A `.lua` file that `meta.xml` never loads |
| `lua/server-function-in-client` | error | Server-only functions (`dbQuery`, `getAccount`...) in client scripts |
| `lua/client-function-in-server` | error | Client-only functions (`dxDrawText`, `guiCreateWindow`...) in server scripts |
| `lua/localplayer-in-server` | error | `localPlayer` used in a server script |

Details and examples for each rule: [docs/rules.md](docs/rules.md).

Wildcards in `src` (`*`, `?`, `**`, `[abc]`, `[!abc]`) are supported. Comments and strings are
ignored, and a local or global function with the same name as a built-in shadows it, so
your own `dbQuery` wrapper in a client script is not reported.

## Configuration

Create `.mtakitrc.json` in the folder you run mtakit from, or pass `--config <file>`:

```json
{
  "rules": {
    "meta/unreferenced-script": "off",
    "meta/duplicate-entry": "error"
  },
  "ignore": ["[old]/**", "vendor/"]
}
```

Each rule takes `"off"`, `"warning"` or `"error"`. `ignore` takes globs relative to the
working folder; a folder name ignores everything inside it.

## GitHub Actions

Annotations appear on the changed lines of every pull request:

```yaml
name: mtakit
on: [push, pull_request]

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: thommybabaprs/mtakit@v0
        with:
          path: .              # optional, default "."
          max-warnings: 0      # optional
```

Or call the CLI directly: `npx --yes mtakit check --format github`.

## API

```js
import { check, loadConfig } from "mtakit";

const { diagnostics, resources } = check(["resources"], { config: loadConfig(process.cwd()) });
```

## Roadmap

- **v0.2:** LuaLS definitions for every MTA function, generated from the wiki and published to
  [LLS-Addons](https://github.com/LuaLS/LLS-Addons), so VS Code autocompletes MTA out of the box.
  The same data replaces the curated client/server lists, so every function is covered.
- **v0.3:** A test runner for resource logic outside the game.

Ideas and false-positive reports are welcome in the [issues](https://github.com/thommybabaprs/mtakit/issues).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). In short: `npm install`, `npm test`, and add a fixture for
every rule change.

## License

[MIT](LICENSE)
