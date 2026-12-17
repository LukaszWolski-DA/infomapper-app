// S63-04 (AC-4, N5, N6, D-S2 a, D-T2): with the preset set, a name that breaks a rule is a Normal model check line with
// the rule and a proposed name; «Rename to …» renames in one undo step; a name taken in its entity is refused with the
// reason; a reader sees the line without the button.

import { undo } from "../slice-03a/helpers";
import { expect, test } from "./fixtures";
import { attributeNamed, checkGroup, expectToast, fixLine, hydrated, loadModel, OM_HOME, openCheckGroup, presetAs, renameAttributeAs, signInAs } from "./helpers";

const line = (page: Parameters<typeof fixLine>[0]) => checkGroup(page, "names").getByTestId("check-line").filter({ hasText: "Customer.Email" });

test("S63-04: a broken name's line, «Rename to …» and its Undo", async ({ page }) => {
  await presetAs();
  await renameAttributeAs("Customer", "email", "Email");
  await signInAs(page, "Łukasz");
  await page.goto(OM_HOME);
  await hydrated(page);
  await expect(checkGroup(page, "names").getByTestId("check-title")).toHaveText("Names that break the naming rules");
  await expect(checkGroup(page, "names")).toHaveAttribute("data-severity", "normal");
  await openCheckGroup(page, "names");
  await expect(line(page)).toContainText("attribute name breaks snake_case; e.g. email");
  const button = fixLine(page, "names", "Customer.Email").getByTestId("button-check-fix");
  await expect(button).toHaveText("Rename to email");
  await button.click();
  await expectToast(page, "Renamed Email to email.");
  await expect.poll(async () => (await attributeNamed("Customer", "email"))?.name).toBe("email");
  await expect(line(page)).toHaveCount(0);

  await undo(page);
  await expect.poll(async () => (await attributeNamed("Customer", "Email"))?.name).toBe("Email");
  await expect(line(page)).toHaveCount(1);
});

test("S63-04: a name taken in its entity is refused with the reason, and nothing is renamed", async ({ page }) => {
  await presetAs();
  await renameAttributeAs("Customer", "email", "Email");
  // another attribute of Customer takes the proposed name
  const m = await loadModel();
  const customer = m.entities.find((e) => e.name === "Customer")!;
  const other = m.attributes.find((a) => a.entity_id === customer.id && a.deleted_at === null && !a.is_primary_key && !["Email", "customer_number"].includes(a.name))!;
  await renameAttributeAs("Customer", other.name, "email");
  await signInAs(page, "Łukasz");
  await page.goto(OM_HOME);
  await hydrated(page);
  await openCheckGroup(page, "names");
  await fixLine(page, "names", "Customer.Email").getByTestId("button-check-fix").click();
  await expectToast(page, "Customer already has email. Rename Email by hand.");
  expect((await attributeNamed("Customer", "Email"))?.name).toBe("Email");
});

test("S63-04: a reader sees the line, not the button", async ({ page }) => {
  await presetAs();
  await renameAttributeAs("Customer", "email", "Email");
  await signInAs(page, "Kasia Zielińska");
  await page.goto(OM_HOME);
  await hydrated(page);
  await openCheckGroup(page, "names");
  await expect(line(page)).toHaveCount(1);
  await expect(page.getByTestId("button-check-fix")).toHaveCount(0);
});
