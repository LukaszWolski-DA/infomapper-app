// Slice 66 (D-S9): the guide «Not finished yet» opens the example at the project home whose one line is the example's
// deliberate gap; the line opens the attribute, which has no model check.

import { helpPlace } from "../../src/data/example/places";
import { HELP_TOPICS } from "../../src/domain/help/topics";
import { openTopic } from "../slice-50/helpers";
import { expect, test } from "./fixtures";
import { C360_HOME, checksBox, hydrated, kindCounts, openUnfinished, signInAs, unfinishedFold, unfinishedLines } from "./helpers";

test("S66: the guide and its walk in the example", async ({ page }) => {
  const topic = HELP_TOPICS.find((t) => t.id === "a_unfinished")!;
  await signInAs(page, "Łukasz");
  await page.goto(C360_HOME);
  await hydrated(page);
  await openTopic(page, "a_unfinished");
  await expect(page.getByTestId("help-walk-step")).toHaveCount(topic.walk.length);

  await page.goto(helpPlace(topic).href);
  await hydrated(page);
  await expect(unfinishedFold(page).getByTestId("check-fold").first()).toHaveText("Not finished yet1");
  await openUnfinished(page);
  expect(await kindCounts(page)).toEqual([["nodef", "No definition", 1]]);
  await openUnfinished(page, "nodef");
  await expect(unfinishedLines(page, "nodef")).toHaveText(["Weather.wind_speed_kmhno definition"]);
  await unfinishedLines(page, "nodef").click();
  await expect(page.getByTestId("panel-attribute")).toBeVisible();
  await expect(page.getByTestId("panel-attribute")).toContainText("wind_speed_kmh");
  await expect(checksBox(page)).toHaveCount(0);
});
