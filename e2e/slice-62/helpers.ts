// Slice 62's e2e helpers: the model import's dialog on "Customer & orders", its samples (src/domain/ldm/samples/, read
// from disk: D-S9, the app has none), the plan the domain makes of a file against the e2e data file's workspace (what the
// review must show), and the rows the import writes, read back from the e2e data file.

import fs from "node:fs";
import path from "node:path";
import { expect, type Page } from "@playwright/test";
import { planLdm } from "../../src/domain/ldm/plan";
import { readLdm } from "../../src/domain/ldm/read";
import { ldmWorkspaceOf } from "../../src/domain/ldm/words";
import { canvasUrl, expectToast, loadModel, openCanvas, RETAIL, SEED_IDS, signInAs } from "../slice-01a/helpers";

export { canvasUrl, expectToast, loadModel, openCanvas, RETAIL, SEED_IDS, signInAs };

export const CANVAS = "Customer & orders";
export const sample = (name: string) => fs.readFileSync(path.resolve("src", "domain", "ldm", "samples", name), "utf8");

export const dialog = (page: Page) => page.getByTestId("dialog-model-import");
export const importButton = (page: Page) => page.getByTestId("button-import-model");

/** Signs in, opens "Customer & orders" and the dialog from the Model tab. */
export async function openModelImport(page: Page, user: Parameters<typeof signInAs>[1] = "Łukasz") {
  await signInAs(page, user);
  await openCanvas(page, canvasUrl());
  await page.getByTestId("tab-model").click();
  await importButton(page).click();
  await expect(dialog(page)).toBeVisible();
  return dialog(page);
}

/** Hands a file to the dialog's drop zone. */
export async function giveFile(page: Page, name: string, text: string) {
  await page.getByTestId("input-ldm-file").setInputFiles({ name, mimeType: "text/plain", buffer: Buffer.from(text, "utf8") });
}

/** What the domain plans of a file against the e2e data file's workspace now: what the review must show. */
export async function expectedPlan(text: string) {
  const model = await loadModel();
  return planLdm(readLdm(text), ldmWorkspaceOf(model, RETAIL));
}

/** The live logical entities' names in the workspace. */
export async function entityNames() {
  return (await loadModel()).entities.filter((e) => e.model_level === "logical").map((e) => e.name);
}

/** Reads the file, goes to the review and imports, then the toast. */
export async function importFile(page: Page, name: string, text: string, toast: string | RegExp) {
  await giveFile(page, name, text);
  await expect(page.getByTestId("ldm-loaded")).toBeVisible();
  await page.getByTestId("button-ldm-next").click();
  await expect(page.getByTestId("model-import-step-2")).toHaveAttribute("aria-current", "step");
  await page.getByTestId("button-ldm-import").click();
  await expectToast(page, toast, 20_000);
  await expect(dialog(page)).toHaveCount(0);
}
