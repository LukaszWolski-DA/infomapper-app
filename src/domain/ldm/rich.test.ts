import { describe, expect, it } from "vitest";
import { richMarkdown } from "../export/rich-markdown";
import { sanitizeRich } from "../model/rich-text";
import { ldmRich } from "./rich";

describe("ldmRich (§6)", () => {
  it("reads plain text as one paragraph", () => {
    expect(ldmRich("What we sell.")).toEqual({ html: "<p>What we sell.</p>", text: "What we sell.", lostText: false });
    expect(ldmRich(null)).toEqual({ html: null, text: null, lostText: false });
    expect(ldmRich("  ")).toEqual({ html: null, text: null, lostText: false });
  });

  it("gives back the stored HTML of model/v1's Markdown, the whole subset", () => {
    const html = '<h4>Scope</h4><p>A <strong>bold</strong> and <em>italic</em> m<sup>2</sup> H<sub>2</sub>O, <span class="tc-warn">careful</span>, <a href="https://example.com/a">the spec</a>.<br>Next line.</p><ul><li><p>a</p></li><li><p>b</p><ol><li><p>c</p></li></ol></li></ul>';
    const back = ldmRich(richMarkdown(html));
    const words = (t: string | null) => (t ?? "").replace(/\s+/g, "");
    expect(words(back.text)).toBe(words(sanitizeRich(html).text));
    expect(back.html).toContain('<span class="tc-warn">careful</span>');
    expect(back.html).toContain("<sup>2</sup>");
    expect(back.lostText).toBe(false);
  });

  it("says when text other than markup was lost (D-T13)", () => {
    expect(ldmRich("Keeps <customer> as a word.").lostText).toBe(true);
    expect(ldmRich("# A heading\n\nText.").lostText).toBe(false);
    expect(ldmRich("1. first\n2. second").lostText).toBe(false);
  });
});
