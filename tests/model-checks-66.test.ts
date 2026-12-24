// Slice 66: InfoCube's two new groups and its unfinished kind, the canvas page that never computes "Not finished yet", the
// lines of slice 20 to 63's 13 groups (AC-7), and the reference written before the rules were made cheaper.

import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { cubeModuleChecks, moduleUnfinished, pageCheckIndex } from "@/compose/checks";
import { SEED_IDS } from "@/data/local/seed";
import { lineOf, modelChecks } from "@/domain/model/checks";
import { unfinished } from "@/domain/model/unfinished";
import * as cubeModule from "@/modules/infocube/domain/checks";
import type { ModuleView } from "@/ui/modules";
import { checkInputOf, GROUPS_BEFORE_66, linesOfSeeds, newestDemo, referenceOfSeeds, syntheticHashes, type CheckDb } from "./lib/check-lines";
import before from "./lib/fixtures/check-lines-before-66.json";
import reference from "./lib/fixtures/check-lines-66.json";

vi.mock("@/domain/model/unfinished", async (original) => {
  const real = await original<typeof import("@/domain/model/unfinished")>();
  return { ...real, unfinished: vi.fn(real.unfinished) };
});
vi.mock("@/modules/infocube/domain/checks", async (original) => {
  const real = await original<typeof import("@/modules/infocube/domain/checks")>();
  return { ...real, cubeUnfinished: vi.fn(real.cubeUnfinished) };
});

const WS = SEED_IDS.wsRetailDwh;
const attr = (db: CheckDb, entity: string, name: string) => db.attribute.find((a) => a.workspace_id === WS && a.name === name && db.entity.find((e) => e.id === a.entity_id)?.name === entity)!;
const text = (db: CheckDb, group: string, on = true) => {
  const { input, rows } = checkInputOf(db, WS);
  return modelChecks(input, cubeModuleChecks(on, rows, input)).groups.find((g) => g.id === group)?.items.map(lineOf).map((l) => `${l.name} | ${l.detail}`).sort() ?? [];
};

describe("fact keys without a mapping (E6)", () => {
  const LINE = "Fact Sales.ship_date_key | the key to Dim Date (Ship date) has no dimensional mapping and is not calculated";
  it("reports a key that carries a dimension and that nothing feeds; not a calculated one, nor while InfoCube is off", () => {
    const db = newestDemo();
    expect(text(db, "factkey")).toEqual([LINE]);
    expect(text(db, "factkey", false)).toEqual([]);
    attr(db, "Fact Sales", "ship_date_key").is_calculated = true;
    expect(text(db, "factkey")).toEqual([]);
  });
  it("leaves a key that carries nothing to the fact's hints", () => {
    const db = newestDemo();
    const key = attr(db, "Fact Sales", "ship_date_key");
    db.cube_key.find((k) => k.attribute_id === key.id)!.deleted_at = "2026-12-24T10:00:00.000Z";
    expect(text(db, "factkey")).toEqual([]);
    expect(text(db, "facts").some((l) => l.includes("ship_date_key is a foreign key but carries no dimension"))).toBe(true);
  });
  it("reports a key whose mapping was deleted", () => {
    const db = newestDemo();
    const key = attr(db, "Fact Sales", "customer_key");
    for (const m of db.cube_mapping) if (m.attribute_id === key.id) m.deleted_at = "2026-12-24T10:00:00.000Z";
    expect(text(db, "factkey")).toEqual(["Fact Sales.customer_key | the key to Dim Customer has no dimensional mapping and is not calculated", LINE]);
  });
});

describe("dimensions without a business key (E6)", () => {
  it("reports Dim Product; never the junk dimension, nor one with a marked attribute", () => {
    const db = newestDemo();
    expect(text(db, "dimbk")).toEqual(["Dim Product | no attribute is marked as a business key"]);
    attr(db, "Dim Product", "sku").is_business_key = true;
    expect(text(db, "dimbk")).toEqual([]);
    const flags = db.entity.find((e) => e.workspace_id === WS && e.name === "Dim Order Flags")!;
    db.cube_entity.find((c) => c.entity_id === flags.id)!.dim_kind = "standard";
    expect(text(db, "dimbk")).toEqual(["Dim Order Flags | no attribute is marked as a business key"]);
  });
});

describe("“Not additive across” is empty (U7)", () => {
  const semi = (db: CheckDb, on = true) => {
    const { input, rows } = checkInputOf(db, WS);
    return unfinished(input, moduleUnfinished(on, rows, input)).find((k) => k.id === "semi");
  };
  it("lists a semi-additive measure without its note; not an additive one, one with the note, or with InfoCube off", () => {
    const db = newestDemo();
    expect(semi(db)).toBeUndefined();
    const measure = db.cube_measure.find((m) => m.attribute_id === attr(db, "Fact Sales", "quantity").id)!;
    Object.assign(measure, { additivity: "semi", semi_note: " " });
    expect(semi(db)).toMatchObject({ title: "“Not additive across” is empty", module: "InfoCube" });
    expect(semi(db)!.items.map((i) => i.text())).toEqual([{ name: "Fact Sales.quantity", detail: "semi-additive, but not across what" }]);
    expect(semi(db, false)).toBeUndefined();
    measure.semi_note = "Date";
    expect(semi(db)).toBeUndefined();
  });
});

describe("a canvas page (D-T4)", () => {
  it("never computes what is not finished yet", () => {
    const { input, rows } = checkInputOf(newestDemo(), WS);
    vi.mocked(unfinished).mockClear();
    vi.mocked(cubeModule.cubeUnfinished).mockClear();
    const index = pageCheckIndex({ tabs: [{ id: "cube" }], data: { infocube: rows } } as unknown as ModuleView, input.model, input.lookup);
    expect(index.count).toBeGreaterThan(0);
    expect(unfinished).not.toHaveBeenCalled();
    expect(cubeModule.cubeUnfinished).not.toHaveBeenCalled();
    // the spies do see a call
    unfinished(input, moduleUnfinished(true, rows, input));
    expect([vi.mocked(unfinished).mock.calls.length, vi.mocked(cubeModule.cubeUnfinished).mock.calls.length]).toEqual([1, 1]);
  });
  it("and the checks do not import it", () => {
    for (const file of ["src/domain/model/checks.ts", "src/canvas/checks.ts"]) expect(readFileSync(file, "utf8")).not.toMatch(/from "[^"]*unfinished"/);
  });
});

describe("the lines", () => {
  it("of the 13 earlier groups are what they were before the slice, words and order of groups (AC-7)", () => {
    for (const [seed, groups] of Object.entries(linesOfSeeds())) expect(groups.filter((g) => GROUPS_BEFORE_66.includes(g.id)), seed).toEqual((before as Record<string, unknown>)[seed]);
  });
  it("of every group and unfinished kind are the reference's, on the seeds and the synthetic model", () => {
    expect(referenceOfSeeds()).toEqual(reference.seeds);
    expect(syntheticHashes()).toEqual(reference.synthetic);
  }, 30_000);
});
