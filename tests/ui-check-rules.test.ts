// Slice 37 (S37-03): the check script's rules (scripts/lib/ui-check-rules.ts).
import { describe, expect, it } from "vitest";
import { coversOver, isCutWithoutEllipsis, kindKey, kinds, overlaps, pastTheEdge, shownText, smallTargets, spilling, crowdedTexts, type Box, type Control, type Cover } from "../scripts/lib/ui-check-rules";

let next = 0;
const look = { height: 28, fontSize: 12, radius: 8, borderWidth: 1, borderColor: "rgb(226, 230, 235)" };
function control(rect: Box, o: Partial<Control> = {}): Control {
  return { id: ++next, kind: "button", tag: "button", testId: null, text: "", rect, visible: rect, inside: [], inline: false, exempt: null, look, spill: 0, textBox: null, coveredBy: null, ...o };
}

describe("overlaps", () => {
  it("reports two controls covering each other by more than 2 px in both directions", () => {
    const a = control({ x: 0, y: 0, w: 60, h: 24 }), b = control({ x: 50, y: 0, w: 60, h: 24 });
    expect(overlaps([a, b]).map((o) => [o.a.id, o.b.id, o.w, o.h])).toEqual([[a.id, b.id, 10, 24]]);
  });
  it("ignores 2 px or less, a control inside another, one not shown and an exempt one", () => {
    const a = control({ x: 0, y: 0, w: 60, h: 24 });
    const touching = control({ x: 58, y: 0, w: 60, h: 24 });
    const child = control({ x: 10, y: 2, w: 20, h: 20 }, { inside: [a.id] });
    const hidden = control({ x: 0, y: 0, w: 60, h: 24 }, { visible: null });
    const card = control({ x: 0, y: 0, w: 60, h: 24 }, { exempt: "canvas card" });
    const underPanel = control({ x: 0, y: 0, w: 60, h: 24 }, { coveredBy: "other" });
    expect(overlaps([a, touching, child, hidden, card, underPanel])).toEqual([]);
  });
  it("a control under a panel is not judged for its size or its text's neighbours either (slice 38)", () => {
    const tiny = control({ x: 0, y: 0, w: 4, h: 4 }, { coveredBy: "other" });
    const field = control({ x: 6, y: 0, w: 100, h: 24 }, { textBox: { x: 6, y: 4, w: 90, h: 16 } });
    const word = control({ x: 0, y: 0, w: 4, h: 4 }, { coveredBy: "other", textBox: { x: 0, y: 4, w: 5.5, h: 16 } });
    expect(smallTargets([tiny, field])).toEqual([]);
    expect(crowdedTexts([word, field])).toEqual([]);
  });
  it("a pop-over over the page hides what it covers; two controls in it, or two below it, still collide", () => {
    const row = control({ x: 0, y: 0, w: 200, h: 24 });
    const item = control({ x: 10, y: 4, w: 200, h: 28 }, { floating: true });
    const underItem = control({ x: 0, y: 40, w: 200, h: 24 }, { coveredBy: 99 });
    const overUnder = control({ x: 10, y: 44, w: 200, h: 28 }, { floating: true });
    const twin = control({ x: 20, y: 50, w: 200, h: 28 }, { floating: true });
    // the row below is not covered at its centre: both are seen, they collide
    expect(overlaps([row, item]).length).toBe(1);
    // the covered one is under the pop-over: no collision with it; the two items in the pop-over do collide
    expect(overlaps([underItem, overUnder, twin]).map((o) => [o.a.id, o.b.id])).toEqual([[overUnder.id, twin.id]]);
  });
  it("compares the shown parts: a control scrolled out of its list does not overlap", () => {
    const a = control({ x: 0, y: 0, w: 60, h: 24 });
    const scrolled = control({ x: 0, y: 0, w: 60, h: 24 }, { visible: { x: 0, y: 30, w: 60, h: 0.5 } });
    expect(overlaps([a, scrolled])).toEqual([]);
  });
});

describe("spilling", () => {
  it("reports a control whose text runs more than 2 px out of its box", () => {
    const tab = control({ x: 0, y: 0, w: 53, h: 24 }, { spill: 25 });
    const fits = control({ x: 60, y: 0, w: 53, h: 24 }, { spill: 1 });
    expect(spilling([tab, fits]).map((c) => c.id)).toEqual([tab.id]);
  });
});

describe("crowded texts", () => {
  it("reports the words of two tabs side by side less than 8 px apart, not those 8 px or more apart or on another line", () => {
    const sources = control({ x: 60, y: 0, w: 53, h: 30 }, { kind: "tab", textBox: { x: 62, y: 8, w: 49, h: 15 } });
    const requirements = control({ x: 115, y: 0, w: 80, h: 30 }, { kind: "tab", textBox: { x: 113, y: 8, w: 78, h: 15 } });
    const cube = control({ x: 197, y: 0, w: 40, h: 30 }, { kind: "tab", textBox: { x: 205, y: 8, w: 30, h: 15 } });
    const below = control({ x: 113, y: 40, w: 40, h: 30 }, { kind: "tab", textBox: { x: 113, y: 48, w: 30, h: 15 } });
    expect(crowdedTexts([sources, requirements, cube, below]).map((c) => [c.a.id, c.b.id, c.gap])).toEqual([[sources.id, requirements.id, 2]]);
  });
});

describe("past the edge", () => {
  it("reports a shown part past the left or right edge, not one inside", () => {
    const inside = control({ x: 0, y: 0, w: 100, h: 24 });
    const right = control({ x: 350, y: 0, w: 60, h: 24 });
    const left = control({ x: -10, y: 0, w: 60, h: 24 });
    expect(pastTheEdge([inside, right, left], 390).map((c) => c.id)).toEqual([right.id, left.id]);
  });
});

describe("small targets", () => {
  it("reports a button under 24 px, with WCAG's spacing exception when its circle touches nothing", () => {
    const lone = control({ x: 0, y: 0, w: 17, h: 17 });
    const crowdedA = control({ x: 100, y: 0, w: 18, h: 18 });
    const crowdedB = control({ x: 120, y: 0, w: 18, h: 18 });
    const big = control({ x: 200, y: 0, w: 28, h: 28 });
    expect(smallTargets([lone, crowdedA, crowdedB, big]).map((s) => [s.control.id, s.spaced])).toEqual([
      [lone.id, true],
      [crowdedA.id, false],
      [crowdedB.id, false],
    ]);
  });
  it("leaves out fields, drop-downs, links inside a sentence and exempt controls", () => {
    const field = control({ x: 0, y: 0, w: 100, h: 20 }, { kind: "field" });
    const inline = control({ x: 0, y: 40, w: 30, h: 16 }, { kind: "link", inline: true });
    const card = control({ x: 0, y: 80, w: 10, h: 10 }, { exempt: "canvas card" });
    expect(smallTargets([field, inline, card])).toEqual([]);
  });
});

describe("cut text", () => {
  it("is clipped, wider than its box and without an ellipsis", () => {
    expect(isCutWithoutEllipsis({ overflowX: "hidden", textOverflow: "clip", scrollWidth: 120, clientWidth: 80 })).toBe(true);
    expect(isCutWithoutEllipsis({ overflowX: "hidden", textOverflow: "ellipsis", scrollWidth: 120, clientWidth: 80 })).toBe(false);
    expect(isCutWithoutEllipsis({ overflowX: "visible", textOverflow: "clip", scrollWidth: 120, clientWidth: 80 })).toBe(false);
    expect(isCutWithoutEllipsis({ overflowX: "clip", textOverflow: "clip", scrollWidth: 81, clientWidth: 80 })).toBe(false);
  });
});

describe("kinds", () => {
  it("groups by what a control is, its height, font size, radius and edge", () => {
    const a = control({ x: 0, y: 0, w: 60, h: 28 });
    const b = control({ x: 0, y: 40, w: 90, h: 28 });
    const c = control({ x: 0, y: 80, w: 60, h: 32 }, { look: { ...look, height: 32 } });
    const f = control({ x: 0, y: 120, w: 60, h: 32 }, { kind: "field", look: { ...look, borderWidth: 0 } });
    expect(kindKey(a)).toBe("button · h 28 · font 12 · radius 8 · edge 1px rgb(226, 230, 235)");
    expect(kindKey(f)).toBe("field · h 28 · font 12 · radius 8 · edge none");
    expect(kinds([a, b, c, f]).map((k) => [k.kind, k.count])).toEqual([
      ["button", 2],
      ["button", 1],
      ["field", 1],
    ]);
  });
});

// fix/ui-check-cover (Łukasz, slice 40): three false findings of slice 40's screens, reproduced from their numbers, and
// probes that a real overlap or a real crowding is still caught.
describe("covers: a drawer over its scrim and an open pop-over hide the page under them", () => {
  /** The page's controls and the covers' own, with `under` filled as the script fills it. */
  const judged = (covers: readonly Cover[], cs: readonly Control[]) => cs.map((c) => ({ ...c, under: coversOver(c.cover ?? null, c.visible, covers) }));

  it("the drawer at 390 px: a lineage node is not crowded with a kind tab under the drawer (S40's catalog-drawer-lineage)", () => {
    const drawer: Cover = { box: { x: 0, y: 48, w: 390, h: 752 } };
    // the tab's centre lies under the drawer's node chip, so `coveredBy` is that chip's id, not "other"
    const node = control({ x: 32, y: 300, w: 120, h: 24 }, { cover: 0, floating: true, textBox: { x: 40, y: 304, w: 104, h: 16 } });
    const tab = control({ x: 146, y: 296, w: 90, h: 30 }, { kind: "tab", coveredBy: node.id, textBox: { x: 145.6, y: 304, w: 80, h: 16 } });
    expect(crowdedTexts([node, tab])).toHaveLength(1); // the finding as step 3 had it, 1.6 px apart
    expect(crowdedTexts(judged([drawer], [node, tab]))).toEqual([]);
    expect(overlaps(judged([drawer], [node, tab]))).toEqual([]);
  });

  it("a facet chip's list at 1,280 and 1,920 px: a check box over a kind tab's corner is no overlap, and it stays spaced (S40's catalog-filters-popover)", () => {
    const popover: Cover = { box: { x: 300, y: 180, w: 240, h: 120 } };
    const tab = control({ x: 180, y: 160, w: 140, h: 30 }, { kind: "tab", textBox: { x: 190, y: 167, w: 120, h: 16 } });
    const web = control({ x: 310, y: 186, w: 13, h: 13 }, { kind: "check", cover: 0, floating: true });
    const crm = control({ x: 310, y: 214, w: 13, h: 13 }, { kind: "check", cover: 0, floating: true });
    expect(overlaps([tab, web])).toHaveLength(1); // the finding as step 4 had it, 13 × 13 px
    const cs = judged([popover], [tab, web, crm]);
    expect(cs[0]!.under).toEqual([0]);
    expect(overlaps(cs)).toEqual([]);
    expect(smallTargets(cs).map((t) => t.spaced)).toEqual([true, true]);
  });

  it("still catches a real overlap: two controls in one cover, two on the page under it, and a drawer whose scrim is hidden", () => {
    const popover: Cover = { box: { x: 0, y: 0, w: 300, h: 200 } };
    const a = control({ x: 10, y: 10, w: 100, h: 28 }, { cover: 0, floating: true });
    const b = control({ x: 60, y: 20, w: 100, h: 28 }, { cover: 0, floating: true });
    const p = control({ x: 10, y: 100, w: 100, h: 28 });
    const q = control({ x: 60, y: 110, w: 100, h: 28 });
    expect(overlaps(judged([popover], [a, b, p, q])).map((o) => [o.a.id, o.b.id])).toEqual([[a.id, b.id], [p.id, q.id]]);
    // above 1,100 px the scrim is hidden and the drawer is no cover: the page beside it is laid out with room
    const node = control({ x: 700, y: 300, w: 120, h: 24 }, { floating: true });
    const tab = control({ x: 650, y: 296, w: 90, h: 30 }, { kind: "tab" });
    expect(overlaps(judged([], [node, tab]))).toHaveLength(1);
  });

  it("a later cover lies over an earlier one, not under it", () => {
    const covers: Cover[] = [{ box: { x: 0, y: 0, w: 500, h: 500 } }, { box: { x: 100, y: 100, w: 100, h: 100 } }];
    expect(coversOver(null, { x: 120, y: 120, w: 10, h: 10 }, covers)).toEqual([0, 1]);
    expect(coversOver(0, { x: 120, y: 120, w: 10, h: 10 }, covers)).toEqual([1]);
    expect(coversOver(1, { x: 120, y: 120, w: 10, h: 10 }, covers)).toEqual([]);
    expect(coversOver(null, { x: 600, y: 0, w: 10, h: 10 }, covers)).toEqual([]);
    expect(coversOver(null, null, covers)).toEqual([]);
  });
});

describe("text cut with an ellipsis ends inside its clip", () => {
  // a condition chip at 390 px: its text button clips with 10 px of padding (px-2.5), ✕ sits right after it
  const edit: Box = { x: 16, y: 200, w: 300, h: 30 };
  const part = { box: { x: 26, y: 207, w: 560, h: 16 }, clips: [{ x: 26, y: 200, w: 280, h: 30 }] };

  it("a cut chip's text and its ✕ are not words run together (S40's catalog-conditions-open)", () => {
    const shown = shownText(edit, [part])!;
    expect(shown).toEqual({ x: 26, y: 207, w: 280, h: 16 });
    const text = control(edit, { textBox: shown });
    const x = control({ x: 316, y: 200, w: 24, h: 30 }, { textBox: { x: 323.6, y: 207, w: 10, h: 16 } });
    expect(crowdedTexts([text, x])).toEqual([]);
    // measured at the control's edge, as before the fix, the gap was 7.6 px: the finding step 5 had
    expect(crowdedTexts([control(edit, { textBox: { x: 26, y: 207, w: 290, h: 16 } }), control({ x: 316, y: 200, w: 24, h: 30 }, { textBox: { x: 323.6, y: 207, w: 10, h: 16 } })])).toHaveLength(1);
  });

  it("still reports a cut text whose clip lies closer to its neighbour than the minimum", () => {
    const tight = shownText(edit, [{ box: part.box, clips: [{ x: 16, y: 200, w: 300, h: 30 }] }])!;
    const text = control(edit, { textBox: tight });
    const x = control({ x: 316, y: 200, w: 24, h: 30 }, { textBox: { x: 320, y: 207, w: 10, h: 16 } });
    expect(crowdedTexts([text, x]).map((c) => c.gap)).toEqual([4]);
  });

  it("joins a control's text parts and leaves out a part its clip hides", () => {
    const rect: Box = { x: 0, y: 0, w: 100, h: 24 };
    expect(shownText(rect, [{ box: { x: 4, y: 4, w: 30, h: 16 }, clips: [] }, { box: { x: 40, y: 4, w: 30, h: 16 }, clips: [] }])).toEqual({ x: 4, y: 4, w: 66, h: 16 });
    expect(shownText(rect, [{ box: { x: 4, y: 4, w: 30, h: 16 }, clips: [{ x: 50, y: 0, w: 40, h: 24 }] }])).toBeNull();
    expect(shownText(rect, [])).toBeNull();
  });
});

describe("a check box with its label (fix/check-box-targets)", () => {
  it("judges a check box by the label that wraps or names it: a 24 px row is enough; the bare box or a short row is not", () => {
    const inRow = control({ x: 10, y: 5, w: 13, h: 13 }, { kind: "check", tag: "input[checkbox]", target: { x: 8, y: 0, w: 180, h: 24 } });
    const bare = control({ x: 10, y: 100, w: 13, h: 13 }, { kind: "check", tag: "input[checkbox]" });
    const shortRow = control({ x: 10, y: 200, w: 13, h: 13 }, { kind: "check", tag: "input[checkbox]", target: { x: 8, y: 197, w: 180, h: 20 } });
    expect(smallTargets([inRow, bare, shortRow]).map((s) => s.control.id)).toEqual([bare.id, shortRow.id]);
  });
  it("measures the spacing from the label's centre: a target just under a short row's label is too close", () => {
    // the label's centre is (68, 9); the button's top edge 9 px below it, under WCAG's 12 px
    const shortRow = control({ x: 10, y: 0, w: 13, h: 13 }, { kind: "check", tag: "input[checkbox]", target: { x: 8, y: 0, w: 120, h: 18 } });
    const button = control({ x: 60, y: 18, w: 24, h: 24 });
    expect(smallTargets([shortRow, button])).toEqual([{ control: shortRow, spaced: false }]);
  });
});
