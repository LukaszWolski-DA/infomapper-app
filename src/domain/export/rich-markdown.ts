// Rich text as Markdown (slice 61, D-S10 (b), Łukasz's answers of 16 and 17 December 2026): the subset the editor and
// the server keep (`sanitizeRich`, `src/domain/model/rich-text.ts`: paragraphs, h4 headings, bold, italic, bulleted and
// numbered lists, nested, links, line breaks, superscript, subscript and the four text colours) written as CommonMark,
// deterministically, so that slice 62 can read it back to the same HTML.
//
// The rules (the format's doc, `docs/formats/model-v1.md`, repeats them):
// - blocks separated by one blank line; an h4 is `#### `; a list item `- ` or `1. `, `2. `…, its further lines and its
//   nested lists indented by its marker's width; two lists in a row are kept apart by `<!-- -->`;
// - bold `**…**`, italic `*…*`; where CommonMark would not read the delimiters as emphasis (a punctuation mark inside
//   next to a letter outside, or another delimiter at the edge), the HTML element `<strong>`/`<em>` instead;
// - a link `[text](url)` with spaces, `(`, `)`, `<` and `>` in the URL percent-encoded;
// - a line break a backslash at the line's end; none at a block's start or end;
// - superscript and subscript as inline `<sup>…</sup>`, `<sub>…</sub>`; a colour as `<span class="tc-…">…</span>`;
// - runs of white space as one space (HTML's reading); text escaped only where it would become markup.
// Pure; htmlparser2 parses, as `sanitizeRich` does.

import { Parser } from "htmlparser2";
import { sanitizeRich } from "../model/rich-text";

type Node = { tag: string; attrs: Record<string, string>; children: Node[] } | { text: string };
type Element = Extract<Node, { tag: string }>;

function parse(html: string): Node[] {
  const root: Element = { tag: "#root", attrs: {}, children: [] };
  const stack: Element[] = [root];
  const parser = new Parser(
    {
      onopentag(name, attrs) {
        const el: Element = { tag: name, attrs, children: [] };
        stack[stack.length - 1]!.children.push(el);
        stack.push(el);
      },
      ontext(text) {
        // htmlparser2 gives a text in pieces around each entity: one node, so escaping sees its neighbours
        const children = stack[stack.length - 1]!.children;
        const last = children.at(-1);
        if (last && "text" in last) children[children.length - 1] = { text: last.text + text };
        else children.push({ text });
      },
      onclosetag() {
        if (stack.length > 1) stack.pop();
      },
    },
    { decodeEntities: true, lowerCaseTags: true, lowerCaseAttributeNames: true },
  );
  parser.write(html);
  parser.end();
  return root.children;
}

// ---- inline ----

const BR = "\u0000";
const isSpace = (c: string) => c === "" || /\s/u.test(c);
const isPunct = (c: string) => /[\p{P}\p{S}]/u.test(c);

/** Text as Markdown: what would become markup escaped, nothing else (`cust_id` stays). */
function escapeText(s: string): string {
  let out = "";
  const chars = [...s];
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i]!;
    const prev = chars[i - 1] ?? "";
    const next = chars[i + 1] ?? "";
    if ("\\`*[]~".includes(c)) out += `\\${c}`;
    // `_` is emphasis only at a word's edge
    else if (c === "_" && !(/[\p{L}\p{N}]/u.test(prev) && /[\p{L}\p{N}]/u.test(next))) out += "\\_";
    // `<` may open a tag or an autolink; `&` an entity
    else if (c === "<" && /[A-Za-z/!?]/.test(next)) out += "\\<";
    else if (c === "&" && /^#?[A-Za-z0-9]+;/.test(chars.slice(i + 1, i + 34).join(""))) out += "\\&";
    else out += c;
  }
  return out;
}

/** A URL inside `(…)`: the characters that would end or break it percent-encoded. */
const linkUrl = (href: string) => href.replace(/[ ()<>]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")}`);

interface Mark {
  readonly tag: "strong" | "em";
  readonly inner: string;
}
type Piece = string | Mark;

/** The inline nodes as pieces: text, finished markup, and marks whose delimiters depend on their neighbours. */
function pieces(nodes: readonly Node[]): Piece[] {
  const out: Piece[] = [];
  for (const n of nodes) {
    if ("text" in n) {
      out.push(escapeText(n.text.replace(/\s+/gu, " ")));
      continue;
    }
    switch (n.tag) {
      case "br":
        out.push(BR);
        break;
      case "strong":
      case "em": {
        const inner = joined(pieces(n.children));
        // white space at the edges goes outside the delimiters, or they would not be read as emphasis
        const lead = /^[ \u0000]*/.exec(inner)![0];
        const trail = /[ \u0000]*$/.exec(inner.slice(lead.length))![0];
        const core = inner.slice(lead.length, inner.length - trail.length);
        out.push(lead);
        if (core) out.push({ tag: n.tag, inner: core });
        out.push(trail);
        break;
      }
      case "a":
        out.push(`[${joined(pieces(n.children))}](${linkUrl(n.attrs.href ?? "")})`);
        break;
      case "sup":
      case "sub":
        out.push(`<${n.tag}>${joined(pieces(n.children))}</${n.tag}>`);
        break;
      case "span":
        out.push(`<span class="${n.attrs.class ?? ""}">${joined(pieces(n.children))}</span>`);
        break;
      default:
        // nothing else reaches here after `sanitizeRich`; keep the text
        out.push(...pieces(n.children));
    }
  }
  return out;
}

/** The pieces as one text: each mark with `*` delimiters where CommonMark reads them as emphasis, else its element. */
function joined(list: readonly Piece[]): string {
  let out = "";
  for (let i = 0; i < list.length; i++) {
    const p = list[i]!;
    if (typeof p === "string") {
      out += p;
      continue;
    }
    const nextPiece = list.slice(i + 1).find((x) => typeof x !== "string" || x !== "");
    const before = out ? [...out].at(-1)! : "";
    const after = nextPiece === undefined ? "" : typeof nextPiece === "string" ? [...nextPiece][0]! : "*";
    const first = [...p.inner][0]!;
    const last = [...p.inner].at(-1)!;
    // CommonMark's flanking rules for `*` (left-flanking opener, right-flanking closer); a delimiter at the edge inside
    // would be read with this one and swap the nesting, so it takes the element too
    const opens = !isSpace(first) && (!isPunct(first) || isSpace(before) || isPunct(before) || before === BR);
    const closes = !isSpace(last) && (!isPunct(last) || isSpace(after) || isPunct(after) || after === BR);
    const nested = /^[*_]|[*_]$/.test(p.inner) && !/\\[*_]$/.test(p.inner);
    const d = p.tag === "strong" ? "**" : "*";
    out += opens && closes && !nested ? `${d}${p.inner}${d}` : `<${p.tag}>${p.inner}</${p.tag}>`;
  }
  return out;
}

/** A line that would start a block: its marker escaped (`#`, `>`, `+`, `-`, `=`, `1.`). */
const escapeLineStart = (line: string) => line.replace(/^([#>+=-])/, "\\$1").replace(/^(\d{1,9})([.)])/, "$1\\$2");

/** Inline content as lines (a line break ends a line with a backslash), or null when it holds no text. */
function inline(nodes: readonly Node[], breaks: boolean): string | null {
  const text = joined(pieces(nodes));
  const lines = text.split(BR).map((l) => l.trim());
  // no line break at a block's start or end; inside a heading a break is a space
  while (lines.length && !lines[0]) lines.shift();
  while (lines.length && !lines.at(-1)) lines.pop();
  if (!lines.length) return null;
  if (!breaks) return escapeLineStart(lines.join(" ").replace(/ {2,}/g, " "));
  return lines.map((l, i) => `${escapeLineStart(l)}${i < lines.length - 1 ? "\\" : ""}`).join("\n");
}

// ---- blocks ----

const BLOCKS = new Set(["p", "h4", "ul", "ol"]);
const isBlock = (n: Node) => "tag" in n && BLOCKS.has(n.tag);

/** Loose inline nodes between blocks become a paragraph, as `sanitizeRich` does. */
function asBlocks(nodes: readonly Node[]): Element[] {
  const out: Element[] = [];
  let loose: Node[] = [];
  const flush = () => {
    if (loose.length) out.push({ tag: "p", attrs: {}, children: loose });
    loose = [];
  };
  for (const n of nodes) {
    if (isBlock(n)) {
      flush();
      out.push(n as Element);
    } else if ("tag" in n && n.tag === "li") {
      flush();
      out.push({ tag: "ul", attrs: {}, children: [n] });
    } else loose.push(n);
  }
  flush();
  return out;
}

const isList = (b: Element) => b.tag === "ul" || b.tag === "ol";

function block(b: Element): string | null {
  if (b.tag === "h4") {
    const text = inline(b.children, false);
    return text === null ? null : `#### ${text}`;
  }
  if (isList(b)) return list(b);
  return inline(b.children, true);
}

/** Blocks joined: a blank line between them, none before a nested list; `<!-- -->` between two lists in a row. */
function blocks(list: readonly Element[], tight: boolean): string | null {
  const parts: { text: string; list: boolean }[] = [];
  for (const b of list) {
    const text = block(b);
    if (text !== null) parts.push({ text, list: isList(b) });
  }
  if (!parts.length) return null;
  let out = parts[0]!.text;
  for (let i = 1; i < parts.length; i++) {
    const [prev, cur] = [parts[i - 1]!, parts[i]!];
    if (prev.list && cur.list) out += `\n\n<!-- -->\n\n${cur.text}`;
    else if (tight && cur.list) out += `\n${cur.text}`;
    else out += `\n\n${cur.text}`;
  }
  return out;
}

function list(l: Element): string | null {
  const items = l.children.filter((n): n is Element => "tag" in n && n.tag === "li");
  if (!items.length) return null;
  return items
    .map((item, i) => {
      const marker = l.tag === "ol" ? `${i + 1}. ` : "- ";
      const body = blocks(asBlocks(item.children), true) ?? "";
      const pad = " ".repeat(marker.length);
      const lines = body.split("\n");
      return [`${marker}${lines[0]}`.trimEnd(), ...lines.slice(1).map((line) => (line ? `${pad}${line}` : ""))].join("\n");
    })
    .join("\n");
}

/**
 * Stored rich text (`*_html`) as CommonMark, or null when it holds nothing. The HTML is put through `sanitizeRich` first,
 * so whatever a row holds, only the subset is written.
 */
export function richMarkdown(html: string | null | undefined): string | null {
  const clean = sanitizeRich(html).html;
  if (!clean) return null;
  return blocks(asBlocks(parse(clean)), false);
}
