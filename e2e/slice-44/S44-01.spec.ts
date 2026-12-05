// S44-01 (slice 44, step 3): owner and steward. The drawer's "Responsibility" after the Catalog box; a writer's "Set owner
// and steward" opens the entry's dialog with the Owner field focused (R3 a); Owner and Data steward as text fields with
// the organization's names as suggestions (members and used names), a typed name taking a used spelling by folding
// (R2 b: letter case and accents); the hint; a requirement's owner read only and its own steward; a mapping's line and no
// fields; 80 characters saved, 81 refused; who writes: Łukasz (Owner), Piotr (a Reviewer and a catalog editor in the
// demo), Anna without a role reading a shown workspace until made an editor, nobody in an archived workspace or the
// details window, Kasia (a guest) no catalog. The demo with slice 44's owners, stewards and catalog editor.

import { expect, test } from "./fixtures";
import {
  annaWithoutRole,
  archive,
  crmParts,
  demoId,
  drawer,
  entryDialog,
  grantCatalogLicence,
  itemRef,
  liveEntryOn,
  makeEditor,
  mappingOf,
  notFoundPage,
  openItem,
  openPeopleDialog,
  ownerField,
  peopleHint,
  respButton,
  respSection,
  saveEntry,
  SEED_IDS,
  shown,
  signInTo,
  stewardField,
  suggestions,
  catalogUrl,
} from "./helpers";

test.beforeEach(async () => {
  await grantCatalogLicence();
});

test("S44-01: Responsibility after the Catalog box; 'Set owner and steward' opens the dialog at the Owner field", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const { system } = await crmParts();
  await openItem(page, "source_system", system);
  const sections = await drawer(page).locator("section").evaluateAll((xs) => xs.map((x) => x.getAttribute("data-testid")));
  expect(sections.slice(-2)).toEqual(["section-drawer-catalog", "section-drawer-responsibility"]);
  await expect(respSection(page).locator("h4")).toHaveText("Responsibility· a person or a group");
  expect(await shown(page, "owner")).toEqual(["Piotr Wiśniewski", "set here"]);
  expect(await shown(page, "steward")).toEqual(["Anna Nowak", "set here"]);
  await expect(respButton(page)).toHaveText("Set owner and steward");

  await openPeopleDialog(page);
  await expect(ownerField(page)).toBeFocused();
  await expect(ownerField(page)).toHaveValue("Piotr Wiśniewski");
  await expect(stewardField(page)).toHaveValue("Anna Nowak");
  await expect(peopleHint(page)).toHaveText("Optional: a person or a group, inside or outside InfoLabs, e.g. “Finance team”. Names already used in InfoMate are suggested. Both are optional.");
  // the organization's members and the names its entries use (Kasia, a guest in InfoMate, is no member)
  expect(await suggestions(page)).toEqual(["Anna Nowak", "Ewa Zielińska (ERP, outside InfoLabs)", "Finance team", "Łukasz", "Piotr Wiśniewski"].sort((a, b) => a.localeCompare(b)));
  await expect(ownerField(page)).toHaveAttribute("list", await entryDialog(page).getByTestId("list-catalog-people").getAttribute("id") ?? "");
});

test("S44-01: a typed name takes a used spelling by folding; another name is kept as typed", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const { system } = await crmParts();
  await openItem(page, "source_system", system);
  await openPeopleDialog(page);
  // "finance team" is the demo's "Finance team" (Sales Order's owner)
  await ownerField(page).fill("finance team");
  // "Ewa Zielinska (ERP)" does not fold to the used "Ewa Zielińska (ERP, outside InfoLabs)": a new name, kept as typed
  await stewardField(page).fill("Ewa Zielinska (ERP)");
  await saveEntry(page);
  expect(await shown(page, "owner")).toEqual(["Finance team", "set here"]);
  expect(await shown(page, "steward")).toEqual(["Ewa Zielinska (ERP)", "set here"]);
  expect(await liveEntryOn("source_system_id", system)).toMatchObject({ owner_text: "Finance team", steward_text: "Ewa Zielinska (ERP)" });

  // accents and letter case: the used name's spelling (R2 b)
  await openPeopleDialog(page);
  await stewardField(page).fill("ewa  zielinska (erp, outside infolabs)");
  await ownerField(page).fill("lukasz");
  await saveEntry(page);
  expect(await shown(page, "steward")).toEqual(["Ewa Zielińska (ERP, outside InfoLabs)", "set here"]);
  expect(await shown(page, "owner")).toEqual(["Łukasz", "set here"]);
});

// the 81st character: the field stops at 80 (step 3's change); a request with 81 is refused by the save
// (`tests/catalog-entry.test.ts`, "refuses a name over 80 characters")
test("S44-01: the fields stop at 80 characters; 80 saved with Polish letters", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const table = await demoId("source_table", "customers");
  await openItem(page, "source_table", table);
  await openPeopleDialog(page);
  const long = "Zespół źródeł danych – Łódź, Gdańsk i Kraków; opiekunowie hurtowni ".padEnd(80, "ż");
  expect(long).toHaveLength(80);
  await expect(ownerField(page)).toHaveAttribute("maxlength", "80");
  await ownerField(page).fill("");
  await ownerField(page).pressSequentially(`${long}x`);
  await expect(ownerField(page)).toHaveValue(long);
  await saveEntry(page);
  expect(await shown(page, "owner")).toEqual([long, "set here"]);
  expect((await liveEntryOn("source_table_id", table))?.owner_text).toBe(long);
});

test("S44-01: a requirement's owner is the model's, read only; its own steward is set here", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const req = await demoId("requirement", "REQ-101");
  await openItem(page, "requirement", req);
  expect(await shown(page, "owner")).toEqual(["Head of CRM", "from InfoMapper (the requirement's owner)"]);
  expect(await shown(page, "steward")).toEqual(["Not set", ""]);
  await openPeopleDialog(page);
  await expect(ownerField(page)).toHaveValue("Head of CRM");
  await expect(ownerField(page)).toHaveAttribute("readonly", "");
  await expect(entryDialog(page)).toContainText("Kept in InfoMapper, on the requirement.");
  await expect(stewardField(page)).toBeFocused();
  await expect(stewardField(page)).toHaveAttribute("placeholder", "A person or a group");
  await stewardField(page).fill("Anna Nowak");
  await saveEntry(page);
  expect(await shown(page, "steward")).toEqual(["Anna Nowak", "set here"]);
  expect(await liveEntryOn("requirement_id", req)).toMatchObject({ owner_text: null, steward_text: "Anna Nowak" });
});

test("S44-01: a mapping has no people of its own: no button, the dialog's line and no fields", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const m = await mappingOf("Sales Order");
  await openItem(page, "mapping", m.id);
  await expect(respSection(page).locator("h4")).toHaveText("Responsibility· the target attribute's");
  await expect(respButton(page)).toHaveCount(0);
  await drawer(page).getByTestId("button-catalog-edit").click();
  await expect(entryDialog(page).getByTestId("text-catalog-mapping-people")).toHaveText("A mapping has no owner or steward of its own: it shows its target attribute's.");
  await expect(ownerField(page)).toHaveCount(0);
  await expect(stewardField(page)).toHaveCount(0);
});

test("S44-01: Piotr, a Reviewer and a catalog editor in the demo, sets an owner", async ({ page }) => {
  await signInTo(page, "Piotr Wiśniewski");
  const entity = await demoId("entity", "Product");
  await openItem(page, "entity", entity);
  await openPeopleDialog(page);
  await ownerField(page).fill("Product management");
  await saveEntry(page);
  expect(await shown(page, "owner")).toEqual(["Product management", "set here"]);
  expect(await liveEntryOn("entity_id", entity)).toMatchObject({ owner_text: "Product management", created_by: SEED_IDS.userPiotr });
});

test("S44-01: a member without a role reads a shown workspace, and writes once made an editor", async ({ page }) => {
  await annaWithoutRole();
  await signInTo(page, "Anna Nowak");
  const { system } = await crmParts();
  await openItem(page, "source_system", system);
  await expect(drawer(page).getByTestId("text-drawer-no-role")).toBeVisible();
  expect(await shown(page, "owner")).toEqual(["Piotr Wiśniewski", "set here"]);
  await expect(respButton(page)).toHaveCount(0);

  await makeEditor(SEED_IDS.userAnna);
  await page.reload();
  await openPeopleDialog(page);
  await stewardField(page).fill("Data office");
  await saveEntry(page);
  expect(await shown(page, "steward")).toEqual(["Data office", "set here"]);
});

test("S44-01: an archived workspace and the details window read it without a button; a guest has no catalog", async ({ page, context }) => {
  await signInTo(page, "Łukasz");
  const { system } = await crmParts();
  const ref = itemRef("source_system", system);
  const win = await context.newPage();
  await win.goto(`/catalog/window?${new URLSearchParams({ org: SEED_IDS.orgInfoMate, item: ref, ch: "s44-window-1" }).toString()}`);
  await expect(win.getByTestId("section-drawer-responsibility").getByTestId("text-responsibility-name").first()).toHaveText("Piotr Wiśniewski");
  await expect(win.getByTestId("button-responsibility-edit")).toHaveCount(0);
  await win.close();

  await archive();
  await openItem(page, "source_system", system);
  await expect(drawer(page).getByTestId("text-drawer-workspace")).toContainText("(archived)");
  expect(await shown(page, "owner")).toEqual(["Piotr Wiśniewski", "set here"]);
  await expect(respButton(page)).toHaveCount(0);

  // Kasia: a guest in InfoMate's "Retail Co – DWH", a member of Retail Co, which holds no licence
  await page.context().clearCookies();
  await signInTo(page, "Kasia Zielińska");
  await page.goto(catalogUrl());
  await expect(notFoundPage(page)).toBeVisible();
});
