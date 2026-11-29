// S40-01 (slice 40, step 3): Lineage in the drawer. "Lineage · source → model → requirement" after the characteristics:
// every layer the item touches, top to bottom with ↓ (Source tables, Source columns, Attributes, Entities, Dimensional
// attributes while InfoCube is on, Requirements and rules), each with its count and its nodes; a node opens its item in
// the same drawer with "← Back"; the item itself highlighted; "DQ rule"; the first 12, then "+{n} more" (a button since slice 41);
// requirements by their scope (C1); a dimension attribute reads "{Dim}.{attribute}" and opens its item (C3); nothing:
// "Nothing feeds or uses it yet."; a reader without a role still opens nodes.

import { expect, test } from "./fixtures";
import {
  addPerformanceTest,
  annaWithoutRole,
  countOf,
  demoId,
  drawer,
  drawerIn,
  drawerName,
  expectDrawerAt,
  expectNoSidewaysScroll,
  grantCatalogLicence,
  itemRef,
  layerKeys,
  layerOf,
  lineage,
  nodeNamed,
  nodes,
  openItem,
  renameEntity,
  signInTo,
  workspaceWithoutAnna,
} from "./helpers";
import { readDb } from "../../src/data/local/file";
import { LARGE_IDS } from "../../src/data/local/seed-large";
import { E2E_DB } from "../config";

test.beforeEach(async () => {
  await grantCatalogLicence();
});

test("S40-01: Customer's lineage: the layers with ↓, counts, the entity highlighted, a DQ rule, a node opens with ← Back", async ({ page }) => {
  await signInTo(page, "Łukasz");
  const ref = await openItem(page, "entity", await demoId("entity", "Customer"));
  const section = lineage(page);
  await expect(section.locator("h4")).toHaveText("Lineagesource → model → requirement");
  expect(await layerKeys(section)).toEqual(["tables", "columns", "attributes", "entities", "dimensional", "requirements"]);
  await expect(section.getByText("↓")).toHaveCount(5);
  // after the characteristics, before the connected items
  const order = await drawer(page).locator("section").evaluateAll((xs) => xs.map((x) => x.getAttribute("data-testid")));
  expect(order.indexOf("section-drawer-facts")).toBeLessThan(order.indexOf("section-drawer-lineage"));
  expect(order.indexOf("section-drawer-lineage")).toBeLessThan(order.indexOf("section-drawer-group"));
  const tables = layerOf(section, "tables");
  await expect(nodes(tables)).toHaveText(["CRM · customers", "WEB · web_users"]);
  expect(await countOf(tables)).toBe(2);
  await expect(nodeNamed(layerOf(section, "entities"), "Customer").first()).toHaveAttribute("data-current", "true");
  // requirements by their scope (C1), in the Requirements tab's order (by kind, then key): REQ-210 through the star;
  // REQ-103 a data quality rule
  const reqs = layerOf(section, "requirements");
  await expect(nodes(reqs)).toHaveText([/^REQ-101/, /^REQ-102/, /^REQ-210/, /^DQ ruleREQ-103/, /^REQ-105/]);
  await expect(nodeNamed(layerOf(section, "dimensional"), "Dim Customer.segment_code")).toBeVisible();
  // a node opens its item in the same drawer; ← Back returns
  await nodeNamed(tables, "CRM · customers").click();
  await expectDrawerAt(page, itemRef("source_table", await demoId("source_table", "customers")), "customers");
  await expect(nodeNamed(layerOf(lineage(page), "tables"), "CRM · customers")).toHaveAttribute("data-current", "true");
  await drawer(page).getByTestId("button-drawer-back").click();
  await expectDrawerAt(page, ref, "Customer");
});

test("S40-01: REQ-210 through the star: its dimensional attributes, its logical feeds and itself highlighted; a dimension attribute opens its dimension", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openItem(page, "requirement", await demoId("requirement", "REQ-210"));
  const section = lineage(page);
  await expect(nodeNamed(layerOf(section, "requirements"), "REQ-210")).toHaveAttribute("data-current", "true");
  const dim = layerOf(section, "dimensional");
  for (const name of ["Fact Sales.net_amount", "Dim Customer.segment_code", "Dim Date.month"]) await expect(nodeNamed(dim, name)).toBeVisible();
  // the logical attributes that feed them (D-70) and the inputs of net_amount's calculation's feeds (D-73)
  const attributes = layerOf(section, "attributes");
  for (const name of ["Customer.segment_code", "Order Line.quantity"]) await expect(nodeNamed(attributes, name)).toBeVisible();
  // C3: "{Dim}.{attribute}" opens the dimension, a measure opens itself
  await nodeNamed(dim, "Dim Customer.segment_code").click();
  await expect(drawerName(page)).toHaveText("Dim Customer");
  await expect(drawer(page).getByTestId("text-drawer-kind")).toHaveText("Dimension");
  await drawer(page).getByTestId("button-drawer-back").click();
  await nodeNamed(layerOf(lineage(page), "dimensional"), "Fact Sales.net_amount").click();
  await expect(drawer(page).getByTestId("text-drawer-kind")).toHaveText("Measure");
});

test("S40-01: a requirement on attributes, and a column: the source → model → requirement chain", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openItem(page, "requirement", await demoId("requirement", "REQ-102"));
  let section = lineage(page);
  await expect(nodes(layerOf(section, "attributes"))).toHaveText(["Customer.first_name", "Customer.last_name", "Customer.email"]);
  await expect(nodes(layerOf(section, "columns"))).toContainText(["customers.fname", "customers.lname", "customers.email_addr", "web_users.email"]);
  await openItem(page, "source_column", await demoId("source_column", "email_addr", "customers"));
  section = lineage(page);
  expect(await layerKeys(section)).toEqual(["tables", "columns", "attributes", "entities", "requirements"]);
  await expect(nodeNamed(layerOf(section, "columns"), "customers.email_addr")).toHaveAttribute("data-current", "true");
  // C1: REQ-101 links the entity only, so the column does not reach it
  await expect(nodes(layerOf(section, "requirements"))).toHaveText([/^REQ-102/, /^DQ ruleREQ-103/, /^REQ-105/]);
});

// slice 41 (S41-01, correction 6): "+{n} more" is a button now, which opens the lineage table from the item (S41-01.spec.ts)
test("S40-01: a big entity: the first 12 nodes, then +{n} more, a button since slice 41", async ({ page }) => {
  await addPerformanceTest();
  const db = await readDb(E2E_DB);
  const counts = new Map<string, number>();
  for (const a of db.attribute) if (a.workspace_id === LARGE_IDS.workspace && a.deleted_at === null) counts.set(a.entity_id, (counts.get(a.entity_id) ?? 0) + 1);
  const [entity] = [...counts].sort((a, b) => b[1] - a[1])[0]!;
  await signInTo(page, "Łukasz");
  await openItem(page, "entity", entity, LARGE_IDS.workspace);
  const attributes = layerOf(lineage(page), "attributes");
  await expect(nodes(attributes)).toHaveCount(12);
  const total = await countOf(attributes);
  expect(total).toBeGreaterThan(12);
  const more = attributes.getByTestId("text-lineage-more");
  await expect(more).toHaveText(`+${total - 12} more`);
  expect(await more.evaluate((e) => e.tagName)).toBe("BUTTON");
});

test("S40-01: nothing feeds or uses it yet", async ({ page }) => {
  const ws = await workspaceWithoutAnna("Lighthouse programme", "Lighthouse Beacon");
  await signInTo(page, "Łukasz");
  const db = await readDb(E2E_DB);
  const id = db.entity.find((e) => e.workspace_id === ws && e.name === "Lighthouse Beacon")!.id;
  await openItem(page, "entity", id, ws);
  await expect(lineage(page).getByTestId("text-lineage-empty")).toHaveText("Nothing feeds or uses it yet.");
  await expect(lineage(page).getByTestId("row-lineage-layer")).toHaveCount(0);
});

test("S40-01: a reader without a role still opens the nodes in the drawer", async ({ page }) => {
  await annaWithoutRole();
  await signInTo(page, "Anna Nowak");
  await openItem(page, "attribute", await demoId("attribute", "email", "Customer"));
  await expect(drawer(page).getByTestId("text-drawer-no-role")).toBeVisible();
  await nodeNamed(layerOf(lineage(page), "columns"), "customers.email_addr").click();
  await expect(drawerName(page)).toHaveText("email_addr");
});

test("S40-01: long names wrap in their nodes, at 1,280 and 390 px, and the drawer never scrolls sideways", async ({ page }) => {
  const long = "Customer master record across every channel, brand, country and the service desk of the whole group";
  await renameEntity("Customer", long);
  await signInTo(page, "Łukasz");
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await openItem(page, "source_column", await demoId("source_column", "email_addr", "customers"));
    await drawerIn(page);
    const node = nodeNamed(layerOf(lineage(page), "attributes"), `${long}.email`);
    await expect(node).toBeVisible();
    expect(await node.evaluate((e) => e.getBoundingClientRect().height), `${width}: the node wraps`).toBeGreaterThan(30);
    await expectNoSidewaysScroll(page, `${width}`);
  }
});
