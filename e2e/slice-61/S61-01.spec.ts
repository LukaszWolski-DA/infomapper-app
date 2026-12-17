// S61-01 (slice 61, AC-1 and AC-2; E2, E3, E8, D-S5, D-S6): «Export model…» at the end of the Overview's stats row for
// every role (an Owner, a Reviewer, a Reader who is a guest), in an archived workspace and in the help's example. Its
// dialog: «Export the model of {workspace}», `Model state` (the live model, then each baseline newest first), `Format`
// (YAML by default, JSON), the counts of what the file holds (InfoCube's facts and dimensions while it is on), the same
// counts as the server's file, Download, Cancel and the schema; no preview, no Copy.

import { test, expect } from "./fixtures";
import {
  archive,
  countsBox,
  DEMO_BASELINE,
  EXAMPLE,
  exportButton,
  exportDialog,
  flatCounts,
  formatSeg,
  openExport,
  RETAIL,
  serverFile,
  shownCounts,
  signInAs,
  stateSelect,
} from "./helpers";
import { storedBaseline } from "../slice-35/helpers";

test.use({ seed: "full" });

test("S61-01: the button for every role, the dialog's choices and counts, live and a baseline", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const dialog = await openExport(page);
  // the button is the stats row's last item
  await expect(page.getByTestId("stats-workspace").locator(":scope > *").last()).toHaveAttribute("data-testid", "button-export-model");
  await expect(dialog.getByTestId("text-model-export-title")).toHaveText("Export the model of Retail Co – DWH");
  await expect(stateSelect(page)).toHaveAttribute("data-value", "live");
  await expect(formatSeg(page).locator('button[aria-pressed="true"]')).toHaveText("YAML");
  await expect(formatSeg(page).locator("button")).toHaveText(["YAML", "JSON"]);
  await expect(dialog.getByRole("button")).toContainText(["JSON Schema (model/v1)", "Cancel", "Download"]);
  await expect(dialog.getByText("Copy", { exact: true })).toHaveCount(0);

  // the live model's counts: AC-2's nine and InfoCube's two, as the server's file holds them
  await expect(countsBox(page)).toHaveAttribute("data-state", "live");
  const live = await serverFile(RETAIL, "live");
  expect(await shownCounts(page)).toEqual(flatCounts(live.counts));
  expect(Object.keys(await shownCounts(page))).toEqual(["concepts", "entities", "attributes", "relationships", "systems", "tables", "columns", "mappings", "requirements", "facts", "dimensions"]);
  expect(live.counts.modules.facts).toBeGreaterThan(0);

  // the model state's choices: the live model, then the baseline; its counts are the baseline's own
  const baseline = (await storedBaseline(DEMO_BASELINE.name))!;
  await stateSelect(page).click();
  const options = page.getByTestId("select-list").locator('[role="option"]');
  await expect(options).toHaveText(["Live model (changes as people work)", /^Baseline “Stage 1 sign-off” \(.+\)$/]);
  await options.nth(1).click();
  await expect(countsBox(page)).toHaveAttribute("data-state", baseline.id);
  expect(await shownCounts(page)).toEqual(flatCounts((await serverFile(RETAIL, baseline.id)).counts));

  // Cancel closes it
  await dialog.getByTestId("button-model-cancel").click();
  await expect(exportDialog(page)).toHaveCount(0);

  // a Reviewer and a Reader (a guest) have it too
  for (const name of ["Piotr Wiśniewski", "Kasia Zielińska"] as const) {
    await signInAs(page, name);
    await openExport(page);
    expect(await shownCounts(page)).toEqual(flatCounts(live.counts));
  }

  // archived: still there, for the Reader too
  await archive();
  await signInAs(page, "Kasia Zielińska");
  await openExport(page);
  expect(await shownCounts(page)).toEqual(flatCounts(live.counts));
});

test("S61-01: in the help's example, with its baselines", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const dialog = await openExport(page, EXAMPLE.workspace);
  await expect(exportButton(page)).toBeVisible();
  await expect(dialog.getByTestId("text-model-export-title")).toHaveText("Export the model of Example – Bike rental");
  await stateSelect(page).click();
  const options = page.getByTestId("select-list").locator('[role="option"]');
  await expect(options).toHaveText(["Live model (changes as people work)", /^Baseline “Hand-over to developers” \(.+\)$/, /^Baseline “Stage 1 sign-off” \(.+\)$/]);
  await options.first().click();
  await expect(countsBox(page)).toHaveAttribute("data-state", "live");
  const counts = await shownCounts(page);
  expect(counts.entities).toBeGreaterThan(0);
  expect(counts.facts).toBeGreaterThan(0);
});
