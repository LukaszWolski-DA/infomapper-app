// Slice 62 (AD-49, D-S2 to D-S7): a model/v1 export imports as an ldm/v1 file. The demo's, the help's example's and
// Performance test's exports, YAML and JSON, read and plan with no error; the logical part's counts are what the plan
// holds; the copies in the file stand for the key copies (nothing is copied twice). Also the format's docs kept equal
// to the code: the tolerated forms' table in model-v1.md and `ldm-v1.schema.json` (`npm run formats:build`).

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { modelExportFile, modelExportText } from "@/compose/model-export";
import { ldmSchemaText } from "@/domain/ldm/files";
import { planLdm, type LdmWorkspace } from "@/domain/ldm/plan";
import { readLdm } from "@/domain/ldm/read";
import { toleratedTable } from "@/domain/ldm/tolerated";
import { DEMO_WS, LARGE_WS, LIVE, demoDb, exampleStates, largeDb, snapshotOf } from "./lib/model-export";

/** The logical part of a model/v1 file, as this test reads it. */
type LogicalFile = {
  concepts?: { name: string }[];
  entities?: { name: string; attributes?: { name: string; copy_of_id?: string; copy_of_deleted?: boolean }[] }[];
  relationships?: unknown[];
};
const logicalOf = (file: unknown) => file as LogicalFile;

const builtins = ["object", "link", "dictionary", "context", "informative"].map((code) => ({ code, name: code[0]!.toUpperCase() + code.slice(1) }));

describe("a model/v1 export imports as ldm/v1 (AD-49)", () => {
  const cases = [
    ["the demo", () => snapshotOf(demoDb(), DEMO_WS)],
    ["the example", () => exampleStates().live],
    ["Performance test", () => snapshotOf(largeDb(), LARGE_WS)],
  ] as const;
  for (const [name, snapshotFn] of cases) {
    it(`${name}: no error, the logical part's counts, YAML and JSON the same`, () => {
      const snapshot = snapshotFn();
      const exported = modelExportFile(snapshot, LIVE);
      const file = logicalOf(exported);
      const logical = {
        concepts: (file.concepts ?? []).length,
        entities: (file.entities ?? []).length,
        attributes: (file.entities ?? []).reduce((n, e) => n + (e.attributes ?? []).length, 0),
        relationships: (file.relationships ?? []).length,
      };
      // another workspace: none of its names taken
      const ws: LdmWorkspace = { concepts: [], entities: [], stereotypes: builtins };
      const yaml = planLdm(readLdm(modelExportText(exported, "yaml")), ws);
      const json = planLdm(readLdm(modelExportText(exported, "json")), ws);
      expect(yaml.errors).toEqual([]);
      expect(yaml.counts).toMatchObject(logical);
      expect(json.counts).toEqual(yaml.counts);
      // every copy in the file stays a copy; with the hand-written keys of D-S6 they stand for the key copies, so
      // nothing is copied twice
      const copiesInFile = (file.entities ?? []).flatMap((e) => (e.attributes ?? []).filter((a) => a.copy_of_id && !a.copy_of_deleted).map((a) => `${e.name}.${a.name}`));
      const planned = yaml.entities.flatMap((e) => e.attributes.filter((a) => a.copyOf && !a.added).map((a) => `${e.name}.${a.name}`));
      expect(planned).toEqual(expect.arrayContaining(copiesInFile));
      const standing = new Set(yaml.keyCopies.filter((k) => k.existing).map((k) => `${yaml.entities.find((e) => e.key === k.many)!.name}.${k.name}`));
      for (const path of planned.filter((x) => !copiesInFile.includes(x))) expect(standing).toContain(path);
      // and its concepts' and entities' names come back as they were (the workspace has none of them)
      expect(yaml.renames.filter((r) => r.kind !== "attribute")).toEqual([]);
    });
  }

  it("the demo's review names the key it makes a copy and the attribute it renames (Łukasz, step 2)", () => {
    const p = planLdm(readLdm(modelExportText(modelExportFile(snapshotOf(demoDb(), DEMO_WS), LIVE), "yaml")), { concepts: [], entities: [], stereotypes: builtins });
    expect(p.warnings.map((w) => w.message)).toContain("Customer Address.country_code stands for the copied key Country.country_code: it becomes its copy.");
    expect(p.renames).toEqual([{ kind: "attribute", from: "Product.Product_Name", to: "Product.Product_Name_IMP" }]);
  });

  it("the workspace's own names get _IMP when it is imported into itself", () => {
    const snapshot = snapshotOf(demoDb(), DEMO_WS);
    const exported = modelExportFile(snapshot, LIVE);
    const file = logicalOf(exported);
    const ws: LdmWorkspace = { concepts: (file.concepts ?? []).map((c) => c.name), entities: (file.entities ?? []).map((e) => e.name), stereotypes: builtins };
    const p = planLdm(readLdm(modelExportText(exported, "yaml")), ws);
    const own = p.renames.filter((r) => r.kind !== "attribute");
    expect(own.length).toBe((file.concepts ?? []).length + (file.entities ?? []).length);
    expect(own.every((r) => r.to === `${r.from}_IMP`)).toBe(true);
  });
});

describe("the format's docs are the code's (npm run formats:build)", () => {
  it("model-v1.md lists the tolerated forms (D-S1)", () => {
    expect(readFileSync("docs/formats/model-v1.md", "utf8").replace(/\r\n/g, "\n")).toContain(toleratedTable());
  });
  it("ldm-v1.schema.json is the one the code writes", () => {
    expect(readFileSync("docs/formats/ldm-v1.schema.json", "utf8")).toBe(ldmSchemaText());
  });
});
