// Slice 64's steps: the person's hidden canvases as stored, the tab strip and the tiles, and «Add context…»'s dialog with
// what the domain says it should show for the same canvas (AD-42's one lineage function over the e2e data file).

import { expect, type Page } from "@playwright/test";
import { readDb } from "../../src/data/local/file";
import { catalogLineage, CATALOG_TABLES } from "../../src/compose/catalog";
import { contextGroups, type ContextGroups, type ContextOptions } from "../../src/domain/model/context";
import { workspaceSnapshotOf, type StoredRows } from "../../src/domain/model/workspace-model";
import type { ModuleTable } from "../../src/domain/types";
import { E2E_DB } from "../config";
import { canvasUrl, RETAIL, SEED_IDS, store } from "../slice-01a/helpers";
import { asLukasz } from "../slice-01b/helpers";
import { removeFromCanvas } from "../../src/domain/commands/canvas-item";
import { canvasTab, openCanvasMenu, tabNames } from "../slice-02a/helpers";
import { STAR } from "../slice-15a/helpers";

export { canvasTab, openCanvasMenu, tabNames, STAR };
export const OM = SEED_IDS.projOrderManagement;
export const CO = "Customer & orders";
export const OL = "Order lines & products";
export const STAR_NAME = "Sales star";
export const CO_ID = SEED_IDS.canvasCustomerOrders;
export const OL_ID = SEED_IDS.canvasOrderLines;
export const inOm = (canvasId: string) => canvasUrl(canvasId, OM);
export const OM_HOME = `/w/${RETAIL}/p/${OM}`;

/** The person's live hides as stored, "{project}:{canvas}", sorted. */
export async function hiddenStored(userId: string = SEED_IDS.userLukasz): Promise<string[]> {
  return (await store().canvases.hiddenTabs(RETAIL, userId)).map((r) => `${r.project_id}:${r.canvas_id}`).sort();
}

/** The canvas's live items as stored (cards and requirement cards). */
export async function itemsOf(canvasId: string) {
  return (await store().canvasItems.listOfCanvas(RETAIL, canvasId)).filter((i) => i.deleted_at === null);
}

/** Test data: takes the cards of these entities or tables off a canvas, as «Remove from this canvas» does. */
export async function takeOff(canvasId: string, targetIds: readonly string[]) {
  for (const item of await itemsOf(canvasId)) {
    if (!targetIds.includes(item.entity_id ?? item.source_table_id ?? "")) continue;
    await asLukasz((ctx, access) => removeFromCanvas(ctx, access, { item }, { canvasItemId: item.id, expectedVersion: item.version }));
  }
}

/** The entities or tables one or all steps up or down from an object, by AD-42's lineage over the e2e data file. */
export async function stepsOf(start: { kind: "entity" | "source_table"; id: string }, direction: "up" | "down", oneStep: boolean) {
  const db = (await readDb(E2E_DB)) as unknown as Record<string, unknown[]>;
  const snapshot = workspaceSnapshotOf<ModuleTable>(db as unknown as StoredRows, RETAIL, Object.fromEntries(CATALOG_TABLES.map((t) => [t, db[t] ?? []])) as never)!;
  const s = catalogLineage(snapshot).index.stepsOf(start, direction, { oneStep })!;
  return [...s.entities, ...s.tables];
}

export const hiddenButton = (page: Page) => page.getByTestId("button-hidden-tabs");
export const tile = (page: Page, name: string) => page.getByTestId("tile-canvas").filter({ has: page.getByTestId("tile-canvas-name").getByText(name, { exact: true }) });
export const temporaryTab = (page: Page) => page.locator('[data-testid="tab-canvas"][data-temporary="true"]');

// ---- «Add context…» ----

export const contextDialog = (page: Page) => page.getByTestId("dialog-add-context");
/** The value a segmented control of the dialog shows pressed. */
export const pressed = (page: Page, seg: string) => contextDialog(page).getByTestId(seg).locator('button[aria-pressed="true"]').getAttribute("data-value");
export async function choose(page: Page, seg: string, value: string) {
  await contextDialog(page).getByTestId(seg).locator(`button[data-value="${value}"]`).click();
  await expect(contextDialog(page).getByTestId(seg).locator(`button[data-value="${value}"]`)).toHaveAttribute("aria-pressed", "true");
}

/** What the domain says the dialog shows for an object on a canvas, read from the e2e data file as it is now. */
export async function expectedGroups(canvasId: string, start: { kind: "entity" | "source_table"; id: string }, options: ContextOptions): Promise<ContextGroups & { names: (ids: readonly { kind: string; id: string }[]) => string[] }> {
  const db = (await readDb(E2E_DB)) as unknown as Record<string, unknown[]>;
  const snapshot = workspaceSnapshotOf<ModuleTable>(db as unknown as StoredRows, RETAIL, Object.fromEntries(CATALOG_TABLES.map((t) => [t, db[t] ?? []])) as never)!;
  const { index, requirements } = catalogLineage(snapshot);
  const items = snapshot.canvasItems.filter((i) => i.canvas_id === canvasId && i.deleted_at === null);
  const onCanvas = {
    entities: new Set(items.flatMap((i) => (i.entity_id ? [i.entity_id] : []))),
    tables: new Set(items.flatMap((i) => (i.source_table_id ? [i.source_table_id] : []))),
    requirements: new Set(items.flatMap((i) => (i.requirement_id ? [i.requirement_id] : []))),
  };
  const g = contextGroups({ start, lineage: index, requirements, relationships: snapshot.model.relationships, onCanvas }, options)!;
  const nameOf = (c: { kind: string; id: string }) => {
    if (c.kind === "entity") return snapshot.model.entities.find((e) => e.id === c.id)!.name;
    if (c.kind === "source_table") return snapshot.model.sourceTables.find((t) => t.id === c.id)!.name;
    const r = requirements.byId.get(c.id)!;
    return `${r.key} ${r.name}`;
  };
  return { ...g, names: (ids) => ids.slice(0, 12).map(nameOf) };
}

/** The dialog's preview against the domain's answer: the totals and every group's first names, in order. */
export async function expectPreview(page: Page, canvasId: string, start: { kind: "entity" | "source_table"; id: string }, options: ContextOptions) {
  const g = await expectedGroups(canvasId, start, options);
  const preview = contextDialog(page).getByTestId("context-preview");
  await expect(preview).toHaveAttribute("data-total", String(g.total));
  await expect(preview).toHaveAttribute("data-here", String(g.here));
  for (const key of ["sources", "targets", "related", "requirements"] as const) {
    const group = preview.getByTestId(`context-group-${key}`);
    if (!g[key].length) await expect(group).toHaveCount(0);
    else await expect(group.getByTestId("context-name")).toHaveText(g.names(g[key]));
  }
  return g;
}

/** Right-clicks a card's header and answers the open toolbox. */
export async function cardMenu(page: Page, name: string) {
  const head = page.locator(".react-flow__node").filter({ has: page.getByTestId("card-name").getByText(name, { exact: true }) }).locator(".c-head");
  const box = (await head.boundingBox())!;
  await page.mouse.click(box.x + 20, box.y + 10, { button: "right" });
  const menu = page.getByTestId("menu-toolbox");
  await expect(menu).toBeVisible();
  return menu;
}
