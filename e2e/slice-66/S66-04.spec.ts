// S66-04 (AC-2): "Not finished yet" after Model checks: shut at first with its count, its sentence and kinds (shut too) once opened,
// 20 lines per kind and "Show all", a line opens its element; no "!" for an attribute without a definition, and no part
// in the home's or the status bar's count.

import { expect, test } from "./fixtures";
import { canvasUrl, checksBox, expectMark, hydrated, kindCounts, OM_HOME, openAttribute, openCanvas, openUnfinished, rowType, signInAs, statusChecks, unfinishedFold, unfinishedKind, unfinishedLines, WHOLE_CO } from "./helpers";

test("S66-04: the section shut, opened, a kind's every line, a click; no mark and no count", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await page.goto(OM_HOME);
  await hydrated(page);
  const order = await page.locator('[data-testid="section-consistency"], [data-testid="section-checks"], [data-testid="section-unfinished"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")));
  expect(order).toEqual(["section-consistency", "section-checks", "section-unfinished"]);

  // shut: one line with its count; the model checks count without it
  await expect(unfinishedFold(page)).toHaveAttribute("data-open", "false");
  await expect(unfinishedFold(page).getByTestId("check-fold").first()).toHaveText("Not finished yet65");
  await expect(unfinishedLines(page, "nodef").first()).toBeHidden();
  await expect(page.getByTestId("checks-badge")).toHaveText("21");
  await expect(page.getByTestId("stat-checks")).toHaveText("!21 model checks");

  // the "?" beside the title, on the shut section, opens its guide
  await unfinishedFold(page).getByTestId("button-help-term").click();
  await expect(page.getByTestId("popover-help-term").getByTestId("help-term-topic")).toHaveAttribute("data-topic", "a_unfinished");
  await page.keyboard.press("Escape");
  await expect(unfinishedFold(page)).toHaveAttribute("data-open", "false");

  await openUnfinished(page);
  await expect(page.getByTestId("unfinished-intro")).toHaveText("What the model still lacks. Normal while you are working on it: nothing here marks a card or counts as a model check.");
  expect(await kindCounts(page)).toEqual([
    ["nosource", "No source", 24],
    ["nodef", "No definition", 41],
  ]);

  // the kinds are shut at first too: a title and a count each, no line
  for (const id of ["nosource", "nodef"]) {
    await expect(unfinishedKind(page, id)).toHaveAttribute("data-open", "false");
    await expect(unfinishedLines(page, id).first()).toBeHidden();
  }
  await openUnfinished(page, "nodef");
  await expect(unfinishedLines(page, "nodef").first()).toBeVisible();
  await expect(unfinishedKind(page, "nosource")).toHaveAttribute("data-open", "false");

  // 20 of 41, the rest on "Show all 41", back on "Show the first 20"
  await expect(unfinishedLines(page, "nodef")).toHaveCount(20);
  const all = unfinishedKind(page, "nodef").getByTestId("button-unfinished-all");
  await expect(all).toHaveText("Show all 41");
  await all.click();
  await expect(unfinishedLines(page, "nodef")).toHaveCount(41);
  await expect(all).toHaveText("Show the first 20");
  const firstName = unfinishedLines(page, "nodef").filter({ hasText: "Customer.first_name" });
  await expect(firstName).toHaveText("Customer.first_nameno definition");

  // a line opens its element
  await firstName.click();
  await expect(page.getByTestId("input-attribute-name")).toHaveValue("first_name");

  // and on the canvas nothing says so: no mark, no box, the status bar's 13
  await openCanvas(page, canvasUrl(), WHOLE_CO);
  await hydrated(page);
  await expect(statusChecks(page)).toHaveText("Model checks 13");
  await expectMark(rowType(page, "Customer", "first_name"), null);
  await openAttribute(page, "Customer", "first_name");
  await expect(checksBox(page)).toHaveCount(0);

  // what was opened stays open for the session, as the groups above, and the other kind shut
  await page.goto(OM_HOME);
  await expect(unfinishedFold(page)).toHaveAttribute("data-open", "true");
  await expect(unfinishedKind(page, "nodef")).toHaveAttribute("data-open", "true");
  await expect(unfinishedKind(page, "nosource")).toHaveAttribute("data-open", "false");
});
