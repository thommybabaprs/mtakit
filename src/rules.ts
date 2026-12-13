export type Severity = "error" | "warning";

export interface Diagnostic {
  rule: string;
  severity: Severity;
  message: string;
  /** Path relative to the working directory, with forward slashes. */
  file: string;
  line?: number;
  column?: number;
  /** Resource folder name. */
  resource: string;
}

export interface RuleInfo {
  id: string;
  severity: Severity;
  description: string;
}

export const RULES: readonly RuleInfo[] = [
  { id: "meta/invalid-xml", severity: "error", description: "meta.xml is not well-formed XML, or its root element is not <meta>." },
  { id: "meta/missing-src", severity: "error", description: "A <script>, <file>, <map>, <config> or <html> entry has no src attribute." },
  { id: "meta/file-not-found", severity: "error", description: "A file listed in meta.xml does not exist." },
  { id: "meta/case-mismatch", severity: "error", description: "A path in meta.xml differs in letter case from the file on disk. It works on Windows and fails on Linux servers." },
  { id: "meta/path-outside-resource", severity: "error", description: "A src path is absolute or climbs out of the resource folder with '..'." },
  { id: "meta/invalid-script-type", severity: "error", description: "A <script> type is not server, client or shared." },
  { id: "meta/duplicate-entry", severity: "warning", description: "The same file is listed twice in meta.xml." },
  { id: "meta/invalid-min-version", severity: "warning", description: "<min_mta_version> holds a value MTA cannot parse, such as 1.6 instead of 1.6.0." },
  { id: "meta/export-not-found", severity: "error", description: "An <export> names a function that no script of that side defines." },
  { id: "meta/export-local-function", severity: "error", description: "An <export> names a local function. Only global functions can be exported." },
  { id: "meta/unreferenced-script", severity: "warning", description: "A .lua file in the resource is not listed in meta.xml, so MTA never loads it." },
  { id: "lua/server-function-in-client", severity: "error", description: "A client script calls a server-only function, which is nil on the client." },
  { id: "lua/client-function-in-server", severity: "error", description: "A server script calls a client-only function, which is nil on the server." },
  { id: "lua/localplayer-in-server", severity: "error", description: "A server script uses localPlayer, which only exists on the client." },
];

export const RULE_IDS: ReadonlySet<string> = new Set(RULES.map((r) => r.id));
