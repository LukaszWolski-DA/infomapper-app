// S52-03: the example shows chapter D's additions read-only: Alex's two Drafts into Station.geo_point with their type
// problem and the Note, the status bar's counts, and the mapping panel's "?" of Status and Inputs (D-D3).

import { signInAs } from "../slice-00/helpers";
import { test, expect } from "./fixtures";
import { fileHash } from "../slice-48/helpers";
import { LAT, learnD } from "./helpers";

test("S52-03: the two Drafts, their type problem and Note, read-only; the Status and Inputs \"?\" open their topics", async ({ page }) => {
  const before = fileHash();
  await signInAs(page, "Łukasz");
  await page.goto(learnD("Type check", `?map=${LAT}`));
  const mapping = page.getByTestId("panel-mapping");
  await expect(mapping.getByTestId("note-type-check")).toHaveText("numeric(9,6) does not fit geography. Add a transformation rule or change the attribute's data type.");
  await expect(mapping.getByRole("button", { name: "Draft", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(mapping.getByRole("button", { name: "Draft", exact: true })).toBeDisabled();
  await expect(mapping.locator("#f-note")).toHaveValue(/^First try\. LAT and LON are two halves of one point/);
  await expect(mapping.locator("#f-note")).toHaveAttribute("readonly", "");
  await expect(mapping).toContainText("Other sources for geo_point");
  await expect(page.getByTestId("status-mappings")).toHaveText("Mappings 60, drafts 2");
  await expect(page.getByTestId("status-type-problems")).toHaveText("Type problems 2");

  // the "?" next to Status: Statuses, then Four-eyes approval
  await mapping.locator("[data-testid=button-help-term][data-term=mappingStatus]").click();
  await expect(page.getByTestId("help-term-topic")).toHaveCount(2);
  await expect(page.getByTestId("help-term-topic").first()).toHaveAttribute("data-topic", "d_statuses");
  await expect(page.getByTestId("help-term-topic").nth(1)).toHaveAttribute("data-topic", "m_foureyes");
  await page.keyboard.press("Escape");
  // the "?" next to Inputs: A combined mapping, then Transformation
  await mapping.locator("[data-testid=button-help-term][data-term=mappingInputs]").click();
  await expect(page.getByTestId("help-term-topic").first()).toHaveAttribute("data-topic", "d_combined");
  await expect(page.getByTestId("help-term-topic").nth(1)).toHaveAttribute("data-topic", "transform");
  await page.getByTestId("button-help-term-see").first().click();
  await expect(page.getByTestId("help-page")).toHaveAttribute("data-topic", "d_combined");

  expect(fileHash()).toBe(before);
});
