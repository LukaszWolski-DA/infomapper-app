// S62-02 (slice 62, AC-3; L3, D-S1): the prototype's file with mistakes lists every error at once (with its line) and
// imports nothing; the warnings of L3 with their defaults; YAML and JSON give the same plan (one parser).

import { parse } from "yaml";
import { test, expect } from "./fixtures";
import { entityNames, expectedPlan, giveFile, openModelImport, sample } from "./helpers";

test("S62-02: every error at once, nothing imported", async ({ page }) => {
  const text = sample("with-mistakes.yaml");
  const plan = await expectedPlan(text);
  const before = await entityNames();
  const d = await openModelImport(page);
  await giveFile(page, "with-mistakes.yaml", text);
  await expect(d.getByTestId("ldm-errors")).toContainText("The file can’t be imported.");
  await expect(d.getByTestId("ldm-error")).toHaveText(plan.errors.map((e) => `${e.line ? `Line ${e.line}: ` : ""}${e.message}`));
  expect(plan.errors).toHaveLength(7);
  await expect(d.getByTestId("ldm-warning")).toHaveCount(plan.warnings.length);
  await expect(d.getByTestId("ldm-errors")).toContainText("The type “Money” is not one of string, integer, decimal, boolean, date, datetime, json, custom (Order.amount); it becomes string.");
  await expect(d.getByTestId("ldm-errors")).toContainText("The stereotype “Hub” is not in this workspace (Order); it becomes Object.");
  await expect(d.getByTestId("button-ldm-next")).toBeDisabled();
  await expect(d.getByTestId("ldm-note")).toHaveText("Fix the file to continue.");
  expect(await entityNames()).toEqual(before);
});

test("S62-02: YAML and JSON give the same review, with the warnings and their defaults", async ({ page }) => {
  const yaml = sample("order-product-invoice.yaml");
  const json = JSON.stringify(parse(yaml), null, 2);
  const d = await openModelImport(page);

  const reviewOf = async (name: string, text: string) => {
    await giveFile(page, name, text);
    await expect(d.getByTestId("ldm-loaded")).toBeVisible();
    await d.getByTestId("button-ldm-next").click();
    const review = {
      counts: await d.getByTestId("ldm-counts").innerText(),
      warnings: await d.getByTestId("ldm-warning").allInnerTexts(),
      copies: await d.getByTestId("ldm-copy").allInnerTexts(),
      relationships: await d.getByTestId("ldm-relationship").allInnerTexts(),
    };
    await d.getByTestId("button-ldm-back").click();
    await d.getByTestId("button-ldm-clear").click();
    return review;
  };
  const fromYaml = await reviewOf("ldm-example-order-product-invoice.yaml", yaml);
  const fromJson = await reviewOf("ldm-example-order-product-invoice.json", json);
  // the lines differ between the two texts: the warnings are compared without them
  const noLines = (ws: string[]) => ws.map((w) => w.replace(/^Line \d+: /, ""));
  expect({ ...fromJson, warnings: noLines(fromJson.warnings) }).toEqual({ ...fromYaml, warnings: noLines(fromYaml.warnings) });
  // the three key copies, named as the plan names them in this workspace (its Product and Order Line get _IMP)
  const plan = await expectedPlan(yaml);
  const name = (key: string) => plan.entities.find((e) => e.key === key)!.name;
  const path = (key: string) => plan.entities.flatMap((e) => e.attributes.map((a) => [a.key, `${e.name}.${a.name}`] as const)).find(([k]) => k === key)![1];
  expect(fromYaml.copies).toEqual(plan.keyCopies.map((k, i) => `${i ? ", " : ""}${name(k.many)}.${k.name} (copy of ${path(k.original)})`));
  expect(fromYaml.copies).toHaveLength(3);
  expect(fromYaml.warnings.join("\n")).toContain("pk (4 times) is an older form: it was read as primary_key.");
});
