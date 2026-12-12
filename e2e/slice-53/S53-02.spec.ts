// S53-02: each of chapter G's topics opens its own place in the example's window: a term its canvas with its object
// selected (its figure is that canvas), The bus matrix the matrix itself over Topic: Fact and grain (D-H7). That no figure
// equals another and that no line passes through a card are the unit tests' (tests/help-figures.test.ts).

import { signInAs } from "../slice-00/helpers";
import { canvasUrl } from "../slice-01a/helpers";
import { helpPlace } from "../../src/data/example/places";
import { helpTopic } from "../../src/domain/help/topics";
import { test, expect, type Page } from "./fixtures";
import { openInExample, openTopic } from "../slice-50/helpers";
import { learnG } from "./helpers";

/** What each term's place shows: its canvas and a text of the details panel. */
const SHOWN: Record<string, [canvas: string, text: string]> = {
  g_createdim: ["Create a dimension", "Dim Station"],
  g_feeds: ["Dimensional mappings", "Rental.price"],
  g_lookups: ["Lookups", "Each Bike row finds its Bike Model by model_code and takes model_name"],
  g_calcmeasure: ["Calculated measure", "Every input is fed."],
  g_outriggers: ["Outriggers", "A dimension referenced by another dimension, not by a fact."],
  g_junk: ["Junk dimension", "Low-cardinality flags and indicators gathered in one dimension"],
  g_periodic: ["Periodic snapshot", "Periodic snapshot. One row per period"],
  g_accumulating: ["Accumulating snapshot", "Dim Date as Back in fleet"],
  g_factless: ["Factless fact", "None: a factless fact. Count its rows."],
  g_aggregate: ["Aggregate fact", "It summarises Fact Rental at a coarser grain"],
};

test("S53-02: Open in example goes to each G topic's own place, the bus matrix over Topic: Fact and grain", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(canvasUrl());
  let popup: Page | null = null;
  for (const [id, [canvas, text]] of Object.entries(SHOWN)) {
    await openTopic(page, id);
    await expect(page.getByTestId("help-open-note")).toHaveText(new RegExp(helpPlace(helpTopic(id)).where.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    popup = await openInExample(page, popup);
    await expect(popup, id).toHaveURL(new RegExp(learnG(canvas).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    await expect(popup.getByTestId("panel-inspector"), id).toContainText(text);
  }

  // the guide: the matrix itself, on the whole screen; the parameter leaves the address
  await openTopic(page, "g_busmatrix");
  popup = await openInExample(page, popup);
  const matrix = popup!.getByTestId("dialog-bus-matrix");
  await expect(matrix).toBeVisible();
  await expect(popup!).toHaveURL(new RegExp(`${learnG("Fact and grain").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`));
  await expect(matrix.getByTestId("bus-fact")).toHaveCount(5);
  await popup!.getByTestId("button-bus-close").click();
  await expect(matrix).toHaveCount(0);
  expect(page.context().pages()).toHaveLength(2);
});

test("S53-02: a dialog link opens only a dialog the page offers; a reload does not open it again", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(learnG("Aggregate fact", "?dialog=nothing"));
  await expect(page.locator(".react-flow__node").first()).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${learnG("Aggregate fact").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`));
  await expect(page.getByTestId("dialog-bus-matrix")).toHaveCount(0);
  await page.goto(learnG("Aggregate fact", "?dialog=bus-matrix"));
  await expect(page.getByTestId("dialog-bus-matrix")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("dialog-bus-matrix")).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".react-flow__node").first()).toBeVisible();
  await expect(page.getByTestId("dialog-bus-matrix")).toHaveCount(0);
});
