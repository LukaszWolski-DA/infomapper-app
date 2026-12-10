// Slice 49 (S49-03): the left panel's tabs in one row, the rest in "More ▾", the chosen one always in the row.
import { describe, expect, it } from "vitest";
import { tabsInRow } from "./tabs-fit";

const W = [60, 70, 100, 50]; // Model, Sources, Requirements, Cube

describe("tabsInRow (S49-03)", () => {
  it("shows every tab when they fit, with no More", () => {
    expect(tabsInRow(W, 300, 0, 60, 2)).toEqual({ shown: [0, 1, 2, 3], hidden: [] });
    expect(tabsInRow(W, 286, 3, 60, 2)).toEqual({ shown: [0, 1, 2, 3], hidden: [] });
  });

  it("puts the last tabs into More when they do not fit, room left for More", () => {
    // 285 px: 286 needed; with More (60) and a gap the row has 223: 60 + 2 + 70 = 132, + 102 = 234 does not fit
    expect(tabsInRow(W, 285, 0, 60, 2)).toEqual({ shown: [0, 1], hidden: [2, 3] });
  });

  it("keeps the chosen tab in the row in place of the last that would stand there", () => {
    expect(tabsInRow(W, 285, 3, 60, 2)).toEqual({ shown: [0, 1, 3], hidden: [2] });
    expect(tabsInRow(W, 200, 2, 60, 2)).toEqual({ shown: [2], hidden: [0, 1, 3] });
  });

  it("shows the chosen tab alone when nothing else fits", () => {
    expect(tabsInRow(W, 120, 2, 60, 2)).toEqual({ shown: [2], hidden: [0, 1, 3] });
  });
});
