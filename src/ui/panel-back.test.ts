import { describe, expect, it } from "vitest";
import { EMPTY_BACK, PANEL_BACK_MAX, parseBackState, recordStep, stepTo, type BackState, type BackStep } from "./panel-back";

const step = (id: string, canvasId = "c1", t: BackStep["target"]["t"] = "entity"): BackStep =>
  ({ canvasId, name: id, target: t === "ext" ? { t, kind: "cube_mapping", id } : { t, id } }) as BackStep;
const ids = (s: BackState) => s.list.map((x) => x.target.id);
const all = () => true;

describe("recordStep", () => {
  it("adds a step and points at it", () => {
    const s = recordStep(recordStep(EMPTY_BACK, step("a")), step("b"));
    expect(ids(s)).toEqual(["a", "b"]);
    expect(s.index).toBe(1);
  });
  it("the same object again is no new step; seen on another canvas it takes that canvas", () => {
    const s1 = recordStep(EMPTY_BACK, step("a"));
    expect(recordStep(s1, step("a"))).toBe(s1);
    const s2 = recordStep(s1, step("a", "c2"));
    expect(ids(s2)).toEqual(["a"]);
    expect(s2.list[0]!.canvasId).toBe("c2");
  });
  it("an attribute and an entity with the same id are different steps; ext compares its kind", () => {
    const s = recordStep(recordStep(EMPTY_BACK, step("a")), step("a", "c1", "attribute"));
    expect(s.list).toHaveLength(2);
  });
  it("a new selection after going back drops the forward steps", () => {
    let s = [step("a"), step("b"), step("c")].reduce(recordStep, EMPTY_BACK);
    s = { ...s, index: 0 };
    s = recordStep(s, step("d"));
    expect(ids(s)).toEqual(["a", "d"]);
    expect(s.index).toBe(1);
  });
  it("keeps at most 50 steps, the oldest dropped", () => {
    const s = Array.from({ length: 60 }, (_, i) => step(`x${i}`)).reduce(recordStep, EMPTY_BACK);
    expect(s.list).toHaveLength(PANEL_BACK_MAX);
    expect(s.list[0]!.target.id).toBe("x10");
    expect(s.index).toBe(49);
  });
});

describe("stepTo", () => {
  const s: BackState = { list: [step("a"), step("b"), step("c"), step("d")], index: 2 };
  it("goes one back or forward", () => {
    expect(stepTo(s, -1, all)).toBe(1);
    expect(stepTo(s, 1, all)).toBe(3);
  });
  it("skips deleted objects", () => {
    expect(stepTo(s, -1, (x) => x.target.id !== "b")).toBe(0);
  });
  it("null when there is nowhere to go", () => {
    expect(stepTo({ ...s, index: 0 }, -1, all)).toBeNull();
    expect(stepTo({ ...s, index: 3 }, 1, all)).toBeNull();
    expect(stepTo(s, -1, () => false)).toBeNull();
    expect(stepTo(EMPTY_BACK, -1, all)).toBeNull();
  });
});

describe("parseBackState", () => {
  it("reads what it wrote", () => {
    const s: BackState = { list: [step("a"), step("m", "c2", "ext")], index: 1 };
    expect(parseBackState(JSON.stringify(s))).toEqual(s);
  });
  it("anything else is empty; a bad step is left out; the index kept in range", () => {
    expect(parseBackState(null)).toEqual(EMPTY_BACK);
    expect(parseBackState("{")).toEqual(EMPTY_BACK);
    expect(parseBackState(JSON.stringify({ list: "x", index: 0 }))).toEqual(EMPTY_BACK);
    const s = parseBackState(JSON.stringify({ list: [step("a"), { canvasId: "c", name: "n", target: { t: "bogus", id: "x" } }], index: 9 }));
    expect(ids(s)).toEqual(["a"]);
    expect(s.index).toBe(0);
  });
});
