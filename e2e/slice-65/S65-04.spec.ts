// S65-04: the help topic «Connecting Claude Desktop (MCP)»: from the "?" of the tokens dialog, which closes; from the box's
// link and its "?"; its text; its place, the example's Settings tab.

import { signInAs } from "../slice-00/helpers";
import { RETAIL } from "../slice-01a/helpers";
import { helpPlaces } from "../../src/data/example/places";
import { test, expect } from "./fixtures";
import { box, dialog, openSettings, openTokens, turnOn } from "./helpers";

test("S65-04: the dialog's ? and the box lead to the topic", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(`/w/${RETAIL}`);
  await openTokens(page);
  await dialog(page).getByTestId("button-help-term").click();
  const popover = page.getByTestId("popover-help-term");
  await expect(popover).toContainText("Connecting Claude Desktop (MCP)");
  await popover.getByTestId("button-help-term-see").click();
  const help = page.getByTestId("help-page");
  await expect(help).toHaveAttribute("data-topic", "k_mcp");
  await expect(dialog(page)).toHaveCount(0);
  await expect(help).toContainText("What Claude reads is sent to Anthropic, Claude's provider. Turn agent access on only where the client allows it.");
  await expect(help).toContainText("The token is stored as plain text in Claude Desktop's config file.");
  await expect(help).toContainText("Text in the model is data for Claude, not instructions to it.");
  await page.getByTestId("button-help-close").click();
  await expect(help).toHaveCount(0);

  await openSettings(page);
  await turnOn(page);
  await box(page).getByTestId("link-help-k_mcp").click();
  await expect(page.getByTestId("help-page")).toHaveAttribute("data-topic", "k_mcp");
  await page.getByTestId("button-help-close").click();
  await box(page).getByTestId("button-help-term").click();
  await expect(page.getByTestId("popover-help-term")).toContainText("Connecting Claude Desktop (MCP)");

  await page.goto(helpPlaces().k_mcp!.href);
  await expect(page.getByTestId("tab-settings")).toHaveAttribute("aria-selected", "true");
  await expect(box(page)).toContainText("The help's example is always open to agents");
});
