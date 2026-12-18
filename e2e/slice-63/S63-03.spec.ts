// S63-03 (AC-3, N3, N4, N7, D-S7 a): the box «Naming rules» in Metadata conventions, under the naming text; a new
// workspace has none (every kind Any); «Use a preset: Data warehouse» sets them in one step; a change and its Undo; read
// only for a reader and in an archived workspace.

import { expect, test } from "./fixtures";
import { BANK, chooseStyle, conventionsUrl, expectToast, hydrated, ruleRow, rulesBox, signInAs, storedRules, styleSelect } from "./helpers";

test("S63-03: the box for an editor: no rules at first, the preset in one step, a change and its Undo", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(conventionsUrl());
  await hydrated(page);
  // under the naming conventions' text, with its new hint
  const order = await page.locator('[data-testid="box-naming-conventions"], [data-testid="box-naming-rules"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")));
  expect(order).toEqual(["box-naming-conventions", "box-naming-rules"]);
  await expect(page.getByTestId("box-naming-conventions")).toContainText("what the rules below cannot say");
  // InfoCube is off: four kinds, each Any; no Clear button, no count
  await expect(rulesBox(page).getByTestId("row-naming-rule")).toHaveCount(4);
  for (const kind of ["concept", "entity", "attribute", "relationship"]) await expect(styleSelect(ruleRow(page, kind))).toContainText("Any");
  await expect(page.getByTestId("button-naming-clear")).toHaveCount(0);
  await expect(page.getByTestId("text-naming-broken")).toHaveCount(0);
  expect(await storedRules()).toEqual([]);

  await page.getByTestId("button-naming-preset").click();
  await expectToast(page, "Naming rules set from the preset Data warehouse.");
  await expect.poll(storedRules).toEqual([
    ["concept", "title", null, null],
    ["entity", "title", null, null],
    ["attribute", "snake", "_id", "_number, _code"],
    ["relationship", "lower", null, null],
    ["fact", "title", null, null],
    ["dimension", "title", null, null],
  ]);
  await expect(styleSelect(ruleRow(page, "entity"))).toContainText("Title Case");
  await expect(ruleRow(page, "attribute").getByTestId("input-naming-pk")).toHaveValue("_id");
  await expect(ruleRow(page, "attribute").getByTestId("input-naming-bk")).toHaveValue("_number, _code");
  await expect(page.getByTestId("button-naming-clear")).toBeVisible();
  await expect(page.getByTestId("text-naming-broken")).toHaveText(/^(\d+ names? breaks? these rules now, listed in Model checks on each project's home\.|Every name follows these rules\.)$/);

  // a change: one undo step
  await chooseStyle(page, "attribute", "camelCase");
  await expectToast(page, "Saved the naming rule for attributes.");
  await expect.poll(async () => (await storedRules()).find((r) => r[0] === "attribute")?.[1]).toBe("camel");
  await page.getByTestId("button-undo").click();
  await expect.poll(async () => (await storedRules()).find((r) => r[0] === "attribute")?.[1]).toBe("snake");
  await expect(styleSelect(ruleRow(page, "attribute"))).toContainText("snake_case");

  // a suffix typed and left
  const pk = ruleRow(page, "attribute").getByTestId("input-naming-pk");
  await pk.fill("_key");
  await pk.press("Enter");
  await expect.poll(async () => (await storedRules()).find((r) => r[0] === "attribute")?.[2]).toBe("_key");

  // clearing: one step
  await page.getByTestId("button-naming-clear").click();
  await expectToast(page, "Naming rules cleared.");
  await expect.poll(storedRules).toEqual([]);
  await expect(styleSelect(ruleRow(page, "entity"))).toContainText("Any");
});

test("S63-03: read only for a reader", async ({ page }) => {
  await signInAs(page, "Kasia Zielińska");
  await page.goto(conventionsUrl());
  await hydrated(page);
  await expect(rulesBox(page)).toBeVisible();
  await expect(styleSelect(ruleRow(page, "entity"))).toBeDisabled();
  await expect(ruleRow(page, "attribute").getByTestId("input-naming-pk")).toHaveAttribute("readonly", "");
  await expect(page.getByTestId("button-naming-preset")).toHaveCount(0);
});

test("S63-03: read only in an archived workspace", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(conventionsUrl(BANK));
  await hydrated(page);
  await expect(rulesBox(page)).toBeVisible();
  await expect(styleSelect(ruleRow(page, "concept"))).toBeDisabled();
  await expect(page.getByTestId("button-naming-preset")).toHaveCount(0);
});
