// Slice 46's helpers: what the details panel showed, frame by frame, between two moves (B3); the page's text selection
// (B3); the action answer's revalidation header (B1); a column made an input of a mapping as test data, by a path that
// settles nothing (B6, a change left open as before slice 46).

import type { Locator, Page } from "@playwright/test";
import { buildWriteSet, nextVersion, type Write } from "../../src/domain/changes";
import { uuidv7 } from "../../src/domain/ids";
import { loadModel, SEED_IDS, store } from "../slice-01a/helpers";

export const RETAIL = SEED_IDS.wsRetailDwh;

/**
 * Starts watching what the details panel shows on every animation frame (its panel's test id and first heading or
 * field), until `stop` is read: a move that shows something in between leaves it in the list.
 */
export async function watchPanel(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as unknown as { __imPanelSeen: string[]; __imPanelWatch: boolean };
    w.__imPanelSeen = [];
    w.__imPanelWatch = true;
    let last = "";
    const tick = () => {
      const p = document.querySelector('[data-testid="panel-inspector"]');
      const inner = p?.querySelector('[data-testid^="panel-"], [data-testid="inspector-overview"]');
      const seen = inner ? (inner.getAttribute("data-testid") ?? "?") : "none";
      if (seen !== last) w.__imPanelSeen.push((last = seen));
      if (w.__imPanelWatch) requestAnimationFrame(tick);
    };
    tick();
  });
}

/** Stops the watch and answers what the panel showed, in order, each change once. */
export const panelSeen = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const w = window as unknown as { __imPanelSeen: string[]; __imPanelWatch: boolean };
    w.__imPanelWatch = false;
    return w.__imPanelSeen;
  });

/** The page's selected text. */
export const selectedText = (page: Page): Promise<string> => page.evaluate(() => window.getSelection()?.toString() ?? "");

/** A double click in the middle of an element, with the real mouse (as a person selects a word). */
export async function doubleClickOn(page: Page, target: Locator): Promise<void> {
  const box = (await target.boundingBox())!;
  await page.mouse.dblclick(box.x + Math.min(box.width / 2, 12), box.y + box.height / 2);
}

/** Next.js's revalidation kind of a server action's answer: 0 (none), 1 or 2 (a fresh page came with it). */
export const revalidationOf = async (headers: Record<string, string>): Promise<number> => Number(JSON.parse(headers["x-action-revalidated"] ?? "0"));

/**
 * Test data: `column` (table.name) becomes a further input of the mapping to `attribute` (Entity.attr), written straight
 * into the store, as before slice 46 a path that settled nothing would leave it: the column's open "new column" change
 * stays open.
 */
export async function inputWithoutSettling(attribute: string, column: string, rule: string): Promise<void> {
  const model = await loadModel(RETAIL);
  const [entityName, attributeName] = attribute.split(".");
  const [tableName, columnName] = column.split(".");
  const entity = model.entities.find((e) => e.name === entityName)!;
  const a = model.attributes.find((x) => x.entity_id === entity.id && x.name === attributeName)!;
  const table = model.sourceTables.find((t) => t.name === tableName)!;
  const c = model.sourceColumns.find((x) => x.source_table_id === table.id && x.name === columnName)!;
  const mapping = model.mappings.find((m) => m.attribute_id === a.id)!;
  const inputs = model.mappingInputs.filter((i) => i.mapping_id === mapping.id);
  const ctx = { actorId: SEED_IDS.userLukasz, now: new Date().toISOString(), newId: () => uuidv7() };
  const writes: Write[] = [
    { kind: "update", table: "mapping", before: mapping, row: nextVersion(ctx, mapping, { kind: "transform", rule_expression: rule }) },
    {
      kind: "insert",
      table: "mapping_input",
      row: { id: uuidv7(), workspace_id: RETAIL, mapping_id: mapping.id, source_column_id: c.id, sort_order: inputs.length, version: 1, created_at: ctx.now, created_by: ctx.actorId, updated_at: ctx.now, updated_by: ctx.actorId, deleted_at: null },
    },
  ];
  const applied = await store().apply(buildWriteSet(ctx, RETAIL, writes));
  if (!applied.ok) throw new Error(applied.error.message);
}
