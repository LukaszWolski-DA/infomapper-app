// S57-01: chapter H's 7 new topics are active as guides with the accepted texts and form (the app's words where they
// differ, slice-57-acceptance.md), in the chapter's order after the module, the seventh listed in chapter I too and counted
// once (D-V4); the related topics that waited for chapter H are links; the first topic still to come is chapter J's.

import { signInAs } from "../slice-00/helpers";
import { canvasUrl } from "../slice-01a/helpers";
import { HELP_TOPICS } from "../../src/domain/help/topics";
import { test, expect } from "./fixtures";
import { help, openTopic } from "../slice-50/helpers";
import { H_TOPICS, re, topicIn } from "./helpers";

test("S57-01: chapter H in its order, each a guide's sections, the seventh in chapter I too", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(canvasUrl());
  await page.getByTestId("button-help").click();
  await expect(help(page)).toBeVisible();
  await expect(page.getByTestId("help-topic")).toHaveCount(101); // slice 70: + chapter K's «Asking the agent»; slice 66: + chapter A's «Not finished yet»; slice 65: + chapter K's «Connecting Claude Desktop (MCP)»; slice 64: + chapter F's «Add context to a canvas»; slice 63: + chapter C's «Naming rules»; slice 62: + chapter C's «Import a model from a file»; slice 61: + chapter A's «Export the model»
  await expect(page.getByTestId("help-soon")).toHaveCount(0); // slice 59: nothing is still to come
  await expect(page.locator("[data-testid=help-chapter][data-chapter=H] [data-testid=help-soon]")).toHaveCount(0);

  const titles = ["InfoDocumenter", ...H_TOPICS.map((id) => HELP_TOPICS.find((t) => t.id === id)!.title)];
  await expect(page.locator("[data-testid=help-chapter][data-chapter=H] [data-testid=help-topic]")).toHaveText(titles.map((t) => new RegExp(`^${re(t)}`)));
  await expect(page.locator("[data-testid=help-chapter][data-chapter=I] [data-testid=help-topic]")).toHaveText([/^Baselines/, /^Creating a baseline/, /^Compare with now/, /^Documents from a baseline and changes since it/]);

  const sections = () => page.getByTestId("help-article").locator("h2").allTextContents();
  for (const id of H_TOPICS) {
    const t = HELP_TOPICS.find((x) => x.id === id)!;
    await topicIn(page, "H", id).click();
    await expect(help(page)).toHaveAttribute("data-topic", id);
    await expect(page.getByTestId("help-where")).toHaveText(`H. InfoDocumenter · ${t.title}`);
    await expect(page.getByTestId("help-short")).toHaveText(t.short);
    await expect(page.getByTestId("help-walk-step")).toHaveCount(t.walk.length);
    expect(await sections(), id).toEqual(["Why it matters", "How to use it", "In the example", "Good to know", "Related topics"]);
    await expect(page.getByTestId("help-figure"), id).toHaveCount(0);
  }

  // the seventh from chapter I's list: the same topic, its kicker chapter H's; both its buttons marked
  await topicIn(page, "I", "h_baseline_docs").click();
  await expect(help(page)).toHaveAttribute("data-topic", "h_baseline_docs");
  await expect(page.getByTestId("help-where")).toHaveText("H. InfoDocumenter · Documents from a baseline and changes since it");
  await expect(topicIn(page, "H", "h_baseline_docs")).toHaveAttribute("aria-current", "page");
  await expect(topicIn(page, "I", "h_baseline_docs")).toHaveAttribute("aria-current", "page");

  // the app's words where the accepted text differed (step 1, §2; D-S2 to D-S8; §12)
  await topicIn(page, "H", "h_sections").click();
  await expect(page.getByTestId("help-article")).toContainText("Source-to-target mapping, Source tables, Dimensional model (InfoCube's), Data quality rules");
  await topicIn(page, "H", "h_documents").click();
  await expect(page.getByTestId("help-article")).toContainText("In a workspace with more than 50 canvases, choose the projects under Scope first.");
  await expect(page.getByTestId("help-article")).toContainText("the example's readers see the result only");

  // the related topics that waited for chapter H are links now
  await openTopic(page, "m_infodoc");
  await page.getByTestId("help-related-topic").filter({ hasText: "Documents and presets" }).click();
  await expect(help(page)).toHaveAttribute("data-topic", "h_documents");
  await openTopic(page, "i_compare");
  await page.getByTestId("help-related-topic").filter({ hasText: "Documents from a baseline" }).click();
  await expect(help(page)).toHaveAttribute("data-topic", "h_baseline_docs");
  await openTopic(page, "f_outline");
  await page.getByTestId("help-related-topic").filter({ hasText: "Figures" }).click();
  await expect(help(page)).toHaveAttribute("data-topic", "h_figures");
});
