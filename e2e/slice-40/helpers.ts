// Slice 40's helpers: the drawer's Lineage and Impact (S40-01, S40-02). Slice 39's helpers sign in, grant the licence,
// search and open the drawer; these read the two sections, their layers and nodes, and make a reader without a role in
// "Retail Co – DWH" (its switch on, Anna's role removed) as test data.

import { expect, type Page } from "@playwright/test";
import { readDb, writeDb } from "../../src/data/local/file";
import { E2E_DB } from "../config";
import { catalogUrl, drawer, expectDrawerAt, itemRef, RETAIL, SEED_IDS, showInCatalog } from "../slice-39/helpers";

export * from "../slice-39/helpers";

export const lineage = (page: Page) => drawer(page).getByTestId("section-drawer-lineage");
export const impact = (page: Page) => drawer(page).getByTestId("section-drawer-impact");
/** A section's layer by its key (`tables`, `columns`, `attributes`, `entities`, `dimensional`, `requirements`; Impact's `fed`, `calculated`, `relationships`, `canvases`, `documents`). */
export const layerOf = (section: ReturnType<typeof lineage>, key: string) => section.locator(`[data-testid="row-lineage-layer"][data-layer="${key}"]`);
export const layerKeys = (section: ReturnType<typeof lineage>) => section.getByTestId("row-lineage-layer").evaluateAll((xs) => xs.map((x) => x.getAttribute("data-layer")));
export const nodes = (layer: ReturnType<typeof layerOf>) => layer.getByTestId("node-lineage");
export const nodeNamed = (layer: ReturnType<typeof layerOf>, name: string) => nodes(layer).filter({ hasText: name });

/** Opens an item's drawer by its own address (slice 39, C7) and waits for its answer. */
export async function openItem(page: Page, kind: string, id: string, ws: string = RETAIL) {
  const ref = itemRef(kind, id, ws);
  await page.goto(catalogUrl({ item: ref }));
  await expectDrawerAt(page, ref);
  return ref;
}

/** Test data: Anna without a role in "Retail Co – DWH" (her membership removed), with its switch on so she reads it. */
export async function annaWithoutRole() {
  await showInCatalog(RETAIL, true);
  const db = await readDb(E2E_DB);
  db.workspace_member = db.workspace_member.filter((m) => !(m.workspace_id === RETAIL && m.user_id === SEED_IDS.userAnna));
  await writeDb(E2E_DB, db);
}

/** The number a layer's heading counts. */
export const countOf = async (layer: ReturnType<typeof layerOf>) => Number((await layer.getByTestId("text-lineage-count").textContent())!.replace(/,/g, ""));

/** No sideways scroll in the drawer or the page. */
export async function expectNoSidewaysScroll(page: Page, what: string) {
  expect(await drawer(page).evaluate((e) => e.scrollWidth - e.clientWidth), `${what}: the drawer`).toBeLessThanOrEqual(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${what}: the page`).toBeLessThanOrEqual(0);
}
