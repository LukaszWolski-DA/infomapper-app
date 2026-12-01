// Every slice 42 test starts from freshly seeded data: `seed` "full" (the default) is everything the seed writes
// (`addAllDemoData`: the Sales star, InfoDocumenter's documents, the baseline and, since step 3, InfoCatalog's four demo
// entries; InfoCube on in "Retail Co – DWH"); "plain" is slice 0's seed. No seed grants InfoCatalog (slice 39, C5): each test grants it as test data. Extends `e2e/settle.ts`
// (fix/write-after-reseed).

import { test as base } from "../settle";
import { addAllDemoData } from "../../src/compose/seed";
import { resetDevData } from "../../src/data/local/dev-data";
import { E2E_DB } from "../config";

export const test = base.extend<{ seed: "plain" | "full"; freshSeed: void }>({
  seed: ["full", { option: true }],
  freshSeed: [
    async ({ seed }, use) => {
      await resetDevData(E2E_DB, seed === "full" ? addAllDemoData : undefined);
      await use();
    },
    { auto: true },
  ],
});

export { expect, type Page } from "@playwright/test";
