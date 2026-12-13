// S56-02: each of chapter F's topics opens its own place in the example's window: its canvas with its object selected
// (its figure is that canvas), a frame by `?frame=` and a note by `?note=` (D-T5); F4's canvas is the live canvas GDPR-3.
// That no figure equals another and that no line passes through a card are the unit tests' (tests/help-figures.test.ts).

import { signInAs } from "../slice-00/helpers";
import { canvasUrl } from "../slice-01a/helpers";
import { helpPlace } from "../../src/data/example/places";
import { helpTopic } from "../../src/domain/help/topics";
import { test, expect, type Page } from "./fixtures";
import { openInExample, openTopic } from "../slice-50/helpers";
import { learnF, re } from "./helpers";

/** What each topic's place shows: its canvas and a text of the details panel. */
const SHOWN: Record<string, [canvas: string, text: string]> = {
  f_frames: ["Topic: Frames", "Frame on this canvas"],
  f_notes: ["Topic: Canvas notes", "Note on this canvas"],
  f_labels: ["Topic: Labels", "email"],
  f_live: ["GDPR-3", "email"],
  f_focus: ["Topic: Focus and the layers", "start_station_id"],
  f_changes: ["Topic: Changes view", "BIKE"],
  f_names: ["Topic: Names on a canvas", "Customer"],
  f_notation: ["Topic: Notation", "rents"],
  f_outline: ["Topic: Page outline", "Bike"],
};

test("S56-02: Open in example goes to each F topic's own place, a frame and a note selected by their arrivals", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(canvasUrl());
  let popup: Page | null = null;
  for (const [id, [canvas, text]] of Object.entries(SHOWN)) {
    await openTopic(page, id);
    await expect(page.getByTestId("help-open-note")).toHaveText(new RegExp(re(helpPlace(helpTopic(id)).where)));
    popup = await openInExample(page, popup);
    await expect(popup, id).toHaveURL(new RegExp(re(learnF(canvas))));
    await expect(popup.getByTestId("panel-inspector"), id).toContainText(text);
  }
});
