// S52-02: each of chapter D's topics opens its own place in the example's window: its canvas with its mapping selected (a
// term's figure is that canvas). That no figure equals another, and that no line passes through a card, is the unit
// tests' (tests/help-figures.test.ts).

import { signInAs } from "../slice-00/helpers";
import { canvasUrl } from "../slice-01a/helpers";
import { helpPlace } from "../../src/data/example/places";
import { helpTopic } from "../../src/domain/help/topics";
import { test, expect, type Page } from "./fixtures";
import { openInExample, openTopic } from "../slice-50/helpers";
import { learnD } from "./helpers";

/** What each place shows: its canvas and a text of the mapping panel. */
const SHOWN: Record<string, [canvas: string, text: string]> = {
  d_combined: ["Combined mapping", "Other sources for geo_point"],
  d_statuses: ["Statuses", "Approved by Sam Reviewer · 2026-12-08"],
  d_typecheck: ["Type check", "numeric(9,6) does not fit geography."],
  d_sentback: ["Sent back to review", "Sent back to review after a source change: business key column changed type, varchar(16) → varchar(20)."],
  d_notes: ["Mapping notes", "STATION.DISTRICT"],
};

test("S52-02: Open in example goes to each D topic's own place, in the one example window", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(canvasUrl());
  let popup: Page | null = null;
  for (const [id, [canvas, text]] of Object.entries(SHOWN)) {
    await openTopic(page, id);
    await expect(page.getByTestId("help-open-note")).toHaveText(new RegExp(helpPlace(helpTopic(id)).where.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    popup = await openInExample(page, popup);
    await expect(popup, id).toHaveURL(new RegExp(learnD(canvas)));
    await expect(popup.getByTestId("panel-mapping"), id).toBeVisible();
    await expect(popup.getByTestId("panel-mapping"), id).toContainText(text);
  }
  expect(page.context().pages()).toHaveLength(2);
});
