import { blankRange, LineIndex } from "./text.js";

export interface XmlElement {
  name: string;
  attrs: Record<string, string>;
  line: number;
  column: number;
  /** 0 for the root element, 1 for its children, and so on. */
  depth: number;
}

export interface XmlProblem {
  message: string;
  line: number;
  column: number;
}

export interface XmlScan {
  root?: string;
  elements: XmlElement[];
  errors: XmlProblem[];
}

const TAG = /<(\/?)([A-Za-z_][\w:.-]*)((?:\s+[^\s=/>]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/y;
const ATTR = /([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function decode(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (whole, name: string) => {
    const lower = name.toLowerCase();
    if (lower.startsWith("#x")) return String.fromCodePoint(parseInt(lower.slice(2), 16));
    if (lower.startsWith("#")) return String.fromCodePoint(parseInt(lower.slice(1), 10));
    return ENTITIES[lower] ?? whole;
  });
}

/**
 * A small, forgiving XML scanner tuned for meta.xml files. It reports the
 * position of every element and the structural errors MTA itself rejects,
 * without pulling in a dependency.
 */
export function scanXml(source: string): XmlScan {
  const text = source.charCodeAt(0) === 0xfeff ? " " + source.slice(1) : source;
  const lines = new LineIndex(text);
  const chars = text.split("");
  const errors: XmlProblem[] = [];
  const at = (offset: number, message: string) => errors.push({ message, ...lines.position(offset) });

  // Blank out comments, CDATA, processing instructions and doctypes, keeping offsets.
  const blocks: Array<[string, string, string]> = [
    ["<!--", "-->", "comment"],
    ["<![CDATA[", "]]>", "CDATA section"],
    ["<?", "?>", "processing instruction"],
    ["<!DOCTYPE", ">", "DOCTYPE"],
  ];
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== "<") continue;
    for (const [open, close, label] of blocks) {
      if (!text.startsWith(open, i)) continue;
      const end = text.indexOf(close, i + open.length);
      if (end < 0) {
        at(i, `Unclosed ${label}.`);
        blankRange(chars, i, text.length);
        i = text.length;
      } else {
        blankRange(chars, i, end + close.length);
        i = end + close.length - 1;
      }
      break;
    }
  }
  const body = chars.join("");

  const elements: XmlElement[] = [];
  const stack: Array<{ name: string; offset: number }> = [];
  let root: string | undefined;

  for (let i = body.indexOf("<"); i >= 0; i = body.indexOf("<", i + 1)) {
    TAG.lastIndex = i;
    const m = TAG.exec(body);
    if (!m) {
      at(i, "Malformed tag. Check for unquoted attributes or a stray '<'.");
      continue;
    }
    const [whole, closing, name, attrText, selfClosing] = m;
    if (closing) {
      const top = stack[stack.length - 1];
      if (!top) {
        at(i, `Closing tag </${name}> has no matching opening tag.`);
      } else if (top.name !== name) {
        at(i, `Expected </${top.name}> but found </${name}>.`);
        const idx = stack.map((s) => s.name).lastIndexOf(name);
        if (idx >= 0) stack.length = idx;
      } else {
        stack.pop();
      }
    } else {
      if (stack.length === 0) {
        if (root) at(i, `Only one root element is allowed; found <${name}> after <${root}>.`);
        else root = name;
      }
      const attrs: Record<string, string> = {};
      for (const a of attrText.matchAll(ATTR)) {
        attrs[a[1]] = decode(a[2] ?? a[3] ?? "");
      }
      elements.push({ name, attrs, depth: stack.length, ...lines.position(i) });
      if (!selfClosing) stack.push({ name, offset: i });
    }
    i += whole.length - 1;
  }

  for (const open of stack.reverse()) {
    at(open.offset, `<${open.name}> is never closed.`);
  }
  if (!root && errors.length === 0) {
    errors.push({ message: "The file contains no XML element.", line: 1, column: 1 });
  }

  return { root, elements, errors };
}
