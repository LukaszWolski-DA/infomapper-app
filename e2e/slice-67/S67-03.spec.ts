// S67-03 (AC-3): a foreign key with a name of its own is linked to the key it stands for: «Copied from …», its name kept,
// the line «Relationships without a copied key» gone; one Undo brings back both.

import { expect, test } from "./fixtures";
import { checkLines, chooseKey, expectToast, hydrated, keysIn, linkButton, linkConfirm, linkDialog, OM_HOME, openGroup, checkGroup, openLinkDialog, ownNamedKey, rawAttribute, signInAs, starUrl, undoButton } from "./helpers";

const NOKEY = "Country – Customer Address (locates)Customer Address has no copy of country_code";

test("S67-03: a foreign key under another name becomes a copy; its check line goes, Undo brings it back", async ({ page }) => {
  const id = await ownNamedKey();
  await signInAs(page, "Łukasz");
  await page.goto(OM_HOME);
  await hydrated(page);
  await openGroup(checkGroup(page, "nokey"));
  await expect(checkLines(page, "nokey")).toHaveText([NOKEY]);

  await page.goto(`${starUrl()}?row=${id}`);
  await hydrated(page);
  const panel = page.getByTestId("panel-attribute");
  await expect(panel.getByTestId("input-attribute-name")).toHaveValue("land");
  await openLinkDialog(page);
  await expect(linkDialog(page).getByRole("heading", { level: 2 })).toHaveText("Link Customer Address.land as a copy of…");
  expect(await keysIn(page, "link-related")).toEqual(["Country.country_code", "Customer.customer_id"]);
  // nothing is chosen in advance
  await expect(linkDialog(page).getByTestId("link-preview")).toHaveText("Choose the key it stands for.");
  await expect(linkConfirm(page)).toBeDisabled();
  await chooseKey(page, "Country.country_code");
  await expect(linkDialog(page).getByTestId("link-preview")).toHaveText("Data type and Personal data are the same: nothing changes.");
  await linkConfirm(page).click();
  await expect(linkDialog(page)).toHaveCount(0);
  await expectToast(page, "Customer Address.land is now a copy of Country.country_code");
  await expect(panel.getByTestId("link-copied-from")).toHaveText("Country.country_code");
  await expect(panel.getByTestId("input-attribute-name")).toHaveValue("land");
  await expect(linkButton(page)).toHaveCount(0);

  // the line is gone; Undo on the home brings it back, and the button with it
  await page.goto(OM_HOME);
  await hydrated(page);
  await expect(checkGroup(page, "nokey")).toHaveCount(0);
  await undoButton(page).click();
  await openGroup(checkGroup(page, "nokey"));
  await expect(checkLines(page, "nokey")).toHaveText([NOKEY]);
  expect((await rawAttribute(id))!).toMatchObject({ name: "land", is_foreign_key: true, copied_from_attribute_id: null });
  await page.goto(`${starUrl()}?row=${id}`);
  await expect(linkButton(page)).toHaveText("Link as a copy of…");
});
