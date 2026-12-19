// Reading and writing the local JSON file (AD-29). Development only.

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { uuidv7 } from "@/domain/ids";
import { builtinText, CLASSIFICATION_CODES, isBuiltin, type ClassificationCode } from "@/domain/model/classifications";
import { deriveSourceChanges } from "@/domain/source-changes/derive";
import type { ChangeEvent } from "@/domain/types";
import { assertLocalMode } from "../mode";
import { isLocalModeAllowed } from "./measure-mode";
import { DEMO_PASSWORD_HASH } from "./demo-password";
import { DEV_DB_FORMAT, type DevDb } from "./schema";
import { upgradeReportText, upgradeTo8, type Upgrade8Report } from "./upgrade-8";
import { upgradeTo16 } from "./upgrade-16";

/** Where the file lives: INFOMAPPER_DEV_DB if set (tests), else .data/dev-db.json in the project. */
export function devDbPath(): string {
  // Development only (AD-29): keep the production build from tracing the whole project because of this path.
  return path.resolve(/*turbopackIgnore: true*/ process.env.INFOMAPPER_DEV_DB ?? path.join(process.cwd(), ".data", "dev-db.json"));
}

export class ProductionRefusedError extends Error {
  constructor() {
    super(
      "The local data adapter is for development only and refuses to run with NODE_ENV=production (AD-29), except in the measurement-only build started with INFOMAPPER_MEASURE=1 (AD-31).",
    );
    this.name = "ProductionRefusedError";
  }
}

export class NoDevDataError extends Error {
  constructor(file: string) {
    super(`No local data at ${file}. Run "npm run seed" first.`);
    this.name = "NoDevDataError";
  }
}

/** Refuses a production build (AD-29) and, since slice 29 (Q4), a server on Postgres: no JSON file is read or written. */
export function assertNotProduction(): void {
  if (!isLocalModeAllowed()) throw new ProductionRefusedError();
  assertLocalMode("The local data file");
}

/** The refusal of a file a newer branch wrote (slice 15a): nothing is read or written. */
export const newerFormatMessage = (file: string, format: number): string =>
  `${file} has format ${format}, newer than this branch's ${DEV_DB_FORMAT}: a newer branch wrote it. Nothing was changed. ` +
  "Switch back to that branch, or restore a backup of the file from .data/backups/ that has this branch's format.";

export async function readDb(file: string): Promise<DevDb> {
  assertNotProduction();
  let text: string;
  try {
    text = await withRetry(() => readFile(file, "utf8"));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") throw new NoDevDataError(file);
    throw e;
  }
  const db = JSON.parse(text) as DevDb;
  // slice 35 (F7): a file without baselines has none; no format step, so an older file is not written back for it
  (db as Partial<DevDb>).baseline ??= [];
  // slice 39: a workspace without InfoCatalog's switch has it off; no format step, so an older file is not written back for it
  for (const w of db.workspace ?? []) (w as Partial<typeof w>).catalog_shown ??= false;
  // slice 35: a content written into the data file itself (a test's file, a hand-made one) goes to its own file first;
  // the rows never carry it, and the next write of the data file leaves it out
  if (db.baseline.some((b) => (b as { snapshot?: unknown }).snapshot !== undefined)) db.baseline = (await writeBaselineContents(file, db)).baseline;
  const was = db.format as number;
  const now = new Date().toISOString();
  const { report, passwordsGiven, ownStereotypes } = upgradeDb(db, now, () => uuidv7());
  // a newer branch wrote the file (slice 15a): it may hold someone's own model, so the way back is that branch or a
  // backup, never a reset, which would replace it with the demo data
  if (typeof db.format === "number" && db.format > DEV_DB_FORMAT) throw new Error(newerFormatMessage(file, db.format));
  if (db.format !== DEV_DB_FORMAT) {
    throw new Error(`${file} has format ${String(db.format)}, expected ${DEV_DB_FORMAT}. Run "npm run reset-dev-data".`);
  }
  // the derived changes and the classifications get their ids once (slices 7b, 7c): written back at once, so every
  // later read sees the same rows
  if (was >= 2 && was < DEV_DB_FORMAT) await writeDb(file, db);
  if (report) {
    // slice 7c (Q4): the moved comments' columns in a file beside the data, one line in the server's log
    const out = path.join(path.dirname(file), `upgrade-8-${path.basename(file, ".json")}.txt`);
    await writeFile(out, upgradeReportText(report, now), "utf8");
    console.log(`Slice 7c upgrade: moved ${report.moved.length} hand-typed column comments into notes; see ${path.relative(process.cwd(), out)}`);
  }
  // slice 8 (item 18, F18): one line, no password and no hash
  if (passwordsGiven > 0) console.log(`Slice 8 upgrade: ${passwordsGiven} organization${passwordsGiven === 1 ? "" : "s"} got the development password (see README).`);
  // slice 24 (F19): one line, codes not named
  if (ownStereotypes > 0) console.log(`Slice 24 upgrade: ${ownStereotypes} entity stereotype code${ownStereotypes === 1 ? "" : "s"} outside the five built-in ones became own stereotypes.`);
  return db;
}

/**
 * Upgrades an older file in place. Formats 2 (before frames), 3 (before labels and notes) and 4 (before requirements)
 * differ only by the missing tables; 5 (before source imports) and 6 (before changes to resolve) also by the new columns,
 * null (false, 0) on every row. From 6, the open changes slice 7a's imports leave are derived (slice 7b, P2, F1): one
 * change group per workspace, each event signed by the person who ran the import; no undo step. From 7, the
 * classifications and notes (slice 7c, `upgrade-8.ts`); its report comes back for the caller to write. From 8, every
 * organization without a password gets the development password `demo-pass` (slice 8, F7: the seed's precomputed hash;
 * F18: no change events); the count comes back for the caller's log line. From 9, every attribute gets
 * `copied_from_attribute_id` null (slice 10c, F11: no change events, no log line). From 10, entities and attributes
 * get `alias` null and canvases and canvas items `entity_names` and `attribute_names` null (slice 11; no change
 * events, no log line). From 11, every entity gets `model_level` logical, every workspace `infocube` false, and the
 * file an empty `organization_licence` (slice 15a; no change events, no log line). From 12, every relationship gets
 * `from_role` and `to_role` null (slice 15b; no change events, no log line). From 13, every attribute gets
 * `is_calculated` false and `calc_rule` null, and the file an empty `attribute_input` (slice 18, Q2; no change events, no
 * log line). From 14, every built-in classification without a definition gets its definition in its workspace's
 * documentation language, own ones and every other row `definition` null, and every workspace `naming_conventions`
 * null; names are kept (slice 23, F2, F15; no change events, no log line). From 15, the stereotypes (slice 24,
 * `upgrade-16.ts`). From 16, every workspace gets `infodoc` false (slice 25, F4; no change events, no log line). From 17,
 * the empty `invitation` and `password_reset` (slice 33). From 18, the empty `naming_rule` (slice 63; no change events, no
 * log line). From 19, the empty `canvas_tab_hidden` (slice 64; no change events, no log line).
 */
export function upgradeDb(db: DevDb, now: string, newId: () => string): { report: Upgrade8Report | null; passwordsGiven: number; ownStereotypes: number } {
  let report: Upgrade8Report | null = null;
  if ((db.format as number) === 2) Object.assign(db, { format: 3, frame: [] });
  if ((db.format as number) === 3) Object.assign(db, { format: 4, label: [], label_link: [], project_pinned_label: [], note: [] });
  if ((db.format as number) === 4) Object.assign(db, { format: 5, requirement: [], requirement_link: [] });
  if ((db.format as number) === 5) {
    Object.assign(db, { format: 6, source_relationship: [], source_relationship_column: [], source_import: [] });
    for (const t of db.source_table) Object.assign(t, { file_format: t.file_format ?? null, missing_since: t.missing_since ?? null });
    for (const c of db.source_column) c.missing_since ??= null;
    for (const m of db.mapping) m.review_reason ??= null;
  }
  if ((db.format as number) === 6) {
    for (const t of db.source_table) t.retired_since ??= null;
    for (const c of db.source_column) Object.assign(c, { retired_since: c.retired_since ?? null, not_needed: c.not_needed ?? false });
    for (const i of db.source_import) Object.assign(i, { changes_raised: i.changes_raised ?? 0, changes_high: i.changes_high ?? 0 });
    const derived = deriveSourceChanges(
      {
        systems: db.source_system,
        tables: db.source_table,
        columns: db.source_column,
        imports: db.source_import,
        mappings: db.mapping,
        mappingInputs: db.mapping_input,
        attributes: db.attribute,
        entities: db.entity,
        events: db.change_event,
      },
      newId,
    );
    const groups = new Map<string, string>();
    const events: ChangeEvent[] = derived.map((c) => ({
      id: newId(),
      workspace_id: c.workspace_id,
      change_group_id: groups.get(c.workspace_id) ?? groups.set(c.workspace_id, newId()).get(c.workspace_id)!,
      occurred_at: now,
      user_id: c.created_by,
      object_type: "source_change",
      object_id: c.id,
      operation: "create",
      before_image: null,
      after_image: structuredClone(c) as unknown as ChangeEvent["after_image"],
      context_label_id: null,
    }));
    Object.assign(db, { format: 7, source_change: derived, change_event: [...db.change_event, ...events] });
  }
  if ((db.format as number) === 7) {
    report = upgradeTo8(db, now, newId);
    Object.assign(db, { format: 8 });
  }
  let passwordsGiven = 0;
  if ((db.format as number) === 8) {
    const access = (db as Partial<DevDb>).organization_access ?? [];
    const has = new Set(access.map((a) => a.organization_id));
    for (const o of db.organization) {
      if (has.has(o.id)) continue;
      // signed by the organization's creator, as every audit column of the demo data
      access.push({ organization_id: o.id, access_hash: DEMO_PASSWORD_HASH, changed_at: now, changed_by: o.created_by, version: 1 });
      passwordsGiven++;
    }
    Object.assign(db, { format: 9, organization_access: access });
  }
  if ((db.format as number) === 9) {
    for (const a of db.attribute) a.copied_from_attribute_id ??= null;
    Object.assign(db, { format: 10 });
  }
  // slice 11: aliases and the canvases' names, all null (a canvas shows names, a card follows its canvas)
  if ((db.format as number) === 10) {
    for (const e of db.entity) e.alias ??= null;
    for (const a of db.attribute) a.alias ??= null;
    for (const c of db.canvas) Object.assign(c, { entity_names: c.entity_names ?? null, attribute_names: c.attribute_names ?? null });
    for (const i of db.canvas_item) Object.assign(i, { entity_names: i.entity_names ?? null, attribute_names: i.attribute_names ?? null });
    Object.assign(db, { format: 11 });
  }
  // slice 15a: every entity logical, every workspace's InfoCube off, no licences (C-3, C-7; no change events, no log line)
  if ((db.format as number) === 11) {
    for (const e of db.entity) e.model_level ??= "logical";
    for (const w of db.workspace) w.infocube ??= false;
    Object.assign(db, { format: 12, organization_licence: (db as Partial<DevDb>).organization_licence ?? [] });
  }
  // slice 15b: every relationship's two roles null (RP-A; no change events, no log line)
  if ((db.format as number) === 12) {
    for (const r of db.relationship) Object.assign(r, { from_role: r.from_role ?? null, to_role: r.to_role ?? null });
    Object.assign(db, { format: 13 });
  }
  // slice 18: no attribute is calculated yet, and there are no inputs (Q2; no change events, no log line)
  if ((db.format as number) === 13) {
    for (const a of db.attribute) Object.assign(a, { is_calculated: a.is_calculated ?? false, calc_rule: a.calc_rule ?? null });
    Object.assign(db, { format: 14, attribute_input: (db as Partial<DevDb>).attribute_input ?? [] });
  }
  // slice 23: the built-in classifications' definitions in their workspace's language, names kept (F2; no change events,
  // no log line); own ones none; no naming conventions yet
  if ((db.format as number) === 14) {
    const language = new Map(db.workspace.map((w) => [w.id, w.doc_language]));
    for (const c of db.classification) {
      const code = isBuiltin(c) && c.code !== null && (CLASSIFICATION_CODES as readonly string[]).includes(c.code) ? (c.code as ClassificationCode) : null;
      c.definition ??= code ? builtinText(code, language.get(c.workspace_id) ?? "en").definition : null;
    }
    for (const w of db.workspace) w.naming_conventions ??= null;
    Object.assign(db, { format: 15 });
  }
  // slice 24 (F18, F19): every workspace's five built-in stereotypes, English names, definitions in its language; an own
  // one for any other code an entity has (no change events; one log line for those)
  let ownStereotypes = 0;
  if ((db.format as number) === 15) {
    ownStereotypes = upgradeTo16(db, now, newId);
    Object.assign(db, { format: 16 });
  }
  // slice 25 (F4): every workspace's InfoDocumenter off (no change events, no log line)
  if ((db.format as number) === 16) {
    for (const w of db.workspace) w.infodoc ??= false;
    Object.assign(db, { format: 17 });
  }
  // slice 33 (AD-40): the two people tables, empty (no change events, no log line)
  if ((db.format as number) === 17) {
    const tables = db as Partial<DevDb>;
    Object.assign(db, { invitation: tables.invitation ?? [], password_reset: tables.password_reset ?? [], format: 18 });
  }
  // slice 63: the naming rules, empty (no change events, no log line)
  if ((db.format as number) === 18) {
    Object.assign(db, { naming_rule: (db as Partial<DevDb>).naming_rule ?? [], format: 19 });
  }
  // slice 64: a person's canvases hidden from their tabs, empty (no change events, no log line)
  if ((db.format as number) === 19) {
    Object.assign(db, { canvas_tab_hidden: (db as Partial<DevDb>).canvas_tab_hidden ?? [], format: DEV_DB_FORMAT });
  }
  return { report, passwordsGiven, ownStereotypes };
}


// The last read of each file, kept until the file changes on disk (S1A-14: reading and parsing the whole file on
// every repository call took about half of the canvas page's server time). Frozen, so a caller cannot change it.
export type Stamp = { mtimeMs: number; size: number; ino: number };
const cache = new Map<string, { stamp: Stamp; db: Readonly<DevDb> }>();

async function stampOf(file: string): Promise<Stamp | null> {
  try {
    const s = await withRetry(() => stat(file));
    return { mtimeMs: s.mtimeMs, size: s.size, ino: s.ino };
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}

const sameStamp = (a: Stamp, b: Stamp) => a.mtimeMs === b.mtimeMs && a.size === b.size && a.ino === b.ino;

/**
 * Like readDb, but re-reads the file only when it has changed since the last read (another process, such as the
 * seed scripts or the e2e reset, may write it). The result is shared and deeply frozen: clone it before changing it.
 */
export async function readDbCached(file: string): Promise<Readonly<DevDb>> {
  return (await readDbStamped(file)).db;
}

/**
 * readDbCached with the stamp of the file it read, for a write that replaces the file only if nothing changed it
 * since (`writeDb`'s `ifUnchanged`, fix/write-after-reseed). `null` when the file changed while it was read, so the
 * read cannot be told apart from the change: such a write reads again.
 */
export async function readDbStamped(file: string): Promise<{ db: Readonly<DevDb>; stamp: Stamp | null }> {
  assertNotProduction();
  const stamp = await stampOf(file);
  if (!stamp) {
    cache.delete(file);
    throw new NoDevDataError(file);
  }
  const hit = cache.get(file);
  if (hit && sameStamp(hit.stamp, stamp)) return { db: hit.db, stamp };
  const db = deepFreeze(await readDb(file));
  // Keep it only if the file did not change while it was read.
  const after = await stampOf(file);
  if (after && sameStamp(after, stamp)) {
    cache.set(file, { stamp, db });
    return { db, stamp };
  }
  cache.delete(file);
  return { db, stamp: null };
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const v of Object.values(value)) deepFreeze(v);
  }
  return value;
}

/**
 * Writes the whole file atomically: a temp file next to it, then a rename over the old one.
 *
 * `ifUnchanged` (fix/write-after-reseed): the stamp of the read this file was built from. Just before the rename the
 * file's stamp is compared with it; when another process (the e2e reseed, a script, a hand edit) changed the file since,
 * nothing is replaced and the answer is `false`, so the caller reads again. Without it the file is replaced as it is
 * (the seed and reset scripts). Between the comparison and the rename a window of microseconds stays open: closing it
 * needs a lock file shared by every writer (docs/known-limitations.md).
 */
export async function writeDb(file: string, db: DevDb, options?: { ifUnchanged: Stamp | null }): Promise<boolean> {
  assertNotProduction();
  await mkdir(path.dirname(file), { recursive: true });
  // slice 35: a new baseline's content into its own file first, the row without it into the data file
  db = await writeBaselineContents(file, db);
  const temp = `${file}.${randomUUID()}.tmp`;
  // compact (slice 7a): after large imports the file is many MB, and indenting doubled its size and its writing time
  await writeFile(temp, JSON.stringify(db) + "\n", "utf8");
  // The temp file's stamp is the file's once renamed (a rename keeps its inode and times): the cache takes it, so a
  // change by another process right after the rename is never cached as this write's.
  let stamp: Stamp | null;
  try {
    stamp = await stampOf(temp);
    if (options) {
      const now = await stampOf(file);
      if (!options.ifUnchanged || !now || !sameStamp(now, options.ifUnchanged)) {
        await rm(temp, { force: true });
        cache.delete(file);
        return false;
      }
    }
    await withRetry(() => rename(temp, file));
  } catch (e) {
    await rm(temp, { force: true });
    throw e;
  }
  // The file now holds what this process wrote: keep it, so the next read does not parse it again (slice 7a: after a
  // large import the file is tens of MB). Frozen, as every cached read; the caller hands over `db`.
  if (stamp) cache.set(file, { stamp, db: deepFreeze(db) });
  else cache.delete(file);
  return true;
}

// On Windows a rename or read can fail briefly while another process has the file open.
async function withRetry<T>(op: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await op();
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code;
      if (attempt >= 10 || (code !== "EPERM" && code !== "EBUSY" && code !== "EACCES")) throw e;
      await new Promise((r) => setTimeout(r, 20 * (attempt + 1)));
    }
  }
}

export async function removeDb(file: string): Promise<void> {
  assertNotProduction();
  cache.delete(file);
  await rm(file, { force: true });
  await removeBaselineFolder(file);
}

// ---- Baselines' contents (slice 35, the design of 11 November 2026, step 1's Q4) ----
//
// Each baseline's content is a file of its own in a folder beside the data file (`.data/dev-db.baselines/<id>.json` for
// `.data/dev-db.json`), written before its row; the data file holds the row without it, so a write of the data file never
// rewrites a baseline's content and a list never reads one. A content file is never changed or removed (a baseline is
// soft-deleted); a reset or a removal of the data file empties the folder.

/** The folder of a data file's baselines' contents. */
export const baselineFolder = (file: string): string => path.join(path.dirname(file), `${path.basename(file, ".json")}.baselines`);

const baselineFile = (file: string, id: string): string => {
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new Error(`Not a baseline id: ${id}`);
  return path.join(baselineFolder(file), `${id}.json`);
};

/**
 * The data with every baseline row that carries its content (a new one, the seed's) written to its file and stored
 * without it. The same object when no row carries one.
 */
async function writeBaselineContents(file: string, db: DevDb): Promise<DevDb> {
  const rows = (db.baseline ?? []) as (DevDb["baseline"][number] & { snapshot?: unknown })[];
  if (!rows.some((r) => r.snapshot !== undefined)) return db;
  await mkdir(baselineFolder(file), { recursive: true });
  for (const r of rows) {
    if (r.snapshot === undefined) continue;
    const target = baselineFile(file, r.id);
    const temp = `${target}.${randomUUID()}.tmp`;
    await writeFile(temp, JSON.stringify(r.snapshot) + "\n", "utf8");
    await withRetry(() => rename(temp, target));
  }
  return { ...db, baseline: rows.map((r) => (r.snapshot === undefined ? r : Object.fromEntries(Object.entries(r).filter(([k]) => k !== "snapshot")) as DevDb["baseline"][number])) };
}

/** A baseline's content as stored, or null when its file is missing. */
export async function readBaselineContent(file: string, id: string): Promise<unknown> {
  assertNotProduction();
  try {
    return JSON.parse(await withRetry(() => readFile(baselineFile(file, id), "utf8"))) as unknown;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}

/** Empties a data file's folder of baselines' contents (a reset, a removal). */
export async function removeBaselineFolder(file: string): Promise<void> {
  assertNotProduction();
  await rm(baselineFolder(file), { recursive: true, force: true });
}
