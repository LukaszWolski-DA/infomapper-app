// The local JSON-file adapter (AD-29): implements the repositories on .data/dev-db.json. Its reads are `localReads`
// (`./reads.ts`, slice 48), shared with the help's read-only example; the file, the undo history and the write are here.
// Development only. It enforces what the real database would: keys, unique indexes, foreign keys, CHECKs,
// plus version checks, and writes the rows and change events of one command together or not at all.

import type { Write, WriteSet } from "@/domain/changes";
import { accessChangedRefusal, type CheckedAccess } from "@/domain/commands/access-check";
import { countChecks, countRefusal } from "@/domain/commands/count-rules";
import { domainError, notFound, staleVersion, type DomainError } from "@/domain/errors";
import type { Uuid } from "@/domain/ids";
import { dropNextRedo, dropNextUndo, emptyHistory, historyKey, nextRedo, nextUndo, stateOfHistory, withChange, type UndoHistory } from "@/domain/model/undo-history";
import { agentWriteRefusal, assertAgentReadOn } from "../agent-read";
import type { ApplyOptions, ApplyResult, DataStore } from "../ports";
import { appendAgentCall, lastAgentCalls, localAgentReads } from "./agent-access";
import type { AgentAccessDb } from "./agent-tables";
import { localReads } from "./reads";
import { assertNotProduction, readBaselineContent, readDbCached, readDbStamped, writeDb } from "./file";
import type { CatalogEditorRow } from "@/domain/permissions";
import { snapshotWriteRefusal } from "@/domain/baseline/content";
import { CORE_SCHEMA, findViolation, keyOf, rowsOf, upgradeRows, type AnyRow, type DevDb, type IntegrityViolation, type LocalSchema, type StoreTable } from "./schema";

// Writes are serialised per file within this process.
const queues = new Map<string, Promise<unknown>>();
function serialise<T>(file: string, task: () => Promise<T>): Promise<T> {
  const previous = queues.get(file) ?? Promise.resolve();
  const next = previous.then(task, task);
  queues.set(file, next.catch(() => undefined));
  return next;
}

// Undo histories live in this process's memory (slice 1b), per data file, person and workspace. Kept on globalThis
// so a module reload in development does not empty them.
const histories: Map<string, UndoHistory> = ((globalThis as { __infomapperUndo?: Map<string, UndoHistory> }).__infomapperUndo ??= new Map());

/**
 * `schema`: the tables this store knows (slice 15a, AD-33). InfoMapper's alone by default; the application passes
 * `src/compose/tables.ts`'s, with the modules' tables. A write to a table it does not know is refused before anything is
 * written.
 */
export function createLocalDataStore(file: string, schema: LocalSchema = CORE_SCHEMA): DataStore {
  assertNotProduction();
  // slice 19 (F1): a module's older rows read in their current shape, before any read or check
  const load = async () => upgradeRows(await readDbCached(file), schema);

  /** The change groups in the workspace's log: a history step outside it belongs to data that was replaced. */
  const groupsOf = async (workspaceId: Uuid) =>
    new Set((await load()).change_event.filter((e) => e.workspace_id === workspaceId).map((e) => e.change_group_id));
  const withKnown = (h: UndoHistory, known: ReadonlySet<Uuid>): UndoHistory =>
    h.undo.every((s) => known.has(s.changeGroupId)) && h.redo.every((s) => known.has(s.changeGroupId))
      ? h
      : { undo: h.undo.filter((s) => known.has(s.changeGroupId)), redo: h.redo.filter((s) => known.has(s.changeGroupId)) };
  const current = async (workspaceId: Uuid, h: UndoHistory) => withKnown(h, await groupsOf(workspaceId));
  /** The person's history as it stands, without steps whose change group is gone. */
  const historyOf = async (workspaceId: Uuid, userId: Uuid) => {
    const key = `${file}|${historyKey(workspaceId, userId)}`;
    const fresh = await current(workspaceId, histories.get(key) ?? emptyHistory);
    histories.set(key, fresh);
    return fresh;
  };

  return {
    ...localReads(load, schema, (baselineId) => readBaselineContent(file, baselineId)),

    // slice 30 (Q4 (a)): in this process's memory; a step is recorded, undone or redone only with its write (`apply`)
    undoHistory: {
      state: async (workspaceId, userId) => stateOfHistory(await historyOf(workspaceId, userId)),
      next: async (workspaceId, userId, mode) => {
        const h = await historyOf(workspaceId, userId);
        return (mode === "undo" ? nextUndo(h) : nextRedo(h)) ?? null;
      },
      drop: async (workspaceId, userId, mode, changeGroupId) => {
        const h = await historyOf(workspaceId, userId);
        // synchronous from the read on, so no other request changes the history in between
        const top = mode === "undo" ? nextUndo(h) : nextRedo(h);
        if (top?.changeGroupId === changeGroupId) histories.set(`${file}|${historyKey(workspaceId, userId)}`, mode === "undo" ? dropNextUndo(h) : dropNextRedo(h));
      },
    },

    // slice 65: tokens and switches from the file, the calls into a file of their own beside it
    agentAccess: {
      ...localAgentReads(load),
      used: (tokenId, at) => serialise(file, () => markUsed(file, tokenId, at)),
      logCall: (call) => appendAgentCall(file, call),
      lastCalls: (workspaceId, limit) => lastAgentCalls(file, workspaceId, limit),
    },

    apply: (writeSet, options) => serialise(file, () => applyToFile(file, writeSet, schema, options)),
  };
}

/**
 * The write, from a read of the file to the file replaced (fix/write-after-reseed): when another process changed the file
 * between the two (the e2e reseed, a script, a hand edit), the write reads it again and is applied once more, so it is
 * checked against what is there now (a row changed meanwhile is a stale version) and the outside change is kept. A file
 * changed again during the second try is refused as a stale version.
 */
async function applyToFile(file: string, writeSet: WriteSet, schema: LocalSchema, options: ApplyOptions = {}): Promise<ApplyResult> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const result = await applyOnce(file, writeSet, schema, options);
    if (result !== "changed") return result;
  }
  return { ok: false, error: staleVersion() };
}

/** Sets a token's `last_used_at` (slice 65). Bookkeeping: a file changed meanwhile by another process is left as it is. */
async function markUsed(file: string, tokenId: Uuid, at: string): Promise<void> {
  assertAgentReadOn();
  const { db, stamp } = await readDbStamped(file);
  const tokens = (db as Readonly<DevDb & Partial<AgentAccessDb>>).access_token ?? [];
  if (!tokens.some((t) => t.id === tokenId && (t.last_used_at === null || t.last_used_at < at))) return;
  await writeDb(file, { ...db, access_token: tokens.map((t) => (t.id === tokenId ? { ...t, last_used_at: at } : t)) } as DevDb, { ifUnchanged: stamp });
}

async function applyOnce(file: string, writeSet: WriteSet, schema: LocalSchema, options: ApplyOptions): Promise<ApplyResult | "changed"> {
  const off = agentWriteRefusal(writeSet.writes);
  if (off) return { ok: false, error: off };
  const read = await readDbStamped(file);
  // Copy on write (slice 7a): the cached file is frozen, so only the tables this write touches get new arrays; their
  // written rows are new objects, every other row is shared with the cache.
  const current = upgradeRows(read.db, schema);
  // slice 30 (B3, L1): the access the command checked, read again before the rows
  if (options.access) {
    const changed = accessChangedRefusal(options.access, accessNow(current, options.access, schema));
    if (changed) return { ok: false, error: changed };
  }
  const next = { ...current } as DevDb;
  const touched = new Set<StoreTable>(writeSet.writes.map((w) => w.table));
  // slice 15a: a table this store does not know is refused before anything is written, never skipped
  const unknown = [...touched].find((t) => !schema.rules[t]);
  if (unknown) return { ok: false, error: domainError("invalid", `The store does not know the table ${unknown}.`) };
  // slice 35 (F2): a baseline's content is written by its insert only
  const rewrite = snapshotWriteRefusal(writeSet.writes);
  if (rewrite) return { ok: false, error: domainError("invalid", rewrite) };
  const rowsOfNext = next as unknown as Record<StoreTable, unknown[]>;
  // a module's table may not be in the file yet: its first write starts it
  for (const table of touched) rowsOfNext[table] = [...((current as unknown as Record<string, readonly unknown[] | undefined>)[table] ?? [])];
  const index = new KeyIndex(next, schema);
  for (const write of writeSet.writes) {
    const error = applyWrite(next, index, write, schema);
    if (error) return { ok: false, error };
  }
  next.change_event = [...current.change_event, ...structuredClone(writeSet.events)];
  // The count rules (slice 30, F5, F6; the last owner since slice 8, the last project since 12a, InfoCube off since 15a):
  // what the command counted from the rows it read is counted again here, inside the serialised write, on the state
  // after it. One rule with the Postgres adapter (`countRefusal`).
  const counted = countRefusal(next, countChecks(writeSet.writes));
  if (counted) return { ok: false, error: counted };
  // only what this write can have broken: the touched tables and the new change events
  const violation = findViolation(next, { tables: touched, newEvents: writeSet.events.length }, schema);
  if (violation) return { ok: false, error: violationError(violation) };
  if (!(await writeDb(file, next, { ifUnchanged: read.stamp }))) return "changed";
  // slice 30 (F4): the history with its write, in the same serialised step
  if (options.history) {
    const workspaceId = writeSet.events[0]?.workspace_id;
    if (workspaceId) {
      const key = `${file}|${historyKey(workspaceId, options.history.userId)}`;
      const known = new Set(next.change_event.filter((e) => e.workspace_id === workspaceId).map((e) => e.change_group_id));
      const h = histories.get(key) ?? emptyHistory;
      const kept = { undo: h.undo.filter((s) => known.has(s.changeGroupId)), redo: h.redo.filter((s) => known.has(s.changeGroupId)) };
      histories.set(key, withChange(kept, options.history, writeSet));
    }
  }
  return { ok: true };
}

/** The actor's access as the file holds it now, for the parts the command read. */
function accessNow(db: DevDb, checked: CheckedAccess, schema: LocalSchema) {
  // slice 44: the catalog editors' table the composition root names (none: no one is an editor)
  const editors = schema.catalogEditors ? (rowsOf(db, schema.catalogEditors as StoreTable) as unknown as CatalogEditorRow[]) : [];
  const ws = checked.workspace ? db.workspace.find((w) => w.id === checked.workspace!.id && w.deleted_at === null) : undefined;
  return {
    ...(checked.workspace
      ? {
          workspace: ws
            ? { archived: ws.archived_at !== null, role: db.workspace_member.find((m) => m.workspace_id === ws.id && m.user_id === checked.userId)?.role ?? null }
            : null,
        }
      : {}),
    ...(checked.organization
      ? { organization: { role: db.organization_member.find((m) => m.organization_id === checked.organization!.id && m.user_id === checked.userId)?.role ?? null } }
      : {}),
    ...(checked.catalogEditor
      ? { catalogEditor: { held: editors.some((e) => e.organization_id === checked.catalogEditor!.organizationId && e.user_id === checked.userId && e.deleted_at === null) } }
      : {}),
  };
}

/**
 * Where each row of a table is, by key, built the first time a write touches the table (slice 7a: an import writes tens
 * of thousands of rows; searching the table for each one was quadratic).
 */
class KeyIndex {
  private readonly tables = new Map<StoreTable, Map<string, number>>();
  constructor(
    private readonly db: DevDb,
    private readonly schema: LocalSchema,
  ) {}
  of(table: StoreTable): Map<string, number> {
    let index = this.tables.get(table);
    if (!index) {
      index = new Map(rowsOf(this.db, table).map((r, i) => [keyOf(table, r, this.schema), i]));
      this.tables.set(table, index);
    }
    return index;
  }
  /** After a row was removed from the middle: positions shift, so the table is indexed again on its next use. */
  drop(table: StoreTable): void {
    this.tables.delete(table);
  }
}

function applyWrite(db: DevDb, keys: KeyIndex, write: Write, schema: LocalSchema): DomainError | null {
  const table: StoreTable = write.table;
  const rows = rowsOf(db, table);
  const positions = keys.of(table);

  if (write.kind === "insert") {
    const row = write.row as unknown as AnyRow;
    const key = keyOf(table, row, schema);
    if (positions.has(key)) return domainError("conflict", "This already exists.");
    positions.set(key, rows.length);
    rows.push(structuredClone(row));
    return null;
  }

  const before = write.before as unknown as AnyRow;
  const key = keyOf(table, before, schema);
  const index = positions.get(key);
  if (index === undefined) return notFound("record");
  const stored = rows[index]!;

  if (write.kind === "remove") {
    rows.splice(index, 1);
    keys.drop(table);
    return null;
  }

  const row = write.row as unknown as AnyRow;
  if (keyOf(table, row, schema) !== key) return domainError("invalid", "The key of a row cannot change.");
  if ("version" in before) {
    if (stored.version !== before.version) return staleVersion();
    if (row.version !== (before.version as number) + 1) return domainError("invalid", "The new version must be the read version + 1.");
  } else if (JSON.stringify(stored) !== JSON.stringify(before)) {
    return staleVersion();
  }
  rows[index] = structuredClone(row);
  return null;
}

function violationError(v: IntegrityViolation): DomainError {
  switch (v.kind) {
    case "duplicate_key":
    case "unique":
      return domainError("conflict", `This already exists (${v.table}: ${v.detail}).`);
    case "foreign_key":
      return domainError("not_found", `This refers to something that does not exist (${v.table}: ${v.detail}).`);
    case "check":
      return domainError("invalid", `A data rule was broken (${v.detail}).`);
    case "unknown_table":
      return domainError("invalid", `The store does not know the table ${v.table}.`);
  }
}
