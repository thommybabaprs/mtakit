#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { ConfigError, loadConfig } from "./config.js";
import { format, FORMATS, type Format } from "./format.js";
import { check } from "./index.js";
import { RULES } from "./rules.js";

const HELP = `mtakit - static checks for MTA:SA resources

Usage
  mtakit check [paths...]   Check resources (default: current folder)
  mtakit rules              List every rule and its default severity

Options
  -f, --format <name>       pretty (default), json or github
  -c, --config <file>       Config file (default: ./.mtakitrc.json if present)
      --max-warnings <n>    Fail when there are more than n warnings
  -q, --quiet               Report errors only
  -h, --help                Show this help
  -v, --version             Show the version

Exit codes
  0  no errors (and warnings within --max-warnings)
  1  problems found
  2  invalid usage or configuration

Docs: https://github.com/thommybabaprs/mtakit#readme`;

function version(): string {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  return pkg.version;
}

function fail(message: string): never {
  process.stderr.write(`mtakit: ${message}\nRun "mtakit --help" for usage.\n`);
  process.exit(2);
}

function main(argv: string[]): number {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        format: { type: "string", short: "f" },
        config: { type: "string", short: "c" },
        "max-warnings": { type: "string" },
        quiet: { type: "boolean", short: "q" },
        help: { type: "boolean", short: "h" },
        version: { type: "boolean", short: "v" },
      },
    });
  } catch (err) {
    fail((err as Error).message);
  }
  const { values, positionals } = parsed;

  if (values.version) {
    process.stdout.write(`${version()}\n`);
    return 0;
  }
  const [command, ...rest] = positionals;
  if (values.help || !command) {
    process.stdout.write(`${HELP}\n`);
    return values.help ? 0 : 2;
  }

  if (command === "rules") {
    const width = Math.max(...RULES.map((r) => r.id.length));
    for (const r of RULES) {
      process.stdout.write(`${r.id.padEnd(width)}  ${r.severity.padEnd(7)}  ${r.description}\n`);
    }
    return 0;
  }
  if (command !== "check") fail(`unknown command "${command}"`);

  const kind = (values.format ?? "pretty") as Format;
  if (!FORMATS.includes(kind)) fail(`--format must be one of ${FORMATS.join(", ")}`);

  let maxWarnings = Infinity;
  if (values["max-warnings"] !== undefined) {
    maxWarnings = Number(values["max-warnings"]);
    if (!Number.isInteger(maxWarnings) || maxWarnings < 0) fail("--max-warnings must be a whole number of 0 or more");
  }

  const cwd = process.cwd();
  let config;
  try {
    config = loadConfig(cwd, values.config);
  } catch (err) {
    if (err instanceof ConfigError) fail(err.message);
    throw err;
  }

  const result = check(rest.length > 0 ? rest : ["."], { cwd, config });
  for (const path of result.missing) process.stderr.write(`mtakit: no such file or folder: ${path}\n`);
  if (result.resources.length === 0) {
    fail(result.missing.length > 0 ? "nothing to check" : "no resource found (no meta.xml under the given paths)");
  }

  const diagnostics = values.quiet ? result.diagnostics.filter((d) => d.severity === "error") : result.diagnostics;
  const color = kind === "pretty" && process.stdout.isTTY === true && !process.env.NO_COLOR;
  process.stdout.write(`${format({ diagnostics, resourceCount: result.resources.length }, kind, color)}\n`);

  const errors = diagnostics.filter((d) => d.severity === "error").length;
  const warnings = diagnostics.length - errors;
  return errors > 0 || warnings > maxWarnings ? 1 : 0;
}

process.exitCode = main(process.argv.slice(2));
