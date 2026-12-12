// S48-02 (step 4b; AC-2 as amended after step 1): the "?" next to a module or a feature. A workspace's Settings: Data
// Vault 2.0 mode, InfoCube, InfoDocumenter, Four-eyes approval; the workspace home's Baselines tab; the InfoCatalog tile
// of the apps' page (only with its licence: no greyed tile, D-91). The pop-over of step 4a: the module's title, its
// definition and "See example →", which opens the module's help page; Esc or a click elsewhere closes it; it writes
// nothing. For every role that sees the place, and in the example's own workspace home.

import { RETAIL } from "../slice-01a/helpers";
import { signInAs } from "../slice-00/helpers";
import { grantCatalogLicence, signInTo } from "../slice-39/helpers";
import { SEED_IDS } from "../../src/data/local/seed";
import { helpTopic } from "../../src/domain/help/topics";
import type { HelpTermKey } from "../../src/domain/help/terms";
import { test, expect, type Page } from "./fixtures";
import { EXAMPLE, fileHash } from "./helpers";

const q = (page: Page, key: HelpTermKey) => page.locator(`[data-testid="button-help-term"][data-term="${key}"]`);
const popover = (page: Page) => page.getByTestId("popover-help-term");
const SETTINGS: readonly HelpTermKey[] = ["dataVault", "infoCube", "infoDocumenter", "fourEyes"];
const settingsOf = (ws: string) => `/w/${ws}?tab=settings`;

/** The pop-over of `key`'s "?": the module's title and definition; See example → opens its page with a module's sections. */
async function seeExample(page: Page, key: HelpTermKey, topic: string) {
  await q(page, key).click();
  const item = popover(page).getByTestId("help-term-topic");
  await expect(item).toHaveAttribute("data-topic", topic);
  await expect(item).toContainText(helpTopic(topic).title);
  await expect(item).toContainText(helpTopic(topic).short);
  await popover(page).getByTestId("button-help-term-see").click();
  await expect(popover(page)).toHaveCount(0);
  await expect(page.getByTestId("help-page")).toHaveAttribute("data-topic", topic);
  await expect(page.getByTestId("help-kicker")).toContainText("Module or feature");
  expect(await page.getByTestId("help-article").locator("h2").allTextContents()).toEqual(["What it is for", "How to use it", "In the example", "Rules the app applies", "Common mistakes", "Related topics"]);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("help-page")).toHaveCount(0);
}

for (const [person, ws, editable] of [
  ["Łukasz", RETAIL, true],
  ["Kasia Zielińska", RETAIL, false],
  ["Marek Lis", SEED_IDS.wsSales, true],
] as const) {
  test(`S48-02: Settings and the Baselines tab show their "?" as ${person}`, async ({ page }) => {
    await signInAs(page, person);
    const before = fileHash();
    await page.goto(settingsOf(ws));
    await expect(page.getByTestId("checkbox-dv2")).toBeEnabled({ enabled: editable });
    for (const key of SETTINGS) await expect(q(page, key)).toBeVisible();
    // each "?" stands beside its label, never inside it (a click on the label still toggles only its box)
    expect(await page.locator("label [data-testid=button-help-term]").count()).toBe(0);
    await seeExample(page, "infoCube", "m_infocube");
    await seeExample(page, "fourEyes", "m_foureyes");

    // the Baselines tab: the "?" right after the tab, outside its link
    const tab = page.getByTestId("tab-baselines");
    await expect(q(page, "baselines")).toBeVisible();
    expect(await tab.evaluate((el) => (el.nextElementSibling as HTMLElement | null)?.dataset.term)).toBe("baselines");
    await expect(tab.locator("[data-testid=button-help-term]")).toHaveCount(0);
    await seeExample(page, "baselines", "m_baselines");
    expect(fileHash()).toBe(before);
  });
}

test('S48-02: Esc and a click elsewhere close a module\'s pop-over; the Settings stay as they were', async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(settingsOf(RETAIL));
  const before = fileHash();
  await q(page, "dataVault").click();
  await expect(popover(page)).toContainText("Data Vault 2.0 mode");
  await page.keyboard.press("Escape");
  await expect(popover(page)).toHaveCount(0);
  await q(page, "infoDocumenter").click();
  await expect(popover(page)).toContainText("InfoDocumenter");
  await page.getByTestId("text-methodology").click();
  await expect(popover(page)).toHaveCount(0);
  await expect(page.getByTestId("checkbox-dv2")).not.toBeChecked();
  expect(fileHash()).toBe(before);
});

test('S48-02: the InfoCatalog tile\'s "?" on the apps\' page, with the licence only', async ({ page }) => {
  await grantCatalogLicence();
  // with the licence sign-in lands on the apps' page
  await signInTo(page, "Łukasz");
  await expect(page.getByTestId("page-landing")).toBeVisible();
  const tile = page.getByTestId("tile-infocatalog");
  await expect(tile.locator('[data-term="infoCatalog"]')).toBeVisible();
  await expect(page.getByTestId("tile-infomapper").locator("[data-testid=button-help-term]")).toHaveCount(0);
  await seeExample(page, "infoCatalog", "m_infocatalog");
});

// since slice 54 (D-P1 (b)) the start page is everyone's through All apps (`/?to=apps`, its greyed tile S54-01); `/` alone
// still goes to a workspace without the licence
test("S48-02: without the licence / goes to a workspace, not the apps' page (Marek)", async ({ page }) => {
  await signInAs(page, "Marek Lis");
  await page.goto("/");
  await expect(page.getByTestId("bar-top")).toBeVisible();
  await expect(page.getByTestId("page-landing")).toHaveCount(0);
  await expect(page.getByTestId("tile-infocatalog")).toHaveCount(0);
});

test('S48-02: the example\'s own workspace home shows the Baselines tab\'s and its Settings\' "?", read-only', async ({ page }) => {
  await signInAs(page, "Marek Lis");
  await page.goto(`/w/${EXAMPLE.workspace}`);
  await expect(page.getByTestId("mark-example")).toBeVisible();
  await expect(q(page, "baselines")).toBeVisible();
  await page.goto(settingsOf(EXAMPLE.workspace));
  await expect(page.getByTestId("checkbox-dv2")).toBeDisabled();
  for (const key of SETTINGS) await expect(q(page, key)).toBeVisible();
  await seeExample(page, "dataVault", "m_dv2");
});
