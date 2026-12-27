// S70-04 (AC-5), the tool route in a browser: a page of the app reads one workspace with the person's own session, and
// nobody else's page or person does. Every check in its order is `tests/agent-tool-route.test.ts`. And an answer as the window draws it.

import { expect, test } from "./fixtures";
import { holdNext, stubProvider } from "./provider";
import { ask, askUrl, canvasUrl, expectTurn, loadModel, openChat, openSettings, RETAIL, SEED_IDS, signInAs, talkBeside, toolCall, turn, turnOn } from "./helpers";

const overview = { person: SEED_IDS.userLukasz, tool: "get_model_overview" };

test("S70-04: the window reads its own workspace, and nothing else", async ({ page, context }) => {
  await signInAs(page, "Łukasz");
  await openSettings(page);
  await turnOn(page);
  const window = await openChat(page);
  const read = await toolCall(window, overview);
  expect(read).toMatchObject({ status: 200, body: { ok: true } });
  expect(JSON.parse(read.body!.text as string)).toMatchObject({ workspace: { id: RETAIL } });

  // another workspace: by the address, where the switch is off or the person no member; by the input, never
  expect(await toolCall(window, overview, SEED_IDS.wsBankX)).toEqual({ status: 403, body: { denied: "off" } });
  expect(await toolCall(window, overview, "01a1d000-0000-7000-8000-000000000001")).toEqual({ status: 404, body: { denied: "missing" } });
  expect((await toolCall(window, { ...overview, input: { workspace_id: SEED_IDS.wsBankX } })).body).toMatchObject({ ok: false });

  // no page of the app sent it: refused before the session is read
  expect((await page.request.post(`/w/${RETAIL}/agent-tool`, { data: overview })).status()).toBe(403);
  expect((await page.request.post(`/w/${RETAIL}/agent-tool`, { data: overview, headers: { origin: "https://other.example" } })).status()).toBe(403);
  expect((await page.request.get(`/w/${RETAIL}/agent-tool`)).status()).toBe(405);

  // someone else signs in: the window of Łukasz reads nothing more, with Anna's session neither
  await context.clearCookies();
  expect(await toolCall(window, overview)).toEqual({ status: 401, body: { denied: "signed_out" } });
  await signInAs(page, "Anna Nowak");
  expect(await toolCall(window, overview)).toEqual({ status: 401, body: { denied: "other_person" } });
});

test("S70-04: the Settings box says that the chat read, not what", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openSettings(page);
  await turnOn(page);
  await page.goto(askUrl());
  await toolCall(page, { ...overview, tool: "find_elements", input: { query: "a-secret-question" } });
  await openSettings(page);
  const reads = page.getByTestId("table-agent-reads");
  await expect(reads).toContainText("Chat in InfoMapper");
  await expect(reads).toContainText("find_elements");
  await expect(page.getByTestId("box-agent-access")).not.toContainText("a-secret-question");
});

const answerWith = (customer: string) => `**From the model:** [the client](im:${customer}) has a key. **Assumption:** it is stable.

| Name | Type |
|---|---|
| customer_id | integer |

- [nothing like it](im:01a1d000-0000-7000-8000-00000000dead)
- see [the manual](https://manual.example/page?a=1)

<img src="https://elsewhere.example/p.png" onerror="alert(1)">`;

test("S70-04: the agent reads, then answers: steps in words, both marks, a table, an element's own name, an outside link asked first", async ({ page, context }) => {
  const customer = (await loadModel()).entities.find((e) => e.name === "Customer")!.id;
  const provider = await stubProvider(
    context,
    { blocks: [{ thinking: true }, { tool: "find_elements", input: { query: "customer" } }, { tool: "get_lineage", input: { element_id: customer } }], input: 900, output: 100 },
    { blocks: [{ text: answerWith(customer) }], input: 200, cached: 900, output: 100 },
  );
  const window = await talkBeside(page, canvasUrl());
  const release = await holdNext(window);
  await ask(window, "What identifies it?");
  await expect(window.getByTestId("button-chat-steps")).toContainText("Reading the model…");
  await expect(window.getByTestId("button-chat-stop")).toBeVisible();
  await expect(window.getByTestId("input-chat-question")).toHaveValue("");
  release();
  await expectTurn(window, "done");
  const answer = window.getByTestId("text-chat-answer");
  await expect(answer.getByTestId("chip-chat-mark")).toHaveText(["From the model", "Assumption"]);
  await expect(answer.getByTestId("text-chat-element")).toHaveText(["Customer"]);
  await expect(answer.getByRole("columnheader")).toHaveText(["Name", "Type"]);
  await expect(answer.getByRole("listitem").first()).toHaveText("nothing like it");
  await expect(answer).toContainText('<img src="https://elsewhere.example/p.png" onerror="alert(1)">');
  await expect(answer.locator("img")).toHaveCount(0);

  await window.getByTestId("button-chat-steps").click();
  await expect(window.getByTestId("button-chat-steps")).toContainText("Read the model in 2 steps");
  await expect(window.getByTestId("list-chat-steps").getByRole("listitem")).toHaveText(["Searched for “customer”", "Read the lineage of Customer", "Rules used: InfoMapper"]);
  // the count says in its tooltip, and opened from the keyboard beside it, how much of it was only repeated
  const tokens = window.getByTestId("text-chat-tokens");
  const REPEATED = "900 of these were repeated from earlier steps, at a lower price.";
  await expect(tokens).toHaveText("2,200 tokens");
  await expect(tokens).toHaveAttribute("title", REPEATED);
  await expect(tokens).toHaveAttribute("aria-expanded", "false");
  await tokens.press("Enter");
  await expect(window.getByTestId("text-chat-repeated")).toHaveText(REPEATED);
  await tokens.press("Enter");
  await expect(window.getByTestId("text-chat-repeated")).toHaveCount(0);

  // an outside link: its whole address, and nothing opens before the person says so
  const link = answer.getByTestId("link-chat-outside");
  await expect(link).toHaveText("https://manual.example/page?a=1");
  await link.click();
  await expect(window.getByTestId("dialog-chat-outside")).toContainText("This opens manual.example, outside InfoMapper.");
  await window.getByRole("button", { name: "Cancel" }).click();
  await expect(window.getByTestId("dialog-chat-outside")).toHaveCount(0);

  // what was sent: the tools' answers as the server gave them, without the list for the window's links
  expect(provider.sent).toHaveLength(2);
  const { tools, messages } = provider.sent[1]!;
  expect(tools.map((t) => t.name)).not.toContain("list_workspaces");
  expect(messages.map((m) => m.role)).toEqual(["user", "assistant", "user"]);
  const [found] = messages[2]!.content as { content: string }[];
  expect(JSON.parse(found!.content)).toMatchObject({ workspace: { id: RETAIL }, elements: expect.any(Array) });

  // the next step of the work is one more question
  await provider.answer({ blocks: [{ text: "One change." }] });
  await turn(window).getByTestId("button-chat-change-list").click();
  await expect(turn(window).getByTestId("text-chat-question")).toHaveText("Prepare a change list for this.");
  await expect(turn(window).getByTestId("text-chat-answer")).toHaveText("One change.");
  expect(provider.sent[2]!.messages).toHaveLength(5);
  // the list itself does not offer it, the next answer does, and only the newest one; «New» empties the window
  await expect(turn(window).getByTestId("button-chat-copy")).toBeVisible();
  await expect(window.getByTestId("button-chat-change-list")).toHaveCount(0);
  await provider.answer({ blocks: [{ text: "Because it is stable." }] });
  await ask(window, "Why?");
  await expect(turn(window).getByTestId("text-chat-answer")).toHaveText("Because it is stable.");
  await expect(window.getByTestId("button-chat-change-list")).toHaveCount(1);
  await window.getByTestId("button-chat-new").click();
  await expect(window.getByTestId("turn-chat")).toHaveCount(0);
});
