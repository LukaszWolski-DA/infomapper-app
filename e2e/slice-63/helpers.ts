// Slice 63's e2e helpers: naming rules written as test data through the domain (as the server writes them), the
// conventions tab's box, the model check lines' buttons on the project home and in the panels, and Ctrl+click.

import { expect, type Locator, type Page } from "@playwright/test";
import { DATA_WAREHOUSE_PRESET } from "../../src/compose/naming";
import { updateAttribute } from "../../src/domain/commands/attribute";
import { applyNamingPreset } from "../../src/domain/commands/naming";
import { asUser } from "../slice-01b/helpers";
import { loadModel, RETAIL, SEED_IDS } from "../slice-01a/helpers";
import { openGroup } from "../slice-20/helpers";

export { canvasUrl, card, cardEl, loadItems, loadModel, openCanvas, RETAIL, SEED_IDS } from "../slice-01a/helpers";
export { rowNamed } from "../slice-01b/helpers";
export { signInAs, expectToast } from "../slice-00/helpers";
export { hydrated, projectHome } from "../slice-09/helpers";
export { checkGroup, checkLines, checksBox, boxItems, statusChecks, OM_HOME, C360_HOME, markOf, expectMark } from "../slice-20/helpers";
export { conventionsUrl } from "../slice-23/helpers";

export const LUKASZ = SEED_IDS.userLukasz;
export const BANK = SEED_IDS.wsBankX;

/** Test data: the preset «Data warehouse» in "Retail Co – DWH", as Łukasz, through the domain. */
export async function presetAs(userId: string = LUKASZ): Promise<void> {
  const rules = (await loadModel()).namingRules;
  await asUser(userId, (ctx, access) => applyNamingPreset(ctx, access, { rules }, {}, DATA_WAREHOUSE_PRESET));
}

/** Test data: an attribute renamed through the domain (a name that breaks a rule). */
export async function renameAttributeAs(entity: string, attribute: string, name: string): Promise<string> {
  const m = await loadModel();
  const e = m.entities.find((x) => x.name === entity && x.deleted_at === null)!;
  const a = m.attributes.find((x) => x.entity_id === e.id && x.name === attribute && x.deleted_at === null)!;
  await asUser(LUKASZ, (ctx, access) => updateAttribute(ctx, access, { attribute: a, attributes: m.attributes, entities: m.entities, lostOriginals: m.lostOriginals }, { attributeId: a.id, expectedVersion: a.version, name }));
  return a.id;
}

/** An attribute of the e2e data file by its entity's and its own name. */
export async function attributeNamed(entity: string, attribute: string) {
  const m = await loadModel();
  const e = m.entities.find((x) => x.name === entity && x.deleted_at === null)!;
  return m.attributes.find((x) => x.entity_id === e.id && x.name === attribute && x.deleted_at === null);
}

// ---- the conventions tab's box ----

export const rulesBox = (page: Page) => page.getByTestId("box-naming-rules");
export const ruleRow = (page: Page, kind: string) => rulesBox(page).locator(`[data-testid="row-naming-rule"][data-kind="${kind}"]`);
export const styleSelect = (row: Locator) => row.getByTestId("select-naming-style");

/** Picks a style in a kind's select (the shared Select: a button and a list box). */
export async function chooseStyle(page: Page, kind: string, label: string): Promise<void> {
  await styleSelect(ruleRow(page, kind)).click();
  await page.getByRole("option", { name: label, exact: true }).click();
}

/** The live naming rules of the e2e data file, as [kind, style]. */
export const storedRules = async (ws: string = RETAIL) =>
  (await loadModel(ws)).namingRules.map((r) => [r.kind, r.style, r.pk_suffix, r.bk_suffixes] as const);

// ---- the lines' buttons ----

/** A home check line with its button, by the line's name. */
export const fixLine = (page: Page, group: string, name: string) =>
  page.locator(`[data-testid="check-group"][data-group="${group}"]`).getByTestId("check-line-fix").filter({ has: page.getByTestId("check-line").filter({ hasText: name }) });

/** Ctrl+click at a point (Windows and Linux: Ctrl; the e2e run is on Linux). */
export async function ctrlClick(page: Page, at: { x: number; y: number }): Promise<void> {
  await page.keyboard.down("Control");
  await page.mouse.click(at.x, at.y);
  await page.keyboard.up("Control");
}

/** The project home's group opened (Normal groups start shut, slice 49). */
export async function openCheckGroup(page: Page, group: string): Promise<void> {
  const g = page.locator(`[data-testid="check-group"][data-group="${group}"]`);
  await expect(g).toBeVisible();
  await openGroup(g);
}
