import { describe, expect, it } from "vitest";
import { compareNatural, compareText, sortBy } from "./order";

describe("the export's order (D-T4)", () => {
  it("compares by code points after NFC, case kept, never by locale", () => {
    expect(["b", "B", "a", "Ä", "A", "ä"].sort(compareText)).toEqual(["A", "B", "a", "b", "Ä", "ä"]);
    // "é" as one code point and as e + combining acute are the same name
    expect(compareText("Café", "Café")).toBe(0);
    expect(compareText("a", "ab")).toBe(-1);
    expect(["🙂", "z"].sort(compareText)).toEqual(["z", "🙂"]);
  });

  it("orders keys naturally", () => {
    expect(["REQ-10", "REQ-9", "BR-2", "REQ-100", "REQ-09"].sort(compareNatural)).toEqual(["BR-2", "REQ-9", "REQ-09", "REQ-10", "REQ-100"]);
    expect(compareNatural("REQ-123456789012345678901", "REQ-123456789012345678902")).toBe(-1);
  });

  it("sorts by its keys, then by id", () => {
    const rows = [
      { id: "2", name: "b" },
      { id: "3", name: "a" },
      { id: "1", name: "b" },
    ];
    expect(sortBy(rows, (r) => r.name).map((r) => r.id)).toEqual(["3", "1", "2"]);
  });
});
