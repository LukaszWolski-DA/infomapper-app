// S62-04 (slice 62, AC-6; L2, D-S8): the concept frames in L2's order, in one row to the right of what the canvas holds,
// each with its entities' cards; the view fitted to what was imported; the toast with Undo.

import { test, expect } from "./fixtures";
import { createLocalDataStore } from "../../src/data/local/store";
import { E2E_DB } from "../config";
import { CANVAS, importFile, openModelImport, RETAIL, sample, SEED_IDS } from "./helpers";

const canvasRows = async () => {
  const s = createLocalDataStore(E2E_DB);
  const [items, frames] = await Promise.all([s.canvasItems.listOfCanvas(RETAIL, SEED_IDS.canvasCustomerOrders), s.frames.listOfCanvas(RETAIL, SEED_IDS.canvasCustomerOrders)]);
  return { items, frames };
};

test("S62-04: the frames in one row to the right, the view on them, the toast with Undo", async ({ page }) => {
  const before = await canvasRows();
  const right = Math.max(...before.items.map((i) => i.x + (i.width ?? 256)), ...before.frames.map((f) => f.x + f.width));
  await openModelImport(page);
  await importFile(page, "bike-rental.yaml", sample("bike-rental.yaml"), /^Imported 4 concepts, 5 entities, 21 attributes and 5 relationships onto Customer & orders, with 5 foreign key copies\./);
  await expect(page.getByTestId("toast")).toContainText("Undo");

  const after = await canvasRows();
  const known = new Set(before.frames.map((f) => f.id));
  const added = after.frames.filter((f) => !known.has(f.id)).sort((a, b) => a.x - b.x);
  // L2: related concepts side by side, Rental between the three it relates
  expect(added.map((f) => f.name)).toEqual(["Customer_IMP", "Rental", "Fleet", "Station"]);
  expect(added[0]!.x).toBeGreaterThanOrEqual(right + 160);
  for (let i = 1; i < added.length; i++) expect(added[i]!.x).toBe(added[i - 1]!.x + added[i - 1]!.width + 96);
  expect(new Set(added.map((f) => f.y)).size).toBe(1);
  // every new card sits in its concept's frame (D-S8: one column up to two entities)
  const cards = after.items.filter((i) => added.some((f) => f.id === i.frame_id));
  expect(cards).toHaveLength(5);
  for (const c of cards) {
    const f = added.find((x) => x.id === c.frame_id)!;
    expect(c.x).toBeGreaterThanOrEqual(f.x);
    expect(c.x + 256).toBeLessThanOrEqual(f.x + f.width);
  }

  // the view shows what was imported: every new frame's name on the screen
  for (const f of added) await expect(page.getByTestId("frame").filter({ has: page.getByTestId("frame-name").getByText(f.name, { exact: true }) }).getByTestId("frame-name")).toBeInViewport();
  await expect(page.getByText(CANVAS).first()).toBeVisible();
});
