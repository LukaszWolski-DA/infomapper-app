// S50-01: chapter B's 8 topics are active on the help page with the accepted texts and form (the app's words where they
// differ, slice-50-acceptance.md); chapters C and D's topics still to come said "Help 2b" (D-B5); since slice 51 C is active and D says "Help 2c".

import { signInAs } from "../slice-00/helpers";
import { canvasUrl } from "../slice-01a/helpers";
import { HELP_TOPICS } from "../../src/domain/help/topics";
import { test, expect } from "./fixtures";
import { B_TOPICS, help, openTopic, topic } from "./helpers";

test("S50-01: chapter B's eight topics, each with its kind's sections, the app's words, a figure for a term", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(canvasUrl());
  await page.getByTestId("button-help").click();
  await expect(help(page)).toBeVisible();
  // slice 51: chapter C is active; slice 52: chapter D too
  await expect(page.getByTestId("help-topic")).toHaveCount(101); // slice 70: + chapter K's «Asking the agent»; slice 66: + chapter A's «Not finished yet»; slice 65: + chapter K's «Connecting Claude Desktop (MCP)»; slice 64: + chapter F's «Add context to a canvas»; slice 63: + chapter C's «Naming rules»; slice 62: + chapter C's «Import a model from a file»; slice 61: + chapter A's «Export the model»; slice 55: + chapters E and I; slice 57: + chapter H, its seventh listed in I too
  await expect(page.getByTestId("help-soon")).toHaveCount(0); // slice 59: nothing is still to come
  await expect(page.getByTestId("help-soon").filter({ hasText: "Concepts and colours" })).toHaveCount(0);
  await expect(page.getByTestId("help-soon").filter({ hasText: "Statuses" })).toHaveCount(0);
  await expect(page.getByTestId("help-soon").filter({ hasText: "Importing sources" })).toHaveCount(0);

  const sections = () => page.getByTestId("help-article").locator("h2").allTextContents();
  for (const id of B_TOPICS) {
    const t = HELP_TOPICS.find((x) => x.id === id)!;
    await openTopic(page, id);
    await expect(page.getByTestId("help-where")).toHaveText(`B. Sources · ${t.title}`);
    await expect(page.getByTestId("help-short")).toHaveText(t.short);
    await expect(page.getByTestId("help-walk-step")).toHaveCount(t.walk.length);
    expect(await sections(), id).toEqual(
      t.kind === "guide"
        ? ["Why it matters", "How to use it", "In the example", "Good to know", "Related topics"]
        : ["The problem", "How to do it in InfoMapper", "In the example", "Rules the app applies", "Common mistakes", "Related topics"],
    );
    // a term shows its canvas as a figure; a guide none
    await expect(page.getByTestId("help-figure"), id).toHaveCount(t.kind === "term" ? 1 : 0);
  }

  // the app's words where the accepted text differed (step 1, §2)
  await openTopic(page, "b_changes");
  await expect(page.getByTestId("help-article")).toContainText("varchar(16) → varchar(20)");
  await expect(page.getByTestId("help-article")).toContainText("Decide column by column");
  await openTopic(page, "b_dvread");
  await expect(page.getByTestId("help-article")).toContainText("Link key END_STATION_ID with no relationship known: which table does it point to?");

  // Help 1's related topics that are active now are links
  await openTopic(page, "m_dv2");
  await page.getByTestId("help-related-topic").filter({ hasText: "The Data Vault reading of a table" }).click();
  await expect(help(page)).toHaveAttribute("data-topic", "b_dvread");
  await expect(topic(page, "b_dvread")).toHaveAttribute("aria-current", /.+/);
});
