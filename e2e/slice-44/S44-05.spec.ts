// S44-05 (slice 44, step 5): an item's Markdown gets "## Responsibility" between "## Impact" and "## Catalog": Owner and
// Data steward with where each comes from ("set here", "inherited from {source}", "from InfoMapper", "from {attribute},
// the mapping's target"), "Not set" when empty; none for a kind without Responsibility. The demo with slice 44's owners
// and stewards.

import { expect, test, type Page } from "./fixtures";
import { crmParts, demoId, grantCatalogLicence, mappingOf, openItem, signInTo } from "./helpers";
import { readDb } from "../../src/data/local/file";
import { E2E_DB } from "../config";
import { RETAIL } from "../slice-42/helpers";

test.beforeEach(async () => {
  await grantCatalogLicence();
});

/** The open item's Markdown, as the dialog shows it. */
async function markdownOf(page: Page): Promise<string> {
  await page.getByTestId("button-drawer-markdown").click();
  await expect(page.getByTestId("dialog-export")).toBeVisible();
  const text = (await page.getByTestId("text-export").textContent())!;
  await page.keyboard.press("Escape");
  return text;
}

/** The section's lines between its heading and "## Catalog". */
const section = (text: string) => {
  const m = /\n## Responsibility\n\n([\s\S]*?)\n\n## Catalog\n/.exec(text);
  return m ? m[1] : null;
};

test("S44-05: CRM's own people, a column's inherited, after Impact and before Catalog", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const crm = await crmParts();
  await openItem(page, "source_system", crm.system);
  const text = await markdownOf(page);
  expect(text.indexOf("## Responsibility")).toBeGreaterThan(text.indexOf("## Impact"));
  expect(section(text)).toBe("- **Owner:** Piotr Wiśniewski (set here)\n- **Data steward:** Anna Nowak (set here)");

  await openItem(page, "source_column", crm.column);
  expect(section(await markdownOf(page))).toBe("- **Owner:** Piotr Wiśniewski (inherited from CRM)\n- **Data steward:** Anna Nowak (inherited from CRM)");
});

test("S44-05: a mapping's target, a requirement's model owner, and 'Not set'", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const m = await mappingOf("Sales Order");
  await openItem(page, "mapping", m.id);
  expect(section(await markdownOf(page))).toBe(`- **Owner:** Finance team (from Sales Order.${m.attribute}, the mapping's target)\n- **Data steward:** Not set`);

  await openItem(page, "requirement", await demoId("requirement", "REQ-101"));
  expect(section(await markdownOf(page))).toBe("- **Owner:** Head of CRM (from InfoMapper)\n- **Data steward:** Not set");

  await openItem(page, "entity", await demoId("entity", "Product"));
  expect(section(await markdownOf(page))).toBe("- **Owner:** Not set\n- **Data steward:** Not set");
});

test("S44-05: no Responsibility for a kind without one (a concept)", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const db = await readDb(E2E_DB);
  const concept = db.concept.find((c) => c.workspace_id === RETAIL && c.deleted_at === null)!;
  await openItem(page, "concept", concept.id);
  const text = await markdownOf(page);
  expect(text).not.toContain("## Responsibility");
  expect(text).toContain("## Catalog");
});
