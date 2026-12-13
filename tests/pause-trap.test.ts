import { describe, expect, it } from "vitest";
import { pauseTrapOn } from "../e2e/pause-trap";

// The pause trap's scope (fix/e2e-freeze-stack): InfoCatalog's spec folders and the self-check by default, every test with
// E2E_PAUSE_TRAP=all, none under MEASURE.
describe("pauseTrapOn", () => {
  const none = {};
  it("watches InfoCatalog's folders and the self-check by default", () => {
    expect(pauseTrapOn("C:\\repo\\e2e\\slice-39\\S39-01.spec.ts", none)).toBe(true);
    expect(pauseTrapOn("/repo/e2e/slice-41/S41-05.spec.ts", none)).toBe(true);
    expect(pauseTrapOn("/repo/e2e/slice-45/S45-01.spec.ts", none)).toBe(true);
    expect(pauseTrapOn("/repo/e2e/fixes/settle-page-not-answering.spec.ts", none)).toBe(true);
    // chore/pause-trap-slice-48: the help's specs too (S48-03-figures' example window)
    expect(pauseTrapOn("/repo/e2e/slice-48/S48-03-figures.spec.ts", none)).toBe(true);
  });
  it("leaves the other folders and fixes alone by default", () => {
    expect(pauseTrapOn("/repo/e2e/slice-38/S38-01.spec.ts", none)).toBe(false);
    expect(pauseTrapOn("/repo/e2e/slice-46/S46-01.spec.ts", none)).toBe(false);
    expect(pauseTrapOn("/repo/e2e/slice-29/S39-measure.spec.ts", none)).toBe(false);
    expect(pauseTrapOn("/repo/e2e/fixes/other.spec.ts", none)).toBe(false);
  });
  it("E2E_PAUSE_TRAP=all watches every test", () => {
    expect(pauseTrapOn("/repo/e2e/slice-02a/S2A-01.spec.ts", { E2E_PAUSE_TRAP: "all" })).toBe(true);
  });
  it("MEASURE turns it off, also with E2E_PAUSE_TRAP=all", () => {
    expect(pauseTrapOn("/repo/e2e/slice-41/S41-05.spec.ts", { MEASURE: "1" })).toBe(false);
    expect(pauseTrapOn("/repo/e2e/slice-41/S41-05.spec.ts", { MEASURE: "1", E2E_PAUSE_TRAP: "all" })).toBe(false);
  });
});
