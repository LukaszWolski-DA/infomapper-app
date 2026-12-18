import { describe, expect, it } from "vitest";
import { bestCanvas, SHOW_MARGIN, showViewport, unionRect } from "./show";
import { TOOLBAR_TOP_ROOM } from "./geometry";

const screen = { width: 1000, height: 770 };
const middle = (v: { x: number; y: number; zoom: number }, b: { x: number; y: number; w: number; h: number }, h = b.h) => ({
  x: v.x + (b.x + b.w / 2) * v.zoom,
  y: v.y + (b.y + h / 2) * v.zoom,
});

describe("showViewport (S47-03)", () => {
  const box = { x: 400, y: 300, w: 280, h: 120 };
  it("keeps a zoom of 70 % or more", () => {
    expect(showViewport(box, screen, 0.7).zoom).toBe(0.7);
    expect(showViewport(box, screen, 0.8).zoom).toBe(0.8);
    expect(showViewport(box, screen, 1.5).zoom).toBe(1.5);
  });
  it("makes a zoom below 70 % 100 %", () => {
    expect(showViewport(box, screen, 0.69).zoom).toBe(1);
    expect(showViewport(box, screen, 0.25).zoom).toBe(1);
  });
  it("centres the box in the room below the toolbar", () => {
    const v = showViewport(box, screen, 0.25);
    expect(middle(v, box)).toEqual({ x: 500, y: TOOLBAR_TOP_ROOM + (770 - TOOLBAR_TOP_ROOM) / 2 });
  });
  it("fits a box that does not fit at that zoom, never above it", () => {
    const wide = { x: 0, y: 0, w: 3000, h: 200 };
    const v = showViewport(wide, screen, 0.3);
    expect(v.zoom).toBeCloseTo((1000 - 2 * SHOW_MARGIN) / 3000);
    expect(showViewport(wide, screen, 2).zoom).toBeCloseTo((1000 - 2 * SHOW_MARGIN) / 3000);
  });
  it("shows a tall card's top part at the zoom instead of shrinking it", () => {
    const tall = { x: 0, y: 0, w: 280, h: 3000 };
    const v = showViewport(tall, screen, 0.25, { topPart: true });
    expect(v.zoom).toBe(1);
    const roomH = 770 - TOOLBAR_TOP_ROOM - 2 * SHOW_MARGIN;
    expect(middle(v, tall, roomH).y).toBeCloseTo(TOOLBAR_TOP_ROOM + (770 - TOOLBAR_TOP_ROOM) / 2);
    expect(showViewport(tall, screen, 0.25).zoom).toBeLessThan(1);
  });
});

describe("unionRect", () => {
  it("joins boxes", () => {
    expect(unionRect([{ x: 0, y: 10, w: 10, h: 10 }, { x: 50, y: 0, w: 10, h: 5 }])).toEqual({ x: 0, y: 0, w: 60, h: 20 });
    expect(unionRect([])).toBeNull();
  });
});

describe("bestCanvas (S47-02)", () => {
  const canvases = [
    { id: "a", rank: 0 },
    { id: "b", rank: 1 },
    { id: "other", rank: 100 },
  ];
  it("keeps the open canvas when it shows any anchor", () => {
    expect(bestCanvas(["e1", "t1"], { e1: ["a"], t1: ["b"], x: [] }, canvases, "a")).toBe("a");
  });
  it("takes the canvas with most anchors, ties to the lower rank", () => {
    const of = { e1: ["a", "b"], t1: ["b"] };
    expect(bestCanvas(["e1", "t1"], of, canvases, "c")).toBe("b");
    expect(bestCanvas(["e1"], of, canvases, "c")).toBe("a");
    expect(bestCanvas(["e1"], { e1: ["b", "a"] }, canvases, null)).toBe("a");
  });
  it("counts an anchor once on a canvas", () => {
    expect(bestCanvas(["e1", "e1"], { e1: ["b", "b"], e2: ["a"] }, canvases, null)).toBe("b");
  });
  it("finds other projects' canvases after the open project's", () => {
    expect(bestCanvas(["e1"], { e1: ["other"] }, canvases, "a")).toBe("other");
  });
  it("answers null when no canvas shows it", () => {
    expect(bestCanvas(["e1"], {}, canvases, "a")).toBeNull();
  });
  it("prefers a canvas not hidden from the person's tabs; a hidden one only when no other shows it (slice 64, H3)", () => {
    const hidden = [{ id: "a", rank: 0, hidden: true }, { id: "b", rank: 1 }, { id: "other", rank: 100 }];
    // a hidden canvas with more anchors loses to a visible one with fewer
    expect(bestCanvas(["e1", "t1"], { e1: ["a", "other"], t1: ["a"] }, hidden, null)).toBe("other");
    // only the hidden one shows it
    expect(bestCanvas(["e1"], { e1: ["a"] }, hidden, "b")).toBe("a");
    // the open canvas is kept even when hidden (a temporary tab)
    expect(bestCanvas(["e1"], { e1: ["a", "b"] }, hidden, "a")).toBe("a");
  });
});
