// Slice 57 (D-T3): `?section={type}` selects the document's first section of that type, once.

import { describe, expect, it } from "vitest";
import { sectionArrival, withoutSection } from "./section-arrival";

const sections = [
  { id: "a", type: "conv" },
  { id: "b", type: "s2t" },
  { id: "c", type: "s2t" },
];

describe("the section arrival", () => {
  it("selects the first section of the type the address names; nothing for none, an empty one or a type the document lacks", () => {
    expect(sectionArrival("?section=s2t", sections)).toBe("b");
    expect(sectionArrival("", sections)).toBeNull();
    expect(sectionArrival("?section=", sections)).toBeNull();
    expect(sectionArrival("?section=changes", sections)).toBeNull();
  });

  it("takes the parameter out of the address, keeping the rest", () => {
    expect(withoutSection("http://x/w/1/d/2?section=s2t")).toBe("/w/1/d/2");
    expect(withoutSection("http://x/w/1/d/2?a=1&section=s2t#h")).toBe("/w/1/d/2?a=1#h");
    expect(withoutSection("http://x/w/1/d/2")).toBeNull();
  });
});
