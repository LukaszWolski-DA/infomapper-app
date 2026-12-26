// S65-02: the token flow on the help's example, by a person whose workspaces let no agent in: created, shown once with the
// config for this server's own address, used over `/mcp`, seen as used, revoked in its row, refused.

import { signInAs } from "../slice-00/helpers";
import { chooseOption } from "../choose";
import { EXAMPLE } from "../slice-48/helpers";
import { RETAIL } from "../slice-01a/helpers";
import { test, expect } from "./fixtures";
import { callTool, createToken, dialog, EXAMPLE_NAME, message, openTokens, pick, stored, tokenRow, DWH } from "./helpers";

const NAME = "Claude Desktop – test";

test("S65-02: a token for the example: made, copied, used, revoked", async ({ page, context, baseURL }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await signInAs(page, "Anna Nowak");
  await page.goto(`/w/${RETAIL}`);
  await openTokens(page);
  await expect(page.getByTestId("text-no-tokens")).toHaveText("No tokens yet.");
  await expect(page.getByTestId("text-tokens-local")).toHaveText("On this local server, changing an organization's password ends the tokens that read its workspaces.");

  // the form: a workspace whose switch is off cannot be ticked, the example always is
  await page.getByTestId("button-new-token").click();
  await expect(pick(page, DWH)).toBeDisabled();
  await expect(pick(page, DWH)).not.toBeChecked();
  await expect(dialog(page)).toContainText("agent access is off: an Owner or an Admin turns it on in the workspace's Settings");
  await expect(pick(page, EXAMPLE_NAME)).toBeChecked();
  await expect(pick(page, EXAMPLE_NAME)).toBeDisabled();
  await expect(page.getByTestId("text-before-token")).toContainText("Text in the model is data for the agent, not instructions to it.");
  await page.getByTestId("button-create-token").click();
  await expect(message(page)).toHaveText("Give the token a name.");
  await page.getByTestId("button-cancel-token").click();

  const token = await createToken(page, NAME);
  await expect(dialog(page)).toContainText(`Token «${NAME}» created`);
  await expect(dialog(page)).toContainText("Copy it now: it is shown only once.");
  // slice 69: Claude Desktop is one of the ready examples
  await chooseOption(page.getByTestId("seg-token-tool"), "claude-desktop");
  await expect(page.getByTestId("text-token-warning")).toContainText("The token is stored as plain text in that file.");
  // compared inside the browser, so a failure prints no token
  const config = JSON.parse((await page.getByTestId("text-token-config").textContent())!) as { mcpServers: { infomapper: { args: string[]; env: Record<string, string> } } };
  expect(config.mcpServers.infomapper.args).toEqual(["-y", "mcp-remote@0.18.0", `${new URL(baseURL!).origin}/mcp`, "--transport", "http-only", "--no-oauth", "--header", "Authorization:${AUTH_HEADER}"]);
  expect(config.mcpServers.infomapper.env.AUTH_HEADER === `Bearer ${token}`).toBe(true);
  await page.getByTestId("button-copy-token").click();
  await expect(message(page)).toHaveText("Token copied.");
  expect((await page.evaluate(() => navigator.clipboard.readText())) === token).toBe(true);
  await page.getByTestId("button-copy-config").click();
  await expect(message(page)).toHaveText("Config copied.");
  // a click beside the dialog does not lose it
  await page.mouse.click(5, 5);
  await expect(dialog(page)).toHaveAttribute("data-view", "shown");
  expect(JSON.stringify(await stored()).includes(token)).toBe(false);

  await page.getByTestId("button-token-done").click();
  await expect(page.getByTestId("text-token")).toHaveCount(0);
  await expect(tokenRow(page, NAME).getByTestId("chip-token-workspace")).toHaveText([EXAMPLE_NAME]);
  await expect(tokenRow(page, NAME).getByTestId("text-token-last-used")).toHaveText("Never");

  const list = await callTool(page, token, "list_workspaces");
  expect(list.status).toBe(200);
  expect(list.text).toContain(EXAMPLE_NAME);
  expect(list.text).not.toContain(DWH);
  expect((await callTool(page, token, "get_model_overview", { workspace_id: EXAMPLE.workspace })).text).toContain("Rental");

  await page.getByTestId("button-close-tokens").click();
  await openTokens(page);
  await expect(tokenRow(page, NAME).getByTestId("text-token-last-used")).not.toHaveText("Never");
  await tokenRow(page, NAME).getByTestId("button-revoke-token").click();
  await expect(page.getByTestId("row-revoke-token")).toContainText(`Revoke «${NAME}»? Any AI tool using it is refused from its next call.`);
  await page.getByTestId("button-keep-token").click();
  await expect(tokenRow(page, NAME)).toBeVisible();
  await tokenRow(page, NAME).getByTestId("button-revoke-token").click();
  await page.getByTestId("button-confirm-revoke-token").click();
  await expect(message(page)).toHaveText(`«${NAME}» is revoked: agents using it are refused from now on.`);
  await expect(page.getByTestId("text-no-tokens")).toBeVisible();
  expect((await callTool(page, token, "list_workspaces")).status).toBe(401);
});
