// S55-02: each of chapters E's and I's topics opens its own place in the example's window: a term its canvas with its
// object selected (its figure is that canvas), Creating a baseline the Baselines tab, Compare with now Stage 1 sign-off's
// Compare (D-S5: `?dialog=compare:{id}`, read once, dropped from the address). That no figure equals another and that no
// line passes through a card are the unit tests' (tests/help-figures.test.ts).

import { signInAs } from "../slice-00/helpers";
import { canvasUrl } from "../slice-01a/helpers";
import { helpPlace } from "../../src/data/example/places";
import { exampleId } from "../../src/data/example/ids";
import { helpTopic } from "../../src/domain/help/topics";
import { test, expect, type Page } from "./fixtures";
import { openInExample, openTopic } from "../slice-50/helpers";
import { baselinesTab, learnE, re } from "./helpers";

/** What each term's place shows: its canvas and a text of the details panel. */
const SHOWN: Record<string, [canvas: string, text: string]> = {
  e_kinds: ["Requirement kinds", "BR-4 Price is never negative"],
  e_breakdown: ["Breaking a need down", "BR-6 Monthly report to the city"],
  e_linking: ["Linking", "Rental.price"],
  e_coverage: ["Coverage", "BR-7 Monthly figures per station"],
  e_cards: ["Requirement cards", "BR-2 Price, start station and start time for every rental"],
  e_focus: ["Focus on a requirement", "BR-2 Price, start station and start time for every rental"],
};

test("S55-02: Open in example goes to each E and I topic's own place; Compare with now opens Stage 1 sign-off's Compare", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(canvasUrl());
  let popup: Page | null = null;
  for (const [id, [canvas, text]] of Object.entries(SHOWN)) {
    await openTopic(page, id);
    await expect(page.getByTestId("help-open-note")).toHaveText(new RegExp(re(helpPlace(helpTopic(id)).where)));
    popup = await openInExample(page, popup);
    await expect(popup, id).toHaveURL(new RegExp(re(learnE(canvas))));
    await expect(popup.getByTestId("panel-inspector"), id).toContainText(text);
  }

  await openTopic(page, "i_create");
  popup = await openInExample(page, popup);
  await expect(popup!.getByTestId("baseline-row")).toHaveCount(2);
  await expect(popup!.getByTestId("dialog-compare-baseline")).toHaveCount(0);

  // the guide: the Compare dialog itself; the parameter leaves the address, the tab stays
  await openTopic(page, "i_compare");
  popup = await openInExample(page, popup);
  const dialog = popup!.getByTestId("dialog-compare-baseline");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("heading")).toHaveText("Compare “Stage 1 sign-off”");
  await expect(dialog.getByTestId("text-compare-line")).toContainText("9 changes from");
  await expect(popup!).toHaveURL(new RegExp(`${re(baselinesTab())}$`));
  await popup!.getByTestId("button-close-compare").click();
  await expect(dialog).toHaveCount(0);
});

test("S55-02: a compare link opens only a baseline the tab lists; a reload does not open it again", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(baselinesTab("&dialog=compare:nothing"));
  await expect(page.getByTestId("baseline-row")).toHaveCount(2);
  await expect(page).toHaveURL(new RegExp(`${re(baselinesTab())}$`));
  await expect(page.getByTestId("dialog-compare-baseline")).toHaveCount(0);
  await page.goto(baselinesTab(`&dialog=compare:${exampleId("baseline:handover")}`));
  const dialog = page.getByTestId("dialog-compare-baseline");
  await expect(dialog.getByTestId("text-compare-line")).toContainText("No changes from");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId("baseline-row")).toHaveCount(2);
  await expect(page.getByTestId("dialog-compare-baseline")).toHaveCount(0);
});
