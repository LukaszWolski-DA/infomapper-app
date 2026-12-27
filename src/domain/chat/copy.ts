// What «Copy» and «Copy as Markdown» write (slice 70, step 4): the answer as the window draws it, in Markdown, every linked
// element as its name with its id behind it, so that a copied list can be handed on. Only ids this conversation has from
// InfoMapper are written: a link to another one is its words already (`answerTree`), and one the agent spelled out is replaced.
// Pure.

import { codeSpan, escapeLineStart, escapeText, tableLines } from "@/domain/markdown/markdown";
import type { Turn } from "./conversation";
import { answerTree, plainText, type Block, type Inline } from "./markdown";
import type { KnownElements } from "./steps";
import { subjectText } from "./subject";
import { CHAT_TEXTS } from "./words";

const ID = /[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/gi;

export function answerMarkdown(text: string, known: KnownElements): string {
  const checked = (s: string) => s.replace(ID, (id) => (known.has(id.toLowerCase()) ? id : CHAT_TEXTS.copy.unchecked));
  const inlines = (of: readonly Inline[], inTable = false): string =>
    of
      .map((i) => {
        switch (i.t) {
          case "text":
            return escapeText(checked(inTable ? i.text.replace(/\s*\n\s*/g, " ") : i.text));
          case "code":
            return codeSpan(checked(i.text), inTable);
          case "strong":
            return `**${inlines(i.of, inTable)}**`;
          case "em":
            return `*${inlines(i.of, inTable)}*`;
          case "mark":
            return `**${CHAT_TEXTS.marks[i.mark]}**`;
          case "element":
            return `${escapeText(i.element.name)} (id ${i.element.id})`;
          case "outside": {
            const words = plainText(i.of);
            return words && words !== i.href ? `[${escapeText(words)}](<${i.href}>)` : `<${i.href}>`;
          }
          case "break":
            return inTable ? "<br>" : "\\\n";
        }
      })
      .join("");
  const lines = (s: string) => s.split("\n").map(escapeLineStart).join("\n");
  const block = (b: Block): string => {
    switch (b.t) {
      case "p":
        // a paragraph that begins with a mark or an emphasis begins with a star of its own
        // a break at a paragraph's end is none in Markdown, only a stray backslash
        return lines(inlines(b.of).replace(/(?:\\\n)+$/, ""));
      case "heading":
        return `### ${inlines(b.of).replace(/\\?\n/g, " ")}`;
      case "quote":
        return blocks(b.of).replace(/^/gm, "> ");
      case "code": {
        const fence = "`".repeat(Math.max(3, ...[...b.text.matchAll(/`+/g)].map((m) => m[0].length + 1)));
        return `${fence}\n${checked(b.text)}\n${fence}`;
      }
      case "rule":
        return "---";
      case "table":
        return tableLines(b.head.map((c) => inlines(c, true)), b.rows.map((r) => r.map((c) => inlines(c, true))));
      case "list":
        return b.items
          .map((item, n) => {
            const sign = b.start === null ? "- " : `${b.start + n}. `;
            const body = item.map((x, k) => (k && x.t !== "list" ? "\n" : "") + block(x)).join("\n");
            return sign + body.replace(/\n(?=[^\n])/g, `\n${" ".repeat(sign.length)}`);
          })
          .join("\n");
    }
  };
  const blocks = (of: readonly Block[]): string => of.map(block).filter(Boolean).join("\n\n");
  return blocks(answerTree(text, known));
}

/** The whole conversation: each question, what it was about, and its answer as far as it came. */
export function conversationMarkdown(turns: readonly Turn[], known: KnownElements): string {
  const T = CHAT_TEXTS;
  return `${turns
    .filter((t) => t.state !== "running")
    .map((t) => {
      const ended = !t.text ? "" : t.state === "stopped" ? T.answer.stopped : t.state === "too_long" ? T.answer.tooLong : t.state === "broken" ? T.answer.broken : "";
      return [`## ${escapeText(t.question.replace(/\s*\n\s*/g, " "))}`, `${T.subject.about}: ${escapeText(subjectText(t.subject))}`, answerMarkdown(t.text, known), ended].filter(Boolean).join("\n\n");
    })
    .join("\n\n")}\n`;
}
