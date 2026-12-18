// S64-04 (AC-7; D-S5, D-S6, D-T5): «Add context…» adds its cards in one undo step («Add the context of {name}»): sources
// in columns to the left of the object by distance, none on a card already there nor on another; afterwards the object and
// everything added are selected and in view; Undo takes every added card off again.

import { expect, test } from "./fixtures";
import { expectToast, openCanvas, RETAIL, signInAs, store } from "../slice-01a/helpers";
import { hydrated } from "../slice-09/helpers";
import { undoButton } from "../slice-12a/helpers";
import { cardMenu, choose, contextDialog, expectedGroups, inOm, itemsOf, STAR, stepsOf, takeOff } from "./helpers";
import { contextDefaults } from "../../src/domain/model/context";

test.use({ seed: "full" });

test("S64-04: adding in one undo step, placed without overlaps left of the object, selected and in view; Undo removes every added card", async ({ page }) => {
  const dim = (await store().model.load(RETAIL)).entities.find((e) => e.name === "Dim Customer")!;
  // the star shows the logical model: its whole chain up is taken off first, so the columns by distance show
  await takeOff(STAR, (await stepsOf({ kind: "entity", id: dim.id }, "up", false)).map((s) => s.id));
  const options = { ...contextDefaults("dimensional"), far: "chain" as const };
  const expected = await expectedGroups(STAR, { kind: "entity", id: dim.id }, options);
  expect(new Set(expected.sources.map((c) => c.distance)).size).toBeGreaterThan(1);
  const before = await itemsOf(STAR);

  await signInAs(page, "Łukasz");
  await openCanvas(page, inOm(STAR), { x: 20, y: 20, zoom: 0.5 });
  await hydrated(page);
  await (await cardMenu(page, "Dim Customer")).getByTestId("toolbox-add-context").click();
  await choose(page, "seg-context-far", "chain");
  await expect(contextDialog(page).getByTestId("context-preview")).toHaveAttribute("data-total", String(expected.total));
  await contextDialog(page).getByTestId("button-context-add").click();
  await expect(contextDialog(page)).toHaveCount(0);
  await expectToast(page, `Added ${expected.total} cards around Dim Customer.`);

  // every card is stored, left of the object, farther ones farther left
  await expect.poll(async () => (await itemsOf(STAR)).length).toBe(before.length + expected.total);
  const after = await itemsOf(STAR);
  const anchor = after.find((i) => i.entity_id === dim.id)!;
  const xOf = (id: string) => after.find((i) => i.entity_id === id || i.source_table_id === id)!.x;
  for (const c of expected.sources) expect(xOf(c.id), c.id).toBeLessThan(anchor.x);
  const distances = [...new Set(expected.sources.map((c) => c.distance!))].sort((a, b) => a - b);
  for (let k = 1; k < distances.length; k++) {
    const nearer = expected.sources.filter((c) => c.distance === distances[k - 1]).map((c) => xOf(c.id));
    const farther = expected.sources.filter((c) => c.distance === distances[k]).map((c) => xOf(c.id));
    expect(Math.max(...farther)).toBeLessThan(Math.min(...nearer));
  }

  // drawn without overlaps; the object and everything added selected (D-S5) and in view
  const nodes = page.locator(".react-flow__node").filter({ has: page.locator("[data-card]") });
  await expect(nodes).toHaveCount(after.filter((i) => !i.requirement_id).length);
  const boxes = await nodes.evaluateAll((els) => els.map((el) => el.getBoundingClientRect()).map((r) => ({ x: r.x, y: r.y, w: r.width, h: r.height })));
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) {
      const [a, b] = [boxes[i]!, boxes[j]!];
      expect(a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y, `cards ${i} and ${j} overlap`).toBe(false);
    }
  await expect(page.getByTestId("selection-count")).toHaveText(`${expected.total + 1} items selected`);
  const area = (await page.getByTestId("area-canvas").boundingBox())!;
  for (const c of expected.sources) {
    const name = c.kind === "entity" ? (await store().model.load(RETAIL)).entities.find((e) => e.id === c.id)!.name : (await store().model.load(RETAIL)).sourceTables.find((t) => t.id === c.id)!.name;
    const box = (await page.locator(".react-flow__node").filter({ has: page.getByTestId("card-name").getByText(name, { exact: true }) }).boundingBox())!;
    expect(box.x >= area.x - 1 && box.y >= area.y - 1 && box.x + box.width <= area.x + area.width + 1, `${name} in view`).toBe(true);
  }

  // one undo step takes them all off
  await undoButton(page).click();
  await expect.poll(async () => (await itemsOf(STAR)).length).toBe(before.length);
  await expect(nodes).toHaveCount(before.filter((i) => !i.requirement_id).length);
});
