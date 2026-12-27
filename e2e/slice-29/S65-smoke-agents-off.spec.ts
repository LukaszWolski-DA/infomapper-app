// Slice 65's smoke on Postgres (A12): a server without `INFOMAPPER_AGENT_READ`, as online until Łukasz decides: no box in
// Settings, no «Access tokens…» in the person's menu, no help topic, and `/mcp` does not exist; since slice 70 no «Ask the
// agent» in the top bar, and neither its page nor its tool calls exist. It writes nothing. A
// server where the variable is on answers `/mcp` with 401: there the spec has nothing to check.

import { expect, test } from "../base";
import { PEOPLE, signIn, workspaceId } from "./helpers";

test("S65 smoke: without the variable nothing of the agents' access shows", async ({ page }) => {
  const door = await page.request.post("/mcp", { data: {}, maxRedirects: 0 });
  test.skip(door.status() === 401, "this server lets agents read");
  expect(door.status()).toBe(404);

  await signIn(page, PEOPLE.lukasz);
  await page.goto(`/w/${await workspaceId("Retail Co – DWH")}?tab=settings`);
  await expect(page.getByTestId("box-process")).toBeVisible();
  await expect(page.getByTestId("box-agent-access")).toHaveCount(0);
  await expect(page.getByTestId("button-back")).toBeEnabled();
  await expect(page.getByTestId("button-help")).toBeVisible();
  await expect(page.getByTestId("button-ask-agent")).toHaveCount(0);
  await page.getByTestId("indicator-user").click();
  await expect(page.getByTestId("button-sign-out")).toBeVisible();
  await expect(page.getByTestId("button-access-tokens")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByTestId("button-help").click();
  await expect(page.locator('[data-testid="help-topic"][data-topic="k_settings"]')).toBeVisible();
  for (const id of ["k_agent", "k_mcp"]) await expect(page.locator(`[data-testid="help-topic"][data-topic="${id}"]`)).toHaveCount(0);

  const chat = `/w/${await workspaceId("Retail Co – DWH")}`;
  expect((await page.request.post(`${chat}/agent-tool`, { data: {} })).status()).toBe(404);
  expect((await page.goto(`${chat}/ask`))!.status()).toBe(404);
  await expect(page.getByTestId("page-not-found")).toBeVisible();
});
