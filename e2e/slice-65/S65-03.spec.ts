// S65-03: a token of a workspace: its switch decides at every call; the box counts the tokens and lists the last five calls
// (who, tool, when; never what was asked); the list marks a workspace whose switch is off; a name is used once; an expired
// token is removed.

import { signInAs } from "../slice-00/helpers";
import { RETAIL } from "../slice-01a/helpers";
import { test, expect } from "./fixtures";
import { box, callTool, check, createToken, dialog, DWH, EXAMPLE_NAME, expireTokens, message, openSettings, openTokens, pick, tokenRow, turnOn } from "./helpers";

test("S65-03: the switch, the count and the last reads", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openSettings(page);
  await turnOn(page);
  await page.getByTestId("button-agent-tokens").click();
  await page.getByTestId("button-new-token").click();
  // the workspace of the page is ticked first
  await expect(pick(page, DWH)).toBeChecked();
  await expect(dialog(page)).toContainText(/Until \d{1,2} \w{3} \d{4}\. Then it stops working; make a new one\./);
  await page.getByTestId("button-tokens-back").click();
  const token = await createToken(page, "Laptop");
  await page.getByTestId("button-token-done").click();
  await expect(tokenRow(page, "Laptop").getByTestId("chip-token-workspace")).toHaveText([DWH, EXAMPLE_NAME]);

  // a second one of the same name, in any case, is refused inside the dialog; the form keeps what was typed
  await page.getByTestId("button-new-token").click();
  await page.getByTestId("input-token-name").fill("laptop");
  await page.getByTestId("button-create-token").click();
  await expect(message(page)).toHaveText("You already have a token called «laptop». Choose another name.");
  await expect(page.getByTestId("input-token-name")).toHaveValue("laptop");
  await page.getByTestId("button-cancel-token").click();
  await page.getByTestId("button-close-tokens").click();
  await expect(page.getByTestId("text-agent-on")).toContainText("1 active token can read it.");

  for (let i = 0; i < 6; i++) expect((await callTool(page, token, "find_elements", { workspace_id: RETAIL, query: "customer" })).text).toContain("Customer");
  await callTool(page, token, "get_model_checks", { workspace_id: RETAIL });
  await openSettings(page);
  const reads = page.getByTestId("row-agent-read");
  await expect(reads).toHaveCount(5);
  await expect(reads.first()).toContainText("Łukasz");
  await expect(reads.first()).toContainText("get_model_checks");
  await expect(reads.last()).toContainText("find_elements");

  // off: the token stops at once and stays in the list, marked
  await check(page).click();
  await expect(box(page)).toHaveAttribute("data-on", "false");
  await expect(page.getByTestId("text-agent-off")).toHaveText("Off: neither the chat nor any token reaches this workspace. 1 token lists it and starts working when it is turned on.");
  expect((await callTool(page, token, "list_workspaces")).text).not.toContain(DWH);
  await openTokens(page);
  await expect(tokenRow(page, "Laptop").getByTestId("chip-token-workspace")).toHaveText([`${DWH} · off`, EXAMPLE_NAME]);
});

test("S65-03: an expired token is refused, and removed from the list", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(`/w/${RETAIL}`);
  await openTokens(page);
  const token = await createToken(page, "Old one");
  await expireTokens();
  expect((await callTool(page, token, "list_workspaces")).status).toBe(401);
  await page.getByTestId("button-token-done").click();
  await page.getByTestId("button-close-tokens").click();
  await openTokens(page);
  await expect(tokenRow(page, "Old one")).toHaveAttribute("data-expired", "true");
  await expect(tokenRow(page, "Old one")).toContainText("Expired");
  await expect(tokenRow(page, "Old one").getByTestId("button-revoke-token")).toHaveCount(0);
  await tokenRow(page, "Old one").getByTestId("button-remove-token").click();
  await expect(message(page)).toHaveText("«Old one» is removed.");
  await expect(page.getByTestId("text-no-tokens")).toBeVisible();
});
