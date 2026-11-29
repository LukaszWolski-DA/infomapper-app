// S40-04 (slice 40, step 5): conditions across layers and the query line. "+ Condition": Has / Has no × a mapping, a
// requirement or rule, a relationship, a definition, personal data × an optional "where"; for an entity its attributes'
// mappings and requirements count, for a column the requirements of the attributes it feeds (C1); personal data is an
// attribute's flag, an entity with such an attribute, a column classified as personal data. Chips green (has) or orange
// (has no) with ✕; everything must hold; the query line with "Copy", read only; the conditions in the address (C7).

import { expect, test } from "./fixtures";
import {
  addCondition,
  catalogUrl,
  conditionChips,
  conditionDialog,
  expectConditions,
  filtersText,
  grantCatalogLicence,
  queryText,
  RETAIL,
  resultNames,
  resultRows,
  signInTo,
  tabCount,
  tick,
} from "./helpers";
import { readDb, writeDb } from "../../src/data/local/file";
import { E2E_DB } from "../config";

test.beforeEach(async () => {
  await grantCatalogLicence();
});

const PII = "has.pii";
const NO_DQ = "no.requirement.kind:dq_rule";
const sorted = async (page: Parameters<typeof resultNames>[0]) => (await resultNames(page)).sort();

test("S40-04: personal data without a data quality rule: attributes, the chips' colours, the line, the query line and Copy", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl({ kind: "attributes", scope: RETAIL }));
  await expect(resultRows(page).first()).toBeVisible();
  await addCondition(page, { has: true, layer: "pii" }, [PII]);
  await addCondition(page, { has: false, layer: "requirement", field: "kind", values: ["dq_rule"] }, [PII, NO_DQ]);
  // Customer.email has REQ-103 (a DQ rule): every other attribute with personal data stays
  expect(await sorted(page)).toEqual(["birth_date", "first_name", "last_name", "street"]);
  expect(await tabCount(page, "attributes")).toBe(4);
  // green for has, orange for has no
  const [has, no] = [conditionChips(page).nth(0), conditionChips(page).nth(1)];
  await expect(has).toHaveText(/Has personal data/);
  await expect(no).toHaveText(/Has no requirement or rule: kind Data quality rule/);
  const colour = (l: typeof has) => l.evaluate((e) => getComputedStyle(e).borderTopColor);
  const token = (name: string) => page.evaluate((n) => {
    const probe = document.createElement("span");
    probe.style.color = `var(${n})`;
    document.body.append(probe);
    const c = getComputedStyle(probe).color;
    probe.remove();
    return c;
  }, name);
  expect(await colour(has)).toBe(await token("--im-map"));
  expect(await colour(no)).toBe(await token("--im-warn"));
  // the summary line: the has-no condition in orange
  await expect(filtersText(page)).toHaveText("has personal data · has no requirement or rule: kind Data quality rule");
  await expect(filtersText(page).locator('[data-no="true"]')).toContainText("has no requirement or rule");
  // the query line, read only, and Copy
  const line = 'kind = attribute AND workspace = "Retail Co – DWH" AND has personal data AND has no requirement(kind = "Data quality rule")';
  await expect(queryText(page)).toHaveText(line);
  expect(await queryText(page).evaluate((e) => e.tagName)).toBe("CODE");
  await page.getByTestId("button-catalog-query-copy").click();
  await expect(page.getByTestId("toast").filter({ hasText: "Query copied." })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(line);
});

test("S40-04: a column counts the requirements of the attributes it feeds (C1); ✕ removes a condition; a chip changes", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl({ kind: "columns", scope: RETAIL }));
  await expect(resultRows(page).first()).toBeVisible();
  await addCondition(page, { has: true, layer: "pii" }, [PII]);
  await addCondition(page, { has: false, layer: "requirement", field: "kind", values: ["dq_rule"] }, [PII, NO_DQ]);
  // email_addr and web_users.email feed Customer.email, which REQ-103 holds
  expect(await sorted(page)).toEqual(["dob", "fname", "lname", "street_line1"]);
  // change the second chip into "has": the two columns that feed Customer.email
  await conditionChips(page).nth(1).getByTestId("button-condition-edit").click();
  await expect(conditionDialog(page).getByRole("heading")).toHaveText("Change the condition");
  await conditionDialog(page).getByTestId("seg-condition-has").getByRole("button", { name: "Has", exact: true }).click();
  await conditionDialog(page).getByTestId("button-condition-save").click();
  await expectConditions(page, [PII, "has.requirement.kind:dq_rule"]);
  expect(await sorted(page)).toEqual(["email", "email_addr"]);
  // ✕ removes it: every column with personal data again
  await conditionChips(page).nth(1).getByTestId("button-condition-remove").click();
  await expectConditions(page, [PII]);
  expect(await sorted(page)).toEqual(["dob", "email", "email_addr", "fname", "lname", "street_line1"]);
});

test("S40-04: an entity counts its attributes' mappings and requirements; conditions and facets must all hold", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl({ kind: "entities", scope: RETAIL }));
  await expect(resultRows(page).first()).toBeVisible();
  await addCondition(page, { has: true, layer: "requirement", field: "kind", values: ["dq_rule"] }, ["has.requirement.kind:dq_rule"]);
  expect(await resultNames(page)).toEqual(["Customer"]);
  await addCondition(page, { has: false, layer: "mapping" }, ["has.requirement.kind:dq_rule", "no.mapping"]);
  await expect(page.getByTestId("box-catalog-nothing")).toBeVisible();
  // with a facet: entities with a WEB mapping
  await page.goto(catalogUrl({ kind: "entities", scope: RETAIL }));
  await addCondition(page, { has: true, layer: "mapping", field: "system", values: ["web"] }, ["has.mapping.system:web"]);
  expect(await resultNames(page)).toEqual(["Customer"]);
  // the facets' counts take the conditions: Customer has a definition, so Gaps has nothing to pick
  await page.getByTestId("button-catalog-facet").and(page.locator('[data-facet="gap"]')).click();
  await expect(page.getByTestId("text-facet-nothing")).toHaveText("Nothing to pick in these results.");
  await page.keyboard.press("Escape");
  // and a facet with the condition: System CRM as well (Customer reads both)
  await tick(page, "system", "system:crm", ["system:crm"]);
  expect(await resultNames(page)).toEqual(["Customer"]);
});

test("S40-04: a condition never keeps a kind it cannot apply to", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl({ q: "e", scope: RETAIL }));
  await expect(resultRows(page).first()).toBeVisible();
  expect(await tabCount(page, "classes")).toBeGreaterThan(0);
  await addCondition(page, { has: false, layer: "requirement" }, ["no.requirement"]);
  expect(await tabCount(page, "classes")).toBe(0);
  expect(await tabCount(page, "requirements")).toBe(0);
});

test("S40-04: the conditions are in the address: a reload and a link in a new tab show the same; unknown values dropped", async ({ page, context }) => {
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl({ kind: "attributes", scope: RETAIL }));
  await expect(resultRows(page).first()).toBeVisible();
  await addCondition(page, { has: true, layer: "pii" }, [PII]);
  await addCondition(page, { has: false, layer: "requirement", field: "kind", values: ["dq_rule"] }, [PII, NO_DQ]);
  await expect(page).toHaveURL(/[?&]c=has\.pii&c=no\.requirement\.kind%3Adq_rule/);
  const url = page.url();
  const names = await sorted(page);
  await page.reload();
  await expectConditions(page, [PII, NO_DQ]);
  await expect(filtersText(page)).toHaveText("has personal data · has no requirement or rule: kind Data quality rule");
  expect(await sorted(page)).toEqual(names);
  const other = await context.newPage();
  await other.goto(url);
  await expectConditions(other, [PII, NO_DQ]);
  expect(await sorted(other)).toEqual(names);
  await other.close();
  await page.goto(`${catalogUrl({ kind: "attributes", scope: RETAIL })}&c=has.mapping.system%3Anowhere&c=nonsense&c=has.pii`);
  await expectConditions(page, [PII]);
  await expect(page).not.toHaveURL(/nowhere|nonsense/);
});

test("S40-04: a long requirement name in a condition: the chip is cut with its title, nothing scrolls sideways, at 1,280 and 390 px", async ({ page }) => {
  const long = "Every e-mail address of an active customer is unique across the CRM, the web shop and every country's service desk";
  const db = await readDb(E2E_DB);
  db.requirement.find((r) => r.workspace_id === RETAIL && r.key === "REQ-103")!.name = long;
  await writeDb(E2E_DB, db);
  await signInTo(page, "Łukasz");
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(catalogUrl({ kind: "attributes", scope: RETAIL }));
    await expect(resultRows(page).first()).toBeVisible();
    await addCondition(page, { has: true, layer: "requirement", field: "name", values: ["req-103"] }, ["has.requirement.name:req-103"]);
    const edit = conditionChips(page).first().getByTestId("button-condition-edit");
    await expect(edit).toHaveAttribute("title", `Has requirement or rule: requirement REQ-103 ${long}`);
    const chip = (await conditionChips(page).first().boundingBox())!;
    expect(chip.width, `${width}: at most 420 px`).toBeLessThanOrEqual(420.5);
    expect(chip.x + chip.width, `${width}: inside the screen`).toBeLessThanOrEqual(width);
    await expect(page.getByTestId("button-condition-remove")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${width}: the page`).toBeLessThanOrEqual(0);
    expect(await resultNames(page)).toEqual(["email"]);
  }
});
