// S66-03 (AC-1 with InfoCube): a fact key without a mapping (High) and a dimension without a business key (Normal), on the
// home, on the cards and in the panels; the business key marked, the dimension's mark goes; nothing of either while
// InfoCube is off.

import { expect, test } from "./fixtures";
import { boxItems, checkGroup, checkLines, expectMark, headLine, hydrated, OM_HOME, openAttribute, openEntity, openStar, rowType, signInAs, writeInfoCubeOff } from "./helpers";

const KEY = "the key to Dim Date (Ship date) has no dimensional mapping and is not calculated";

test("S66-03: InfoCube's two new groups, and their correction", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(OM_HOME);
  await hydrated(page);
  await expect(checkGroup(page, "factkey")).toHaveAttribute("data-severity", "high");
  await expect(checkLines(page, "factkey")).toHaveText([`Fact Sales.ship_date_key${KEY}`]);
  await expect(checkGroup(page, "dimbk")).toHaveAttribute("data-severity", "normal");
  await expect(checkLines(page, "dimbk")).toHaveText(["Dim Productno attribute is marked as a business key"]);
  for (const id of ["factkey", "dimbk"]) await expect(checkGroup(page, id).getByTestId("check-module")).toHaveText("InfoCube");

  await openStar(page);
  await hydrated(page);
  await expectMark(rowType(page, "Fact Sales", "ship_date_key"), "high");
  await expectMark(headLine(page, "Dim Product"), "normal");
  await openEntity(page, "Dim Product");
  await expect(boxItems(page)).toHaveText(["Dimensions without a business key. Dim Product: no attribute is marked as a business key"]);
  await openAttribute(page, "Dim Product", "sku");
  await page.getByTestId("flags-attribute").getByRole("button", { name: "Business key" }).click();
  await expectMark(headLine(page, "Dim Product"), null);
});

test("S66-03: nothing of either while InfoCube is off", async ({ page }) => {
  await writeInfoCubeOff();
  await signInAs(page, "Łukasz");
  await page.goto(OM_HOME);
  await hydrated(page);
  await expect(checkGroup(page, "types")).toBeVisible();
  await expect(checkGroup(page, "factkey")).toHaveCount(0);
  await expect(checkGroup(page, "dimbk")).toHaveCount(0);
});
