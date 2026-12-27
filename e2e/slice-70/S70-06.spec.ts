// S70-06 (AD-55 as proposed): the chat's page may reach the AI provider's address and no other; every other page may not reach
// it; and there is no way from the chat's document into the app without a full load, which brings that page's own policy. The
// provider is answered here (`route`): nothing leaves the machine.

import { takeViolations } from "../base";
import { expectBlocked } from "../slice-69/policy";
import { canvasUrl } from "../slice-60/helpers";
import { expect, test, type Page } from "./fixtures";
import { askUrl, expectState, HOME, openSettings, signInAs, turnOn } from "./helpers";

const PROVIDER = "https://api.anthropic.com";
const reach = (page: Page, url: string) => page.evaluate((u) => fetch(u).then((r) => r.text(), () => "blocked"), url);

test("S70-06: the chat's page reaches the provider and nothing else; the other pages do not reach it", async ({ page, context }) => {
  let asked = 0;
  await context.route(`${PROVIDER}/**`, async (route) => {
    asked++;
    await route.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" }, body: "the stub" });
  });
  await signInAs(page, "Łukasz");
  await openSettings(page);
  await turnOn(page);
  for (const url of [HOME, canvasUrl(), "/infolabs"]) {
    await page.goto(url);
    expect(await reach(page, `${PROVIDER}/v1/messages`), url).toBe("blocked");
    await expect.poll(() => takeViolations(context).join("\n"), { message: url }).toMatch(/connect-src/);
  }
  expect(asked).toBe(0);

  await page.goto(askUrl());
  await expectState(page, "no-key");
  expect(await reach(page, `${PROVIDER}/v1/messages`)).toBe("the stub");
  expect(asked).toBe(1);
  expect(await reach(page, "https://elsewhere.anthropic.com/v1/messages")).toBe("blocked");
  await expect.poll(() => takeViolations(context).join("\n")).toMatch(/connect-src/);
  await expectBlocked(page);
});

test("S70-06: the chat's «not found» leads into the app by a full load, with the app's own policy", async ({ page, context }) => {
  await signInAs(page, "Łukasz");
  await page.goto(askUrl("01a1d000-0000-7000-8000-000000000001"));
  await expect(page.getByTestId("page-not-found")).toBeVisible();
  await page.evaluate(() => void ((window as unknown as { __same?: true }).__same = true));
  await page.getByTestId("link-start-page").click();
  await expect(page.getByTestId("bar-top")).toBeVisible();
  expect(await page.evaluate(() => "__same" in window)).toBe(false);
  expect(await reach(page, `${PROVIDER}/v1/messages`)).toBe("blocked");
  await expect.poll(() => takeViolations(context).join("\n")).toMatch(/connect-src/);
});
