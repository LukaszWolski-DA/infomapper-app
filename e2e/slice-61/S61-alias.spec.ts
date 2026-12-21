// chore/alias-tests (Łukasz, 20 December 2026): an attribute's alias typed in its panel reaches the stored row, survives
// a reload and is in the model export, whether the field is left by Tab or by a Shift+click on another row of the canvas
// (the canvas prevents the mousedown's default on a Shift+click, slice 46's B3). No test stood between the panel's alias
// field and the export before.

import { test, expect } from "./fixtures";
import { RETAIL, serverFile, yamlOf } from "./helpers";
import { attributeOf, canvasUrl, clickVisible, FULL, hydrated, openCanvas, rowNamed, signInAs } from "../slice-11/helpers";
import type { Page } from "@playwright/test";

test.use({ seed: "full" });

const ALIAS = "Nummer";
const aliasField = (page: Page) => page.getByTestId("panel-attribute").getByTestId("input-attribute-alias");

/** Opens order_number's panel and types the alias without leaving the field. */
async function typeAlias(page: Page) {
  await signInAs(page, "Łukasz");
  await openCanvas(page, canvasUrl(), FULL);
  await hydrated(page);
  await clickVisible(rowNamed(page, "Sales Order", "order_number"));
  await expect(page.getByTestId("input-attribute-name")).toHaveValue("order_number");
  await aliasField(page).click();
  await aliasField(page).pressSequentially(ALIAS);
  await expect(aliasField(page)).toBeFocused();
}

/** Stored, shown again after a reload, and in the export the server writes for the live model. */
async function expectKept(page: Page) {
  await expect.poll(async () => (await attributeOf("Sales Order", "order_number")).alias).toBe(ALIAS);
  const stored = await attributeOf("Sales Order", "order_number");
  await page.reload();
  await hydrated(page);
  await clickVisible(rowNamed(page, "Sales Order", "order_number"));
  await expect(page.getByTestId("input-attribute-name")).toHaveValue("order_number");
  await expect(aliasField(page)).toHaveValue(ALIAS);
  const file = yamlOf((await serverFile(RETAIL, "live")).yaml) as { entities: { name: string; attributes?: { id: string; alias?: string }[] }[] };
  const order = file.entities.find((e) => e.name === "Sales Order")!;
  expect(order.attributes?.find((a) => a.id === stored.id)).toHaveProperty("alias", ALIAS);
}

test("S61-alias: an alias typed in the attribute panel and left by Tab is stored, kept after a reload and exported", async ({ page }) => {
  await typeAlias(page);
  await page.keyboard.press("Tab");
  await expectKept(page);
});

test("S61-alias: an alias typed in the attribute panel and left by a Shift+click on another row is stored, kept after a reload and exported", async ({ page }) => {
  await typeAlias(page);
  await clickVisible(rowNamed(page, "Sales Order", "order_id"), { modifiers: ["Shift"] });
  await expectKept(page);
});
