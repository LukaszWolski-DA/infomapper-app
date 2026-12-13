// chore/help-labels-test-speed: `presentIn` answers exactly what `text.includes(needle)` answers, for every needle at once.

import { describe, expect, it } from "vitest";
import { presentIn } from "./lib/substring-index";

const asIncludes = (text: string, needles: string[]) => new Set(needles.filter((n) => n.length > 0 && text.includes(n)));

describe("presentIn", () => {
  it("finds overlapping, nested and repeated needles, and none that is absent", () => {
    const text = "Move up · Move down · `Mappings included` «All mappings; drafts are marked.»";
    const needles = ["Move up", "Move", "ove do", "Mappings included", "Mappings", "drafts are marked.", "«All", "Move sideways", "", "Mappings included"];
    expect(presentIn(text, needles)).toEqual(asIncludes(text, needles));
  });

  it("matches non-ASCII units (quotes, ellipses, Polish letters) as includes does", () => {
    const text = "Zmiany od “Stage 1 sign-off” · Paste attribute “…” · Słownik danych";
    const needles = ["“Stage 1", "attribute “", "“…”", "Słownik", "łow", "Zmiany od “X", "danych"];
    expect(presentIn(text, needles)).toEqual(asIncludes(text, needles));
  });

  it("agrees with includes on random texts and needles", () => {
    let seed = 7;
    const rand = (n: number) => ((seed = (seed * 1103515245 + 12345) % 2147483648) % n);
    const alphabet = "abcaé“ ";
    const word = (len: number) => Array.from({ length: len }, () => alphabet[rand(alphabet.length)]).join("");
    for (let round = 0; round < 50; round++) {
      const text = word(400);
      const needles = Array.from({ length: 30 }, () => word(1 + rand(6)));
      expect(presentIn(text, needles), `round ${round}`).toEqual(asIncludes(text, needles));
    }
  });
});
