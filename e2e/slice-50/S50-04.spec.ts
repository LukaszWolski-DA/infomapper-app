// S50-04: Help 1's walk-throughs the story touched still hold: Baselines (M3: Compare with Stage 1 sign-off, nine lines
// since slice 50), the object browser's four systems and the five Learn projects.

import { signInAs } from "../slice-00/helpers";
import { test, expect } from "./fixtures";
import { EXAMPLE, exampleCanvasUrl } from "../slice-48/helpers";

test("S50-04: Compare with Stage 1 sign-off shows the nine changes since it; four systems; seven projects (slice 56)", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(`/w/${EXAMPLE.workspace}?tab=baselines`);
  // slice 55: two baselines since the hand-over; Stage 1 sign-off's row
  await page.getByTestId("baseline-row").filter({ hasText: "Stage 1 sign-off" }).getByRole("button", { name: "Compare…" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByTestId("text-compare-line")).toContainText("9 changes from");
  await expect(dialog).toContainText("Added (3)");
  await expect(dialog).toContainText("Changed (6)");
  for (const item of ["Customer.phone", "BOOKING · STATION.CAPACITY", "BIKE.SERIAL_NO →", "BOOKING · CUSTOMER.CREATED_BY", "BOOKING · STATION.STATION_NM", "FLEET · BIKE.PURCHASED", "FLEET · BIKE.SERIAL_NO"]) {
    await expect(dialog, item).toContainText(item);
  }
  // M3's step 3: the filter "status" still finds Rental.status's change only
  await dialog.getByPlaceholder("A name, e.g. Customer or cust_no").fill("status");
  await expect(dialog.getByTestId("text-compare-line")).toContainText("9 changes from");
  await expect(dialog.getByTestId("text-compare-line")).toContainText("; 1 shown by the filter");
  await expect(dialog.getByTestId("compare-group-changed")).toContainText("Rental.status");

  // A3's step 4: the Sources tab lists four systems
  await page.goto(exampleCanvasUrl("Learn: A Getting started", "Overview: logical model"));
  await page.getByRole("tab", { name: "Sources" }).click();
  await expect(page.getByTestId("tree-system-head")).toHaveText([/^BOOKING/, /^DOCK_FEED/, /^FLEET/, /^WEATHER/]);
  await expect(page.getByTestId("tree-system-changes")).toHaveText(["2", "1"]);

  // A2's step 3: the Learn projects in the path's project menu (slice 55: six, with Learn: E Requirements; slice 56: seven, with Learn: F Canvas)
  await page.getByTestId("switcher-project").click();
  await expect(page.getByTestId("menu-item-project")).toHaveText([/Learn: A Getting started/, /Learn: B Sources/, /Learn: C The logical model/, /Learn: D Mappings/, /Learn: E Requirements/, /Learn: F Canvas/, /Learn: G InfoCube/]);
});
