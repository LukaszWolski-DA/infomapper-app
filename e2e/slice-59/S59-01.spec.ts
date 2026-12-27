// S59-01: chapter K's four topics are active as guides with the accepted texts and form (the app's words where they
// differ, slice-59-acceptance.md), in the chapter's order; chapter L holds its module topic only; no K2 or K6 (D-S1, D-S2).

import { signInAs } from "../slice-00/helpers";
import { canvasUrl } from "../slice-01a/helpers";
import { HELP_TOPICS } from "../../src/domain/help/topics";
import { test, expect } from "./fixtures";
import { help } from "../slice-50/helpers";
import { re, topicIn } from "../slice-57/helpers";
import { K_TOPICS } from "./helpers";

test("S59-01: chapter K in its order, each a guide's sections; chapter L its module only", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(canvasUrl());
  await page.getByTestId("button-help").click();
  await expect(help(page)).toBeVisible();

  const titles = K_TOPICS.map((id) => HELP_TOPICS.find((t) => t.id === id)!.title);
  expect(titles).toEqual(["Roles", "Archiving a workspace", "Settings", "Theme", "Asking the agent", "Connecting your own AI tool (MCP)"]); // slice 70: the chat; slice 65: the last; its name since slice 69
  await expect(page.locator("[data-testid=help-chapter][data-chapter=K] [data-testid=help-topic]")).toHaveText(titles.map((t) => new RegExp(`^${re(t)}`)));
  await expect(page.locator("[data-testid=help-chapter][data-chapter=L] [data-testid=help-topic]")).toHaveText([/^Data Vault 2\.0 mode/]);

  const sections = () => page.getByTestId("help-article").locator("h2").allTextContents();
  for (const id of K_TOPICS) {
    const t = HELP_TOPICS.find((x) => x.id === id)!;
    await topicIn(page, "K", id).click();
    await expect(help(page)).toHaveAttribute("data-topic", id);
    await expect(page.getByTestId("help-where")).toHaveText(`K. People, roles and settings · ${t.title}`);
    await expect(page.getByTestId("help-short")).toHaveText(t.short);
    await expect(page.getByTestId("help-walk-step")).toHaveCount(t.walk.length);
    expect(await sections(), id).toEqual(["Why it matters", "How to use it", "In the example", "Good to know", "Related topics"]);
    await expect(page.getByTestId("help-figure"), id).toHaveCount(0);
  }

  // the app's words where the accepted text differed (step 1, §2; D-S1 to D-S7) and the fixed role texts
  await topicIn(page, "K", "k_roles").click();
  const article = page.getByTestId("help-article");
  await expect(article).toContainText("Edits and approves; everything, incl. archiving the workspace and making owners.");
  await expect(article).toContainText("guests from other organizations come later.");
  await expect(article).toContainText("the example's readers see the result only");
  await topicIn(page, "K", "k_archive").click();
  await expect(article).toContainText("Workspace lifecycle");
  await expect(article).toContainText("Only the workspace's Owner");
  await expect(article).toContainText("in your own workspace, as its Owner");
  await topicIn(page, "K", "k_settings").click();
  await expect(article).toContainText("Data Vault 2.0 mode on; Four-eyes approval on.");
  await topicIn(page, "K", "k_theme").click();
  await expect(article).toContainText("Documents and their PDFs stay light.");
});
