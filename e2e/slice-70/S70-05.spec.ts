// S70-05 (AC-7, AC-8), as far as it belongs to step 3: «Stop», an answer that breaks off, and the problems with their next
// step; the question is never lost. Every refusal's kind is `src/domain/chat/problems.test.ts`, the limits
// `conversation.test.ts`.

import { expect, test, type Page } from "./fixtures";
import { ask, chat, connect, expectState, expectTurn, openChat, SEED_IDS, signInAs, talkBeside, turn } from "./helpers";
import { stubProvider, streamInPage } from "./provider";

const problem = (window: Page) => turn(window).getByTestId("box-chat-problem");
const step = (window: Page) => problem(window).getByTestId("button-chat-problem");
const Q = "What feeds the price?";

test("S70-05: «Stop» keeps what had arrived, marked, and the next question goes on from it", async ({ page, context }) => {
  const provider = await stubProvider(context, { blocks: [{ text: "Yes." }] });
  const window = await talkBeside(page);
  await streamInPage(window, "The price comes from");
  await ask(window, Q);
  await expect(window.getByTestId("text-chat-answer")).toHaveText("The price comes from");
  await window.getByTestId("button-chat-stop").click();
  await expectTurn(window, "stopped");
  await expect(window.getByTestId("text-chat-ended")).toHaveText("You stopped this answer.");
  await expect(window.getByTestId("text-chat-answer")).toHaveText("The price comes from");
  await ask(window, "Go on.");
  await expect(turn(window).getByTestId("text-chat-answer")).toHaveText("Yes.");
  expect(provider.sent[0]!.messages.map((m) => m.role)).toEqual(["user", "assistant", "user"]);
  expect(JSON.stringify(provider.sent[0]!.messages[1])).toContain("The price comes from");
});

test("S70-05: an answer that breaks off says so with its problem, and «Try again» asks the same", async ({ page, context }) => {
  const provider = await stubProvider(context, "no line", { blocks: [{ text: "From booking." }] });
  const window = await talkBeside(page);
  await streamInPage(window, "The price", "breaks");
  await ask(window, Q);
  await expectTurn(window, "broken");
  await expect(window.getByTestId("text-chat-ended")).toHaveText("The answer broke off here.");
  await expect(problem(window)).toContainText("No answer from the provider");
  await step(window).click();
  await expect(window.getByTestId("turn-chat")).toHaveCount(2);
  await expect(problem(window)).toContainText("Your question is kept.");
  await expect(turn(window).getByTestId("text-chat-ended")).toHaveCount(0);
  await step(window).click();
  await expect(turn(window).getByTestId("text-chat-answer")).toHaveText("From booking.");
  // the half answer stays above; the question is there once more, and was sent once
  await expect(window.getByTestId("text-chat-question")).toHaveText([Q, Q]);
  expect(provider.sent.at(-1)!.messages).toHaveLength(1);
});

test("S70-05: a wrong key: change it, and the same question goes on", async ({ page, context }) => {
  await stubProvider(context, { status: 401, type: "authentication_error" }, { blocks: [{ text: "Now it works." }] });
  const window = await talkBeside(page);
  await ask(window, Q);
  await expect(problem(window)).toContainText("The provider does not accept this key");
  await expect(problem(window).getByTestId("button-chat-again")).toHaveCount(0);
  await expect(step(window)).toHaveText("Change the key");
  await step(window).click();
  await window.getByTestId("check-chat-consent").check();
  await window.getByTestId("button-chat-key-save").click();
  await expect(window.getByTestId("text-chat-question")).toHaveText(Q);
  await problem(window).getByTestId("button-chat-again").click();
  await expect(turn(window).getByTestId("text-chat-answer")).toHaveText("Now it works.");
});

test("S70-05: no resources leads to the provider; a declined question goes back to the field; no room starts a new conversation", async ({ page, context }) => {
  await stubProvider(context, { status: 402, type: "billing_error" }, { blocks: [], stop: "refusal" }, { blocks: [], stop: "model_context_window_exceeded" });
  const window = await talkBeside(page);
  await ask(window, Q);
  await expect(problem(window)).toContainText("The provider has no resources left for this key");
  await expect(step(window)).toHaveAttribute("href", /^https:\/\/platform\.claude\.com\//);
  await problem(window).getByTestId("button-chat-again").click();
  await expect(problem(window)).toContainText("The provider declined this question");
  await step(window).click();
  await expect(window.getByTestId("turn-chat")).toHaveCount(0);
  await expect(window.getByTestId("input-chat-question")).toHaveValue(Q);
  await window.getByTestId("button-chat-send").click();
  await expect(problem(window)).toContainText("This conversation is too long for the model");
  await step(window).click();
  await expect(window.getByTestId("turn-chat")).toHaveCount(0);
  await expect(window.getByTestId("input-chat-question")).toHaveValue(Q);
});

const READS = { blocks: [{ tool: "get_model_overview", input: {} }] };

test("S70-05: signed out while it reads: the question waits; signed in again, it goes on", async ({ page, context }) => {
  await stubProvider(context, READS, READS, { blocks: [{ text: "A model." }] });
  const window = await talkBeside(page);
  await context.clearCookies();
  await ask(window, Q);
  await expect(problem(window)).toContainText("You are signed out of InfoMapper");
  await signInAs(page, "Łukasz");
  await step(window).click();
  await expect(turn(window).getByTestId("text-chat-answer")).toHaveText("A model.");
});

test("S70-05: someone else is signed in: nothing of the first person's is shown any more", async ({ page, context }) => {
  await stubProvider(context, { blocks: [{ text: "A secret answer." }] }, READS);
  const window = await talkBeside(page);
  await ask(window, "A secret question");
  await expectTurn(window, "done");
  await context.clearCookies();
  await signInAs(page, "Anna Nowak");
  await ask(window, Q);
  await expectState(window, "other-person");
  await expect(chat(window)).toContainText("Someone else is signed in to InfoMapper now");
  await expect(chat(window)).not.toContainText("secret");
  expect(await chat(window).getAttribute("data-chat-person")).toBeNull();
  // the click closes the window it is in, sometimes before Playwright has told that it clicked
  const closed = window.waitForEvent("close");
  await window.getByTestId("button-chat-close").click().catch((e: Error) => {
    if (!/has been closed/.test(e.message)) throw e;
  });
  await closed;
  // the button opens Anna's own window
  const annas = await openChat(page);
  await expect(chat(annas)).toHaveAttribute("data-chat-person", SEED_IDS.userAnna);
  await expectState(annas, "no-key");
  await expect(annas.getByTestId("turn-chat")).toHaveCount(0);
});

test("S70-05: removing the key ends the answer and keeps the conversation", async ({ page }) => {
  const window = await talkBeside(page);
  await streamInPage(window, "The price comes from");
  await ask(window, Q);
  await expect(window.getByTestId("text-chat-answer")).toHaveText("The price comes from");
  await window.getByTestId("button-chat-settings").click();
  await window.getByTestId("button-chat-key-remove").click();
  await expectState(window, "no-key");
  await connect(window);
  await expectTurn(window, "stopped");
  await expect(window.getByTestId("text-chat-answer")).toHaveText("The price comes from");
});
