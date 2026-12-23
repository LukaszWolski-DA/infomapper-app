// S54-02 (slice 54): "See everything InfoLabs does →" opens `/infolabs`: «← Start page», the title, the state line with
// the file's date, the legend, the five columns with Today and Next, and "Next across InfoLabs", with the PRD's content.

import { expect, test } from "./fixtures";
import { allApps, column, grantCatalogLicence, infolabs, landing, nextSuffix, PORTFOLIO, PORTFOLIO_TEXTS, signInTo, START_PAGE, STATUS_WORDS } from "./helpers";

test("S54-02: the page lists what each app does today and what comes next, and leads back to the start page", async ({ page }) => {
  await grantCatalogLicence();
  await signInTo(page, "Łukasz");
  await expect(landing(page)).toBeVisible();
  await page.getByTestId("button-see-everything").click();
  await expect(page).toHaveURL(/\/infolabs$/);
  const main = infolabs(page);
  await expect(main).toBeVisible();
  await expect(page.getByTestId("text-platform-title")).toHaveText("InfoLabs apps");
  await expect(main.locator("h1")).toHaveText("What InfoLabs does today, and what comes next");
  await expect(page.getByTestId("text-portfolio-state")).toHaveText(
    `State on ${PORTFOLIO.asOf}. “Today” is live and used on a real model; “next” is in build, designed or an idea in the backlog.`,
  );
  await expect(main.getByTestId("list-status-legend").first().locator("li")).toHaveText(["Live", "In build", "Designed", "Idea"]);

  for (const c of PORTFOLIO.columns) {
    const col = column(page, c.key);
    await expect(col.locator("header h2")).toHaveText(c.name);
    await expect(col.locator("header")).toContainText(c.tag);
    await expect(col.locator("h3")).toHaveText([PORTFOLIO_TEXTS.today, PORTFOLIO_TEXTS.next]);
    await expect(col.getByTestId("list-portfolio-today").locator("li")).toHaveText(c.today.map((t) => new RegExp(`^${escape(t)}`)));
    for (const li of await col.getByTestId("list-portfolio-today").locator("li").all()) await expect(li).toHaveAttribute("data-status", "live");
    await expect(col.getByTestId("list-portfolio-next").locator("li")).toHaveText(c.next.map((n) => `${n.text}${nextSuffix(n.status)}`));
  }
  // spot checks of the PRD's table
  await expect(column(page, "platform")).toContainText("Help, chapters A to L, with a live example");
  await expect(column(page, "platform")).not.toContainText("Help for people, roles and settings"); // slice 59: the help is complete
  await expect(column(page, "infocube")).toContainText("Bridges for many-to-many dimensions · idea");
  // slice 60 (D-S10): the canvas window is live
  await expect(column(page, "infomapper").getByTestId("list-portfolio-today")).toContainText("A canvas in its own window, for a second screen");
  await expect(column(page, "infomapper")).not.toContainText("A canvas in its own window · designed");

  const across = page.getByTestId("section-portfolio-across");
  await expect(across.locator("h2")).toHaveText("Next across InfoLabs");
  await expect(across.getByTestId("item-portfolio-across").locator("b")).toHaveText(PORTFOLIO.across.map((a) => `${a.title} · ${STATUS_WORDS[a.status].toLowerCase()}`));
  await expect(across).toContainText("Demo data only, for showing InfoLabs and for trying AI agents.");

  await page.getByTestId("button-start-page").click();
  await expect(landing(page)).toBeVisible();
  await page.goto("/infolabs");
  await expect(allApps(page)).toHaveAttribute("href", START_PAGE);
  await allApps(page).click();
  await expect(landing(page)).toBeVisible();
});

test("S54-02: the page needs a session and is everyone's, a person without any catalog too", async ({ page }) => {
  await page.goto("/infolabs");
  await expect(page).toHaveURL(/\/sign-in/);
  await signInTo(page, "Łukasz");
  await page.goto("/infolabs");
  await expect(infolabs(page)).toBeVisible();
  await expect(column(page, "infocatalog")).toBeVisible();
});

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
