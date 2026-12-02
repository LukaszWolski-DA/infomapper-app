// Every slice 43 test starts from freshly seeded data: `seed` "plain" (the default) is slice 0's seed, where no concept
// has a definition; "full" is everything the seed writes (`addLatestDemoData`: slice 42's demo and Customer's definition
// in "Retail Co – DWH"). No seed grants InfoCatalog (slice 39, C5): a test grants it as test data. Extends `e2e/settle.ts`
// (fix/write-after-reseed).

import { test as base } from "../settle";
import { addLatestDemoData } from "../../src/compose/seed";
import { resetDevData } from "../../src/data/local/dev-data";
import { E2E_DB } from "../config";

export const test = base.extend<{ seed: "plain" | "full"; freshSeed: void }>({
  seed: ["plain", { option: true }],
  freshSeed: [
    async ({ seed }, use) => {
      await resetDevData(E2E_DB, seed === "full" ? addLatestDemoData : undefined);
      await use();
    },
    { auto: true },
  ],
});

export { expect, type Page } from "@playwright/test";
