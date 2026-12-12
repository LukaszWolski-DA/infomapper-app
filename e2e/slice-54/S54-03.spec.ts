// S54-03 (slice 54): every status shows its mark and its word (never colour alone); the content is the data file's
// (S54-01 and S54-02 compare every text with `PORTFOLIO`); a module's name opens its help topic in the help page.

import { expect, test } from "./fixtures";
import { column, flowCards, grantCatalogLicence, helpPage, landing, nextCards, PORTFOLIO, signInTo, STATUS_WORDS } from "./helpers";

test("S54-03: a status is a mark and a word: the legend, the next cards and the Next items", async ({ page }) => {
  await grantCatalogLicence();
  await signInTo(page, "Łukasz");
  await expect(landing(page)).toBeVisible();
  for (const s of ["live", "build", "designed", "idea"] as const) {
    const item = page.getByTestId("list-status-legend").locator("li").filter({ hasText: STATUS_WORDS[s] });
    await expect(item.getByTestId(`mark-status-${s}`)).toHaveAttribute("aria-hidden", "true");
  }
  for (const [i, n] of PORTFOLIO.next.entries()) {
    const card = nextCards(page).nth(i);
    await expect(card.getByTestId(`mark-status-${n.status}`)).toHaveCount(1);
    await expect(card).toContainText(STATUS_WORDS[n.status]);
  }
  // the marks differ by shape, not only by colour: Designed a ring, Idea a dashed ring
  const style = (s: string) => page.getByTestId(`mark-status-${s}`).first().evaluate((el) => [getComputedStyle(el).borderStyle, getComputedStyle(el).borderWidth]);
  expect(await style("designed")).toEqual(["solid", "2px"]);
  expect(await style("idea")).toEqual(["dashed", "2px"]);

  await page.goto("/infolabs");
  for (const c of PORTFOLIO.columns) {
    const items = column(page, c.key).getByTestId("list-portfolio-next").locator("li");
    for (const [i, n] of c.next.entries()) {
      await expect(items.nth(i).getByTestId(`mark-status-${n.status}`)).toHaveCount(1);
      await expect(items.nth(i)).toContainText(`· ${STATUS_WORDS[n.status].toLowerCase()}`);
    }
  }
});

test("S54-03: a module's name opens its help topic, in the flow and in the columns; Esc returns", async ({ page }) => {
  await grantCatalogLicence();
  await signInTo(page, "Łukasz");
  await expect(landing(page)).toBeVisible();
  for (const c of [...PORTFOLIO.flow, ...PORTFOLIO.outputs]) {
    await flowCards(page).filter({ hasText: c.title }).getByRole("button", { name: c.label }).click();
    await expect(helpPage(page)).toHaveAttribute("data-topic", c.help);
    await page.keyboard.press("Escape");
    await expect(helpPage(page)).toHaveCount(0);
  }
  await expect(landing(page)).toBeVisible();

  await page.goto("/infolabs");
  for (const c of PORTFOLIO.columns) {
    await column(page, c.key).locator("header").getByRole("button", { name: c.name }).click();
    await expect(helpPage(page)).toHaveAttribute("data-topic", c.help);
    await page.getByTestId("button-help-back").click();
    await expect(helpPage(page)).toHaveCount(0);
  }
  await expect(page).toHaveURL(/\/infolabs$/);
});
