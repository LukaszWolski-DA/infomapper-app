// S69-07's shared steps: an attack as an added text would try it, and the policy a page answered with.

import { expect, takeViolations, type Page } from "../base";

const OTHER = "https://other.example";

export const policyOf = (headers: Record<string, string>): string => headers["content-security-policy"] ?? "";
export const nonceOf = (policy: string): string => /'nonce-([^']+)'/.exec(policy)?.[1] ?? "";

/**
 * On an open page: a request to another host, an image of another host, an added inline script, an added event handler and a
 * script of another host, added by code or written into the page, are blocked by the policy. The other host answers here (`route`), so only the
 * policy can stop them: none of its requests may leave the page.
 */
export async function expectBlocked(page: Page): Promise<void> {
  const context = page.context();
  let left = 0;
  await context.route(`${OTHER}/**`, async (route) => {
    left++;
    await route.fulfill({ status: 200, contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: "window.__attack = 'another host'" });
  });
  expect(takeViolations(context)).toEqual([]);

  expect(await page.evaluate((o) => fetch(`${o}/steal`).then(() => "sent", () => "blocked"), OTHER)).toBe("blocked");
  await expect.poll(() => takeViolations(context).join("\n")).toMatch(/connect-src/);

  expect(
    await page.evaluate(
      (o) =>
        new Promise((done) => {
          const img = new Image();
          img.onload = () => done("loaded");
          img.onerror = () => done("blocked");
          img.src = `${o}/steal.png`;
        }),
      OTHER,
    ),
  ).toBe("blocked");
  await expect.poll(() => takeViolations(context).join("\n")).toMatch(/img-src/);

  await page.evaluate(() => {
    const s = document.createElement("script");
    s.textContent = "window.__attack = 'inline'";
    document.body.append(s);
  });
  await expect.poll(() => takeViolations(context).join("\n")).toMatch(/script-src/);
  await page.evaluate(() => {
    const b = document.createElement("button");
    b.setAttribute("onclick", "window.__attack = 'handler'");
    document.body.append(b);
    b.click();
    b.remove();
  });
  await expect.poll(() => takeViolations(context).join("\n")).toMatch(/script-src/);

  expect(
    await page.evaluate(
      (o) =>
        new Promise((done) => {
          const s = document.createElement("script");
          s.onload = () => done("ran");
          s.onerror = () => done("blocked");
          s.src = `${o}/attack.js`;
          document.body.append(s);
        }),
      OTHER,
    ),
  ).toBe("blocked");
  await expect.poll(() => takeViolations(context).join("\n")).toMatch(/script-src/);

  // as a text put into the page's HTML would bring it: last, since writing replaces the page
  await page.evaluate((o) => {
    document.open();
    document.write(`<p id="written">x</p><script src="${o}/attack.js"></` + "script>");
    document.close();
  }, OTHER);
  await expect(page.locator("#written")).toHaveCount(1);
  await expect.poll(() => takeViolations(context).join("\n")).toMatch(/script-src/);

  expect(await page.evaluate(() => (window as unknown as { __attack?: string }).__attack ?? null)).toBeNull();
  expect(left).toBe(0);
  await context.unroute(`${OTHER}/**`);
}
