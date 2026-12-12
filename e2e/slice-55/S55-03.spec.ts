// S55-03: the example shows the additions read-only: BR-4 to BR-8 with their kinds, breakdown and links; BR-7 «3 of 4
// covered» and BR-8 «column left the source»; two baselines, compared both ways; the four new "?" open their topics.

import { signInAs } from "../slice-00/helpers";
import { test, expect, type Page } from "./fixtures";
import { fileHash } from "../slice-48/helpers";
import { chooseOption } from "../choose";
import { exampleId } from "../../src/data/example/ids";
import { baselinesTab, learnE, req } from "./helpers";

const term = (page: Page, key: string) => page.getByTestId("panel-inspector").locator(`[data-testid="button-help-term"][data-term="${key}"]`);
const topicsOf = async (page: Page, key: string) => {
  await term(page, key).click();
  const ids = await page.getByTestId("popover-help-term").getByTestId("help-term-topic").evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.topic));
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("popover-help-term")).toHaveCount(0);
  return ids;
};

test("S55-03: the requirements' kinds, breakdown, links and gaps read-only; two baselines both ways; the four new \"?\"", async ({ page }) => {
  const before = fileHash();
  await signInAs(page, "Łukasz");

  // BR-4: a business rule, and the requirement panel's three "?"
  await page.goto(learnE("Requirement kinds", `?req=${req("BR-4")}`));
  const panel = page.getByTestId("panel-requirement");
  await expect(panel.getByTestId("select-req-kind")).toContainText("Business rule");
  await expect(panel.getByTestId("input-req-expression")).toHaveValue("price >= 0");
  expect(await topicsOf(page, "requirementKind")).toEqual(["e_kinds"]);
  expect(await topicsOf(page, "partOf")).toEqual(["e_breakdown"]);
  expect(await topicsOf(page, "coverage")).toEqual(["e_coverage"]);
  // the Requirements tab: five groups, by kind
  await page.getByTestId("tab-requirements").click();
  await expect(page.getByTestId("tree-req-group")).toHaveCount(5);
  await expect(page.getByTestId("tree-req")).toHaveCount(8);

  // BR-6 broken down into BR-7; BR-7 «3 of 4 covered», rainy_days not approved
  await page.goto(learnE("Breaking a need down", `?req=${req("BR-6")}`));
  await expect(page.getByTestId("text-req-children")).toHaveText("Broken down into BR-7.");
  await page.goto(learnE("Coverage", `?req=${req("BR-7")}`));
  await expect(page.getByTestId("text-req-coverage")).toHaveText("3 of 4 covered");
  await expect(page.getByTestId("item-req-gap")).toHaveAttribute("data-why", "not approved");
  // BR-8: Implemented, «0 of 1 covered», «column left the source»
  await page.goto(learnE("Coverage", `?req=${req("BR-8")}`));
  await expect(page.getByTestId("text-req-coverage")).toHaveText("0 of 1 covered");
  await expect(page.getByTestId("item-req-gap")).toHaveAttribute("data-why", "column left the source");

  // Rental.price: BR-2 directly, BR-4 via mapping; the element's Requirements "?"
  await page.goto(learnE("Linking", `?row=${exampleId("attribute:rental.price")}`));
  const rows = page.getByTestId("section-requirements").getByTestId("item-requirement");
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toHaveAttribute("data-key", "BR-2");
  await expect(rows.nth(1)).toHaveAttribute("data-via", "via mapping");
  expect(await topicsOf(page, "requirements")).toEqual(["e_linking"]);

  // two baselines, compared both ways
  await page.goto(baselinesTab());
  await expect(page.getByTestId("baseline-name")).toHaveText(["Hand-over to developers", "Stage 1 sign-off"]);
  await page.getByTestId("baseline-row").filter({ hasText: "Stage 1 sign-off" }).getByTestId("button-baseline-compare").click();
  const dialog = page.getByTestId("dialog-compare-baseline");
  await expect(dialog.getByTestId("text-compare-line")).toContainText("9 changes from");
  await chooseOption(dialog.getByTestId("select-compare-with"), { value: exampleId("baseline:handover") });
  await expect(dialog.getByTestId("text-compare-line")).toContainText("9 changes from");
  await expect(dialog.getByTestId("text-compare-line")).toContainText("Hand-over to developers");

  expect(fileHash()).toBe(before);
});
