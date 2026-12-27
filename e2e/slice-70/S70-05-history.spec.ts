// S70-05 (AC-8), the conversations this browser keeps (step 4): the list, opening and going on, deleting, two windows at once,
// after signing out; never the key and never what a tool answered. And «Copy», «Copy as Markdown». The limits are
// `kept.test.ts`, when it writes `tests/chat-keeper.test.ts`.

import { entityId } from "../slice-47/helpers";
import { expect, test, type Page } from "./fixtures";
import { ask, askUrl, chat, connect, expectState, expectTurn, HOME, MADE_UP, openChat, SEED_IDS, signInAs, signOutViaMenu, talkBeside, turn } from "./helpers";
import { stubProvider } from "./provider";

const panel = (window: Page) => window.getByTestId("panel-chat-conversations");
const rows = (window: Page) => window.getByTestId("button-chat-conversation");
async function openList(window: Page) {
  await window.getByTestId("button-chat-conversations").click();
  await expect(window.getByTestId("list-chat-conversations")).toHaveAttribute("data-state", "read");
}
/** What the browser holds, as it is stored. */
const kept = (page: Page): Promise<{ title: string; person: string }[]> =>
  page.evaluate(async () => {
    if (!(await indexedDB.databases()).some((d) => d.name === "infomapper-chat")) return [];
    return new Promise((resolve, reject) => {
      const open = indexedDB.open("infomapper-chat");
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const all = open.result.transaction("conversations").objectStore("conversations").getAll();
        all.onsuccess = () => {
          open.result.close();
          resolve(all.result);
        };
      };
    });
  });
const titles = async (page: Page) => (await kept(page)).map((k) => k.title).sort();

test("S70-05: a conversation is kept without the key and without what was read; opened again it goes on and reads anew", async ({ page, context }) => {
  const customer = await entityId("Customer");
  const provider = await stubProvider(context, { blocks: [{ tool: "get_element", input: { element_id: customer } }] }, { blocks: [{ text: `It is [x](im:${customer}).` }] }, { blocks: [{ text: "Two." }] }, { blocks: [{ text: "From what I said." }] });
  const window = await talkBeside(page);
  await ask(window, "What is a customer?");
  await expectTurn(window, "done");
  await expect.poll(() => titles(page)).toEqual(["What is a customer?"]);
  const stored = JSON.stringify(await kept(page));
  expect(stored.includes(MADE_UP), "the key is kept with the conversation").toBe(false);
  expect(stored).not.toMatch(/tool_result|get_element|definition/);
  await window.getByTestId("button-chat-new").click();
  await ask(window, "And another?");
  await expectTurn(window, "done");

  await openList(window);
  await expect(rows(window)).toHaveCount(2);
  await expect(rows(window).first()).toContainText("And another?");
  await expect(panel(window)).toContainText("Kept only in this browser, never on InfoMapper's server. Clearing the browser's data removes them.");
  await expect(panel(window)).toContainText("The newest 50 are kept, together up to 10 MB.");
  await rows(window).nth(1).click();
  await expect(panel(window)).toHaveCount(0);
  await expect(window.getByTestId("text-chat-opened")).toHaveText(/^From \d{4}-\d\d-\d\d\. The agent reads the model again when you go on\.$/);
  await expect(window.getByTestId("text-chat-element")).toHaveText("Customer");
  await ask(window, "Is it?");
  await expect(turn(window).getByTestId("text-chat-answer")).toHaveText("From what I said.");
  // only the texts went, and nothing was read in this window's conversation before
  expect(provider.sent.at(-1)!.messages.map((m) => m.role)).toEqual(["user", "assistant", "user"]);
  expect(JSON.stringify(provider.sent.at(-1)!.messages)).not.toContain("tool_result");
  await expect(turn(window).getByTestId("button-chat-steps")).toContainText("Answered without reading the model");
  // the same entry, not a third
  await expect.poll(async () => (await kept(page)).length).toBe(2);
});

test("S70-05: «Delete» takes one, the one in the window too; «Delete all» asks first", async ({ page, context }) => {
  await stubProvider(context, ...["One.", "Two.", "Three."].map((text) => ({ blocks: [{ text }] })));
  const window = await talkBeside(page);
  for (const q of ["First?", "Second?", "Third?"]) {
    if (q !== "First?") await window.getByTestId("button-chat-new").click();
    await ask(window, q);
    await expectTurn(window, "done");
  }
  await openList(window);
  await window.getByRole("button", { name: "Delete “Third?”" }).click();
  await expect(rows(window)).toHaveCount(2);
  await window.getByTestId("button-chat-delete-all").click();
  await expect(panel(window)).toContainText("Delete all conversations about Retail Co – DWH in this browser? This cannot be undone.");
  await window.getByTestId("button-chat-delete-all-cancel").click();
  await expect(rows(window)).toHaveCount(2);
  await window.getByTestId("button-chat-delete-all").click();
  await window.getByTestId("button-chat-delete-all-sure").click();
  await expect(panel(window)).toContainText("No conversations kept.");
  await window.getByTestId("button-chat-conversations-close").click();
  await expect(window.getByTestId("turn-chat")).toHaveCount(0);
  expect(await kept(page)).toEqual([]);
});

test("S70-05: two windows of one workspace: each keeps its own; the same one gone on with in both becomes two; deleted elsewhere is said", async ({ page, context }) => {
  await stubProvider(context, ...["A.", "B.", "A2.", "B2.", "B3."].map((text) => ({ blocks: [{ text }] })));
  const first = await talkBeside(page);
  // a second window of the same workspace, by its address
  const second = await context.newPage();
  await second.goto(askUrl());
  await connect(second);
  await ask(first, "In the first?");
  await expectTurn(first, "done");
  await ask(second, "In the second?");
  await expectTurn(second, "done");
  await expect.poll(() => titles(page)).toEqual(["In the first?", "In the second?"]);

  await openList(second);
  await rows(second).filter({ hasText: "In the first?" }).click();
  await ask(first, "On in the first.");
  await expect(turn(first).getByTestId("text-chat-answer")).toHaveText("A2.");
  await ask(second, "On in the second.");
  await expect(turn(second).getByTestId("text-chat-answer")).toHaveText("B2.");
  await expect.poll(() => titles(page)).toEqual(["In the first?", "In the first?", "In the second?"]);

  await openList(first);
  await first.getByTestId("button-chat-delete-all").click();
  await first.getByTestId("button-chat-delete-all-sure").click();
  await expect(rows(first)).toHaveCount(0);
  await ask(second, "Still there?");
  await expect(second.getByTestId("text-chat-not-kept")).toHaveText("This conversation is no longer kept in this browser. What you add to it ends with this window.");
  expect(await kept(page)).toEqual([]);
});

test("S70-05: signing out keeps them, for that person only; without a key they can be read", async ({ page, context }) => {
  await stubProvider(context, { blocks: [{ text: "One." }] });
  const window = await talkBeside(page);
  await ask(window, "Mine?");
  await expectTurn(window, "done");
  await expect.poll(() => titles(page)).toEqual(["Mine?"]);
  await window.close();
  await signOutViaMenu(page);
  await signInAs(page, "Anna Nowak");
  await page.goto(HOME);
  const annas = await openChat(page);
  await expect(chat(annas)).toHaveAttribute("data-chat-person", SEED_IDS.userAnna);
  await openList(annas);
  await expect(panel(annas)).toContainText("No conversations kept.");
  await annas.close();
  await signInAs(page, "Łukasz");
  await page.goto(HOME);
  const again = await openChat(page);
  await expectState(again, "no-key");
  await openList(again);
  await rows(again).click();
  await expect(again.getByTestId("text-chat-answer")).toHaveText("One.");
  await expect(again.getByTestId("input-chat-question")).toHaveCount(0);
  await connect(again);
  await expect(again.getByTestId("input-chat-question")).toBeVisible();
  await expect(again.getByTestId("text-chat-answer")).toHaveText("One.");
});

test("S70-05: a browser that keeps nothing says so, and the conversation goes on", async ({ page, context }) => {
  await context.addInitScript(() => Object.defineProperty(window, "indexedDB", { get: () => undefined }));
  await stubProvider(context, { blocks: [{ text: "One." }] });
  const window = await talkBeside(page);
  await ask(window, "Kept?");
  await expectTurn(window, "done");
  await expect(window.getByTestId("text-chat-not-kept")).toHaveText("This browser keeps nothing here, for example in a private window. The conversation ends with this window.");
});

test("S70-05: «Copy» and «Copy as Markdown» write each element's id behind its name", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const customer = await entityId("Customer");
  await stubProvider(context, { blocks: [{ tool: "get_element", input: { element_id: customer } }] }, { blocks: [{ text: `| Element | Change |\n|---|---|\n| [x](im:${customer}) | a definition<br>and <br onclick="alert(1)"> |` }] });
  const window = await talkBeside(page);
  await ask(window, "Prepare a list");
  await expectTurn(window, "done");
  const answer = window.getByTestId("text-chat-answer");
  await expect(answer).not.toContainText(customer);
  // a plain <br> is a line break in the cell; one with anything in it stays text
  await expect(answer.locator("td br")).toHaveCount(1);
  await expect(answer.getByRole("cell").nth(1)).toHaveText('a definitionand <br onclick="alert(1)">');
  const copied = () => window.evaluate(async () => (await navigator.clipboard.readText()).replaceAll("\r\n", "\n"));
  const table = `| Element | Change |\n| --- | --- |\n| Customer (id ${customer}) | a definition<br>and \\<br onclick="alert(1)"> |`;
  await window.getByTestId("button-chat-copy").click();
  await expect(window.getByTestId("button-chat-copy")).toHaveText("Copied");
  expect(await copied()).toBe(table);
  await expect(window.getByTestId("button-chat-copy")).toHaveText("Copy");
  await window.getByTestId("button-chat-copy-all").click();
  await expect(window.getByTestId("button-chat-copy-all")).toHaveText("Copied");
  expect(await copied()).toBe(`## Prepare a list\n\nAbout: Whole model\n\n${table}\n`);
});
