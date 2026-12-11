// S51-02: each of chapter C's topics opens its own place in the example's window: its canvas with its object selected
// (a term's figure is that canvas), and Metadata conventions the workspace home's tab (`?tab=conventions`).

import { signInAs } from "../slice-00/helpers";
import { canvasUrl } from "../slice-01a/helpers";
import { helpPlace } from "../../src/data/example/places";
import { helpTopic } from "../../src/domain/help/topics";
import { test, expect, type Page } from "./fixtures";
import { EXAMPLE, exampleCanvasUrl } from "../slice-48/helpers";
import { openInExample, openTopic } from "../slice-50/helpers";

/** What each term's place shows: its canvas, the details panel and a text of it. */
const SHOWN: Record<string, [canvas: string, panel: string, text: string]> = {
  c_concepts: ["Topic: Concepts", "panel-entity", "Customer"],
  c_entities: ["Topic: Entities and stereotypes", "panel-entity", "Entity · Object"],
  c_attrs: ["Topic: Attributes", "panel-attribute", "email"],
  c_copy: ["Topic: Copy and paste", "panel-attribute", "station_code"],
  c_aliases: ["Topic: Aliases", "panel-entity", "Entity · Object"],
  c_rels: ["Topic: Relationships", "panel-relationship", "Each Customer rents zero or more Rental."],
  c_roles: ["Topic: Roles", "panel-relationship", "as Start station."],
  c_self: ["Topic: Self relationship", "panel-relationship", "as Referred customer."],
  c_context: ["Topic: Context entity", "panel-entity", "Entity · Context"],
  c_informative: ["Topic: Informative entity", "panel-entity", "Entity · Informative"],
};

test("S51-02: Open in example goes to each C topic's own place, in the one example window", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(canvasUrl());
  let popup: Page | null = null;
  for (const [id, [canvas, panel, text]] of Object.entries(SHOWN)) {
    await openTopic(page, id);
    await expect(page.getByTestId("help-open-note")).toHaveText(new RegExp(helpPlace(helpTopic(id)).where.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    popup = await openInExample(page, popup);
    await expect(popup, id).toHaveURL(new RegExp(exampleCanvasUrl("Learn: C The logical model", canvas)));
    await expect(popup.getByTestId(panel), id).toBeVisible();
    await expect(popup.getByTestId(panel), id).toContainText(text);
  }
  // the guide: the example's Metadata conventions tab
  await openTopic(page, "c_conventions");
  popup = await openInExample(page, popup);
  await expect(popup).toHaveURL(new RegExp(`/w/${EXAMPLE.workspace}\\?tab=conventions`));
  await expect(popup.getByTestId("page-conventions")).toBeVisible();
  expect(page.context().pages()).toHaveLength(2);
});
