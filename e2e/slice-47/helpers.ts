// Slice 47's helpers: the demo's objects by name, the view as React Flow holds it, "Show on canvas" and the other ends'
// icons, and what the details panel shows.

import { expect, type Locator, type Page } from "@playwright/test";
import { canvasUrl, loadModel, RETAIL, SEED_IDS, store } from "../slice-01a/helpers";
import { STAR } from "../slice-15a/helpers";

export { STAR };
/** Customer & orders in Customer 360 (its only canvas) and in Order management (with Order lines & products and Sales star). */
export const CO_C360 = canvasUrl();
export const CO_OM = canvasUrl(SEED_IDS.canvasCustomerOrders, SEED_IDS.projOrderManagement);

export async function entityId(name: string): Promise<string> {
  const m = await loadModel(RETAIL);
  return m.entities.find((e) => e.name === name && e.model_level === "logical")!.id;
}
export async function attributeId(entity: string, attribute: string): Promise<string> {
  const m = await loadModel(RETAIL);
  const e = m.entities.find((x) => x.name === entity && x.model_level === "logical")!;
  return m.attributes.find((a) => a.entity_id === e.id && a.name === attribute)!.id;
}
export async function tableId(name: string): Promise<string> {
  return (await loadModel(RETAIL)).sourceTables.find((t) => t.name === name)!.id;
}
export async function columnId(table: string, column: string): Promise<string> {
  const m = await loadModel(RETAIL);
  const t = m.sourceTables.find((x) => x.name === table)!;
  return m.sourceColumns.find((c) => c.source_table_id === t.id && c.name === column)!.id;
}
/** A canvas item of an entity or a table, as stored. */
export async function itemOf(canvasId: string, targetId: string) {
  return (await store().canvasItems.listOfCanvas(RETAIL, canvasId)).find((i) => i.entity_id === targetId || i.source_table_id === targetId);
}

/** The view React Flow holds now. */
export async function viewOf(page: Page): Promise<{ x: number; y: number; zoom: number }> {
  const t = await page.locator(".react-flow__viewport").evaluate((el) => (el as HTMLElement).style.transform);
  const m = /translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([\d.]+)\)/.exec(t)!;
  return { x: Number(m[1]), y: Number(m[2]), zoom: Number(m[3]) };
}
/** Waits until the view has settled (two reads 150 ms apart agree) and answers it. */
export async function settledView(page: Page): Promise<{ x: number; y: number; zoom: number }> {
  let last = await viewOf(page);
  await expect
    .poll(async () => {
      await page.waitForTimeout(150);
      const now = await viewOf(page);
      const same = Math.abs(now.x - last.x) < 0.5 && Math.abs(now.y - last.y) < 0.5 && Math.abs(now.zoom - last.zoom) < 1e-4;
      last = now;
      return same;
    })
    .toBe(true);
  return last;
}
export const expectZoom = (page: Page, zoom: number) => expect.poll(async () => (await viewOf(page)).zoom).toBeCloseTo(zoom, 3);

export const inspector = (page: Page) => page.getByTestId("panel-inspector");
export const showButton = (page: Page): Locator => inspector(page).getByTestId("button-show-on-canvas");
/** What the details panel shows: its kind and the object's name where it has a field for it. */
export const panelShows = (page: Page) =>
  inspector(page).evaluate((p) => {
    const v = (id: string) => (p.querySelector(`[data-testid="${id}"]`) as HTMLInputElement | null)?.value;
    if (p.querySelector("[data-testid='panel-attribute']")) return `attribute:${v("input-attribute-name")}`;
    if (p.querySelector("[data-testid='panel-entity']")) return `entity:${v("input-entity-name")}`;
    if (p.querySelector("[data-testid='panel-source-column']")) return `column:${p.querySelector("[data-testid='panel-source-column'] h2")?.textContent}`;
    if (p.querySelector("[data-testid='panel-source-table']")) return `table:${p.querySelector("[data-testid='panel-source-table'] h2")?.textContent}`;
    if (p.querySelector("[data-testid='panel-mapping']")) return "mapping";
    if (p.querySelector("[data-testid='panel-cube-mapping']")) return "cube-mapping";
    if (p.querySelector("[data-testid='panel-relationship']")) return "relationship";
    if (p.querySelector("[data-testid='panel-requirement']")) return `req:${v("input-req-key")}`;
    return "none";
  });
export const expectPanel = (page: Page, shows: string) => expect.poll(() => panelShows(page)).toBe(shows);

/** A canvas's address with an arrival (`row=`, `card=entity:`, …), Customer & orders in Customer 360 by default. */
export const arrive = (query: string, url = CO_C360) => `${url}?${query}`;
/** The flash of a shown row or card (the overlay's rectangle, 700 ms). */
export const rowFlash = (page: Page) => page.getByTestId("row-moved");
export const cardFlash = (page: Page) => page.getByTestId("card-shown");
/** A point's place on the screen relative to the canvas's middle below the toolbar, in px. */
export async function offCentre(page: Page, target: Locator): Promise<{ dx: number; dy: number }> {
  const area = (await page.getByTestId("area-canvas").boundingBox())!;
  const b = (await target.boundingBox())!;
  const top = 70;
  return { dx: b.x + b.width / 2 - (area.x + area.width / 2), dy: b.y + b.height / 2 - (area.y + top + (area.height - top) / 2) };
}

/**
 * Opens a canvas address with an arrival at a remembered view: slice 1a's `openCanvas` keys the view by the address
 * after "/c/", so the canvas's id is taken without the query here.
 */
export async function openArriving(page: Page, url: string, view: { x: number; y: number; zoom: number }): Promise<void> {
  const [path] = url.split("?");
  await page.goto("/sign-in");
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [`infomapper:view:${path!.split("/c/")[1]}`, JSON.stringify({ ...view, y: view.y + 50 })] as const);
  await page.goto(url);
  await expect(page.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
}
