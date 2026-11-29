import { describe, expect, it } from "vitest";
import { codeSpan, escapeLineStart, escapeText, exportFileName, frontMatter, localTimestamp, tableLines } from "./markdown";

describe("Markdown's shared pieces (slice 41, § 6)", () => {
  it("names a file by D-86's rule with any extension and fallback", () => {
    expect(exportFileName("Źródło: Kanton Basel – Straße", "md", "document")).toBe("zrodlo-kanton-basel-strasse.md");
    expect(exportFileName("Lineage: REQ-102 «e-mail»", "csv", "infocatalog")).toBe("lineage-req-102-e-mail.csv");
    expect(exportFileName("–––", "csv", "infocatalog")).toBe("infocatalog.csv");
    expect(exportFileName("", "md", "document")).toBe("document.md");
  });

  it("writes a front matter with every value double-quoted", () => {
    expect(frontMatter([["view", "Lineage table"], ["row_filter", 'a "b" | c']])).toBe('---\nview: "Lineage table"\nrow_filter: "a \\"b\\" | c"\n---');
    expect(frontMatter([])).toBe("---\n---");
  });

  it("writes a table's lines with empty cells as one space", () => {
    expect(tableLines(["Kind", "Item"], [["Entity", "`Customer`"], ["", " x "]])).toBe("| Kind | Item |\n| --- | --- |\n| Entity | `Customer` |\n| | x |");
    expect(tableLines(["A"], [])).toBe("| A |\n| --- |");
  });

  it("escapes markup, a line's start, and fences code by its backticks", () => {
    expect(escapeText("a|b *c* cust_id _x")).toBe("a\\|b \\*c\\* cust_id \\_x");
    expect(escapeLineStart("# not a heading")).toBe("\\# not a heading");
    expect(escapeLineStart("1. not a list")).toBe("1\\. not a list");
    expect(codeSpan("a`b", true)).toBe("``a`b``");
    expect(codeSpan("x | y", true)).toBe("`x \\| y`");
  });

  it("stamps a time to the minute with its offset", () => {
    expect(localTimestamp(new Date(2026, 10, 29, 9, 5))).toMatch(/^2026-11-29T09:05[+-]\d{2}:\d{2}$/);
  });
});
