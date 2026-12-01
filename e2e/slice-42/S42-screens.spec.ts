// Slice 42's screenshots on the local adapter (demo data only): the drawer's Catalog box with an entry (Customer),
// without one (Customer.segment_code) and on a personal-data item (Customer.email, its examples shown), and the entry
// dialog (Customer, and Customer.email with the warning), at 1,440 px light and 390 px dark. On demand:
// SCREENS=<folder> npm run e2e -- e2e/slice-42/S42-screens.spec.ts (skipped otherwise).

import path from "node:path";
import { test } from "./fixtures";
import { catalogSection, demoId, entryDialog, grantCatalogLicence, openEntryDialog, openItem, signInTo } from "./helpers";

const folder = process.env.SCREENS;
test.skip(!folder, "SCREENS=<folder> takes the screenshots.");

const sizes = [
  { name: "1440-light", width: 1440, height: 900, scheme: "light" as const },
  { name: "390-dark", width: 390, height: 844, scheme: "dark" as const },
];

for (const s of sizes) {
  test(`slice 42 screens (${s.name})`, async ({ page }) => {
    await grantCatalogLicence();
    await page.emulateMedia({ colorScheme: s.scheme });
    await page.setViewportSize({ width: s.width, height: s.height });
    await signInTo(page, "Łukasz");
    const shot = async (file: string) => page.screenshot({ path: path.join(folder!, `${file}-${s.name}.png`) });
    const box = async (file: string) => {
      await catalogSection(page).scrollIntoViewIfNeeded();
      await shot(file);
    };

    await openItem(page, "entity", await demoId("entity", "Customer"));
    await box("box-entry");
    await openEntryDialog(page);
    await shot("dialog-entry");
    await entryDialog(page).getByTestId("button-catalog-entry-cancel").click();

    await openItem(page, "attribute", await demoId("attribute", "segment_code", "Customer"));
    await box("box-empty");

    await openItem(page, "attribute", await demoId("attribute", "email", "Customer"));
    await box("box-pii-hidden");
    await catalogSection(page).getByTestId("button-catalog-show-examples").click();
    await box("box-pii-shown");
    await openEntryDialog(page);
    await entryDialog(page).getByTestId("button-catalog-example-add").click();
    await shot("dialog-pii");
  });
}
