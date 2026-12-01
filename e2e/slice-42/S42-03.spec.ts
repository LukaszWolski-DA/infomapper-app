// S42-03 (slice 42, step 4): examples. Up to 10, each a value (in a code font in the drawer), an optional note and
// "Made up" or "Real value". On a personal-data item (S40-04's rule, C7 a) the examples hide behind "Show examples" for
// everyone, "Real value" is disabled in the dialog under the warning; an item that becomes personal data later keeps a
// real example stored, never sent to a reader, shown to a writer marked "Real value on personal data: remove it or mark
// it made up", and a save with it still there is refused. The full demo with InfoMate's licence.

import { expect, test } from "./fixtures";
import {
  boxExamples,
  catalogSection,
  demoId,
  dialogError,
  entryDialog,
  exampleRows,
  fillExample,
  grantCatalogLicence,
  liveEntryOn,
  openEntryDialog,
  openItem,
  saveButton,
  saveEntry,
  setPersonalData,
  signInTo,
} from "./helpers";

test.beforeEach(async () => {
  await grantCatalogLicence();
});

const WARNING = "Personal data: made-up values only. InfoCatalog cannot check that a value is made up: marking it 'Made up' is your statement.";
const REAL_ON_PII = "Real value on personal data: remove it or mark it made up";

test("S42-03: Customer.email's examples behind 'Show examples'; 'Real value' disabled under the warning", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openItem(page, "attribute", await demoId("attribute", "email", "Customer"));
  await expect(boxExamples(page)).toHaveCount(0);
  await catalogSection(page).getByTestId("button-catalog-show-examples").click();
  await expect(boxExamples(page)).toHaveCount(1);
  await expect(boxExamples(page).first()).toHaveAttribute("data-made-up", "true");
  await expect(boxExamples(page).first()).toContainText("Made up");
  await catalogSection(page).getByTestId("button-catalog-hide-examples").click();
  await expect(boxExamples(page)).toHaveCount(0);

  await openEntryDialog(page);
  await expect(entryDialog(page).getByTestId("text-catalog-pii-warning")).toHaveText(WARNING);
  await entryDialog(page).getByTestId("button-catalog-example-add").click();
  await expect(exampleRows(page)).toHaveCount(2);
  for (const i of [0, 1]) {
    const seg = exampleRows(page).nth(i).getByTestId("seg-catalog-example-mark");
    await expect(seg.getByRole("button", { name: "Real value" })).toBeDisabled();
    await expect(seg.getByRole("button", { name: "Made up" })).toHaveAttribute("aria-pressed", "true");
  }
  // the new row takes focus
  await expect(exampleRows(page).nth(1).getByTestId("input-catalog-example-value")).toBeFocused();
});

test("S42-03: two examples, one real and one made up, on an item that is not personal data; in the drawer as a short list", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const id = await demoId("attribute", "segment_code", "Customer");
  await openItem(page, "attribute", id);
  await openEntryDialog(page);
  await fillExample(page, 0, "VIP", "the top segment", "Real value");
  await fillExample(page, 1, "Ż-01", "", "Made up");
  await saveEntry(page);
  expect((await liveEntryOn("attribute_id", id))?.examples).toEqual([
    { value: "VIP", note: "the top segment", made_up: false },
    { value: "Ż-01", note: null, made_up: true },
  ]);
  await expect(boxExamples(page)).toHaveCount(2);
  await expect(boxExamples(page).nth(0)).toHaveText("VIPthe top segmentReal value");
  await expect(boxExamples(page).nth(1)).toHaveText("Ż-01Made up");
  expect(await boxExamples(page).nth(0).locator("code").evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/mono/i);

  // ten at most: no "+ Add an example" at ten
  await openEntryDialog(page);
  for (let i = 2; i < 10; i++) await entryDialog(page).getByTestId("button-catalog-example-add").click();
  await expect(exampleRows(page)).toHaveCount(10);
  await expect(entryDialog(page).getByTestId("button-catalog-example-add")).toHaveCount(0);
  // a removed row goes
  await exampleRows(page).nth(9).getByTestId("button-catalog-example-remove").click();
  await expect(exampleRows(page)).toHaveCount(9);
});

test("S42-03: an item that becomes personal data later: a reader never receives the real value; a writer must remove it or mark it made up", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const id = await demoId("attribute", "segment_code", "Customer");
  await openItem(page, "attribute", id);
  await openEntryDialog(page);
  await fillExample(page, 0, "REAL-SEG-42", "", "Real value");
  await fillExample(page, 1, "made-seg", "", "Made up");
  await saveEntry(page);
  await setPersonalData(id, true);

  // a reader (Reviewer): the made-up one only, and the real value is nowhere in the page
  await page.context().clearCookies();
  await signInTo(page, "Piotr Wiśniewski");
  await openItem(page, "attribute", id);
  await catalogSection(page).getByTestId("button-catalog-show-examples").click();
  await expect(boxExamples(page)).toHaveCount(1);
  await expect(boxExamples(page).first()).toContainText("made-seg");
  expect(await page.content()).not.toContain("REAL-SEG-42");

  // the writer: marked in the drawer and in the dialog; the save refused while it is there
  await page.context().clearCookies();
  await signInTo(page, "Łukasz");
  await openItem(page, "attribute", id);
  await catalogSection(page).getByTestId("button-catalog-show-examples").click();
  await expect(boxExamples(page)).toHaveCount(2);
  await expect(catalogSection(page).getByTestId("text-catalog-real-warning")).toHaveText(REAL_ON_PII);
  await openEntryDialog(page);
  await expect(exampleRows(page).nth(0).getByTestId("text-catalog-real-warning")).toHaveText(REAL_ON_PII);
  await saveButton(page).click();
  await expect(dialogError(page)).toHaveText("Personal data: made-up values only.");
  // marked made up, it saves
  await exampleRows(page).nth(0).getByTestId("seg-catalog-example-mark").getByRole("button", { name: "Made up" }).click();
  await expect(exampleRows(page).nth(0).getByTestId("text-catalog-real-warning")).toHaveCount(0);
  await saveEntry(page);
  expect((await liveEntryOn("attribute_id", id))?.examples.map((x) => x.made_up)).toEqual([true, true]);
});
