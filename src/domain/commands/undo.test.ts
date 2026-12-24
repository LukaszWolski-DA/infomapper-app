import { describe, expect, it } from "vitest";
import {
  access,
  archived,
  attribute,
  builtin,
  builtins,
  canvas,
  canvasItem,
  concept,
  entity,
  fixtureLinks,
  frame,
  ids,
  label,
  labelLink,
  link,
  makeCtx,
  mapping,
  mappingInput,
  note,
  NOW,
  ownClassification,
  pin,
  project,
  relationship,
  sourceColumn,
  sourceSystem,
  sourceTable,
  builtinStereotype,
  builtinStereotypes,
  ownStereotype,
} from "../__fixtures__/domain";
import { addStereotype, removeStereotype, renameStereotype } from "./stereotype";
import { clearNamingRules, setNamingRule, applyNamingPreset } from "./naming";
import { CORE_DATA_WAREHOUSE } from "../model/naming";
import { buildWriteSet, type CommandResult, type WriteSet } from "../changes";
import type { WorkspaceAccess } from "../permissions";
import type { Attribute, Canvas, CanvasItem, ChangeEvent, Label, Stereotype, WorkspaceRole } from "../types";
import { addAttribute, createAttributeFromColumn, deleteAttribute, linkAsCopy, pasteAttribute, reorderAttribute, turnOffCanBeEmpty, updateAttribute } from "./attribute";
import { deleteCanvas, duplicateCanvas, moveCanvas, renameCanvas, setCanvasLook } from "./canvas";
import { removeFromCanvas } from "./canvas-item";
import { moveOnCanvas } from "./frame";
import { deleteEntity, updateEntity } from "./entity";
import { addLabel, deleteLabel, removeLabel, setLabelPinned } from "./label";
import { createNote, updateNote } from "./note";
import { changeLabel } from "../model/change-label";
import { deleteMapping, mergeMappings, setMappingStatus } from "./mapping";
import { createProject, deleteProject } from "./project";
import { createRelationship, deleteRelationship } from "./relationship";
import { addClassification, removeClassification, renameClassification, setClassification, setClassificationDefinition } from "./classification";
import {
  CLASSIFICATION_NAME_CLASH,
  NAMING_RULE_CLASH,
  STEREOTYPE_GONE,
  STEREOTYPE_NAME_CLASH,
  isUndoable,
  NOT_UNDOABLE_MESSAGE,
  REDO_REFUSED_MESSAGE,
  revertChangeGroup,
  UNDO_REFUSED_MESSAGE,
  UNDOABLE_TABLES,
  type UndoableTable,
  type WorkspaceRows,
} from "./undo";
import { updateWorkspaceSettings } from "./workspace";

type Rows = { -readonly [T in UndoableTable]: WorkspaceRows[T][number][] };

/** The demo model of the fixtures: Customer and Sales Order, CRM customer with three columns, one mapping, two cards. */
function seed(): Rows {
  return {
    project: [project(ids.projectA), project(ids.projectB)],
    canvas: [canvas(ids.canvas1), canvas(ids.canvas2)],
    project_canvas: [link(ids.projectA, ids.canvas1), link(ids.projectB, ids.canvas2)],
    concept: [concept(ids.conceptCustomer), concept(ids.conceptSales)],
    entity: [entity(ids.customer), entity(ids.salesOrder)],
    attribute: [attribute(ids.customerId), attribute(ids.email), attribute(ids.orderId)],
    attribute_input: [],
    relationship: [relationship()],
    source_system: [sourceSystem()],
    source_table: [sourceTable()],
    source_column: [sourceColumn(ids.colCustId), sourceColumn(ids.colEmail), sourceColumn(ids.colFirstName)],
    source_relationship: [],
    source_relationship_column: [],
    source_import: [],
    source_change: [],
    mapping: [mapping()],
    mapping_input: [mappingInput()],
    canvas_item: [canvasItem(ids.itemCustomer), canvasItem(ids.itemCrmCustomer)],
    frame: [],
    label: [],
    label_link: [],
    project_pinned_label: [],
    note: [],
    requirement: [],
    requirement_link: [],
    classification: [],
    classification_link: [],
    stereotype: [],
    naming_rule: [],
  };
}

const keyOf = (table: UndoableTable, row: Record<string, unknown>) =>
  table === "project_canvas"
    ? `${String(row.project_id)}|${String(row.canvas_id)}`
    : table === "project_pinned_label"
      ? `${String(row.project_id)}|${String(row.label_id)}`
      : String(row.id);

/** Applies a write set the way the adapter does (without its checks). */
function apply(rows: Rows, writeSet: WriteSet): Rows {
  const next = structuredClone(rows);
  for (const w of writeSet.writes) {
    const table = w.table as UndoableTable;
    const list = next[table] as unknown as Record<string, unknown>[];
    if (w.kind === "insert") list.push(structuredClone(w.row) as unknown as Record<string, unknown>);
    else {
      const key = keyOf(table, w.before as unknown as Record<string, unknown>);
      const index = list.findIndex((r) => keyOf(table, r) === key);
      if (w.kind === "remove") list.splice(index, 1);
      else list[index] = structuredClone(w.row) as unknown as Record<string, unknown>;
    }
  }
  return next;
}

function ok<T>(r: CommandResult<T>): WriteSet {
  if (!r.ok) throw new Error(r.error.message);
  return r.writeSet;
}

const modeler = access("modeler");
const ctx = makeCtx();
const as = (role: WorkspaceRole, ws = {}): WorkspaceAccess => access(role, ws);
const find = <T extends UndoableTable>(rows: Rows, table: T, id: string) => (rows[table] as unknown as Record<string, unknown>[]).find((r) => r.id === id)!;

/** The id of the first row a write set inserts. */
const insertedId = (writeSet: WriteSet): string => {
  const w = writeSet.writes[0]!;
  return w.kind === "insert" ? (w.row as { id?: string }).id ?? "" : "";
};

/** Renames Customer. */
const rename = (rows: Rows, name: string, expectedVersion: number, who: string = ids.actor) =>
  ok(updateEntity(makeCtx(who), modeler, { entity: find(rows, "entity", ids.customer) as never, entities: rows.entity, concept: null, stereotypes: rows.stereotype }, { entityId: ids.customer, expectedVersion, name }));

/** Runs a command on `rows`, then undoes it; returns the states and the groups. */
function doAndUndo(rows: Rows, run: (rows: Rows) => WriteSet, who: WorkspaceAccess = modeler) {
  const done = run(rows);
  const afterDo = apply(rows, done);
  const undone = revertChangeGroup(makeCtx(), who, { events: done.events, rows: afterDo }, "undo");
  return { done, afterDo, undone, afterUndo: undone.ok ? apply(afterDo, undone.writeSet) : afterDo };
}

/** The rows without the bookkeeping columns that undo changes (version, updated_*), to compare states. */
const content = (rows: Rows) =>
  Object.fromEntries(
    UNDOABLE_TABLES.map((t) => [
      t,
      (rows[t] as unknown as Record<string, unknown>[])
        .map((row) => {
          const rest = { ...row };
          for (const k of ["version", "updated_at", "updated_by"]) delete rest[k];
          return rest;
        })
        .sort((a, b) => keyOf(t, a).localeCompare(keyOf(t, b))),
    ]),
  );

describe("undo and redo (slice 1b)", () => {
  it("undoes a create by deleting the row, and redoes it by restoring it", () => {
    const rows = seed();
    const { done, undone, afterUndo } = doAndUndo(rows, (r) =>
      ok(createRelationship(ctx, modeler, { from: find(r, "entity", ids.customer) as never, to: find(r, "entity", ids.salesOrder) as never }, { fromEntityId: ids.customer, toEntityId: ids.salesOrder })),
    );
    if (!undone.ok) throw new Error(undone.error.message);
    const id = insertedId(done);
    expect(find(afterUndo, "relationship", id)).toMatchObject({ deleted_at: NOW, version: 2 });
    expect(undone.writeSet.events).toMatchObject([{ operation: "delete", object_type: "relationship", object_id: id }]);
    expect(undone.value.changeGroupId).toBe(undone.writeSet.changeGroupId);
    expect(undone.writeSet.changeGroupId).not.toBe(done.changeGroupId);

    const redone = revertChangeGroup(makeCtx(), modeler, { events: undone.writeSet.events, rows: afterUndo }, "redo");
    if (!redone.ok) throw new Error(redone.error.message);
    expect(find(apply(afterUndo, redone.writeSet), "relationship", id)).toMatchObject({ deleted_at: null, version: 3 });
    expect(redone.writeSet.events).toMatchObject([{ operation: "restore" }]);
  });

  it("undoes an edit with the before-image, as a new version", () => {
    const rows = seed();
    const { afterUndo, undone } = doAndUndo(rows, (r) =>
      rename(r, "Client", 1),
    );
    expect(undone.ok).toBe(true);
    expect(find(afterUndo, "entity", ids.customer)).toMatchObject({ name: "Customer", version: 3, updated_by: ids.actor, updated_at: NOW });
    expect(undone.ok && undone.writeSet.events[0]).toMatchObject({ operation: "update", before_image: { name: "Client", version: 2 }, after_image: { name: "Customer", version: 3 } });
  });

  it("undoes a delete by restoring, and the state is the one before", () => {
    const rows = seed();
    const { afterUndo } = doAndUndo(rows, (r) =>
      ok(deleteRelationship(ctx, modeler, { relationship: find(r, "relationship", ids.relPlaces) as never }, { relationshipId: ids.relPlaces, expectedVersion: 1 })),
    );
    expect(content(afterUndo)).toEqual(content(rows));
  });

  it("undoes a reorder, a new attribute from a column and a merge completely", () => {
    const rows = seed();
    const reorder = doAndUndo(rows, (r) =>
      ok(reorderAttribute(ctx, modeler, { attribute: find(r, "attribute", ids.email) as never, attributes: r.attribute }, { attributeId: ids.email, expectedVersion: 1, position: 0 })),
    );
    expect(reorder.undone.ok).toBe(true);
    expect(content(reorder.afterUndo)).toEqual(content(rows));

    const fromColumn = doAndUndo(rows, (r) =>
      ok(
        createAttributeFromColumn(
          ctx,
          modeler,
          { entity: find(r, "entity", ids.salesOrder) as never, attributes: r.attribute, column: find(r, "source_column", ids.colFirstName) as never, mappings: r.mapping, mappingInputs: r.mapping_input },
          { entityId: ids.salesOrder, sourceColumnId: ids.colFirstName },
        ),
      ),
    );
    expect(fromColumn.undone.ok && fromColumn.undone.writeSet.events.map((e) => [e.object_type, e.operation])).toEqual([
      ["mapping_input", "delete"],
      ["mapping", "delete"],
      ["attribute", "delete"],
    ]);

    const map2 = "01900000-0000-7000-8000-00000000a002";
    const withTwo = { ...seed() };
    withTwo.mapping = [...withTwo.mapping, mapping({ id: map2 })];
    withTwo.mapping_input = [...withTwo.mapping_input, mappingInput("01900000-0000-7000-8000-00000000b002", { mapping_id: map2, source_column_id: ids.colFirstName })];
    const merge = doAndUndo(withTwo, (r) =>
      ok(mergeMappings(ctx, modeler, { mappings: r.mapping, inputs: r.mapping_input }, { mappings: [{ mappingId: ids.mapEmail, expectedVersion: 1 }, { mappingId: map2, expectedVersion: 1 }], ruleExpression: "r" })),
    );
    expect(merge.undone.ok).toBe(true);
    expect(content(merge.afterUndo)).toEqual(content(withTwo));
  });

  it("is refused when a row of the step changed afterwards (another person or a later change)", () => {
    const rows = seed();
    const renamed = rename(rows, "Client", 1);
    const afterRename = apply(rows, renamed);
    const later = rename(afterRename, "Buyer", 2, ids.someoneElse);
    const afterLater = apply(afterRename, later);
    expect(revertChangeGroup(makeCtx(), modeler, { events: renamed.events, rows: afterLater }, "undo")).toEqual({
      ok: false,
      error: { code: "conflict", message: UNDO_REFUSED_MESSAGE },
    });
  });

  it("refuses a redo when the row changed after the undo", () => {
    const rows = seed();
    const { undone, afterUndo } = doAndUndo(rows, (r) =>
      rename(r, "Client", 1),
    );
    if (!undone.ok) throw new Error(undone.error.message);
    const later = rename(afterUndo, "Buyer", 3, ids.someoneElse);
    expect(revertChangeGroup(makeCtx(), modeler, { events: undone.writeSet.events, rows: apply(afterUndo, later) }, "redo")).toMatchObject({
      ok: false,
      error: { code: "conflict", message: REDO_REFUSED_MESSAGE },
    });
  });

  it("is refused when undoing a create would leave live rows pointing at the deleted row", () => {
    const rows = seed();
    const made = ok(
      createAttributeFromColumn(
        ctx,
        modeler,
        { entity: find(rows, "entity", ids.salesOrder) as never, attributes: rows.attribute, column: find(rows, "source_column", ids.colFirstName) as never, mappings: rows.mapping, mappingInputs: rows.mapping_input },
        { entityId: ids.salesOrder, sourceColumnId: ids.colFirstName },
      ),
    );
    const afterMade = apply(rows, made);
    const attributeId = insertedId(made);
    // someone maps another column to the new attribute: the attribute row itself did not change
    const second = mapping({ id: "01900000-0000-7000-8000-00000000a009", attribute_id: attributeId, created_by: ids.someoneElse });
    const afterSecond = { ...afterMade, mapping: [...afterMade.mapping, second] };
    expect(revertChangeGroup(makeCtx(), modeler, { events: made.events, rows: afterSecond }, "undo")).toMatchObject({
      ok: false,
      error: { message: UNDO_REFUSED_MESSAGE },
    });
  });

  it("is refused when undoing a delete would bring back a row whose parent was deleted afterwards", () => {
    const rows = seed();
    const del = ok(deleteMapping(ctx, modeler, { mapping: find(rows, "mapping", ids.mapEmail) as never, inputs: rows.mapping_input }, { mappingId: ids.mapEmail, expectedVersion: 1 }));
    const afterDel = apply(rows, del);
    const attrGone = ok(deleteAttribute(makeCtx(ids.someoneElse), modeler, { attribute: find(afterDel, "attribute", ids.email) as never, mappings: afterDel.mapping, mappingInputs: afterDel.mapping_input, attributeInputs: afterDel.attribute_input }, { attributeId: ids.email, expectedVersion: 1 }));
    expect(revertChangeGroup(makeCtx(), modeler, { events: del.events, rows: apply(afterDel, attrGone) }, "undo")).toMatchObject({
      ok: false,
      error: { message: UNDO_REFUSED_MESSAGE },
    });
  });

  it("is refused when a removed card would come back next to the same card added again", () => {
    const rows = seed();
    const removed = ok(removeFromCanvas(ctx, modeler, { item: find(rows, "canvas_item", ids.itemCustomer) as never } as never, { canvasItemId: ids.itemCustomer, expectedVersion: 1 }));
    const afterRemove = apply(rows, removed);
    const again = canvasItem("01900000-0000-7000-8000-00000000c009", { entity_id: ids.customer });
    expect(revertChangeGroup(makeCtx(), modeler, { events: removed.events, rows: { ...afterRemove, canvas_item: [...afterRemove.canvas_item, again] } }, "undo")).toMatchObject({
      ok: false,
      error: { message: UNDO_REFUSED_MESSAGE },
    });
    expect(revertChangeGroup(makeCtx(), modeler, { events: removed.events, rows: afterRemove }, "undo").ok).toBe(true);
  });

  it("removes and restores project links, keeping at least one project per canvas and one canvas per project (D-28)", () => {
    const rows = seed();
    const added = buildWriteSet(ctx, ids.ws, [{ kind: "insert", table: "project_canvas", row: link(ids.projectA, ids.canvas2, 1) }]);
    const afterAdd = apply(rows, added);
    const undone = revertChangeGroup(makeCtx(), modeler, { events: added.events, rows: afterAdd }, "undo");
    if (!undone.ok) throw new Error(undone.error.message);
    expect(undone.writeSet.writes).toMatchObject([{ kind: "remove", table: "project_canvas" }]);
    const redone = revertChangeGroup(makeCtx(), modeler, { events: undone.writeSet.events, rows: apply(afterAdd, undone.writeSet) }, "redo");
    expect(redone.ok && redone.writeSet.writes).toMatchObject([{ kind: "insert", table: "project_canvas", row: { project_id: ids.projectA, canvas_id: ids.canvas2 } }]);

    // canvas 2's other link went meanwhile: undoing the add would leave canvas 2 without a project
    const alone = { ...afterAdd, project_canvas: afterAdd.project_canvas.filter((l) => l.project_id !== ids.projectB) };
    expect(revertChangeGroup(makeCtx(), modeler, { events: added.events, rows: alone }, "undo")).toMatchObject({ ok: false, error: { message: UNDO_REFUSED_MESSAGE } });
  });

  it("reverts a link row changed in place, as a rule for every link table (slice 16): undo, redo, and refused once changed since", () => {
    const rows = { ...seed(), project_canvas: [link(ids.projectA, ids.canvas1, 0), link(ids.projectA, ids.canvas2, 1), link(ids.projectB, ids.canvas2, 0)] };
    const moved = ok(moveCanvas(ctx, modeler, { project: find(rows, "project", ids.projectA) as never, projectLinks: rows.project_canvas.filter((l) => l.project_id === ids.projectA) }, { projectId: ids.projectA, canvasId: ids.canvas2, to: "start" }));
    expect(moved.events.map((e) => e.operation)).toEqual(["update", "update"]);
    const afterMove = apply(rows, moved);
    const order = (r: Rows, p: string) => [...r.project_canvas].filter((l) => l.project_id === p).sort((a, b) => a.sort_order - b.sort_order).map((l) => l.canvas_id);
    expect(order(afterMove, ids.projectA)).toEqual([ids.canvas2, ids.canvas1]);

    const undone = revertChangeGroup(makeCtx(), modeler, { events: moved.events, rows: afterMove }, "undo");
    if (!undone.ok) throw new Error(undone.error.message);
    expect(undone.writeSet.writes.map((w) => [w.kind, w.table])).toEqual([["update", "project_canvas"], ["update", "project_canvas"]]);
    const afterUndo = apply(afterMove, undone.writeSet);
    expect(order(afterUndo, ids.projectA)).toEqual([ids.canvas1, ids.canvas2]);
    expect(afterUndo.project_canvas.find((l) => l.project_id === ids.projectA && l.canvas_id === ids.canvas2)).toEqual(link(ids.projectA, ids.canvas2, 1));
    const redone = revertChangeGroup(makeCtx(), modeler, { events: undone.writeSet.events, rows: afterUndo }, "redo");
    if (!redone.ok) throw new Error(redone.error.message);
    expect(order(apply(afterUndo, redone.writeSet), ids.projectA)).toEqual([ids.canvas2, ids.canvas1]);
    // the other project's order was never touched
    expect(afterMove.project_canvas.find((l) => l.project_id === ids.projectB)).toEqual(link(ids.projectB, ids.canvas2, 0));

    // moved again meanwhile (another person, or a later step): the first move's undo is refused
    const changed = { ...afterMove, project_canvas: afterMove.project_canvas.map((l) => (l.project_id === ids.projectA && l.canvas_id === ids.canvas1 ? { ...l, sort_order: 7 } : l)) };
    expect(revertChangeGroup(makeCtx(), modeler, { events: moved.events, rows: changed }, "undo")).toMatchObject({ ok: false, error: { message: UNDO_REFUSED_MESSAGE } });
  });

  describe("permissions and the archive", () => {
    const statusChange = (who: string) => {
      const rows = seed();
      const r = setMappingStatus(makeCtx(who), access("reviewer"), { mapping: find(rows, "mapping", ids.mapEmail) as never, contentAuthorId: ids.someoneElse }, { mappingId: ids.mapEmail, expectedVersion: 1, status: "approved" });
      return { rows: apply(rows, ok(r)), events: ok(r).events };
    };

    it("lets a reviewer undo their own status change", () => {
      const { rows, events } = statusChange(ids.actor);
      const r = revertChangeGroup(makeCtx(), as("reviewer"), { events, rows }, "undo");
      expect(r.ok && r.writeSet.writes).toMatchObject([{ table: "mapping", row: { status: "draft", approved_by: null, version: 3 } }]);
    });

    it("refuses a reviewer any other step, and anyone another person's step", () => {
      const rows = seed();
      const renamed = rename(rows, "Client", 1);
      expect(revertChangeGroup(makeCtx(), as("reviewer"), { events: renamed.events, rows: apply(rows, renamed) }, "undo")).toMatchObject({ ok: false, error: { code: "forbidden" } });
      const { rows: r2, events } = statusChange(ids.someoneElse);
      expect(revertChangeGroup(makeCtx(), as("owner"), { events, rows: r2 }, "undo")).toMatchObject({
        ok: false,
        error: { code: "forbidden", message: "You can only undo your own changes." },
      });
    });

    it("refuses readers and an archived workspace", () => {
      const { rows, events } = statusChange(ids.actor);
      expect(revertChangeGroup(makeCtx(), as("reader"), { events, rows }, "undo")).toMatchObject({ ok: false, error: { code: "forbidden" } });
      expect(revertChangeGroup(makeCtx(), as("owner", archived), { events, rows }, "undo")).toMatchObject({ ok: false, error: { code: "archived" } });
    });
  });

  describe("what can be undone", () => {
    it("the model and the layout, not workspace settings, people or a canvas's look (D-12)", () => {
      const settings = ok(updateWorkspaceSettings(ctx, as("owner"), { workspaceId: ids.ws, expectedVersion: 3, name: "Retail DWH" }));
      expect(isUndoable(settings.events)).toBe(false);
      expect(revertChangeGroup(makeCtx(), as("owner"), { events: settings.events, rows: seed() }, "undo")).toMatchObject({
        ok: false,
        error: { code: "invalid", message: NOT_UNDOABLE_MESSAGE },
      });
      const look: ChangeEvent[] = buildWriteSet(ctx, ids.ws, [
        { kind: "update", table: "canvas", before: canvas(), row: { ...canvas(), look: { ...canvas().look, grid: "none" }, version: 3 } },
      ]).events;
      expect(isUndoable(look)).toBe(false);
      expect(isUndoable([])).toBe(false);
      const rows = seed();
      expect(isUndoable(ok(deleteRelationship(ctx, modeler, { relationship: find(rows, "relationship", ids.relPlaces) as never }, { relationshipId: ids.relPlaces, expectedVersion: 1 })).events)).toBe(true);
    });
  });
});

describe("undo and a canvas's look and layer mode (slice 2a, D-12)", () => {
  const c = makeCtx();
  const undo = (rows: Rows, events: readonly ChangeEvent[]) => {
    const r = revertChangeGroup(c, modeler, { events, rows }, "undo");
    if (!r.ok) throw new Error(r.error.message);
    return { rows: apply(rows, r.writeSet), writeSet: r.writeSet };
  };
  const canvasOf = (rows: Rows, id: string) => find(rows, "canvas", id) as unknown as Canvas;
  const itemsOn = (rows: Rows, canvasId: string) => rows.canvas_item.filter((i) => i.canvas_id === canvasId && i.deleted_at === null);
  const look = (rows: Rows, canvasId: string, change: object) =>
    ok(setCanvasLook(c, modeler, { canvas: canvasOf(rows, canvasId) }, { canvasId, expectedVersion: canvasOf(rows, canvasId).version, ...change }));

  it("duplicate, change the copy's look and layer, delete it, undo the delete: the copy comes back with its cards, link and look", () => {
    let rows = seed();
    const duplicated = duplicateCanvas(c, modeler, { canvas: canvasOf(rows, ids.canvas1), project: find(rows, "project", ids.projectA) as never, projectLinks: rows.project_canvas, items: rows.canvas_item, frames: rows.frame }, { projectId: ids.projectA, canvasId: ids.canvas1 });
    if (!duplicated.ok) throw new Error(duplicated.error.message);
    const copyId = duplicated.value.canvasId;
    rows = apply(rows, duplicated.writeSet);
    expect(itemsOn(rows, copyId)).toHaveLength(2);

    rows = apply(rows, look(rows, copyId, { background: "warm", grid: "lines", layer: "relationships" }));
    const changedLook = { background: "warm", grid: "lines", layer: "relationships" };
    expect(canvasOf(rows, copyId).look).toEqual(changedLook);

    const copy = canvasOf(rows, copyId);
    const deleted = ok(
      deleteCanvas(c, modeler, { canvas: copy, project: find(rows, "project", ids.projectA) as never, canvasLinks: rows.project_canvas.filter((l) => l.canvas_id === copyId), projectLinks: rows.project_canvas.filter((l) => l.project_id === ids.projectA), items: rows.canvas_item, frames: rows.frame }, { projectId: ids.projectA, canvasId: copyId, expectedVersion: copy.version }),
    );
    rows = apply(rows, deleted);
    expect(canvasOf(rows, copyId).deleted_at).toBe(NOW);
    expect(itemsOn(rows, copyId)).toHaveLength(0);
    expect(rows.project_canvas.some((l) => l.canvas_id === copyId)).toBe(false);

    rows = undo(rows, deleted.events).rows;
    expect(canvasOf(rows, copyId)).toMatchObject({ deleted_at: null, look: changedLook });
    expect(itemsOn(rows, copyId)).toHaveLength(2);
    expect(rows.project_canvas.some((l) => l.canvas_id === copyId && l.project_id === ids.projectA)).toBe(true);
  });

  it("duplicate, change the copy's look: undo of the duplicate still removes the copy, its cards and its link", () => {
    let rows = seed();
    const duplicated = ok(duplicateCanvas(c, modeler, { canvas: canvasOf(rows, ids.canvas1), project: find(rows, "project", ids.projectA) as never, projectLinks: rows.project_canvas, items: rows.canvas_item, frames: rows.frame }, { projectId: ids.projectA, canvasId: ids.canvas1 }));
    rows = apply(rows, duplicated);
    const copyId = insertedId(duplicated);
    rows = apply(rows, look(rows, copyId, { grid: "none", layer: "mappings" }));

    rows = undo(rows, duplicated.events).rows;
    expect(canvasOf(rows, copyId).deleted_at).toBe(NOW);
    expect(itemsOn(rows, copyId)).toHaveLength(0);
    expect(rows.project_canvas.some((l) => l.canvas_id === copyId)).toBe(false);
    expect(itemsOn(rows, ids.canvas1)).toHaveLength(2);
  });

  it("duplicate a canvas with a frame: the copy's frame holds the copy's card; undo of the duplicate removes the frame too (slice 2b)", () => {
    let rows = seed();
    rows.frame = [frame(ids.frameA)];
    rows.canvas_item = rows.canvas_item.map((i) => (i.id === ids.itemCustomer ? { ...i, frame_id: ids.frameA } : i));
    const duplicated = ok(duplicateCanvas(c, modeler, { canvas: canvasOf(rows, ids.canvas1), project: find(rows, "project", ids.projectA) as never, projectLinks: rows.project_canvas, items: rows.canvas_item, frames: rows.frame }, { projectId: ids.projectA, canvasId: ids.canvas1 }));
    rows = apply(rows, duplicated);
    const copyId = insertedId(duplicated);
    const copyFrames = rows.frame.filter((f) => f.canvas_id === copyId && f.deleted_at === null);
    expect(copyFrames).toHaveLength(1);
    expect(itemsOn(rows, copyId).map((i) => i.frame_id)).toEqual([copyFrames[0]!.id, null]);

    rows = undo(rows, duplicated.events).rows;
    expect(rows.frame.filter((f) => f.canvas_id === copyId && f.deleted_at === null)).toHaveLength(0);
    expect(itemsOn(rows, copyId)).toHaveLength(0);
    // the original keeps its frame and membership
    expect(rows.frame.find((f) => f.id === ids.frameA)).toMatchObject({ deleted_at: null });
    expect(itemsOn(rows, ids.canvas1).find((i) => i.id === ids.itemCustomer)).toMatchObject({ frame_id: ids.frameA });
  });

  it("a rename followed by a layer change: undo of the rename brings the name back and keeps the new layer", () => {
    let rows = seed();
    const before = canvasOf(rows, ids.canvas1);
    const renamed = ok(renameCanvas(c, modeler, { canvas: before }, { canvasId: ids.canvas1, expectedVersion: before.version, name: "Customers" }));
    rows = apply(rows, renamed);
    rows = apply(rows, look(rows, ids.canvas1, { layer: "mappings" }));
    const versionBeforeUndo = canvasOf(rows, ids.canvas1).version;

    const undone = undo(rows, renamed.events);
    expect(canvasOf(undone.rows, ids.canvas1)).toMatchObject({ name: before.name, look: { ...before.look, layer: "mappings" }, version: versionBeforeUndo + 1 });
    expect(undone.writeSet.events).toMatchObject([{ object_type: "canvas", operation: "update" }]);

    // and redo puts the name back, still with the new layer
    const redone = revertChangeGroup(c, modeler, { events: undone.writeSet.events, rows: undone.rows }, "redo");
    if (!redone.ok) throw new Error(redone.error.message);
    expect(canvasOf(apply(undone.rows, redone.writeSet), ids.canvas1)).toMatchObject({ name: "Customers", look: { layer: "mappings" } });
  });

  it("a later change of anything besides the look still counts as changed afterwards", () => {
    let rows = seed();
    const renamed = ok(renameCanvas(c, modeler, { canvas: canvasOf(rows, ids.canvas1) }, { canvasId: ids.canvas1, expectedVersion: 2, name: "Customers" }));
    rows = apply(rows, renamed);
    const again = ok(renameCanvas(makeCtx(ids.someoneElse), modeler, { canvas: canvasOf(rows, ids.canvas1) }, { canvasId: ids.canvas1, expectedVersion: 3, name: "Clients" }));
    rows = apply(rows, again);
    rows = apply(rows, look(rows, ids.canvas1, { grid: "none" }));
    expect(revertChangeGroup(c, modeler, { events: renamed.events, rows }, "undo")).toMatchObject({ ok: false, error: { message: UNDO_REFUSED_MESSAGE } });
  });
});

describe("“changed afterwards” compares content, not version (slice 2a fix of slice 1b)", () => {
  const entityName = (rows: Rows) => (find(rows, "entity", ids.customer) as { name: string }).name;
  const versionOf = (rows: Rows, table: UndoableTable, id: string) => (find(rows, table, id) as { version: number }).version;
  const revert = (rows: Rows, events: readonly ChangeEvent[], mode: "undo" | "redo") => {
    const r = revertChangeGroup(makeCtx(), modeler, { events, rows }, mode);
    if (!r.ok) throw new Error(`${mode}: ${r.error.message}`);
    return { rows: apply(rows, r.writeSet), writeSet: r.writeSet };
  };

  it("rename twice, undo twice, redo twice", () => {
    let rows = seed();
    const original = entityName(rows);
    const first = rename(rows, "Client", versionOf(rows, "entity", ids.customer));
    rows = apply(rows, first);
    const second = rename(rows, "Party", versionOf(rows, "entity", ids.customer));
    rows = apply(rows, second);

    const undoSecond = revert(rows, second.events, "undo");
    expect(entityName(undoSecond.rows)).toBe("Client");
    const undoFirst = revert(undoSecond.rows, first.events, "undo");
    expect(entityName(undoFirst.rows)).toBe(original);

    const redoFirst = revert(undoFirst.rows, undoFirst.writeSet.events, "redo");
    expect(entityName(redoFirst.rows)).toBe("Client");
    const redoSecond = revert(redoFirst.rows, undoSecond.writeSet.events, "redo");
    expect(entityName(redoSecond.rows)).toBe("Party");
  });

  it("move a card twice, undo twice: back where it started", () => {
    let rows = seed();
    const move = (x: number, y: number) => {
      const item = find(rows, "canvas_item", ids.itemCustomer) as unknown as CanvasItem;
      const state = { canvas: find(rows, "canvas", ids.canvas1) as never, frames: [], items: [item], entities: rows.entity, concepts: rows.concept };
      return ok(moveOnCanvas(makeCtx(), modeler, state, { canvasId: ids.canvas1, frames: [], items: [{ canvasItemId: ids.itemCustomer, expectedVersion: item.version, x, y, height: 200 }] }));
    };
    const start = find(rows, "canvas_item", ids.itemCustomer);
    const m1 = move(480, 200);
    rows = apply(rows, m1);
    const m2 = move(560, 240);
    rows = apply(rows, m2);
    rows = revert(rows, m2.events, "undo").rows;
    expect(find(rows, "canvas_item", ids.itemCustomer)).toMatchObject({ x: 480, y: 200 });
    rows = revert(rows, m1.events, "undo").rows;
    expect(find(rows, "canvas_item", ids.itemCustomer)).toMatchObject({ x: start.x, y: start.y });
  });

  it("undo a delete of a duplicated canvas, then undo the duplicate", () => {
    let rows = seed();
    const canvasOf = (id: string) => find(rows, "canvas", id) as unknown as Canvas;
    const duplicated = ok(duplicateCanvas(makeCtx(), modeler, { canvas: canvasOf(ids.canvas1), project: find(rows, "project", ids.projectA) as never, projectLinks: rows.project_canvas, items: rows.canvas_item, frames: rows.frame }, { projectId: ids.projectA, canvasId: ids.canvas1 }));
    rows = apply(rows, duplicated);
    const copyId = insertedId(duplicated);
    const copy = canvasOf(copyId);
    const deleted = ok(
      deleteCanvas(makeCtx(), modeler, { canvas: copy, project: find(rows, "project", ids.projectA) as never, canvasLinks: rows.project_canvas.filter((l) => l.canvas_id === copyId), projectLinks: rows.project_canvas.filter((l) => l.project_id === ids.projectA), items: rows.canvas_item, frames: rows.frame }, { projectId: ids.projectA, canvasId: copyId, expectedVersion: copy.version }),
    );
    rows = apply(rows, deleted);
    rows = revert(rows, deleted.events, "undo").rows;
    expect(canvasOf(copyId).deleted_at).toBeNull();
    rows = revert(rows, duplicated.events, "undo").rows;
    expect(canvasOf(copyId).deleted_at).toBe(NOW);
    expect(rows.canvas_item.filter((i) => i.canvas_id === copyId && i.deleted_at === null)).toHaveLength(0);
    expect(rows.project_canvas.some((l) => l.canvas_id === copyId)).toBe(false);
  });

  it("another session's rename still blocks the undo", () => {
    let rows = seed();
    const mine = rename(rows, "Client", versionOf(rows, "entity", ids.customer));
    rows = apply(rows, mine);
    rows = apply(rows, rename(rows, "Party", versionOf(rows, "entity", ids.customer), ids.someoneElse));
    expect(revertChangeGroup(makeCtx(), modeler, { events: mine.events, rows }, "undo")).toMatchObject({ ok: false, error: { message: UNDO_REFUSED_MESSAGE } });
  });

  it("a row changed and changed back (A-B-A) counts as unchanged, and the write carries the row's current version", () => {
    let rows = seed();
    const mine = rename(rows, "Client", versionOf(rows, "entity", ids.customer));
    rows = apply(rows, mine);
    rows = apply(rows, rename(rows, "Party", versionOf(rows, "entity", ids.customer), ids.someoneElse));
    rows = apply(rows, rename(rows, "Client", versionOf(rows, "entity", ids.customer), ids.someoneElse));
    const current = versionOf(rows, "entity", ids.customer);
    const undone = revertChangeGroup(makeCtx(), modeler, { events: mine.events, rows }, "undo");
    if (!undone.ok) throw new Error(undone.error.message);
    // the adapter refuses the write if the stored row is no longer at this version (AD-12)
    expect(undone.writeSet.writes).toMatchObject([{ kind: "update", table: "entity", before: { version: current }, row: { version: current + 1 } }]);
  });
});

describe("the working layer (slice 3a)", () => {
  /** The fixtures' rows with CR-23 on Customer, its e-mail attribute and the e-mail mapping, pinned to project A; a note pinned to the Customer card. */
  const withWorkingLayer = (): Rows => ({
    ...seed(),
    label: [label(ids.labelCr23)],
    label_link: [labelLink(ids.linkCustomer), labelLink(ids.linkEmail), labelLink(ids.linkMapping)],
    project_pinned_label: [pin(ids.projectA, ids.labelCr23)],
    note: [note(ids.notePinned)],
  });

  it("deleting an entity soft-deletes its label links and frees its pinned notes in the same group; one undo brings all back (S3A-12)", () => {
    const rows = withWorkingLayer();
    const { done, afterDo, undone, afterUndo } = doAndUndo(rows, (r) =>
      ok(
        deleteEntity(
          ctx,
          modeler,
          {
            entity: find(r, "entity", ids.customer) as never,
            attributes: r.attribute,
            mappings: r.mapping,
            mappingInputs: r.mapping_input,
            attributeInputs: r.attribute_input,
            relationships: r.relationship,
            canvasItems: r.canvas_item,
            labelLinks: r.label_link,
            notes: r.note,
          },
          { entityId: ids.customer, expectedVersion: 1 },
        ),
      ),
    );
    expect(new Set(done.events.map((e) => e.change_group_id)).size).toBe(1);
    expect(afterDo.label_link.every((k) => k.deleted_at === NOW)).toBe(true);
    // the note was pinned to Customer's card (400, 120) at (280, 0): now free at (680, 120)
    expect(find(afterDo, "note", ids.notePinned)).toMatchObject({ pin_canvas_item_id: null, x: 680, y: 120, deleted_at: null });
    expect(find(afterDo, "label", ids.labelCr23)).toMatchObject({ deleted_at: null });
    expect(changeLabel(done.events)).toBe("Delete entity");
    if (!undone.ok) throw new Error(undone.error.message);
    expect(content(afterUndo)).toEqual(content(rows));
  });

  it("deleting a label and undoing it brings back the label, its links and its project pins", () => {
    const rows = withWorkingLayer();
    const { done, afterDo, undone, afterUndo } = doAndUndo(rows, (r) =>
      ok(deleteLabel(ctx, modeler, { label: find(r, "label", ids.labelCr23) as never, links: r.label_link, pins: r.project_pinned_label }, { labelId: ids.labelCr23, expectedVersion: 1 })),
    );
    expect(afterDo.project_pinned_label).toEqual([]);
    expect(isUndoable(done.events)).toBe(true);
    if (!undone.ok) throw new Error(undone.error.message);
    expect(undone.writeSet.writes.filter((w) => w.table === "project_pinned_label")).toMatchObject([{ kind: "insert", row: pin(ids.projectA, ids.labelCr23) }]);
    expect(content(afterUndo)).toEqual(content(rows));
  });

  it("adding a new label is undone by removing both the link and the label, and redone", () => {
    const rows = withWorkingLayer();
    const { done, undone, afterUndo } = doAndUndo(rows, (r) =>
      ok(
        addLabel(
          ctx,
          modeler,
          { entities: r.entity, attributes: r.attribute, mappings: r.mapping, sourceTables: r.source_table, sourceColumns: r.source_column, labels: r.label, links: r.label_link },
          { target: { kind: "source_table", id: ids.crmCustomer }, name: "JIRA-9" },
        ),
      ),
    );
    if (!undone.ok) throw new Error(undone.error.message);
    const labelId = insertedId(done);
    expect(find(afterUndo, "label", labelId)).toMatchObject({ deleted_at: NOW });
    expect(afterUndo.label_link.filter((k) => k.deleted_at === null)).toHaveLength(3);
    const redone = revertChangeGroup(makeCtx(), modeler, { events: undone.writeSet.events, rows: afterUndo }, "redo");
    expect(redone.ok).toBe(true);
  });

  it("removing a card frees its pinned note; undo pins it again", () => {
    const rows = withWorkingLayer();
    const { afterDo, undone, afterUndo } = doAndUndo(rows, (r) =>
      ok(removeFromCanvas(ctx, modeler, { item: find(r, "canvas_item", ids.itemCustomer) as never, notes: r.note }, { canvasItemId: ids.itemCustomer, expectedVersion: 1 })),
    );
    expect(find(afterDo, "note", ids.notePinned)).toMatchObject({ pin_canvas_item_id: null, x: 680, y: 120 });
    if (!undone.ok) throw new Error(undone.error.message);
    expect(find(afterUndo, "note", ids.notePinned)).toMatchObject({ pin_canvas_item_id: ids.itemCustomer, x: 280, y: 0 });
  });

  it("lets a reviewer undo their own note change; a reader may not", () => {
    const rows = withWorkingLayer();
    const state = (r: Rows) => ({ canvas: find(r, "canvas", ids.canvas1) as never, items: r.canvas_item, frames: r.frame, notes: r.note });
    const { undone, afterUndo } = doAndUndo(
      rows,
      (r) => ok(updateNote(ctx, as("reviewer"), state(r), { noteId: ids.notePinned, expectedVersion: 1, status: "resolved" })),
      as("reviewer"),
    );
    if (!undone.ok) throw new Error(undone.error.message);
    expect(find(afterUndo, "note", ids.notePinned)).toMatchObject({ status: "open", resolved_at: null, resolved_by: null });
    const created = ok(createNote(ctx, as("reviewer"), state(rows), { canvasId: ids.canvas1, text: "A question", x: 0, y: 0 }));
    expect(revertChangeGroup(makeCtx(), as("reader"), { events: created.events, rows: apply(rows, created) }, "undo")).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });

  it("undoes and redoes pinning and unpinning a label, each one step with its name (slice 12a, D-29)", () => {
    const rows = withWorkingLayer();
    const setPin = (r: Rows, pinned: boolean) =>
      ok(
        setLabelPinned(
          ctx,
          modeler,
          { project: find(r, "project", ids.projectB) as never, label: find(r, "label", ids.labelCr23) as never, pins: r.project_pinned_label },
          { projectId: ids.projectB, labelId: ids.labelCr23, pinned },
        ),
      );
    const pinned = doAndUndo(rows, (r) => setPin(r, true));
    expect(pinned.done.label).toBe("Pin label CR-23");
    expect(isUndoable(pinned.done.events)).toBe(true);
    expect(pinned.afterDo.project_pinned_label).toContainEqual(pin(ids.projectB, ids.labelCr23));
    if (!pinned.undone.ok) throw new Error(pinned.undone.error.message);
    expect(content(pinned.afterUndo)).toEqual(content(rows));
    const redone = revertChangeGroup(makeCtx(), modeler, { events: pinned.undone.writeSet.events, rows: pinned.afterUndo }, "redo");
    if (!redone.ok) throw new Error(redone.error.message);
    expect(content(apply(pinned.afterUndo, redone.writeSet))).toEqual(content(pinned.afterDo));

    const unpinned = doAndUndo(pinned.afterDo, (r) => setPin(r, false));
    expect(unpinned.done.label).toBe("Unpin label CR-23");
    if (!unpinned.undone.ok) throw new Error(unpinned.undone.error.message);
    expect(content(unpinned.afterUndo)).toEqual(content(pinned.afterDo));
  });

  it("refuses to undo a pin once its label is deleted", () => {
    const rows = withWorkingLayer();
    const unpinned = ok(
      setLabelPinned(
        ctx,
        modeler,
        { project: find(rows, "project", ids.projectA) as never, label: find(rows, "label", ids.labelCr23) as never, pins: rows.project_pinned_label },
        { projectId: ids.projectA, labelId: ids.labelCr23, pinned: false },
      ),
    );
    const afterUnpin = apply(rows, unpinned);
    const gone = apply(afterUnpin, buildWriteSet(ctx, ids.ws, [{ kind: "update", table: "label", before: find(afterUnpin, "label", ids.labelCr23) as never, row: { ...(find(afterUnpin, "label", ids.labelCr23) as never as Label), deleted_at: NOW, version: 2 } }]));
    expect(revertChangeGroup(makeCtx(), modeler, { events: unpinned.events, rows: gone }, "undo")).toMatchObject({ ok: false, error: { code: "conflict", message: UNDO_REFUSED_MESSAGE } });
  });

  it("refuses to undo putting a card on a canvas once a note is pinned to it, and to bring back a link whose label was deleted", () => {
    const rows = withWorkingLayer();
    const cardId = "01900000-0000-7000-8000-00000000c003";
    const added = buildWriteSet(ctx, ids.ws, [{ kind: "insert", table: "canvas_item", row: canvasItem(ids.itemCrmCustomer, { id: cardId }) }]);
    const afterAdd = apply({ ...rows, canvas_item: rows.canvas_item.filter((c) => c.id !== ids.itemCrmCustomer) }, added);
    const withNote = { ...afterAdd, note: [...afterAdd.note, note("01900000-0000-7000-8000-00000000d009", { pin_canvas_item_id: cardId, x: 280, y: 0 })] };
    expect(revertChangeGroup(makeCtx(), modeler, { events: added.events, rows: withNote }, "undo")).toMatchObject({ ok: false, error: { message: UNDO_REFUSED_MESSAGE } });

    const removed = ok(removeLabel(ctx, modeler, { link: find(rows, "label_link", ids.linkEmail) as never }, { labelLinkId: ids.linkEmail, expectedVersion: 1 }));
    const afterRemove = apply(rows, removed);
    const labelGone = { ...afterRemove, label: afterRemove.label.map((l) => ({ ...l, deleted_at: NOW })) };
    expect(revertChangeGroup(makeCtx(), modeler, { events: removed.events, rows: labelGone }, "undo")).toMatchObject({ ok: false, error: { message: UNDO_REFUSED_MESSAGE } });
  });
});

describe("classifications (slice 7c): each change is one undo step", () => {
  const withList = (): Rows => ({ ...seed(), classification: builtins(), classification_link: fixtureLinks() });
  const listOf = (rows: Rows) => rows.classification as never;
  const linksOf = (rows: Rows) => rows.classification_link as never;

  it("undoing a removal brings the classification and its links back", () => {
    const rows = withList();
    const pii = builtin("PII");
    const { undone, afterUndo } = doAndUndo(rows, (r) => ok(removeClassification(ctx, modeler, { classifications: listOf(r), links: linksOf(r) }, { classificationId: pii.id, expectedVersion: 1 })));
    expect(undone.ok).toBe(true);
    expect(find(afterUndo, "classification", pii.id).deleted_at).toBeNull();
    expect((afterUndo.classification_link as { classification_id: string; deleted_at: string | null }[]).filter((l) => l.classification_id === pii.id && l.deleted_at === null)).toHaveLength(2);
  });

  it("undoing a toggle takes the link away again", () => {
    const rows = withList();
    const tech = builtin("TECH");
    const { undone, afterUndo } = doAndUndo(rows, (r) =>
      ok(setClassification(ctx, modeler, { classifications: listOf(r), links: linksOf(r), tables: r.source_table, columns: r.source_column }, { classificationId: tech.id, target: { kind: "source_column", id: ids.colEmail }, on: true })),
    );
    expect(undone.ok).toBe(true);
    expect((afterUndo.classification_link as { classification_id: string; deleted_at: string | null }[]).filter((l) => l.classification_id === tech.id && l.deleted_at === null)).toEqual([]);
  });

  it("refuses to bring back a removed classification whose name another one has now (answer F10)", () => {
    const own = ownClassification("01900000-0000-7000-8000-c100000000b1", "Hash candidate");
    const rows: Rows = { ...withList(), classification: [...builtins(), own] };
    const removed = ok(removeClassification(makeCtx(), modeler, { classifications: listOf(rows), links: linksOf(rows) }, { classificationId: own.id, expectedVersion: 1 }));
    const afterRemove = apply(rows, removed);
    const added = ok(addClassification(makeCtx(ids.someoneElse), modeler, { classifications: listOf(afterRemove) }, { scope: "column", name: "hash candidate" }));
    const afterAdd = apply(afterRemove, added);
    expect(revertChangeGroup(makeCtx(), modeler, { events: removed.events, rows: afterAdd }, "undo")).toMatchObject({
      ok: false,
      error: { code: "conflict", message: CLASSIFICATION_NAME_CLASH("Hash candidate") },
    });
  });

  it("refuses to bring back a name that is another one's code now (slice 23, F4)", () => {
    const own = ownClassification("01900000-0000-7000-8000-c100000000b1", "Hash");
    const rows: Rows = { ...withList(), classification: [...builtins(), own] };
    const renamed = ok(renameClassification(makeCtx(), modeler, { classifications: listOf(rows) }, { classificationId: own.id, expectedVersion: 1, name: "Hash 2" }));
    const afterRename = apply(rows, renamed);
    const added = ok(addClassification(makeCtx(ids.someoneElse), modeler, { classifications: listOf(afterRename) }, { scope: "column", name: "Hash key", code: "HASH" }));
    const afterAdd = apply(afterRename, added);
    expect(revertChangeGroup(makeCtx(), modeler, { events: renamed.events, rows: afterAdd }, "undo")).toMatchObject({
      ok: false,
      error: { code: "conflict", message: CLASSIFICATION_NAME_CLASH("Hash") },
    });
  });

  it("undoes and redoes a definition (slice 23, item 5)", () => {
    const rows = withList();
    const bk = builtin("BK");
    const { undone, afterUndo } = doAndUndo(rows, (r) => ok(setClassificationDefinition(ctx, modeler, { classifications: listOf(r) }, { classificationId: bk.id, expectedVersion: 1, definition: "Mine" })));
    expect(undone.ok).toBe(true);
    expect(find(afterUndo, "classification", bk.id).definition).toBe(bk.definition);
  });

  it("keeps an own code taken after its add is undone (slice 23, F16)", () => {
    const rows = withList();
    const { undone, afterUndo } = doAndUndo(rows, (r) => ok(addClassification(ctx, modeler, { classifications: listOf(r) }, { scope: "column", name: "Hash candidate", code: "HASH" })));
    expect(undone.ok).toBe(true);
    expect(addClassification(makeCtx(), modeler, { classifications: listOf(afterUndo) }, { scope: "column", name: "Hash candidate", code: "HASH" })).toMatchObject({ ok: false, error: { message: "That code is taken" } });
    expect(addClassification(makeCtx(), modeler, { classifications: listOf(afterUndo) }, { scope: "column", name: "Hash candidate" }).ok).toBe(true);
  });
});

describe("copies of attributes (slice 10c)", () => {
  /** The images as a change event recorded before format 10 holds them: without `copied_from_attribute_id`. */
  const beforeFormat10 = (events: readonly ChangeEvent[]): ChangeEvent[] =>
    events.map((e) => {
      const strip = (image: ChangeEvent["before_image"]) => image && Object.fromEntries(Object.entries(image).filter(([k]) => k !== "copied_from_attribute_id"));
      return { ...e, before_image: strip(e.before_image), after_image: strip(e.after_image) } as ChangeEvent;
    });

  it("writes a column an older event's image lacks as null, on an undone edit and on a restored delete (F10)", () => {
    const rows = seed();
    const renamed = ok(updateAttribute(ctx, modeler, { attribute: find(rows, "attribute", ids.email) as never }, { attributeId: ids.email, expectedVersion: 1, name: "e_mail" }));
    const afterRename = apply(rows, renamed);
    const undone = revertChangeGroup(makeCtx(), modeler, { events: beforeFormat10(renamed.events), rows: afterRename }, "undo");
    if (!undone.ok) throw new Error(undone.error.message);
    const row = find(apply(afterRename, undone.writeSet), "attribute", ids.email);
    expect(row).toMatchObject({ name: "email", copied_from_attribute_id: null });
    expect("copied_from_attribute_id" in row).toBe(true);

    const deleted = ok(deleteAttribute(ctx, modeler, { attribute: find(rows, "attribute", ids.email) as never, mappings: [], mappingInputs: [], attributeInputs: [] }, { attributeId: ids.email, expectedVersion: 1 }));
    const afterDelete = apply(rows, deleted);
    const restored = revertChangeGroup(makeCtx(), modeler, { events: beforeFormat10(deleted.events), rows: afterDelete }, "undo");
    if (!restored.ok) throw new Error(restored.error.message);
    const back = find(apply(afterDelete, restored.writeSet), "attribute", ids.email);
    expect(back).toMatchObject({ deleted_at: null, copied_from_attribute_id: null });
    expect("copied_from_attribute_id" in back).toBe(true);
  });

  it("keeps a recorded link: an undone edit of a copy writes its link back", () => {
    const rows = seed();
    rows.attribute = rows.attribute.map((a) => (a.id === ids.email ? { ...a, copied_from_attribute_id: ids.customerId } : a));
    const { afterUndo, undone } = doAndUndo(rows, (r) => ok(updateAttribute(ctx, modeler, { attribute: find(r, "attribute", ids.email) as never }, { attributeId: ids.email, expectedVersion: 1, name: "e_mail" })));
    expect(undone.ok).toBe(true);
    expect(find(afterUndo, "attribute", ids.email)).toMatchObject({ name: "email", copied_from_attribute_id: ids.customerId });
  });

  it("is no parent link (F9): a copy comes back while its original is deleted, and an original goes while copies point to it", () => {
    // Customer.email is a copy of Customer.customer_id; the original is deleted, then the copy
    const rows = seed();
    rows.attribute = rows.attribute.map((a) => (a.id === ids.email ? { ...a, copied_from_attribute_id: ids.customerId } : a));
    const original = ok(deleteAttribute(ctx, modeler, { attribute: find(rows, "attribute", ids.customerId) as never, mappings: [], mappingInputs: [], attributeInputs: [] }, { attributeId: ids.customerId, expectedVersion: 1 }));
    const afterOriginal = apply(rows, original);
    const copy = ok(deleteAttribute(ctx, modeler, { attribute: find(afterOriginal, "attribute", ids.email) as never, mappings: rows.mapping, mappingInputs: rows.mapping_input, attributeInputs: [] }, { attributeId: ids.email, expectedVersion: 1 }));
    const afterCopy = apply(afterOriginal, copy);
    const back = revertChangeGroup(makeCtx(), modeler, { events: copy.events, rows: afterCopy }, "undo");
    if (!back.ok) throw new Error(back.error.message);
    expect(find(apply(afterCopy, back.writeSet), "attribute", ids.email)).toMatchObject({ deleted_at: null, copied_from_attribute_id: ids.customerId });

    // a new attribute that a copy points to: undoing its creation deletes it, and the copy keeps its lost reference
    const added = ok(addAttribute(ctx, modeler, { entity: find(rows, "entity", ids.salesOrder) as never, attributes: rows.attribute }, { entityId: ids.salesOrder }));
    const addedId = insertedId(added);
    const afterAdd = apply(rows, added);
    afterAdd.attribute = afterAdd.attribute.map((a) => (a.id === ids.orderId ? { ...a, copied_from_attribute_id: addedId } : a));
    const undone = revertChangeGroup(makeCtx(), modeler, { events: added.events, rows: afterAdd }, "undo");
    if (!undone.ok) throw new Error(undone.error.message);
    const after = apply(afterAdd, undone.writeSet);
    expect(find(after, "attribute", addedId).deleted_at).toBe(NOW);
    expect(find(after, "attribute", ids.orderId)).toMatchObject({ deleted_at: null, copied_from_attribute_id: addedId });
  });
});

describe("undo and redo keep copies in step (slice 10c, F1, S10C-13)", () => {
  const C1 = "01900000-0000-7000-8000-0000000c0001";
  const attr = (rows: Rows, id: string) => find(rows, "attribute", id) as unknown as Attribute;
  const typeOf = (rows: Rows, id: string) => {
    const a = attr(rows, id);
    return [a.data_type, a.type_length];
  };
  const step = (rows: Rows, events: readonly ChangeEvent[], mode: "undo" | "redo") => {
    const r = revertChangeGroup(makeCtx(), modeler, { events, rows }, mode);
    if (!r.ok) throw new Error(r.error.message);
    return { writeSet: r.writeSet, rows: apply(rows, r.writeSet) };
  };
  const setType = (rows: Rows, id: string, length: number) =>
    ok(updateAttribute(ctx, modeler, { attribute: attr(rows, id), attributes: rows.attribute as Attribute[] }, { attributeId: id, expectedVersion: attr(rows, id).version, type: { dataType: "string", length } }));
  /** Customer.customer_id pasted into Sales Order. */
  const paste = (rows: Rows) =>
    ok(pasteAttribute(makeCtx(), modeler, { entity: find(rows, "entity", ids.salesOrder) as never, original: attr(rows, ids.customerId), originalEntity: find(rows, "entity", attr(rows, ids.customerId).entity_id) as never, attributes: rows.attribute as Attribute[] }, { entityId: ids.salesOrder, attributeId: ids.customerId }));
  /** The seed with Sales Order.customer_id, a live copy of Customer.customer_id. */
  const withCopy = (): Rows => {
    const rows = seed();
    rows.attribute.push(attribute(C1, { entity_id: ids.salesOrder, name: "customer_id", is_primary_key: false, is_foreign_key: true, copied_from_attribute_id: ids.customerId }));
    return rows;
  };

  it("undo of a type change made before the paste brings the copy back too; redo takes both forward", () => {
    const rows = seed();
    const change = setType(rows, ids.customerId, 20);
    const afterChange = apply(rows, change);
    const pasted = paste(afterChange);
    const copyId = insertedId(pasted);
    const afterPaste = apply(afterChange, pasted);
    expect(typeOf(afterPaste, copyId)).toEqual(["string", 20]);

    const undone = step(afterPaste, change.events, "undo");
    expect(typeOf(undone.rows, ids.customerId)).toEqual(["integer", null]);
    expect(typeOf(undone.rows, copyId)).toEqual(["integer", null]);
    expect(new Set(undone.writeSet.events.map((e) => e.change_group_id)).size).toBe(1);
    const redone = step(undone.rows, undone.writeSet.events, "redo");
    expect(typeOf(redone.rows, ids.customerId)).toEqual(["string", 20]);
    expect(typeOf(redone.rows, copyId)).toEqual(["string", 20]);
  });

  it("undo of a type change that already wrote a copy brings back a copy pasted since as well", () => {
    const rows = withCopy();
    const change = setType(rows, ids.customerId, 20);
    const afterChange = apply(rows, change);
    const pasted = paste(afterChange);
    const second = insertedId(pasted);
    const afterPaste = apply(afterChange, pasted);
    const undone = step(afterPaste, change.events, "undo");
    expect([typeOf(undone.rows, ids.customerId), typeOf(undone.rows, C1), typeOf(undone.rows, second)]).toEqual([
      ["integer", null],
      ["integer", null],
      ["integer", null],
    ]);
  });

  it("redo of a paste after the original's type changed brings the copy back with the original's type", () => {
    const rows = seed();
    const pasted = paste(rows);
    const copyId = insertedId(pasted);
    const undone = step(apply(rows, pasted), pasted.events, "undo");
    expect(attr(undone.rows, copyId).deleted_at).toBe(NOW);
    const changed = apply(undone.rows, setType(undone.rows, ids.customerId, 12));
    const redone = step(changed, undone.writeSet.events, "redo");
    expect(attr(redone.rows, copyId)).toMatchObject({ deleted_at: null, data_type: "string", type_length: 12, copied_from_attribute_id: ids.customerId });
  });

  it("undo of “Stop following” after the original's type changed links the copy again with the original's type", () => {
    const rows = withCopy();
    const stop = ok(updateAttribute(ctx, modeler, { attribute: attr(rows, C1), attributes: rows.attribute as Attribute[] }, { attributeId: C1, expectedVersion: 1, stopFollowing: true }));
    const afterStop = apply(rows, stop);
    const changed = setType(afterStop, ids.customerId, 8);
    expect(changed.writes).toHaveLength(1); // the detached copy does not follow
    const afterChange = apply(afterStop, changed);
    const undone = step(afterChange, stop.events, "undo");
    expect(attr(undone.rows, C1)).toMatchObject({ copied_from_attribute_id: ids.customerId, data_type: "string", type_length: 8 });
  });

  it("undo of an original's delete brings it back, and its copies follow again with no write of their own", () => {
    const rows = withCopy();
    const deleted = ok(deleteAttribute(ctx, modeler, { attribute: attr(rows, ids.customerId), mappings: rows.mapping, mappingInputs: rows.mapping_input, attributeInputs: [] }, { attributeId: ids.customerId, expectedVersion: 1 }));
    const afterDelete = apply(rows, deleted);
    expect(attr(afterDelete, C1)).toMatchObject({ deleted_at: null, copied_from_attribute_id: ids.customerId });
    const undone = step(afterDelete, deleted.events, "undo");
    expect(attr(undone.rows, ids.customerId).deleted_at).toBeNull();
    expect(undone.writeSet.writes.some((w) => w.table === "attribute" && w.row.id === C1)).toBe(false);
    expect(attr(undone.rows, C1)).toMatchObject({ copied_from_attribute_id: ids.customerId, version: 1 });
  });

  it("undo of “Stop following” on a copy whose original is deleted links it again, writing nothing more", () => {
    const rows = withCopy();
    const afterDelete = apply(rows, ok(deleteAttribute(ctx, modeler, { attribute: attr(rows, ids.customerId), mappings: rows.mapping, mappingInputs: rows.mapping_input, attributeInputs: [] }, { attributeId: ids.customerId, expectedVersion: 1 })));
    const stop = ok(updateAttribute(ctx, modeler, { attribute: attr(afterDelete, C1), attributes: afterDelete.attribute as Attribute[] }, { attributeId: C1, expectedVersion: 1, stopFollowing: true }));
    const undone = step(apply(afterDelete, stop), stop.events, "undo");
    expect(undone.writeSet.writes).toHaveLength(1);
    expect(attr(undone.rows, C1).copied_from_attribute_id).toBe(ids.customerId);
  });
});

describe("aliases and the canvases' names (slice 11)", () => {
  /** The images as a change event recorded before format 11 holds them: without the slice's columns. */
  const NEW = ["alias", "entity_names", "attribute_names"];
  const beforeFormat11 = (events: readonly ChangeEvent[]): ChangeEvent[] =>
    events.map((e) => {
      const strip = (image: ChangeEvent["before_image"]) => image && Object.fromEntries(Object.entries(image).filter(([k]) => !NEW.includes(k)));
      return { ...e, before_image: strip(e.before_image), after_image: strip(e.after_image) } as ChangeEvent;
    });
  const undoOld = (rows: Rows, events: readonly ChangeEvent[]) => {
    const undone = revertChangeGroup(makeCtx(), modeler, { events: beforeFormat11(events), rows }, "undo");
    if (!undone.ok) throw new Error(undone.error.message);
    return apply(rows, undone.writeSet);
  };

  it("writes the columns an older event's images lack as null: an entity, a canvas and a card (slice 10c's rule, S11-12)", () => {
    const rows = seed();
    const renamed = rename(rows, "Client", 1);
    const entity = find(undoOld(apply(rows, renamed), renamed.events), "entity", ids.customer);
    expect(entity).toMatchObject({ name: "Customer", alias: null });
    expect("alias" in entity).toBe(true);

    const canvasRenamed = ok(renameCanvas(ctx, modeler, { canvas: find(rows, "canvas", ids.canvas1) as never }, { canvasId: ids.canvas1, expectedVersion: find(rows, "canvas", ids.canvas1).version, name: "Customers" }));
    const canvas = find(undoOld(apply(rows, canvasRenamed), canvasRenamed.events), "canvas", ids.canvas1);
    expect(canvas).toMatchObject({ entity_names: null, attribute_names: null });
    expect("entity_names" in canvas && "attribute_names" in canvas).toBe(true);

    const removed = ok(removeFromCanvas(ctx, modeler, { item: find(rows, "canvas_item", ids.itemCustomer) as never } as never, { canvasItemId: ids.itemCustomer, expectedVersion: find(rows, "canvas_item", ids.itemCustomer).version }));
    const item = find(undoOld(apply(rows, removed), removed.events), "canvas_item", ids.itemCustomer);
    expect(item).toMatchObject({ deleted_at: null, entity_names: null, attribute_names: null });
    expect("entity_names" in item && "attribute_names" in item).toBe(true);
  });
});

describe("a project's delete (slice 12a, D-65)", () => {
  /** The seed with canvas 2 shared by A and B, CR-23 pinned to A, a frame and a note on canvas 1. */
  const world = (): Rows => {
    const rows = seed();
    return {
      ...rows,
      project_canvas: [...rows.project_canvas, link(ids.projectA, ids.canvas2, 1)],
      label: [label(ids.labelCr23)],
      project_pinned_label: [pin(ids.projectA, ids.labelCr23)],
      frame: [frame(ids.frameA)],
      note: [note(ids.noteFree)],
    };
  };
  const del = (r: Rows, who: WorkspaceAccess = modeler) =>
    ok(
      deleteProject(
        ctx,
        who,
        {
          project: find(r, "project", ids.projectA) as never,
          projects: r.project.filter((p) => p.deleted_at === null),
          links: r.project_canvas,
          canvases: r.canvas,
          items: r.canvas_item,
          frames: r.frame,
          notes: r.note,
          pins: r.project_pinned_label,
        },
        { projectId: ids.projectA, expectedVersion: 1 },
      ),
    );
  /** Soft-deletes one row as some other write did. */
  const softDeleteRow = (r: Rows, table: UndoableTable, id: string) => {
    const before = find(r, table, id);
    return apply(r, buildWriteSet(ctx, ids.ws, [{ kind: "update", table, before, row: { ...before, deleted_at: NOW, version: Number(before.version) + 1 } } as never]));
  };
  const undo = (events: readonly ChangeEvent[], rows: Rows, who: WorkspaceAccess = modeler) => revertChangeGroup(makeCtx(), who, { events, rows }, "undo");

  it("is undone in one step, bringing back everything, and redone", () => {
    const rows = world();
    const { done, afterDo, undone, afterUndo } = doAndUndo(rows, (r) => del(r));
    expect(find(afterDo, "project", ids.projectA)).toMatchObject({ deleted_at: NOW });
    expect(find(afterDo, "canvas", ids.canvas1)).toMatchObject({ deleted_at: NOW });
    expect(find(afterDo, "canvas", ids.canvas2)).toMatchObject({ deleted_at: null });
    expect(afterDo.project_canvas).toEqual([link(ids.projectB, ids.canvas2)]);
    expect(afterDo.project_pinned_label).toEqual([]);
    if (!undone.ok) throw new Error(undone.error.message);
    expect(content(afterUndo)).toEqual(content(rows));
    const redone = revertChangeGroup(makeCtx(), modeler, { events: undone.writeSet.events, rows: afterUndo }, "redo");
    if (!redone.ok) throw new Error(redone.error.message);
    expect(content(apply(afterUndo, redone.writeSet))).toEqual(content(afterDo));
    expect(done.label).toBe("Delete project Customer 360");
  });

  it("refuses the undo as a whole once a pinned label, a shared canvas or an element on its canvas is deleted (F5, F6)", () => {
    const rows = world();
    const done = del(rows);
    const afterDo = apply(rows, done);
    const refused = { ok: false, error: { code: "conflict", message: UNDO_REFUSED_MESSAGE } };
    expect(undo(done.events, softDeleteRow(afterDo, "label", ids.labelCr23))).toEqual(refused);
    const sharedGone = apply(softDeleteRow(afterDo, "canvas", ids.canvas2), buildWriteSet(ctx, ids.ws, [{ kind: "remove", table: "project_canvas", before: link(ids.projectB, ids.canvas2) }]));
    expect(undo(done.events, sharedGone)).toEqual(refused);
    expect(undo(done.events, softDeleteRow(afterDo, "entity", ids.customer))).toEqual(refused);
  });

  it("does not bring back a canvas as the live canvas of a label deleted since (F11)", () => {
    const rows = { ...world(), project_pinned_label: [], canvas: [canvas(ids.canvas1, { live_label_id: ids.labelCr23 }), canvas(ids.canvas2)] };
    const done = del(rows);
    const afterDo = apply(rows, done);
    expect(undo(done.events, afterDo).ok).toBe(true);
    expect(undo(done.events, softDeleteRow(afterDo, "label", ids.labelCr23))).toMatchObject({ ok: false, error: { code: "conflict" } });
  });

  it("needs the right to delete a project to undo or redo it (F12)", () => {
    const rows = world();
    const done = del(rows);
    expect(undo(done.events, apply(rows, done), as("reviewer"))).toMatchObject({ ok: false, error: { code: "forbidden" } });
    expect(undo(done.events, apply(rows, done), as("owner", archived))).toMatchObject({ ok: false, error: { code: "archived" } });
    // only the person who deleted it
    expect(revertChangeGroup(makeCtx(ids.someoneElse), modeler, { events: done.events, rows: apply(rows, done) }, "undo")).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });

  it("never leaves the workspace without a live project: an undo of “Create project”, or a redo of a delete (F7)", () => {
    const rows = world();
    const created = ok(createProject(ctx, modeler, { workspaceId: ids.ws, name: "Finance" }));
    const withC = apply(rows, created);
    expect(undo(created.events, withC).ok).toBe(true);
    const onlyC = softDeleteRow(softDeleteRow(withC, "project", ids.projectA), "project", ids.projectB);
    expect(undo(created.events, onlyC)).toMatchObject({ ok: false, error: { code: "conflict", message: UNDO_REFUSED_MESSAGE } });

    const { undone, afterUndo } = doAndUndo(rows, (r) => del(r));
    if (!undone.ok) throw new Error(undone.error.message);
    const withoutB = apply(softDeleteRow(afterUndo, "project", ids.projectB), buildWriteSet(ctx, ids.ws, [{ kind: "remove", table: "project_canvas", before: link(ids.projectB, ids.canvas2) }]));
    expect(revertChangeGroup(makeCtx(), modeler, { events: undone.writeSet.events, rows: withoutB }, "redo")).toMatchObject({ ok: false, error: { code: "conflict", message: REDO_REFUSED_MESSAGE } });
  });
});

describe("an attribute added below another (slice 17, item 5)", () => {
  it("one undo removes it and puts the order back", () => {
    const rows = seed();
    const entityId = (find(rows, "attribute", ids.customerId) as unknown as Attribute).entity_id;
    const live = (r: Rows) => (r.attribute as unknown as Attribute[]).filter((a) => a.entity_id === entityId && !a.deleted_at).sort((a, b) => a.sort_order - b.sort_order).map((a) => a.id);
    const before = live(rows);
    const added = ok(addAttribute(ctx, modeler, { entity: find(rows, "entity", entityId) as never, attributes: rows.attribute }, { entityId, below: before[0] }));
    const after = apply(rows, added);
    expect(live(after)[1]).toBe(insertedId(added));
    const undone = revertChangeGroup(makeCtx(), modeler, { events: added.events, rows: after }, "undo");
    if (!undone.ok) throw new Error(undone.error.message);
    expect(live(apply(after, undone.writeSet))).toEqual(before);
  });
});

describe("entity stereotypes (slice 24): one undo step each, and the two refusals (F2)", () => {
  const EVENT = "01900000-0000-7000-8000-5000000000e1";
  const withList = (own: Stereotype[] = []): Rows => ({ ...seed(), stereotype: [...builtinStereotypes(), ...own] });
  const event = (over: Partial<Stereotype> = {}) => ownStereotype(EVENT, "Event", "business_event", over);
  const choose = (rows: Rows, code: string) =>
    ok(
      updateEntity(
        makeCtx(),
        modeler,
        { entity: find(rows, "entity", ids.customer) as never, entities: rows.entity, concept: null, stereotypes: rows.stereotype },
        { entityId: ids.customer, expectedVersion: find(rows, "entity", ids.customer).version as number, stereotype: code },
      ),
    );
  const deleteCustomer = (rows: Rows) =>
    ok(
      deleteEntity(
        makeCtx(),
        modeler,
        {
          entity: find(rows, "entity", ids.customer) as never,
          attributes: rows.attribute,
          mappings: rows.mapping,
          mappingInputs: rows.mapping_input,
          attributeInputs: rows.attribute_input,
          relationships: rows.relationship,
          canvasItems: rows.canvas_item,
          labelLinks: rows.label_link,
          notes: rows.note,
        },
        { entityId: ids.customer, expectedVersion: 1 },
      ),
    );

  it("undoes and redoes a rename; the entities keep their code", () => {
    const rows = withList();
    const link = builtinStereotype("link");
    const { undone, afterDo, afterUndo } = doAndUndo(rows, (r) => ok(renameStereotype(ctx, modeler, { stereotypes: r.stereotype }, { stereotypeId: link.id, expectedVersion: 1, name: "Association" })));
    expect(find(afterDo, "stereotype", link.id).name).toBe("Association");
    expect(undone.ok).toBe(true);
    expect(find(afterUndo, "stereotype", link.id)).toMatchObject({ name: "Link", code: "link" });
    expect(afterUndo.entity.map((e) => e.stereotype)).toEqual(rows.entity.map((e) => e.stereotype));
  });

  it("brings back a removed stereotype and every moved entity's code in one step, and redoes both", () => {
    const rows: Rows = { ...withList([event()]), entity: seed().entity.map((e) => ({ ...e, stereotype: "business_event" })) };
    const { done, undone, afterDo, afterUndo } = doAndUndo(rows, (r) =>
      ok(removeStereotype(ctx, modeler, { stereotypes: r.stereotype, entities: r.entity }, { stereotypeId: EVENT, expectedVersion: 1, moveTo: builtinStereotype("context").id })),
    );
    expect(done.events.filter((e) => e.object_type === "entity")).toHaveLength(2);
    expect(afterDo.entity.map((e) => e.stereotype)).toEqual(["context", "context"]);
    expect(undone.ok).toBe(true);
    expect(afterUndo.entity.map((e) => e.stereotype)).toEqual(["business_event", "business_event"]);
    expect(find(afterUndo, "stereotype", EVENT).deleted_at).toBeNull();
    if (!undone.ok) return;
    const redone = revertChangeGroup(makeCtx(), modeler, { events: undone.writeSet.events, rows: afterUndo }, "redo");
    if (!redone.ok) throw new Error(redone.error.message);
    expect(apply(afterUndo, redone.writeSet).entity.map((e) => e.stereotype)).toEqual(["context", "context"]);
  });

  it("keeps a code taken after its add is undone (F4)", () => {
    const { undone, afterUndo } = doAndUndo(withList(), (r) => ok(addStereotype(ctx, modeler, { stereotypes: r.stereotype }, { name: "Event", code: "event" })));
    expect(undone.ok).toBe(true);
    expect(afterUndo.stereotype.find((s) => s.code === "event")?.deleted_at).toBe(NOW);
    expect(addStereotype(makeCtx(), modeler, { stereotypes: afterUndo.stereotype }, { name: "Happening", code: "event" })).toMatchObject({ ok: false, error: { message: "That code is taken" } });
    // and its code blocks the name too (F5)
    expect(addStereotype(makeCtx(), modeler, { stereotypes: afterUndo.stereotype }, { name: "Event", code: "event_2" })).toMatchObject({ ok: false, error: { message: "That name is taken" } });
  });

  it("refuses to undo an own stereotype's add once an entity has it (F2 i)", () => {
    const rows = withList();
    const added = ok(addStereotype(makeCtx(), modeler, { stereotypes: rows.stereotype }, { name: "Event", code: "event" }));
    const afterAdd = apply(rows, added);
    const afterChoice = apply(afterAdd, choose(afterAdd, "event"));
    expect(revertChangeGroup(makeCtx(), modeler, { events: added.events, rows: afterChoice }, "undo")).toMatchObject({ ok: false, error: { code: "conflict", message: STEREOTYPE_GONE("Event") } });
  });

  it("refuses to bring back an entity whose stereotype was removed since (F2 i), and lets it back once the removal is undone", () => {
    const rows: Rows = { ...withList([event()]), entity: seed().entity.map((e) => (e.id === ids.customer ? { ...e, stereotype: "business_event" } : e)) };
    const deleted = deleteCustomer(rows);
    const afterDelete = apply(rows, deleted);
    const removed = ok(removeStereotype(makeCtx(), modeler, { stereotypes: afterDelete.stereotype, entities: afterDelete.entity }, { stereotypeId: EVENT, expectedVersion: 1 }));
    const afterRemove = apply(afterDelete, removed);
    expect(revertChangeGroup(makeCtx(), modeler, { events: deleted.events, rows: afterRemove }, "undo")).toMatchObject({ ok: false, error: { message: STEREOTYPE_GONE("Event") } });
    const back = revertChangeGroup(makeCtx(), modeler, { events: removed.events, rows: afterRemove }, "undo");
    if (!back.ok) throw new Error(back.error.message);
    expect(revertChangeGroup(makeCtx(), modeler, { events: deleted.events, rows: apply(afterRemove, back.writeSet) }, "undo").ok).toBe(true);
  });

  it("refuses to bring back a stereotype whose name another one has now (F2 ii), and allows a name that is only its own code", () => {
    const rows = withList([event()]);
    const removed = ok(removeStereotype(makeCtx(), modeler, { stereotypes: rows.stereotype, entities: rows.entity }, { stereotypeId: EVENT, expectedVersion: 1 }));
    const afterRemove = apply(rows, removed);
    const link = builtinStereotype("link");
    const renamed = apply(afterRemove, ok(renameStereotype(makeCtx(ids.someoneElse), modeler, { stereotypes: afterRemove.stereotype }, { stereotypeId: link.id, expectedVersion: 1, name: "Event" })));
    expect(revertChangeGroup(makeCtx(), modeler, { events: removed.events, rows: renamed }, "undo")).toMatchObject({ ok: false, error: { code: "conflict", message: STEREOTYPE_NAME_CLASH("Event") } });

    const r2 = withList();
    const first = ok(renameStereotype(makeCtx(), modeler, { stereotypes: r2.stereotype }, { stereotypeId: link.id, expectedVersion: 1, name: "Association" }));
    const afterFirst = apply(r2, first);
    const own = apply(afterFirst, ok(addStereotype(makeCtx(ids.someoneElse), modeler, { stereotypes: afterFirst.stereotype }, { name: "Linkage", code: "link_2" })));
    expect(revertChangeGroup(makeCtx(), modeler, { events: first.events, rows: own }, "undo").ok).toBe(true);
  });

  it("refuses to bring back a name that is another row's code now (F2 ii)", () => {
    const rows = withList([event()]);
    const renamed = ok(renameStereotype(makeCtx(), modeler, { stereotypes: rows.stereotype }, { stereotypeId: EVENT, expectedVersion: 1, name: "Happening" }));
    const afterRename = apply(rows, renamed);
    const added = apply(afterRename, ok(addStereotype(makeCtx(ids.someoneElse), modeler, { stereotypes: afterRename.stereotype }, { name: "Occurrence", code: "event" })));
    expect(revertChangeGroup(makeCtx(), modeler, { events: renamed.events, rows: added }, "undo")).toMatchObject({ ok: false, error: { message: STEREOTYPE_NAME_CLASH("Event") } });
  });
});

describe("naming rules (slice 63): one undo step each", () => {
  it("undoes and redoes the preset", () => {
    const { undone, afterDo, afterUndo } = doAndUndo(seed(), (r) => ok(applyNamingPreset(ctx, modeler, { rules: r.naming_rule }, {}, CORE_DATA_WAREHOUSE)));
    expect(afterDo.naming_rule.filter((x) => x.deleted_at === null)).toHaveLength(4);
    expect(undone.ok).toBe(true);
    expect(afterUndo.naming_rule.filter((x) => x.deleted_at === null)).toHaveLength(0);
    if (!undone.ok) return;
    const redone = revertChangeGroup(makeCtx(), modeler, { events: undone.writeSet.events, rows: afterUndo }, "redo");
    if (!redone.ok) throw new Error(redone.error.message);
    expect(apply(afterUndo, redone.writeSet).naming_rule.filter((x) => x.deleted_at === null)).toHaveLength(4);
  });

  it("refuses to bring back a cleared rule whose kind was set again", () => {
    const c = makeCtx();
    const set = ok(setNamingRule(c, modeler, { rules: [] }, { kind: "entity", expectedVersion: null, style: "title" }));
    const afterSet = apply(seed(), set);
    const cleared = ok(clearNamingRules(c, modeler, { rules: afterSet.naming_rule }, {}));
    const afterClear = apply(afterSet, cleared);
    const again = apply(afterClear, ok(setNamingRule(c, modeler, { rules: afterClear.naming_rule }, { kind: "entity", expectedVersion: null, style: "pascal" })));
    expect(revertChangeGroup(makeCtx(), modeler, { events: cleared.events, rows: again }, "undo")).toMatchObject({ ok: false, error: { code: "conflict", message: NAMING_RULE_CLASH("entities") } });
  });
});


describe("primary keys and «Link as a copy of…» (slice 67): one undo step each", () => {
  const FK = "01900000-0000-7000-8000-0000000c0011";
  const attr = (rows: Rows, id: string) => find(rows, "attribute", id) as unknown as Attribute;
  const undo = (rows: Rows, events: readonly ChangeEvent[], mode: "undo" | "redo" = "undo") => revertChangeGroup(makeCtx(), modeler, { events, rows }, mode);
  /** The seed with Sales Order.cust_ref, a foreign key of its own that is a primary key too, so it can be linked to. */
  const withForeignKey = (): Rows => {
    const rows = seed();
    rows.attribute.push(attribute(FK, { entity_id: ids.salesOrder, name: "cust_ref", data_type: "string", type_length: 20, is_foreign_key: true, is_pii: false }));
    return rows;
  };
  const link = (rows: Rows, id: string, to: string) =>
    ok(linkAsCopy(makeCtx(), modeler, { attribute: attr(rows, id), original: attr(rows, to), attributes: rows.attribute as Attribute[], entities: rows.entity }, { attributeId: id, expectedVersion: attr(rows, id).version, originalId: to, originalVersion: attr(rows, to).version }));

  it("a marking's undo gives back both flags, redo takes both", () => {
    const rows = seed();
    const { afterDo, afterUndo, undone } = doAndUndo(rows, (r) => ok(updateAttribute(ctx, modeler, { attribute: attr(r, ids.email), attributes: r.attribute as Attribute[] }, { attributeId: ids.email, expectedVersion: 1, isPrimaryKey: true })));
    expect(attr(afterDo, ids.email)).toMatchObject({ is_primary_key: true, is_nullable: false });
    expect(content(afterUndo)).toEqual(content(rows));
    const redone = undo(afterUndo, ok(undone).events, "redo");
    expect(content(apply(afterUndo, ok(redone)))).toEqual(content(afterDo));
  });

  it("«Turn off for all» comes back whole", () => {
    const rows = seed();
    rows.attribute = rows.attribute.map((a) => ({ ...a, is_nullable: true }));
    const { afterDo, afterUndo } = doAndUndo(rows, (r) => ok(turnOffCanBeEmpty(ctx, modeler, { attributes: r.attribute as Attribute[] }, { rows: [ids.customerId, ids.orderId].map((attributeId) => ({ attributeId, expectedVersion: 1 })) })));
    expect(afterDo.attribute.map((a) => a.is_nullable)).toEqual([false, true, false]);
    expect(content(afterUndo)).toEqual(content(rows));
  });

  it("a link's undo gives back the type and takes the link off; redo links again", () => {
    const rows = withForeignKey();
    const { afterDo, afterUndo, undone } = doAndUndo(rows, (r) => link(r, FK, ids.customerId));
    expect(attr(afterDo, FK)).toMatchObject({ copied_from_attribute_id: ids.customerId, data_type: "integer", type_length: null });
    expect(content(afterUndo)).toEqual(content(rows));
    expect(content(apply(afterUndo, ok(undo(afterUndo, ok(undone).events, "redo"))))).toEqual(content(afterDo));
  });

  it("refuses an undo and a redo that would close a circle", () => {
    // cust_ref follows customer_id, stops, and customer_id follows cust_ref: undoing the stop would close the circle
    const rows = withForeignKey();
    rows.attribute = rows.attribute.map((a) => (a.id === ids.customerId ? { ...a, is_foreign_key: true } : a));
    const linked = apply(rows, link(rows, FK, ids.customerId));
    const stop = ok(updateAttribute(ctx, modeler, { attribute: attr(linked, FK), attributes: linked.attribute as Attribute[] }, { attributeId: FK, expectedVersion: attr(linked, FK).version, stopFollowing: true }));
    const stopped = apply(linked, stop);
    const other = apply(stopped, link(stopped, ids.customerId, FK));
    const message = "Undoing this would make Sales Order.cust_ref a copy of itself.";
    expect(undo(other, stop.events)).toMatchObject({ ok: false, error: { code: "invalid", message } });
    // a link undone, then the other way round: its redo is refused too
    const first = link(rows, FK, ids.customerId);
    const undone = ok(undo(apply(rows, first), first.events));
    const back = apply(apply(rows, first), undone);
    expect(undo(apply(back, link(back, ids.customerId, FK)), undone.events, "redo")).toMatchObject({ ok: false, error: { code: "invalid", message: "Redoing this would make Sales Order.cust_ref a copy of itself." } });
  });
});
