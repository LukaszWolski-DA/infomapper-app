// S42-02 (slice 42, step 4): the catalog entry in the drawer. The box "Catalog · written in InfoCatalog" after Context: the
// demo's entry with its writer and time, or "No catalog entry yet."; a writer (Owner, Admin, Modeler) writes, edits and
// empties it in the dialog (the entry goes), and a reload shows what was saved; a stale save from a second page keeps the
// text and overwrites nothing; a Reviewer, a reader without a role, an archived workspace and the details window read it
// without a button; a fact shows its entity's entry, a measure its attribute's, a dimensional mapping none yet; an
// attribute deleted in InfoMapper takes its entry, Undo brings both back; long texts and Polish letters. The full demo
// with InfoMate's licence and slice 42's four demo entries.

import { expect, test } from "./fixtures";
import {
  annaWithoutRole,
  BANK_X,
  boxBy,
  boxDescription,
  catalogSection,
  classificationOf,
  demoId,
  descriptionField,
  dialogError,
  drawer,
  editButton,
  entryDialog,
  expectNoSidewaysScroll,
  grantCatalogLicence,
  hydratedButton,
  itemRef,
  liveEntryOn,
  openEntryDialog,
  openItem,
  saveButton,
  saveEntry,
  SEED_IDS,
  signInTo,
  starRows,
  storedEntries,
} from "./helpers";
import { undoButton } from "../slice-12a/helpers";
import { savesSettled } from "../settle";

test.beforeEach(async () => {
  await grantCatalogLicence();
});

const MULTI = "Używany przez dział sprzedaży.\nDwie linie, łódź i źródło.\n\nAkapit po pustej linii.";

test("S42-02: the box after Context with the demo's entry, its writer and time, and 'Edit catalog entry'", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openItem(page, "entity", await demoId("entity", "Customer"));
  const sections = await drawer(page).locator("section").evaluateAll((xs) => xs.map((x) => x.getAttribute("data-testid")));
  // slice 44: Responsibility follows the Catalog box, so the box is right after Context, no longer the last section
  expect(sections.indexOf("section-drawer-catalog")).toBe(sections.indexOf("section-drawer-context") + 1);
  await expect(catalogSection(page).locator("h4")).toHaveText("Catalog· written in InfoCatalog");
  await expect(boxDescription(page)).toContainText("A person or a company that has bought from us at least once");
  await expect(boxBy(page)).toHaveText(/^Changed by Anna Nowak, \d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
  await expect(editButton(page)).toHaveText("Edit catalog entry");
  // an item without an entry
  await openItem(page, "attribute", await demoId("attribute", "segment_code", "Customer"));
  await expect(catalogSection(page).getByTestId("text-catalog-empty")).toHaveText("No catalog entry yet.");
  await expect(editButton(page)).toHaveText("Write a catalog entry");
});

test("S42-02: Łukasz writes an entry of several lines with Polish letters; a reload shows it; emptied, it goes", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const id = await demoId("attribute", "segment_code", "Customer");
  await openItem(page, "attribute", id);
  await openEntryDialog(page);
  await expect(entryDialog(page)).toContainText("Catalog entry: segment_code");
  await descriptionField(page).fill(MULTI);
  await saveEntry(page);
  await expect(page.getByTestId("toast").last()).toContainText("Catalog entry saved.");
  await expect(boxDescription(page)).toHaveText(MULTI);
  await expect(boxBy(page)).toContainText("Changed by Łukasz, ");
  const stored = await liveEntryOn("attribute_id", id);
  expect(stored).toMatchObject({ description: MULTI, examples: [], tags: [], created_by: SEED_IDS.userLukasz, version: 1 });

  await page.reload();
  await expect(boxDescription(page)).toHaveText(MULTI);
  // the description's lines as written, one per line on the screen
  expect(await boxDescription(page).evaluate((e) => getComputedStyle(e).whiteSpace)).toBe("pre-wrap");

  // every field emptied and saved: the entry goes
  await openEntryDialog(page);
  await expect(descriptionField(page)).toHaveValue(MULTI);
  await descriptionField(page).fill("");
  await saveEntry(page);
  await expect(page.getByTestId("toast").last()).toContainText("Catalog entry removed.");
  await expect(catalogSection(page).getByTestId("text-catalog-empty")).toHaveText("No catalog entry yet.");
  expect(await liveEntryOn("attribute_id", id)).toBeUndefined();
  expect((await storedEntries()).find((e) => e.id === stored!.id)?.deleted_at).not.toBeNull();
});

test("S42-02: a save after someone else's keeps the text in the dialog and overwrites nothing", async ({ page, context }) => {
  await signInTo(page, "Łukasz");
  const id = await demoId("entity", "Customer");
  const ref = await openItem(page, "entity", id);
  await openEntryDialog(page);
  await descriptionField(page).fill("My version of the text.");

  // a second page saves first
  const other = await context.newPage();
  await openItem(other, "entity", id);
  await openEntryDialog(other);
  await descriptionField(other).fill("Saved from the other page.");
  await saveEntry(other);
  await other.close();

  await saveButton(page).click();
  await expect(dialogError(page)).toHaveText(/^Łukasz changed this entry at \d{4}-\d{2}-\d{2} \d{2}:\d{2}\. Your text is kept below: copy what you need, then reopen\.$/);
  await expect(descriptionField(page)).toHaveValue("My version of the text.");
  await expect(saveButton(page)).toBeDisabled();
  expect((await liveEntryOn("entity_id", id))?.description).toBe("Saved from the other page.");
  // Cancel: the drawer reads the entry again
  await entryDialog(page).getByTestId("button-catalog-entry-cancel").click();
  await expect(entryDialog(page)).toHaveCount(0);
  await expect(drawer(page).getByTestId("details-catalog-item")).toHaveAttribute("data-item", ref);
  await expect(boxDescription(page)).toHaveText("Saved from the other page.");
});

test("S42-02: Anna (Modeler) writes an entry", async ({ page }) => {
  await signInTo(page, "Anna Nowak");
  const id = await demoId("source_table", "order_header");
  await openItem(page, "source_table", id);
  await openEntryDialog(page);
  await descriptionField(page).fill("Orders as the shop sends them.");
  await saveEntry(page);
  await expect(boxBy(page)).toContainText("Changed by Anna Nowak, ");
  expect(await liveEntryOn("source_table_id", id)).toMatchObject({ description: "Orders as the shop sends them.", created_by: SEED_IDS.userAnna });
});

test("S42-02: a Reviewer and a reader without a role read the box without a button", async ({ page }) => {
  const customer = await demoId("entity", "Customer");
  await signInTo(page, "Piotr Wiśniewski");
  await openItem(page, "entity", customer);
  await expect(boxDescription(page)).toContainText("A person or a company");
  await expect(editButton(page)).toHaveCount(0);

  await annaWithoutRole();
  await page.context().clearCookies();
  await signInTo(page, "Anna Nowak");
  await openItem(page, "entity", customer);
  await expect(drawer(page).getByTestId("text-drawer-no-role")).toBeVisible();
  await expect(boxDescription(page)).toContainText("A person or a company");
  await expect(editButton(page)).toHaveCount(0);
});

test("S42-02: an archived workspace's item has no button", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const ref = itemRef("classification", await classificationOf(BANK_X, "Business key"), BANK_X);
  await page.goto(`/catalog?${new URLSearchParams({ org: SEED_IDS.orgInfoMate, item: ref }).toString()}`);
  await expect(drawer(page).getByTestId("details-catalog-item")).toHaveAttribute("data-item", ref);
  await expect(drawer(page).getByTestId("text-drawer-workspace")).toContainText("(archived)");
  await expect(catalogSection(page).getByTestId("text-catalog-empty")).toHaveText("No catalog entry yet.");
  await expect(editButton(page)).toHaveCount(0);
});

test("S42-02: the details window shows the box read only, and a change once the item is opened again", async ({ page, context }) => {
  await signInTo(page, "Łukasz");
  const id = await demoId("entity", "Customer");
  const ref = itemRef("entity", id);
  const win = await context.newPage();
  await win.goto(`/catalog/window?${new URLSearchParams({ org: SEED_IDS.orgInfoMate, item: ref, ch: "s42-window-1" }).toString()}`);
  const box = win.getByTestId("section-drawer-catalog");
  await expect(box.getByTestId("text-catalog-description")).toContainText("A person or a company");
  await expect(box.getByTestId("button-catalog-edit")).toHaveCount(0);
  // the tags are marks there, not buttons
  await expect(box.getByTestId("button-catalog-tag").first()).toHaveJSProperty("tagName", "SPAN");

  await openItem(page, "entity", id);
  await openEntryDialog(page);
  await descriptionField(page).fill("Changed in the main tab.");
  await saveEntry(page);
  await expect(box.getByTestId("text-catalog-description")).toContainText("A person or a company");
  await win.reload();
  await expect(box.getByTestId("text-catalog-description")).toHaveText("Changed in the main tab.");
});

test("S42-02: a fact shows its entity's entry, a measure its attribute's, a dimensional mapping none yet (C1 a)", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const star = await starRows();
  await openItem(page, "fact", star.fact);
  await openEntryDialog(page);
  await descriptionField(page).fill("One row per order line.");
  await saveEntry(page);
  expect(await liveEntryOn("entity_id", star.fact)).toMatchObject({ description: "One row per order line." });

  await openItem(page, "measure", star.measure);
  await openEntryDialog(page);
  await descriptionField(page).fill("Units sold.");
  await saveEntry(page);
  expect(await liveEntryOn("attribute_id", star.measureAttribute)).toMatchObject({ description: "Units sold." });

  await openItem(page, "cube_mapping", star.mapping);
  await expect(catalogSection(page).getByTestId("text-catalog-none")).toHaveText("Catalog entries for dimensional mappings come later.");
  await expect(editButton(page)).toHaveCount(0);
});

test("S42-02: an attribute deleted in InfoMapper takes its entry; Undo brings both back", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const id = await demoId("attribute", "segment_code", "Customer");
  const ref = await openItem(page, "attribute", id);
  await openEntryDialog(page);
  await descriptionField(page).fill("The marketing segment.");
  await saveEntry(page);
  const entry = (await liveEntryOn("attribute_id", id))!;

  // "Open in InfoMapper": the canvas with the row selected, its panel's delete
  const open = drawer(page).getByTestId("button-open-in-infomapper");
  await hydratedButton(open);
  await open.click();
  await expect(page).toHaveURL(/\/c\//);
  const del = page.getByTestId("button-delete-attribute");
  await expect(del).toBeVisible();
  // it feeds a dimensional mapping: the delete asks a second click (slice 15c)
  await del.click();
  await expect(del).toHaveAttribute("data-armed", "true");
  await del.click();
  await expect.poll(async () => (await storedEntries()).find((e) => e.id === entry.id)?.deleted_at ?? null).not.toBeNull();
  await savesSettled(page);
  await page.goto(`/catalog?${new URLSearchParams({ org: SEED_IDS.orgInfoMate, item: ref }).toString()}`);
  await expect(page.getByTestId("page-not-found")).toBeVisible();

  await page.goBack();
  await expect(undoButton(page)).toBeEnabled();
  await undoButton(page).click();
  await expect.poll(async () => {
    const e = (await storedEntries()).find((x) => x.id === entry.id);
    return e ? e.deleted_at : "gone";
  }).toBeNull();
  await openItem(page, "attribute", id);
  await expect(boxDescription(page)).toHaveText("The marketing segment.");
});

test("S42-02: a long description and Polish letters; one over 10,000 characters is refused in the dialog", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const id = await demoId("entity", "Customer");
  await openItem(page, "entity", id);
  const long = `Źródło ${"zażółć gęślą jaźń ".repeat(600)}`.slice(0, 10_000);
  await openEntryDialog(page);
  expect(long).toHaveLength(10_000);
  await descriptionField(page).fill(`${long}x`);
  await saveButton(page).click();
  await expect(dialogError(page)).toHaveText("A description is at most 10,000 characters.");
  await expect(descriptionField(page)).toHaveValue(`${long}x`);
  await descriptionField(page).fill(long);
  await saveEntry(page);
  expect((await liveEntryOn("entity_id", id))?.description).toBe(long.trim());
  await expect(boxDescription(page)).toContainText("zażółć gęślą jaźń");
  await expectNoSidewaysScroll(page, "a long description");
});
