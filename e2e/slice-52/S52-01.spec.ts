// S52-01: chapter D's 5 topics are active on the help page with the accepted texts and form (the app's words where they
// differ, slice-52-acceptance.md), in the chapter's order (D-E6); the related topics that pointed to them are links.

import { signInAs } from "../slice-00/helpers";
import { canvasUrl } from "../slice-01a/helpers";
import { HELP_TOPICS } from "../../src/domain/help/topics";
import { test, expect } from "./fixtures";
import { help, openTopic, topic } from "../slice-50/helpers";
import { D_TOPICS } from "./helpers";

test("S52-01: chapter D's five topics, each with a term's sections, the app's words and a figure", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(canvasUrl());
  await page.getByTestId("button-help").click();
  await expect(help(page)).toBeVisible();
  await expect(page.getByTestId("help-topic")).toHaveCount(101); // slice 70: + chapter K's «Asking the agent»; slice 66: + chapter A's «Not finished yet»; slice 65: + chapter K's «Connecting Claude Desktop (MCP)»; slice 64: + chapter F's «Add context to a canvas»; slice 63: + chapter C's «Naming rules»; slice 62: + chapter C's «Import a model from a file»; slice 61: + chapter A's «Export the model»; slice 55: + chapters E and I; slice 57: + chapter H, its seventh listed in I too
  await expect(page.getByTestId("help-soon")).toHaveCount(0); // slice 59: nothing is still to come
  const chapterD = HELP_TOPICS.filter((t) => t.chapter === "D").map((t) => t.title);
  expect(chapterD).toEqual(["Direct copy", "Transformation", "A combined mapping at the logical level", "Several inputs", "Statuses", "The type check", "An approved mapping sent back to review", "Notes on a mapping", "Four-eyes approval"]);
  // a title is followed by its mark (Several inputs: "InfoCube")
  await expect(page.locator("[data-testid=help-chapter][data-chapter=D] [data-testid=help-topic]")).toHaveText(chapterD.map((t) => new RegExp(`^${t}`)));

  const sections = () => page.getByTestId("help-article").locator("h2").allTextContents();
  for (const id of D_TOPICS) {
    const t = HELP_TOPICS.find((x) => x.id === id)!;
    await openTopic(page, id);
    await expect(page.getByTestId("help-where")).toHaveText(`D. Mappings · ${t.title}`);
    await expect(page.getByTestId("help-short")).toHaveText(t.short);
    await expect(page.getByTestId("help-walk-step")).toHaveCount(t.walk.length);
    expect(await sections(), id).toEqual(["The problem", "How to do it in InfoMapper", "In the example", "Rules the app applies", "Common mistakes", "Related topics"]);
    await expect(page.getByTestId("help-figure"), id).toHaveCount(1);
  }

  // the app's words where the accepted text differed (step 1, §2)
  await openTopic(page, "d_sentback");
  await expect(page.getByTestId("help-article")).toContainText("Mapping no longer fits the source");
  await openTopic(page, "d_typecheck");
  await expect(page.getByTestId("help-article")).toContainText("numeric(9,6) does not fit geography.");

  // the related topics that pointed to chapter D are links now
  await openTopic(page, "m_foureyes");
  await page.getByTestId("help-related-topic").filter({ hasText: "Statuses" }).click();
  await expect(help(page)).toHaveAttribute("data-topic", "d_statuses");
  await expect(topic(page, "d_statuses")).toHaveAttribute("aria-current", /.+/);
});
