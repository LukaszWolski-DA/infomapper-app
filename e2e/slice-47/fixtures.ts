// Every slice 47 test starts from freshly seeded data: `seed` "full" (the default) is everything the seed writes
// (`addLatestDemoData`: the star in Order management's "Sales star", its derivations and checks, the documents);
// "plain" is slice 0's seed. Extends `e2e/settle.ts` (fix/write-after-reseed).

import { test as base } from "../settle";
import { addLatestDemoData } from "../../src/compose/seed";
import { resetDevData } from "../../src/data/local/dev-data";
import { E2E_DB } from "../config";

export const test = base.extend<{ seed: "plain" | "full"; freshSeed: void }>({
  seed: ["full", { option: true }],
  freshSeed: [
    async ({ seed }, use) => {
      await resetDevData(E2E_DB, seed === "full" ? addLatestDemoData : undefined);
      await use();
    },
    { auto: true },
  ],
});

export { expect, type Page } from "@playwright/test";
