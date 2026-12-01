// Markdown's shared pieces (slice 41, S41-03, S41-06; acceptance § 6; A1.2's guardrail 4): what InfoDocumenter's
// document (slice 34, D-86) and InfoCatalog's exports both write, moved here from
// `src/modules/infodocumenter/domain/markdown.ts` unchanged, so neither module copies the other. Pure.
// - the time a file is made (`localTimestamp`) and its name (`exportFileName`, D-86's rule with any extension);
// - model text escaped where it would become markup (`escapeText`, `escapeLineStart`) and code spans (`codeSpan`);
// - a YAML front matter, every value a double-quoted string (`frontMatter`), and a table's lines (`tableLines`).

/** A time as ISO 8601 to the minute with its offset from UTC, in the zone the date is read in. */
export function localTimestamp(d: Date): string {
  const p = (n: number) => String(Math.abs(n)).padStart(2, "0");
  const off = -d.getTimezoneOffset();
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}${off < 0 ? "-" : "+"}${p(Math.trunc(off / 60))}:${p(off % 60)}`;
}

const TRANSLITERATE: Readonly<Record<string, string>> = { ą: "a", ć: "c", ę: "e", ł: "l", ń: "n", ó: "o", ś: "s", ź: "z", ż: "z", ä: "a", ö: "o", ü: "u", ß: "ss" };

/**
 * A file's name from a name (D-86, F9): lower case, Polish and German letters as plain ones, every other run of
 * characters one hyphen, then the extension; `{fallback}.{extension}` when nothing is left.
 */
export function exportFileName(name: string, extension: string, fallback: string): string {
  const plain = name
    .toLowerCase()
    .replace(/[ąćęłńóśźżäöüß]/g, (c) => TRANSLITERATE[c] ?? c)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "");
  const slug = plain.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return `${slug || fallback}.${extension}`;
}

/** Model text as Markdown text: what would become markup escaped, the rest left readable (`cust_id` stays). */
export function escapeText(s: string): string {
  let out = "";
  const chars = [...s];
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i]!;
    const prev = chars[i - 1] ?? "";
    const next = chars[i + 1] ?? "";
    if ("\\`*[]~$|".includes(c)) out += `\\${c}`;
    // an underscore inside a word never starts emphasis; at a word's edge it may
    else if (c === "_" && !(/[\p{L}\p{N}]/u.test(prev) && /[\p{L}\p{N}]/u.test(next))) out += "\\_";
    else if (c === "<" && /[A-Za-z/!?]/.test(next)) out += "\\<";
    else if (c === "&" && /^#?[A-Za-z0-9]+;/.test(chars.slice(i + 1, i + 12).join(""))) out += "\\&";
    else out += c;
  }
  return out;
}

/** A line's start that would open a block (a heading, a quote, a list item, a rule) escaped. */
export function escapeLineStart(line: string): string {
  const m = /^(\s*)(.*)$/s.exec(line)!;
  const [, lead, rest] = m as unknown as [string, string, string];
  if (/^[#>+=-]/.test(rest)) return `${lead}\\${rest}`;
  const num = /^(\d+)([.)])/.exec(rest);
  if (num) return `${lead}${num[1]}\\${rest.slice(num[1]!.length)}`;
  return line;
}

/** A code span around a text: a fence longer than any run of backticks in it. */
export function codeSpan(s: string, inTable = false): string {
  const text = s.replace(/\s*\n\s*/g, " ");
  const longest = Math.max(0, ...[...text.matchAll(/`+/g)].map((m) => m[0].length));
  const fence = "`".repeat(longest + 1);
  const pad = text.startsWith("`") || text.endsWith("`") || (text.startsWith(" ") && text.endsWith(" ") && text.trim()) ? " " : "";
  const body = inTable ? text.replace(/\|/g, "\\|") : text;
  return `${fence}${pad}${body}${pad}${fence}`;
}

/** A YAML front matter (D-86, rule 7): its keys as given, every value a double-quoted string. */
export function frontMatter(pairs: readonly (readonly [string, string])[]): string {
  return ["---", ...pairs.map(([k, v]) => `${k}: ${JSON.stringify(v)}`), "---"].join("\n");
}

/**
 * A Markdown table's lines: the header, the separator and each row, the cells written already (escaped as their
 * context needs, `|` included); an empty cell is a single space.
 */
export function tableLines(header: readonly string[], rows: readonly (readonly string[])[]): string {
  const lines = [`| ${header.join(" | ")} |`, `|${header.map(() => " --- ").join("|")}|`];
  for (const cells of rows) lines.push(`|${cells.map((c) => (c.trim() ? ` ${c.trim()} ` : " ")).join("|")}|`);
  return lines.join("\n");
}
