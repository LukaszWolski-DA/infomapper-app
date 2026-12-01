// S42-01 (slice 42, step 2): source systems as a kind of their own. The kind tab "Source systems" before "Source tables";
// a system's result (its name, "{n} source tables · {m} columns", its workspace); its details, read only: the definition
// (or "No definition in the model yet."), Source tables, Columns, Columns mapped, its tables as links with their column
// counts; Lineage and Impact through its tables (the one lineage function, the union of its tables'); Context; a table's
// "System" links to it; "Open as a table" starts from it with System, Source table, Source column, Mapping, Entity and
// Attribute; "Open in InfoMapper" opens a canvas showing its tables with the system selected (`?system=`); a reader
// without a role reads it all without the button. The full demo with InfoMate's licence.

import { expectSelected } from "../slice-06b/helpers";
import { expect, test } from "./fixtures";
import {
  annaWithoutRole,
  catalogUrl,
  cellTexts,
  countOf,
  drawer,
  drawerName,
  expectDrawerAt,
  expectTable,
  factOf,
  grantCatalogLicence,
  headers,
  impact,
  itemRef,
  kindTab,
  layerOf,
  lineage,
  nodes,
  openItem,
  RETAIL,
  rowNamed,
  searchFor,
  signInTo,
  systemId,
  tableKey,
  tablesOf,
} from "./helpers";
import { demoId } from "../slice-39/helpers";

test.beforeEach(async () => {
  await grantCatalogLicence();
});

const group = (page: Parameters<typeof drawer>[0], title: string) => drawer(page).getByTestId("section-drawer-group").filter({ has: page.locator("h4", { hasText: title }) });

test("S42-01: the 'Source systems' tab before 'Source tables'; CRM's result with its counts and workspace", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const crm = await systemId("CRM");
  const tables = await tablesOf(crm);
  const columns = tables.reduce((n, t) => n + t.columns, 0);
  // the whole organization in scope, so the result names its workspace
  await page.goto(catalogUrl());
  await searchFor(page, "crm");
  const labels = await page.getByTestId("tab-catalog-kind").evaluateAll((tabs) => tabs.map((t) => t.firstChild!.textContent));
  expect(labels.indexOf("Source systems")).toBe(labels.indexOf("Source tables") - 1);
  await kindTab(page, "systems").click();
  await expect(page.getByTestId("page-catalog")).toHaveAttribute("data-kind", "systems");
  const row = rowNamed(page, "source_system", "CRM");
  await expect(row.getByTestId("text-result-kind")).toHaveText("Source system");
  await expect(row.getByTestId("text-result-path")).toHaveText(`${tables.length} source tables · ${columns} columns`);
  await expect(row.getByTestId("text-result-workspace")).toHaveText("Retail Co – DWH");
});

test("S42-01: CRM's details: no definition yet, its counts, its tables with their columns; a table's System opens it", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const crm = await systemId("CRM");
  const tables = await tablesOf(crm);
  const ref = await openItem(page, "source_system", crm);
  await expect(drawerName(page)).toHaveText("CRM");
  await expect(drawer(page).getByTestId("text-drawer-kind")).toHaveText("Source system");
  await expect(drawer(page).getByTestId("text-drawer-source")).toHaveText("From InfoMapper · read only");
  await expect(drawer(page).getByTestId("section-drawer-text")).toContainText("No definition in the model yet.");
  await expect(factOf(page, "Source tables")).toHaveText(String(tables.length));
  await expect(factOf(page, "Columns")).toHaveText(String(tables.reduce((n, t) => n + t.columns, 0)));
  expect(Number(await factOf(page, "Columns mapped").textContent())).toBeGreaterThan(0);
  const links = group(page, "Source tables").getByTestId("button-drawer-link");
  // in the model's order (by name), each with its column count
  const shown = [...tables].sort((a, b) => a.name.localeCompare(b.name));
  await expect(links).toHaveText(shown.map((t) => `${t.name}${t.columns} columns`));
  // a table opens in the same drawer; its System is a link back to the system
  await links.filter({ hasText: "customers" }).first().click();
  await expectDrawerAt(page, itemRef("source_table", await demoId("source_table", "customers")), "customers");
  const system = factOf(page, "System").getByTestId("button-drawer-link");
  await expect(system).toHaveText("CRM");
  await system.click();
  await expectDrawerAt(page, ref, "CRM");
});

test("S42-01: CRM's lineage and impact through its tables; Context names the canvases showing them", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const crm = await systemId("CRM");
  const tables = await tablesOf(crm);
  await openItem(page, "source_system", crm);
  const tableNodes = nodes(layerOf(lineage(page), "tables"));
  await expect(tableNodes).toHaveText([...tables].sort((a, b) => a.name.localeCompare(b.name)).map((t) => `CRM · ${t.name}`));
  // its tables are the item's own
  for (const node of await tableNodes.all()) await expect(node).toHaveAttribute("data-current", "true");
  await expect(nodes(layerOf(lineage(page), "entities")).filter({ hasText: "Customer" }).first()).toBeVisible();
  expect(await countOf(layerOf(impact(page), "fed"))).toBeGreaterThan(0);
  await expect(drawer(page).getByTestId("link-drawer-canvas").first()).toContainText("Customer & orders");
});

test("S42-01: Open as a table starts from CRM with System, Source table, Source column, Mapping, Entity, Attribute", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const crm = await systemId("CRM");
  const ref = await openItem(page, "source_system", crm);
  await lineage(page).getByTestId("button-lineage-table").click();
  await expectTable(page, tableKey({ start: ref, cols: "system,table,col,map,entity,attr" }));
  expect(await headers(page)).toEqual(["System", "Source table", "Source column", "Mapping", "Entity", "Attribute"]);
  const systems = await cellTexts(page, "system");
  expect(systems.length).toBeGreaterThan(0);
  expect(new Set(systems)).toEqual(new Set(["CRM"]));
  // every column of its tables is a row, mapped or not (its untouched ones are gaps)
  const tables = new Set(await cellTexts(page, "table"));
  for (const t of await tablesOf(crm)) expect(tables, t.name).toContain(t.name);
});

test("S42-01: Open in InfoMapper opens a canvas showing CRM's tables with the system selected", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const crm = await systemId("CRM");
  await openItem(page, "source_system", crm);
  await drawer(page).getByTestId("button-open-in-infomapper").click();
  // the canvas reads its arrival parameters and drops them from the address (as S39-05)
  await expect(page).toHaveURL(new RegExp(`/w/${RETAIL}/p/[^/]+/c/[^/?]+$`));
  await expectSelected(page, "system:CRM");
});

test("S42-01: a reader without a role in a workspace whose switch is on reads CRM without the button", async ({ page }) => {
  await annaWithoutRole();
  await signInTo(page, "Anna Nowak");
  const crm = await systemId("CRM");
  await page.goto(catalogUrl({ item: itemRef("source_system", crm) }));
  await expectDrawerAt(page, itemRef("source_system", crm), "CRM");
  await expect(drawer(page).getByTestId("button-open-in-infomapper")).toHaveCount(0);
  await expect(drawer(page).getByTestId("text-drawer-no-role")).toBeVisible();
  await expect(factOf(page, "Source tables")).toHaveText(String((await tablesOf(crm)).length));
  await expect(nodes(layerOf(lineage(page), "tables")).first()).toContainText("CRM · ");
});
