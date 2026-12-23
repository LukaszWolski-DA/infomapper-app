import { describe, expect, it } from "vitest";
import { AGENT_MAX_BYTES, sized } from "./answer";

describe("an answer's size (slice 65, A6)", () => {
  it("gives the value with its JSON up to the limit, counted in UTF-8 bytes", () => {
    expect(sized({ a: "x" }, "less", 9)).toEqual({ ok: true, value: { a: "x" }, text: '{"a":"x"}' });
    // one character, two bytes
    expect(sized({ a: "ł" }, "less", 9)).toMatchObject({ ok: false, error: { code: "too_large" } });
  });

  it("refuses a larger one whole, with its size, the limit and how to ask for less", () => {
    const answer = sized("x".repeat(AGENT_MAX_BYTES), "Ask for fewer sections.");
    expect(answer).toEqual({ ok: false, error: { code: "too_large", message: "This answer has 201 kilobytes; the most is 200. Ask for fewer sections." } });
  });
});
