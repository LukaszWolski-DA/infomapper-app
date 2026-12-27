// S59-03: nothing is still to come: the help page shows no greyed topic and no related topic greyed (D-T4); the two new
// "?" (the People table's Role, Settings' Documentation language) open their topics (D-K5, D-T3).

import { signInAs } from "../slice-00/helpers";
import { canvasUrl } from "../slice-01a/helpers";
import { HELP_TOPICS } from "../../src/domain/help/topics";
import { helpPlaces } from "../../src/data/example/places";
import { test, expect } from "./fixtures";
import { help, openTopic } from "../slice-50/helpers";

const places = helpPlaces();

test("S59-03: no greyed topic anywhere; the related topics that waited for chapter K are links", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(canvasUrl());
  await page.getByTestId("button-help").click();
  await expect(help(page)).toBeVisible();
  await expect(page.getByTestId("help-topic")).toHaveCount(101); // slice 70: + chapter K's «Asking the agent»; slice 66: + chapter A's «Not finished yet»; slice 65: + chapter K's «Connecting Claude Desktop (MCP)»; slice 64: + chapter F's «Add context to a canvas»; slice 63: + chapter C's «Naming rules»; slice 62: + chapter C's «Import a model from a file»; slice 61: + chapter A's «Export the model»
  await expect(page.getByTestId("help-soon")).toHaveCount(0);
  // every topic's page (Documents from a baseline is listed in H and I: its first button)
  for (const t of HELP_TOPICS) {
    await page.locator(`[data-testid=help-topic][data-topic=${t.id}]`).first().click();
    await expect(help(page)).toHaveAttribute("data-topic", t.id);
    await expect(page.getByTestId("help-related-soon"), t.id).toHaveCount(0);
  }
  for (const [from, title, to] of [["a_orgs", "Roles", "k_roles"], ["m_foureyes", "Roles", "k_roles"], ["c_conventions", "Settings", "k_settings"], ["b_dvread", "Keys and foreign key copies", "keys"]] as const) {
    await openTopic(page, from);
    await page.getByTestId("help-related-topic").filter({ hasText: title }).first().click();
    await expect(help(page), from).toHaveAttribute("data-topic", to);
  }
});

test("S59-03: the \"?\" of Role and Documentation language open their topics", async ({ page }) => {
  await signInAs(page, "Marek Lis");
  for (const [href, term, topic] of [[places.k_roles!.href, "personRole", "k_roles"], [places.k_settings!.href, "workspaceLanguage", "k_settings"]] as const) {
    await page.goto(href);
    await page.locator(`[data-testid=button-help-term][data-term=${term}]`).click();
    await expect(page.getByTestId("popover-help-term").getByTestId("help-term-topic").first()).toHaveAttribute("data-topic", topic);
    await page.getByTestId("popover-help-term").getByTestId("button-help-term-see").first().click();
    await expect(help(page)).toHaveAttribute("data-topic", topic);
    await page.keyboard.press("Escape");
    await expect(help(page)).toHaveCount(0);
  }
});
