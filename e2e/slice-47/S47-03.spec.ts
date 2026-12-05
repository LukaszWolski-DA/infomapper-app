// S47-03: the zoom stays when it is 70 % or more; below 70 % it becomes 100 %; an object that does not fit the view at
// 100 % (a mapping's ends far apart) is fitted at up to 100 %.

import { openCanvas, signInAs } from "../slice-01a/helpers";
import { expect, test } from "./fixtures";
import { arrive, attributeId, entityId, expectPanel, expectZoom, settledView, showButton } from "./helpers";
import { openArriving } from "./helpers";

for (const [zoom, after] of [
  [0.69, 1],
  [0.7, 0.7],
  [0.9, 0.9],
  [0.25, 1],
] as const) {
  test(`S47-03: at ${Math.round(zoom * 100)} % a shown card is at ${Math.round(after * 100)} %`, async ({ page }) => {
    await signInAs(page, "Łukasz");
    const customer = await entityId("Customer");
    await openArriving(page, arrive(`card=entity:${customer}`), { x: 3000, y: 3000, zoom });
    await expectPanel(page, "entity:Customer");
    // the arrival shows it by the rule, from the canvas's remembered zoom; the button keeps what the rule gave
    await expectZoom(page, after);
    await settledView(page);
    await showButton(page).click();
    await expectZoom(page, after);
  });
}

test("S47-03: a mapping whose ends do not fit at 100 % is fitted, both ends in view", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 600 });
  await signInAs(page, "Łukasz");
  const email = await attributeId("Customer", "email");
  const { loadModel } = await import("../slice-01a/helpers");
  const mapping = (await loadModel()).mappings.find((m) => m.attribute_id === email)!;
  await openArriving(page, arrive(`map=${mapping.id}`), { x: 0, y: 0, zoom: 0.3 });
  await expectPanel(page, "mapping");
  const v = await settledView(page);
  expect(v.zoom).toBeLessThanOrEqual(1);
  const { card } = await import("../slice-01a/helpers");
  await expect(card(page, "Customer").locator(".c-head")).toBeInViewport();
  await expect(card(page, "customers").locator(".c-head")).toBeInViewport();
});
