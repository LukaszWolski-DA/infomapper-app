// Slice 61's steps: the Overview's «Export model…», its dialog, a download read back, and what the server's own read
// and writer give for the same state (`readModelExport` over the e2e data file), to compare a download with.

import { readFile } from "node:fs/promises";
import { expect, type Locator, type Page } from "@playwright/test";
import { parse } from "yaml";
import { modelExportCounts, modelExportText, readModelExport, type ModelExportCounts } from "../../src/compose/model-export";
import type { Workspace } from "../../src/domain/types";
import { chooseOption } from "../choose";
import { composedStore, RETAIL } from "../slice-35/helpers";

export { archive } from "../slice-07a/helpers";
export { signInAs, expectToast } from "../slice-00/helpers";
export { EXAMPLE } from "../slice-48/helpers";
export { DEMO_BASELINE, RETAIL } from "../slice-35/helpers";

export const homeUrl = (ws: string = RETAIL) => `/w/${ws}`;
export const exportButton = (page: Page): Locator => page.getByTestId("button-export-model");
export const exportDialog = (page: Page): Locator => page.getByTestId("dialog-model-export");
export const stateSelect = (page: Page): Locator => exportDialog(page).getByTestId("select-model-state");
export const formatSeg = (page: Page): Locator => exportDialog(page).getByTestId("seg-model-format");
export const countsBox = (page: Page): Locator => exportDialog(page).getByTestId("model-export-counts");

/** Opens the dialog from the Overview (once the button has hydrated: a click before it is lost). */
export async function openExport(page: Page, ws: string = RETAIL): Promise<Locator> {
  await page.goto(homeUrl(ws));
  await expect(async () => {
    await exportButton(page).click();
    await expect(exportDialog(page)).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 15_000 });
  return exportDialog(page);
}

/** Chooses the model state: `live` or a baseline's id; waits until the counts are the chosen state's. */
export async function chooseState(page: Page, state: string): Promise<void> {
  await chooseOption(stateSelect(page), { value: state });
  await expect(countsBox(page)).toHaveAttribute("data-state", state);
}

export const chooseFormat = (page: Page, format: "yaml" | "json") => chooseOption(formatSeg(page), { value: format });

/** The counts the dialog shows, by key (`data-count`, `data-n`). */
export async function shownCounts(page: Page): Promise<Record<string, number>> {
  await expect(countsBox(page).locator("[data-count]").first()).toBeVisible();
  return countsBox(page)
    .locator("[data-count]")
    .evaluateAll((items) => Object.fromEntries(items.map((li) => [li.getAttribute("data-count"), Number(li.getAttribute("data-n"))])));
}

/** The same counts flat, as the dialog lists them. */
export const flatCounts = (c: ModelExportCounts): Record<string, number> => {
  const { modules, ...core } = c;
  return { ...core, ...modules };
};

/** Clicks a button in the dialog and answers the downloaded file's name and text. */
export async function downloadBy(page: Page, testId: "button-model-download" | "button-model-schema"): Promise<{ name: string; text: string }> {
  const [download] = await Promise.all([page.waitForEvent("download"), exportDialog(page).getByTestId(testId).click()]);
  const path = await download.path();
  return { name: download.suggestedFilename(), text: await readFile(path!, "utf8") };
}

/** What the server's read and writer give for this state of the e2e data file (the route's own code). */
export async function serverFile(workspaceId: string, state: "live" | string) {
  const store = composedStore();
  const workspace = (await store.workspaces.get(workspaceId)) as Workspace;
  const read = (await readModelExport(store, workspace, state))!;
  return { file: read.file, yaml: modelExportText(read.file, "yaml"), json: modelExportText(read.file, "json"), counts: modelExportCounts(read.file) };
}

export const yamlOf = (text: string): unknown => parse(text, { version: "1.2" });
