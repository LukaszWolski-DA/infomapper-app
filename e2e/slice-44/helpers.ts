// Slice 44's helpers. Slice 39's to 42's sign in, grant the licence, open the drawer and drive the entry dialog; these
// read the drawer's Responsibility (a role's text, where it comes from, its source link), drive the dialog's Owner and
// Data steward fields and their suggestions, and write test data into the e2e file (a catalog editor, an archive).

import { expect, type Page } from "@playwright/test";
import { readDb, writeDb } from "../../src/data/local/file";
import type { CatalogEditor } from "../../src/modules/infocatalog/domain/types";
import { E2E_DB } from "../config";
import { drawer, entryDialog, hydratedButton, RETAIL, SEED_IDS } from "../slice-42/helpers";

export * from "../slice-42/helpers";

/** The drawer's Responsibility section, a role's value, where it comes from, its source link and its button. */
export const respSection = (page: Page) => drawer(page).getByTestId("section-drawer-responsibility");
export const role = (page: Page, r: "owner" | "steward") => respSection(page).locator(`[data-testid="text-responsibility"][data-role="${r}"]`);
export const roleName = (page: Page, r: "owner" | "steward") => role(page, r).getByTestId("text-responsibility-name");
export const roleFrom = (page: Page, r: "owner" | "steward") => role(page, r).getByTestId("text-responsibility-from");
export const roleSource = (page: Page, r: "owner" | "steward") => role(page, r).getByTestId("button-responsibility-source");
export const respButton = (page: Page) => respSection(page).getByTestId("button-responsibility-edit");

/** The dialog's people fields, their hint and the organization's names. */
export const ownerField = (page: Page) => entryDialog(page).getByTestId("input-catalog-owner");
export const stewardField = (page: Page) => entryDialog(page).getByTestId("input-catalog-steward");
export const peopleHint = (page: Page) => entryDialog(page).getByTestId("text-catalog-people-hint");
export const suggestions = (page: Page) =>
  entryDialog(page)
    .getByTestId("list-catalog-people")
    .locator("option")
    .evaluateAll((xs) => xs.map((x) => (x as HTMLOptionElement).value));

/** Opens the dialog from "Set owner and steward" and waits for the organization's names. */
export async function openPeopleDialog(page: Page) {
  await expect(respButton(page)).toBeVisible();
  await hydratedButton(respButton(page));
  await respButton(page).click();
  await expect(entryDialog(page)).toBeVisible();
  await expect(entryDialog(page).getByTestId("list-catalog-people")).toHaveAttribute("data-loaded", "true");
}

/** A role as the drawer shows it: its text ("Not set" when none) and its note. */
export async function shown(page: Page, r: "owner" | "steward"): Promise<[string, string]> {
  const text = (await role(page, r).getByTestId("text-responsibility-name").count()) ? await roleName(page, r).textContent() : "Not set";
  const from = (await roleFrom(page, r).count()) ? await roleFrom(page, r).textContent() : "";
  return [text ?? "", (from ?? "").replace(/ /g, " ")];
}

/** Test data: a catalog editor of InfoMate in the e2e file (granted by Łukasz). */
export async function makeEditor(userId: string, organizationId: string = SEED_IDS.orgInfoMate) {
  const db = (await readDb(E2E_DB)) as unknown as { catalog_editor?: CatalogEditor[] };
  const at = new Date().toISOString();
  (db.catalog_editor ??= []).push({
    id: `01a0f9e9-2044-7a10-8c44-${String(Date.now()).slice(-12).padStart(12, "0")}`,
    organization_id: organizationId,
    user_id: userId,
    version: 1,
    created_at: at,
    created_by: SEED_IDS.userLukasz,
    updated_at: at,
    updated_by: SEED_IDS.userLukasz,
    deleted_at: null,
  });
  await writeDb(E2E_DB, db as never);
}

/** Test data: a workspace archived in the e2e file. */
export async function archive(ws: string = RETAIL) {
  const db = await readDb(E2E_DB);
  const at = new Date().toISOString();
  db.workspace = db.workspace.map((w) => (w.id === ws ? { ...w, archived_at: at, archived_by: SEED_IDS.userLukasz } : w));
  await writeDb(E2E_DB, db);
}

/** The demo's mappings of an entity's attributes: their ids and target attributes' names. */
export async function mappingOf(entity: string): Promise<{ id: string; attribute: string }> {
  const db = await readDb(E2E_DB);
  const e = db.entity.find((x) => x.workspace_id === RETAIL && x.deleted_at === null && x.name === entity && x.model_level === "logical")!;
  const attributes = new Map(db.attribute.filter((a) => a.entity_id === e.id && a.deleted_at === null).map((a) => [a.id, a.name]));
  const m = db.mapping.find((x) => x.deleted_at === null && attributes.has(x.attribute_id))!;
  return { id: m.id, attribute: attributes.get(m.attribute_id)! };
}

/** A live source system of "Retail Co – DWH" by name, and its first table's first column. */
export async function crmParts(): Promise<{ system: string; table: string; tableName: string; column: string; columnName: string }> {
  const db = await readDb(E2E_DB);
  const system = db.source_system.find((s) => s.workspace_id === RETAIL && s.deleted_at === null && s.name === "CRM")!;
  const table = db.source_table.find((t) => t.source_system_id === system.id && t.deleted_at === null && t.name === "customers")!;
  const column = db.source_column.find((c) => c.source_table_id === table.id && c.deleted_at === null)!;
  return { system: system.id, table: table.id, tableName: table.name, column: column.id, columnName: column.name };
}
