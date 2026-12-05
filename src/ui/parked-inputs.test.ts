// Slice 46 (B6): a mapping's parked input is kept for the mapping until its panel takes it back, and while one is
// parked, leaving the page asks first.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { asksToStay } from "./leave-guard";
import { dropParkedInput, parkedInputOf, parkedInputs, parkInput, takeParkedInput } from "./parked-inputs";

beforeEach(() => {
  vi.stubGlobal("window", { addEventListener: vi.fn(), removeEventListener: vi.fn() });
});
afterEach(() => {
  for (const id of [...parkedInputs().keys()]) dropParkedInput(id);
  vi.unstubAllGlobals();
});

describe("parked inputs (slice 46, B6)", () => {
  it("kept per mapping, read without taking, taken once", () => {
    parkInput("m1", "c1");
    parkInput("m2", "c2");
    expect(parkedInputOf("m1")).toBe("c1");
    expect(takeParkedInput("m1")).toBe("c1");
    expect(takeParkedInput("m1")).toBeNull();
    expect(parkedInputOf("m2")).toBe("c2");
  });
  it("a later park for the same mapping replaces the earlier one", () => {
    parkInput("m1", "c1");
    parkInput("m1", "c3");
    expect(takeParkedInput("m1")).toBe("c3");
  });
  it("leaving the page asks while one is parked, and not after the last is taken or dropped", () => {
    expect(asksToStay()).toBe(false);
    parkInput("m1", "c1");
    parkInput("m2", "c2");
    expect(asksToStay()).toBe(true);
    takeParkedInput("m1");
    expect(asksToStay()).toBe(true);
    dropParkedInput("m2");
    expect(asksToStay()).toBe(false);
  });
});
