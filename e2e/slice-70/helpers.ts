// Slice 70's steps: the chat's window from the top bar, its key's dialog, what this browser keeps of it, and a tool call as
// the window's page sends it. The key is a made-up text, and nothing here reaches the provider.

import { expect, type BrowserContext, type Page } from "../base";
import { chooseOption } from "../choose";
import { hydrated } from "../slice-09/helpers";
import { RETAIL } from "../slice-01a/helpers";

export { RETAIL };
import { signInAs } from "../slice-00/helpers";
import { openSettings, turnOn } from "../slice-65/helpers";
export { SEED_IDS, signInAs, signOutViaMenu } from "../slice-00/helpers";
export { canvasUrl, loadModel } from "../slice-01a/helpers";
export { EXAMPLE } from "../slice-48/helpers";
export { check, openSettings, turnOn } from "../slice-65/helpers";

export const HOME = `/w/${RETAIL}`;
export const askUrl = (ws: string = RETAIL) => `/w/${ws}/ask`;
/** No key: a text with a key's beginning, to look for wherever it must not be. */
export const MADE_UP = "sk-ant-made-up-for-the-tests-0000";

export const chat = (page: Page) => page.getByTestId("page-agent");
export const expectState = (page: Page, state: string) => expect(chat(page)).toHaveAttribute("data-state", state);

/** «Ask the agent» in the top bar: the window it opens. */
export async function openChat(page: Page): Promise<Page> {
  await hydrated(page);
  const [popup] = await Promise.all([page.waitForEvent("popup"), page.getByTestId("button-ask-agent").click()]);
  await expect(chat(popup)).toBeVisible();
  return popup;
}

/** Connects the made-up key in an open chat window. */
export async function connect(window: Page, { remember = false, model }: { remember?: boolean; model?: string } = {}) {
  await window.getByTestId("button-chat-connect").click();
  await window.getByTestId("input-chat-key").fill(MADE_UP);
  if (remember) await window.getByTestId("check-chat-remember").check();
  if (model) await chooseOption(window.getByTestId("select-chat-model"), model);
  await window.getByTestId("check-chat-consent").check();
  await window.getByTestId("button-chat-key-save").click();
  await expectState(window, "ready");
}

/** Writes a question and sends it with Enter. */
export async function ask(window: Page, question: string) {
  await window.getByTestId("input-chat-question").fill(question);
  await window.getByTestId("input-chat-question").press("Enter");
}
/** The newest question with its answer. */
export const turn = (window: Page) => window.getByTestId("turn-chat").last();
export const expectTurn = (window: Page, state: string) => expect(turn(window)).toHaveAttribute("data-state", state);
/** Signs in, turns agent access on, opens `url` and the chat beside it, with the made-up key. */
export async function talkBeside(page: Page, url: string = HOME): Promise<Page> {
  await signInAs(page, "Łukasz");
  await openSettings(page);
  await turnOn(page);
  await page.goto(url);
  const window = await openChat(page);
  await connect(window);
  return window;
}

/** The keys this browser keeps for InfoMapper, whoever's: read past the app, without making its database. */
export const keptKeys = (page: Page): Promise<{ person: string; key: string }[]> =>
  page.evaluate(async () => {
    if (!(await indexedDB.databases()).some((d) => d.name === "infomapper-chat")) return [];
    return new Promise<{ person: string; key: string }[]>((resolve, reject) => {
      const open = indexedDB.open("infomapper-chat");
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const all = open.result.transaction("keys").objectStore("keys").getAll();
        all.onsuccess = () => {
          open.result.close();
          resolve(all.result as { person: string; key: string }[]);
        };
        all.onerror = () => reject(all.error);
      };
    });
  });

/** From now on, the requests of every page whose address, headers or body hold the made-up key. */
export function watchForKey(context: BrowserContext): string[] {
  const found: string[] = [];
  context.on("request", (r) => {
    if ([r.url(), r.postData() ?? "", JSON.stringify(r.headers())].some((t) => t.includes(MADE_UP))) found.push(`${r.method()} ${new URL(r.url()).pathname}`);
  });
  return found;
}

/** A tool call sent from a page of the app, as the chat's window sends it. */
export const toolCall = (page: Page, body: { person: string; tool: string; input?: Record<string, unknown> }, ws: string = RETAIL): Promise<{ status: number; body: Record<string, unknown> | null }> =>
  page.evaluate(
    async ([url, sent]) => {
      const r = await fetch(url!, { method: "POST", headers: { "Content-Type": "application/json" }, body: sent });
      const text = await r.text();
      return { status: r.status, body: text ? (JSON.parse(text) as Record<string, unknown>) : null };
    },
    [`/w/${ws}/agent-tool`, JSON.stringify(body)],
  );
