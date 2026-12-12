// S56-03: the example shows chapter F's additions read-only: two labels (GDPR-3 pinned), the live canvas GDPR-3 with
// context cards, two notes, three frames with BIKE under «Doesn't belong here» and Later collapsed, the names canvas with
// Customer's card an exception, the page outline; the three new "?" open their topics; nothing is written.

import { signInAs } from "../slice-00/helpers";
import { test, expect, type Page } from "./fixtures";
import { EXAMPLE, fileHash } from "../slice-48/helpers";
import { exampleId } from "../../src/data/example/ids";
import { learnF } from "./helpers";

const term = (page: Page, key: string) => page.getByTestId("panel-inspector").locator(`[data-testid="button-help-term"][data-term="${key}"]`);
const topicsOf = async (page: Page, key: string) => {
  await term(page, key).click();
  const ids = await page.getByTestId("popover-help-term").getByTestId("help-term-topic").evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.topic));
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("popover-help-term")).toHaveCount(0);
  return ids;
};

test("S56-03: frames, notes, labels, the live canvas, names and the outline read-only; the three new \"?\"", async ({ page }) => {
  const before = fileHash();
  await signInAs(page, "Łukasz");
  const panel = page.getByTestId("panel-inspector");

  // Frames: BOOKING with BIKE under Doesn't belong here; Later collapsed with its counts
  await page.goto(learnF("Topic: Frames", `?frame=${exampleId("frame:frames:booking")}`));
  await expect(panel).toContainText("Mirrors a source system. Tables from other systems are flagged.");
  await expect(panel).toContainText("Doesn't belong here");
  await expect(panel).toContainText("system FLEET");
  expect(await topicsOf(page, "standsFor")).toEqual(["f_frames"]);
  await page.goto(learnF("Topic: Frames", `?frame=${exampleId("frame:frames:later")}`));
  await expect(panel).toContainText("4 of 4 attributes mapped. 6 of 6 columns used. 2 type problems. 2 draft mappings.");
  await expect(panel.getByRole("button", { name: "Expand frame" })).toBeVisible();

  // Notes: Alex's open note pinned to Rental
  await page.goto(learnF("Topic: Canvas notes", `?note=${exampleId("note:rental")}`));
  await expect(panel).toContainText("Created 8 Dec 2026 by Alex Modeller.");
  await expect(panel).toContainText("pinned");
  expect(await topicsOf(page, "attachedTo")).toEqual(["f_notes"]);

  // Labels: GDPR-3 on Customer.email, its panel's sentence; the project home's pinned label
  await page.goto(learnF("Topic: Labels", `?row=${exampleId("attribute:customer.email")}`));
  await expect(page.getByTestId("chip-label")).toHaveAttribute("data-label", "GDPR-3");
  expect(await topicsOf(page, "labels")).toEqual(["f_labels"]);
  await page.getByTestId("chip-label").getByTitle("Open the label: see everything it marks").click();
  await expect(panel).toContainText("Marks 2 attributes, 2 columns, 2 mappings.");
  await page.goto(`/w/${EXAMPLE.workspace}/p/${exampleId("project:f")}`);
  await expect(page.locator("body")).toContainText("Labels in this project");
  await expect(page.locator("body")).toContainText("GDPR-3");
  await expect(page.locator("body")).toContainText("BIKE-12");

  // the live canvas GDPR-3: its chip, two context cards
  await page.goto(learnF("GDPR-3"));
  await expect(page.getByTestId("chip-live")).toHaveText("Live: GDPR-3");
  await expect(page.locator(".react-flow__node .card.ctx")).toHaveCount(2);

  // names: Entity aliases between, Attribute aliases ticked, greyed for a reader
  await page.goto(learnF("Topic: Names on a canvas"));
  await page.getByTestId("button-names").click();
  const box = (label: string) => page.getByTestId("menu-names").getByLabel(label);
  await expect(box("Entity aliases")).toBeDisabled();
  expect(await box("Entity aliases").evaluate((e) => (e as HTMLInputElement).indeterminate)).toBe(true);
  await expect(box("Attribute aliases")).toBeChecked();

  // the page outline: one A4 landscape page
  await page.goto(learnF("Topic: Page outline"));
  // the label is the page's `::before`, from its data-label (AD-24: no element per mark)
  await expect(page.getByTestId("layer-page-outline")).toHaveAttribute("data-pages", "1");
  await expect(page.getByTestId("page-outline-page")).toHaveAttribute("data-label", "A4 landscape at 7 pt · fits on one page");

  expect(fileHash()).toBe(before);
});
