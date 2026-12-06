// S45-05 (slice 45, step 2): an item's Markdown has "## Completeness" last, after "## Catalog": "{met} of {total} filled."
// and a task list, "- [x] {check}" or "- [ ] {check} ({where it is filled})" (Q-D a); only for the five kinds.

import { expect, test } from "./fixtures";
import { demoId, exportText, grantCatalogLicence, openItem, signInTo } from "./helpers";
import { systemId } from "../slice-42/helpers";

test.beforeEach(async () => {
  await grantCatalogLicence();
});

test("S45-05: Sales Order's Markdown ends with its checks as a task list", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openItem(page, "entity", await demoId("entity", "Sales Order"));
  await page.getByTestId("button-drawer-markdown").click();
  const text = await exportText(page);
  expect(text.indexOf("## Catalog")).toBeLessThan(text.indexOf("## Completeness"));
  expect(text.endsWith("## Completeness\n\n2 of 4 filled.\n\n- [x] Definition\n- [x] Owner\n- [ ] Data steward (the catalog entry)\n- [ ] 2 attributes not fed (InfoMapper: map or calculate them)\n")).toBe(true);
});

test("S45-05: a complete table's every box ticked; a source system has no section", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openItem(page, "source_table", await demoId("source_table", "customers"));
  await page.getByTestId("button-drawer-markdown").click();
  expect((await exportText(page)).endsWith("## Completeness\n\n4 of 4 filled.\n\n- [x] Description\n- [x] Owner\n- [x] Data steward\n- [x] Used by the model\n")).toBe(true);
  await page.keyboard.press("Escape");
  await openItem(page, "source_system", await systemId("CRM"));
  await page.getByTestId("button-drawer-markdown").click();
  await expect(page.getByTestId("text-export")).toContainText("## Catalog");
  expect(await exportText(page)).not.toContain("## Completeness");
});
