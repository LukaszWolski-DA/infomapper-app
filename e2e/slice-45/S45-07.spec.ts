// S45-07 (slice 45, step 2): nothing breaks. Completeness, the facets and the condition are computed on read: a filtered
// search, the drawer and the exports write nothing to the data (no migration, no new table, no stored score); InfoMapper's
// own screens show no completeness (A7.4: not in InfoMapper's screens). The earlier specs this slice changes by design are
// listed in the acceptance doc; InfoDocumenter's Markdown is guarded by `tests/document-markdown-bytes.test.ts`.

import { expect, test } from "./fixtures";
import { catalogUrl, compSection, demoId, download, exportButton, expectFilters, grantCatalogLicence, openItem, RETAIL, signInTo } from "./helpers";
import { arrive, expectPanel, inspector } from "../slice-47/helpers";
import { readDb } from "../../src/data/local/file";
import { E2E_DB } from "../config";

test.beforeEach(async () => {
  await grantCatalogLicence();
});

test("S45-07: a filtered search, the drawer and the exports write nothing", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const before = JSON.stringify(await readDb(E2E_DB));
  await page.goto(catalogUrl({ q: "customer", scope: RETAIL, f: "comp:missing2", c: "no.entry" }));
  await expectFilters(page, ["comp:missing2"]);
  await exportButton(page, "results", "csv").click();
  await download(page);
  await page.keyboard.press("Escape");
  await openItem(page, "entity", await demoId("entity", "Sales Order"));
  await expect(compSection(page)).toBeVisible();
  await page.getByTestId("button-drawer-markdown").click();
  await expect(page.getByTestId("text-export")).toContainText("## Completeness");
  expect(JSON.stringify(await readDb(E2E_DB))).toBe(before);
});

test("S45-07: InfoMapper's entity panel shows no completeness", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await page.goto(arrive(`entity=${await demoId("entity", "Customer")}`));
  await expectPanel(page, "entity:Customer");
  await expect(inspector(page)).not.toContainText("Completeness");
  await expect(inspector(page)).not.toContainText(/\d+ of \d+ filled/);
});
