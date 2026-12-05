// Every slice 46 test starts from freshly seeded data: `seed` "plain" (the default) is slice 0's seed; "docs" adds
// InfoDocumenter's demo (`addDocumentsDemoData`: InfoMate's licence, InfoDocumenter on in "Retail Co – DWH", three
// documents, no star); "full" is everything the seed writes (`addLatestDemoData`: the star with its derivations, types
// and checks, the documents, InfoCatalog's entries and Customer's definition). Extends `e2e/settle.ts`
// (fix/write-after-reseed).

import { test as base } from "../settle";
import { addDocumentsDemoData, addLatestDemoData } from "../../src/compose/seed";
import { resetDevData } from "../../src/data/local/dev-data";
import { E2E_DB } from "../config";

export const test = base.extend<{ seed: "plain" | "docs" | "full"; freshSeed: void }>({
  seed: ["plain", { option: true }],
  freshSeed: [
    async ({ seed }, use) => {
      await resetDevData(E2E_DB, seed === "full" ? addLatestDemoData : seed === "docs" ? addDocumentsDemoData : undefined);
      await use();
    },
    { auto: true },
  ],
});

export { expect, type Page } from "@playwright/test";
