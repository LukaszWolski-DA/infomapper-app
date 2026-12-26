// S70-04 (AC-5), the tool route in a browser: a page of the app reads one workspace with the person's own session, and
// nobody else's page or person does. Every check in its order is `tests/agent-tool-route.test.ts`; what an answer shows comes
// with step 3.

import { expect, test } from "./fixtures";
import { askUrl, openChat, openSettings, RETAIL, SEED_IDS, signInAs, toolCall, turnOn } from "./helpers";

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
