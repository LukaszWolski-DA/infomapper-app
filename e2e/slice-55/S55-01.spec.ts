// S55-01: chapters E's 6 and I's 2 new topics are active on the help page with the accepted texts and form (the app's
// words where they differ, slice-55-acceptance.md), in the chapters' order; the related topics that pointed to them are
// links; the first topic still to come is chapter F's, "Help 4b" (since slice 56 chapter H's, "Help 4c"; since slice 57 chapter J's, "Help 5"; since slice 58 chapter K's, "Help 5b").

import { signInAs } from "../slice-00/helpers";
import { canvasUrl } from "../slice-01a/helpers";
import { HELP_TOPICS } from "../../src/domain/help/topics";
import { test, expect } from "./fixtures";
import { help, openTopic, topic } from "../slice-50/helpers";
import { E_TOPICS, I_TOPICS, re } from "./helpers";

test("S55-01: chapters E and I in their order, each with its kind's sections, the app's words and a term's figure", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(canvasUrl());
  await page.getByTestId("button-help").click();
  await expect(help(page)).toBeVisible();
  // slice 57: chapter H active (82 buttons for 81 topics); the first greyed is chapter J's
  await expect(page.getByTestId("help-topic")).toHaveCount(101); // slice 70: + chapter K's «Asking the agent»; slice 66: + chapter A's «Not finished yet»; slice 65: + chapter K's «Connecting Claude Desktop (MCP)»; slice 64: + chapter F's «Add context to a canvas»; slice 63: + chapter C's «Naming rules»; slice 62: + chapter C's «Import a model from a file»; slice 61: + chapter A's «Export the model»
  await expect(page.getByTestId("help-soon")).toHaveCount(0); // slice 59: nothing is still to come

  const titles = (c: string) => HELP_TOPICS.filter((t) => t.chapter === c).map((t) => t.title);
  expect(titles("E")).toEqual(["Kinds of requirements", "Breaking a need down", "Linking to elements", "Coverage and its reasons", "Requirement cards and traces", "Focus on a requirement"]);
  expect(titles("I")).toEqual(["Baselines", "Creating a baseline", "Compare with now"]);
  // slice 57 (D-V4): chapter I also lists chapter H's Documents from a baseline and changes since it, last
  const listed = (c: string) => [...titles(c), ...(c === "I" ? ["Documents from a baseline and changes since it"] : [])];
  for (const c of ["E", "I"]) await expect(page.locator(`[data-testid=help-chapter][data-chapter=${c}] [data-testid=help-topic]`)).toHaveText(listed(c).map((t) => new RegExp(`^${re(t)}`)));

  const sections = () => page.getByTestId("help-article").locator("h2").allTextContents();
  for (const id of [...E_TOPICS, ...I_TOPICS]) {
    const t = HELP_TOPICS.find((x) => x.id === id)!;
    await openTopic(page, id);
    await expect(page.getByTestId("help-where")).toHaveText(`${t.chapter}. ${t.chapter === "E" ? "Requirements" : "Baselines"} · ${t.title}`);
    await expect(page.getByTestId("help-short")).toHaveText(t.short);
    await expect(page.getByTestId("help-walk-step")).toHaveCount(t.walk.length);
    if (t.kind === "term") {
      expect(await sections(), id).toEqual(["The problem", "How to do it in InfoMapper", "In the example", "Rules the app applies", "Common mistakes", "Related topics"]);
      await expect(page.getByTestId("help-figure"), id).toHaveCount(1);
    } else {
      expect(await sections(), id).toEqual(["Why it matters", "How to use it", "In the example", "Good to know", "Related topics"]);
      await expect(page.getByTestId("help-figure"), id).toHaveCount(0);
    }
  }

  // the app's words where the accepted text differed (step 1, §2; D-S1, D-S2)
  await openTopic(page, "e_focus");
  await expect(page.getByTestId("help-article")).toContainText("Focus does not follow the feeds up to the star");
  await openTopic(page, "e_linking");
  await expect(page.getByTestId("help-article")).toContainText("BR-2, linked to attributes, does not reach the table.");
  await expect(page.getByTestId("help-article")).toContainText("the example's readers see the result only");

  // the related topics that pointed to chapters E and I are links now
  await openTopic(page, "m_baselines");
  await page.getByTestId("help-related-topic").filter({ hasText: "Compare with now" }).click();
  await expect(help(page)).toHaveAttribute("data-topic", "i_compare");
  await expect(topic(page, "i_compare")).toHaveAttribute("aria-current", /.+/);
  await openTopic(page, "calc");
  await page.getByTestId("help-related-topic").filter({ hasText: "Coverage and its reasons" }).click();
  await expect(help(page)).toHaveAttribute("data-topic", "e_coverage");
});
