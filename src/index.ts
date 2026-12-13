import { checkResource } from "./check.js";
import { type Config, defaultConfig, isIgnored } from "./config.js";
import { discoverResources } from "./discover.js";
import type { Diagnostic } from "./rules.js";
import { toPosix } from "./text.js";
import { relative } from "node:path";

export { checkResource } from "./check.js";
export { CONFIG_FILE, ConfigError, defaultConfig, loadConfig, type Config } from "./config.js";
export { discoverResources } from "./discover.js";
export { CLIENT_ONLY, SERVER_ONLY } from "./functions.js";
export { analyzeLua, stripLua } from "./lua.js";
export { RULES, type Diagnostic, type RuleInfo, type Severity } from "./rules.js";
export { scanXml } from "./xml.js";

export interface CheckResult {
  diagnostics: Diagnostic[];
  resources: string[];
  missing: string[];
}

/** Discovers resources under `paths` and checks each one. */
export function check(paths: string[], options: { cwd?: string; config?: Config } = {}): CheckResult {
  const cwd = options.cwd ?? process.cwd();
  const config = options.config ?? defaultConfig();
  const found = discoverResources(paths, cwd);
  const resources = found.resources.filter((dir) => !isIgnored(config, toPosix(relative(cwd, dir))));
  const diagnostics = resources.flatMap((dir) => checkResource(dir, { cwd, config }));
  return { diagnostics, resources, missing: found.missing };
}
