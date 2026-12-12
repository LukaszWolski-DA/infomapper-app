// S51-04: Help 1's and 2a's walk-throughs still hold after chapter C's additions: Compare with Stage 1 sign-off shows nine
// changes, the Model tab holds the four concepts with ten entities (slice 53), DAILY_WEATHER feeds Weather.

import { signInAs } from "../slice-00/helpers";
import { test, expect } from "./fixtures";
import { EXAMPLE, exampleCanvasUrl } from "../slice-48/helpers";
import { SOURCES } from "../slice-50/helpers";

test("S51-04: Compare still shows nine changes; four concepts with ten entities; DAILY_WEATHER feeds Weather", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(`/w/${EXAMPLE.workspace}?tab=baselines`);
  // slice 55: two baselines since the hand-over; Stage 1 sign-off's row
  await page.getByTestId("baseline-row").filter({ hasText: "Stage 1 sign-off" }).getByRole("button", { name: "Compare…" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByTestId("text-compare-line")).toContainText("9 changes from");
  await expect(dialog).toContainText("Added (3)");
  await expect(dialog).toContainText("Changed (6)");
  await expect(dialog).not.toContainText("Weather");
  await expect(dialog).not.toContainText("City Mobility Report");

  // A3's step 3: four concepts, ten entities (slice 53: Bike Repair, Station Status, Maintenance Visit)
  await page.goto(exampleCanvasUrl("Learn: A Getting started", "Overview: logical model"));
  await expect(page.getByTestId("tree-concept-head")).toHaveText([/^Customer\s*1$/, /^Rental\s*1$/, /^Fleet\s*3$/, /^Stations\s*5$/]);

  // B1's step 5: DAILY_WEATHER feeds Weather (6 mappings) and City Mobility Report (1)
  await page.goto(exampleCanvasUrl("Learn: B Sources", "Topic: Source systems", `?card=source:${SOURCES.table("DAILY_WEATHER")}`));
  const table = page.getByTestId("panel-source-table");
  await expect(table.getByText("Weather", { exact: true })).toBeVisible();
  await expect(table.getByText("6 mappings", { exact: true })).toBeVisible();
});
