// S51-01: chapter C's 11 topics are active on the help page with the accepted texts and form (the app's words where they
// differ, slice-51-acceptance.md); since slice 52 chapter D is active too; related topics that point to chapter C
// are links.

import { signInAs } from "../slice-00/helpers";
import { canvasUrl } from "../slice-01a/helpers";
import { HELP_TOPICS } from "../../src/domain/help/topics";
import { test, expect } from "./fixtures";
import { help, openTopic, topic } from "../slice-50/helpers";
import { C_TOPICS } from "./helpers";

test("S51-01: chapter C's eleven topics, each with its kind's sections, the app's words, a figure for a term", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(canvasUrl());
  await page.getByTestId("button-help").click();
  await expect(help(page)).toBeVisible();
  // slice 52: chapter D is active too
  await expect(page.getByTestId("help-topic")).toHaveCount(101); // slice 70: + chapter K's «Asking the agent»; slice 66: + chapter A's «Not finished yet»; slice 65: + chapter K's «Connecting Claude Desktop (MCP)»; slice 64: + chapter F's «Add context to a canvas»; slice 63: + chapter C's «Naming rules»; slice 62: + chapter C's «Import a model from a file»; slice 61: + chapter A's «Export the model»; slice 55: + chapters E and I; slice 57: + chapter H, its seventh listed in I too
  await expect(page.getByTestId("help-soon")).toHaveCount(0); // slice 59: nothing is still to come
  await expect(page.getByTestId("help-soon").filter({ hasText: "Statuses" })).toHaveCount(0);
  // chapter C in its order, Help 1's Keys and Calculated slotted in (D-C8)
  const chapterC = HELP_TOPICS.filter((t) => t.chapter === "C").map((t) => t.title);
  await expect(page.locator("[data-testid=help-chapter][data-chapter=C] [data-testid=help-topic]")).toHaveText(chapterC);

  const sections = () => page.getByTestId("help-article").locator("h2").allTextContents();
  for (const id of C_TOPICS) {
    const t = HELP_TOPICS.find((x) => x.id === id)!;
    await openTopic(page, id);
    await expect(page.getByTestId("help-where")).toHaveText(`C. The logical model · ${t.title}`);
    await expect(page.getByTestId("help-short")).toHaveText(t.short);
    await expect(page.getByTestId("help-walk-step")).toHaveCount(t.walk.length);
    expect(await sections(), id).toEqual(
      t.kind === "guide"
        ? ["Why it matters", "How to use it", "In the example", "Good to know", "Related topics"]
        : ["The problem", "How to do it in InfoMapper", "In the example", "Rules the app applies", "Common mistakes", "Related topics"],
    );
    await expect(page.getByTestId("help-figure"), id).toHaveCount(t.kind === "term" ? 1 : 0);
  }

  // the app's words where the accepted text differed (step 1, §2)
  await openTopic(page, "c_attrs");
  await expect(page.getByTestId("help-article")).toContainText("varchar(120) fits string(120).");
  await openTopic(page, "c_self");
  await expect(page.getByTestId("help-article")).toContainText("Each Customer belongs to zero or one Customer as Referrer.");

  // Help 1's related topics that point to chapter C are links now
  await openTopic(page, "keys");
  await page.getByTestId("help-related-topic").filter({ hasText: "Relationships and cardinality" }).click();
  await expect(help(page)).toHaveAttribute("data-topic", "c_rels");
  await expect(topic(page, "c_rels")).toHaveAttribute("aria-current", /.+/);
});
