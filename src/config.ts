import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { RULE_IDS, RULES, type Severity } from "./rules.js";
import { globToRegExp } from "./text.js";

export type RuleSetting = Severity | "off";

export interface Config {
  rules: Record<string, RuleSetting>;
  ignore: RegExp[];
}

export const CONFIG_FILE = ".mtakitrc.json";

export class ConfigError extends Error {}

export function defaultConfig(): Config {
  return { rules: Object.fromEntries(RULES.map((r) => [r.id, r.severity])), ignore: [] };
}

/**
 * Loads `.mtakitrc.json` from `explicitPath`, or from `cwd` when it exists.
 * Throws ConfigError with a readable message on invalid content.
 */
export function loadConfig(cwd: string, explicitPath?: string): Config {
  const config = defaultConfig();
  const path = explicitPath ? resolve(cwd, explicitPath) : resolve(cwd, CONFIG_FILE);
  if (!existsSync(path)) {
    if (explicitPath) throw new ConfigError(`Config file not found: ${explicitPath}`);
    return config;
  }

  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, "utf8"));
  } catch (err) {
    throw new ConfigError(`Could not parse ${path}: ${(err as Error).message}`);
  }
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new ConfigError(`${path} must contain a JSON object.`);
  }
  const { rules, ignore } = raw as { rules?: unknown; ignore?: unknown };

  if (rules !== undefined) {
    if (typeof rules !== "object" || rules === null || Array.isArray(rules)) {
      throw new ConfigError(`"rules" in ${path} must be an object.`);
    }
    for (const [id, value] of Object.entries(rules)) {
      if (!RULE_IDS.has(id)) throw new ConfigError(`Unknown rule "${id}" in ${path}. Run "mtakit rules" to list them.`);
      const setting = value === "warn" ? "warning" : value;
      if (setting !== "off" && setting !== "warning" && setting !== "error") {
        throw new ConfigError(`Rule "${id}" in ${path} must be "off", "warning" or "error".`);
      }
      config.rules[id] = setting;
    }
  }

  if (ignore !== undefined) {
    if (!Array.isArray(ignore) || ignore.some((g) => typeof g !== "string")) {
      throw new ConfigError(`"ignore" in ${path} must be an array of glob strings.`);
    }
    config.ignore = (ignore as string[]).map((g) => globToRegExp(g.replace(/^\.\//, "").replace(/\/$/, "/**")));
  }

  return config;
}

/** True when the path, or any folder above it, matches an ignore glob. */
export function isIgnored(config: Config, relativePath: string): boolean {
  if (config.ignore.length === 0) return false;
  const parts = relativePath.split("/");
  for (let i = parts.length; i > 0; i--) {
    const candidate = parts.slice(0, i).join("/");
    if (config.ignore.some((re) => re.test(candidate))) return true;
  }
  return false;
}
