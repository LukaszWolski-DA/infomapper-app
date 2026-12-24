// Slice 67's e2e helpers: the attribute panel's flags, the dialog «Link as a copy of…», and test data on the demo: a
// foreign key under a name of its own, a primary key that may be empty (older data, which no command writes any more).

import { expect, type Locator, type Page } from "@playwright/test";
import { readDb, writeDb } from "../../src/data/local/file";
import { updateAttribute, type UpdateAttributeInput } from "../../src/domain/commands/attribute";
import type { Attribute } from "../../src/domain/types";
import { E2E_DB } from "../config";
import { asUser, loadModel, SEED_IDS } from "../slice-20/helpers";
import { attributeOf } from "../slice-10c/helpers";

export * from "../slice-66/helpers";
export { attributeOf, pasteAs, rawAttribute } from "../slice-10c/helpers";
export { groupsOf } from "../slice-09/helpers";
export { starUrl } from "../slice-15a/helpers";

/** Test data: changes an attribute through the domain, as Łukasz or another person (another session). */
export async function changeAs(entity: string, name: string, change: Omit<UpdateAttributeInput, "attributeId" | "expectedVersion">, userId: string = SEED_IDS.userLukasz): Promise<string> {
  const m = await loadModel();
  const a = await attributeOf(entity, name);
  await asUser(userId, (ctx, access) => updateAttribute(ctx, access, { attribute: a, attributes: m.attributes, entities: m.entities, lostOriginals: m.lostOriginals }, { attributeId: a.id, expectedVersion: a.version, ...change }));
  return a.id;
}

/** Test data as before slice 67: these primary keys may be empty, written straight into the e2e file. */
export async function emptyKeys(ids: readonly string[]): Promise<void> {
  const db = await readDb(E2E_DB);
  for (const a of db.attribute) if (ids.includes(a.id)) a.is_nullable = true;
  await writeDb(E2E_DB, db);
}

const madeId = (n: number) => `01a67000-0000-7000-8000-${String(n).padStart(12, "0")}`;
/** Test data as before slice 67: Order Line's key and `more` further ones of it that may be empty; every id. */
export async function manyEmptyKeys(more: number): Promise<string[]> {
  const key = await attributeOf("Order Line", "order_line_id");
  const db = await readDb(E2E_DB);
  const row = db.attribute.find((a) => a.id === key.id)!;
  row.is_nullable = true;
  const made: Attribute[] = Array.from({ length: more }, (_, i) => ({ ...row, id: madeId(i + 1), name: `part_key_${i + 1}`, sort_order: 100 + i }));
  db.attribute.push(...made);
  await writeDb(E2E_DB, db);
  return [key.id, ...made.map((a) => a.id)];
}

// ---- the panel ----
export const flag = (page: Page, name: string): Locator => page.getByTestId("panel-attribute").getByTestId("flags-attribute").getByRole("button", { name, exact: true });
export const neverEmpty = (page: Page): Locator => page.getByTestId("panel-attribute").getByTestId("hint-never-empty");
export const linkButton = (page: Page): Locator => page.getByTestId("panel-attribute").getByTestId("button-link-copy");

// ---- the dialog ----
export const linkDialog = (page: Page): Locator => page.getByTestId("dialog-link-copy");
export const linkKey = (page: Page, path: string): Locator => linkDialog(page).locator(`[data-testid="item-link-key"][data-key="${path}"]`);
export const linkConfirm = (page: Page): Locator => linkDialog(page).getByTestId("button-link-confirm");
/** The keys a part of the list shows ("link-related", "link-others"). */
export const keysIn = (page: Page, part: "link-related" | "link-others"): Promise<string[]> =>
  linkDialog(page).getByTestId(part).getByTestId("item-link-key").evaluateAll((els) => els.map((e) => e.getAttribute("data-key")!));
export async function openLinkDialog(page: Page): Promise<void> {
  await linkButton(page).click();
  await expect(linkDialog(page)).toBeVisible();
}
export async function chooseKey(page: Page, path: string): Promise<void> {
  await linkKey(page, path).getByRole("radio").check();
}

/** Test data (S67-03): Customer Address.country_code as a foreign key of its own name, `land`. */
export const ownNamedKey = () => changeAs("Customer Address", "country_code", { name: "land", isForeignKey: true, isNullable: false });

// ---- the home ----
export const turnOff = (page: Page): Locator => page.getByTestId("button-turn-off-empty");
