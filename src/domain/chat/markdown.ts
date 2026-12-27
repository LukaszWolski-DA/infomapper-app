// An answer of the chat «Ask the agent» as a tree the window draws (slice 70, D-T5, D-T6): Markdown read by a parser, then
// only the kinds listed here. HTML stays text but for a plain `<br>`, a line break (the only one a table's cell can have), an image becomes its description, nothing is loaded and no HTML is ever put
// together from strings. A link `im:{id}` names an element only when a tool or a subject of this conversation gave the id, and
// shows the name InfoMapper gave it, never the agent's words; an outside link shows its whole address. Pure.

import type { Nodes, PhrasingContent } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmTableFromMarkdown } from "mdast-util-gfm-table";
import { gfmTable } from "micromark-extension-gfm-table";
import type { KnownElements } from "./steps";
import type { SubjectElement } from "./subject";
import { CHAT_TEXTS } from "./words";

export type Inline =
  | { readonly t: "text" | "code"; readonly text: string }
  | { readonly t: "strong" | "em"; readonly of: readonly Inline[] }
  | { readonly t: "mark"; readonly mark: "model" | "assumption" }
  | { readonly t: "element"; readonly element: SubjectElement }
  | { readonly t: "outside"; readonly href: string; readonly host: string; readonly of: readonly Inline[] }
  | { readonly t: "break" };
export type Block =
  | { readonly t: "p" | "heading"; readonly of: readonly Inline[] }
  | { readonly t: "list"; readonly start: number | null; readonly items: readonly (readonly Block[])[] }
  | { readonly t: "quote"; readonly of: readonly Block[] }
  | { readonly t: "code"; readonly text: string }
  | { readonly t: "table"; readonly head: readonly (readonly Inline[])[]; readonly rows: readonly (readonly (readonly Inline[])[])[] }
  | { readonly t: "rule" };

/** The two marks as the agent writes them, in bold, a colon or a full stop allowed after them. */
const markOf = (text: string): "model" | "assumption" | null => {
  const words = text.trim().replace(/[.:]$/, "");
  return words === CHAT_TEXTS.marks.model ? "model" : words === CHAT_TEXTS.marks.assumption ? "assumption" : null;
};

export function plainText(of: readonly Inline[]): string {
  return of.map((i) => (i.t === "text" || i.t === "code" ? i.text : i.t === "strong" || i.t === "em" || i.t === "outside" ? plainText(i.of) : i.t === "element" ? i.element.name : i.t === "mark" ? CHAT_TEXTS.marks[i.mark] : " ")).join("");
}

/** A line break written as HTML: `<br>`, `<br/>` or `<br />`, any case, and nothing else in it. */
const BR = /^<br(?: ?\/)?>$/i;
/** The same on a line of its own, which the parser takes together with the lines right below it. */
const BR_LINE = /^<br(?: ?\/)?>[ \t]*(?:\n|$)/i;

/** A break ends the line: a line end written right beside it in the source is not a second one. */
const oneLineEnd = (of: readonly Inline[]): Inline[] =>
  of.flatMap((i, n) => {
    if (i.t !== "text") return [i];
    let { text } = i;
    if (of[n - 1]?.t === "break") text = text.replace(/^[ \t]*\n/, "");
    if (of[n + 1]?.t === "break") text = text.replace(/\n[ \t]*$/, "");
    return text ? [{ t: "text", text }] : [];
  });

function outsideOf(url: string): { href: string; host: string } | null {
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:" ? { href: u.href, host: u.host } : null;
  } catch {
    return null;
  }
}

export function answerTree(markdown: string, known: KnownElements): Block[] {
  const tree = fromMarkdown(markdown, { extensions: [gfmTable()], mdastExtensions: [gfmTableFromMarkdown()] });

  const inlines = (nodes: readonly PhrasingContent[]): Inline[] => oneLineEnd(nodes.flatMap(inline));
  function inline(n: PhrasingContent): Inline[] {
    switch (n.type) {
      case "text":
        return [{ t: "text", text: n.value }];
      case "html":
        return [BR.test(n.value) ? { t: "break" } : { t: "text", text: n.value }];
      case "inlineCode":
        return [{ t: "code", text: n.value }];
      case "break":
        return [{ t: "break" }];
      case "emphasis":
        return [{ t: "em", of: inlines(n.children) }];
      case "strong": {
        const of = inlines(n.children);
        const mark = markOf(plainText(of));
        return [mark ? { t: "mark", mark } : { t: "strong", of }];
      }
      case "image":
      case "imageReference":
        return n.alt ? [{ t: "text", text: n.alt }] : [];
      case "link": {
        const of = inlines(n.children);
        if (/^im:/i.test(n.url)) {
          const element = known.get(n.url.slice(3).trim().toLowerCase());
          return element ? [{ t: "element", element }] : of;
        }
        const outside = outsideOf(n.url);
        return outside ? [{ t: "outside", ...outside, of }] : of;
      }
      // a link by reference, whatever it points to: its words
      case "linkReference":
        return inlines(n.children);
      default:
        return [];
    }
  }
  const blocks = (nodes: readonly Nodes[]): Block[] => nodes.flatMap(block);
  function block(n: Nodes): Block[] {
    switch (n.type) {
      case "paragraph":
        return [{ t: "p", of: inlines(n.children) }];
      case "heading":
        return [{ t: "heading", of: inlines(n.children) }];
      case "html": {
        const br = BR_LINE.exec(n.value);
        return br ? [{ t: "p", of: [{ t: "break" }] }, ...answerTree(n.value.slice(br[0].length), known)] : [{ t: "p", of: [{ t: "text", text: n.value }] }];
      }
      case "code":
        return [{ t: "code", text: n.value }];
      case "blockquote":
        return [{ t: "quote", of: blocks(n.children) }];
      case "thematicBreak":
        return [{ t: "rule" }];
      case "list":
        return [{ t: "list", start: n.ordered ? (n.start ?? 1) : null, items: n.children.map((i) => blocks(i.children)) }];
      case "table": {
        const [head, ...rows] = n.children.map((r) => r.children.map((c) => inlines(c.children)));
        return [{ t: "table", head: head ?? [], rows }];
      }
      default:
        return [];
    }
  }
  return blocks(tree.children);
}

/** Kinds that no window can select: they have neither a card nor a panel. A link to one shows its name. */
const NOWHERE = ["concept", "project"];
/** Kinds that no canvas shows. */
const NO_CARD = [...NOWHERE, "source_system"];
export const isLink = ({ kind }: SubjectElement): boolean => !NOWHERE.includes(kind);
export const hasCard = ({ kind }: SubjectElement): boolean => !NO_CARD.includes(kind);

/** The elements an answer links, each once, in its order. */
export function linkedElements(tree: readonly Block[]): SubjectElement[] {
  const found = new Map<string, SubjectElement>();
  const inlines = (of: readonly Inline[]): void =>
    of.forEach((i) => {
      if (i.t === "element") found.set(i.element.id, i.element);
      else if ("of" in i) inlines(i.of);
    });
  const blocks = (of: readonly Block[]): void =>
    of.forEach((b) => {
      if (b.t === "p" || b.t === "heading") inlines(b.of);
      else if (b.t === "quote") blocks(b.of);
      else if (b.t === "list") b.items.forEach(blocks);
      else if (b.t === "table") [b.head, ...b.rows].forEach((row) => row.forEach(inlines));
    });
  blocks(tree);
  return [...found.values()];
}

/** An answer still on its way: a link not yet closed at its end shows its words, never half an address. */
export const whileWriting = (markdown: string): string => markdown.replace(/\[([^\][\n]*)(?:\](?:\([^()\n]*)?)?$/, "$1");
