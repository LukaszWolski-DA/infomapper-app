// S70-01 (AC-1, AC-2): «Ask the agent» opens one window per workspace, found again as it is; with agent access off the
// window says who turns it on, and no tool answers; turned on, the window goes on by itself. (Without the variable there is no
// button and no page: `e2e/slice-29/S65-smoke-agents-off.spec.ts`.)

import { markPage, pageMarked } from "../slice-60/helpers";
import { expect, test } from "./fixtures";
import { askUrl, chat, check, connect, EXAMPLE, expectState, HOME, openChat, openSettings, RETAIL, SEED_IDS, signInAs, toolCall, turnOn } from "./helpers";

test("S70-01: one window per workspace, brought forward as it is", async ({ page, context }) => {
  await signInAs(page, "Łukasz");
  await openSettings(page);
  await turnOn(page);
  await expect(page.getByTestId("button-ask-agent")).toHaveAttribute("title", "Ask about this model in a window of its own");
  const window = await openChat(page);
  await expectState(window, "no-key");
  await expect(window).toHaveTitle("Ask the agent – Retail Co – DWH · InfoMapper");
  await expect(window.getByTestId("text-chat-workspace")).toHaveText("Retail Co – DWH");
  await expect(chat(window)).toContainText("Ask about your model");
  await expect(chat(window)).toContainText("It never changes anything.");
  await connect(window);
  await markPage(window);

  // the second click, from another page of the workspace too: the same window, not loaded again, its key still there
  await page.getByTestId("button-ask-agent").click();
  await page.goto(HOME);
  await expect(page.getByTestId("button-back")).toBeEnabled();
  await page.getByTestId("button-ask-agent").click();
  await expect(page.getByTestId("toast")).not.toHaveAttribute("data-visible", "true");
  expect(await pageMarked(window)).toBe(true);
  await expectState(window, "ready");
  expect(context.pages()).toHaveLength(2);

  // another workspace has its own: the help's example, which needs no switch
  await page.goto(`/w/${EXAMPLE.workspace}`);
  const example = await openChat(page);
  await expect(example.getByTestId("text-chat-workspace")).toHaveText("Example – Bike rental");
  await expectState(example, "no-key");
  expect(context.pages()).toHaveLength(3);
});

test("S70-01: a blocked window says so", async ({ page }) => {
  await page.addInitScript(() => {
    window.open = () => null;
  });
  await signInAs(page, "Łukasz");
  await expect(page.getByTestId("button-back")).toBeEnabled();
  await page.getByTestId("button-ask-agent").click();
  await expect(page.getByTestId("toast-message")).toHaveText("Your browser blocked the window. Allow pop-up windows for InfoMapper, then try again.");
});

test("S70-01: turned off, nobody asks; turned on in the main window, the chat's window goes on", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const window = await openChat(page);
  await expectState(window, "off");
  await expect(chat(window)).toContainText("The agent is off in this workspace");
  await expect(chat(window)).toContainText("You can turn it on in the workspace's Settings, under Agent access (read).");
  expect(await toolCall(window, { person: SEED_IDS.userLukasz, tool: "get_model_overview" })).toEqual({ status: 403, body: { denied: "off" } });

  const [settings] = await Promise.all([window.waitForEvent("popup"), window.getByTestId("button-chat-open-settings").click()]);
  await expect(settings.getByTestId("box-agent-access")).toBeVisible();
  await expect(settings.getByTestId("button-back")).toBeVisible();
  await settings.close();
  await openSettings(page);
  await turnOn(page);
  await expectState(window, "no-key");
  expect((await toolCall(window, { person: SEED_IDS.userLukasz, tool: "get_model_overview" })).status).toBe(200);

  // turned off again: refused at the next call, whatever the window shows
  await check(page).click();
  await expect(page.getByTestId("box-agent-access")).toHaveAttribute("data-on", "false");
  expect(await toolCall(window, { person: SEED_IDS.userLukasz, tool: "get_model_overview" })).toEqual({ status: 403, body: { denied: "off" } });
});

test("S70-01: a Modeler reads who turns it on, without a button; a stranger gets «not found»; signed out, it says so", async ({ page, context }) => {
  await signInAs(page, "Anna Nowak");
  const window = await openChat(page);
  await expectState(window, "off");
  await expect(chat(window)).toContainText("An Owner or an Admin turns it on in the workspace's Settings, under Agent access (read). Until then no agent can read this model.");
  await expect(window.getByTestId("button-chat-open-settings")).toHaveCount(0);

  await page.goto(askUrl("01a1d000-0000-7000-8000-000000000001"));
  await expect(page.getByTestId("page-not-found")).toBeVisible();

  await context.clearCookies();
  await window.goto(askUrl(RETAIL));
  await expectState(window, "signed-out");
  await expect(window).toHaveTitle("Ask the agent · InfoMapper");
  await expect(chat(window)).not.toContainText("Retail Co");
  await signInAs(page, "Anna Nowak");
  await window.reload();
  await expectState(window, "off");
});
