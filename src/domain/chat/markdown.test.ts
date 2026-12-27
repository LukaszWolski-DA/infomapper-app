// S70-04 (slice 70, D-T5, D-T6): an answer's Markdown as the window draws it: nothing outside its few kinds, no link the
// conversation does not know, no address hidden behind words.

import { describe, expect, it } from "vitest";
import { answerTree, plainText, whileWriting, type Block, type Inline } from "./markdown";

const ID = "01a1d000-0000-7000-8000-00000000000a";
const known = new Map([[ID, { kind: "attribute", id: ID, name: "Rental.price" }]]);
const line = (md: string): readonly Inline[] => {
  const first = answerTree(md, known)[0] as Extract<Block, { t: "p" | "heading" }>;
  return first.of;
};

describe("the kinds an answer may have", () => {
  it("reads paragraphs, lists, tables, code and the marks", () => {
    expect(answerTree("# Head\n\nOne **two** *three* `four`\n\n1. a\n2. b\n\n- c\n\n| A | B |\n|---|---|\n| 1 | **x** |\n\n```sql\nselect 1\n```\n\n> q\n\n---", known).map((b) => b.t)).toEqual(["heading", "p", "list", "list", "table", "code", "quote", "rule"]);
    expect(line("**From the model**: it is so. **Assumption.** It may be.")).toEqual([
      { t: "mark", mark: "model" },
      { t: "text", text: ": it is so. " },
      { t: "mark", mark: "assumption" },
      { t: "text", text: " It may be." },
    ]);
    expect(line("**Assumptions** here")[0]).toMatchObject({ t: "strong" });
  });

  it("draws a plain <br> as a line break, in a table's cell too", () => {
    for (const br of ["<br>", "<br/>", "<br />", "<BR>", "<Br />"]) {
      expect(line(`a${br}b`), br).toEqual([{ t: "text", text: "a" }, { t: "break" }, { t: "text", text: "b" }]);
      const table = answerTree(`| A |\n|---|\n| x${br}**y** |`, known)[0] as Extract<Block, { t: "table" }>;
      expect(table.rows, br).toEqual([[[{ t: "text", text: "x" }, { t: "break" }, { t: "strong", of: [{ t: "text", text: "y" }] }]]]);
    }
    // a line end written beside it is no second break; on a line of its own it leaves the lines below it as they are
    expect(line("a<br>\nb")).toEqual([{ t: "text", text: "a" }, { t: "break" }, { t: "text", text: "b" }]);
    expect(answerTree(`<br>\nSee [x](im:${ID})`, known)).toEqual([
      { t: "p", of: [{ t: "break" }] },
      { t: "p", of: [{ t: "text", text: "See " }, { t: "element", element: known.get(ID) }] },
    ]);
  });

  it("keeps a <br> with anything in it, a closing one, one in code and every other tag as text", () => {
    for (const tag of ['<br onclick="alert(1)">', '<br class="x"/>', "</br>", "<b>", "<hr>", "<wbr>"]) {
      expect(plainText(line(`a${tag}b`)), tag).toBe(`a${tag}b`);
      expect(line(`a${tag}b`).every((i) => i.t === "text"), tag).toBe(true);
    }
    expect(answerTree('<br onclick="alert(1)">', known)).toEqual([{ t: "p", of: [{ t: "text", text: '<br onclick="alert(1)">' }] }]);
    expect(line("`<br>`")).toEqual([{ t: "code", text: "<br>" }]);
  });

  it("keeps HTML as text and an image as its words", () => {
    expect(line('a <img src="https://x.example/p" onerror="alert(1)"> b').every((i) => i.t === "text")).toBe(true);
    expect(answerTree("<script>alert(1)</script>", known)).toEqual([{ t: "p", of: [{ t: "text", text: "<script>alert(1)</script>" }] }]);
    expect(line("![a chart](https://x.example/p.png)")).toEqual([{ t: "text", text: "a chart" }]);
  });
});

describe("links", () => {
  it("an element's only with an id the conversation knows, under InfoMapper's name", () => {
    expect(line(`[the price](im:${ID.toUpperCase()})`)).toEqual([{ t: "element", element: known.get(ID) }]);
    expect(line("[made up](im:01a1d000-0000-7000-8000-00000000000b)")).toEqual([{ t: "text", text: "made up" }]);
  });

  it("an outside one with its whole address, http and https only", () => {
    expect(line("[your bank](https://evil.example/login?a=1)")).toEqual([{ t: "outside", href: "https://evil.example/login?a=1", host: "evil.example", of: [{ t: "text", text: "your bank" }] }]);
    for (const url of ["javascript:alert(1)", "data:text/html,x", "/w/other", "file:///c:/x"]) expect(line(`[words](${url})`), url).toEqual([{ t: "text", text: "words" }]);
    expect(plainText(line("[words][ref]\n\n[ref]: https://evil.example"))).toBe("words");
  });

  it("still being written: words, never half an address", () => {
    expect(whileWriting("See [the pri")).toBe("See the pri");
    expect(whileWriting("See [the price](im:01a1")).toBe("See the price");
    expect(whileWriting("See [the price]")).toBe("See the price");
    expect(whileWriting(`See [the price](im:${ID}) and`)).toBe(`See [the price](im:${ID}) and`);
  });
});
