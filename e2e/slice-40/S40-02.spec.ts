// S40-02 (slice 40, step 3): Impact in the drawer. "Impact · what depends on this" after Lineage, for a column, a table,
// a mapping, an attribute, an entity and a concept (and InfoCube's kinds, C5); "If it changes, {n} objects in {m} layers
// may be affected.", then each layer with something in it (Attributes fed, Calculated attributes, Dimensional
// attributes, Entities, Relationships, Requirements and rules, Canvases, Documents); the first 10, then "+{n} more";
// canvases are links only with a role; documents by S39-04's rule; "Nothing depends on it yet."; no Impact for a
// requirement, a relationship, a classification or a stereotype.

import { expect, test } from "./fixtures";
import {
  annaWithoutRole,
  countOf,
  demoId,
  drawer,
  drawerName,
  grantCatalogLicence,
  impact,
  layerKeys,
  layerOf,
  lineage,
  nodeNamed,
  nodes,
  openItem,
  signInTo,
  workspaceWithoutAnna,
} from "./helpers";
import { readDb } from "../../src/data/local/file";
import { E2E_DB } from "../config";

test.beforeEach(async () => {
  await grantCatalogLicence();
});

/** The summary's numbers and the layers' counts agree. */
async function expectSummary(page: Parameters<typeof impact>[0]) {
  const section = impact(page);
  const keys = (await layerKeys(section)) as string[];
  let total = 0;
  for (const k of keys) total += await countOf(layerOf(section, k));
  const objects = `${total} ${total === 1 ? "object" : "objects"}`;
  const layers = `${keys.length} ${keys.length === 1 ? "layer" : "layers"}`;
  await expect(section.getByTestId("text-impact-summary")).toHaveText(`If it changes, ${objects} in ${layers} may be affected.`);
}

test("S40-02: a column's impact up to the canvases and the documents; a canvas and a document are links", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openItem(page, "source_column", await demoId("source_column", "email_addr", "customers"));
  const section = impact(page);
  await expect(section.locator("h4")).toHaveText("Impactwhat depends on this");
  expect(await layerKeys(section)).toEqual(["fed", "entities", "requirements", "canvases", "documents"]);
  await expectSummary(page);
  await expect(nodes(layerOf(section, "fed"))).toHaveText(["Customer.email"]);
  // § 2.4: REQ-101 has Customer as its item, whose coverage follows Customer.email
  await expect(nodes(layerOf(section, "requirements"))).toHaveText([/^REQ-101/, /^REQ-102/, /^DQ ruleREQ-103/, /^REQ-105/]);
  const canvas = nodeNamed(layerOf(section, "canvases"), "Customer & orders").first();
  expect(await canvas.evaluate((e) => e.tagName)).toBe("A");
  await expect(canvas).toHaveAttribute("href", /\/w\/.+\/c\/.+from=catalog/);
  const document = nodes(layerOf(section, "documents")).filter({ hasText: "Retail Co – data dictionary" });
  await expect(document).toHaveAttribute("href", /\/w\/.+\/d\//);
  // the order: Lineage, then Impact
  const order = await drawer(page).locator("section").evaluateAll((xs) => xs.map((x) => x.getAttribute("data-testid")));
  expect(order.indexOf("section-drawer-lineage")).toBeLessThan(order.indexOf("section-drawer-impact"));
  // a node opens its item in the drawer
  await nodeNamed(layerOf(section, "fed"), "Customer.email").click();
  await expect(drawerName(page)).toHaveText("email");
});

test("S40-02: Customer with InfoCube on: the dimensional attributes it feeds, its relationships", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openItem(page, "entity", await demoId("entity", "Customer"));
  const section = impact(page);
  const keys = await layerKeys(section);
  expect(keys).toEqual(expect.arrayContaining(["dimensional", "entities", "relationships", "requirements", "canvases"]));
  await expect(nodeNamed(layerOf(section, "dimensional"), "Dim Customer.segment_code")).toBeVisible();
  await expect(nodeNamed(layerOf(section, "relationships"), "Customer places Sales Order")).toBeVisible();
  for (const k of keys as string[]) expect(await nodes(layerOf(section, k)).count()).toBeLessThanOrEqual(10);
  await expectSummary(page);
});

test("S40-02: Order Line.quantity feeds Fact Sales and, through its calculation, net_amount", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openItem(page, "attribute", await demoId("attribute", "quantity", "Order Line"));
  const dim = layerOf(impact(page), "dimensional");
  await expect(nodeNamed(dim, "Fact Sales.quantity")).toBeVisible();
  await expect(nodeNamed(dim, "Fact Sales.net_amount")).toBeVisible();
  await expect(nodeNamed(layerOf(impact(page), "requirements"), "REQ-210")).toBeVisible();
});

test("S40-02: a reader without a role: canvases are names, not links, and no documents", async ({ page }) => {
  await annaWithoutRole();
  await signInTo(page, "Anna Nowak");
  await openItem(page, "source_column", await demoId("source_column", "email_addr", "customers"));
  const section = impact(page);
  expect(await layerKeys(section)).toEqual(["fed", "entities", "requirements", "canvases"]);
  const canvas = nodes(layerOf(section, "canvases")).first();
  expect(await canvas.evaluate((e) => e.tagName)).toBe("SPAN");
  await expect(section.locator("a")).toHaveCount(0);
});

test("S40-02: no Impact for a requirement, a relationship or a classification; nothing depends on it yet", async ({ page }) => {
  await signInTo(page, "Łukasz");
  await openItem(page, "requirement", await demoId("requirement", "REQ-101"));
  await expect(lineage(page)).toBeVisible();
  await expect(impact(page)).toHaveCount(0);
  const db = await readDb(E2E_DB);
  const ws = db.workspace.find((w) => w.name === "Retail Co – DWH")!.id;
  const rel = db.relationship.find((r) => r.workspace_id === ws && r.label === "places")!;
  await openItem(page, "relationship", rel.id);
  await expect(lineage(page)).toBeVisible();
  await expect(impact(page)).toHaveCount(0);
  const pii = db.classification.find((c) => c.workspace_id === ws && c.code === "PII")!;
  await openItem(page, "classification", pii.id);
  await expect(lineage(page)).toHaveCount(0);
  await expect(impact(page)).toHaveCount(0);
  // an entity nothing depends on
  const other = await workspaceWithoutAnna("Lighthouse programme", "Lighthouse Beacon");
  const beacon = (await readDb(E2E_DB)).entity.find((e) => e.workspace_id === other && e.name === "Lighthouse Beacon")!;
  await openItem(page, "entity", beacon.id, other);
  await expect(impact(page).getByTestId("text-impact-empty")).toHaveText("Nothing depends on it yet.");
});
