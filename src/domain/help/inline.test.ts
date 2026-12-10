import { describe, expect, it } from "vitest";
import { helpMarkError, helpPlain, helpRuns } from "./inline";

describe("the help's inline marks", () => {
  it("reads labels, messages and code apart from the text", () => {
    expect(helpRuns("Press `Save`: «Saved.» with ⟦a + b⟧.")).toEqual([
      { kind: "text", text: "Press " },
      { kind: "label", text: "Save" },
      { kind: "text", text: ": " },
      { kind: "message", text: "Saved." },
      { kind: "text", text: " with " },
      { kind: "code", text: "a + b" },
      { kind: "text", text: "." },
    ]);
    expect(helpPlain("`A` «b» ⟦c⟧")).toBe("A b c");
  });

  it("keeps quotes and apostrophes inside a mark as written", () => {
    expect(helpRuns("⟦CASE TYPE WHEN 'E' THEN \"x\" END⟧")).toEqual([{ kind: "code", text: "CASE TYPE WHEN 'E' THEN \"x\" END" }]);
  });

  it("says what is wrong with a mark", () => {
    expect(helpMarkError("all `fine` «here» ⟦ok⟧")).toBeNull();
    expect(helpMarkError("open `never")).toMatch(/never closed/);
    expect(helpMarkError("empty ``")).toMatch(/empty/);
    expect(helpMarkError("«a `b` c»")).toMatch(/inside another/);
    expect(helpMarkError("a stray »")).toMatch(/without its opening/);
  });
});
