// S49-03 (slice 49, the left panel; AC-3, T4): the tabs fill the panel's width in one row; at the panel's minimum width
// the last ones go into "More ▾" and the chosen tab always stays in the row; the chosen tab is remembered by the browser;
// one toggle folds every group and then reads "Open all groups"; Alt+click on a head folds or opens every group, as its
// tooltip says. Slice 15a's fixtures: the Sales star, so the Cube tab is there.
import { test, expect } from "../slice-15a/fixtures";
import { signInAs } from "../slice-00/helpers";
import { openCanvas } from "../slice-01a/helpers";
import { SEED_IDS } from "../../src/data/local/seed";

const narrow = (width: number) => ({ name: `im-panels.${SEED_IDS.userLukasz}`, value: `l1.r1.${width}.340` });
const rowTabs = (page: import("@playwright/test").Page) => page.getByTestId("tabs-left").getByRole("tab");

test("S49-03: the tabs in one row, the rest in More, the chosen one kept and remembered", async ({ page, baseURL }) => {
  await page.context().addCookies([{ ...narrow(520), url: `${baseURL}/` }]);
  await signInAs(page, "Łukasz");
  await openCanvas(page);
  // at the widest panel all four stand in the row, no More
  await expect(rowTabs(page)).toHaveText(["Model", "Sources", "Requirements", "Cube"]);
  await expect(page.getByTestId("button-tabs-more")).toHaveCount(0);

  // at the narrowest the last ones are in More; choosing one from it puts it in the row
  await page.context().addCookies([{ ...narrow(200), url: `${baseURL}/` }]);
  await page.reload();
  await expect(page.getByTestId("button-tabs-more")).toBeVisible();
  const inRow = await rowTabs(page).allTextContents();
  expect(inRow.length).toBeLessThan(4);
  expect(inRow[0]).toBe("Model");
  await page.getByTestId("button-tabs-more").click();
  await page.getByTestId("menu-item-tab-cube").click();
  await expect(page.getByTestId("tab-cube")).toHaveAttribute("aria-selected", "true");
  await expect(rowTabs(page)).toContainText(["Cube"]);

  // the keyboard: ← moves to the tab before it in the row and chooses it
  await page.getByTestId("tab-cube").focus();
  await page.keyboard.press("Home");
  await expect(page.getByTestId("tab-model")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("tab-model")).toBeFocused();

  // remembered by this browser: after a reload the chosen tab is still chosen
  await page.getByTestId("button-tabs-more").click();
  await page.getByTestId("menu-item-tab-requirements").click();
  await expect(page.getByTestId("tab-requirements")).toHaveAttribute("aria-selected", "true");
  await page.reload();
  await expect(page.getByTestId("tab-requirements")).toHaveAttribute("aria-selected", "true");
});

test("S49-03: one toggle folds every group and opens them; Alt+click on a head does the same, as its tooltip says", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openCanvas(page);
  await page.getByTestId("tab-model").click();
  const heads = page.getByTestId("tree-concept-head");
  const toggle = page.getByTestId("button-fold-all");
  const n = await heads.count();
  expect(n).toBeGreaterThan(1);
  await expect(heads.first()).toHaveAttribute("title", /Fold .+\. Alt\+click: all groups\.$/);

  await expect(toggle).toHaveAttribute("aria-label", "Fold all groups");
  await toggle.click();
  for (let i = 0; i < n; i++) await expect(heads.nth(i)).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toHaveAttribute("aria-label", "Open all groups");
  await toggle.click();
  for (let i = 0; i < n; i++) await expect(heads.nth(i)).toHaveAttribute("aria-expanded", "true");

  // Alt+click on an open head folds every group; on a folded head opens them all
  await heads.first().click({ modifiers: ["Alt"] });
  for (let i = 0; i < n; i++) await expect(heads.nth(i)).toHaveAttribute("aria-expanded", "false");
  await expect(heads.first()).toHaveAttribute("title", /Open .+\. Alt\+click: all groups\.$/);
  await heads.nth(1).click({ modifiers: ["Alt"] });
  for (let i = 0; i < n; i++) await expect(heads.nth(i)).toHaveAttribute("aria-expanded", "true");
  // a plain click folds its own group only
  await heads.first().click();
  await expect(heads.first()).toHaveAttribute("aria-expanded", "false");
  await expect(heads.nth(1)).toHaveAttribute("aria-expanded", "true");
});
