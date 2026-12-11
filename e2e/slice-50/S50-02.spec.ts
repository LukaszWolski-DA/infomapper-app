// S50-02: each of chapter B's topics opens its own place in the example's window: its canvas, and the system's panel
// (`?system=`), the table (`?card=source:`) or the column (`?row=`) selected, or nothing (Topic: Source systems for B1).

import { signInAs } from "../slice-00/helpers";
import { canvasUrl } from "../slice-01a/helpers";
import { helpPlace } from "../../src/data/example/places";
import { helpTopic } from "../../src/domain/help/topics";
import { test, expect, type Page } from "./fixtures";
import { exampleCanvasUrl } from "../slice-48/helpers";
import { openInExample, openTopic } from "./helpers";

/** What each topic's place shows in the details panel: the panel and its object's name. */
const SHOWN: Record<string, [canvas: string, panel: string | null, name: string | null]> = {
  b_systems: ["Topic: Source systems", null, null],
  b_import: ["Topic: Source systems", "panel-source-system", "BOOKING"],
  b_changes: ["Topic: Re-import", "panel-source-system", "FLEET"],
  b_states: ["Topic: Column states", "panel-source-table", "CUSTOMER"],
  b_rels: ["Topic: Source relationships", "panel-source-table", "RENTAL"],
  b_class: ["Topic: Classifications", "panel-source-column", "CUST_NO"],
  b_notes: ["Topic: Notes", "panel-source-column", "STATUS_CD"],
  b_dvread: ["Topic: Data Vault reading", "panel-source-table", "RENTAL"],
};

test("S50-02: Open in example goes to each B topic's own place, in the one example window", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(canvasUrl());
  let popup: Page | null = null;
  for (const [id, [canvas, panel, name]] of Object.entries(SHOWN)) {
    await openTopic(page, id);
    await expect(page.getByTestId("help-open-note")).toHaveText(new RegExp(helpPlace(helpTopic(id)).where.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    popup = await openInExample(page, popup);
    // the arrival's query leaves the address once it is acted on: the canvas's path stays
    await expect(popup, id).toHaveURL(new RegExp(exampleCanvasUrl("Learn: B Sources", canvas)));
    if (panel) {
      await expect(popup.getByTestId(panel), id).toBeVisible();
      await expect(popup.getByTestId(panel), id).toContainText(name!);
    } else {
      await expect(popup.getByTestId("panel-source-system")).toHaveCount(0);
      await expect(popup.getByTestId("panel-source-table")).toHaveCount(0);
    }
  }
  expect(page.context().pages()).toHaveLength(2);
});
