// Slice 42's helpers. Slice 39's to 41's sign in, grant the licence, open the drawer, read Lineage and Impact and open the
// lineage table; these find the demo's source systems (S42-01), and since step 4 read the Catalog box, drive the entry
// dialog and read the e2e file's entries (S42-02 to S42-04).

import { expect, type Page } from "@playwright/test";
import { readDb, writeDb } from "../../src/data/local/file";
import { SEED_IDS } from "../../src/data/local/seed";
import type { CatalogEntry } from "../../src/modules/infocatalog/domain/types";
import { E2E_DB } from "../config";
import { drawer, RETAIL } from "../slice-39/helpers";

export * from "../slice-41/helpers";

/** A live source system of "Retail Co – DWH" by its name. */
export async function systemId(name: string, ws: string = RETAIL): Promise<string> {
  const db = await readDb(E2E_DB);
  return db.source_system.find((s) => s.workspace_id === ws && s.deleted_at === null && s.name === name)!.id;
}

/** The live tables of a system, in the file's order, with their column counts. */
export async function tablesOf(system: string): Promise<{ name: string; columns: number }[]> {
  const db = await readDb(E2E_DB);
  return db.source_table
    .filter((t) => t.source_system_id === system && t.deleted_at === null)
    .map((t) => ({ name: t.name, columns: db.source_column.filter((c) => c.source_table_id === t.id && c.deleted_at === null).length }));
}

// ---- step 4: the Catalog box and the entry dialog (S42-02 to S42-04) ----


export const BANK_X = SEED_IDS.wsBankX;

/** The drawer's Catalog box, its read-only parts and its button. */
export const catalogSection = (page: Page) => drawer(page).getByTestId("section-drawer-catalog");
export const editButton = (page: Page) => catalogSection(page).getByTestId("button-catalog-edit");
export const boxDescription = (page: Page) => catalogSection(page).getByTestId("text-catalog-description");
export const boxBy = (page: Page) => catalogSection(page).getByTestId("text-catalog-by");
export const boxTags = (page: Page) => catalogSection(page).getByTestId("button-catalog-tag");
export const boxExamples = (page: Page) => catalogSection(page).getByTestId("row-catalog-example");

/** The entry dialog and its controls. */
export const entryDialog = (page: Page) => page.getByTestId("dialog-catalog-entry");
export const descriptionField = (page: Page) => entryDialog(page).getByTestId("input-catalog-description");
export const tagsField = (page: Page) => entryDialog(page).getByTestId("input-catalog-tags");
export const exampleRows = (page: Page) => entryDialog(page).getByTestId("row-catalog-example-edit");
export const orgTag = (page: Page, tag: string) => entryDialog(page).locator(`[data-testid="button-catalog-org-tag"][data-tag="${tag}"]`);
export const dialogError = (page: Page) => entryDialog(page).getByTestId("text-catalog-entry-error");
export const saveButton = (page: Page) => entryDialog(page).getByTestId("button-catalog-entry-save");

/** A button rendered on the server ignores a click until React hydrated it (slice 41's step 8 flake): wait for its props. */
export const hydratedButton = (button: ReturnType<Page["getByTestId"]>) =>
  expect.poll(() => button.evaluate((e) => Object.keys(e).some((k) => k.startsWith("__reactProps$")))).toBe(true);

/** Opens the entry dialog from the drawer's button, once the button reacts, and waits for the organization's list. */
export async function openEntryDialog(page: Page) {
  await expect(editButton(page)).toBeVisible();
  await hydratedButton(editButton(page));
  await editButton(page).click();
  await expect(entryDialog(page)).toBeVisible();
  // the organization's list is asked when the dialog opens
  await expect(entryDialog(page).getByTestId("list-catalog-org-tags")).toHaveAttribute("data-loaded", "true");
}

/** Fills one example row (added when `add`): its value, note and mark. */
export async function fillExample(page: Page, at: number, value: string, note: string, mark: "Made up" | "Real value", add = true) {
  if (add) await entryDialog(page).getByTestId("button-catalog-example-add").click();
  const row = exampleRows(page).nth(at);
  await row.getByTestId("input-catalog-example-value").fill(value);
  await row.getByTestId("input-catalog-example-note").fill(note);
  await row.getByTestId("seg-catalog-example-mark").getByRole("button", { name: mark }).click();
}

/** Saves the dialog and waits until it closed and the drawer shows the answer read again. */
export async function saveEntry(page: Page) {
  await saveButton(page).click();
  await expect(entryDialog(page)).toHaveCount(0);
  await expect(drawer(page).getByTestId("details-catalog-item")).not.toHaveAttribute("aria-busy", "true");
}

/** The e2e file's catalog entries (deleted ones too). */
export async function storedEntries(): Promise<CatalogEntry[]> {
  return ((await readDb(E2E_DB)) as unknown as { catalog_entry?: CatalogEntry[] }).catalog_entry ?? [];
}
/** The live entry on an item's own column (`attribute_id`, `entity_id`, …), or undefined. */
export async function liveEntryOn(column: keyof CatalogEntry, id: string): Promise<CatalogEntry | undefined> {
  return (await storedEntries()).find((e) => e.deleted_at === null && e[column] === id);
}

/** Test data: an attribute's Personal data flag in the e2e file (an item that becomes personal data later). */
export async function setPersonalData(attributeId: string, on: boolean) {
  const db = await readDb(E2E_DB);
  db.attribute.find((a) => a.id === attributeId)!.is_pii = on;
  await writeDb(E2E_DB, db);
}

/** A built-in classification of a workspace by its name (Bank X has no model yet, but its 19 classifications). */
export async function classificationOf(ws: string, name: string): Promise<string> {
  const db = await readDb(E2E_DB);
  return db.classification.find((c) => c.workspace_id === ws && c.deleted_at === null && c.name === name)!.id;
}

/** The star's rows: a dimensional entity, a measure's row and its attribute, a dimensional mapping. */
export async function starRows() {
  const db = (await readDb(E2E_DB)) as unknown as Record<string, { id: string; name?: string; workspace_id: string; deleted_at: string | null; attribute_id?: string; entity_id?: string; model_level?: string }[]>;
  const live = (t: string) => (db[t] ?? []).filter((x) => x.workspace_id === RETAIL && x.deleted_at === null);
  const fact = live("entity").find((e) => e.name === "Fact Sales" && e.model_level === "dimensional")!;
  const measure = live("cube_measure")[0]!;
  const mapping = live("cube_mapping")[0]!;
  return { fact: fact.id, measure: measure.id, measureAttribute: measure.attribute_id!, mapping: mapping.id };
}
