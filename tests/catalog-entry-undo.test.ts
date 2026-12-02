// The catalog entry and InfoMapper's undo (slice 42, S42-02, S42-06; step 1's C2 a, C3 a), through the composition
// root's registry: a save that writes only catalog entries is no undo step; an item's delete takes its entry in the same
// change group and one Undo brings both back; a create's Undo is refused once an entry was written on what it made; a
// Redo is refused when the entry changed after the Undo brought it back. On the demo with slice 42's entries.

import { describe, expect, it } from "vitest";
import { UNDO_TABLES } from "@/compose";
import { addAllDemoData } from "@/compose/seed";
import { buildSeed, SEED_IDS } from "@/data/local/seed";
import { buildWriteSet, type CommandContext, type CommandResult, type WriteSet } from "@/domain/changes";
import { addAttribute, deleteAttribute } from "@/domain/commands/attribute";
import { cascadingModuleTables, moduleCascade } from "@/domain/commands/module-cascade";
import { CORE_UNDO_TABLES, isUndoable, revertChangeGroup, UNDO_REFUSED_MESSAGE, REDO_REFUSED_MESSAGE, type WorkspaceRows } from "@/domain/commands/undo";
import { makeCtx, member, workspace } from "@/domain/__fixtures__/domain";
import type { WorkspaceAccess } from "@/domain/permissions";
import type { Attribute, Entity } from "@/domain/types";
import { entryAt, saveCatalogEntry, type EntryState, type EntryTarget } from "@/modules/infocatalog/domain/entry";
import type { CatalogEntry } from "@/modules/infocatalog/domain/types";

const WS = SEED_IDS.wsRetailDwh;
type Rows = Record<string, Record<string, unknown>[]>;

function demoRows(): Rows {
  const db = buildSeed() as unknown as Rows;
  addAllDemoData(db as never);
  return Object.fromEntries(Object.entries(db).filter(([k]) => Array.isArray(db[k])).map(([k, rows]) => [k, rows.filter((r) => r.workspace_id === WS)]));
}

/** Applies a write set as the adapter does (without its checks). */
function apply(rows: Rows, writeSet: WriteSet): Rows {
  const next = structuredClone(rows);
  for (const w of writeSet.writes) {
    const list = (next[w.table] ??= []);
    if (w.kind === "insert") list.push(structuredClone(w.row) as unknown as Record<string, unknown>);
    else if (w.kind === "update") {
      const id = (w.before as unknown as { id: string }).id;
      list[list.findIndex((r) => r.id === id)] = structuredClone(w.row) as unknown as Record<string, unknown>;
    }
  }
  return next;
}

const ok = <T>(r: CommandResult<T>) => {
  if (!r.ok) throw new Error(r.error.message);
  return r;
};

/** What runCommand does after a command (`withModuleCascades`). */
function withCascades(ctx: CommandContext, rows: Rows, writeSet: WriteSet): WriteSet {
  const tables = cascadingModuleTables(writeSet.writes, UNDO_TABLES);
  const live = Object.fromEntries(tables.map((t) => [t, (rows[t] ?? []).filter((r) => r.deleted_at === null)]));
  const extra = moduleCascade(ctx, writeSet.writes, UNDO_TABLES, live);
  if (!extra.length) return writeSet;
  const rebuilt = buildWriteSet(ctx, WS, [...writeSet.writes, ...extra]);
  return { ...writeSet, writes: rebuilt.writes, events: rebuilt.events.map((e) => ({ ...e, change_group_id: writeSet.changeGroupId })) };
}

const modeler = (): WorkspaceAccess => ({ workspace: workspace({ id: WS, infocube: true }), member: member("modeler", { workspace_id: WS }) });
const entries = (rows: Rows) => (rows.catalog_entry ?? []) as unknown as CatalogEntry[];
const customer = (rows: Rows) => (rows.entity as unknown as Entity[]).find((e) => e.name === "Customer" && e.model_level === "logical")!;
const email = (rows: Rows) => (rows.attribute as unknown as Attribute[]).find((a) => a.entity_id === customer(rows).id && a.name === "email")!;

/** An entry save as the action runs it, on the rows given. */
function save(rows: Rows, target: EntryTarget, description: string, ctx = makeCtx()) {
  const current = entryAt(entries(rows), target);
  const state: EntryState = {
    workspace: { id: WS, name: "Retail Co – DWH", archived: false },
    writable: true,
    item: target,
    personalData: false,
    current,
    knownVersion: current?.version ?? null,
    organizationTags: [],
    organizationPeople: [],
    nameOf: () => "Anna Nowak",
    timeOf: (x) => x,
  };
  return ok(saveCatalogEntry(ctx, state, { description, examples: [], tags: "" })).writeSet;
}

const deleteEmail = (rows: Rows, ctx: CommandContext) => {
  const a = email(rows);
  const live = <T>(table: string) => (rows[table] ?? []).filter((r) => r.deleted_at === null) as unknown as T[];
  const mappings = live<{ id: string; attribute_id: string }>("mapping").filter((m) => m.attribute_id === a.id);
  const state = {
    attribute: a,
    mappings,
    mappingInputs: live<{ mapping_id: string }>("mapping_input").filter((i) => mappings.some((m) => m.id === i.mapping_id)),
    attributeInputs: live<{ attribute_id: string; input_attribute_id: string }>("attribute_input").filter((i) => i.attribute_id === a.id || i.input_attribute_id === a.id),
  };
  return withCascades(ctx, rows, ok(deleteAttribute(ctx, modeler(), state as never, { attributeId: a.id, expectedVersion: a.version })).writeSet);
};

describe("a catalog entry and InfoMapper's undo (C2 a, C3 a)", () => {
  it("registers the entry for the cascade but not as a step of its own", () => {
    expect(UNDO_TABLES.undoable).toContain("catalog_entry");
    expect(UNDO_TABLES.noOwnSteps).toEqual(new Set(["catalog_entry"]));
    expect(UNDO_TABLES.parents.catalog_entry!.map(([c]) => c)).toEqual([
      "concept_id", "entity_id", "attribute_id", "relationship_id", "source_system_id", "source_table_id", "source_column_id",
      "mapping_id", "requirement_id", "classification_id", "stereotype_id",
    ]);
    // InfoMapper without modules has none
    expect(CORE_UNDO_TABLES.noOwnSteps.size).toBe(0);
  });

  it("makes no undo step of a save, a change or a removal of an entry", () => {
    const rows = demoRows();
    const target: EntryTarget = { column: "entity_id", id: customer(rows).id };
    const changed = save(rows, target, "Changed.");
    expect(changed.writes.map((w) => w.table)).toEqual(["catalog_entry"]);
    expect(isUndoable(changed.events, UNDO_TABLES)).toBe(false);
    const removed = save(rows, target, "");
    expect((removed.writes[0] as { row: { deleted_at: unknown } }).row.deleted_at).not.toBeNull();
    expect(isUndoable(removed.events, UNDO_TABLES)).toBe(false);
    const fresh = save(rows, { column: "relationship_id", id: (rows.relationship![0] as { id: string }).id }, "New.");
    expect(fresh.writes[0]!.kind).toBe("insert");
    expect(isUndoable(fresh.events, UNDO_TABLES)).toBe(false);
  });

  it("deletes an item's entry in its delete's change group, and one Undo brings both back", () => {
    const rows = demoRows();
    const a = email(rows);
    const entry = entryAt(entries(rows), { column: "attribute_id", id: a.id })!;
    expect(entry).toBeTruthy();
    const del = deleteEmail(rows, makeCtx());
    const deleted = del.writes.filter((w) => w.kind === "update" && (w.row as { deleted_at: unknown }).deleted_at !== null).map((w) => `${w.table}:${(w as unknown as { row: { id: string } }).row.id}`);
    expect(deleted).toContain(`attribute:${a.id}`);
    expect(deleted).toContain(`catalog_entry:${entry.id}`);
    expect(new Set(del.events.map((e) => e.change_group_id))).toEqual(new Set([del.changeGroupId]));
    expect(isUndoable(del.events, UNDO_TABLES)).toBe(true);

    const after = apply(rows, del);
    expect(entryAt(entries(after), { column: "attribute_id", id: a.id })).toBeNull();
    const undone = ok(revertChangeGroup(makeCtx(), modeler(), { events: del.events, rows: after as unknown as WorkspaceRows }, "undo", UNDO_TABLES));
    const back = apply(after, undone.writeSet);
    expect(entryAt(entries(back), { column: "attribute_id", id: a.id })).toMatchObject({ id: entry.id, examples: entry.examples, tags: entry.tags });
    expect((back.attribute as unknown as Attribute[]).find((x) => x.id === a.id)!.deleted_at).toBeNull();
  });

  it("refuses a Redo of the delete when the entry changed after the Undo brought it back", () => {
    // a new attribute with only its entry (the demo's email also has links the delete takes along)
    const seeded = demoRows();
    const c = customer(seeded);
    const made = ok(addAttribute(makeCtx(), modeler(), { entity: c, attributes: seeded.attribute as unknown as Attribute[] }, { entityId: c.id, name: "loyalty_tier" }));
    const created = apply(seeded, made.writeSet);
    const id = made.value.attributeId;
    const rows = apply(created, save(created, { column: "attribute_id", id }, "Gold, silver or bronze."));
    const a = (rows.attribute as unknown as Attribute[]).find((x) => x.id === id)!;
    const ctx = makeCtx();
    const del = withCascades(ctx, rows, ok(deleteAttribute(ctx, modeler(), { attribute: a, mappings: [], mappingInputs: [], attributeInputs: [] }, { attributeId: a.id, expectedVersion: a.version })).writeSet);
    expect(del.writes.map((w) => w.table)).toEqual(["attribute", "catalog_entry"]);
    const after = apply(rows, del);
    const undone = ok(revertChangeGroup(makeCtx(), modeler(), { events: del.events, rows: after as unknown as WorkspaceRows }, "undo", UNDO_TABLES));
    const back = apply(after, undone.writeSet);
    // a redo straight away works
    const straight = revertChangeGroup(makeCtx(), modeler(), { events: undone.writeSet.events, rows: back as unknown as WorkspaceRows }, "redo", UNDO_TABLES);
    expect(straight.ok ? "ok" : straight.error.message).toBe("ok");
    // someone edits the entry in the catalog meanwhile
    const edited = apply(back, save(back, { column: "attribute_id", id: a.id }, "Edited in the catalog."));
    expect(revertChangeGroup(makeCtx(), modeler(), { events: undone.writeSet.events, rows: edited as unknown as WorkspaceRows }, "redo", UNDO_TABLES)).toMatchObject({
      ok: false,
      error: { code: "conflict", message: REDO_REFUSED_MESSAGE },
    });
  });

  it("refuses a create's Undo once an entry was written on what it made (C3 a)", () => {
    const rows = demoRows();
    const c = customer(rows);
    const made = ok(addAttribute(makeCtx(), modeler(), { entity: c, attributes: rows.attribute as unknown as Attribute[] }, { entityId: c.id, name: "loyalty_tier" }));
    const created = apply(rows, made.writeSet);
    // without an entry the create can be undone
    expect(revertChangeGroup(makeCtx(), modeler(), { events: made.writeSet.events, rows: created as unknown as WorkspaceRows }, "undo", UNDO_TABLES).ok).toBe(true);
    const withEntry = apply(created, save(created, { column: "attribute_id", id: made.value.attributeId }, "Gold, silver or bronze."));
    expect(revertChangeGroup(makeCtx(), modeler(), { events: made.writeSet.events, rows: withEntry as unknown as WorkspaceRows }, "undo", UNDO_TABLES)).toMatchObject({
      ok: false,
      error: { code: "conflict", message: UNDO_REFUSED_MESSAGE },
    });
  });
});
