// S54-04 (slice 54): at 390 px the flow stacks and nothing scrolls sideways; at 1,280 to 1,920 px the layout holds (the
// flow in one row, the columns side by side); no text under 12 px; chapter A's sentence and CLAUDE.md's paragraph are in.

import { readFile } from "node:fs/promises";
import { expect, test } from "./fixtures";
import { expectNoSidewaysScroll, flowCards, grantCatalogLicence, helpPage, landing, PORTFOLIO, signInTo, smallestText } from "./helpers";

type Box = { x: number; y: number; width: number; height: number };
async function boxes(page: import("@playwright/test").Page): Promise<[Box, Box, Box]> {
  const [a, b, c] = await Promise.all((await flowCards(page).all()).slice(0, 3).map((x) => x.boundingBox().then((r) => r!)));
  return [a!, b!, c!];
}

test("S54-04: at 390 px the flow stacks, its arrows down, and neither page scrolls sideways", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await grantCatalogLicence();
  await signInTo(page, "Łukasz");
  await expect(landing(page)).toBeVisible();
  const [a, b, c] = await boxes(page);
  expect(b.y).toBeGreaterThan(a.y + a.height);
  expect(c.y).toBeGreaterThan(b.y + b.height);
  expect(Math.abs(a.x - b.x)).toBeLessThan(1);
  const turned = await page.getByTestId("section-portfolio-flow").locator("svg").first().evaluate((el) => getComputedStyle(el).rotate);
  expect(turned).toBe("90deg");
  await expectNoSidewaysScroll(page);
  await page.goto("/infolabs");
  await expect(page.getByTestId("page-infolabs")).toBeVisible();
  await expectNoSidewaysScroll(page);
});

for (const width of [1280, 1920]) {
  test(`S54-04: at ${width} px the flow is one row and the five columns stand side by side`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await grantCatalogLicence();
    await signInTo(page, "Łukasz");
    await expect(landing(page)).toBeVisible();
    const [a, b, c] = await boxes(page);
    expect(b.x).toBeGreaterThan(a.x + a.width);
    expect(c.x).toBeGreaterThan(b.x + b.width);
    expect(Math.abs(a.y + a.height / 2 - (b.y + b.height / 2))).toBeLessThan(2);
    await expectNoSidewaysScroll(page);
    expect(await smallestText(page, "section-portfolio")).toBeGreaterThanOrEqual(12);

    await page.goto("/infolabs");
    const tops = await Promise.all(PORTFOLIO.columns.map((col) => page.getByTestId(`column-portfolio-${col.key}`).boundingBox().then((x) => x!.y)));
    expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(1);
    await expectNoSidewaysScroll(page);
    expect(await smallestText(page, "page-infolabs")).toBeGreaterThanOrEqual(12);
  });
}

test("S54-04: chapter A's Organizations and workspaces says what the start page shows; CLAUDE.md has the portfolio's rule", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await page.getByTestId("button-help").click();
  await expect(helpPage(page)).toHaveAttribute("data-topic", "a_orgs");
  await expect(page.getByTestId("help-article")).toContainText(
    "All apps in the top bar opens the start page, InfoLabs apps: under the two apps it shows how InfoLabs fits together and what comes next, and See everything InfoLabs does lists what each app does today.",
  );
  const claude = await readFile("CLAUDE.md", "utf8");
  expect(claude).toContain("**The portfolio goes with development**");
  expect(claude).toContain("(`src/domain/portfolio/portfolio.ts`) in the same PR");
});
