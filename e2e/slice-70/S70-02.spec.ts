// S70-02 (AC-3), as far as it needs no provider: the person's key is in this window's memory, and on the device only when they
// asked for it. It is in no request to InfoMapper, no address and no other store; closing or reloading forgets it, unless remembered; it goes
// when removed and at every «Sign out»; another person of the same browser never gets it. The chosen model is no secret and
// stays. The copied text comes with step 4.

import { readFile, writeFile } from "node:fs/promises";
import { chooseOption, expectChosen } from "../choose";
import { E2E_DB } from "../config";
import { expect, test, type Page } from "./fixtures";
import { stubProvider } from "./provider";
import { ask, chat, connect, EXAMPLE, expectState, HOME, keptKeys, MADE_UP, openChat, openSettings, SEED_IDS, signInAs, signOutViaMenu, turnOn, watchForKey } from "./helpers";

async function ready(page: Page) {
  await signInAs(page, "Łukasz");
  await openSettings(page);
  await turnOn(page);
}

test("S70-02: the dialog asks for a key and for the consent, and is no place for a browser to save", async ({ page }) => {
  await ready(page);
  const window = await openChat(page);
  await window.getByTestId("button-chat-connect").click();
  const dialog = window.getByTestId("dialog-chat-key");
  const key = window.getByTestId("input-chat-key");
  const save = window.getByTestId("button-chat-key-save");
  await expect(save).toBeDisabled();
  await window.getByTestId("check-chat-consent").check();
  await save.click();
  await expect(dialog).toContainText("Enter a key.");
  await key.fill("made-up");
  await expect(dialog).toContainText("This does not look like an Anthropic key.");
  await key.fill(MADE_UP);
  await expect(dialog).not.toContainText("This does not look like an Anthropic key.");
  expect(await key.evaluate((el: HTMLInputElement) => [el.name, el.type, el.autocomplete, el.spellcheck, getComputedStyle(el).getPropertyValue("-webkit-text-security"), el.closest("form")])).toEqual(["", "text", "off", false, "disc", null]);
  await expect(window.getByTestId("seg-chat-provider").locator('[data-value="openai"]')).toBeDisabled();
  await expect(window.getByTestId("button-chat-key-remove")).toHaveCount(0);
  // «Cancel» keeps nothing
  await window.getByTestId("button-chat-key-cancel").click();
  await expectState(window, "no-key");
  await window.getByTestId("button-chat-connect").click();
  await expect(key).toHaveValue("");
  // «Use your own AI tool» opens the person's tokens in a tab of its own
  const [tokens] = await Promise.all([window.waitForEvent("popup"), window.getByTestId("link-chat-own-tool").click()]);
  await expect(tokens.getByTestId("dialog-access-tokens")).toBeVisible();
  await expect(tokens).not.toHaveURL(/open=/);
});

test("S70-02: not remembered, the key is forgotten with the page; it is in no request, address or store", async ({ page, context }) => {
  const sent = watchForKey(context);
  await ready(page);
  const window = await openChat(page);
  await connect(window);
  await expect(chat(window)).toContainText("What would you like to know?");
  await expect(window.getByTestId("list-chat-ideas").getByRole("button")).toHaveCount(3);
  expect(await keptKeys(window)).toEqual([]);
  const elsewhere = await window.evaluate(() => JSON.stringify([location.href, history.state, { ...localStorage }, { ...sessionStorage }, document.cookie, document.documentElement.outerHTML]));
  expect(elsewhere).not.toContain(MADE_UP);

  await window.reload();
  await expectState(window, "no-key");
  await connect(window);
  await window.close();
  await expectState(await openChat(page), "no-key");
  expect(sent).toEqual([]);
});

test("S70-02: remembered, the key is there again in every workspace; removed, it is gone in every window", async ({ page, context }) => {
  const sent = watchForKey(context);
  await ready(page);
  const window = await openChat(page);
  await connect(window, { remember: true });
  expect(await keptKeys(window)).toEqual([expect.objectContaining({ person: SEED_IDS.userLukasz, key: MADE_UP })]);
  await window.reload();
  await expectState(window, "ready");
  await page.goto(`/w/${EXAMPLE.workspace}`);
  const example = await openChat(page);
  await expectState(example, "ready");

  await window.getByTestId("button-chat-settings").click();
  await expect(window.getByTestId("check-chat-remember")).toBeChecked();
  await window.getByTestId("button-chat-key-remove").click();
  await expectState(window, "no-key");
  await expectState(example, "no-key");
  await expect.poll(() => keptKeys(window)).toEqual([]);
  await window.reload();
  await expectState(window, "no-key");
  expect(sent).toEqual([]);
});

test("S70-02: a question takes the key to the provider alone", async ({ page, context }) => {
  const sent = watchForKey(context);
  const provider = await stubProvider(context, { blocks: [{ tool: "get_model_overview", input: {} }] }, { blocks: [{ text: "A model." }] });
  await ready(page);
  const window = await openChat(page);
  await connect(window);
  await ask(window, "What is this?");
  await expect(window.getByTestId("text-chat-answer")).toHaveText("A model.");
  expect(sent).toEqual(["POST /v1/messages", "POST /v1/messages"]);
  expect(JSON.stringify(provider.sent)).not.toContain(MADE_UP);
});

test("S70-02: the chosen model stays without «Remember on this device», after removing the key and signing out; per person", async ({ page }) => {
  await ready(page);
  const window = await openChat(page);
  const model = window.getByTestId("select-chat-model");
  await window.getByTestId("button-chat-connect").click();
  await expectChosen(model, "claude-sonnet-5-6");
  await chooseOption(model, "claude-haiku-5-5");
  await window.getByTestId("button-chat-key-cancel").click();
  await connect(window, { model: "claude-haiku-5-5" });
  await window.reload();
  await window.getByTestId("button-chat-connect").click();
  await expectChosen(model, "claude-haiku-5-5");
  await window.getByTestId("button-chat-key-cancel").click();
  await connect(window);
  await window.getByTestId("button-chat-settings").click();
  await window.getByTestId("button-chat-key-remove").click();
  await window.getByTestId("button-chat-connect").click();
  await expectChosen(model, "claude-haiku-5-5");
  await window.close();
  await page.goto(HOME);
  await signOutViaMenu(page);
  await expect(page).toHaveURL(/\/sign-in$/);
  await signInAs(page, "Anna Nowak");
  const annas = await openChat(page);
  await annas.getByTestId("button-chat-connect").click();
  await expectChosen(annas.getByTestId("select-chat-model"), "claude-sonnet-5-6");
  await annas.close();
  await signOutViaMenu(page);
  await signInAs(page, "Łukasz");
  const again = await openChat(page);
  await again.getByTestId("button-chat-connect").click();
  await expectChosen(again.getByTestId("select-chat-model"), "claude-haiku-5-5");
});

test("S70-02: another person of this browser does not get the key", async ({ page, context }) => {
  await ready(page);
  const window = await openChat(page);
  await connect(window, { remember: true });
  // the session ends without «Sign out», and someone else signs in
  await context.clearCookies();
  await signInAs(page, "Anna Nowak");
  // the button brings Łukasz's window back for Anna: loaded again, without the key
  await expect(page.getByTestId("button-back")).toBeEnabled();
  await page.getByTestId("button-ask-agent").click();
  await expect(chat(window)).toHaveAttribute("data-chat-person", SEED_IDS.userAnna);
  await expectState(window, "no-key");
  await context.clearCookies();
  await signInAs(page, "Łukasz");
  await window.reload();
  await expectState(window, "ready");
});

const PLACES: Record<string, (page: Page) => Promise<void>> = {
  "the workspace's menu": async (page) => {
    await page.goto(HOME);
    await signOutViaMenu(page);
  },
  "the platform's bar": async (page) => {
    await page.goto("/infolabs");
    await page.getByTestId("indicator-account").click();
    await page.getByTestId("button-sign-out").click();
  },
  "the page without a workspace": async (page) => {
    const db = JSON.parse(await readFile(E2E_DB, "utf8")) as { workspace_member: { user_id: string }[] };
    db.workspace_member = db.workspace_member.filter((m) => m.user_id !== SEED_IDS.userLukasz);
    await writeFile(E2E_DB, JSON.stringify(db));
    await page.goto("/?to=workspace");
    await expect(page.getByTestId("bar-top")).toHaveCount(0);
    const button = page.getByTestId("button-sign-out");
    // drawn by the server: it answers once React has it
    await expect.poll(() => button.evaluate((el) => Object.keys(el).some((k) => k.startsWith("__reactProps")))).toBe(true);
    await button.click();
  },
};
for (const [place, signOut] of Object.entries(PLACES))
  test(`S70-02: signing out in ${place} deletes the key and tells the open window`, async ({ page }) => {
    await ready(page);
    const window = await openChat(page);
    await connect(window, { remember: true });
    expect(await keptKeys(page)).toHaveLength(1);
    await signOut(page);
    await expect(page).toHaveURL(/\/sign-in$/);
    expect(await keptKeys(page)).toEqual([]);
    await expectState(window, "signed-out");
    await signInAs(page, "Kasia Zielińska");
    expect(await keptKeys(page)).toEqual([]);
  });

test("S70-02: a browser that keeps nothing: the chat works, and says what it could not do", async ({ page, context }) => {
  await context.addInitScript(() => {
    Object.defineProperty(window, "indexedDB", { get: () => ({ open: () => { throw new DOMException("no storage", "SecurityError"); } }) });
  });
  await ready(page);
  const window = await openChat(page);
  await connect(window, { remember: true });
  await expect(chat(window)).toContainText("This browser keeps nothing here, for example in a private window.");
  await page.goto(HOME);
  await signOutViaMenu(page);
});
