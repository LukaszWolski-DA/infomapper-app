// The catalog entry's save (slice 42, S42-02 to S42-04, S42-06; step 1's § 8, C1 a, C8 a): every refusal with its words,
// the tag rules, real values on personal data, an empty save, the version check; where an item's entry is, InfoCube's
// kinds through the rows behind them; the organization's tag list; and the demo's four entries under the local rules.

import { describe, expect, it } from "vitest";
import { CATALOG_TABLES, catalogLineage, workspaceCatalogItems } from "@/compose/catalog";
import { addAllDemoData, addSeedDemoData } from "@/compose/seed";
import { buildSeed, SEED_IDS } from "@/data/local/seed";
import type { CommandResult } from "@/domain/changes";
import { ARCHIVED_MESSAGE } from "@/domain/errors";
import { makeCtx, T0 } from "@/domain/__fixtures__/domain";
import { workspaceSnapshotOf, type StoredRows } from "@/domain/model/workspace-model";
import type { ModuleTable } from "@/domain/types";
import { INFOCATALOG_RULES } from "@/modules/infocatalog/data/tables";
import { DEMO_ENTRIES } from "@/modules/infocatalog/data/demo";
import { ENTRY_TEXTS, entryTargetOf, parseTags, saveCatalogEntry, tagList, type EntryInput, type EntryState } from "@/modules/infocatalog/domain/entry";
import { ENTRY_ITEM_COLUMNS, type CatalogEntry } from "@/modules/infocatalog/domain/types";

const WS = SEED_IDS.wsRetailDwh;
const ITEM = "01900000-0000-7000-8000-000000000501";
const ANNA = "01900000-0000-7000-8000-000000000502";

const entry = (over: Partial<CatalogEntry> = {}): CatalogEntry => ({
  id: "01900000-0000-7000-8000-000000000503",
  workspace_id: WS,
  ...(Object.fromEntries(ENTRY_ITEM_COLUMNS.map((c) => [c, null])) as Pick<CatalogEntry, (typeof ENTRY_ITEM_COLUMNS)[number]>),
  attribute_id: ITEM,
  description: "The address the customer gave.",
  examples: [{ value: "a@example.com", note: null, made_up: true }],
  tags: ["Core"],
  owner_text: null,
  steward_text: null,
  version: 3,
  created_at: T0,
  created_by: ANNA,
  updated_at: "2026-11-30T14:05:00.000Z",
  updated_by: ANNA,
  deleted_at: null,
  ...over,
});

const state = (over: Partial<EntryState> = {}): EntryState => ({
  workspace: { id: WS, name: "Retail Co – DWH", archived: false },
  writable: true,
  item: { column: "attribute_id", id: ITEM },
  personalData: false,
  current: null,
  knownVersion: null,
  organizationTags: ["Core", "Contact data"],
  organizationPeople: [],
  nameOf: (id) => (id === ANNA ? "Anna Nowak" : "Someone"),
  timeOf: (iso) => iso,
  ...over,
});
const input = (over: Partial<EntryInput> = {}): EntryInput => ({ description: "", examples: [], tags: "", ...over });
const refusal = (r: CommandResult<unknown>) => (r.ok ? null : { code: r.error.code, message: r.error.message });
const written = (r: CommandResult<{ entry: CatalogEntry | null }>) => {
  if (!r.ok) throw new Error(r.error.message);
  return r;
};

describe("who may save, and on what (S42-02)", () => {
  it("refuses an archived workspace, a person who may not write, an item gone and a dimensional mapping", () => {
    expect(refusal(saveCatalogEntry(makeCtx(), state({ workspace: { id: WS, name: "W", archived: true } }), input({ description: "x" })))).toEqual({ code: "archived", message: ARCHIVED_MESSAGE });
    expect(refusal(saveCatalogEntry(makeCtx(), state({ writable: false }), input({ description: "x" })))).toEqual({ code: "forbidden", message: "You can't write catalog entries in Retail Co – DWH." });
    expect(refusal(saveCatalogEntry(makeCtx(), state({ item: "gone" }), input({ description: "x" })))).toEqual({ code: "not_found", message: "This item is no longer in the catalog." });
    expect(refusal(saveCatalogEntry(makeCtx(), state({ item: "none" }), input({ description: "x" })))).toEqual({ code: "invalid", message: "Catalog entries for dimensional mappings come later." });
  });
});

describe("the fields (S42-02, S42-03)", () => {
  it("writes a new entry on the item's own column, trimmed, with the writer and the time", () => {
    const ctx = makeCtx();
    const r = written(saveCatalogEntry(ctx, state(), input({ description: "  Line one\nline two  ", examples: [{ value: " v ", note: "  ", madeUp: true }, { value: "", note: "", madeUp: false }] })));
    expect(r.writeSet.writes).toHaveLength(1);
    expect(r.writeSet.writes[0]!.kind).toBe("insert");
    expect(r.value.entry).toMatchObject({ workspace_id: WS, attribute_id: ITEM, entity_id: null, description: "Line one\nline two", examples: [{ value: "v", note: null, made_up: true }], tags: [], version: 1, created_by: ctx.actorId });
    expect(ENTRY_ITEM_COLUMNS.filter((c) => r.value.entry![c] !== null)).toEqual(["attribute_id"]);
  });

  it("refuses a description over 10,000 characters, more than 10 examples, a value empty or over 500, a note over 500", () => {
    expect(refusal(saveCatalogEntry(makeCtx(), state(), input({ description: "x".repeat(10_001) })))?.message).toBe(ENTRY_TEXTS.description);
    expect(refusal(saveCatalogEntry(makeCtx(), state(), input({ description: "x".repeat(10_000) })))).toBeNull();
    const ex = (n: number) => Array.from({ length: n }, (_, i) => ({ value: `v${i}`, note: "", madeUp: true }));
    expect(refusal(saveCatalogEntry(makeCtx(), state(), input({ examples: ex(11) })))?.message).toBe(ENTRY_TEXTS.examples);
    expect(refusal(saveCatalogEntry(makeCtx(), state(), input({ examples: ex(10) })))).toBeNull();
    for (const x of [{ value: "", note: "a note", madeUp: true }, { value: "v".repeat(501), note: "", madeUp: true }, { value: "v", note: "n".repeat(501), madeUp: true }]) {
      expect(refusal(saveCatalogEntry(makeCtx(), state(), input({ examples: [x] })))).toEqual({ code: "invalid", message: ENTRY_TEXTS.example });
    }
  });

  it("refuses a real value on a personal-data item, however it arrives; made-up ones are taken", () => {
    const real = [{ value: "anna@real.pl", note: "", madeUp: false }];
    expect(refusal(saveCatalogEntry(makeCtx(), state({ personalData: true }), input({ examples: real })))).toEqual({ code: "invalid", message: "Personal data: made-up values only." });
    expect(refusal(saveCatalogEntry(makeCtx(), state({ personalData: false }), input({ examples: real })))).toBeNull();
    expect(refusal(saveCatalogEntry(makeCtx(), state({ personalData: true }), input({ examples: [{ ...real[0]!, madeUp: true }] })))).toBeNull();
    // an item that became personal data later: its stored real value cannot be saved again
    const current = entry({ examples: [{ value: "real", note: null, made_up: false }] });
    expect(refusal(saveCatalogEntry(makeCtx(), state({ personalData: true, current, knownVersion: 3 }), input({ description: "x", examples: [{ value: "real", note: "", madeUp: false }] })))?.message).toBe(ENTRY_TEXTS.personalData);
  });
});

describe("the tags (S42-04)", () => {
  it("trims, drops a leading #, skips empty ones, keeps one per folded name and takes the list's spelling", () => {
    expect(parseTags(" #core, Finance , ,#KPI,kpi, contact DATA, Źródło, zrodlo", ["Core", "Contact data"])).toEqual({ tags: ["Core", "Finance", "KPI", "Contact data", "Źródło"] });
    expect(parseTags("", [])).toEqual({ tags: [] });
  });

  it("refuses a tag of more than 40 characters, and more than 20 tags", () => {
    expect(parseTags("x".repeat(40), [])).toEqual({ tags: ["x".repeat(40)] });
    expect(parseTags("x".repeat(41), [])).toEqual({ refusal: "A tag is at most 40 characters, without a comma." });
    expect(parseTags(Array.from({ length: 21 }, (_, i) => `t${i}`).join(","), [])).toEqual({ refusal: "An entry has at most 20 tags." });
    expect(parseTags(Array.from({ length: 20 }, (_, i) => `t${i}`).join(","), [])).toHaveProperty("tags");
    expect(refusal(saveCatalogEntry(makeCtx(), state(), input({ tags: "y".repeat(41) })))?.message).toBe(ENTRY_TEXTS.tag);
  });

  it("reads the organization's list from the entries' tags: folded once, the first spelling, sorted", () => {
    expect(tagList([["Core", "KPI"], ["core", "Finance"], [], ["Źródło", "zrodlo"]])).toEqual(["Core", "Finance", "KPI", "Źródło"]);
  });
});

describe("the version, a change and a removal (S42-02)", () => {
  it("changes the entry with the version it opened with; nothing changed writes nothing", () => {
    const current = entry();
    const r = written(saveCatalogEntry(makeCtx(), state({ current, knownVersion: 3 }), input({ description: "New text.", examples: [{ value: "a@example.com", note: "", madeUp: true }], tags: "core" })));
    expect(r.writeSet.writes[0]).toMatchObject({ kind: "update", row: { id: current.id, version: 4, description: "New text.", tags: ["Core"] } });
    expect(refusal(saveCatalogEntry(makeCtx(), state({ current, knownVersion: 3 }), input({ description: current.description!, examples: [{ value: "a@example.com", note: "", madeUp: true }], tags: "Core" })))?.message).toBe("Nothing to change.");
  });

  it("removes the entry when every field is empty; an empty save without an entry writes nothing", () => {
    const current = entry();
    const r = written(saveCatalogEntry(makeCtx(), state({ current, knownVersion: 3 }), input({ description: "  ", tags: " , #" })));
    expect(r.value.entry).toBeNull();
    expect(r.writeSet.writes[0]).toMatchObject({ kind: "update", row: { id: current.id, version: 4 } });
    expect((r.writeSet.writes[0] as { row: CatalogEntry }).row.deleted_at).not.toBeNull();
    expect(refusal(saveCatalogEntry(makeCtx(), state(), input()))?.message).toBe("Nothing to change.");
  });

  it("refuses a stale version, a first entry someone wrote meanwhile and an entry removed meanwhile, naming who and when", () => {
    const current = entry();
    const stale = saveCatalogEntry(makeCtx(), state({ current, knownVersion: 2 }), input({ description: "Mine." }));
    expect(refusal(stale)).toEqual({ code: "stale_version", message: "Anna Nowak changed this entry at 2026-11-30T14:05:00.000Z. Your text is kept below: copy what you need, then reopen." });
    expect(!stale.ok && stale.error.fields).toEqual({ changedBy: "Anna Nowak", changedAt: "2026-11-30T14:05:00.000Z" });
    expect(refusal(saveCatalogEntry(makeCtx(), state({ current, knownVersion: null }), input({ description: "Mine." })))?.code).toBe("stale_version");
    expect(refusal(saveCatalogEntry(makeCtx(), state({ current: null, knownVersion: 3 }), input({ description: "Mine." })))).toEqual({ code: "stale_version", message: ENTRY_TEXTS.removed });
  });
});

describe("where an item's entry is (C1 a)", () => {
  const db = buildSeed(new Date("2026-12-01T10:00:00.000Z"));
  addSeedDemoData(db, "2026-12-01T10:00:00.000Z");
  const rows = db as unknown as Record<string, unknown[]>;
  const snapshot = workspaceSnapshotOf<ModuleTable>(db as unknown as StoredRows, WS, Object.fromEntries(CATALOG_TABLES.map((t) => [t, rows[t] ?? []])) as never)!;
  const items = workspaceCatalogItems(snapshot);
  const l = catalogLineage(snapshot);

  it("gives InfoMapper's kinds their own column, and InfoCube's the InfoMapper row behind them", () => {
    for (const kind of ["concept", "entity", "attribute", "relationship", "source_system", "source_table", "source_column", "mapping", "requirement", "classification", "stereotype"]) {
      const item = items.find((i) => i.kind === kind)!;
      expect(entryTargetOf(item, l.target(item)), kind).toEqual({ column: `${kind}_id`, id: item.id });
    }
    const attributes = new Map(snapshot.model.attributes.map((a) => [a.id, a]));
    for (const kind of ["fact", "dimension"]) {
      const item = items.find((i) => i.kind === kind)!;
      expect(entryTargetOf(item, l.target(item))).toEqual({ column: "entity_id", id: item.id });
    }
    for (const kind of ["measure", "key"]) {
      const item = items.find((i) => i.kind === kind)!;
      const t = entryTargetOf(item, l.target(item))!;
      expect(t.column).toBe("attribute_id");
      expect(attributes.get(t.id)).toBeTruthy();
      expect(t.id).not.toBe(item.id);
    }
    const feed = items.find((i) => i.kind === "cube_mapping")!;
    expect(entryTargetOf(feed, l.target(feed))).toBeNull();
  });
});

describe("the demo's entries (PRD section 3)", () => {
  const db = buildSeed(new Date("2026-12-01T10:00:00.000Z"));
  addAllDemoData(db, "2026-12-01T10:00:00.000Z");
  const entries = (db as unknown as { catalog_entry: CatalogEntry[] }).catalog_entry;

  it("writes four entries in Retail Co – DWH, each passing the table's rules, three of them tagged Core", () => {
    expect(entries).toHaveLength(DEMO_ENTRIES.length);
    expect(entries.every((e) => e.workspace_id === WS)).toBe(true);
    for (const e of entries) for (const check of INFOCATALOG_RULES.catalog_entry.checks!) expect(check.test(e as never), `${e.id} ${check.name}`).toBe(true);
    expect(entries.filter((e) => e.tags.includes("Core"))).toHaveLength(3);
    expect(entries.flatMap((e) => e.examples).every((x) => x.made_up)).toBe(true);
    // never in the plain demo the earlier fixtures read
    const plain = buildSeed();
    addSeedDemoData(plain);
    expect((plain as unknown as { catalog_entry?: unknown[] }).catalog_entry ?? []).toHaveLength(0);
  });
});

describe("the owner and the steward (slice 44, S44-01, R2 b)", () => {
  const people = { organizationPeople: ["Finance team", "Łukasz", "Ewa Zielińska"] };
  const entryOf = (r: CommandResult<{ entry: CatalogEntry | null }>) => written(r).value.entry!;

  it("makes an entry of an owner or a steward alone, folding inner white space", () => {
    const owner = entryOf(saveCatalogEntry(makeCtx(), state(people), input({ owner: "  Data   office " })));
    expect([owner.owner_text, owner.steward_text, owner.description, owner.tags]).toEqual(["Data office", null, null, []]);
    for (const check of INFOCATALOG_RULES.catalog_entry.checks!) expect(check.test(owner as never), check.name).toBe(true);
    const steward = entryOf(saveCatalogEntry(makeCtx(), state(people), input({ steward: "Ewa Zielińska (ERP, outside InfoLabs)" })));
    expect([steward.owner_text, steward.steward_text]).toEqual([null, "Ewa Zielińska (ERP, outside InfoLabs)"]);
  });

  it("gives a typed name the organization's spelling by letter case and accents", () => {
    const e = entryOf(saveCatalogEntry(makeCtx(), state(people), input({ owner: "finance TEAM", steward: "lukasz" })));
    expect([e.owner_text, e.steward_text]).toEqual(["Finance team", "Łukasz"]);
  });

  it("refuses a name over 80 characters, and accepts 80", () => {
    expect(refusal(saveCatalogEntry(makeCtx(), state(people), input({ owner: "x".repeat(81) })))).toEqual({ code: "invalid", message: "A name is at most 80 characters." });
    expect(refusal(saveCatalogEntry(makeCtx(), state(people), input({ steward: "x".repeat(81) })))?.message).toBe("A name is at most 80 characters.");
    expect(entryOf(saveCatalogEntry(makeCtx(), state(people), input({ owner: "x".repeat(80) }))).owner_text).toHaveLength(80);
  });

  it("refuses a person on a kind without its own: a mapping, a concept, a relationship; a requirement's owner", () => {
    for (const column of ["mapping_id", "concept_id", "relationship_id", "classification_id", "stereotype_id"] as const) {
      const at = state({ ...people, item: { column, id: ITEM } });
      expect(refusal(saveCatalogEntry(makeCtx(), at, input({ owner: "Finance team" }))), column).toEqual({ code: "invalid", message: "This item has no owner or steward of its own." });
      expect(refusal(saveCatalogEntry(makeCtx(), at, input({ steward: "Finance team" })))?.message).toBe("This item has no owner or steward of its own.");
      // an empty field is no person: the rest saves
      expect(entryOf(saveCatalogEntry(makeCtx(), at, input({ description: "Text.", owner: " ", steward: "" }))).owner_text).toBeNull();
    }
    const requirement = state({ ...people, item: { column: "requirement_id", id: ITEM } });
    expect(refusal(saveCatalogEntry(makeCtx(), requirement, input({ owner: "Finance team" })))).toEqual({ code: "invalid", message: "A requirement's owner is kept in InfoMapper, on the requirement." });
    const steward = entryOf(saveCatalogEntry(makeCtx(), requirement, input({ steward: "Anna Nowak" })));
    expect([steward.owner_text, steward.steward_text]).toEqual([null, "Anna Nowak"]);
  });

  it("keeps the stored people when the dialog does not send them, clears them when sent empty", () => {
    const current = entry({ owner_text: "Finance team", steward_text: "Anna Nowak" });
    const kept = entryOf(saveCatalogEntry(makeCtx(), state({ ...people, current, knownVersion: 3 }), input({ description: "Changed." })));
    expect([kept.owner_text, kept.steward_text]).toEqual(["Finance team", "Anna Nowak"]);
    const cleared = entryOf(saveCatalogEntry(makeCtx(), state({ ...people, current, knownVersion: 3 }), input({ description: current.description!, examples: [{ value: "a@example.com", note: "", madeUp: true }], tags: "Core", owner: "", steward: "" })));
    expect([cleared.owner_text, cleared.steward_text]).toEqual([null, null]);
  });

  it("removes an entry whose only content was its people, when both are cleared; nothing to change when the same", () => {
    const current = entry({ description: null, examples: [], tags: [], owner_text: "Finance team", steward_text: null });
    const r = written(saveCatalogEntry(makeCtx(), state({ ...people, current, knownVersion: 3 }), input({ owner: "" })));
    expect(r.value.entry).toBeNull();
    expect((r.writeSet.writes[0]! as { row: CatalogEntry }).row.deleted_at).not.toBeNull();
    expect(refusal(saveCatalogEntry(makeCtx(), state({ ...people, current, knownVersion: 3 }), input({ owner: "finance team" })))).toEqual({ code: "invalid", message: "Nothing to change." });
  });
});
