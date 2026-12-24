// Undo and redo (slice 1b, AD-13): one change group is one step. Undo writes the group's before-images back as a new
// change group; redo is the undo of that undo. A step is refused when any of its rows has changed since (another
// person, or a later change): its content differs from what the step left, version and updated_* aside, so steps can
// be undone one after the other and a row changed and changed back counts as unchanged. The write itself still carries
// the row's current version (AD-12), so a change that arrives meanwhile is refused by the adapter. A step is also
// refused when reverting it would leave the model inconsistent: a live row whose parent is
// deleted, or a deleted row that live rows still point to. Permissions and the archive apply as to any write; the
// steps themselves come from the person's own history (`model/undo-history.ts`).
// A canvas's look and layer mode are outside undo (D-12, slice 2a): a later change of only `canvas.look` does not
// count as “changed afterwards”, and a canvas row that is written back keeps its current look.
// Slice 3a: labels, label links and notes are undo steps (Łukasz's step 0 answer 3); the pins that go with a deleted
// label come back when its deletion is undone. Slice 12a: pinning and unpinning a label are undo steps too (D-29).
// Slice 4a: requirements and requirement links are undo steps. Creating a requirement also raises the workspace's key
// counter; that write is never reverted (a key is not given out twice), and alone it is not an undo step. A step that
// would bring back a requirement whose key another live requirement uses by then is refused (Łukasz, step 0).
// Slice 7c: classifications and their links are undo steps; a link whose classification, table or column is deleted
// cannot come back alone (`PARENTS`).
// Slice 12a (D-65): a project's delete is one step; a revert never leaves the workspace without a live project, and a
// canvas does not come back as the live canvas of a deleted label.

import { buildWriteSet, fail, type CommandContext, type CommandResult, type Write } from "../changes";
import { domainError, type DomainError } from "../errors";
import { normClassification } from "../model/classifications";
import { entityWithoutStereotype } from "../model/stereotypes";
import { KIND_LABELS } from "../model/naming";
import { derivationIndex } from "../model/derivations";
import { followOriginals, leadsTo } from "../model/copies";
import { levelWritesRefusal } from "../model/levels";
import { keyTakenMessage, requirementKey, restoreKeyTakenMessage } from "../model/requirements";
import type { Uuid } from "../ids";
import { checkPermission, type WorkspaceAccess, type WorkspaceAction } from "../permissions";
import {
  LINK_TABLES,
  type Attribute,
  type AttributeInput,
  type ChangeEvent,
  type CoreTable,
  type Entity,
  type NamingRuleKind,
  type Stereotype,
  type LinkTable,
  type ModuleTable,
  type RowImage,
  type WritableRows,
} from "../types";

export const UNDO_REFUSED_MESSAGE = "This can't be undone because it was changed afterwards.";
export const REDO_REFUSED_MESSAGE = "This can't be redone because it was changed afterwards.";
export const NOT_UNDOABLE_MESSAGE = "This change can't be undone.";

/**
 * The tables in the undo history: the model, the layout and the working layer (slice 3a). Workspace settings and people
 * are outside it, as in the prototype, and so is a canvas's look (D-12).
 */
export const UNDOABLE_TABLES = [
  "project",
  "canvas",
  "project_canvas",
  "concept",
  "entity",
  "attribute",
  "attribute_input",
  "relationship",
  "source_system",
  "source_table",
  "source_column",
  "source_relationship",
  "source_relationship_column",
  "source_import",
  "source_change",
  "classification",
  "classification_link",
  "stereotype",
  // slice 63: a workspace's own rows, no parent (as `stereotype`)
  "naming_rule",
  "mapping",
  "mapping_input",
  "canvas_item",
  "frame",
  "label",
  "label_link",
  "project_pinned_label",
  "note",
  "requirement",
  "requirement_link",
] as const;
export type UndoableTable = (typeof UNDOABLE_TABLES)[number];

/** InfoMapper's tables outside the undo history: people, organizations, their licences, workspace settings. */
export const OUTSIDE_UNDO = [
  "app_user",
  "organization",
  "organization_member",
  "organization_access",
  "organization_licence",
  "workspace",
  "workspace_member",
  // slice 33: invitations and password reset links, people tables like the others (D-58: no undo step)
  "invitation",
  "password_reset",
  // slice 35 (D-87): baselines; taking, renaming and deleting one is never an undo step
  "baseline",
  // slice 64 (AD-51): a person's canvases hidden from their tabs, a view state (D-71's kind) and never an undo step
  "canvas_tab_hidden",
] as const;

// Every InfoMapper table is in the undo history or outside it, or the build fails (slice 15a): a table neither list
// names would make every change group that writes it silently not undoable (acceptance doc F5).
type Unclassified = Exclude<CoreTable, UndoableTable | (typeof OUTSIDE_UNDO)[number]>;
type ClassifiedTwice = Extract<UndoableTable, (typeof OUTSIDE_UNDO)[number]>;
export const CORE_TABLES_CLASSIFIED: [Unclassified | ClassifiedTwice] extends [never] ? true : Unclassified | ClassifiedTwice = true;

/** How undo treats a module's table (slice 15a, AD-33): registered by the module, joined in `src/compose/tables.ts`. */
export interface ModuleUndoTable {
  /** Columns that point to a parent row whose deletion the domain cascades; the parent may be any table. */
  parents: readonly (readonly [column: string, table: string])[];
  /** What the undo toast calls a row of it when it names the step ("Delete {noun}"). */
  noun: string;
  /** The action a person needs to write its row again (AD-05); `model.edit` when absent. */
  action?: (e: ChangeEvent) => WorkspaceAction;
  /** A column added after rows were recorded: the value an older image without it stands for (F6). */
  defaults?: Readonly<Record<string, unknown>>;
  /**
   * Rows of another module table that point to this one and take it along, whole, when the cascade deletes them because
   * their own parent in `via` went (slice 15c, Q-5): `[table, column pointing here, via]`. A row of that table deleted on
   * purpose (not by the cascade) leaves this one; its other rows then go with it by `parents`.
   */
  goesWhole?: readonly (readonly [table: string, column: string, via: string])[];
  /**
   * Columns that point to a row the row outlives (slice 18, F16): when a write deletes the row `column` points to (of
   * `table`), the module's own `rule` says how its row changes in the same change group, or `null` for not at all. The
   * row is never deleted for it. The rule may change any column, this one included. InfoCube: a lookup's relationship (an
   * approved lookup goes back to review, the id kept); since slice 19 an aggregate's base (cleared).
   */
  follows?: readonly ModuleFollow[];
  /**
   * The module's own check of a revert (slice 19, F6), beside InfoMapper's (`calculationCycle`): given the rows as the
   * revert leaves them and the rows it touched, a refusal's message, or null. Called when the revert touches this table.
   * InfoCube: no aggregate of itself, at any depth, and no aggregate of a deleted fact.
   */
  revertRefusal?: ModuleRevertRefusal;
  /**
   * Slice 42 (step 1's C2 a): `false`: its rows follow their parents in the cascade and come back with their revert, but a
   * change group that writes only such tables is no undo step (InfoCatalog's entries: no Undo in the catalog, A7.7).
   * Absent: every group that writes it is a step, as InfoMapper's tables.
   */
  ownSteps?: false;
}
/** A module's revert check: the rows after the revert by table and key, and the touched rows. */
export type ModuleRevertRefusal = (
  rows: ReadonlyMap<string, ReadonlyMap<string, Readonly<Record<string, unknown>>>>,
  touched: readonly { table: string; key: string }[],
) => string | null;
/** One `follows` entry: the column, the table it points to, and the module's pure rule. */
export type ModuleFollow = readonly [column: string, table: string, rule: (row: Readonly<Record<string, unknown>>) => Readonly<Record<string, unknown>> | null];
/** A module's table is in the undo history or outside it, as InfoMapper's are. */
export type ModuleTableClass = ModuleUndoTable | "outside undo";

/** The tables undo knows: InfoMapper's and the registered modules'. Made once by `undoTables`. */
export interface UndoTables {
  readonly undoable: readonly string[];
  /** The modules' tables among them, in registration order (slice 15a: their rows follow their parents' deletes). */
  readonly modules: readonly string[];
  readonly outside: ReadonlySet<string>;
  readonly parents: Readonly<Record<string, readonly (readonly [string, string])[]>>;
  readonly nouns: Readonly<Record<string, string>>;
  readonly actions: Readonly<Record<string, (e: ChangeEvent) => WorkspaceAction>>;
  readonly defaults: Readonly<Record<string, Readonly<Record<string, unknown>>>>;
  /** By module table: the rows that take it along whole (`ModuleUndoTable.goesWhole`, slice 15c). */
  readonly goesWhole: Readonly<Record<string, readonly (readonly [string, string, string])[]>>;
  /** By module table: the rows it outlives, with the module's rule (`ModuleUndoTable.follows`, slice 18). */
  readonly follows: Readonly<Record<string, readonly ModuleFollow[]>>;
  /** By module table: its revert check (`ModuleUndoTable.revertRefusal`, slice 19). */
  readonly revertRefusals: Readonly<Record<string, ModuleRevertRefusal>>;
  /** Slice 42: the module tables whose own writes are no undo step (`ModuleUndoTable.ownSteps`). */
  readonly noOwnSteps: ReadonlySet<string>;
}

/** The workspace's current rows of every undoable table, deleted rows included; a module's under its table's name. */
export type WorkspaceRows = { [T in UndoableTable]: readonly WritableRows[T][] } & { [T in ModuleTable]?: readonly WritableRows[T][] };

type AnyRow = RowImage;

/**
 * Columns added to InfoMapper's tables after rows were recorded, with the value an older change event's image without
 * them stands for (slice 15a, F6): such an image is compared and written back with it, not with null.
 */
const IMAGE_DEFAULTS: Partial<Record<UndoableTable, Readonly<Record<string, unknown>>>> = {
  entity: { model_level: "logical" },
  relationship: { from_role: null, to_role: null },
  // slice 18: an image written before calculations is an attribute that is not calculated
  attribute: { is_calculated: false, calc_rule: null },
};

/** Columns that point to a parent row whose deletion the domain cascades (data model, section 11). */
const PARENTS: Partial<Record<UndoableTable, readonly (readonly [string, UndoableTable])[]>> = {
  // slice 12a (F11): a label's delete turns only its live canvas into a normal one; a deleted one keeps the link
  canvas: [["live_label_id", "label"]],
  project_canvas: [["project_id", "project"], ["canvas_id", "canvas"]],
  entity: [["concept_id", "concept"]],
  // not `copied_from_attribute_id` (slice 10c, F9): a copy keeps a deleted original as its lost reference
  attribute: [["entity_id", "entity"]],
  // slice 18 (F9): an input row goes with the calculated attribute and with the input it reads
  attribute_input: [["attribute_id", "attribute"], ["input_attribute_id", "attribute"]],
  relationship: [["from_entity_id", "entity"], ["to_entity_id", "entity"]],
  source_table: [["source_system_id", "source_system"]],
  source_column: [["source_table_id", "source_table"]],
  source_relationship: [["source_table_id", "source_table"], ["to_source_table_id", "source_table"]],
  source_relationship_column: [["source_relationship_id", "source_relationship"], ["from_column_id", "source_column"], ["to_column_id", "source_column"]],
  source_import: [["source_system_id", "source_system"]],
  // slice 7b (F5): its table, column and mapping ids are only what it names; they stay when those are deleted
  source_change: [["source_system_id", "source_system"], ["source_import_id", "source_import"]],
  classification_link: [["classification_id", "classification"], ["source_table_id", "source_table"], ["source_column_id", "source_column"]],
  mapping: [["attribute_id", "attribute"]],
  mapping_input: [["mapping_id", "mapping"], ["source_column_id", "source_column"]],
  canvas_item: [["canvas_id", "canvas"], ["entity_id", "entity"], ["source_table_id", "source_table"], ["requirement_id", "requirement"], ["frame_id", "frame"]],
  frame: [["canvas_id", "canvas"], ["concept_id", "concept"], ["source_system_id", "source_system"]],
  label_link: [
    ["label_id", "label"],
    ["entity_id", "entity"],
    ["attribute_id", "attribute"],
    ["mapping_id", "mapping"],
    ["source_table_id", "source_table"],
    ["source_column_id", "source_column"],
  ],
  project_pinned_label: [["project_id", "project"], ["label_id", "label"]],
  note: [["canvas_id", "canvas"], ["pin_canvas_item_id", "canvas_item"], ["pin_frame_id", "frame"], ["frame_id", "frame"]],
  requirement: [["parent_id", "requirement"]],
  requirement_link: [
    ["requirement_id", "requirement"],
    ["entity_id", "entity"],
    ["attribute_id", "attribute"],
    ["mapping_id", "mapping"],
    ["source_table_id", "source_table"],
    ["source_column_id", "source_column"],
  ],
};

/**
 * InfoMapper's tables and the modules' given (slice 15a): every module table is in the undo history or outside it, with
 * its parents, noun, action and image defaults. A name InfoMapper already has is refused.
 */
export function undoTables(modules: Readonly<Partial<Record<ModuleTable, ModuleTableClass>>>): UndoTables {
  const undoable: string[] = [...UNDOABLE_TABLES];
  const outside = new Set<string>(OUTSIDE_UNDO);
  const registered: string[] = [];
  const parents: Record<string, readonly (readonly [string, string])[]> = { ...PARENTS };
  const nouns: Record<string, string> = {};
  const actions: Record<string, (e: ChangeEvent) => WorkspaceAction> = {};
  const defaults: Record<string, Readonly<Record<string, unknown>>> = { ...IMAGE_DEFAULTS };
  const goesWhole: Record<string, readonly (readonly [string, string, string])[]> = {};
  const follows: Record<string, readonly ModuleFollow[]> = {};
  const revertRefusals: Record<string, ModuleRevertRefusal> = {};
  const noOwnSteps = new Set<string>();
  for (const [table, spec] of Object.entries(modules) as [string, ModuleTableClass | undefined][]) {
    if (!spec) continue;
    if (undoable.includes(table) || outside.has(table)) throw new Error(`The table ${table} is InfoMapper's or registered twice.`);
    if (spec === "outside undo") {
      outside.add(table);
      continue;
    }
    undoable.push(table);
    registered.push(table);
    if (spec.parents.length) parents[table] = spec.parents;
    nouns[table] = spec.noun;
    if (spec.action) actions[table] = spec.action;
    if (spec.defaults) defaults[table] = spec.defaults;
    if (spec.goesWhole?.length) goesWhole[table] = spec.goesWhole;
    if (spec.follows?.length) follows[table] = spec.follows;
    if (spec.revertRefusal) revertRefusals[table] = spec.revertRefusal;
    if (spec.ownSteps === false) noOwnSteps.add(table);
  }
  return { undoable, outside, parents, nouns, actions, defaults, goesWhole, follows, revertRefusals, noOwnSteps, modules: registered };
}

/** InfoMapper's tables only: what undo knows without a module (tests, and InfoMapper with an empty registry). */
export const CORE_UNDO_TABLES = undoTables({});

const isLinkTable = (table: string): table is LinkTable => (LINK_TABLES as readonly string[]).includes(table);

/** Link tables have no id or version: the key is the pair, and a row is removed rather than soft-deleted. */
const keyOf = (table: string, row: AnyRow): string =>
  table === "project_canvas"
    ? `${String(row.project_id)}|${String(row.canvas_id)}`
    : table === "project_pinned_label"
      ? `${String(row.project_id)}|${String(row.label_id)}`
      : String(row.id);

const isLiveRow = (table: string, row: AnyRow | undefined): boolean =>
  !!row && (isLinkTable(table) || row.deleted_at === null);

/** A table's current rows in the workspace's rows (a module's may be absent: none yet). */
const rowsIn = (rows: WorkspaceRows, table: string): readonly AnyRow[] =>
  ((rows as unknown as Record<string, readonly AnyRow[] | undefined>)[table] ?? []);

const BOOKKEEPING = new Set(["version", "updated_at", "updated_by"]);

/** The workspace's requirement key counter going up with a new requirement (slice 4a): kept, never reverted. */
function isKeyCounter(e: ChangeEvent): boolean {
  if (e.object_type !== "workspace" || e.operation !== "update" || !e.before_image || !e.after_image) return false;
  const changed = Object.keys({ ...e.before_image, ...e.after_image }).filter((k) => !BOOKKEEPING.has(k) && !sameValue(e.before_image![k], e.after_image![k]));
  return changed.length > 0 && changed.every((k) => k === "requirement_key_next");
}

/**
 * A change group can be undone when every row it wrote is in the undo history's tables and no canvas look changed.
 * The requirement key counter alone is not an undo step.
 */
export function isUndoable(events: readonly ChangeEvent[], tables: UndoTables = CORE_UNDO_TABLES): boolean {
  const rows = events.filter((e) => !isKeyCounter(e));
  return (
    rows.length > 0 &&
    // slice 42 (C2 a): a group of only tables without steps of their own (InfoCatalog's entries) is none
    rows.some((e) => !tables.noOwnSteps.has(e.object_type)) &&
    rows.every(
      (e) =>
        isUndoableTable(tables, e.object_type) &&
        !(e.object_type === "canvas" && e.before_image && e.after_image && !sameValue(e.before_image.look, e.after_image.look)),
    )
  );
}

/**
 * Whether undo takes a table's rows. A table undo does not know at all is a mistake, not a step outside undo (slice
 * 15a): it would make every group that writes it silently not undoable, so it throws.
 */
function isUndoableTable(tables: UndoTables, table: string): boolean {
  if (tables.undoable.includes(table)) return true;
  if (tables.outside.has(table)) return false;
  throw new Error(`Undo does not know the table ${table}: register it (src/compose/tables.ts).`);
}
// slice 7a: approving clears an import's `review_reason`, so a reviewer's approval may change it too
const STATUS_COLUMNS = new Set(["status", "approved_by", "approved_at", "review_reason"]);
/** Slice 7b: settling a change writes only these; a mapping change settled so is a reviewer's answer to a review. */
const SETTLE_COLUMNS = new Set(["status", "resolution", "resolved_by", "resolved_at"]);
const MAPPING_CHANGE_KINDS = new Set(["type_conflict", "business_key_changed", "rule_updated"]);

/** Whether an update changed only status columns (a reviewer's approval). */
/** Whether an event changed only a status and its approval (a module's `action` reads it, slice 15c). */
export const statusOnlyEvent = (e: ChangeEvent): boolean => statusOnly(e);

function statusOnly(e: ChangeEvent, columns: ReadonlySet<string> = STATUS_COLUMNS): boolean {
  if (!e.before_image || !e.after_image) return false;
  const changed = Object.keys({ ...e.before_image, ...e.after_image }).filter((k) => !BOOKKEEPING.has(k) && !sameValue(e.before_image![k], e.after_image![k]));
  return changed.length > 0 && changed.every((k) => columns.has(k));
}

/**
 * The action a person needs to write this event's row again (AD-05); reviewers can only change a mapping's or a
 * requirement's status.
 */
function actionFor(e: ChangeEvent, tables: UndoTables): WorkspaceAction {
  const moduleAction = tables.actions[e.object_type];
  if (moduleAction) return moduleAction(e);
  switch (e.object_type) {
    case "mapping":
      return statusOnly(e) ? "mapping.set_status" : "model.edit";
    case "source_change":
      // a reviewer approves again or leaves a mapping in review (F22): settling a mapping change is theirs to undo
      return statusOnly(e, SETTLE_COLUMNS) && MAPPING_CHANGE_KINDS.has(String((e.after_image ?? e.before_image)?.kind)) ? "mapping.set_status" : "model.edit";

    case "requirement":
      return statusOnly(e) ? "requirement.set_status" : "requirement.edit";
    case "requirement_link":
      return "requirement.edit";
    case "canvas_item":
    case "frame":
      return "canvas.edit_items";
    case "project_canvas":
      return "canvas.edit_projects";
    case "project":
      // slice 12a (F12): a delete and its restore need the right to delete a project
      return e.operation === "create" ? "project.create" : e.operation === "delete" || e.operation === "restore" ? "project.delete" : "project.edit";
    case "label":
    case "label_link":
    case "project_pinned_label":
      return "label.edit";
    case "note":
      return "note.edit";
    case "canvas":
      return e.operation === "create" ? "canvas.create" : e.operation === "update" ? "canvas.rename" : "canvas.delete";
    default:
      return "model.edit";
  }
}

const refusal = (mode: "undo" | "redo"): DomainError =>
  domainError("conflict", mode === "undo" ? UNDO_REFUSED_MESSAGE : REDO_REFUSED_MESSAGE);

export interface RevertState {
  /** The events of the change group to revert, as recorded. */
  events: readonly ChangeEvent[];
  /** The workspace's current rows. */
  rows: WorkspaceRows;
}

/**
 * Reverts one change group of the acting person: `undo` for a step from the history, `redo` for the undo group of a
 * step that was undone. Returns the new change group; its id goes into the history.
 */
export function revertChangeGroup(
  ctx: CommandContext,
  access: WorkspaceAccess,
  state: RevertState,
  mode: "undo" | "redo",
  tables: UndoTables = CORE_UNDO_TABLES,
): CommandResult<{ changeGroupId: Uuid }> {
  const refused = () => refusal(mode);
  const events = state.events;
  const workspaceId = access.workspace.id;
  if (!isUndoable(events, tables) || events.some((e) => e.workspace_id !== workspaceId)) {
    return fail(domainError("invalid", NOT_UNDOABLE_MESSAGE));
  }
  if (events.some((e) => e.user_id !== ctx.actorId)) {
    return fail(domainError("forbidden", "You can only undo your own changes."));
  }
  for (const action of new Set(events.filter((e) => !isKeyCounter(e)).map((e) => actionFor(e, tables)))) {
    const denied = checkPermission(access, action);
    if (denied) return fail(denied);
  }

  // The rows as they are now, then as they will be after the revert.
  const now = new Map<string, Map<string, AnyRow>>();
  for (const table of tables.undoable) {
    const rows = rowsIn(state.rows, table).filter((r) => r.workspace_id === workspaceId);
    now.set(table, new Map(rows.map((r) => [keyOf(table, r), r])));
  }
  const after = new Map([...now].map(([t, rows]) => [t, new Map(rows)]));
  const touched: { table: string; key: string; wasLive: boolean }[] = [];
  const writes: Write[] = [];

  for (const e of [...events].reverse()) {
    if (isKeyCounter(e)) continue;
    const table = e.object_type;
    const defaults = tables.defaults[table] ?? {};
    const rows = after.get(table)!;
    const image = (e.after_image ?? e.before_image)!;
    const key = keyOf(table, image);
    const current = rows.get(key);
    touched.push({ table, key, wasLive: isLiveRow(table, now.get(table)!.get(key)) });

    if (isLinkTable(table)) {
      if (e.before_image && e.after_image) {
        // The link was changed in place (slice 16: a canvas's tab order), its key the same: it must still be as the
        // step left it, and gets its earlier columns back. A link has no version, so the store checks the whole row.
        if (!current || !sameValue(current, e.after_image)) return fail(refused());
        const row = structuredClone(e.before_image);
        writes.push({ kind: "update", table, before: current, row } as unknown as Write);
        rows.set(key, row);
      } else if (e.after_image) {
        // The link was added: it must still be there as it was, and goes again.
        if (!current || !sameValue(current, e.after_image)) return fail(refused());
        writes.push({ kind: "remove", table, before: current } as unknown as Write);
        rows.delete(key);
      } else {
        // The link was removed: it must still be absent, and comes back.
        if (current) return fail(refused());
        const row = structuredClone(e.before_image!);
        writes.push({ kind: "insert", table, row } as unknown as Write);
        rows.set(key, row);
      }
      continue;
    }

    if (!current || !e.after_image || !unchangedSince(table, current, e.after_image, defaults)) return fail(refused());
    const base = e.before_image ?? { ...current, deleted_at: ctx.now };
    // a column added to the table after the step was recorded is absent from the image: written as null (or as the
    // value such an image stands for, slice 15a: `model_level` logical), never left out of the row (slice 10c, F10)
    const added = Object.fromEntries(Object.keys(current).filter((k) => !(k in base)).map((k) => [k, k in defaults ? defaults[k] : null]));
    const row: AnyRow = { ...added, ...structuredClone(base), version: (current.version as number) + 1, updated_at: ctx.now, updated_by: ctx.actorId };
    if (table === "canvas") row.look = structuredClone(current.look);
    writes.push({ kind: "update", table, before: current, row } as unknown as Write);
    rows.set(key, row);
  }

  if (!consistent(after, touched, tables)) return fail(refused());
  const keyClash =
    requirementKeyClash(after, touched) ??
    classificationNameClash(after, touched) ??
    stereotypeNameClash(after, touched) ??
    stereotypeGone(after, touched) ??
    namingRuleClash(after, touched) ??
    calculationCycle(after, touched) ??
    copyCircle(after, touched, mode);
  if (keyClash) return fail(keyClash);
  // slice 19 (F6): each module's own check, for the tables the revert touched
  for (const table of new Set(touched.map((t) => t.table))) {
    const message = tables.revertRefusals[table]?.(after, touched);
    if (message) return fail(domainError("invalid", message));
  }
  // copies stay in step with their originals (slice 10c, F1): an undo or redo of a followed field, a paste or a
  // “Stop following” writes the copies that differ, in the same group; an original brought back writes none, as its
  // copies kept its values
  const followed = followOriginals(ctx, (state.rows.attribute as readonly Attribute[]).filter((a) => a.workspace_id === workspaceId), writes);
  // the level rules (slice 15a, C-7): while InfoCube is off no undo or redo brings back or adds a fact or dimension; the
  // step stays in the history, for when InfoCube is on again
  const levels = levelWritesRefusal(access.workspace, followed.writes);
  if (levels) return fail(levels);
  const writeSet = buildWriteSet(ctx, workspaceId, followed.writes);
  return { ok: true, value: { changeGroupId: writeSet.changeGroupId }, writeSet };
}

/**
 * Slice 63: a naming rule live after the revert while another live row has its kind (the rule was set again after it
 * was cleared, so the kind has a newer row): one live rule per kind (`naming_rule_kind_ux`).
 */
export const NAMING_RULE_CLASH = (kind: string) => `This can't be undone: the naming rule for ${kind} was set again meanwhile.`;
function namingRuleClash(rows: Map<string, Map<string, AnyRow>>, touched: readonly { table: string; key: string }[]): DomainError | null {
  const all = [...(rows.get("naming_rule")?.values() ?? [])];
  for (const { table, key } of touched) {
    if (table !== "naming_rule") continue;
    const row = rows.get("naming_rule")!.get(key);
    if (!row || row.deleted_at !== null) continue;
    if (all.some((o) => o.id !== row.id && o.deleted_at === null && o.workspace_id === row.workspace_id && o.kind === row.kind))
      return domainError("conflict", NAMING_RULE_CLASH(KIND_LABELS[row.kind as NamingRuleKind]?.toLowerCase() ?? String(row.kind)));
  }
  return null;
}

/**
 * Slice 24 (F2 ii): a stereotype live after the revert whose name another live one has, or whose name is, as D-78
 * compares, the code of another row (removed and deleted ones too, as `stereotypeNameTakenBy`).
 */
export const STEREOTYPE_NAME_CLASH = (name: string) => `This can't be undone: another stereotype is called ${name} now.`;
function stereotypeNameClash(rows: Map<string, Map<string, AnyRow>>, touched: readonly { table: string; key: string }[]): DomainError | null {
  const all = [...(rows.get("stereotype")?.values() ?? [])];
  for (const { table, key } of touched) {
    if (table !== "stereotype") continue;
    const row = rows.get("stereotype")!.get(key);
    if (!row || row.deleted_at !== null) continue;
    const clash = all.some(
      (o) => o.id !== row.id && ((o.deleted_at === null && o.name_key === row.name_key) || normClassification(String(o.code)) === row.name_key),
    );
    if (clash) return domainError("conflict", STEREOTYPE_NAME_CLASH(String(row.name)));
  }
  return null;
}

/**
 * Slice 24 (F2 i): a revert that leaves a live entity on a code with no live stereotype: an own one's add undone after an
 * entity chose it, an entity brought back after its stereotype was removed, an entity's choice redone after its
 * stereotype was removed. Entities name their stereotype by code, so `PARENTS` (ids) cannot see it.
 */
export const STEREOTYPE_GONE = (name: string) => `This can't be undone: the stereotype ${name} is no longer in the list.`;
function stereotypeGone(rows: Map<string, Map<string, AnyRow>>, touched: readonly { table: string; key: string }[]): DomainError | null {
  const stereotypes = [...(rows.get("stereotype")?.values() ?? [])] as unknown as Stereotype[];
  const touchedEntities = new Set(touched.filter((t) => t.table === "entity").map((t) => t.key));
  const removedCodes = new Set(
    touched.filter((t) => t.table === "stereotype").map((t) => rows.get("stereotype")!.get(t.key)).filter((r) => !!r && r.deleted_at !== null).map((r) => String(r!.code)),
  );
  if (!touchedEntities.size && !removedCodes.size) return null;
  const entities = [...(rows.get("entity")?.values() ?? [])] as unknown as Entity[];
  const gap = entityWithoutStereotype(entities, stereotypes, (e) => touchedEntities.has(e.id) || removedCodes.has(e.stereotype));
  if (!gap) return null;
  const row = stereotypes.find((s) => s.code === gap.stereotype);
  return domainError("conflict", STEREOTYPE_GONE(row?.name ?? gap.stereotype));
}

/** Slice 18 (F8): a revert that brings back a calculation input that closes a cycle (made by someone else meanwhile). */
export const calculationCycleMessage = (attribute: string) => `Undoing this would make ${attribute} calculated from itself.`;

function calculationCycle(rows: Map<string, Map<string, AnyRow>>, touched: readonly { table: string; key: string }[]): DomainError | null {
  const inputs = touched.filter((t) => t.table === "attribute_input").map((t) => rows.get("attribute_input")?.get(t.key)).filter((r): r is AnyRow => !!r && r.deleted_at == null);
  if (!inputs.length) return null;
  const attributes = [...(rows.get("attribute")?.values() ?? [])] as unknown as Attribute[];
  const index = derivationIndex(attributes, [...(rows.get("attribute_input")?.values() ?? [])] as unknown as AttributeInput[]);
  for (const i of inputs) {
    const attributeId = i.attribute_id as Uuid;
    if (index.reaches(i.input_attribute_id as Uuid, attributeId) || i.input_attribute_id === attributeId) {
      const name = (rows.get("attribute")?.get(attributeId)?.name as string | undefined) ?? "an attribute";
      return domainError("invalid", calculationCycleMessage(name));
    }
  }
  return null;
}

/** Slice 67 (D-T4): a revert that brings back a link that closes a circle of copies (another link was made meanwhile). */
export const copyCircleMessage = (attribute: string, mode: "undo" | "redo" = "undo") => `${mode === "undo" ? "Undoing" : "Redoing"} this would make ${attribute} a copy of itself.`;

function copyCircle(rows: Map<string, Map<string, AnyRow>>, touched: readonly { table: string; key: string }[], mode: "undo" | "redo"): DomainError | null {
  const attributes = rows.get("attribute") as unknown as Map<string, Attribute> | undefined;
  const live = (id: Uuid) => {
    const a = attributes?.get(id);
    return a?.deleted_at === null ? a : undefined;
  };
  for (const { table, key } of touched) {
    if (table !== "attribute") continue;
    const a = live(key);
    const original = a?.copied_from_attribute_id ? live(a.copied_from_attribute_id) : undefined;
    if (!a || !original || !leadsTo(original, a.id, live)) continue;
    const entity = rows.get("entity")?.get(a.entity_id)?.name as string | undefined;
    return domainError("invalid", copyCircleMessage(entity ? `${entity}.${a.name}` : a.name, mode));
  }
  return null;
}

/**
 * The row's content is what the step left (its after-image), version and updated_* aside, and for a canvas its look
 * (D-12). An undo before it only raised the version, so the next older step still matches.
 */
function unchangedSince(table: string, current: AnyRow, image: AnyRow, defaults: Readonly<Record<string, unknown>>): boolean {
  const keys = new Set([...Object.keys(current), ...Object.keys(image)]);
  // a column added to the table after the step was recorded is null on the row and absent from the image (slice 7a),
  // or has the value such an image stands for (slice 15a)
  const fromImage = (k: string) => (k in image ? image[k] : k in defaults ? defaults[k] : null);
  return [...keys].every((k) => BOOKKEEPING.has(k) || (table === "canvas" && k === "look") || sameValue(current[k] ?? null, fromImage(k) ?? null));
}

/**
 * After the revert: every touched live row has live parents; every touched row that stopped being live has no live
 * children; a card that comes back is not on its canvas twice; a canvas keeps at least one project and a project at
 * least one canvas (D-28); the workspace keeps at least one live project (slice 12a, F7).
 */
function consistent(
  rows: Map<string, Map<string, AnyRow>>,
  touched: readonly { table: string; key: string; wasLive: boolean }[],
  tables: UndoTables,
): boolean {
  const live = (table: string, id: unknown) => typeof id === "string" && isLiveRow(table, rows.get(table)?.get(id));
  // built once per revert (slice 7a: an import's undo touches tens of thousands of rows): the parents that have live
  // children, and the live cards per canvas and element
  let parentsWithChildren: Set<string> | null = null;
  const hasLiveChild = (table: string, key: string) => {
    if (!parentsWithChildren) {
      parentsWithChildren = new Set();
      for (const [childTable, refs] of Object.entries(tables.parents)) {
        for (const child of rows.get(childTable)!.values()) {
          if (!isLiveRow(childTable, child)) continue;
          for (const [column, parent] of refs) if (typeof child[column] === "string") parentsWithChildren.add(`${parent}|${child[column] as string}`);
        }
      }
    }
    return parentsWithChildren.has(`${table}|${key}`);
  };
  let cardsOn: Map<string, number> | null = null;
  const cardKey = (c: AnyRow) => `${String(c.canvas_id)}|${String(c.entity_id ?? "")}|${String(c.source_table_id ?? "")}`;
  const cardsAt = (c: AnyRow) => {
    if (!cardsOn) {
      cardsOn = new Map();
      for (const o of rows.get("canvas_item")!.values()) {
        if (o.deleted_at !== null || (o.entity_id === null && o.source_table_id === null)) continue;
        cardsOn.set(cardKey(o), (cardsOn.get(cardKey(o)) ?? 0) + 1);
      }
    }
    return cardsOn.get(cardKey(c)) ?? 0;
  };
  for (const { table, key, wasLive } of touched) {
    const row = rows.get(table)!.get(key);
    if (isLiveRow(table, row)) {
      for (const [column, parent] of tables.parents[table] ?? []) {
        if (row![column] !== null && !live(parent, row![column])) return false;
      }
      // a card that comes back must not be on its canvas twice (itself counted once)
      if (table === "canvas_item" && !wasLive && (row!.entity_id !== null || row!.source_table_id !== null) && cardsAt(row!) > 1) return false;
    } else if (wasLive) {
      if (table === "project" && ![...rows.get("project")!.values()].some((p) => p.deleted_at === null)) return false;
      if (table === "project_canvas") {
        const [projectId, canvasId] = key.split("|");
        const links = [...rows.get("project_canvas")!.values()];
        if (live("canvas", canvasId) && !links.some((l) => l.canvas_id === canvasId)) return false;
        if (live("project", projectId) && !links.some((l) => l.project_id === projectId)) return false;
        continue;
      }
      if (isLinkTable(table)) continue;
      if (hasLiveChild(table, key)) return false;
    }
  }
  return true;
}

/**
 * A requirement that is live after the revert and whose key, in any case, another live requirement has (Łukasz, step
 * 0): bringing back a deleted one, or giving one its old key back.
 */
function requirementKeyClash(rows: Map<string, Map<string, AnyRow>>, touched: readonly { table: string; key: string; wasLive: boolean }[]): DomainError | null {
  const requirements = [...rows.get("requirement")!.values()].filter((r) => r.deleted_at === null);
  for (const { table, key, wasLive } of touched) {
    if (table !== "requirement") continue;
    const row = rows.get("requirement")!.get(key);
    if (!row || row.deleted_at !== null) continue;
    const k = requirementKey(String(row.key));
    if (requirements.some((o) => o.id !== row.id && requirementKey(String(o.key)) === k)) {
      return domainError("conflict", wasLive ? keyTakenMessage(String(row.key)) : restoreKeyTakenMessage(String(row.key)));
    }
  }
  return null;
}

/**
 * Slice 7c: a classification live after the revert whose name another live one of its scope has (answer F10). Slice 23
 * (F4): or whose name is, as the import compares, the code of another one of its scope (removed ones too, as
 * `nameTakenBy`).
 */
export const CLASSIFICATION_NAME_CLASH = (name: string) => `This can't be undone: another classification is called ${name} now.`;
function classificationNameClash(rows: Map<string, Map<string, AnyRow>>, touched: readonly { table: string; key: string }[]): DomainError | null {
  const all = [...rows.get("classification")!.values()];
  const live = all.filter((r) => r.deleted_at === null);
  for (const { table, key } of touched) {
    if (table !== "classification") continue;
    const row = rows.get("classification")!.get(key);
    if (!row || row.deleted_at !== null) continue;
    if (live.some((o) => o.id !== row.id && o.scope === row.scope && o.name_key === row.name_key)) return domainError("conflict", CLASSIFICATION_NAME_CLASH(String(row.name)));
    if (all.some((o) => o.id !== row.id && o.scope === row.scope && typeof o.code === "string" && normClassification(o.code) === row.name_key)) {
      return domainError("conflict", CLASSIFICATION_NAME_CLASH(String(row.name)));
    }
  }
  return null;
}

function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => sameValue((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
}
