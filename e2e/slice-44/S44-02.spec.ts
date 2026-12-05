// S44-02 (slice 44, step 3): inheritance and where a value comes from. Two chains (source system → table → column,
// entity → attribute), the nearest parent per role; "inherited from {parent}" a link that opens the parent in the
// drawer ("← Back" returns); a table setting its own steward; an attribute inheriting from its entity; a mapping showing
// its target attribute's; the empty field's placeholder; clearing a field back to inherited; a parent's change on every
// child at once; no Responsibility on a concept, a relationship, a classification, a stereotype or a dimensional mapping;
// a fact's from its entity's entry. The demo with slice 44's owners and stewards (CRM: Piotr Wiśniewski and Anna Nowak;
// Sales Order: Finance team).

import { expect, test } from "./fixtures";
import {
  crmParts,
  demoId,
  drawer,
  expectDrawerAt,
  grantCatalogLicence,
  itemRef,
  mappingOf,
  openItem,
  openPeopleDialog,
  ownerField,
  peopleHint,
  respSection,
  roleSource,
  saveEntry,
  shown,
  signInTo,
  starRows,
  stewardField,
} from "./helpers";
import { classificationOf, RETAIL } from "../slice-42/helpers";

test.beforeEach(async () => {
  await grantCatalogLicence();
});

test("S44-02: a table and a column take CRM's, 'inherited from CRM' opens CRM in the drawer and Back returns", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const crm = await crmParts();
  const tableRef = await openItem(page, "source_table", crm.table);
  expect(await shown(page, "owner")).toEqual(["Piotr Wiśniewski", "inherited from CRM"]);
  expect(await shown(page, "steward")).toEqual(["Anna Nowak", "inherited from CRM"]);
  await expect(roleSource(page, "owner")).toHaveAttribute("data-kind", "source_system");

  await openItem(page, "source_column", crm.column);
  expect(await shown(page, "owner")).toEqual(["Piotr Wiśniewski", "inherited from CRM"]);
  await roleSource(page, "owner").click();
  await expectDrawerAt(page, itemRef("source_system", crm.system), "CRM");
  expect(await shown(page, "owner")).toEqual(["Piotr Wiśniewski", "set here"]);
  await drawer(page).getByTestId("button-drawer-back").click();
  await expectDrawerAt(page, itemRef("source_column", crm.column));
  expect(tableRef).toBe(itemRef("source_table", crm.table));
});

test("S44-02: a table sets its own steward; its column takes the table's, its owner still CRM's; the placeholders", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const crm = await crmParts();
  await openItem(page, "source_table", crm.table);
  await openPeopleDialog(page);
  await expect(ownerField(page)).toHaveAttribute("placeholder", "Empty: inherit from CRM (Piotr Wiśniewski)");
  await expect(stewardField(page)).toHaveAttribute("placeholder", "Empty: inherit from CRM (Anna Nowak)");
  await expect(peopleHint(page)).toContainText("Both are optional. Left empty, the item follows its system; set here, it keeps its own.");
  await stewardField(page).fill("Kasia Zielińska");
  await saveEntry(page);
  expect(await shown(page, "steward")).toEqual(["Kasia Zielińska", "set here"]);
  expect(await shown(page, "owner")).toEqual(["Piotr Wiśniewski", "inherited from CRM"]);

  await openItem(page, "source_column", crm.column);
  expect(await shown(page, "steward")).toEqual(["Kasia Zielińska", "inherited from customers"]);
  expect(await shown(page, "owner")).toEqual(["Piotr Wiśniewski", "inherited from CRM"]);
  await openPeopleDialog(page);
  await expect(ownerField(page)).toHaveAttribute("placeholder", "Empty: inherit from customers (Piotr Wiśniewski, set on CRM)");
  await expect(stewardField(page)).toHaveAttribute("placeholder", "Empty: inherit from customers (Kasia Zielińska)");
});

test("S44-02: clearing a field brings the inherited value back", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const crm = await crmParts();
  await openItem(page, "source_table", crm.table);
  await openPeopleDialog(page);
  await ownerField(page).fill("Data office");
  await saveEntry(page);
  expect(await shown(page, "owner")).toEqual(["Data office", "set here"]);
  await openPeopleDialog(page);
  await ownerField(page).fill("");
  await saveEntry(page);
  expect(await shown(page, "owner")).toEqual(["Piotr Wiśniewski", "inherited from CRM"]);
});

test("S44-02: an attribute takes its entity's; an entity without one says 'not set'; a mapping shows its target's", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const m = await mappingOf("Sales Order");
  await openItem(page, "attribute", await demoId("attribute", m.attribute, "Sales Order"));
  expect(await shown(page, "owner")).toEqual(["Finance team", "inherited from Sales Order"]);
  expect(await shown(page, "steward")).toEqual(["Not set", ""]);
  await openPeopleDialog(page);
  await expect(ownerField(page)).toHaveAttribute("placeholder", "Empty: inherit from Sales Order (Finance team)");
  await expect(stewardField(page)).toHaveAttribute("placeholder", "Empty: inherit from Sales Order (not set)");
  await page.keyboard.press("Escape");

  await openItem(page, "mapping", m.id);
  expect(await shown(page, "owner")).toEqual(["Finance team", `from Sales Order.${m.attribute}, the mapping's target`]);
  await expect(roleSource(page, "owner")).toHaveAttribute("data-kind", "attribute");
  // the system has no parent
  await openItem(page, "source_system", (await crmParts()).system);
  await openPeopleDialog(page);
  await page.keyboard.press("Escape");
});

test("S44-02: a change on a parent shows at once on every child that inherits", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const crm = await crmParts();
  await openItem(page, "source_system", crm.system);
  await openPeopleDialog(page);
  await ownerField(page).fill("Customer data office");
  await saveEntry(page);
  await openItem(page, "source_column", crm.column);
  expect(await shown(page, "owner")).toEqual(["Customer data office", "inherited from CRM"]);
});

// a concept, a relationship and a stereotype: the unit tests (`tests/catalog-responsibility.test.ts`), the same function
test("S44-02: no Responsibility on a dimensional mapping or a classification; a fact has its entity's, its measure inherits it", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const star = await starRows();
  await openItem(page, "cube_mapping", star.mapping);
  await expect(respSection(page)).toHaveCount(0);
  await openItem(page, "classification", await classificationOf(RETAIL, "Business key"));
  await expect(respSection(page)).toHaveCount(0);
  await openItem(page, "fact", star.fact);
  expect(await shown(page, "owner")).toEqual(["Not set", ""]);
  await openPeopleDialog(page);
  await ownerField(page).fill("Sales controlling");
  await saveEntry(page);
  expect(await shown(page, "owner")).toEqual(["Sales controlling", "set here"]);
  await openItem(page, "measure", star.measure);
  expect(await shown(page, "owner")).toEqual(["Sales controlling", "inherited from Fact Sales"]);
});
