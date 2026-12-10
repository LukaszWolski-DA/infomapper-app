// Slice 43's helpers: a concept in the Model tab (its head, its menu, its tooltip), the definition dialog, the stored
// concept, and test data written straight into the e2e file (a concept in the archived "Bank X – Risk DWH"). The catalog's
// helpers come from slices 39 to 42.

import { expect, type Locator, type Page } from "@playwright/test";
import { readDb, writeDb } from "../../src/data/local/file";
import { SEED_IDS, SEED_USERS } from "../../src/data/local/seed";
import type { Concept } from "../../src/domain/types";
import { E2E_DB } from "../config";

export { canvasUrl, openCanvas } from "../slice-01a/helpers";
export { expectToast, newSession, signInAs } from "../slice-00/helpers";
export { groupsOf, hydrated, recordToasts, STALE, toasts } from "../slice-09/helpers";
export { conflictLine, keepMine, otherValue, useThis } from "../slice-13/helpers";
export { redoButton, undoButton } from "../slice-12a/helpers";

export const RETAIL = SEED_IDS.wsRetailDwh;

/** A stored concept by its name in a workspace (live). */
export async function storedConcept(name: string, ws: string = RETAIL): Promise<Concept> {
  const db = await readDb(E2E_DB);
  return db.concept.find((c) => c.workspace_id === ws && c.deleted_at === null && c.name === name)!;
}

/** A concept's group in the Model tab, its head (the name with the tooltip) and its ⋯ button. */
export const conceptGroup = (page: Page, id: string) => page.locator(`[data-testid="tree-concept"][data-concept-id="${id}"]`);
export const conceptHead = (page: Page, id: string) => conceptGroup(page, id).getByTestId("tree-concept-head");
export const conceptMenuButton = (page: Page, id: string) => conceptGroup(page, id).getByTestId("button-concept-menu");

/** Opens the concept's ⋯ menu; answers its items' texts in order. */
export async function openConceptMenu(page: Page, id: string): Promise<string[]> {
  await conceptGroup(page, id).hover();
  await conceptMenuButton(page, id).click();
  const items = page.getByRole("menuitem");
  await expect(items.first()).toBeVisible();
  return (await items.allTextContents()).map((t) => t.replace("Dbl-click", "").trim());
}

/** The definition dialog and its parts. */
export const rteDialog = (page: Page) => page.getByTestId("dialog-rich-text");
export const rteEditor = (dialog: Locator) => dialog.getByTestId("rte-content");
export const rteSave = (dialog: Locator) => dialog.getByTestId("button-rte-save");

/** Opens the concept's definition dialog from its menu ("Write a definition…" or "Edit definition…"). */
export async function openDefinition(page: Page, id: string, item: "Write a definition…" | "Edit definition…") {
  await openConceptMenu(page, id);
  await page.getByRole("menuitem", { name: item }).click();
  await expect(rteDialog(page)).toBeVisible();
  await expect(rteEditor(rteDialog(page))).toBeVisible();
}

/** Test data: a concept in the archived "Bank X – Risk DWH" (it has none), with a definition, as Łukasz wrote it. */
export async function bankConcept(): Promise<string> {
  const db = await readDb(E2E_DB);
  const at = new Date().toISOString();
  const lukasz = SEED_USERS.lukasz.id;
  const id = "01a0f9e9-2043-7b1a-8c35-5e1f0a7e4301";
  db.concept.push({
    id,
    workspace_id: SEED_IDS.wsBankX,
    name: "Exposure",
    description_html: "<p>What the bank may lose on a counterparty.</p>",
    description_text: "What the bank may lose on a counterparty.",
    color: "#2F7DD1",
    sort_order: 0,
    version: 1,
    created_at: at,
    created_by: lukasz,
    updated_at: at,
    updated_by: lukasz,
    deleted_at: null,
  });
  await writeDb(E2E_DB, db);
  return id;
}
export const bankCanvasUrl = () => `/w/${SEED_IDS.wsBankX}/p/${SEED_IDS.projBankFirst}/c/${SEED_IDS.canvasBankFirst}`;

/** Slice 49 (S49-03): a concept head's tooltip is its own text, then the fold line ("Fold {name}. Alt+click: all groups."). */
export const withFold = (tip: string, open = true): string => `${tip}
${open ? "Fold" : "Open"} ${tip.split(":")[0]}. Alt+click: all groups.`;
