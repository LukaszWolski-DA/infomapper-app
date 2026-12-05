// S47-06: every jump is a place in the browser's history: Back after a jump returns to the selection and the view
// before it, on the same canvas or across canvases; ordinary pans and zooms are not places; the jump is no undo step.

import { openCanvas, signInAs } from "../slice-01a/helpers";
import { expect, test } from "./fixtures";
import { arrive, attributeId, CO_C360, expectPanel, settledView, showButton, STAR } from "./helpers";
import { openArriving } from "./helpers";

const near = (a: { x: number; y: number; zoom: number }, b: { x: number; y: number; zoom: number }) =>
  Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1 && Math.abs(a.zoom - b.zoom) < 1e-3;

test("S47-06: Back after a jump on the same canvas returns to the view before it, Forward to the jump's", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const email = await attributeId("Customer", "email");
  await openCanvas(page, arrive(`row=${email}`));
  await expectPanel(page, "attribute:email");
  await page.getByTestId("button-zoom-fit").click();
  const before = await settledView(page);
  await showButton(page).click();
  const jumped = await settledView(page);
  expect(near(before, jumped)).toBe(false);
  await page.getByTestId("button-back").click();
  await expect.poll(async () => near(await settledView(page), before)).toBe(true);
  await expectPanel(page, "attribute:email");
  await page.getByTestId("button-forward").click();
  await expect.poll(async () => near(await settledView(page), jumped)).toBe(true);
  // the jump is no undo step
  await expect(page.getByTestId("button-undo")).toBeDisabled();
});

test("S47-06: Back after a jump to another canvas returns to the canvas, its selection and its view", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const code = await attributeId("Country", "country_code");
  await openArriving(page, arrive(`row=${code}`, CO_C360), { x: 100, y: 80, zoom: 0.5 });
  await expectPanel(page, "attribute:country_code");
  const before = await settledView(page);
  await showButton(page).click();
  await expect(page).toHaveURL(new RegExp(`/c/${STAR}$`));
  await expect(page.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  await page.getByTestId("button-back").click();
  await expect(page).toHaveURL(new RegExp(`${CO_C360}$`));
  await expect(page.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  await expectPanel(page, "attribute:country_code");
  await expect.poll(async () => near(await settledView(page), before)).toBe(true);
});

test("S47-06: a pan or a zoom is no place", async ({ page }) => {
  await signInAs(page, "Łukasz");
  const email = await attributeId("Customer", "email");
  await openCanvas(page, arrive(`row=${email}`));
  await expectPanel(page, "attribute:email");
  const entries = await page.evaluate(() => history.length);
  await page.getByTestId("button-zoom-fit").click();
  await settledView(page);
  expect(await page.evaluate(() => history.length)).toBe(entries);
});
