import { micromark } from "micromark";
import { describe, expect, it } from "vitest";
import { sanitizeRich } from "../model/rich-text";
import { richMarkdown } from "./rich-markdown";

/** The stored HTML in a form two equal contents share: white space around blocks and breaks, and a list item's paragraph. */
function normal(html: string | null): string {
  return (html ?? "")
    .replace(/\s+/g, " ")
    .replace(/\s*(<\/?(?:p|ul|ol|li|h4)>|<br>)\s*/g, "$1")
    .replace(/<li><p>/g, "<li>")
    .replace(/<\/p><\/li>/g, "</li>")
    .replace(/<\/p>(<[uo]l>)/g, "$1")
    .replace(/<li><p>/g, "<li>");
}

/** CommonMark back to HTML (raw inline HTML allowed, as slice 62 will read it), then the server's sanitizer. */
const back = (md: string) => sanitizeRich(micromark(md, { allowDangerousHtml: true })).html;

const roundTrips = (html: string) => {
  const md = richMarkdown(html)!;
  expect(normal(back(md)), md).toBe(normal(sanitizeRich(html).html));
};

describe("richMarkdown (D-S10)", () => {
  it("writes the subset as CommonMark", () => {
    expect(richMarkdown("<h4>Scope</h4><p>A <strong>bold</strong> and <em>italic</em> word.</p>")).toBe("#### Scope\n\nA **bold** and *italic* word.");
    expect(richMarkdown('<p>See <a href="https://example.com/a b(c)">the spec</a>.</p>')).toBe("See [the spec](https://example.com/a%20b%28c%29).");
    expect(richMarkdown("<p>one<br>two<br>three</p>")).toBe("one\\\ntwo\\\nthree");
    expect(richMarkdown("<p>m<sup>2</sup> and H<sub>2</sub>O</p>")).toBe("m<sup>2</sup> and H<sub>2</sub>O");
    expect(richMarkdown('<p><span class="tc-warn">Careful</span> here</p>')).toBe('<span class="tc-warn">Careful</span> here');
    expect(richMarkdown("<ul><li><p>a</p></li><li><p>b</p><ol><li><p>c</p></li><li><p>d</p></li></ol></li></ul>")).toBe("- a\n- b\n  1. c\n  2. d");
  });

  it("is null for nothing", () => {
    expect(richMarkdown(null)).toBeNull();
    expect(richMarkdown("")).toBeNull();
    expect(richMarkdown("<p>  </p>")).toBeNull();
  });

  it("escapes only what would become markup", () => {
    expect(richMarkdown("<p>cust_id stays, _edge_ and *star* and [x] and `c` and a\\b</p>")).toBe("cust_id stays, \\_edge\\_ and \\*star\\* and \\[x\\] and \\`c\\` and a\\\\b");
    expect(richMarkdown("<p># not a heading</p><p>- not a list</p><p>1. not numbered</p><p>&gt; not a quote</p>")).toBe(
      "\\# not a heading\n\n\\- not a list\n\n1\\. not numbered\n\n\\> not a quote",
    );
    expect(richMarkdown("<p>a &lt;b&gt; tag, R&amp;D, &amp;amp; and a &lt; b</p>")).toBe("a \\<b> tag, R&D, \\&amp; and a < b");
  });

  it("keeps emphasis readable by CommonMark: white space outside, an element where delimiters would not work", () => {
    expect(richMarkdown("<p>a<strong> b </strong>c</p>")).toBe("a **b** c");
    expect(richMarkdown('<p>x<strong>"quoted"</strong>y</p>')).toBe('x<strong>"quoted"</strong>y');
    expect(richMarkdown("<p><strong><em>both</em></strong></p>")).toBe("<strong>*both*</strong>");
  });

  it("puts two lists in a row apart", () => {
    expect(richMarkdown("<ul><li>a</li></ul><ul><li>b</li></ul>")).toBe("- a\n\n<!-- -->\n\n- b");
  });

  it("reads back to the same HTML (CommonMark, then sanitizeRich)", () => {
    for (const html of [
      "<h4>Scope</h4><p>A <strong>bold</strong> and <em>italic</em> word.</p>",
      '<p>See <a href="https://example.com/x">the spec</a> or <a href="mailto:a@b.c">mail</a>.</p>',
      "<p>one<br>two<br>three</p>",
      "<p>m<sup>2</sup> and H<sub>2</sub>O, <em>x<sup>n</sup></em></p>",
      '<p><span class="tc-warn">Careful</span>, <span class="tc-attn">note</span>, <span class="tc-ok">ok</span>, <span class="tc-info">info</span></p>',
      "<ul><li><p>a</p></li><li><p>b</p><ol><li><p>c</p></li><li><p>d<br>e</p></li></ol></li></ul><p>after</p>",
      "<ol><li><p>one</p></li><li><p>two</p></li><li><p>3</p></li><li><p>4</p></li><li><p>5</p></li><li><p>6</p></li><li><p>7</p></li><li><p>8</p></li><li><p>9</p></li><li><p>ten</p><ul><li><p>under ten</p></li></ul></li></ol>",
      "<p># not a heading</p><p>- not a list</p><p>1. not numbered</p><p>&gt; not a quote</p><p>=== not a line</p>",
      "<p>cust_id, _edge_, *star*, [x](y), `c`, a\\b, ~~gone~~, &lt;b&gt;, R&amp;D, &amp;amp;</p>",
      '<p>x<strong>"quoted"</strong>y and <strong><em>both</em></strong> and <em><strong>both</strong></em></p>',
      "<ul><li>a</li></ul><ul><li>b</li></ul>",
      "<p>Zażółć gęślą jaźń, Größe, 🙂 emoji</p>",
    ]) {
      roundTrips(html);
    }
  });

  it("gives the same text for the same HTML", () => {
    const html = "<h4>Rules</h4><ul><li><p><strong>Must</strong> hold</p></li></ul>";
    expect(richMarkdown(html)).toBe(richMarkdown(html));
  });
});
