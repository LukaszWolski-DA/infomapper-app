// S60-03 (AC-3; D-S7, D-T4 to D-T6): a move, a rename and a mapping saved in one window show in the other window of the
// same browser and workspace within about a second, without a reload (the window's mark survives); a window's own saves
// never refresh it; a text being typed in the other window is kept and its refresh waits for it; a conflicting save is
// refused with the conflict line, as today. The time from the stored write to the other window is a figure, no bar.

import { expect, test, type Page } from "./fixtures";
import {
  canvasUrl,
  card,
  clickCard,
  countsOf,
  dragCardBy,
  loadItems,
  loadModel,
  markPage,
  noteTime,
  openCanvas,
  openWindowFromTab,
  pageMarked,
  placeOf,
  SEED_IDS,
  showsWithin,
  signInAs,
  WHOLE,
} from "./helpers";
import { conflictLine, otherValue } from "../slice-13/helpers";

const CO = "Customer & orders";
const WITHIN = { timeout: 3_000 };

/** Łukasz's canvas, and the same canvas in its own window, both drawn and marked. */
async function twoWindows(page: Page): Promise<Page> {
  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl(), WHOLE);
  const other = await openWindowFromTab(page, CO);
  await markPage(other);
  await markPage(page);
  return other;
}

/** The time a stored entity name was seen in the data file. */
async function storedName(name: string): Promise<number> {
  await expect.poll(async () => (await loadModel()).entities.some((e) => e.name === name && e.deleted_at === null)).toBe(true);
  return Date.now();
}

/** Renames the selected entity in its panel and leaves the field with Enter. */
async function rename(p: Page, to: string): Promise<void> {
  const field = p.getByTestId("input-entity-name");
  await field.fill(to);
  await field.press("Enter");
}

test("S60-03: a move, a rename and a mapping saved in one window show in the other within about a second, without a reload", async ({ page }) => {
  const other = await twoWindows(page);

  // a move: the card's place, which a move's own window never refreshes for
  const customer = (await loadModel()).entities.find((e) => e.name === "Customer")!;
  const before = (await loadItems(SEED_IDS.wsRetailDwh, SEED_IDS.canvasCustomerOrders)).find((i) => i.entity_id === customer.id)!;
  await dragCardBy(page, "Customer", 120, 40);
  await expect.poll(async () => (await loadItems()).find((i) => i.id === before.id)!.x).not.toBe(before.x);
  const moved = Date.now();
  const place = await placeOf(page, "Customer");
  noteTime("a move", await showsWithin(moved, () => expect.poll(() => placeOf(other, "Customer"), WITHIN).toBe(place)));

  // a rename
  await clickCard(page, "Customer");
  await rename(page, "Client");
  const renamed = await storedName("Client");
  noteTime("a rename", await showsWithin(renamed, () => expect(card(other, "Client")).toBeVisible(WITHIN)));

  // a mapping's status, saved in the other window this time
  const model = await loadModel();
  const client = model.entities.find((e) => e.name === "Client")!;
  const mapping = model.mappings.find((m) => m.status !== "approved" && model.attributes.some((a) => a.id === m.attribute_id && a.entity_id === client.id))!;
  await page.goto(`${canvasUrl()}?map=${mapping.id}`);
  await expect(page.getByTestId("panel-mapping")).toBeVisible();
  await markPage(page);
  await other.goto(`${canvasUrl()}?map=${mapping.id}`);
  await expect(other.getByTestId("panel-mapping")).toBeVisible();
  await markPage(other);
  const status = mapping.status === "draft" ? "In review" : "Draft";
  await other.getByTestId("panel-mapping").getByTestId("seg-mapping-status").getByRole("button", { name: status }).click();
  await expect.poll(async () => (await loadModel()).mappings.find((m) => m.id === mapping.id)!.status).toBe(status === "Draft" ? "draft" : "review");
  const mapped = Date.now();
  const pressed = page.getByTestId("panel-mapping").getByTestId("seg-mapping-status").locator('[aria-pressed="true"]');
  noteTime("a mapping", await showsWithin(mapped, () => expect(pressed).toHaveText(status, WITHIN)));

  // no reload anywhere; each window refreshed for the other's writes only
  expect(await pageMarked(page)).toBe(true);
  expect(await pageMarked(other)).toBe(true);
  // since both pages were opened on the mapping: the window that saved it neither heard nor refreshed for its own write
  const [mine, theirs] = [await countsOf(page), await countsOf(other)];
  expect(mine.signals).toBeGreaterThanOrEqual(1);
  expect(mine.refreshes).toBeGreaterThanOrEqual(1);
  expect(theirs).toEqual({ refreshes: 0, signals: 0 });
});

test("S60-03: text being typed is kept, and the refresh waits until it is sent", async ({ page }) => {
  const other = await twoWindows(page);
  // the other window types a new name for Sales Order and keeps the field
  await clickCard(other, "Sales Order");
  const typing = other.getByTestId("input-entity-name");
  await typing.click();
  await typing.press("End");
  await typing.pressSequentially(" X");

  await clickCard(page, "Customer");
  await rename(page, "Client");
  await storedName("Client");
  await expect.poll(async () => (await countsOf(other)).signals).toBeGreaterThanOrEqual(1);
  // it waits: no refresh while the text is not sent, the text and the focus as typed
  await expect(card(other, "Customer")).toBeVisible();
  expect((await countsOf(other)).refreshes).toBe(0);
  await expect(typing).toHaveValue("Sales Order X");
  await expect(typing).toBeFocused();

  // leaving the field sends it; then the other window shows the rename, and its own text is stored
  await typing.press("Enter");
  await storedName("Sales Order X");
  const sent = Date.now();
  noteTime("a rename after the typed text was sent", await showsWithin(sent, () => expect(card(other, "Client")).toBeVisible(WITHIN)));
  await expect(card(other, "Sales Order X")).toBeVisible();
  await expect(card(page, "Sales Order X")).toBeVisible(WITHIN);
  expect(await pageMarked(other)).toBe(true);
});

test("S60-03: a conflicting save is refused with the conflict line; neither window overwrites the other", async ({ page }) => {
  const other = await twoWindows(page);
  await clickCard(other, "Customer");
  const theirs = other.getByTestId("input-entity-name");
  await theirs.click();
  await theirs.fill("Customer B");

  await clickCard(page, "Customer");
  await rename(page, "Customer A");
  await storedName("Customer A");
  await expect.poll(async () => (await countsOf(other)).signals).toBeGreaterThanOrEqual(1);
  expect((await countsOf(other)).refreshes).toBe(0);

  // the other window sends its text on the version it showed: refused, the draft kept with the other value
  await theirs.press("Enter");
  await expect(conflictLine(other)).toBeVisible();
  await expect(otherValue(other)).toContainText("Customer A");
  await expect(theirs).toHaveValue("Customer B");
  const names = (await loadModel()).entities.filter((e) => e.deleted_at === null).map((e) => e.name);
  expect(names).toContain("Customer A");
  expect(names).not.toContain("Customer B");
});
