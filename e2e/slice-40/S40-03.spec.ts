// S40-03 (slice 40, step 4): the facet filters. "Filters · {n} ▾" under the search field with the values ticked as plain
// text and "Clear"; four chips (Classification, Status, System, Gaps) with check boxes and live counts that respect
// every other filter, the kind tab and the scope; several values in one chip: any; different chips: all; the kind tabs'
// counts follow; the filters in the address (C7: codes and names), a value no item in scope has dropped.

import { expect, test } from "./fixtures";
import {
  catalogUrl,
  expectFilters,
  facetChip,
  facetCount,
  facetPopover,
  facetValue,
  filtersButton,
  filtersText,
  grantCatalogLicence,
  RETAIL,
  resultNames,
  resultRows,
  scopeSelect,
  signInTo,
  tabCount,
  tick,
  workspaceWithoutAnna,
} from "./helpers";
import { readDb, writeDb } from "../../src/data/local/file";
import { E2E_DB } from "../config";

import { chooseOption } from "../choose";
test.beforeEach(async () => {
  await grantCatalogLicence();
});

const summary = (page: Parameters<typeof filtersButton>[0]) => page.getByTestId("text-catalog-summary");
const results = async (page: Parameters<typeof filtersButton>[0]) => Number((await summary(page).textContent())!.replace(/\D+/g, ""));

test("S40-03: Filters opens the four chips, each with its values and counts", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl({ kind: "columns", scope: RETAIL }));
  await expect(resultRows(page).first()).toBeVisible();
  await expect(filtersButton(page)).toHaveText("Filters ▾");
  await filtersButton(page).click();
  // slice 44 (S44-04): "Owner or steward" after System
  await expect(page.getByTestId("button-catalog-facet")).toHaveText([/^Classification/, /^Tag/, /^Status/, /^System/, /^Owner or steward/, /^Completeness/, /^Gaps/]);
  // Classification: built-in ones by their names, the code beside a name that differs
  await facetChip(page, "class").click();
  await expect(facetValue(page, "class:PII")).toBeVisible();
  await expect(facetPopover(page)).toContainText("Personal data (PII)");
  await expect(facetPopover(page)).toContainText("Ticked values: any of them");
  const piiColumns = await facetCount(page, "class:PII");
  await page.keyboard.press("Escape");
  // Status: Source columns' Missing and Retired only where a column has them; System: CRM, WEB, ERP
  await facetChip(page, "system").click();
  for (const t of ["system:crm", "system:web", "system:erp"]) await expect(facetValue(page, t)).toBeVisible();
  await page.keyboard.press("Escape");
  await facetChip(page, "gap").click();
  await expect(facetValue(page, "gap:unmapped")).toBeVisible();
  // C6: no "No definition" for a source column
  await expect(facetValue(page, "gap:nodef")).toHaveCount(0);
  await page.keyboard.press("Escape");
  // a tick: the results, the line, the chip, the tab's count
  await tick(page, "class", "class:PII", ["class:PII"]);
  expect(await results(page)).toBe(piiColumns);
  await expect(filtersButton(page)).toHaveText("Filters · 1 ▴");
  await expect(filtersText(page)).toHaveText("Personal data (PII)");
  await expect(facetChip(page, "class")).toHaveText(/Classification: Personal data \(PII\)/);
  expect(await tabCount(page, "columns")).toBe(piiColumns);
  // Status on mappings: the groups' words as InfoMapper shows them
  await page.goto(catalogUrl({ kind: "mappings", scope: RETAIL }));
  await filtersButton(page).click();
  await facetChip(page, "status").click();
  await expect(facetPopover(page)).toContainText("Mappings");
  for (const t of ["status:mapping.draft", "status:mapping.review", "status:mapping.approved"]) await expect(facetValue(page, t)).toBeVisible();
  await expect(facetPopover(page)).toContainText("In review");
});

test("S40-03: a second chip's counts follow the first; any within a chip, all across chips; Clear", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl({ kind: "columns", scope: RETAIL }));
  await expect(resultRows(page).first()).toBeVisible();
  await filtersButton(page).click();
  await facetChip(page, "system").click();
  const crm = await facetCount(page, "system:crm");
  const web = await facetCount(page, "system:web");
  await page.keyboard.press("Escape");
  // any within a chip
  await tick(page, "system", "system:crm", ["system:crm"]);
  await tick(page, "system", "system:web", ["system:crm", "system:web"]);
  expect(await results(page)).toBe(crm + web);
  // System's own counts stay while its values are ticked
  await facetChip(page, "system").click();
  expect(await facetCount(page, "system:web")).toBe(web);
  await page.keyboard.press("Escape");
  // all across chips: Personal data and (CRM or WEB)
  await facetChip(page, "class").click();
  const pii = await facetCount(page, "class:PII");
  // the box follows the answer (it shows what the server says is ticked), so a click, not Playwright's check()
  await facetValue(page, "class:PII").click();
  await expectFilters(page, ["system:crm", "system:web", "class:PII"]);
  await page.keyboard.press("Escape");
  const both = await results(page);
  expect(both).toBeLessThanOrEqual(pii);
  expect(both).toBeLessThan(crm + web);
  // the second chip's counts follow the first: WEB's count is now its personal-data columns only
  await facetChip(page, "system").click();
  expect(await facetCount(page, "system:web")).toBeLessThan(web);
  await page.keyboard.press("Escape");
  await expect(filtersText(page)).toHaveText("CRM · WEB · Personal data (PII)");
  await page.getByTestId("button-catalog-filters-clear").click();
  await expectFilters(page, []);
  await expect(filtersButton(page)).toHaveText("Filters ▴");
  expect(await results(page)).toBe(await tabCount(page, "columns"));
  expect(await results(page)).toBeGreaterThan(crm + web);
});

test("S40-03: the filters are in the address: a reload and a link in a new tab show the same; unknown values are dropped", async ({ page, context }) => {
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl({ q: "email", scope: RETAIL }));
  await expect(resultRows(page).first()).toBeVisible();
  await tick(page, "class", "class:PII", ["class:PII"]);
  await expect(page).toHaveURL(/[?&]f=class%3APII/);
  const names = await resultNames(page);
  const url = page.url();
  await page.reload();
  await expectFilters(page, ["class:PII"]);
  await expect(filtersText(page)).toHaveText("Personal data (PII)");
  expect(await resultNames(page)).toEqual(names);
  const other = await context.newPage();
  await other.goto(url);
  await expectFilters(other, ["class:PII"]);
  expect(await resultNames(other)).toEqual(names);
  await other.close();
  // a value no item in scope has, and a malformed one: dropped, the address written again
  await page.goto(`${catalogUrl({ q: "email", scope: RETAIL })}&f=system%3Anowhere&f=nonsense&f=gap%3Aunmapped`);
  await expectFilters(page, ["gap:unmapped"]);
  await expect(page).not.toHaveURL(/nowhere|nonsense/);
  await expect(page).toHaveURL(/[?&]f=gap%3Aunmapped/);
});

test("S40-03: a scope change keeps the values the new scope has and drops the others", async ({ page }) => {
  await workspaceWithoutAnna("Lighthouse programme", "Lighthouse Beacon");
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl({ q: "e" }));
  await expect(resultRows(page).first()).toBeVisible();
  await tick(page, "gap", "gap:nodef", ["gap:nodef"]);
  await tick(page, "system", "system:crm", ["gap:nodef", "system:crm"]);
  const lighthouse = (await readDb(E2E_DB)).workspace.find((w) => w.name === "Lighthouse programme")!.id;
  await chooseOption(scopeSelect(page), lighthouse);
  // the new workspace has no source system: System's value goes; its entity has no definition, so that one stays
  await expectFilters(page, ["gap:nodef"]);
  await expect(page).not.toHaveURL(/system%3Acrm/);
  await expect(filtersText(page)).toHaveText("No definition");
  expect(await resultNames(page)).toContain("Lighthouse Beacon");
});

test("S40-03: long names wrap in the chips' lists and the line, at 1,280 and 390 px", async ({ page }) => {
  const long = "Customer relationship management platform of the whole group, every brand and every country";
  const db = await readDb(E2E_DB);
  db.source_system.find((s) => s.workspace_id === RETAIL && s.name === "CRM")!.name = long;
  await writeDb(E2E_DB, db);
  await signInTo(page, "Łukasz");
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(catalogUrl({ kind: "columns", scope: RETAIL }));
    await expect(resultRows(page).first()).toBeVisible();
    const token = `system:${long.toLowerCase()}`;
    await tick(page, "system", token, [token]);
    await expect(filtersText(page)).toHaveText(long);
    await facetChip(page, "system").click();
    const row = facetValue(page, token).locator("xpath=..");
    const box = (await row.boundingBox())!;
    const pop = (await facetPopover(page).boundingBox())!;
    expect(box.x + box.width, `${width}: inside the pop-over`).toBeLessThanOrEqual(pop.x + pop.width + 1);
    expect(pop.x + pop.width, `${width}: inside the screen`).toBeLessThanOrEqual(width);
    await page.keyboard.press("Escape");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${width}: the page`).toBeLessThanOrEqual(0);
  }
});
