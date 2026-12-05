// S46-01 (slice 46, D1): aliases in the data dictionary. The demo's "Retail Co – data dictionary" is made from "Data
// dictionary for the business", where both are on: with an alias on Customer and Customer.email, the laid-out pages
// and the Markdown print "Alias: Kunde" under Customer's heading and an Alias column with "E-Mail" in Customer's table,
// and no Alias column where no attribute has one. A document stored without the option (Anna's, as before slice 46)
// prints none until it is ticked. Ticked while nothing has an alias, the option says so.

import { DEMO_DOCUMENT_NAMES } from "../../src/modules/infodocumenter/data/demo";
import { setAttributeAlias, setEntityAlias } from "../slice-11/helpers";
import { openDocument } from "../slice-28/helpers";
import { markdownText, openMarkdown } from "../slice-34/helpers";
import { exactPages } from "../slice-36/helpers";
import { rowOfType, sectionText, signInByName, storedDocument, updateDocumentAs } from "../slice-26/helpers";
import { SEED_IDS } from "../slice-01a/helpers";
import { expect, test } from "./fixtures";

test.use({ seed: "docs" });

const DICTIONARY = "Data dictionary";

test("S46-01: the business dictionary prints the aliases on its pages and in its Markdown", async ({ page }) => {
  await setEntityAlias("Customer", "Kunde");
  await setAttributeAlias("Customer", "email", "E-Mail");
  await signInByName(page, "Łukasz");
  await openDocument(page, DEMO_DOCUMENT_NAMES.shared);
  await exactPages(page);
  await expect.poll(() => sectionText(page, DICTIONARY)).toContain("Alias: Kunde");
  const text = await sectionText(page, DICTIONARY);
  expect(text).toContain("E-Mail");

  // the pages: Customer's table has the column, Sales Order's (no alias on any attribute) has none
  const heads = await page.evaluate(() =>
    [...document.querySelectorAll('[data-testid="document-host"] .pagedjs_page table')].map((t) => [...t.querySelectorAll("thead th")].map((th) => th.textContent?.trim())),
  );
  expect(heads.some((h) => h.includes("Alias"))).toBe(true);
  expect(heads.some((h) => h[0] === "Attribute" && !h.includes("Alias"))).toBe(true);

  // the Markdown: the same field and column
  await openMarkdown(page);
  const md = await markdownText(page);
  expect(md).toContain("Alias: Kunde");
  expect(md).toMatch(/\| Attribute \| Alias \|/);
  expect(md).toMatch(/\| `?email`? \| E-Mail \|/);
});

test("S46-01: a document stored before prints no alias until Alias is ticked; ticked while nothing has an alias, a hint says so", async ({ page }) => {
  await setEntityAlias("Customer", "Kunde");
  // Anna's dictionary as slice 45 stored it: its options without Alias
  const anna = (await storedDocument(DEMO_DOCUMENT_NAMES.anna))!;
  const dict = anna.sections.find((s) => s.type === "dict")!;
  const o = dict.options as { entity: string[]; columns: string[] };
  await updateDocumentAs(SEED_IDS.userAnna, anna.name, { section: { id: dict.id, options: { ...o, entity: o.entity.filter((x) => x !== "alias"), columns: o.columns.filter((x) => x !== "alias") } } });

  await signInByName(page, "Anna Nowak");
  await openDocument(page, DEMO_DOCUMENT_NAMES.anna);
  await exactPages(page);
  await expect.poll(() => sectionText(page, DICTIONARY)).toContain("Customer");
  expect(await sectionText(page, DICTIONARY)).not.toContain("Alias");

  await rowOfType(page, "dict").dblclick();
  const box = page.getByTestId("checks-dict-entity-alias");
  await expect(box).not.toBeChecked();
  await box.check();
  await expect.poll(async () => (await storedDocument(DEMO_DOCUMENT_NAMES.anna))!.sections.find((s) => s.type === "dict")!.options).toMatchObject({ entity: expect.arrayContaining(["alias"]) });
  await expect.poll(() => sectionText(page, DICTIONARY)).toContain("Alias: Kunde");
  await expect(page.getByTestId("hint-dict-entity")).toHaveCount(0);

  // the column, ticked while no attribute has an alias: the hint under the columns
  await page.getByTestId("checks-dict-columns-alias").check();
  await expect(page.getByTestId("hint-dict-columns")).toHaveText("No attribute in this document has an alias.");
});
