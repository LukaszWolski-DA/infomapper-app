// S47-01: every element panel has "Show on canvas"; on the open canvas it centres, selects and flashes the object; an
// attribute or a column shows its row, opening a collapsed card or a row filter that hides it (one undo step "Show
// row" for editors; in the browser only, nothing saved, for readers and reviewers: Łukasz's A2).

import { card, openCanvas, SEED_IDS, signInAs } from "../slice-01a/helpers";
import { setCard } from "../slice-06a/helpers";
import { recordToasts, toasts } from "../slice-09/helpers";
import { requirementByKey } from "../slice-04a/helpers";
import { loadModel } from "../slice-01a/helpers";
import { expect, test } from "./fixtures";
import {
  arrive,
  attributeId,
  columnId,
  tableId,
  cardFlash,
  entityId,
  expectPanel,
  expectZoom,
  inspector,
  itemOf,
  offCentre,
  rowFlash,
  settledView,
  showButton,
  STAR,
} from "./helpers";
import { openArriving } from "./helpers";

test("S47-01: the button is in every element panel", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const model = await loadModel();
  const customer = await entityId("Customer");
  const email = await attributeId("Customer", "email");
  const customers = await tableId("customers");
  const custId = await columnId("customers", "cust_id");
  const mapping = model.mappings.find((m) => m.attribute_id === email)!;
  const rel = model.relationships.find((r) => r.from_entity_id === customer)!;
  const req = model ? (await requirementByKey("REQ-104")).id : "";
  const panels: [string, string][] = [
    [`card=entity:${customer}`, "entity:Customer"],
    [`row=${email}`, "attribute:email"],
    [`card=source:${customers}`, "table:customers"],
    [`row=${custId}`, "column:cust_id"],
    [`map=${mapping.id}`, "mapping"],
    [`rel=${rel.id}`, "relationship"],
    [`req=${req}`, "req:REQ-104"],
  ];
  for (const [query, shows] of panels) {
    await openCanvas(page, arrive(query));
    await expectPanel(page, shows);
    await expect(showButton(page)).toBeEnabled();
    await expect(showButton(page)).toHaveText("Show on canvas");
    await expect(showButton(page)).toHaveAttribute("title", "Show it on this canvas");
  }
});

test("S47-01: on the open canvas a row is selected, brought to the middle at 100 % and flashed", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const email = await attributeId("Customer", "email");
  await openCanvas(page, arrive(`row=${email}`));
  await expectPanel(page, "attribute:email");
  // the fit takes the view far out; the row is still selected
  await page.getByTestId("button-zoom-fit").click();
  await expect.poll(async () => (await settledView(page)).zoom).toBeLessThan(0.7);
  await showButton(page).click();
  await expectZoom(page, 1);
  await expect(rowFlash(page)).toBeVisible();
  await settledView(page);
  const row = card(page, "Customer").locator(`[data-row="${email}"]`);
  const off = await offCentre(page, row);
  expect(Math.abs(off.dx)).toBeLessThan(4);
  expect(Math.abs(off.dy)).toBeLessThan(4);
  await expectPanel(page, "attribute:email");
});

test("S47-01: a card is shown and flashed, at its zoom when it is 70 % or more", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const customer = await entityId("Customer");
  await openArriving(page, arrive(`card=entity:${customer}`), { x: -2000, y: -2000, zoom: 0.8 });
  await expectPanel(page, "entity:Customer");
  await expectZoom(page, 0.8);
  await showButton(page).click();
  await expect(cardFlash(page)).toBeVisible();
  await settledView(page);
  await expectZoom(page, 0.8);
  const off = await offCentre(page, card(page, "Customer").locator(".c-head"));
  expect(Math.abs(off.dx)).toBeLessThan(4);
});

test("S47-01: a row in a collapsed card opens it, one undo step for an editor", async ({ page }) => {
  await setCard("Customer", { collapsed: true });
  await signInAs(page, "Łukasz");
  const customer = await entityId("Customer");
  const email = await attributeId("Customer", "email");
  await openCanvas(page, arrive(`card=entity:${customer}`));
  await expectPanel(page, "entity:Customer");
  await inspector(page).getByTestId("list-entity-attributes").getByText("email", { exact: true }).click();
  await expectPanel(page, "attribute:email");
  await expect(card(page, "Customer").locator(`[data-row="${email}"]`)).toHaveCount(0);
  await showButton(page).click();
  await expect(card(page, "Customer").locator(`[data-row="${email}"]`)).toBeVisible();
  await expect(rowFlash(page)).toBeVisible();
  await expect.poll(async () => (await itemOf(SEED_IDS.canvasCustomerOrders, customer))?.collapsed).toBe(false);
  // one undo step: Undo collapses it again
  await page.getByTestId("button-undo").click();
  await expect.poll(async () => (await itemOf(SEED_IDS.canvasCustomerOrders, customer))?.collapsed).toBe(true);
});

for (const who of ["Kasia Zielińska", "Piotr Wiśniewski"] as const) {
  test(`S47-01: ${who === "Kasia Zielińska" ? "a reader" : "a reviewer"} opens a collapsed card in the browser only, with no refusal`, async ({ page }) => {
    await setCard("Customer", { collapsed: true });
    await recordToasts(page);
    await signInAs(page, who);
    const customer = await entityId("Customer");
    const email = await attributeId("Customer", "email");
    // the button's path (an arrival's flash is over while the page is still loading)
    await openCanvas(page, arrive(`card=entity:${customer}`));
    await expectPanel(page, "entity:Customer");
    await inspector(page).getByTestId("list-entity-attributes").getByText("email", { exact: true }).click();
    await expectPanel(page, "attribute:email");
    await showButton(page).click();
    await expect(rowFlash(page)).toBeVisible();
    await expect(card(page, "Customer").locator(`[data-row="${email}"]`)).toBeVisible();
    // nothing saved, nothing refused
    await page.waitForTimeout(1000);
    expect((await itemOf(SEED_IDS.canvasCustomerOrders, customer))?.collapsed).toBe(true);
    expect(await toasts(page)).toEqual([]);
  });
}

test("S47-01: the star's fact is an entity panel with the button", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const { entityIdOf, starUrl } = await import("../slice-15a/helpers");
  await openCanvas(page, `${starUrl()}?card=entity:${entityIdOf("sales")}`);
  await expect(inspector(page).getByTestId("panel-entity")).toBeVisible();
  await expect(showButton(page)).toHaveAttribute("title", "Show it on this canvas");
  expect(STAR).toBeTruthy();
});
