import { describe, expect, it } from "vitest";
import { richConflict, richSaveOutcome } from "./rich-save";

describe("the rich-text dialog's decisions (slice 43, slice 13's F4 and F6)", () => {
  it("closes on a stored save, keeps the text open on a stale or cut save, stays on any other refusal", () => {
    expect(richSaveOutcome({ ok: true, value: { version: 3 } })).toBe("close");
    expect(richSaveOutcome(true)).toBe("close");
    expect(richSaveOutcome({ ok: false, code: "stale_version" })).toBe("keep");
    expect(richSaveOutcome({ ok: false, code: "cut" })).toBe("keep");
    expect(richSaveOutcome({ ok: false, code: "forbidden" })).toBe("stay");
    expect(richSaveOutcome({ ok: false, code: "invalid" })).toBe("stay");
    expect(richSaveOutcome(undefined)).toBe("stay");
  });

  it("shows the conflict only after a refusal when the stored text changed since the dialog opened", () => {
    expect(richConflict(true, "<p>Theirs</p>", "<p>Mine before</p>")).toBe(true);
    expect(richConflict(true, null, "<p>Mine before</p>")).toBe(true); // cleared meanwhile
    expect(richConflict(true, "<p>Same</p>", "<p>Same</p>")).toBe(false); // "Not saved"
    expect(richConflict(false, "<p>Theirs</p>", "<p>Mine before</p>")).toBe(false);
  });
});
