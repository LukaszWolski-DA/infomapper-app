// S47-02: an object not on the open canvas: the button opens the canvas that shows it best (the open project's
// canvases first, in its tab order; another project's when only it shows it), the tooltip naming it, and shows the
// object there. Not on any canvas: the button is disabled with its reason.

import { card, openCanvas, signInAs } from "../slice-01a/helpers";
import { recordToasts, toasts } from "../slice-09/helpers";
import { expect, test } from "./fixtures";
import { arrive, attributeId, CO_C360, CO_OM, columnId, expectPanel, showButton, STAR } from "./helpers";

test("S47-02: another project's canvas opens with the row shown, the tooltip naming it", async ({ page }) => {
  await recordToasts(page);
  await signInAs(page, "Łukasz");
  const code = await attributeId("Country", "country_code");
  // Country is on Sales star only, in Order management; Customer & orders in Customer 360 does not show it
  await openCanvas(page, arrive(`row=${code}`, CO_C360));
  await expectPanel(page, "attribute:country_code");
  await expect(showButton(page)).toHaveAttribute("title", "Opens Sales star in Order management");
  await showButton(page).click();
  await expect(page).toHaveURL(new RegExp(`/c/${STAR}$`));
  await expect(page.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  await expectPanel(page, "attribute:country_code");
  await expect(card(page, "Country").locator(`[data-row="${code}"]`)).toBeInViewport();
  await expect.poll(() => toasts(page)).toContain("Switched to the project Order management.");
});

test("S47-02: the open project's canvas comes first, in its tab order", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const sku = await attributeId("Product", "sku");
  // Product is on Order lines & products (tab 2) and Sales star (tab 3) of Order management
  await openCanvas(page, arrive(`row=${sku}`, CO_OM));
  await expectPanel(page, "attribute:sku");
  await expect(showButton(page)).toHaveAttribute("title", "Opens Order lines & products");
  await showButton(page).click();
  await expect(page.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  await expect(page).toHaveURL(/\/c\/01a0f9e9-200f-77a0-a20c-772adf9653ee$/);
  await expectPanel(page, "attribute:sku");
});

test("S47-02: not on any canvas, the button is disabled with its reason", async ({ page }) => {
  await signInAs(page, "Łukasz");
  // customer_addresses has no card on any canvas
  const city = await columnId("customer_addresses", "city");
  await openCanvas(page, arrive(`row=${city}`));
  await expectPanel(page, "column:city");
  await expect(showButton(page)).toBeDisabled();
  await expect(showButton(page)).toHaveAttribute("title", "Not on any canvas.");
  const reason = await showButton(page).getAttribute("aria-describedby");
  await expect(page.locator(`[id="${reason}"]`)).toHaveText("Not on any canvas.");
});
