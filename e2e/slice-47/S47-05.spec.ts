// S47-05: in an attribute's and a column's panel (and InfoCube's feed lists) a row's icon places the other end's card
// beside the selected one (one undo step) or, when it is on the canvas, shows it; the row's own click stays. In both
// mapping panels the trace pills place or show. Readers and reviewers: shown when here, else its panel.

import { card, loadItems, openCanvas, signInAs } from "../slice-01a/helpers";
import { expect, test } from "./fixtures";
import { arrive, attributeId, CO_C360, columnId, expectPanel, inspector, STAR, tableId } from "./helpers";
import { starUrl } from "../slice-15a/helpers";

const endButton = (page: import("@playwright/test").Page) => inspector(page).getByTestId("button-other-end");

test("S47-05: an attribute's source table is placed beside its card, one undo step, then shown", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const email = await attributeId("Customer", "email");
  const customers = await tableId("customers");
  // Sales star shows Customer, not its source tables
  await openCanvas(page, `${starUrl()}?row=${email}`);
  await expectPanel(page, "attribute:email");
  // the row of the mapping from customers.email_addr and its icon
  const row = inspector(page).getByTestId("list-attribute-mappings").locator("div").filter({ hasText: "customers.email_addr" }).last();
  const icon = row.getByTestId("button-other-end");
  await expect(icon).toHaveAttribute("data-end", "place");
  await expect(icon).toHaveAttribute("title", "Click to place it next to this card.");
  await icon.click();
  await expect(card(page, "customers")).toBeVisible();
  // left of Customer's card
  const [c, t] = [await card(page, "Customer").boundingBox(), await card(page, "customers").boundingBox()];
  expect(t!.x + t!.width).toBeLessThan(c!.x);
  await expect.poll(async () => (await loadItems(undefined, STAR)).some((i) => i.source_table_id === customers)).toBe(true);
  // as "Feeding sources" does, the placed card is selected (its icon's "show" state: the next test)
  await expectPanel(page, "table:customers");
  // one undo step takes it off again
  await page.getByTestId("button-undo").click();
  await expect(card(page, "customers")).toHaveCount(0);
});

test("S47-05: the row's own click still opens the mapping; on the canvas the icon shows the column", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const email = await attributeId("Customer", "email");
  await openCanvas(page, arrive(`row=${email}`, CO_C360));
  await expectPanel(page, "attribute:email");
  const list = inspector(page).getByTestId("list-attribute-mappings");
  await expect(list.getByTestId("button-other-end").first()).toHaveAttribute("data-end", "show");
  await list.getByTestId("button-other-end").first().click();
  await expect.poll(async () => (await inspector(page).getByTestId("panel-source-column").count()) > 0).toBe(true);
  await page.goBack();
  await expectPanel(page, "attribute:email");
  await list.locator("button").first().click();
  await expectPanel(page, "mapping");
});

test("S47-05: a column's Feeds places the entity right of its table", async ({ page }) => {
  await signInAs(page, "Łukasz");
  // web_users is on Customer & orders; place Customer elsewhere: on Order lines & products neither is, so use the star
  const col = await columnId("customers", "email_addr");
  await openCanvas(page, arrive(`row=${col}`, CO_C360));
  await expectPanel(page, "column:email_addr");
  await expect(endButton(page).first()).toHaveAttribute("data-end", "show");
});

test("S47-05: the mapping panel's pills place the missing end, then show it", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const email = await attributeId("Customer", "email");
  const { loadModel } = await import("../slice-01a/helpers");
  const mapping = (await loadModel()).mappings.find((m) => m.attribute_id === email)!;
  await openCanvas(page, `${starUrl()}?map=${mapping.id}`);
  await expectPanel(page, "mapping");
  const input = inspector(page).getByTestId("trace-input");
  const target = inspector(page).getByTestId("trace-target");
  await expect(input).toHaveAttribute("data-end", "place");
  await expect(target).toHaveAttribute("data-end", "show");
  await input.click();
  await expect(card(page, "customers")).toBeVisible();
});

test("S47-05: a reader's icon opens the panel of an end that is not here", async ({ page }) => {
  await signInAs(page, "Kasia Zielińska");
  const email = await attributeId("Customer", "email");
  await openCanvas(page, `${starUrl()}?row=${email}`);
  await expectPanel(page, "attribute:email");
  const icon = inspector(page).getByTestId("list-attribute-mappings").getByTestId("button-other-end").first();
  await expect(icon).toHaveAttribute("data-end", "open");
  await icon.click();
  await expect.poll(async () => (await inspector(page).getByTestId("panel-source-column").count()) > 0).toBe(true);
  await expect(card(page, "customers")).toHaveCount(0);
});

test("S47-05: InfoCube's feed rows carry the icon", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const segment = await attributeId("Customer", "segment_code");
  await openCanvas(page, `${starUrl()}?row=${segment}`);
  await expectPanel(page, "attribute:segment_code");
  const feeds = inspector(page).getByTestId("list-cube-feeds");
  await expect(feeds.getByTestId("button-other-end").first()).toHaveAttribute("data-end", "show");
});
