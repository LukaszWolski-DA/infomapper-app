// The chat's help (slice 70, step 5): the guide «Asking the agent» in chapter K with its place in the example, and its two
// "?" in the chat's window, which explain it there and lead nowhere.

import { expect, test } from "./fixtures";
import { help, openInExample } from "../slice-50/helpers";
import { hydratedButton } from "../slice-42/helpers";
import { topicIn } from "../slice-57/helpers";
import { chat, EXAMPLE, expectState, HOME, openChat, openSettings, signInAs, turnOn } from "./helpers";

test("S70-08: the guide is in chapter K, and «Open in example» shows its place with the chat beside it", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(HOME);
  await page.getByTestId("button-help").click();
  await topicIn(page, "K", "k_agent").click();
  await expect(help(page)).toHaveAttribute("data-topic", "k_agent");
  const article = page.getByTestId("help-article");
  await expect(article).toContainText("The agent reads the model with your rights and answers with links into it. It never changes anything.");
  await expect(article).toContainText("the provider bills you and shows the cost in its console; InfoMapper does not know it.");
  await expect(article.locator('[data-testid="help-related-topic"][data-topic="k_mcp"]')).toBeVisible();

  const example = await openInExample(page, null);
  await expect(example.getByTestId("panel-attribute")).toBeVisible();
  // not `openChat`: a new window has no page to go back to, which that helper waits for
  const ask = example.getByTestId("button-ask-agent");
  await hydratedButton(ask);
  const [window] = await Promise.all([example.waitForEvent("popup"), ask.click()]);
  await expect(chat(window)).toBeVisible();
  expect(new URL(window.url()).pathname).toBe(`/w/${EXAMPLE.workspace}/ask`);
  await expectState(window, "no-key");
});

test("S70-08: the ? in the chat's window and its dialog explain the topic and lead nowhere", async ({ page, context }) => {
  await signInAs(page, "Łukasz");
  await openSettings(page);
  await turnOn(page);
  // the box's ? has both guides
  await page.getByTestId("box-agent-access").getByTestId("button-help-term").click();
  await expect(page.getByTestId("help-term-topic").getByText(/^(Asking the agent|Connecting your own AI tool \(MCP\))$/)).toHaveCount(2);
  await page.keyboard.press("Escape");

  const window = await openChat(page);
  const [address, pages] = [window.url(), context.pages().length];
  const popover = window.getByTestId("popover-help-term");
  const explains = async () => {
    await expect(popover).toContainText("Asking the agent");
    await expect(popover).toContainText("The whole topic is in the help of InfoMapper's main window, under “People, roles and settings”.");
    await expect(popover.locator("a, button")).toHaveCount(0);
  };
  const term = window.locator('[data-testid="button-help-term"][data-term="askAgent"]');
  await hydratedButton(term);
  await term.click();
  await explains();
  await window.keyboard.press("Escape");
  await expect(popover).toHaveCount(0);

  await window.getByTestId("button-chat-connect").click();
  await window.locator('[data-testid="button-help-term"][data-term="providerKey"]').click();
  await explains();
  // Escape closes the explanation and leaves the dialog
  await window.keyboard.press("Escape");
  await expect(popover).toHaveCount(0);
  await expect(window.getByTestId("dialog-chat-key")).toBeVisible();
  expect([window.url(), context.pages().length]).toEqual([address, pages]);
});
