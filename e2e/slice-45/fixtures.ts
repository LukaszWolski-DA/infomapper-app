// Every slice 45 test starts from freshly seeded data: `seed` "full" (the default) is everything the seed writes
// (`addNewestDemoData`: slice 43's demo and slice 44's owners, stewards and catalog editor: CRM's owner Piotr Wiśniewski
// and steward Anna Nowak, Sales Order's owner Finance team, order_header's steward Ewa Zielińska (ERP, outside
// InfoLabs), Customer.email's owner Łukasz, Piotr a catalog editor of InfoMate); "plain" is slice 0's seed. No seed grants
// InfoCatalog (slice 39, C5): a test grants it as test data. Extends `e2e/settle.ts` (fix/write-after-reseed).

import { test as base } from "../settle";
import { addNewestDemoData } from "../../src/compose/seed";
import { resetDevData } from "../../src/data/local/dev-data";
import { E2E_DB } from "../config";

export const test = base.extend<{ seed: "plain" | "full"; freshSeed: void }>({
  seed: ["full", { option: true }],
  freshSeed: [
    async ({ seed }, use) => {
      await resetDevData(E2E_DB, seed === "full" ? addNewestDemoData : undefined);
      await use();
    },
    { auto: true },
  ],
});

export { expect, type Page } from "@playwright/test";
