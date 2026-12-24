// Slice 66's e2e helpers: the home's "Not finished yet", the mapping panel, and the errors the demo does not have (a key
// loaded from the wrong table, an optional key against its relationship, a direct mapping that keeps its rule).

import { expect, type Locator, type Page } from "@playwright/test";
import { readDb, writeDb } from "../../src/data/local/file";
import { updateAttribute } from "../../src/domain/commands/attribute";
import { createMapping } from "../../src/domain/commands/mapping";
import { E2E_DB } from "../config";
import { asUser, loadModel, RETAIL, SEED_IDS } from "../slice-20/helpers";

export * from "../slice-20/helpers";
export { archive } from "../slice-07a/helpers";
export { writeInfoCubeOff } from "../slice-22/helpers";

const LUKASZ = SEED_IDS.userLukasz;

/** A logical attribute of the demo by its entity's and its own name. */
async function attributeOf(entity: string, name: string) {
  const m = await loadModel();
  const e = m.entities.find((x) => x.name === entity && x.model_level === "logical")!;
  return { m, a: m.attributes.find((x) => x.entity_id === e.id && x.name === name)! };
}

/** Test data (E2): `order_line.ord_id`, a foreign key to `order_header`, loads Sales Order's copy of Customer's key. */
export async function keyFromTheWrongTable(): Promise<void> {
  const { m, a } = await attributeOf("Sales Order", "customer_id");
  const table = m.sourceTables.find((t) => t.name === "order_line")!;
  const column = m.sourceColumns.find((c) => c.source_table_id === table.id && c.name === "ord_id")!;
  await asUser(LUKASZ, (ctx, access) =>
    createMapping(ctx, access, { attribute: a, entity: { model_level: "logical" }, column, mappings: m.mappings, mappingInputs: m.mappingInputs }, { attributeId: a.id, sourceColumnId: column.id }),
  );
}

/** Test data (E5): Order Line's copy of Sales Order's key may be empty, although every Order Line has a Sales Order. */
export async function optionalKey(): Promise<void> {
  const { m, a } = await attributeOf("Order Line", "order_id");
  await asUser(LUKASZ, (ctx, access) => updateAttribute(ctx, access, { attribute: a, attributes: m.attributes, entities: m.entities, lostOriginals: m.lostOriginals }, { attributeId: a.id, expectedVersion: a.version, isNullable: true }));
}

export const KEPT_RULE = "TRIM(email_addr)";
/** The approved direct mapping customers.email_addr → Customer.email of the e2e data file. */
export async function emailMapping() {
  const { a } = await attributeOf("Customer", "email");
  return (await readDb(E2E_DB)).mapping.find((x) => x.workspace_id === RETAIL && x.attribute_id === a.id && x.status === "approved")!;
}
/** Test data (E4): that mapping keeps the rule it had as a transformation, its approval given since. */
export async function keptRule(): Promise<string> {
  const { id } = await emailMapping();
  const db = await readDb(E2E_DB);
  Object.assign(db.mapping.find((x) => x.id === id)!, { rule_expression: KEPT_RULE });
  await writeDb(E2E_DB, db);
  return id;
}

export const mappingPanel = (page: Page): Locator => page.getByTestId("panel-mapping");
export const removeRule = (page: Page): Locator => mappingPanel(page).getByTestId("button-remove-rule");

// ---- "Not finished yet" ----
export const unfinishedSection = (page: Page): Locator => page.getByTestId("section-unfinished");
export const unfinishedFold = (page: Page): Locator => page.getByTestId("unfinished-fold");
export const unfinishedKind = (page: Page, id: string): Locator => page.locator(`[data-testid="unfinished-kind"][data-kind="${id}"]`);
export const unfinishedLines = (page: Page, id: string): Locator => unfinishedKind(page, id).getByTestId("unfinished-line");
/** Each kind's id, title and count, in the order shown. */
export const kindCounts = (page: Page): Promise<[string, string, number][]> =>
  page.getByTestId("unfinished-kind").evaluateAll((els) =>
    els.map((e) => [e.getAttribute("data-kind")!, e.querySelector('[data-testid="unfinished-title"]')!.textContent!, Number(e.querySelector('[data-testid="unfinished-count"]')!.textContent)] as [string, string, number]),
  );
/** Opens the section, or a kind inside it (a click before the page has hydrated is lost: tried again until it is open). */
export async function openUnfinished(page: Page, kind?: string): Promise<void> {
  const fold = kind ? unfinishedKind(page, kind) : unfinishedFold(page);
  await expect(async () => {
    if ((await fold.getAttribute("data-open")) !== "true") await fold.getByTestId("check-fold").first().click();
    await expect(fold).toHaveAttribute("data-open", "true", { timeout: 2_000 });
  }).toPass({ timeout: 20_000 });
}
