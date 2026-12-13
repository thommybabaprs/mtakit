import type { Diagnostic } from "./rules.js";

export type Format = "pretty" | "json" | "github";
export const FORMATS: readonly Format[] = ["pretty", "json", "github"];

export interface Report {
  diagnostics: Diagnostic[];
  resourceCount: number;
}

export function format(report: Report, kind: Format, color: boolean): string {
  switch (kind) {
    case "json":
      return formatJson(report);
    case "github":
      return formatGithub(report);
    default:
      return formatPretty(report, color);
  }
}

function counts(diagnostics: Diagnostic[]) {
  const errors = diagnostics.filter((d) => d.severity === "error").length;
  return { errors, warnings: diagnostics.length - errors };
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

export function summary(report: Report): string {
  const { errors, warnings } = counts(report.diagnostics);
  const scope = `in ${plural(report.resourceCount, "resource")}`;
  if (errors + warnings === 0) return `No problems found ${scope}.`;
  return `${plural(errors + warnings, "problem")} (${plural(errors, "error")}, ${plural(warnings, "warning")}) ${scope}.`;
}

function formatPretty(report: Report, color: boolean): string {
  const paint = (code: string, text: string) => (color ? `\u001b[${code}m${text}\u001b[0m` : text);
  const dim = (t: string) => paint("2", t);
  const out: string[] = [];

  const byFile = new Map<string, Diagnostic[]>();
  for (const d of report.diagnostics) {
    const list = byFile.get(d.file) ?? [];
    list.push(d);
    byFile.set(d.file, list);
  }

  for (const [file, list] of byFile) {
    out.push(paint("4", file));
    const rows = list.map((d) => ({
      pos: d.line ? `${d.line}:${d.column ?? 1}` : "",
      sev: d.severity,
      d,
    }));
    const posWidth = Math.max(...rows.map((r) => r.pos.length));
    for (const { pos, sev, d } of rows) {
      const label = sev === "error" ? paint("31", "error  ") : paint("33", "warning");
      out.push(`  ${dim(pos.padEnd(posWidth))}  ${label}  ${d.message}  ${dim(d.rule)}`);
    }
    out.push("");
  }

  const { errors, warnings } = counts(report.diagnostics);
  const line = summary(report);
  out.push(errors > 0 ? paint("1;31", line) : warnings > 0 ? paint("1;33", line) : paint("32", line));
  return out.join("\n");
}

function formatJson(report: Report): string {
  const { errors, warnings } = counts(report.diagnostics);
  return JSON.stringify(
    { resources: report.resourceCount, errors, warnings, diagnostics: report.diagnostics },
    null,
    2,
  );
}

const escapeData = (s: string) => s.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
const escapeProperty = (s: string) => escapeData(s).replace(/:/g, "%3A").replace(/,/g, "%2C");

/** GitHub Actions workflow commands, shown as annotations on the pull request diff. */
function formatGithub(report: Report): string {
  const out = report.diagnostics.map((d) => {
    const props = [`file=${escapeProperty(d.file)}`];
    if (d.line) props.push(`line=${d.line}`);
    if (d.column) props.push(`col=${d.column}`);
    props.push(`title=${escapeProperty(`mtakit ${d.rule}`)}`);
    return `::${d.severity} ${props.join(",")}::${escapeData(d.message)}`;
  });
  out.push(summary(report));
  return out.join("\n");
}
