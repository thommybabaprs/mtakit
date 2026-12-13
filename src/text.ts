/** Maps string offsets to 1-based line/column positions. */
export class LineIndex {
  private readonly starts: number[] = [0];

  constructor(text: string) {
    for (let i = 0; i < text.length; i++) {
      if (text.charCodeAt(i) === 10) this.starts.push(i + 1);
    }
  }

  position(offset: number): { line: number; column: number } {
    let lo = 0;
    let hi = this.starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (this.starts[mid] <= offset) lo = mid;
      else hi = mid - 1;
    }
    return { line: lo + 1, column: offset - this.starts[lo] + 1 };
  }
}

/** Replaces every character in [from, to) except line breaks with a space. */
export function blankRange(chars: string[], from: number, to: number): void {
  for (let k = from; k < to; k++) {
    const c = chars[k];
    if (c !== "\n" && c !== "\r") chars[k] = " ";
  }
}

/** Converts a glob (`*`, `?`, `**`) to an anchored, case-sensitive RegExp. */
export function globToRegExp(glob: string): RegExp {
  let re = "";
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === "*") {
      if (glob[i + 1] === "*") {
        i++;
        if (glob[i + 1] === "/") {
          i++;
          re += "(?:.*/)?";
        } else {
          re += ".*";
        }
      } else {
        re += "[^/]*";
      }
    } else if (c === "?") {
      re += "[^/]";
    } else if (c === "[" && glob.indexOf("]", i + 2) > 0) {
      // Character class: [abc], [a-z], [!abc] or [^abc]. Never matches '/'.
      const end = glob.indexOf("]", i + 2);
      let body = glob.slice(i + 1, end);
      const negate = body[0] === "!" || body[0] === "^";
      if (negate) body = body.slice(1);
      body = body.replace(/[\\^\]]/g, "\\$&");
      re += negate ? `[^/${body}]` : `[${body}]`;
      i = end;
    } else {
      re += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
    }
  }
  return new RegExp(`^${re}$`);
}

export function isGlob(path: string): boolean {
  return /[*?[]/.test(path);
}

export function toPosix(path: string): string {
  return path.replace(/\\/g, "/");
}
