// S42-04 (slice 42, step 4): tags. The dialog's "Tags" field (commas) and under it "One list for InfoMate:" with the
// organization's tags as chips; a chip adds its tag once; another letter case takes the list's spelling; "#" and blanks
// dropped; a new tag joins the list on save and leaves it when no entry uses it; at most 40 characters. In the drawer the
// tags are chips "#Tag" that fill the search with "#{tag}" (the search's own side comes in step 5). The full demo with
// InfoMate's licence (its entries' tags: Contact data, Core, CRM).

import { expect, test } from "./fixtures";
import {
  boxTags,
  demoId,
  descriptionField,
  dialogError,
  entryDialog,
  grantCatalogLicence,
  liveEntryOn,
  openEntryDialog,
  openItem,
  orgTag,
  saveButton,
  saveEntry,
  searchField,
  signInTo,
  tagsField,
} from "./helpers";

test.beforeEach(async () => {
  await grantCatalogLicence();
});

const orgTags = (page: Parameters<typeof entryDialog>[0]) => entryDialog(page).getByTestId("button-catalog-org-tag").evaluateAll((xs) => xs.map((x) => x.getAttribute("data-tag")));

test("S42-04: three tags, one new, one in another letter case, one picked from the chips; the new one joins the list", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const id = await demoId("attribute", "segment_code", "Customer");
  await openItem(page, "attribute", id);
  await openEntryDialog(page);
  await expect(entryDialog(page).getByTestId("list-catalog-org-tags")).toContainText("One list for InfoMate:");
  expect(await orgTags(page)).toEqual(["Contact data", "Core", "CRM"]);
  await tagsField(page).fill("Źródło jakości, #core");
  await orgTag(page, "CRM").click();
  await expect(tagsField(page)).toHaveValue("Źródło jakości, #core, CRM");
  // a chip adds its tag once
  await orgTag(page, "CRM").click();
  await orgTag(page, "Core").click();
  await expect(tagsField(page)).toHaveValue("Źródło jakości, #core, CRM");
  await saveEntry(page);
  expect((await liveEntryOn("attribute_id", id))?.tags).toEqual(["Źródło jakości", "Core", "CRM"]);
  expect(await boxTags(page).allTextContents()).toEqual(["#Źródło jakości", "#Core", "#CRM"]);

  // the new tag is in the list for the next entry
  await openItem(page, "source_table", await demoId("source_table", "order_header"));
  await openEntryDialog(page);
  expect(await orgTags(page)).toEqual(["Contact data", "Core", "CRM", "Źródło jakości"]);
});

test("S42-04: a tag of 40 characters is kept, one of 41 refused in the dialog; a tag no entry uses leaves the list", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const id = await demoId("attribute", "segment_code", "Customer");
  await openItem(page, "attribute", id);
  await openEntryDialog(page);
  const forty = "Ą".repeat(40);
  await tagsField(page).fill(`${forty}x`);
  await saveButton(page).click();
  await expect(dialogError(page)).toHaveText("A tag is at most 40 characters, without a comma.");
  await tagsField(page).fill(forty);
  await saveEntry(page);
  expect((await liveEntryOn("attribute_id", id))?.tags).toEqual([forty]);

  // the entry emptied: its tag leaves the list
  await openEntryDialog(page);
  expect(await orgTags(page)).toContain(forty);
  await tagsField(page).fill("");
  await saveEntry(page);
  await openItem(page, "entity", await demoId("entity", "Customer"));
  await openEntryDialog(page);
  expect(await orgTags(page)).toEqual(["Contact data", "Core", "CRM"]);
  await expect(descriptionField(page)).not.toHaveValue("");
});

test("S42-04: a tag chip in the drawer fills the search with '#{tag}' and runs it", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openItem(page, "entity", await demoId("entity", "Customer"));
  const core = boxTags(page).filter({ hasText: "#Core" });
  await expect(core).toHaveJSProperty("tagName", "BUTTON");
  await core.click();
  await expect(searchField(page)).toHaveValue("#Core");
  await expect(page).toHaveURL(/[?&]q=%23Core(&|$)/);
  await expect(page.getByTestId("page-catalog")).toHaveAttribute("data-query", "#Core");
});
