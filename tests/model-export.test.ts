// Slice 61, step 2 (S61-02, S61-03, AC-3, AC-4, AC-5's content): the model export's domain over the demo, the example and
// Performance test. The file is the description's (the schema validates it), every reference resolves, every dictionary
// name and closed-list code is defined, YAML and JSON hold the same content, two writes are the same bytes, a small change
// is a small diff, and the committed schema and example file are what the code writes.

import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { MODEL_EXPORTS, ModelV1, modelExportCounts, modelExportFile, modelExportSchemaText, modelExportText } from "@/compose/model-export";
import { checkModelFile, checkValues } from "@/domain/export/check";
import { canonical } from "@/domain/export/write";
import type { Attribute, Entity } from "@/domain/types";
import { DEMO_WS, LARGE_WS, LIVE, demoDb, exampleFile, exampleStates, largeDb, snapshotOf } from "./lib/model-export";

/** The fields whose value is a code of a closed list, and the list (`dictionaries.values`). */
const VALUE_FIELDS = {
  type: "data_type",
  from_cardinality: "cardinality",
  to_cardinality: "cardinality",
  object_type: "source_object_type",
  status: "",
  kind: "",
  priority: "requirement_priority",
  severity: "requirement_severity",
  fact_type: "fact_type",
  history: "history",
  additivity: "additivity",
} as const;

/** The lists the generic check can read by key alone (`status` and `kind` depend on where they stand: checked apart). */
const PLAIN_FIELDS = Object.fromEntries(Object.entries(VALUE_FIELDS).filter(([, v]) => v)) as Record<string, string>;

function everyCheck(file: Record<string, unknown>) {
  expect(() => ModelV1.parse(file)).not.toThrow();
  expect(checkModelFile(file)).toEqual([]);
  // `type` of a source column is the source's physical type, no code: leave the sources out of the generic walk
  expect(checkValues({ ...file, sources: undefined }, PLAIN_FIELDS)).toEqual([]);
  const values = (file.dictionaries as { values: Record<string, Record<string, unknown>> }).values;
  for (const m of (file.mappings as { status: string; kind: string }[] | undefined) ?? []) {
    expect(values.mapping_status).toHaveProperty(m.status);
    expect(values.mapping_kind).toHaveProperty(m.kind);
  }
  for (const r of (file.requirements as { status: string; kind: string }[] | undefined) ?? []) {
    expect(values.requirement_status).toHaveProperty(r.status);
    expect(values.requirement_kind).toHaveProperty(r.kind);
  }
}

describe("model/v1 (slice 61)", () => {
  const demo = () => modelExportFile(snapshotOf(demoDb(), DEMO_WS), LIVE);

  it("the demo: valid, every reference resolves, every name and code defined", () => {
    const file = demo();
    everyCheck(file);
    expect(file.infomapper).toBe("model/v1");
    expect(Object.keys(file)).toEqual(["infomapper", "format_revision", "state", "workspace", "dictionaries", "concepts", "entities", "relationships", "sources", "mappings", "requirements", "projects", "cube"]);
  });

  it("the example's live model and its baseline Stage 1 sign-off", () => {
    const { live, stage1, stage1State } = exampleStates();
    const now = modelExportFile(live, LIVE);
    const then = modelExportFile(stage1, stage1State);
    everyCheck(now);
    everyCheck(then);
    expect(then.state).toEqual({ kind: "baseline", changed_at: "2026-12-08T12:00:00.000Z", name: "Stage 1 sign-off", id: stage1State.kind === "baseline" ? stage1State.id : "", note: "Signed off with the operations team on 8 December 2026." });
    // 9 December's changes are not in the sign-off: Customer.phone came after it
    const attributes = (f: Record<string, unknown>) => (f.entities as { name: string; attributes?: { name: string }[] }[]).flatMap((e) => (e.attributes ?? []).map((a) => `${e.name}.${a.name}`));
    expect(attributes(now)).toContain("Customer.phone");
    expect(attributes(then)).not.toContain("Customer.phone");
  });

  it("Performance test", () => {
    const file = modelExportFile(snapshotOf(largeDb(), LARGE_WS), LIVE);
    everyCheck(file);
    const counts = modelExportCounts(file);
    expect(counts.entities).toBeGreaterThan(0);
    expect(counts.columns).toBeGreaterThan(0);
  });

  it("two writes of one state are the same bytes, in YAML and in JSON", () => {
    for (const format of ["yaml", "json"] as const) {
      expect(modelExportText(demo(), format)).toBe(modelExportText(demo(), format));
      const large = () => modelExportText(modelExportFile(snapshotOf(largeDb(), LARGE_WS), LIVE), format);
      expect(large()).toBe(large());
    }
  });

  it("does not depend on the rows' stored order", () => {
    const reversed = demoDb((db) => {
      for (const rows of Object.values(db as unknown as Record<string, unknown[]>)) if (Array.isArray(rows)) rows.reverse();
    });
    expect(modelExportText(modelExportFile(snapshotOf(reversed, DEMO_WS), LIVE), "yaml")).toBe(modelExportText(demo(), "yaml"));
  });

  it("YAML and JSON hold the same content", () => {
    for (const file of [demo(), exampleFile()]) {
      const fromYaml = parse(modelExportText(file, "yaml"), { version: "1.2" });
      expect(parse(modelExportText(file, "yaml"), { version: "1.1" })).toEqual(fromYaml);
      const fromJson = JSON.parse(modelExportText(file, "json"));
      expect(fromYaml).toEqual(fromJson);
      expect(fromJson).toEqual(file);
    }
  });

  it("a small change is a small diff: one attribute's length is one line", () => {
    const before = modelExportText(demo(), "yaml").split("\n");
    const changed = demoDb((db) => {
      const a = (db.attribute as Attribute[]).find((x) => x.workspace_id === DEMO_WS && x.deleted_at === null && x.type_length !== null)!;
      a.type_length = a.type_length! + 7;
    });
    const after = modelExportText(modelExportFile(snapshotOf(changed, DEMO_WS), LIVE), "yaml").split("\n");
    expect(after.length).toBe(before.length);
    expect(after.filter((line, i) => line !== before[i])).toHaveLength(1);
  });

  it("a card moved or resized on a canvas changes nothing", () => {
    const before = modelExportText(demo(), "yaml");
    const moved = demoDb((db) => {
      const item = db.canvas_item.find((i) => i.workspace_id === DEMO_WS && i.deleted_at === null)!;
      item.x += 400;
      item.width = 333;
    });
    expect(modelExportText(modelExportFile(snapshotOf(moved, DEMO_WS), LIVE), "yaml")).toBe(before);
  });

  it("names that trip YAML read back as written", () => {
    const tricky = ["no", "yes", "on", "Off", "0123", "0o17", "0x1F", "1_000", "2026-12-09", "12:30", "1e3", ".inf", "~", "null", ": x", "#x", "- y", "a\tb", "*star", "&amp", "!tag", "'q'", '"d"', "Zażółć 🙂", "  lead", "trail  "];
    const db = demoDb((d) => {
      const entities = (d.entity as Entity[]).filter((e) => e.workspace_id === DEMO_WS && e.deleted_at === null && e.model_level === "logical");
      tricky.forEach((name, i) => (entities[i % entities.length]!.alias = name));
      tricky.forEach((name, i) => ((d.attribute as Attribute[]).filter((a) => a.workspace_id === DEMO_WS && a.deleted_at === null)[i]!.name = name));
    });
    const file = modelExportFile(snapshotOf(db, DEMO_WS), LIVE);
    // a YAML 1.2 reader and a YAML 1.1 reader (PyYAML's) read the same strings
    expect(parse(modelExportText(file, "yaml"), { version: "1.2" })).toEqual(file);
    expect(parse(modelExportText(file, "yaml"), { version: "1.1" })).toEqual(file);
  });

  // chore/alias-tests (Łukasz, 20 December 2026): an attribute's alias reaches the file from its own row
  const fileAttributes = (file: Record<string, unknown>) =>
    (file.entities as { attributes?: { id: string; alias?: string; copy_of_id?: string }[] }[]).flatMap((e) => e.attributes ?? []);
  const inBoth = (db: ReturnType<typeof demoDb>) => {
    const file = modelExportFile(snapshotOf(db, DEMO_WS), LIVE);
    return [parse(modelExportText(file, "yaml"), { version: "1.2" }), JSON.parse(modelExportText(file, "json"))] as Record<string, unknown>[];
  };

  it("an attribute's alias is in the file, in YAML and in JSON; without one the key is absent", () => {
    let id = "";
    const db = demoDb((d) => {
      const a = (d.attribute as Attribute[]).find((x) => x.workspace_id === DEMO_WS && x.deleted_at === null && x.copied_from_attribute_id === null && x.alias === null)!;
      a.alias = "Numer zamówienia";
      id = a.id;
    });
    for (const file of inBoth(db)) {
      const attributes = fileAttributes(file);
      expect(attributes.find((a) => a.id === id)).toHaveProperty("alias", "Numer zamówienia");
      const without = attributes.filter((a) => a.id !== id);
      expect(without.length).toBeGreaterThan(0);
      for (const a of without) expect(a).not.toHaveProperty("alias");
    }
  });

  it("a copy keeps its own alias after its original's alias changes (P10, D-63)", () => {
    const live = (d: ReturnType<typeof demoDb>) => (d.attribute as Attribute[]).filter((x) => x.workspace_id === DEMO_WS && x.deleted_at === null);
    const copy = live(demoDb()).find((x) => x.copied_from_attribute_id !== null && live(demoDb()).some((o) => o.id === x.copied_from_attribute_id))!;
    const originalId = copy.copied_from_attribute_id!;
    const db = demoDb((d) => {
      live(d).find((x) => x.id === copy.id)!.alias = "Klient (kopia)";
      live(d).find((x) => x.id === originalId)!.alias = "Klient";
    });
    const changed = demoDb((d) => {
      live(d).find((x) => x.id === copy.id)!.alias = "Klient (kopia)";
      live(d).find((x) => x.id === originalId)!.alias = "Numer klienta";
    });
    for (const [file, original] of [...inBoth(db).map((f) => [f, "Klient"] as const), ...inBoth(changed).map((f) => [f, "Numer klienta"] as const)]) {
      const attributes = fileAttributes(file);
      expect(attributes.find((a) => a.id === copy.id)).toMatchObject({ alias: "Klient (kopia)", copy_of_id: originalId });
      expect(attributes.find((a) => a.id === originalId)).toHaveProperty("alias", original);
    }
  });

  it("keeps the levels apart: entities and relationships are logical, facts and dimensions are InfoCube's", () => {
    const file = demo();
    const cube = file.cube as { facts: { name: string }[]; dimensions: { name: string }[] };
    const logical = (file.entities as { name: string }[]).map((e) => e.name);
    expect(cube.facts.length).toBeGreaterThan(0);
    expect(cube.dimensions.length).toBeGreaterThan(0);
    for (const x of [...cube.facts, ...cube.dimensions]) expect(logical).not.toContain(x.name);
    const counts = modelExportCounts(file);
    expect(counts.modules).toEqual({ facts: cube.facts.length, dimensions: cube.dimensions.length });
  });

  it("without InfoCube there is no cube section", () => {
    const db = demoDb((d) => {
      d.workspace.find((w) => w.id === DEMO_WS)!.infocube = false;
    });
    const file = modelExportFile(snapshotOf(db, DEMO_WS), LIVE);
    expect(file.cube).toBeUndefined();
    expect(Object.keys((file.dictionaries as { values: object }).values)).not.toContain("fact_type");
  });

  it("holds the model's own state only: no computed value, no person, no audit time (Łukasz, 17 December 2026)", () => {
    const { live, stage1, stage1State } = exampleStates();
    for (const file of [demo(), modelExportFile(live, LIVE), modelExportFile(stage1, stage1State), modelExportFile(snapshotOf(largeDb(), LARGE_WS), LIVE)]) {
      const json = modelExportText(file, "json");
      for (const key of ["type_check", "type_conflict", "coverage", "fits", "outrigger_of", "approved_by", "approved_at", "created_by", "created_at", "updated_by", "updated_at", "reviewed_by", "resolved_by", "missing_since", "retired_since", "owner", "email", "display_name"])
        expect(json, key).not.toContain(`"${key}":`);
      // the only time in a file is the head's changed_at
      const times = json.match(/"\d{4}-\d{2}-\d{2}T[^"]*"/g) ?? [];
      expect(times).toEqual([JSON.stringify((file.state as { changed_at: string }).changed_at)]);
      expect(json).not.toMatch(/@[a-z0-9-]+\.[a-z]{2,}/i);
    }
  });

  it("canonical refuses a field the description does not know", () => {
    expect(() => canonical(ModelV1, { infomapper: "model/v1", surprise: 1 })).toThrow(/surprise/);
  });

  it("every module's section key is in the schema, after projects", () => {
    const keys = Object.keys(ModelV1.shape);
    for (const c of MODEL_EXPORTS) expect(keys.indexOf(c.key)).toBeGreaterThan(keys.indexOf("projects"));
  });

  it("the committed JSON Schema is the one the code writes (npm run formats:build)", () => {
    expect(readFileSync("docs/formats/model-v1.schema.json", "utf8")).toBe(modelExportSchemaText());
  });

  it("the committed example file is the example's export (npm run formats:build)", () => {
    expect(readFileSync("docs/formats/model-v1.example.yaml", "utf8")).toBe(modelExportText(exampleFile(), "yaml"));
  });
});
