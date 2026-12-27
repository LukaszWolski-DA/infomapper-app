// S65-01: the Settings box «Agent access (read)»: after Process; turning on asks first; when on, the provider warning, who
// turned it on and when, the tokens and the links; turning off is immediate; also in an archived workspace, where turning on
// is refused; everyone else reads it; the help's example has a sentence and no check box.

import { archive } from "../slice-07a/helpers";
import { signInAs } from "../slice-00/helpers";
import { EXAMPLE } from "../slice-48/helpers";
import { recordToasts, toasts } from "../slice-09/helpers";
import { test, expect } from "./fixtures";
import { box, check, DWH, openSettings, SETTINGS, stored, turnOn } from "./helpers";

test("S65-01: an Owner turns it on after a question and off at once", async ({ page }) => {
  await recordToasts(page);
  await signInAs(page, "Łukasz");
  await openSettings(page);
  const order = await page.getByTestId("form-workspace-settings").locator('[data-testid="box-process"], [data-testid="box-agent-access"], [data-testid="box-model-conventions"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")));
  expect(order).toEqual(["box-process", "box-agent-access", "box-model-conventions"]);
  await expect(check(page)).not.toBeChecked();
  await expect(page.getByTestId("text-agent-off")).toHaveText("Off: neither the chat nor any token reaches this workspace.");

  // the question, and Cancel changes nothing
  await check(page).click();
  const ask = page.getByTestId("dialog-turn-on-agents");
  await expect(ask).toContainText("Turn on agent access?");
  await expect(ask).toContainText(`Members of ${DWH} can then ask the agent about its model in InfoMapper, or let an AI tool of their own read it with an access token: names, definitions, notes, mappings, requirements and the cube. Agents never change it.`);
  await expect(ask).toContainText("What an agent reads is sent to its AI provider, for example Anthropic for Claude Desktop.");
  await page.getByTestId("button-cancel-turn-on").click();
  await expect(ask).toHaveCount(0);
  await expect(check(page)).not.toBeChecked();
  expect((await stored()).agent_read_workspace ?? []).toHaveLength(0);

  await turnOn(page);
  await expect(check(page)).toBeChecked();
  await expect(page.getByTestId("text-agent-provider")).toContainText("is sent to their AI provider, for example Anthropic. Keep it on only while");
  await expect(page.getByTestId("text-agent-on")).toContainText(/Turned on by Łukasz on \d{1,2} \w{3} \d{4}\. No token reads it yet\. Members can also use the chat\./);
  await expect(box(page)).toContainText("No agent has read it yet. The log will show who, which tool and when; never what was asked or read.");

  // off: no question
  await check(page).click();
  await expect(box(page)).toHaveAttribute("data-on", "false");
  await expect(page.getByTestId("dialog-turn-on-agents")).toHaveCount(0);
  await expect(check(page)).not.toBeChecked();
  await expect.poll(() => toasts(page)).toEqual([
    `Agent access is on in ${DWH}. People can now ask the agent here, and add the workspace to their access tokens.`,
    `Agent access is off in ${DWH}: neither the chat nor any token reaches it now.`,
  ]);
});

test("S65-01: an archived workspace: off is allowed, on is not", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openSettings(page);
  await turnOn(page);
  await archive();
  await openSettings(page);
  await expect(page.getByTestId("text-agent-why")).toHaveText("The workspace is archived: agent access can still be turned off, not on.");
  await expect(check(page)).toBeEnabled();
  await check(page).click();
  await expect(box(page)).toHaveAttribute("data-on", "false");
  await expect(page.getByTestId("text-agent-why")).toHaveText("The workspace is archived: agent access cannot be turned on.");
  await expect(check(page)).toBeDisabled();
  expect((await stored()).agent_read_workspace!.map((r) => r.deleted_at !== null)).toEqual([true]);
});

test("S65-01: a Modeler reads the box, without the last reads; the example has a sentence only", async ({ page, browser, baseURL }) => {
  const owner = await browser.newContext({ baseURL });
  const ownersPage = await owner.newPage();
  await signInAs(ownersPage, "Łukasz");
  await openSettings(ownersPage);
  await turnOn(ownersPage);
  await owner.close();

  await signInAs(page, "Anna Nowak");
  await openSettings(page);
  await expect(check(page)).toBeChecked();
  await expect(check(page)).toBeDisabled();
  await expect(page.getByTestId("text-agent-why")).toHaveText("Only an Owner or an Admin changes this.");
  await expect(box(page)).toContainText("Turned on by Łukasz on");
  await expect(box(page)).not.toContainText("No agent has read it yet");
  await expect(page.getByTestId("table-agent-reads")).toHaveCount(0);

  await page.goto(SETTINGS.replace(/^\/w\/[^?]+/, `/w/${EXAMPLE.workspace}`));
  await expect(box(page)).toContainText("The help's example is always open to agents: it holds no client data. Anyone can try the chat or their own AI tool on it.");
  await expect(check(page)).toHaveCount(0);
});
