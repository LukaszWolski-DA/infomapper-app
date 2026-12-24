// Slice 66, D-S3 (a): "Remove the rule" on a direct mapping that keeps the rule it had as a transformation: the line opens
// the mapping, the button removes the rule in one undo step, the approval stays; not for a reader, a reviewer or in an
// archived workspace.

import { expect, test } from "./fixtures";
import { archive, boxItems, C360_HOME, canvasUrl, checkGroup, checkLines, checksBox, emailMapping, expectToast, hydrated, keptRule, KEPT_RULE, mappingPanel, openGroup, removeRule, signInAs, undoButton } from "./helpers";

const LINE = `Direct mappings that keep a rule. customers.email_addr → Customer.email: direct, but it keeps the rule “${KEPT_RULE}”`;

test("S66: Remove the rule, one undo step, the approval stays", async ({ page }) => {
  await keptRule();
  const before = await emailMapping();
  await signInAs(page, "Łukasz");
  await page.goto(C360_HOME);
  await hydrated(page);
  await openGroup(checkGroup(page, "dirrule"));
  await checkLines(page, "dirrule").click();
  await expect(boxItems(page)).toHaveText([LINE]);
  const rule = mappingPanel(page).getByTestId("input-mapping-rule");
  await expect(rule).toBeDisabled();
  await expect(rule).toHaveValue(KEPT_RULE);

  await removeRule(page).click();
  await expectToast(page, "Rule removed");
  await expect(rule).toHaveValue("");
  await expect(removeRule(page)).toHaveCount(0);
  await expect(checksBox(page)).toHaveCount(0);
  expect(await emailMapping()).toMatchObject({ rule_expression: null, kind: "direct", status: "approved", approved_by: before.approved_by, approved_at: before.approved_at });

  await undoButton(page).click();
  await expect(rule).toHaveValue(KEPT_RULE);
  await expect(removeRule(page)).toBeVisible();
  await expect(boxItems(page)).toHaveText([LINE]);
  expect(await emailMapping()).toMatchObject({ rule_expression: KEPT_RULE, status: "approved", approved_by: before.approved_by });
});

for (const who of ["Kasia Zielińska", "Piotr Wiśniewski"] as const) {
  test(`S66: ${who} (${who.startsWith("Kasia") ? "reader" : "reviewer"}) sees the line, not the button`, async ({ page }) => {
    const id = await keptRule();
    await signInAs(page, who);
    await page.goto(`${canvasUrl()}?map=${id}`);
    await expect(boxItems(page)).toHaveText([LINE]);
    await expect(removeRule(page)).toHaveCount(0);
  });
}

test("S66: no button in an archived workspace", async ({ page }) => {
  const id = await keptRule();
  await archive();
  await signInAs(page, "Łukasz");
  await page.goto(`${canvasUrl()}?map=${id}`);
  await expect(boxItems(page)).toHaveText([LINE]);
  await expect(removeRule(page)).toHaveCount(0);
});
