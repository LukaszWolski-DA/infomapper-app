// S49-07 (slice 49, AC-7): the Baselines tab's "?" is a 16 px icon 4 px after "Baselines (n)", in a 24 px target.
import { test, expect } from "./fixtures";
import { signInAs } from "../slice-00/helpers";

test("S49-07: the Baselines tab's \"?\": a 16 px icon 4 px after the tab's text, a 24 px target", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const help = page.locator('[data-testid="button-help-term"][data-term="baselines"]');
  await expect(help).toBeVisible();
  const m = await page.evaluate(() => {
    const tab = document.querySelector<HTMLElement>('[data-testid="tab-baselines"]')!;
    const range = document.createRange();
    range.selectNodeContents(tab);
    const text = range.getBoundingClientRect();
    const button = document.querySelector<HTMLElement>('[data-testid="button-help-term"][data-term="baselines"]')!;
    const b = button.getBoundingClientRect();
    const icon = button.querySelector("svg")!.getBoundingClientRect();
    return { gap: icon.left - text.right, icon: [icon.width, icon.height], target: [b.width, b.height] };
  });
  expect(m.icon).toEqual([16, 16]);
  expect(m.target).toEqual([24, 24]);
  expect(Math.abs(m.gap - 4)).toBeLessThanOrEqual(1);
});
