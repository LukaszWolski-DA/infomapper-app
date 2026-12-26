// Slice 70's pictures for Łukasz, made in every full run on the demo: the chat's first screen, the key's dialog, agent access
// turned off, and the top bar at 1,280 px with «Ask the agent»; light and dark, the first screen also narrow. No key is typed.

import { expect, test, type Page } from "./fixtures";
import { expectState, HOME, openChat, openSettings, signInAs, turnOn } from "./helpers";

for (const theme of ["light", "dark"] as const)
  test(`S70: pictures of the chat's window, ${theme}`, async ({ page, context, baseURL }, info) => {
    await context.addCookies([{ name: "im-theme", value: theme, url: baseURL! }]);
    const shot = async (of: Page, name: string, clip?: { x: number; y: number; width: number; height: number }) => {
      const path = info.outputPath(`${name}-${theme}.png`);
      await of.screenshot({ path, clip });
      await info.attach(`${name}-${theme}`, { path, contentType: "image/png" });
    };
    await page.setViewportSize({ width: 1280, height: 770 });
    await signInAs(page, "Łukasz");
    await page.goto(HOME);
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await expect(page.getByTestId("button-ask-agent")).toBeVisible();
    await shot(page, "4-top-bar", { x: 0, y: 0, width: 1280, height: 160 });

    const window = await openChat(page);
    await window.setViewportSize({ width: 560, height: 860 });
    await expectState(window, "off");
    await shot(window, "3-access-off");
    await openSettings(page);
    await turnOn(page);
    await expectState(window, "no-key");
    await shot(window, "1-first-screen");
    await window.getByTestId("button-chat-connect").click();
    await expect(window.getByTestId("dialog-chat-key")).toBeVisible();
    await window.getByTestId("dialog-chat-key").evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    await shot(window, "2-key-dialog");
    await window.getByTestId("button-chat-key-cancel").click();
    await window.setViewportSize({ width: 390, height: 700 });
    await shot(window, "5-narrow");
  });
