// S63-05 (AC-5, AC-6; N8, N9, D-T5, D-T6): with the preset set, the import's review warns once per broken rule with its
// count and three names, and imports the names as written; the instructions list the rules in plain words; the model
// export carries `dictionaries.naming_rules` (format revision 2), and a workspace without rules has none.

import { readFile } from "node:fs/promises";
import { parse } from "yaml";
import { dialog, giveFile, openModelImport } from "../slice-62/helpers";
import { downloadBy, openExport } from "../slice-61/helpers";
import { expect, test } from "./fixtures";
import { expectToast, hydrated, loadModel, presetAs, signInAs } from "./helpers";

const FILE = [
  "infomapper: ldm/v1",
  "concepts: [{ name: billing }]",
  "entities:",
  "  - name: invoice header",
  "    concept: billing",
  "    attributes:",
  "      - { name: InvoiceId, type: integer, primary_key: true }",
  "      - { name: InvoiceDate, type: date }",
  "      - { name: TotalAmount, type: decimal }",
  "      - { name: invoice_no, type: string, business_key: true }",
  "relationships: []",
].join("\n");
const TAIL = "They are imported as written; Model checks then offer “Rename to …”.";

test("S63-05: the review warns once per broken rule; the names are imported as written; the instructions list the rules", async ({ page }) => {
  await presetAs();
  const d = await openModelImport(page);
  // the instructions as a file: the rules in plain words, before the naming text
  const [instructions] = await Promise.all([page.waitForEvent("download"), d.getByTestId("button-ldm-instructions-file").click()]);
  const md = await readFile((await instructions.path())!, "utf8");
  expect(md).toContain("- Naming rules the app checks (follow them exactly):");
  expect(md).toContain("  - Attributes: snake_case (e.g. order_date); a primary key of one attribute ends with _id; business keys end with _number or _code");

  await giveFile(page, "billing.yaml", FILE);
  await expect(page.getByTestId("ldm-loaded")).toBeVisible();
  await page.getByTestId("button-ldm-next").click();
  const warnings = d.getByTestId("ldm-warning");
  await expect(warnings.filter({ hasText: "1 concept name: breaks Title Case (billing)." })).toHaveCount(1);
  await expect(warnings.filter({ hasText: "1 entity name: breaks Title Case (invoice header)." })).toHaveCount(1);
  await expect(warnings.filter({ hasText: "2 attribute names: breaks snake_case (InvoiceDate, TotalAmount)." })).toHaveCount(1);
  await expect(warnings.filter({ hasText: "1 attribute name: a business key ends with _number or _code (invoice_no)." })).toHaveCount(1);
  await expect(warnings.filter({ hasText: TAIL })).toHaveCount(4 + 1);

  await page.getByTestId("button-ldm-import").click();
  await expectToast(page, /^Imported 1 concept, 1 entity, 4 attributes and 0 relationships onto Customer & orders/, 20_000);
  await expect(dialog(page)).toHaveCount(0);
  const m = await loadModel();
  expect(m.concepts.some((c) => c.name === "billing" && c.deleted_at === null)).toBe(true);
  const header = m.entities.find((e) => e.name === "invoice header")!;
  expect(m.attributes.filter((a) => a.entity_id === header.id).map((a) => a.name)).toEqual(["InvoiceId", "InvoiceDate", "TotalAmount", "invoice_no"]);
});

test("S63-05: the export carries the rules in dictionaries.naming_rules, revision 2; without rules none", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openExport(page);
  const before = parse((await downloadBy(page, "button-model-download")).text) as { format_revision: number; dictionaries: Record<string, unknown> };
  expect(before.format_revision).toBe(2);
  expect(before.dictionaries).not.toHaveProperty("naming_rules");
  expect(before.dictionaries.values as Record<string, unknown>).not.toHaveProperty("naming_style");

  await presetAs();
  await page.reload();
  await hydrated(page);
  await openExport(page);
  const after = parse((await downloadBy(page, "button-model-download")).text) as { dictionaries: { naming_rules: unknown[]; values: Record<string, unknown> } };
  expect(after.dictionaries.naming_rules).toEqual([
    { kind: "concept", style: "title" },
    { kind: "entity", style: "title" },
    { kind: "attribute", style: "snake", primary_key_suffix: "_id", business_key_suffixes: ["_number", "_code"] },
    { kind: "relationship", style: "lower" },
    { kind: "fact", style: "title" },
    { kind: "dimension", style: "title" },
  ]);
  expect(after.dictionaries.values).toHaveProperty("naming_style");
  expect(after.dictionaries.values).toHaveProperty("naming_kind");
});
