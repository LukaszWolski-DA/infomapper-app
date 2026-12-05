// S44-03 (slice 44, step 4): catalog editors and "Organization settings…". The organization menu's item for an owner of a
// licensed organization, never for a member, a guest or without the licence; the dialog "Organization settings:
// {organization}" with "Catalog editors" (the sentence, R1 a; the members by name, a check box each; Cancel and Save; the
// toast); a grant lets Anna write in a workspace whose switch is on and where she has no role; taking it away refuses her
// open dialog's save; InfoCatalog's read-only list for everyone, "Change in organization settings" for owners and admins;
// a stale save from a second page; the change events in the page's workspace. The demo with slice 44's step (Piotr an
// editor of InfoMate).

import { expect, test, type Page } from "./fixtures";
import {
  annaWithoutRole,
  crmParts,
  dialogError,
  entryDialog,
  grantCatalogLicence,
  openItem,
  openPeopleDialog,
  RETAIL,
  saveButton,
  saveEntry,
  SEED_IDS,
  shown,
  signInTo,
  stewardField,
  catalogUrl,
} from "./helpers";
import { readDb } from "../../src/data/local/file";
import { E2E_DB } from "../config";
import type { CatalogEditor } from "../../src/modules/infocatalog/domain/types";

const SENTENCE =
  "Catalog editors write catalog content (descriptions, examples, tags, owners and stewards) in every workspace of InfoMate, without a role in the workspace. The Owners, Admins and Modelers of a workspace do it there anyway.";

const settingsItem = (page: Page) => page.getByTestId("menu-item-organization-settings");
const settingsDialog = (page: Page) => page.getByTestId("dialog-organization-settings");
const editorCheck = (page: Page, userId: string) => settingsDialog(page).locator(`[data-testid="check-catalog-editor"][data-user="${userId}"]`);

async function openSettings(page: Page, ws: string = RETAIL) {
  await page.goto(`/w/${ws}`);
  await page.getByTestId("switcher-organization").click();
  await settingsItem(page).click();
  await expect(settingsDialog(page).getByTestId("section-catalog-editors")).toHaveAttribute("data-loaded", "true");
}

async function liveEditors(): Promise<string[]> {
  const db = (await readDb(E2E_DB)) as unknown as { catalog_editor?: CatalogEditor[] };
  return (db.catalog_editor ?? []).filter((e) => e.deleted_at === null && e.organization_id === SEED_IDS.orgInfoMate).map((e) => e.user_id).sort();
}

test("S44-03: the menu item for an owner of a licensed organization; not for a member, a guest, or without the licence", async ({ page }) => {
  // without the licence: InfoMate's owner sees no item
  await signInTo(page, "Łukasz");
  await page.goto(`/w/${RETAIL}`);
  await page.getByTestId("switcher-organization").click();
  await expect(page.getByTestId("menu-item-organization").first()).toBeVisible();
  await expect(settingsItem(page)).toHaveCount(0);
  await page.keyboard.press("Escape");

  await grantCatalogLicence();
  await page.reload();
  await page.getByTestId("switcher-organization").click();
  await expect(settingsItem(page)).toContainText("Organization settings…");
  await page.keyboard.press("Escape");

  // Anna: a member of InfoMate (a Modeler in its workspace), no owner or admin
  await page.context().clearCookies();
  await signInTo(page, "Anna Nowak");
  await page.goto(`/w/${RETAIL}`);
  await page.getByTestId("switcher-organization").click();
  await expect(page.getByTestId("menu-item-organization").first()).toBeVisible();
  await expect(settingsItem(page)).toHaveCount(0);
  await page.keyboard.press("Escape");

  // Kasia: a guest in InfoMate's workspace
  await page.context().clearCookies();
  await signInTo(page, "Kasia Zielińska");
  await page.goto(`/w/${RETAIL}`);
  await page.getByTestId("switcher-organization").click();
  await expect(page.getByTestId("menu-item-organization").first()).toBeVisible();
  await expect(settingsItem(page)).toHaveCount(0);
  await page.keyboard.press("Escape");

  // Marek: the owner of Retail Co, which holds no InfoCatalog licence
  await page.context().clearCookies();
  await signInTo(page, "Marek Lis");
  await page.goto(`/w/${SEED_IDS.wsSales}`);
  await page.getByTestId("switcher-organization").click();
  await expect(page.getByTestId("menu-item-organization").first()).toBeVisible();
  await expect(settingsItem(page)).toHaveCount(0);
});

test("S44-03: the dialog grants Anna, who then writes where her switch shows her a workspace without a role", async ({ page }) => {
  await grantCatalogLicence();
  await annaWithoutRole();
  await signInTo(page, "Łukasz");
  await openSettings(page);
  await expect(settingsDialog(page).getByRole("heading").first()).toHaveText("Organization settings: InfoMate");
  await expect(settingsDialog(page).getByTestId("section-catalog-editors")).toContainText(`${SENTENCE} Everyone in the organization reads the catalog.`);
  // InfoMate's members by name (never a guest): Piotr ticked by the demo
  const members = await settingsDialog(page).getByTestId("check-catalog-editor").evaluateAll((xs) => xs.map((x) => [x.getAttribute("data-user"), (x as HTMLInputElement).checked]));
  expect(members).toEqual([
    [SEED_IDS.userAnna, false],
    [SEED_IDS.userLukasz, false],
    [SEED_IDS.userPiotr, true],
  ]);
  await editorCheck(page, SEED_IDS.userAnna).check();
  await settingsDialog(page).getByTestId("button-organization-settings-save").click();
  await expect(settingsDialog(page)).toHaveCount(0);
  await expect(page.getByTestId("toast")).toContainText("Saved the organization settings of InfoMate.");
  expect(await liveEditors()).toEqual([SEED_IDS.userAnna, SEED_IDS.userPiotr].sort());
  // granted by Łukasz, recorded in the page's workspace's log
  const db = await readDb(E2E_DB);
  const event = db.change_event.filter((e) => e.object_type === "catalog_editor").at(-1)!;
  expect([event.workspace_id, event.user_id, event.operation]).toEqual([RETAIL, SEED_IDS.userLukasz, "create"]);

  await page.context().clearCookies();
  await signInTo(page, "Anna Nowak");
  const { system } = await crmParts();
  await openItem(page, "source_system", system);
  await expect(page.getByTestId("text-drawer-no-role")).toBeVisible();
  await openPeopleDialog(page);
  await stewardField(page).fill("Kasia Zielińska");
  await saveEntry(page);
  expect(await shown(page, "steward")).toEqual(["Kasia Zielińska", "set here"]);
});

test("S44-03: taking the right away refuses the editor's open dialog's save", async ({ page, browser }) => {
  await grantCatalogLicence();
  await signInTo(page, "Piotr Wiśniewski");
  const { system } = await crmParts();
  await openItem(page, "source_system", system);
  await openPeopleDialog(page);
  await stewardField(page).fill("Data office");

  const owner = await browser.newContext();
  const lukasz = await owner.newPage();
  await signInTo(lukasz, "Łukasz");
  await openSettings(lukasz);
  await editorCheck(lukasz, SEED_IDS.userPiotr).uncheck();
  await settingsDialog(lukasz).getByTestId("button-organization-settings-save").click();
  await expect(settingsDialog(lukasz)).toHaveCount(0);
  expect(await liveEditors()).toEqual([]);
  await owner.close();

  // Piotr is a Reviewer in Retail Co – DWH: without the editor's right he writes no catalog content there
  await saveButton(page).click();
  await expect(dialogError(page)).toHaveText("You can't write catalog entries in Retail Co – DWH.");
  await expect(entryDialog(page)).toBeVisible();
});

test("S44-03: InfoCatalog's list read only for everyone; owners and admins change it in organization settings", async ({ page }) => {
  await grantCatalogLicence();
  await signInTo(page, "Anna Nowak");
  await page.goto(catalogUrl());
  await page.getByTestId("button-catalog-editors").click();
  const list = page.getByTestId("dialog-catalog-editors");
  await expect(list).toHaveAttribute("data-loaded", "true");
  await expect(list.getByRole("heading")).toHaveText("Catalog editors in InfoMate");
  await expect(list).toContainText(SENTENCE);
  await expect(list.getByTestId("list-catalog-editors").locator("li")).toHaveText(["Piotr Wiśniewski"]);
  await expect(list).toContainText("Granted by the organization's owners and admins in InfoMapper: the organization menu, Organization settings.");
  await expect(list.getByTestId("button-catalog-editors-change")).toHaveCount(0);
  await list.getByTestId("button-catalog-editors-close").click();

  await page.context().clearCookies();
  await signInTo(page, "Łukasz");
  await page.goto(catalogUrl());
  await page.getByTestId("button-catalog-editors").click();
  await expect(list).toHaveAttribute("data-loaded", "true");
  await list.getByTestId("button-catalog-editors-change").click();
  await expect(settingsDialog(page).getByTestId("section-catalog-editors")).toHaveAttribute("data-loaded", "true");
  expect(new URL(page.url()).searchParams.get("settings")).toBeNull();
  await expect(page).toHaveURL(new RegExp(`/w/${SEED_IDS.wsRetailDwh}`));
});

test("S44-03: a save from a second page after the list changed is refused in the dialog", async ({ page, context }) => {
  await grantCatalogLicence();
  await signInTo(page, "Łukasz");
  const second = await context.newPage();
  await openSettings(page);
  await openSettings(second);
  await editorCheck(page, SEED_IDS.userAnna).check();
  await settingsDialog(page).getByTestId("button-organization-settings-save").click();
  await expect(settingsDialog(page)).toHaveCount(0);

  await editorCheck(second, SEED_IDS.userPiotr).uncheck();
  await settingsDialog(second).getByTestId("button-organization-settings-save").click();
  await expect(second.getByTestId("text-organization-settings-error")).toHaveText(/^Łukasz changed the catalog editors at \d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC\. Reopen to see them\.$/);
  await expect(settingsDialog(second)).toBeVisible();
  expect(await liveEditors()).toEqual([SEED_IDS.userAnna, SEED_IDS.userPiotr].sort());
});
