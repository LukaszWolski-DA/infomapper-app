// S56-01: chapter F's 9 new topics are active on the help page with the accepted texts and form (the app's words where
// they differ, slice-56-acceptance.md), in the chapter's order, topic 9 «The page outline» (D-F2); the related topics that
// pointed to them are links; the first topic still to come is chapter H's, "Help 4c" (since slice 57 chapter J's, "Help 5"; since slice 58 chapter K's, "Help 5b").

import { signInAs } from "../slice-00/helpers";
import { canvasUrl } from "../slice-01a/helpers";
import { HELP_TOPICS } from "../../src/domain/help/topics";
import { test, expect } from "./fixtures";
import { help, openTopic, topic } from "../slice-50/helpers";
import { F_TOPICS, re } from "./helpers";

test("S56-01: chapter F in its order, each with a term's sections, the app's words and a figure", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(canvasUrl());
  await page.getByTestId("button-help").click();
  await expect(help(page)).toBeVisible();
  // slice 57: chapter H active (82 buttons for 81 topics)
  await expect(page.getByTestId("help-topic")).toHaveCount(101); // slice 70: + chapter K's «Asking the agent»; slice 66: + chapter A's «Not finished yet»; slice 65: + chapter K's «Connecting Claude Desktop (MCP)»; slice 64: + chapter F's «Add context to a canvas»; slice 63: + chapter C's «Naming rules»; slice 62: + chapter C's «Import a model from a file»; slice 61: + chapter A's «Export the model»
  await expect(page.getByTestId("help-soon")).toHaveCount(0); // slice 59: nothing is still to come
  await expect(page.getByTestId("help-soon").filter({ hasText: "new window" })).toHaveCount(0);

  const titles = HELP_TOPICS.filter((t) => t.chapter === "F").map((t) => t.title);
  expect(titles).toEqual(["Frames", "Notes", "Labels and pins", "Live canvases and the working context", "Focus and the layers", "The Changes view", "Names or aliases on a canvas", "IE and UML notation", "The page outline", "A canvas in a new window", "Add context to a canvas"]); // slice 60: its guide; slice 64: «Add context to a canvas» last
  await expect(page.locator("[data-testid=help-chapter][data-chapter=F] [data-testid=help-topic]")).toHaveText(titles.map((t) => new RegExp(`^${re(t)}`)));

  const sections = () => page.getByTestId("help-article").locator("h2").allTextContents();
  for (const id of F_TOPICS) {
    const t = HELP_TOPICS.find((x) => x.id === id)!;
    await openTopic(page, id);
    await expect(page.getByTestId("help-where")).toHaveText(`F. The canvas and the working layer · ${t.title}`);
    await expect(page.getByTestId("help-short")).toHaveText(t.short);
    await expect(page.getByTestId("help-walk-step")).toHaveCount(t.walk.length);
    expect(await sections(), id).toEqual(["The problem", "How to do it in InfoMapper", "In the example", "Rules the app applies", "Common mistakes", "Related topics"]);
    await expect(page.getByTestId("help-figure"), id).toHaveCount(1);
  }

  // the app's words where the accepted text differed (step 1, §2; D-S1 to D-S6)
  await openTopic(page, "f_labels");
  await expect(page.getByTestId("help-article")).toContainText("Marks 2 attributes, 2 columns, 2 mappings.");
  await openTopic(page, "f_changes");
  await expect(page.getByTestId("help-article")).toContainText("one import's view shows everything it raised");
  await openTopic(page, "f_frames");
  await expect(page.getByTestId("help-article")).toContainText("the example's readers see the result only");

  // the related topics that pointed to chapter F are links now
  await openTopic(page, "a_projects");
  await page.getByTestId("help-related-topic").filter({ hasText: "Frames" }).click();
  await expect(help(page)).toHaveAttribute("data-topic", "f_frames");
  await expect(topic(page, "f_frames")).toHaveAttribute("aria-current", /.+/);
  await openTopic(page, "e_focus");
  await page.getByTestId("help-related-topic").filter({ hasText: "Focus and the layers" }).click();
  await expect(help(page)).toHaveAttribute("data-topic", "f_focus");
  await openTopic(page, "c_aliases");
  await page.getByTestId("help-related-topic").filter({ hasText: "Names or aliases on a canvas" }).click();
  await expect(help(page)).toHaveAttribute("data-topic", "f_names");
});
