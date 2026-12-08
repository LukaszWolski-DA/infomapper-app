// fix/s47-04-zoom (S47-04 failed in run 47923847067 with the zoom at 0.993): a show that came while an earlier one still
// animated (an arrival from 30 %, 250 ms) kept the zoom of the view half-way, and its jump recorded that view for Back.
// The canvas now decides from the view the app is moving to (`intendedView`, src/canvas/view-target.ts), unless the
// person moved the view by hand meanwhile. D-98's rule is unchanged.
//
// The page's clock is Playwright's and stands still from the arrival's start (`page.clock`: React Flow's animation runs
// on `performance.now` and animation frames), so "100 ms into the arrival" is exact on any machine; clicks are the
// elements' own `click()`, since Playwright's waits need frames.

import type { Page } from "@playwright/test";
import { signInAs } from "../slice-01a/helpers";
import { expect, test } from "../slice-47/fixtures";
import { arrive, CO_OM, entityId, expectPanel, settledView, viewOf } from "../slice-47/helpers";

type View = { x: number; y: number; zoom: number };

/** Sales Order shown by an arrival on Customer & orders (Order management), the canvas opened at 30 %, the clock still. */
async function arriveStill(page: Page): Promise<void> {
  const url = arrive(`card=entity:${await entityId("Sales Order")}`, CO_OM);
  const canvasId = url.split("?")[0]!.split("/c/")[1]!;
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [`infomapper:view:${canvasId}`, JSON.stringify({ x: 3000, y: 3050, zoom: 0.3 })] as const);
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(now + 1_000);
  await page.goto(url);
  await expect(page.getByTestId("area-canvas")).toHaveAttribute("data-ready", "true");
  expect((await viewOf(page)).zoom).toBeCloseTo(0.3, 3); // the arrival has not moved yet
  await expectPanel(page, "entity:Sales Order");
}

/** Lets the page's clock run until the view's zoom meets `ok`, a frame at a time; answers the view. */
async function runUntil(page: Page, ok: (zoom: number) => boolean): Promise<View> {
  for (let ms = 0; ms < 250; ms += 16) {
    const v = await viewOf(page);
    if (ok(v.zoom)) return v;
    await page.clock.runFor(16);
  }
  throw new Error("the arrival never reached that zoom");
}

/** total_amount's line in the entity panel's box, clicked as the person would. */
const clickTotalAmount = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('[data-testid="box-model-checks"] [data-testid="item-model-check"]')].find((el) => el.textContent?.includes("total_amount"))!.click(),
  );

/** A wheel on the canvas: the person's pan (React Flow's pan on scroll). */
const wheelPan = (page: Page) =>
  page.evaluate(() => {
    const pane = document.querySelector(".react-flow__pane") as HTMLElement;
    const r = pane.getBoundingClientRect();
    pane.dispatchEvent(new WheelEvent("wheel", { deltaY: 120, deltaX: 60, bubbles: true, cancelable: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 }));
  });

const expectSameView = (a: View, b: View) => {
  expect(a.zoom).toBeCloseTo(b.zoom, 3);
  expect(Math.abs(a.x - b.x)).toBeLessThan(1);
  expect(Math.abs(a.y - b.y)).toBeLessThan(1);
};

/** The arrival's own view: where it ends when nothing else happens. */
async function arrivalView(page: Page): Promise<View> {
  await arriveStill(page);
  await page.clock.runFor(400);
  const v = await viewOf(page);
  expect(v.zoom).toBeCloseTo(1, 3);
  return v;
}

test.beforeEach(async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.clock.install();
});

test("a show 100 ms into an arrival from 30 %: Back returns to the arrival's view, not a view half-way", async ({ page }) => {
  const arrived = await arrivalView(page);
  await arriveStill(page);
  await page.clock.runFor(100);
  const halfway = await viewOf(page);
  expect(halfway.zoom).not.toBeCloseTo(1, 2);
  await clickTotalAmount(page);
  await page.clock.resume();
  await expectPanel(page, "attribute:total_amount");
  expect((await settledView(page)).zoom).toBeCloseTo(1, 3);
  await page.goBack();
  await expectPanel(page, "entity:Sales Order");
  expectSameView(await settledView(page), arrived);
});

test("a show while an arrival's zoom is past 70 %: the show keeps the arrival's 100 %, not the zoom half-way", async ({ page }) => {
  const arrived = await arrivalView(page);
  await arriveStill(page);
  const halfway = await runUntil(page, (z) => z >= 0.7 && z < 0.98);
  await clickTotalAmount(page);
  await page.clock.resume();
  await expectPanel(page, "attribute:total_amount");
  expect(halfway.zoom).toBeLessThan(0.98);
  expect((await settledView(page)).zoom).toBeCloseTo(1, 3);
  await page.goBack();
  await expectPanel(page, "entity:Sales Order");
  expectSameView(await settledView(page), arrived);
});

test("a hand pan during an arrival's animation: the show starts from where the person left the view", async ({ page }) => {
  await arriveStill(page);
  const halfway = await runUntil(page, (z) => z >= 0.7 && z < 0.98);
  await wheelPan(page);
  await page.clock.runFor(32);
  const left = await viewOf(page);
  // the wheel stopped the arrival where it was and panned from there
  expect(left.zoom).toBeCloseTo(halfway.zoom, 3);
  expect(left.x !== halfway.x || left.y !== halfway.y).toBe(true);
  // within the arrival's 250 ms: a target not dropped by the pan would still count here
  await clickTotalAmount(page);
  await page.clock.resume();
  await expectPanel(page, "attribute:total_amount");
  // the zoom the person left (from 70 % it is kept, D-98), never the arrival's 100 %
  expect((await settledView(page)).zoom).toBeCloseTo(left.zoom, 3);
  // Back returns to the view the person left
  await page.goBack();
  await expectPanel(page, "entity:Sales Order");
  expectSameView(await settledView(page), left);
});
