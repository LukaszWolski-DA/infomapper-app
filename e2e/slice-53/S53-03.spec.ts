// S53-03: the example shows chapter G's additions read-only: the new entities and facts, the junk dimension, the
// outrigger, Dim Date's unknown member; the bus matrix with five facts and Dim Date, Dim Station and Dim Bike conformed
// (D-H9); the new "?" open their topics (D-G7, D-H10).

import { signInAs } from "../slice-00/helpers";
import { test, expect, type Page } from "./fixtures";
import { fileHash } from "../slice-48/helpers";
import { exampleId } from "../../src/data/example/ids";
import { cubeEntity, learnG } from "./helpers";

const term = (page: Page, key: string) => page.getByTestId("panel-inspector").locator(`[data-testid="button-help-term"][data-term="${key}"]`);
const topicsOf = async (page: Page, key: string) => {
  await term(page, key).click();
  const ids = await page.getByTestId("popover-help-term").getByTestId("help-term-topic").evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.topic));
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("popover-help-term")).toHaveCount(0);
  return ids;
};

test("S53-03: the star's additions read-only, the bus matrix, the new \"?\"", async ({ page }) => {
  const before = fileHash();
  await signInAs(page, "Łukasz");

  // the bus matrix: five facts; Dim Date, Dim Station and Dim Bike conformed
  await page.goto(learnG("Fact and grain", "?dialog=bus-matrix"));
  const matrix = page.getByTestId("dialog-bus-matrix");
  await expect(matrix.getByTestId("bus-fact")).toHaveCount(5);
  await expect(matrix.getByTestId("bus-dimension")).toHaveText([/^Dim Customer/, /^Dim Date/, /^Dim Rental Flags/, /^Dim Bike/, /^Dim Station/]);
  await expect(matrix.getByTestId("bus-used-by")).toHaveText([/^1 fact$/, /^5 facts\s*conformed$/, /^1 fact$/, /^2 facts\s*conformed$/, /^4 facts\s*conformed$/]);
  await expect(matrix.getByTestId("bus-fact").filter({ hasText: "Fact Bike Repair" }).getByTestId("bus-dot").first()).toHaveAttribute("title", "Fact Bike Repair uses Dim Date as Reported: reported_date_key");
  await page.getByTestId("button-bus-close").click();

  // the fact types, the junk dimension and the outrigger on their canvases, each with its "?"
  await page.goto(learnG("Periodic snapshot", `?entity=${cubeEntity("avail")}`));
  await expect(page.getByTestId("panel-inspector")).toContainText("Fact · Snapshot");
  expect(await topicsOf(page, "factType")).toEqual(["fact", "g_periodic", "g_accumulating"]);
  await page.goto(learnG("Factless fact", `?entity=${cubeEntity("mvisit")}`));
  await expect(page.getByTestId("text-cube-factless")).toHaveText("It records that something happened, or could happen, with no amounts: counting its rows is its measure.");
  expect(await topicsOf(page, "factless")).toEqual(["g_factless"]);
  await page.goto(learnG("Aggregate fact", `?entity=${cubeEntity("monthly")}`));
  await expect(page.getByTestId("text-cube-base")).toContainText("It summarises Fact Rental at a coarser grain");
  expect(await topicsOf(page, "aggregateOf")).toEqual(["g_aggregate"]);
  await page.goto(learnG("Junk dimension", `?entity=${cubeEntity("flags")}`));
  await expect(page.getByTestId("panel-inspector")).toContainText("Dimension · Junk");
  expect(await topicsOf(page, "dimKind")).toEqual(["g_junk"]);
  await page.goto(learnG("Outriggers", `?entity=${cubeEntity("date")}`));
  await expect(page.getByTestId("list-cube-outrigger-of")).toContainText("Dim Customer");
  await expect(page.getByTestId("panel-inspector")).toContainText("Dimension · Outrigger");

  // the dimensional mapping panel's own "?": Lookups, then Dimensional mappings and "fed"
  await page.goto(learnG("Lookups", `?ext=cube_mapping:${exampleId("infocube:cube-mapping:bike.model_name")}`));
  expect(await topicsOf(page, "cubeCarried")).toEqual(["g_lookups", "g_feeds"]);
  await expect(term(page, "carried")).toHaveCount(0);

  expect(fileHash()).toBe(before);
});
