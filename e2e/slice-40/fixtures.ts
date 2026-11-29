// Every slice 40 test starts from freshly seeded data. `seed` "full" (the default) is the demo with the Sales star and
// InfoDocumenter's documents (`addSeedDemoData`, InfoCube on in "Retail Co – DWH"), for REQ-210's chain and the
// documents in Impact; "plain" is slice 0's seed. No seed grants InfoCatalog (slice 39, C5): each test grants it as
// test data. Extends `e2e/settle.ts` (fix/write-after-reseed).

import { test as base } from "../settle";
import { addSeedDemoData } from "../../src/compose/seed";
import { resetDevData } from "../../src/data/local/dev-data";
import { E2E_DB } from "../config";

export const test = base.extend<{ seed: "plain" | "full"; freshSeed: void }>({
  seed: ["full", { option: true }],
  freshSeed: [
    async ({ seed }, use) => {
      await resetDevData(E2E_DB, seed === "full" ? addSeedDemoData : undefined);
      await use();
    },
    { auto: true },
  ],
});

export { expect, type Page } from "@playwright/test";
