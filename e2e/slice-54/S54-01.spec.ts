// S54-01 (slice 54): under the InfoMapper and InfoCatalog tiles the start page shows "How InfoLabs fits together" (the
// flow and the platform band) and "What comes next" (four cards with status and the legend), with the PRD's words, in
// light and dark. D-P1 (b): sign-in keeps D-91's rule, and "All apps" brings everyone signed in to the start page;
// D-P2: the InfoCatalog tile greyed for a person who reads no catalog, saying why.

import { expect, test } from "./fixtures";
import {
  allApps,
  flow,
  flowCards,
  grantCatalogLicence,
  landing,
  nextCards,
  PORTFOLIO,
  PORTFOLIO_TEXTS,
  portfolio,
  RETAIL,
  START_PAGE,
  STATUS_WORDS,
  signInTo,
} from "./helpers";

test("S54-01: with the licence the start page shows the flow, the platform band and What comes next with the PRD's words", async ({ page }) => {
  await grantCatalogLicence();
  await signInTo(page, "Łukasz");
  await expect(landing(page)).toBeVisible();
  const section = portfolio(page);
  await expect(section).toBeVisible();
  // under the two tiles
  const [tiles, sectionBox] = await Promise.all([page.getByTestId("tile-infocatalog").boundingBox(), section.boundingBox()]);
  expect(sectionBox!.y).toBeGreaterThan(tiles!.y + tiles!.height);

  await expect(section.locator("h2")).toHaveText([PORTFOLIO_TEXTS.fitsTogether, PORTFOLIO_TEXTS.comesNext]);
  await expect(page.getByTestId("button-see-everything")).toHaveText("See everything InfoLabs does →");

  const cards = [...PORTFOLIO.flow, ...PORTFOLIO.outputs];
  await expect(flowCards(page)).toHaveCount(5);
  for (const [i, c] of cards.entries()) {
    const card = flowCards(page).nth(i);
    await expect(card.getByRole("button")).toHaveText(c.label);
    await expect(card.locator("b")).toHaveText(c.title);
    await expect(card).toContainText(c.text);
  }
  await expect(flow(page)).toContainText("import");
  await expect(flow(page)).toContainText("feeds");
  await expect(flowCards(page).nth(0)).toContainText("Tables, columns, keys and classifications, imported from a CSV standard, DDL or a catalog query.");

  const band = page.getByTestId("section-portfolio-platform");
  await expect(band).toContainText("InfoLabs platform · under every app");
  await expect(page.getByTestId("chip-portfolio-platform")).toHaveText([
    "Organizations and workspaces",
    "Five roles per workspace", // slice 59: guests from other organizations are under the platform's Next
    "Four-eyes approval",
    "Baselines and Compare",
    "Change log and undo",
    "Help with a live, read-only example",
    "A licence per app",
    "Light and dark",
  ]);

  await expect(section.getByTestId("list-status-legend").locator("li")).toHaveText(["Live", "In build", "Designed", "Idea"]);
  await expect(nextCards(page)).toHaveCount(4);
  for (const [i, n] of PORTFOLIO.next.entries()) {
    const card = nextCards(page).nth(i);
    await expect(card).toHaveAttribute("data-status", n.status);
    await expect(card.locator("span").first()).toHaveText(STATUS_WORDS[n.status]);
    await expect(card.locator("b")).toHaveText(n.title);
    await expect(card).toContainText(n.text);
  }
  // slice 62: the import is live; its card gave way to «Re-import a changed file» (Łukasz, D-S15)
  await expect(nextCards(page).nth(0)).toContainText("Idea");
  await expect(nextCards(page).nth(0).locator("b")).toHaveText("Re-import a changed file");
});

test("S54-01: the InfoMapper card in the accent with the accent's own text colour, in light and in dark", async ({ page }) => {
  await grantCatalogLicence();
  await signInTo(page, "Łukasz");
  const mapper = flowCards(page).filter({ hasText: "Model and map" });
  const read = () =>
    mapper.evaluate((el) => {
      const root = getComputedStyle(document.documentElement);
      const probe = document.createElement("span");
      document.body.append(probe);
      probe.style.color = root.getPropertyValue("--im-on-accent");
      const onAccent = getComputedStyle(probe).color;
      probe.style.color = root.getPropertyValue("--im-logical");
      const accent = getComputedStyle(probe).color;
      probe.remove();
      const title = el.querySelector("b")!;
      return { bg: getComputedStyle(el).backgroundColor, title: getComputedStyle(title).color, onAccent, accent };
    });
  await page.emulateMedia({ colorScheme: "light" });
  const light = await read();
  expect(light.bg).toBe(light.accent);
  expect(light.title).toBe(light.onAccent);
  await page.emulateMedia({ colorScheme: "dark" });
  const dark = await read();
  expect(dark.bg).toBe(dark.accent);
  expect(dark.title).toBe(dark.onAccent);
  expect(dark.bg).not.toBe(light.bg);
  await expect(portfolio(page)).toBeVisible();
});

test("S54-01: without the licence sign-in goes to InfoMapper as before; All apps opens the start page with the tile greyed", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await expect(page.getByTestId("bar-top")).toBeVisible();
  await expect(page).toHaveURL(/\/w\/[0-9a-f-]+/);
  await page.goto(`/w/${RETAIL}`);
  await expect(allApps(page)).toBeVisible();
  await expect(allApps(page)).toHaveAttribute("href", START_PAGE);
  await allApps(page).click();
  await expect(landing(page)).toBeVisible();
  await expect(portfolio(page)).toBeVisible();
  const tile = page.getByTestId("tile-infocatalog");
  await expect(tile).toHaveAttribute("data-off", "true");
  await expect(page.getByTestId("tile-infocatalog-count")).toHaveText("InfoMate has no InfoCatalog licence.");
  await expect(page.getByTestId("button-open-infocatalog")).toBeDisabled();
  // the "?" still works without the licence (D-100)
  await expect(tile.getByRole("button", { name: "Help: InfoCatalog" })).toBeVisible();
  // Open InfoMapper as before
  await page.getByTestId("button-open-infomapper").click();
  await expect(page.getByTestId("bar-top")).toBeVisible();
});

test("S54-01: a guest of a licensed organization sees the tile greyed with the guests' line", async ({ page }) => {
  await grantCatalogLicence();
  // Kasia is a guest reader in InfoMate's Retail Co – DWH and a member of Retail Co, which has no licence
  await signInTo(page, "Kasia Zielińska");
  await page.goto(`/w/${RETAIL}`);
  await expect(page.getByTestId("bar-top")).toBeVisible();
  await allApps(page).click();
  await expect(landing(page)).toBeVisible();
  await expect(page.getByTestId("tile-infocatalog-count")).toHaveText("Guests of InfoMate do not use its InfoCatalog.");
  await expect(page.getByTestId("button-open-infocatalog")).toBeDisabled();
  await expect(portfolio(page)).toBeVisible();
});
