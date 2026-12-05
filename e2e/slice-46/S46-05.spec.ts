// S46-05 (slice 46, B1, A5): the names switch brings no fresh page. The names show at the click (slice 11); the switch's
// answer now comes without a revalidated page (Next.js's `x-action-revalidated`), so the canvas draws no card again
// after it, and the names stay. Step 1's and step 2's figures to the screen are S46-05-names.spec.ts (the measurement
// build only).

import { canvasUrl, openCanvas } from "../slice-01a/helpers";
import { signInAs } from "../slice-00/helpers";
import { hydrated } from "../slice-09/helpers";
import { canvasRow, clickBox, entityBox, expectBox, headerOf, idsOf, setEntityAlias } from "../slice-11/helpers";
import { revalidationOf } from "./helpers";
import { expect, test } from "./fixtures";

test("S46-05: “Entity aliases” shows the alias at the click, and its answer brings no fresh page", async ({ page }) => {
  await setEntityAlias("Customer", "Klient");
  const customer = (await idsOf("Customer")).itemId;
  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl());
  await hydrated(page);

  const answer = page.waitForResponse((r) => r.request().method() === "POST" && !!r.request().headers()["next-action"] && r.url().includes("/c/"));
  await clickBox(page, entityBox(page));
  await expect(headerOf(page, customer)).toHaveText("Klient");
  const response = await answer;
  expect(response.ok()).toBe(true);
  expect(await revalidationOf(response.headers())).toBe(0);
  await expect.poll(async () => (await canvasRow()).entity_names).toBe("alias");
  await expectBox(entityBox(page), "alias");
  await expect(headerOf(page, customer)).toHaveText("Klient");
});

test("S46-05: another write on the canvas still brings its fresh page (the header is read right)", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl());
  await hydrated(page);
  // the canvas look's layer is a write of the canvas row with a fresh page (slice 16)
  const answer = page.waitForResponse((r) => r.request().method() === "POST" && !!r.request().headers()["next-action"]);
  await page.getByTestId("switch-layer").locator('[data-layer="mappings"]').click();
  const response = await answer;
  expect(await revalidationOf(response.headers())).toBeGreaterThan(0);
});
