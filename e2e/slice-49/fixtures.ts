// Every slice 49 test starts from freshly seeded data: slice 0's seed (the plain one) by default; `seed: "star"` adds the
// Sales star (slice 15a's fixtures), `seed: "wide"` the star and the wide bus (30 dimensions, 8 facts; S49-06, test data
// only), `seed: "full"` slice 20's demo with its model checks (S49-04). Extends `e2e/settle.ts` (fix/write-after-reseed).

import { test as base } from "../settle";
import { addFullDemoData, addModuleDemoData } from "../../src/compose/seed";
import { resetDevData } from "../../src/data/local/dev-data";
import { SEED_IDS, SEED_USERS } from "../../src/data/local/seed";
import type { DevDb } from "../../src/data/local/schema";
import { addWideBus } from "../../src/modules/infocube/data/wide-bus";
import { E2E_DB } from "../config";

const wide = (db: DevDb) => {
  const added = addModuleDemoData(db);
  addWideBus(db, { workspaceId: SEED_IDS.wsRetailDwh, authorId: SEED_USERS.anna.id });
  return added;
};

export const test = base.extend<{ seed: "plain" | "star" | "wide" | "full"; freshSeed: void }>({
  seed: ["plain", { option: true }],
  freshSeed: [
    async ({ seed }, use) => {
      await resetDevData(E2E_DB, seed === "star" ? addModuleDemoData : seed === "wide" ? wide : seed === "full" ? addFullDemoData : undefined);
      await use();
    },
    { auto: true },
  ],
});

export { expect, type Page } from "@playwright/test";
