import { existsSync, readdirSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";

const SKIP_DIRS = new Set(["node_modules"]);

export interface Discovery {
  /** Absolute resource folders, sorted. */
  resources: string[];
  /** Input paths that do not exist. */
  missing: string[];
}

/**
 * Finds MTA resources (folders with a meta.xml) under the given paths.
 * Category folders such as `[gameplay]` are walked; resources are not
 * searched for nested resources.
 */
export function discoverResources(paths: string[], cwd: string): Discovery {
  const found = new Set<string>();
  const missing: string[] = [];

  const walk = (dir: string) => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name.startsWith(".") || SKIP_DIRS.has(entry.name)) continue;
      const child = join(dir, entry.name);
      if (existsSync(join(child, "meta.xml"))) found.add(child);
      else walk(child);
    }
  };

  for (const input of paths) {
    const abs = resolve(cwd, input);
    if (!existsSync(abs)) {
      missing.push(input);
      continue;
    }
    if (statSync(abs).isFile()) {
      if (basename(abs).toLowerCase() === "meta.xml") found.add(dirname(abs));
      else missing.push(input);
      continue;
    }
    if (existsSync(join(abs, "meta.xml"))) found.add(abs);
    else walk(abs);
  }

  return { resources: [...found].sort(), missing };
}
