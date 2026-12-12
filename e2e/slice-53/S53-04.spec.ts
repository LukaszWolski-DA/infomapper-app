// S53-04: Help 1's, 2a's, 2b's and 2c's walk-throughs still hold after chapter G's additions: Compare with Stage 1
// sign-off shows nine changes; Show on canvas and model checks walks Bike.serial_number's feed on Topic: Unknown member
// (D-H4); Dim Date has its unknown member; Learn: G's project home lists the deliberate checks.

import { signInAs } from "../slice-00/helpers";
import { test, expect } from "./fixtures";
import { EXAMPLE } from "../slice-48/helpers";
import { exampleId } from "../../src/data/example/ids";
import { helpPlace } from "../../src/data/example/places";
import { helpTopic } from "../../src/domain/help/topics";

test("S53-04: Compare still shows nine changes; Show on canvas's checks; Learn: G's Model checks", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(`/w/${EXAMPLE.workspace}?tab=baselines`);
  // slice 55: two baselines since the hand-over; Stage 1 sign-off's row
  await page.getByTestId("baseline-row").filter({ hasText: "Stage 1 sign-off" }).getByRole("button", { name: "Compare…" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByTestId("text-compare-line")).toContainText("9 changes from");
  await expect(dialog).toContainText("Added (3)");
  await expect(dialog).toContainText("Changed (6)");
  await expect(dialog).not.toContainText("Fact Bike Repair");

  // Show on canvas and model checks: two checks on Topic: Unknown member, the first selects its mapping
  await page.goto(helpPlace(helpTopic("a_show")).href);
  const panel = page.getByTestId("panel-inspector");
  await expect(panel).toContainText("Bike.serial_number → Dim Bike.serial_number");
  await expect(panel).toContainText("Fact Rental.rental_flags_key");
  await expect(panel).not.toContainText("no unknown member");
  await panel.getByText("Bike.serial_number → Dim Bike.serial_number").click();
  await expect(panel).toContainText("Dimensional mapping");

  // Learn: G's project home: one group, three lines
  await page.goto(`/w/${EXAMPLE.workspace}/p/${exampleId("project:g")}`);
  await expect(page.getByTestId("page-project-home")).toContainText("Approved feeds over logical attributes not yet covered");
  await expect(page.getByTestId("page-project-home")).not.toContainText("Dimensions without an unknown member");
});
