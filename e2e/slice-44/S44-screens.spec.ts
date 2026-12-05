// Slice 44's screenshots on the local adapter (demo data only): the drawer's Responsibility set here (CRM), inherited
// (a CRM column), on a mapping (its target's) and on a requirement (the model's owner), and the entry dialog's people
// fields (a table: placeholders; CRM: names typed); since step 4 the organization menu with "Organization settings…",
// its dialog and InfoCatalog's read-only list of catalog editors; at 1,440 px light and 390 px dark. The browser draws a `<datalist>`'s
// suggestions outside the page, so no screenshot shows them open. On demand:
// SCREENS=<folder> npm run e2e -- e2e/slice-44/S44-screens.spec.ts (skipped otherwise).

import path from "node:path";
import { test } from "./fixtures";
import { catalogUrl, crmParts, demoId, entryDialog, grantCatalogLicence, mappingOf, openItem, openPeopleDialog, ownerField, respSection, RETAIL, signInTo } from "./helpers";

const folder = process.env.SCREENS;
test.skip(!folder, "SCREENS=<folder> takes the screenshots.");

const sizes = [
  { name: "1440-light", width: 1440, height: 900, scheme: "light" as const },
  { name: "390-dark", width: 390, height: 844, scheme: "dark" as const },
];

for (const s of sizes) {
  test(`slice 44 screens (${s.name})`, async ({ page }) => {
    await grantCatalogLicence();
    await page.emulateMedia({ colorScheme: s.scheme });
    await page.setViewportSize({ width: s.width, height: s.height });
    await signInTo(page, "Łukasz");
    const shot = async (file: string) => page.screenshot({ path: path.join(folder!, `${file}-${s.name}.png`) });
    const section = async (file: string) => {
      await respSection(page).scrollIntoViewIfNeeded();
      await shot(file);
    };
    const crm = await crmParts();

    await openItem(page, "source_system", crm.system);
    await section("resp-set-here");
    await openItem(page, "source_column", crm.column);
    await section("resp-inherited");
    const m = await mappingOf("Sales Order");
    await openItem(page, "mapping", m.id);
    await section("resp-mapping");
    await openItem(page, "requirement", await demoId("requirement", "REQ-101"));
    await section("resp-requirement");

    await openItem(page, "source_table", crm.table);
    await openPeopleDialog(page);
    await shot("dialog-placeholders");
    await entryDialog(page).getByTestId("button-catalog-entry-cancel").click();
    await openItem(page, "source_system", crm.system);
    await openPeopleDialog(page);
    await ownerField(page).fill("Fin");
    await shot("dialog-typing");
    await entryDialog(page).getByTestId("button-catalog-entry-cancel").click();

    // step 4 (S44-03): the organization menu with its item, the settings dialog, InfoCatalog's read-only list
    await page.goto(`/w/${RETAIL}`);
    await page.getByTestId("switcher-organization").click();
    await page.getByTestId("menu-item-organization-settings").waitFor();
    // the menu's opening animation finished (a screenshot only; no test waits for it)
    await page.getByRole("menu").evaluate((e) => Promise.all(e.getAnimations({ subtree: true }).map((a) => a.finished)));
    await shot("menu-organization");
    await page.getByTestId("menu-item-organization-settings").click();
    await page.locator('[data-testid="section-catalog-editors"][data-loaded="true"]').waitFor();
    await page.getByTestId("dialog-organization-settings").evaluate((e) => Promise.all(e.getAnimations({ subtree: true }).map((a) => a.finished)));
    await shot("dialog-organization-settings");
    await page.getByTestId("button-organization-settings-cancel").click();
    await page.goto(catalogUrl());
    await page.getByTestId("button-catalog-editors").click();
    await page.locator('[data-testid="dialog-catalog-editors"][data-loaded="true"]').waitFor();
    await page.getByTestId("dialog-catalog-editors").evaluate((e) => Promise.all(e.getAnimations({ subtree: true }).map((a) => a.finished)));
    await shot("dialog-catalog-editors");
  });
}
