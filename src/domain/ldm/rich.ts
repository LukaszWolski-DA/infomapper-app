// A definition from a file back to the stored rich text (slice 62, §6): the CommonMark of the editor's subset, as
// `model/v1` writes it (`../export/rich-markdown.ts`), read by micromark with raw inline HTML allowed, then the server's
// allow-list (`sanitizeRich`, AD-17): `<sup>`, `<sub>` and `<span class="tc-…">` stay, anything else keeps its text and
// loses its element. Plain text is CommonMark too: one paragraph. `lostText` says whether characters other than markup
// were lost on the way (D-T13). Pure.

import { micromark } from "micromark";
import { sanitizeRich, type RichTextPair } from "../model/rich-text";

export function ldmRich(markdown: string | null): RichTextPair & { lostText: boolean } {
  if (!markdown?.trim()) return { html: null, text: null, lostText: false };
  const pair = sanitizeRich(micromark(markdown, { allowDangerousHtml: true }));
  return { ...pair, lostText: lettersOf(markdownText(markdown)) !== lettersOf(pair.text ?? "") };
}

/** The text a CommonMark source means, without the subset's markup: links' addresses, the kept tags, list numbers, escapes, entities. */
function markdownText(md: string): string {
  return md
    .replace(/\]\((?:[^()\\]|\\.)*\)/g, "]")
    .replace(/<\/?(?:sup|sub|span)(?:\s[^>]*)?>/gi, "")
    .replace(/<((?:https?|mailto):[^>\s]+)>/gi, "$1")
    .replace(/^[ \t]*\d+[.)][ \t]/gm, "")
    .replace(/&(?:#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);/gi, "");
}

const lettersOf = (s: string): string => s.replace(/[^\p{L}\p{N}]/gu, "");
