// Every slice 48 test starts from freshly seeded data: slice 0's seed (the plain one). The help's example is no row of it:
// it is the committed seed `src/data/example/example-db.json`, served read-only beside whatever the file holds. Extends
// `e2e/settle.ts` (fix/write-after-reseed).

import { test as base } from "../settle";
import { resetDevData } from "../../src/data/local/dev-data";
import { E2E_DB } from "../config";

export const test = base.extend<{ freshSeed: void }>({
  freshSeed: [
    async ({}, use) => {
      await resetDevData(E2E_DB);
      await use();
    },
    { auto: true },
  ],
});

export { expect, type Page } from "@playwright/test";
