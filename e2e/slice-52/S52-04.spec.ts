// S52-04: Help 1's, 2a's and 2b's walk-throughs still hold after chapter D's additions: Compare with Stage 1 sign-off shows
// nine changes, Station.geo_point's dot shows its two Drafts, Learn: D's Model consistency names the sent-back mapping and
// the Drafts' type conflicts.

import { signInAs } from "../slice-00/helpers";
import { test, expect } from "./fixtures";
import { EXAMPLE, exampleCanvasUrl } from "../slice-48/helpers";
import { exampleId } from "../../src/data/example/ids";

test("S52-04: Compare still shows nine changes; geo_point's dot; Learn: D's Model consistency", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(`/w/${EXAMPLE.workspace}?tab=baselines`);
  // slice 55: two baselines since the hand-over; Stage 1 sign-off's row
  await page.getByTestId("baseline-row").filter({ hasText: "Stage 1 sign-off" }).getByRole("button", { name: "Compare…" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByTestId("text-compare-line")).toContainText("9 changes from");
  await expect(dialog).toContainText("Added (3)");
  await expect(dialog).toContainText("Changed (6)");
  await expect(dialog).not.toContainText("geo_point");

  // C3's step: Station.geo_point's dot, orange with 2
  await page.goto(exampleCanvasUrl("Learn: C The logical model", "Topic: Attributes", `?row=${exampleId("attribute:station.geo_point")}`));
  const dot = page.locator(`[data-row="${exampleId("attribute:station.geo_point")}"] [data-testid=dot-mapped]`);
  await expect(dot).toHaveClass(/\bwarn\b/);
  await expect(dot).toHaveText("2");

  // D4's last step: Learn: D's project home
  await page.goto(`/w/${EXAMPLE.workspace}/p/${exampleId("project:d")}`);
  const consistency = page.getByTestId("section-consistency");
  await expect(consistency.getByTestId("consistency-title")).toContainText(["Mappings back in review after a source change"]);
  await expect(consistency).toContainText("BIKE.SERIAL_NO → Bike.serial_number");
  // slice 66: type conflicts are a model check
  const checks = page.getByTestId("section-checks");
  await expect(checks.getByTestId("check-title").first()).toHaveText("Types that do not fit");
  await expect(checks).toContainText("Draft: numeric(9,6) into geography");
});
