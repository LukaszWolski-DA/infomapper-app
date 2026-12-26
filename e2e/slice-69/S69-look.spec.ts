// Slice 69's pictures for Łukasz, made in every full run (the part's artifact and the HTML report): the token dialog with a
// token for the help's example, «Any tool» and one ready example, light and dark. The token is replaced by a made-up text
// before each picture.

import { chooseOption } from "../choose";
import { signInAs } from "../slice-00/helpers";
import { exampleCanvasUrl } from "../slice-48/helpers";
import { createToken, dialog, openTokens } from "../slice-65/helpers";
import { expect, test } from "./fixtures";

const SHOWN = "made-up-token-for-the-picture-0123456789abc";

for (const theme of ["light", "dark"] as const)
  test(`S69: pictures of the token dialog, ${theme}`, async ({ page, context, baseURL }, info) => {
    await context.addCookies([{ name: "im-theme", value: theme, url: baseURL! }]);
    await page.setViewportSize({ width: 1440, height: 1000 });
    await signInAs(page, "Anna Nowak");
    await page.goto(exampleCanvasUrl("Learn: A Getting started", "Overview: logical model"));
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await openTokens(page);
    const token = await createToken(page, "My AI tool – laptop");
    const shot = async (name: string) => {
      const left = await dialog(page).evaluate(
        (el, [from, to]) => {
          const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          while (walk.nextNode()) walk.currentNode.nodeValue = walk.currentNode.nodeValue!.replaceAll(from!, to!);
          return el.textContent!.includes(from!);
        },
        [token, SHOWN],
      );
      expect(left).toBe(false);
      const path = info.outputPath(`${name}-${theme}.png`);
      await page.screenshot({ path });
      await info.attach(`${name}-${theme}`, { path, contentType: "image/png" });
    };
    await shot("1-any-tool");
    await chooseOption(page.getByTestId("seg-token-tool"), "claude-code");
    await expect(page.getByTestId("section-connect")).toHaveAttribute("data-tool", "claude-code");
    await shot("2-claude-code");
  });
