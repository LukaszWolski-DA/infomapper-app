// Slice 65's steps: the Settings box and its confirm dialog, the tokens dialog, an agent's call to `/mcp` with a token as
// `mcp-remote` sends it, and the e2e file's tokens. No test prints a token.

import { readFile, writeFile } from "node:fs/promises";
import { expect, type Page } from "@playwright/test";
import { E2E_DB } from "../config";
import { RETAIL } from "../slice-01a/helpers";

export const SETTINGS = `/w/${RETAIL}?tab=settings`;
export const DWH = "Retail Co – DWH";
export const EXAMPLE_NAME = "Example – Bike rental";

export const box = (page: Page) => page.getByTestId("box-agent-access");
export const check = (page: Page) => page.getByTestId("checkbox-agent-access");
export const dialog = (page: Page) => page.getByTestId("dialog-access-tokens");
export const message = (page: Page) => page.getByTestId("message-access-tokens");
export const tokenRow = (page: Page, name: string) => dialog(page).locator(`[data-testid="row-token"][data-token="${name}"]`);
export const pick = (page: Page, workspace: string) => dialog(page).locator(`[data-testid="pick-token-workspace"][data-workspace="${workspace}"]`).getByRole("checkbox");

/** The Settings tab, its box able to answer a click (Back is enabled from the client only). */
export async function openSettings(page: Page) {
  await page.goto(SETTINGS);
  await expect(page.getByTestId("button-back")).toBeEnabled();
  await expect(box(page)).toBeVisible();
}

export async function turnOn(page: Page) {
  await check(page).click();
  await page.getByTestId("button-turn-on-agents").click();
  await expect(box(page)).toHaveAttribute("data-on", "true");
}

/** The person's menu → «Access tokens…», read. */
export async function openTokens(page: Page) {
  await page.getByTestId("indicator-user").click();
  await page.getByTestId("button-access-tokens").click();
  await expect(dialog(page)).toHaveAttribute("data-view", "list");
  await expect(page.getByTestId("button-new-token")).toBeEnabled();
}

/** From the list: a new token of this name with what is ticked; answers it as shown once. The dialog stays on that view. */
export async function createToken(page: Page, name: string): Promise<string> {
  await page.getByTestId("button-new-token").click();
  await page.getByTestId("input-token-name").fill(name);
  await page.getByTestId("button-create-token").click();
  await expect(dialog(page)).toHaveAttribute("data-view", "shown");
  return (await page.getByTestId("text-token").textContent())!.trim();
}

/** An agent's call of a tool: the HTTP status, and the answer's text. */
export async function callTool(page: Page, token: string, name: string, args: Record<string, unknown> = {}): Promise<{ status: number; text: string }> {
  const r = await page.request.post("/mcp", {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json, text/event-stream" },
    data: { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } },
  });
  return { status: r.status(), text: await r.text() };
}

type AgentRows = Record<"access_token" | "access_token_workspace" | "agent_read_workspace", Record<string, unknown>[] | undefined>;
export const stored = async (): Promise<AgentRows> => JSON.parse(await readFile(E2E_DB, "utf8")) as AgentRows;

/** Test data: every token expired a day ago. */
export async function expireTokens() {
  const db = await stored();
  for (const t of db.access_token ?? []) Object.assign(t, { created_at: new Date(Date.now() - 31 * 86_400_000).toISOString(), expires_at: new Date(Date.now() - 86_400_000).toISOString() });
  await writeFile(E2E_DB, JSON.stringify(db));
}
