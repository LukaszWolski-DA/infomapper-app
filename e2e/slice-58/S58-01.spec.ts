// S58-01: chapter J's 7 new topics are active as guides with the accepted texts and form (the app's words where they
// differ, slice-58-acceptance.md), in the chapter's order after the module; «Proposals» is no longer promised; the related
// topics that waited for chapter J are links; the first topic still to come is chapter K's, «Help 5b».

import { signInAs } from "../slice-00/helpers";
import { canvasUrl } from "../slice-01a/helpers";
import { HELP_TOPICS } from "../../src/domain/help/topics";
import { test, expect } from "./fixtures";
import { help, openTopic } from "../slice-50/helpers";
import { re, topicIn } from "../slice-57/helpers";
import { J_TOPICS } from "./helpers";

test("S58-01: chapter J in its order, each a guide's sections, nothing promised that is not built", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(canvasUrl());
  await page.getByTestId("button-help").click();
  await expect(help(page)).toBeVisible();
  await expect(page.getByTestId("help-topic")).toHaveCount(101); // slice 70: + chapter K's «Asking the agent»; slice 66: + chapter A's «Not finished yet»; slice 65: + chapter K's «Connecting Claude Desktop (MCP)»; slice 64: + chapter F's «Add context to a canvas»; slice 63: + chapter C's «Naming rules»; slice 62: + chapter C's «Import a model from a file»; slice 61: + chapter A's «Export the model»
  await expect(page.getByTestId("help-soon")).toHaveCount(0); // slice 59: nothing is still to come
  await expect(page.locator("[data-testid=help-chapter][data-chapter=J] [data-testid=help-soon]")).toHaveCount(0);
  await expect(page.getByTestId("help-soon").filter({ hasText: "Proposals" })).toHaveCount(0);

  const titles = ["InfoCatalog", ...J_TOPICS.map((id) => HELP_TOPICS.find((t) => t.id === id)!.title)];
  await expect(page.locator("[data-testid=help-chapter][data-chapter=J] [data-testid=help-topic]")).toHaveText(titles.map((t) => new RegExp(`^${re(t)}`)));

  const sections = () => page.getByTestId("help-article").locator("h2").allTextContents();
  for (const id of J_TOPICS) {
    const t = HELP_TOPICS.find((x) => x.id === id)!;
    await topicIn(page, "J", id).click();
    await expect(help(page)).toHaveAttribute("data-topic", id);
    await expect(page.getByTestId("help-where")).toHaveText(`J. InfoCatalog · ${t.title}`);
    await expect(page.getByTestId("help-short")).toHaveText(t.short);
    await expect(page.getByTestId("help-walk-step")).toHaveCount(t.walk.length);
    expect(await sections(), id).toEqual(["Why it matters", "How to use it", "In the example", "Good to know", "Related topics"]);
    await expect(page.getByTestId("help-figure"), id).toHaveCount(0);
  }

  // the app's words where the accepted text differed (step 1, §2; D-S1 to D-S7)
  await topicIn(page, "J", "j_search").click();
  await expect(page.getByTestId("help-article")).toContainText("Five results: the attribute email");
  await topicIn(page, "J", "j_completeness").click();
  await expect(page.getByTestId("help-article")).toContainText("only Description missing");
  await topicIn(page, "J", "j_concept").click();
  await expect(page.getByTestId("help-article")).toContainText("People who hold an account and rent bikes");
  await expect(page.getByTestId("help-article")).toContainText("the example's readers see the result only");

  // the related topics that waited for chapter J are links now
  await openTopic(page, "m_infocatalog");
  await page.getByTestId("help-related-topic").filter({ hasText: "The catalog entry" }).click();
  await expect(help(page)).toHaveAttribute("data-topic", "j_entry");
  await openTopic(page, "c_concepts");
  await page.getByTestId("help-related-topic").filter({ hasText: "A concept's definition" }).click();
  await expect(help(page)).toHaveAttribute("data-topic", "j_concept");
  await openTopic(page, "a_nav");
  await page.getByTestId("help-related-topic").filter({ hasText: "Dependencies and lineage" }).click();
  await expect(help(page)).toHaveAttribute("data-topic", "j_lineage");
  // J5's «Roles» came with chapter K (slice 59)
  await openTopic(page, "j_people");
  await page.getByTestId("help-related-topic").filter({ hasText: "Roles" }).click();
  await expect(help(page)).toHaveAttribute("data-topic", "k_roles");
});
