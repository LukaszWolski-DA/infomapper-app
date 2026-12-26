// Slice 65, step 2: the agent's eight read tools over the local adapter, on the demo (live and its baseline), the help's
// example and Performance test: each answer has its declared shape (A1: objects of `model/v1`), says what the app says
// itself (the export, its counts, the checks, AD-42's lineage), reads nothing the reader may not, and writes nothing.

import { readFile, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { STORE_SCHEMA } from "@/compose";
import { AGENT_INPUTS, AGENT_MODULES, runAgentTool, type AgentReader } from "@/compose/agent-read";
import { ModelV1, modelExportCounts, readModelExport } from "@/compose/model-export";
import { documentStateFor, DOCUMENT_TABLES } from "@/compose/documents";
import { createLocalDataStore } from "@/data/local/store";
import { withExample } from "@/data/example/router";
import type { DataStore } from "@/data/ports";
import { AGENT_MAX_BYTES } from "@/domain/agent/answer";
import { agentModel, CORE_KINDS, listOf, type Fragment } from "@/domain/agent/elements";
import { AGENT_ANSWERS, AGENT_TOOL_NAMES, AGENT_TOOL_TEXTS, type AgentAnswerOf, type AgentToolName } from "@/domain/agent/tools";
import { Attribute, Column, Concept, Entity, Mapping, Project, Relationship, Requirement, SourceRelationship, SourceSystem, Table } from "@/domain/export/model-v1";
import { lineOf, modelChecks } from "@/domain/model/checks";
import { unfinished } from "@/domain/model/unfinished";
import { lineageIndex } from "@/domain/model/lineage";
import { agentCalls, readerOf, type AgentCall } from "./lib/agent-calls";
import { DEMO_WS, EXAMPLE_WS, LARGE_WS, largeDb } from "./lib/model-export";
import { baselineFolder } from "@/data/local/file";

let dir: string;
let file: string;
let store: DataStore;
let demo: AgentReader;
let calls: AgentCall[];
let before: string;

beforeAll(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "agent-read-"));
  file = path.join(dir, "db.json");
  before = JSON.stringify(largeDb());
  await writeFile(file, before);
  store = withExample(createLocalDataStore(file, STORE_SCHEMA), STORE_SCHEMA);
  demo = await readerOf(store, [DEMO_WS]);
  calls = await agentCalls(await readerOf(store, [DEMO_WS, EXAMPLE_WS]), { perKind: 4 });
}, 60_000);
afterAll(() => rm(dir, { recursive: true, force: true }));

async function ask<N extends AgentToolName>(tool: N, input: Record<string, unknown> = {}, reader = demo): Promise<AgentAnswerOf<N>> {
  const answer = await runAgentTool(tool, tool === "list_workspaces" || tool === "get_modeling_guide" ? input : { workspace_id: DEMO_WS, ...input }, reader);
  if (!answer.ok) throw new Error(`${tool}: ${answer.error.message}`);
  return answer.value as AgentAnswerOf<N>;
}
const refusal = async (tool: string, input: unknown, reader = demo) => {
  const answer = await runAgentTool(tool, input, reader);
  if (answer.ok) throw new Error(`${tool} answered`);
  return answer.error;
};
const idOf = async (query: string, kind: string) => (await ask("find_elements", { query, kind })).elements[0]!.id;
const demoBaseline = async () => (await store.baselines.list(DEMO_WS))[0]!;

/** The description of each kind's object in `model/v1`; the module's from the whole description. */
const cube = (ModelV1.shape as Record<string, z.ZodType>).cube as z.ZodOptional<z.ZodObject<Record<string, z.ZodOptional<z.ZodArray<z.ZodType>>>>>;
const ofCube = (key: string) => cube.unwrap().shape[key]!.unwrap().element;
const SHAPES: Record<string, z.ZodType> = {
  concept: Concept,
  entity: Entity,
  attribute: Attribute,
  relationship: Relationship,
  source_system: SourceSystem,
  source_table: Table,
  source_column: Column,
  source_relationship: SourceRelationship,
  mapping: Mapping,
  requirement: Requirement,
  project: Project,
  fact: ofCube("facts"),
  dimension: ofCube("dimensions"),
  dimensional_mapping: ofCube("mappings"),
};

describe("every answer", () => {
  it("has the shape its tool declares, its JSON and at most the limit; every tool answered, live and at a baseline", () => {
    for (const { tool, input, answer } of calls) {
      if (!answer.ok) {
        // the one refusal these calls may meet: lineage from a kind it does not start at
        expect([tool, answer.error.code], `${JSON.stringify(input)} ${answer.error.message}`).toEqual(["get_lineage", "invalid"]);
        continue;
      }
      const parsed = AGENT_ANSWERS[tool as AgentToolName].safeParse(answer.value);
      expect(parsed.error?.issues ?? [], `${tool} ${JSON.stringify(input)}`).toEqual([]);
      expect(JSON.parse(answer.text)).toEqual(JSON.parse(JSON.stringify(answer.value)));
      expect(Buffer.byteLength(answer.text)).toBeLessThanOrEqual(AGENT_MAX_BYTES);
    }
    expect(new Set(calls.filter((c) => c.answer.ok).map((c) => c.tool))).toEqual(new Set(AGENT_TOOL_NAMES));
    expect(calls.some((c) => c.answer.ok && c.input.state !== undefined && c.input.state !== "live")).toBe(true);
    expect(calls.length).toBeGreaterThan(200);
  });

  it("holds the export's objects by its own description, for every kind", async () => {
    const kinds = new Set<string>();
    for (const { tool, answer } of calls) {
      if (tool !== "get_element" || !answer.ok) continue;
      const { element } = answer.value as AgentAnswerOf<"get_element">;
      kinds.add(element.kind);
      expect(SHAPES[element.kind]!.safeParse(element.data).error?.issues ?? [], element.path).toEqual([]);
    }
    expect([...kinds].sort()).toEqual([...CORE_KINDS, ...AGENT_MODULES.flatMap((m) => m.kinds)].filter((k) => k !== "source_relationship" || kinds.has(k)).sort());
  });

  it("was read only: the data file is as it was, to the byte", async () => {
    expect((await readFile(file, "utf8")) === before).toBe(true);
    expect(baselineFolder(file)).toContain(dir);
  });

  it("names no person and holds no token of a person's data: no e-mail of a member", async () => {
    const people = (JSON.parse(before) as { app_user: { email: string }[] }).app_user.map((u) => u.email);
    for (const { answer } of calls) if (answer.ok) for (const email of people) expect(answer.text.includes(email)).toBe(false);
  });
});

describe("what a tool may read (the reader's workspaces only)", () => {
  it("list_workspaces gives those; any other id is not found, whether it exists or not", async () => {
    expect((await ask("list_workspaces")).workspaces).toMatchObject([{ id: DEMO_WS, archived: false }]);
    const other = await refusal("get_model_overview", { workspace_id: LARGE_WS });
    expect(other).toEqual(await refusal("get_model_overview", { workspace_id: "01a0f9e9-0000-7000-8000-000000000001" }));
    expect(other.code).toBe("not_found");
    expect((await ask("list_workspaces", {}, { store, workspaces: [] })).workspaces).toEqual([]);
  });

  it("an element or a baseline of another workspace is not found", async () => {
    const example = await readerOf(store, [EXAMPLE_WS]);
    const entity = await idOf("Customer", "entity");
    expect((await refusal("get_element", { workspace_id: EXAMPLE_WS, element_id: entity }, example)).code).toBe("not_found");
    expect((await refusal("get_model_overview", { workspace_id: EXAMPLE_WS, state: (await demoBaseline()).id }, example)).code).toBe("not_found");
  });

  it("a wrong input is refused with its field: a tool, an id, a kind, a section, an unknown key", async () => {
    expect((await refusal("delete_model", {})).message).toContain("list_workspaces");
    expect((await refusal("get_element", { workspace_id: DEMO_WS, element_id: "x" })).message).toContain("element_id");
    expect((await refusal("find_elements", { workspace_id: DEMO_WS, query: "a", kind: "person" })).message).toContain("dimensional_mapping");
    expect((await refusal("get_model_export", { workspace_id: DEMO_WS, sections: ["people"] })).code).toBe("invalid");
    expect((await refusal("get_model_overview", { workspace_id: DEMO_WS, stat: "live" })).code).toBe("invalid");
    expect((await refusal("get_model_overview", { workspace_id: DEMO_WS, state: "today" })).message).toContain("baseline");
  });
});

describe("the tools say what the app says", () => {
  it("get_model_export without a filter is the dialog's file, live and at a baseline", async () => {
    for (const state of ["live", (await demoBaseline()).id]) {
      const app = (await readModelExport(store, demo.workspaces[0]!, state))!;
      expect((await ask("get_model_export", { state })).model).toEqual(app.file);
    }
  });

  it("get_model_overview: the dialog's counts, the projects' canvases, the rules and the baselines", async () => {
    const app = (await readModelExport(store, demo.workspaces[0]!, "live"))!;
    const { modules, ...counts } = modelExportCounts(app.file);
    const o = await ask("get_model_overview");
    expect(o.counts).toEqual({ ...counts, ...modules });
    expect(o.projects).toHaveLength(listOf(app.file.projects).length);
    expect(Object.keys(o.projects[0]!)).not.toContain("entities");
    expect((o.workspace.settings as { modules: string[] }).modules).toContain("infocube");
    expect(o.baselines.map((b) => b.id)).toEqual((await store.baselines.list(DEMO_WS)).map((b) => b.id));
  });

  it("get_model_checks: the same groups, counts and words as the app's checks over the whole model, InfoCube's too", async () => {
    const snapshot = (await store.snapshot(DEMO_WS, DOCUMENT_TABLES))!;
    const state = documentStateFor(snapshot);
    const input = { model: snapshot.model, lookup: state.lookup, scope: null };
    const app = modelChecks(input, state.modules.moduleChecks(input));
    const c = await ask("get_model_checks");
    expect(c.groups.map((g) => [g.group, g.count])).toEqual(app.groups.map((g) => [g.id, g.items.length]));
    expect(c.checks.map((x) => [x.name, x.message])).toEqual(app.groups.flatMap((g) => g.items.map(lineOf).map((l) => [l.name, l.detail])));
    expect(c.groups.some((g) => g.module === "InfoCube")).toBe(true);
    expect(c.groups.some((g) => g.group === "bk")).toBe(true);
    const high = await ask("get_model_checks", { severity: "high" });
    expect(high.checks).toEqual(c.checks.filter((x) => x.severity === "high"));
    expect((await ask("get_model_checks", { group: "bk" })).checks).toEqual(c.checks.filter((x) => x.group === "bk"));

    // slice 66 (D-T5): what is not finished yet, apart from the checks
    const lacking = unfinished(input, state.modules.moduleUnfinished(input));
    expect(c.not_finished.kinds).toEqual(lacking.map((k) => ({ kind: k.id, title: k.title, count: k.items.length })));
    expect(c.not_finished.items.map((x) => [x.kind, x.name, x.message])).toEqual(lacking.flatMap((k) => k.items.map((i) => [k.id, i.text().name, i.text().detail])));
    expect(c.not_finished.items.length).toBeGreaterThan(0);
    for (const filtered of [high, await ask("get_model_checks", { group: "bk" })]) expect(filtered.not_finished).toEqual({ kinds: c.not_finished.kinds, items: [] });
    const all = await ask("get_model_checks", { not_finished: "all" });
    expect([all.groups, all.checks, all.not_finished]).toEqual([[], [], c.not_finished]);
    const one = await ask("get_model_checks", { not_finished: "nodef" });
    expect([one.checks, one.not_finished.kinds.map((k) => k.kind)]).toEqual([[], ["nodef"]]);
    expect(one.not_finished.items).toEqual(c.not_finished.items.filter((x) => x.kind === "nodef"));
  });

  it("get_element: Customer.email with its mappings, and a fact with its dimensional mappings", async () => {
    const email = await ask("get_element", { element_id: (await ask("find_elements", { query: "Customer.email" })).elements[0]!.id });
    expect(email.element.path).toBe("Customer.email");
    expect(email.owner).toMatchObject({ kind: "entity", name: "Customer" });
    expect(email.neighbours.mappings_in!.length).toBeGreaterThan(1);
    expect(email.neighbours.requirements!.length).toBeGreaterThan(0);
    const fact = await ask("get_element", { element_id: await idOf("Fact Sales", "fact") });
    expect(fact.neighbours.dimensional_mappings_in!.length).toBeGreaterThan(0);
    expect(fact.neighbours.relationships!.length).toBeGreaterThan(0);
  });

  it("get_lineage: up from a fact through Customer's level to the tables, and one step only with a depth", async () => {
    const id = await idOf("Fact Sales", "fact");
    const all = await ask("get_lineage", { element_id: id, direction: "upstream" });
    expect(all.downstream).toBeUndefined();
    expect(all.upstream!.entities.every((e) => e.kind === "entity" && e.distance === 1)).toBe(true);
    expect(all.upstream!.source_tables.every((t) => t.distance === 2) && all.upstream!.source_tables.length > 0).toBe(true);
    const near = await ask("get_lineage", { element_id: id, direction: "upstream", depth: 1 });
    expect(near.upstream!.entities).toEqual(all.upstream!.entities);
    expect([near.upstream!.source_tables, near.upstream!.mappings]).toEqual([[], []]);
    expect((await refusal("get_lineage", { workspace_id: DEMO_WS, element_id: await idOf("Customer", "concept") })).message).toContain("this is a concept");
  });

  it("the filters: a source system and a concept narrow the file, InfoCube's section too; each object as in the whole file", async () => {
    const whole = agentModel((await ask("get_model_export")).model, AGENT_MODULES);
    const system = await idOf("CRM", "source_system");
    const concept = await idOf("Customer", "concept");
    const crm = (await ask("get_model_export", { source_system_id: system })).model as Fragment;
    expect(listOf((crm.sources as Fragment).systems).map((s) => s.id)).toEqual([system]);
    expect(listOf(crm.mappings).length).toBeGreaterThan(0);
    expect(listOf(crm.mappings).length).toBeLessThan(listOf(whole.file.mappings).length);
    const customer = (await ask("get_model_export", { concept_id: concept })).model as Fragment;
    expect(listOf(customer.entities).every((e) => e.concept_id === concept)).toBe(true);
    const dims = listOf((customer.cube as Fragment).dimensions);
    expect(dims.length).toBeGreaterThan(0);
    expect(dims.every((d) => d.concept_id === concept)).toBe(true);
    for (const f of [crm, customer]) {
      expect(ModelV1.safeParse(f).error?.issues ?? []).toEqual([]);
      for (const e of agentModel(f, AGENT_MODULES).elements) if (!["source_system", "project"].includes(e.kind)) expect(e.data).toEqual(whole.byId.get(e.id)!.data);
    }
    expect((await refusal("get_model_export", { workspace_id: DEMO_WS, concept_id: system })).message).toContain("No concept");
  });
});

describe("a large model (Performance test)", () => {
  it("its whole export is refused with how to narrow it; its sections and one entity are answered", async () => {
    const large = await readerOf(store, [LARGE_WS]);
    const error = await refusal("get_model_export", { workspace_id: LARGE_WS }, large);
    expect(error.code).toBe("too_large");
    expect(error.message).toMatch(/source system.*concept/);
    const entities = await runAgentTool("get_model_export", { workspace_id: LARGE_WS, sections: ["entities"] }, large);
    expect(entities.ok).toBe(true);
  });
});

describe("pathsOf agrees with AD-42's other answers, on the demo and Performance test", () => {
  it.each([["the demo", DEMO_WS], ["Performance test", LARGE_WS]])("%s", async (_name, ws) => {
    const snapshot = (await store.snapshot(ws, DOCUMENT_TABLES))!;
    const index = lineageIndex(documentStateFor(snapshot).requirements, snapshot.model);
    const { entities, attributes, sourceTables, sourceColumns } = snapshot.model;
    const live = (rows: readonly { id: string; deleted_at: string | null }[]) => rows.filter((r) => r.deleted_at === null).map((r) => r.id);
    const wrong: string[] = [];
    const same = (what: string, a: readonly string[], b: readonly string[]) => {
      if ([...a].sort().join() !== [...b].sort().join()) wrong.push(what);
    };
    const own = new Map(attributes.map((a) => [a.id, a.entity_id]));
    let checked = 0;
    for (const kind of ["entity", "source_table"] as const)
      for (const id of live(kind === "entity" ? entities : sourceTables))
        for (const direction of ["up", "down"] as const) {
          const p = index.pathsOf({ kind, id }, direction)!;
          const s = index.stepsOf({ kind, id }, direction)!;
          expect({ entities: p.entities, tables: p.tables }).toEqual(s);
          checked++;
        }
    for (const kind of ["attribute", "source_column"] as const)
      for (const id of live(kind === "attribute" ? attributes : sourceColumns)) {
        const whole = index.lineageOf({ kind, id })!;
        const [up, down] = [index.pathsOf({ kind, id }, "up")!, index.pathsOf({ kind, id }, "down")!];
        const both = (k: keyof typeof up, ...more: string[]) => [...new Set([...up[k], ...down[k]].map((x) => x.id).concat(more))];
        const attribute = kind === "attribute";
        same(`${id} attributes`, both("attributes", ...(attribute ? [id] : [])), [...whole.attributes, ...whole.dimensional]);
        same(`${id} entities`, both("entities", ...(attribute ? [own.get(id)!] : [])), whole.entities);
        same(`${id} columns`, both("columns", ...(attribute ? [] : [id])), whole.columns);
        same(`${id} mappings`, both("mappings"), whole.mappings);
        same(`${id} feeds`, both("feeds"), whole.feeds);
        checked++;
      }
    expect(wrong).toEqual([]);
    expect(checked).toBeGreaterThan(100);
  });
});

describe("the tools' descriptions", () => {
  it("each has its texts; the inputs make a JSON Schema an agent can read, every field described", () => {
    for (const name of AGENT_TOOL_NAMES) {
      expect(AGENT_TOOL_TEXTS[name].description.length).toBeGreaterThan(40);
      const schema = z.toJSONSchema(AGENT_INPUTS[name], { io: "input" }) as { properties?: Record<string, { description?: string }>; additionalProperties?: boolean };
      expect(schema.additionalProperties).toBe(false);
      for (const [field, p] of Object.entries(schema.properties ?? {})) expect(p.description, `${name}.${field}`).toBeTruthy();
    }
  });
});
