// S61-03 (slice 61, AC-4): self-contained. Every stereotype, classification, status and kind the file names is defined in
// its dictionaries; «JSON Schema (model/v1)» downloads the format's schema (the one `docs/formats/` holds), and the file
// is valid against the format's description it is generated from (Zod's `ModelV1`, whose JSON Schema that is).

import { readFileSync } from "node:fs";
import { test, expect } from "./fixtures";
import { ModelV1 } from "../../src/compose/model-export";
import { checkModelFile } from "../../src/domain/export/check";
import { downloadBy, openExport, signInAs, yamlOf } from "./helpers";

test.use({ seed: "full" });

type Named = { name?: string; columns?: Named[]; classifications?: string[]; stereotype?: string; status?: string; kind?: string };

test("S61-03: every name of a dictionary used in the file is defined there; the schema downloads and the file is valid", async ({ page }) => {
  await signInAs(page, "Łukasz");
  await openExport(page);
  const file = yamlOf((await downloadBy(page, "button-model-download")).text) as Record<string, unknown>;

  const dictionaries = file.dictionaries as { stereotypes: { code: string }[]; classifications: { code?: string; name: string; scope: string }[]; values: Record<string, Record<string, unknown>> };
  const stereotypes = new Set(dictionaries.stereotypes.map((s) => s.code));
  for (const e of file.entities as Named[]) expect(stereotypes, e.name).toContain(e.stereotype);
  const classes = (scope: string) => new Set(dictionaries.classifications.filter((c) => c.scope === scope).map((c) => c.code ?? c.name));
  const tables = (file.sources as { systems: { tables?: Named[] }[] }).systems.flatMap((s) => s.tables ?? []);
  let used = 0;
  for (const t of tables) {
    for (const c of t.classifications ?? []) expect(classes("table"), t.name).toContain(c);
    for (const col of t.columns ?? []) {
      for (const c of col.classifications ?? []) {
        used++;
        expect(classes("column"), col.name).toContain(c);
      }
    }
  }
  expect(used).toBeGreaterThan(0);
  for (const m of file.mappings as Named[]) {
    expect(Object.keys(dictionaries.values.mapping_status!)).toContain(m.status);
    expect(Object.keys(dictionaries.values.mapping_kind!)).toContain(m.kind);
  }
  for (const r of file.requirements as Named[]) {
    expect(Object.keys(dictionaries.values.requirement_status!)).toContain(r.status);
    expect(Object.keys(dictionaries.values.requirement_kind!)).toContain(r.kind);
  }
  expect(checkModelFile(file)).toEqual([]);

  // the schema: the committed one, downloadable from the dialog
  const schema = await downloadBy(page, "button-model-schema");
  expect(schema.name).toBe("infomapper-model-v1.schema.json");
  expect(schema.text).toBe(readFileSync("docs/formats/model-v1.schema.json", "utf8"));
  expect(JSON.parse(schema.text).$id).toBe("infomapper:model/v1");
  // the file is valid against the description the schema is generated from
  expect(ModelV1.safeParse(file).success).toBe(true);
});
