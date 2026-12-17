// S62-03 (slice 62, AC-4 and AC-5; L1, L4, D-63): the Bike rental sample's review (the counts, the `_IMP` names, the five
// key copies) and its import in one undo step; Undo removes all of it; every imported one-to-many relationship has its
// copied key, so the model checks find no «Relationships without a copied key» for it.

import { test, expect } from "./fixtures";
import { CANVAS, dialog, entityNames, expectToast, expectedPlan, giveFile, loadModel, openModelImport, sample } from "./helpers";

test("S62-03: the review, the import as one undo step, its key copies", async ({ page }) => {
  const text = sample("bike-rental.yaml");
  const plan = await expectedPlan(text);
  const before = await entityNames();
  const d = await openModelImport(page);
  await giveFile(page, "bike-rental.yaml", text);
  await expect(d.getByTestId("ldm-loaded")).toContainText("bike-rental.yaml");
  await d.getByTestId("button-ldm-next").click();

  // the review
  await expect(d.getByTestId("ldm-count-concepts")).toHaveText("4 concepts");
  await expect(d.getByTestId("ldm-count-entities")).toHaveText("5 entities");
  await expect(d.getByTestId("ldm-count-attributes")).toHaveText("21 attributes");
  await expect(d.getByTestId("ldm-count-relationships")).toHaveText("5 relationships");
  await expect(d.getByTestId("ldm-count-keyCopies")).toHaveText("5 key copies");
  await expect(d.getByTestId("ldm-rename")).toHaveText(plan.renames.map((r, i) => `${i ? ", " : ""}${r.kind} ${r.from} → ${r.to}`));
  expect(plan.renames.map((r) => r.to)).toContain("Customer_IMP");
  await expect(d.getByTestId("ldm-copy")).toHaveText([
    "Rental.customer_id (copy of Customer_IMP.customer_id)",
    ", Rental.bike_id (copy of Bike.bike_id)",
    ", Bike.model_code (copy of Bike Model.model_code)",
    ", Rental.station_id (copy of Station.station_id)",
    ", Customer_IMP.referred_by (copy of Customer_IMP.customer_id)",
  ]);
  await expect(d.getByTestId("ldm-concept")).toHaveCount(4);
  // the workspace's stereotype names, never their codes (Łukasz, step 3)
  await expect(d.getByTestId("ldm-entity-meta")).toHaveText([/^Object · alias Rider · /, /^Link · /, /^Object · /, /^Dictionary · /, /^Object · alias Dock · /]);
  await expect(d.getByTestId("ldm-relationship")).toHaveCount(5);
  await expect(d.getByTestId("ldm-note")).toHaveText("Nothing is written until you import. The import is one undo step.");

  // the import: one undo step
  await d.getByTestId("button-ldm-import").click();
  await expectToast(page, `Imported 4 concepts, 5 entities, 21 attributes and 5 relationships onto ${CANVAS}, with 5 foreign key copies. ${plan.renames.length} names got _IMP.`, 20_000);
  await expect(dialog(page)).toHaveCount(0);
  const after = await loadModel();
  const imported = after.entities.filter((e) => !before.includes(e.name) || e.name.endsWith("_IMP"));
  expect(imported.map((e) => e.name).sort()).toEqual(plan.entities.map((e) => e.name).sort());

  // the key copies, as paste makes them (D-63): every one-to-many relationship's many side holds the one side's key
  const ids = new Set(imported.map((e) => e.id));
  const attributes = after.attributes.filter((a) => ids.has(a.entity_id));
  const byId = new Map(attributes.map((a) => [a.id, a]));
  for (const r of after.relationships.filter((x) => ids.has(x.from_entity_id))) {
    const [one, many] = r.from_max === "1" ? [r.from_entity_id, r.to_entity_id] : [r.to_entity_id, r.from_entity_id];
    const pk = attributes.find((a) => a.entity_id === one && a.is_primary_key)!;
    const copy = attributes.find((a) => a.entity_id === many && a.copied_from_attribute_id === pk.id);
    expect(copy, `${r.label}`).toMatchObject({ is_foreign_key: true, data_type: pk.data_type });
  }
  expect(attributes.filter((a) => a.copied_from_attribute_id && byId.has(a.copied_from_attribute_id))).toHaveLength(5);

  // Undo removes all of it
  await page.getByTestId("button-undo").click();
  await expect.poll(async () => (await entityNames()).sort()).toEqual([...before].sort());
  expect((await loadModel()).concepts.map((c) => c.name)).not.toContain("Fleet");
});

test("S62-03: a refusal stays in the dialog, on the review (D-T14)", async ({ page }) => {
  const d = await openModelImport(page);
  await giveFile(page, "bike-rental.yaml", sample("bike-rental.yaml"));
  await d.getByTestId("button-ldm-next").click();
  // the canvas is refused by the server: the answer is drawn in the dialog, not in a toast under it
  await page.route("**/model-import", (route) =>
    route.request().method() === "POST" ? route.fulfill({ json: { ok: false, code: "not_found", message: "This canvas no longer exists." } }) : route.continue(),
  );
  await d.getByTestId("button-ldm-import").click();
  await expect(d.getByTestId("ldm-refusal")).toHaveText("Not imported. This canvas no longer exists.");
  await expect(d.getByTestId("button-ldm-import")).toBeEnabled();
  await expect(page.locator('[data-testid="toast"][data-visible="true"]')).toHaveCount(0);
});
