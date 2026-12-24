// Plain text stored as the pair the data model asks for (AD-17): `*_html` holds the text as escaped paragraphs,
// `*_text` the text itself. Notes and mapping notes are plain text (AD-30); definitions and descriptions are rich text
// since slice 4a (`rich-text.ts`), and those written before it were stored this way.

export interface RichTextPair {
  html: string | null;
  text: string | null;
}

const escapeHtml = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** Blank lines separate paragraphs, single line breaks become `<br>`. Empty text gives nulls. */
export function plainTextPair(value: string | null | undefined): RichTextPair {
  const text = (value ?? "").replace(/\r\n?/g, "\n").trim();
  if (!text) return { html: null, text: null };
  const html = text
    .split(/\n\s*\n/)
    .map((p) => `<p>${p.split("\n").map(escapeHtml).join("<br>")}</p>`)
    .join("");
  return { html, text };
}

/** The plain words of a text: none is "no definition" (Model readiness, slice 26; "Not finished yet", slice 66). */
export const wordsIn = (value: string | null | undefined): string[] => (value ?? "").trim().split(/\s+/).filter(Boolean);

/** Whether a text has a word at all: `wordsIn(value).length > 0` without reading it apart. */
export const hasWords = (value: string | null | undefined): boolean => !!value && /\S/.test(value);

/**
 * The HTML a panel shows for a stored pair (slice 4a): the `*_html` the server wrote (sanitized, or escaped paragraphs
 * from plain text), or, when a row has only its plain text, that text as escaped paragraphs, never as HTML.
 */
export const shownHtml = (html: string | null | undefined, text: string | null | undefined): string | null =>
  html?.trim() ? html : plainTextPair(text).html;

/**
 * A stored plain text on one line (slice 43): its paragraphs, list items and line breaks become one space, the ends
 * trimmed. The plain text holds no markup (`rich-text.ts`' `plain`), so no HTML is read. Used by a concept's tooltip and
 * InfoCatalog's result line (`definitionLine`).
 */
export const oneLine = (text: string | null | undefined): string => (text ?? "").replace(/\s+/gu, " ").trim();

/**
 * One line cut to `max` characters with "…" (slice 43, the prototype's `conTip`): the first `max - 1` characters, the
 * spaces before the mark dropped, then "…"; a line that fits stays as it is.
 */
export function cutLine(text: string | null | undefined, max: number): string {
  const line = oneLine(text);
  return line.length > max ? `${line.slice(0, max - 1).trimEnd()}…` : line;
}
