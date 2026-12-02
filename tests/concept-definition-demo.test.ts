// Slice 43's demo (acceptance § 6): Customer's definition in "Retail Co – DWH" from `addLatestDemoData` only; the
// earlier chains, the seed itself and the demo baseline hold none.

import { describe, expect, it } from "vitest";
import { addAllDemoData, addLatestDemoData, DEMO_BASELINE } from "@/compose/seed";
import { buildSeed, SEED_IDS } from "@/data/local/seed";

const customerOf = (db: ReturnType<typeof buildSeed>) => db.concept.find((c) => c.workspace_id === SEED_IDS.wsRetailDwh && c.name === "Customer")!;
const AT = "2026-12-02T08:00:00.000Z";

describe("the concept definition's demo (slice 43)", () => {
  it("gives Customer the prototype's two paragraphs; every other concept stays without one", () => {
    const db = buildSeed(new Date(AT));
    addLatestDemoData(db, AT);
    const c = customerOf(db);
    expect(c.description_html).toBe(
      "<p>Everyone we sell to: <strong>people and organisations</strong> with an account, their contact data and their addresses.</p><p>A prospect without an order is a Customer too.</p>",
    );
    expect(c.description_text).toBe("Everyone we sell to: people and organisations with an account, their contact data and their addresses.\n\nA prospect without an order is a Customer too.");
    expect(db.concept.filter((x) => x.description_html).map((x) => x.id)).toEqual([c.id]);
  });

  it("is not in the seed, in slice 42's chain or in the demo baseline", () => {
    const seed = buildSeed(new Date(AT));
    expect(seed.concept.every((c) => c.description_html === null)).toBe(true);
    const all = buildSeed(new Date(AT));
    addAllDemoData(all, AT);
    expect(customerOf(all).description_html).toBeNull();
    const latest = buildSeed(new Date(AT));
    addLatestDemoData(latest, AT);
    const baseline = latest.baseline.find((b) => b.id === DEMO_BASELINE.id) as unknown as { snapshot: { model: { concepts: { name: string; description_html: string | null }[] } } };
    expect(baseline.snapshot.model.concepts.find((x) => x.name === "Customer")!.description_html).toBeNull();
  });
});
