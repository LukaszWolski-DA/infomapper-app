// CSV for Excel (slice 41, S41-04; acceptance § 6): always semicolons between the fields, so Excel with Polish or German
// settings opens it as columns; UTF-8 with a byte order mark; CRLF line ends. A value with a semicolon, a double quote, a
// line break, or a space at its start or end is quoted, its quotes doubled. The formula guard (Claude's technical call,
// OWASP's list): a value starting with `=`, `+`, `-`, `@`, a tab or a carriage return gets a leading apostrophe, so
// Excel never runs it as a formula (a mapping rule, say). Only InfoCatalog writes CSV so far (guardrail 4: shared once
// reused). Pure.

export const BOM = "﻿";
const FORMULA_START = /^[=+\-@\t\r]/;

/** One value as a field: guarded, then quoted where needed. */
export function csvField(value: string): string {
  const guarded = FORMULA_START.test(value) ? `'${value}` : value;
  return /[;"\r\n]|^\s|\s$/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

/** The whole file: the byte order mark, the header and every row, each line ended by CRLF. */
export function csvText(header: readonly string[], rows: readonly (readonly string[])[]): string {
  return BOM + [header, ...rows].map((r) => `${r.map(csvField).join(";")}\r\n`).join("");
}

/** What "Copy" takes: the text without the byte order mark (S41-04). */
export const withoutBom = (text: string): string => (text.startsWith(BOM) ? text.slice(BOM.length) : text);
