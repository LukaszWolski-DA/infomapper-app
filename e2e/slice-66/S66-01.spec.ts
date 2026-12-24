// S66-01 (AC-1): a mapping whose type does not fit gives a line on the home, a "!" on its attribute's row, a count in the
// status bar and a line in the attribute's and the mapping's panels; a click opens the mapping. Corrected on the canvas,
// the mark and the count go without a reload (AC-3), and the undo brings them back.

import { expect, test } from "./fixtures";
import { boxItems, C360_HOME, canvasUrl, checkGroup, checkLines, checksBox, expectMark, hydrated, mappingPanel, openAttribute, openCanvas, rowType, signInAs, statusChecks, undoButton, WHOLE_CO } from "./helpers";

const DETAIL = "Draft: varchar(255) into string(120)";
const LINE = `Types that do not fit. web_users.email → Customer.email: ${DETAIL}`;

test("S66-01: a type that does not fit, everywhere a check shows, and its correction", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(C360_HOME);
  await hydrated(page);
  await expect(checkGroup(page, "types")).toHaveAttribute("data-severity", "high");
  const line = checkLines(page, "types").filter({ hasText: "web_users.email → Customer.email" });
  await expect(line).toHaveText(`web_users.email → Customer.email${DETAIL}`);

  // the line opens the mapping, whose panel starts with the box; it is the object shown, so its line is no button
  await line.click();
  await expect(mappingPanel(page)).toBeVisible();
  await expect(boxItems(page)).toHaveText([LINE]);
  await expect(checksBox(page)).toHaveAttribute("data-high", "true");
  expect(await mappingPanel(page).evaluate((p) => p.children[1]?.getAttribute("data-testid"))).toBe("box-model-checks");
  expect(await boxItems(page).first().evaluate((e) => e.tagName)).toBe("DIV");

  // the row's mark, the status bar's count, and the line in the attribute's panel, which opens the mapping
  await openCanvas(page, canvasUrl(), WHOLE_CO);
  await hydrated(page);
  await expectMark(rowType(page, "Customer", "email"), "high");
  await expect(statusChecks(page)).toHaveText("Model checks 13");
  await openAttribute(page, "Customer", "email");
  await boxItems(page).filter({ hasText: DETAIL }).click();
  await expect(mappingPanel(page)).toBeVisible();
  await expect(boxItems(page)).toHaveText([LINE]);

  // corrected on the canvas: no reload; the undo brings it back
  await mappingPanel(page).getByTestId("button-delete-mapping").click();
  await expectMark(rowType(page, "Customer", "email"), null);
  await expect(statusChecks(page)).toHaveText("Model checks 12");
  await undoButton(page).click();
  await expectMark(rowType(page, "Customer", "email"), "high");
  await expect(statusChecks(page)).toHaveText("Model checks 13");
});
