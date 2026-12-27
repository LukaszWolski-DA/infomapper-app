// S53-01: chapter G's 11 topics are active on the help page with the accepted texts and form (the app's words where they
// differ, slice-53-acceptance.md), in D-G1's order; the related topics that pointed to them are links.

import { signInAs } from "../slice-00/helpers";
import { canvasUrl } from "../slice-01a/helpers";
import { HELP_TOPICS } from "../../src/domain/help/topics";
import { test, expect } from "./fixtures";
import { help, openTopic, topic } from "../slice-50/helpers";
import { G_TOPICS } from "./helpers";

test("S53-01: chapter G's eleven topics in D-G1's order, each with its kind's sections, the app's words and a term's figure", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(canvasUrl());
  await page.getByTestId("button-help").click();
  await expect(help(page)).toBeVisible();
  await expect(page.getByTestId("help-topic")).toHaveCount(101); // slice 70: + chapter K's «Asking the agent»; slice 66: + chapter A's «Not finished yet»; slice 65: + chapter K's «Connecting Claude Desktop (MCP)»; slice 64: + chapter F's «Add context to a canvas»; slice 63: + chapter C's «Naming rules»; slice 62: + chapter C's «Import a model from a file»; slice 61: + chapter A's «Export the model»; slice 55: + chapters E and I; slice 57: + chapter H, its seventh listed in I too
  await expect(page.getByTestId("help-soon")).toHaveCount(0); // slice 59: nothing is still to come
  const chapterG = HELP_TOPICS.filter((t) => t.chapter === "G").map((t) => t.title);
  expect(chapterG).toEqual([
    "InfoCube", "Create a dimension from an entity", "Dimensional mappings and \"fed\"", "Lookups", "Fact type and grain", "Measures and additivity", "A calculated measure",
    "A dimension's history (SCD)", "Role-playing dimensions", "Unknown member", "Outriggers", "Junk dimension", "Periodic snapshot fact", "Accumulating snapshot fact",
    "Factless fact", "Aggregate fact", "The bus matrix",
  ]);
  await expect(page.locator("[data-testid=help-chapter][data-chapter=G] [data-testid=help-topic]")).toHaveText(chapterG.map((t) => new RegExp(`^${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`)));

  const sections = () => page.getByTestId("help-article").locator("h2").allTextContents();
  for (const id of G_TOPICS) {
    const t = HELP_TOPICS.find((x) => x.id === id)!;
    await openTopic(page, id);
    await expect(page.getByTestId("help-where")).toHaveText(`G. InfoCube · ${t.title}`);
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

  // the app's words where the accepted text differed (step 1, §2)
  await openTopic(page, "g_lookups");
  await expect(page.getByTestId("help-article")).toContainText("Each Bike row finds its Bike Model by model_code and takes model_name");
  await openTopic(page, "g_createdim");
  await expect(page.getByTestId("help-article")).toContainText("3 of 4 attributes fed from the logical model");

  // the related topics that pointed to chapter G are links now
  await openTopic(page, "unknown");
  await page.getByTestId("help-related-topic").filter({ hasText: "Lookups" }).click();
  await expect(help(page)).toHaveAttribute("data-topic", "g_lookups");
  await expect(topic(page, "g_lookups")).toHaveAttribute("aria-current", /.+/);
});
