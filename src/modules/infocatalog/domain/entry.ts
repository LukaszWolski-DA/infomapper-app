// The catalog entry's save (slice 42, S42-02 to S42-04, S42-06; step 1's § 8, C1 a, C8 a). Pure: the server action
// reads the state (the item, its entry, the rights, the organization's tags) and runs this through `runCommand`, which
// writes the row and its change event and reads the role and the archive again inside the write (AD-38). No undo step
// (`ownSteps: false`, C2 a). An empty save removes the entry; a stale version (or a first entry someone else wrote
// meanwhile) is refused with who changed it and when, and nothing is overwritten.

import { buildWriteSet, fail, newRowColumns, nextVersion, type CommandContext, type CommandResult } from "@/domain/changes";
import { foldText } from "@/domain/catalog/fold";
import { ARCHIVED_MESSAGE, domainError } from "@/domain/errors";
import type { Uuid } from "@/domain/ids";
import type { LineageTarget } from "@/domain/model/lineage";
import { normalName, peopleKindOf, spelledName } from "./people";
import { ENTRY_ITEM_COLUMNS, ENTRY_LIMITS, type CatalogEntry, type CatalogExample, type EntryItemColumn } from "./types";

/** The refusals' words (step 1's § 8; the PRD's for the tags, personal data and a stale version). */
export const ENTRY_TEXTS = {
  forbidden: (workspace: string) => `You can't write catalog entries in ${workspace}.`,
  gone: "This item is no longer in the catalog.",
  noEntries: "Catalog entries for dimensional mappings come later.",
  description: "A description is at most 10,000 characters.",
  examples: "An entry has at most 10 examples.",
  example: "An example's value is 1 to 500 characters, its note at most 500.",
  tags: "An entry has at most 20 tags.",
  tag: "A tag is at most 40 characters, without a comma.",
  personalData: "Personal data: made-up values only.",
  changed: (person: string, time: string) => `${person} changed this entry at ${time}. Your text is kept below: copy what you need, then reopen.`,
  removed: "This entry was removed meanwhile. Your text is kept below: copy what you need, then reopen.",
  nothing: "Nothing to change.",
  // slice 44 (S44-01)
  name: "A name is at most 80 characters.",
  noPeople: "This item has no owner or steward of its own.",
  requirementOwner: "A requirement's owner is kept in InfoMapper, on the requirement.",
} as const;

/** Where an item's entry is: the column and the id (C1 a). */
export interface EntryTarget {
  readonly column: EntryItemColumn;
  readonly id: Uuid;
}

/** InfoMapper's kinds, each by its own column. */
const CORE_COLUMNS: Readonly<Record<string, EntryItemColumn>> = {
  concept: "concept_id",
  entity: "entity_id",
  attribute: "attribute_id",
  relationship: "relationship_id",
  source_system: "source_system_id",
  source_table: "source_table_id",
  source_column: "source_column_id",
  mapping: "mapping_id",
  requirement: "requirement_id",
  classification: "classification_id",
  stereotype: "stereotype_id",
};

/**
 * The entry's place for an item (C1 a): InfoMapper's kinds by their own column; a module's kind by its lineage target
 * (a fact or a dimension is its entity, a measure or a key its attribute), so InfoCatalog never names InfoCube's tables.
 * Null for a kind with no entries (a dimensional mapping: a feed).
 */
export function entryTargetOf(item: { readonly kind: string; readonly id: Uuid }, target: LineageTarget | null): EntryTarget | null {
  const own = CORE_COLUMNS[item.kind];
  if (own) return { column: own, id: item.id };
  if (target?.kind === "entity") return { column: "entity_id", id: target.id };
  if (target?.kind === "attribute") return { column: "attribute_id", id: target.id };
  return null;
}

/** The live entry at a place, if any. */
export const entryAt = (entries: readonly CatalogEntry[], t: EntryTarget): CatalogEntry | null =>
  entries.find((e) => e.deleted_at === null && e[t.column] === t.id) ?? null;

/** The organization's tag list from its entries' tags (no table of its own): folded once, the first spelling kept. */
export function tagList(tags: Iterable<readonly string[]>): string[] {
  const out = new Map<string, string>();
  for (const list of tags) for (const t of list) if (!out.has(foldText(t))) out.set(foldText(t), t);
  return [...out.values()].sort((a, b) => a.localeCompare(b));
}

/**
 * The tags field's text as the entry's tags (S42-04): split at commas, each trimmed, a leading "#" dropped, empty ones
 * skipped, one per folded name (the first kept); a tag the list has in another letter case takes the list's spelling.
 * A refusal's words when a tag is longer than 40 characters, or there are more than 20.
 */
export function parseTags(text: string, list: readonly string[]): { tags: string[] } | { refusal: string } {
  const known = new Map(list.map((t) => [foldText(t), t]));
  const out = new Map<string, string>();
  for (const raw of text.split(",")) {
    const tag = raw.trim().replace(/^#/, "").trim();
    if (!tag) continue;
    if (tag.length > ENTRY_LIMITS.tag || tag.includes(",")) return { refusal: ENTRY_TEXTS.tag };
    const key = foldText(tag);
    if (!out.has(key)) out.set(key, known.get(key) ?? tag);
  }
  if (out.size > ENTRY_LIMITS.tags) return { refusal: ENTRY_TEXTS.tags };
  return { tags: [...out.values()] };
}

/** What the dialog sends. */
export interface EntryInput {
  readonly description: string;
  readonly examples: readonly { readonly value: string; readonly note: string; readonly madeUp: boolean }[];
  /** The tags field as typed: commas between the tags. */
  readonly tags: string;
  /**
   * Slice 44 (S44-01): the owner and the data steward as typed; empty clears it (the item follows its parent again).
   * Absent: kept as stored (a dialog that does not show the field).
   */
  readonly owner?: string;
  readonly steward?: string;
}

/** What the server read before the save (`catalogEntryState`). */
export interface EntryState {
  readonly workspace: { readonly id: Uuid; readonly name: string; readonly archived: boolean };
  /** `catalogWritable` for the workspace. */
  readonly writable: boolean;
  /** The item's place; `gone` when the catalog has no such item, `none` for a kind with no entries. */
  readonly item: EntryTarget | "gone" | "none";
  /** S40-04's rule for the item (`personalData`, C7 a). */
  readonly personalData: boolean;
  /** The item's live entry now. */
  readonly current: CatalogEntry | null;
  /** The entry's version the dialog opened with; null: it opened without one. */
  readonly knownVersion: number | null;
  /** The organization's tag list (`tagList`). */
  readonly organizationTags: readonly string[];
  /** Slice 44: the names the organization already knows (`peopleList`): a typed name takes their spelling (R2 b). */
  readonly organizationPeople: readonly string[];
  /** A person's name, for the stale refusal. */
  readonly nameOf: (userId: Uuid) => string;
  /** A time's words, for the stale refusal (the server's; the dialog redraws it in the browser's zone). */
  readonly timeOf: (iso: string) => string;
}

const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** The stale refusal, with who and when as fields so the dialog can say the time in the browser's zone. */
function changedMeanwhile(state: EntryState) {
  const e = state.current;
  if (!e) return fail(domainError("stale_version", ENTRY_TEXTS.removed));
  const error = domainError("stale_version", ENTRY_TEXTS.changed(state.nameOf(e.updated_by), state.timeOf(e.updated_at)));
  return fail({ ...error, fields: { changedBy: state.nameOf(e.updated_by), changedAt: e.updated_at } });
}

/** Saves an item's entry: writes it, changes it, or removes it when every field is empty. */
export function saveCatalogEntry(ctx: CommandContext, state: EntryState, input: EntryInput): CommandResult<{ entry: CatalogEntry | null }> {
  if (state.workspace.archived) return fail(domainError("archived", ARCHIVED_MESSAGE));
  if (!state.writable) return fail(domainError("forbidden", ENTRY_TEXTS.forbidden(state.workspace.name)));
  if (state.item === "gone") return fail(domainError("not_found", ENTRY_TEXTS.gone));
  if (state.item === "none") return fail(domainError("invalid", ENTRY_TEXTS.noEntries));
  const target = state.item;

  // the fields as they will be stored
  const description = input.description.trim() || null;
  if (description && description.length > ENTRY_LIMITS.description) return fail(domainError("invalid", ENTRY_TEXTS.description));
  const examples: CatalogExample[] = [];
  for (const x of input.examples) {
    const value = x.value.trim();
    const note = x.note.trim();
    if (!value && !note) continue;
    if (!value || value.length > ENTRY_LIMITS.value || note.length > ENTRY_LIMITS.note) return fail(domainError("invalid", ENTRY_TEXTS.example));
    examples.push({ value, note: note || null, made_up: x.madeUp });
  }
  if (examples.length > ENTRY_LIMITS.examples) return fail(domainError("invalid", ENTRY_TEXTS.examples));
  // S42-03: no real value on a personal-data item, however it arrives (one stored before the item became one included)
  if (state.personalData && examples.some((x) => !x.made_up)) return fail(domainError("invalid", ENTRY_TEXTS.personalData));
  const parsed = parseTags(input.tags, state.organizationTags);
  if ("refusal" in parsed) return fail(domainError("invalid", parsed.refusal));
  const tags = parsed.tags;
  // slice 44 (S44-01): the owner and the steward, by what the item's kind may set
  const kind = peopleKindOf(target);
  const person = (typed: string | undefined, stored: string | null, allowed: boolean, refusal: string): { name: string | null } | { refusal: string } => {
    if (typed === undefined) return { name: stored };
    const name = normalName(typed);
    if (!name) return { name: null };
    if (!allowed) return { refusal };
    if (name.length > ENTRY_LIMITS.name) return { refusal: ENTRY_TEXTS.name };
    return { name: spelledName(name, state.organizationPeople) };
  };
  const owner = person(input.owner, state.current?.owner_text ?? null, kind === "both", kind === "steward" ? ENTRY_TEXTS.requirementOwner : ENTRY_TEXTS.noPeople);
  if ("refusal" in owner) return fail(domainError("invalid", owner.refusal));
  const steward = person(input.steward, state.current?.steward_text ?? null, kind !== "none", ENTRY_TEXTS.noPeople);
  if ("refusal" in steward) return fail(domainError("invalid", steward.refusal));
  const owner_text = owner.name;
  const steward_text = steward.name;

  // the version the dialog opened with (AD-12): someone else's save meanwhile is never overwritten
  const current = state.current;
  if (current ? current.version !== state.knownVersion : state.knownVersion !== null) return changedMeanwhile(state);

  const empty = !description && !examples.length && !tags.length && !owner_text && !steward_text;
  if (!current) {
    if (empty) return fail(domainError("invalid", ENTRY_TEXTS.nothing));
    const items = Object.fromEntries(ENTRY_ITEM_COLUMNS.map((c) => [c, c === target.column ? target.id : null])) as Pick<CatalogEntry, EntryItemColumn>;
    const row: CatalogEntry = { ...newRowColumns(ctx), workspace_id: state.workspace.id, ...items, description, examples, tags, owner_text, steward_text };
    return { ok: true, value: { entry: row }, writeSet: buildWriteSet(ctx, state.workspace.id, [{ kind: "insert", table: "catalog_entry", row }]) };
  }
  if (empty) {
    const row = nextVersion(ctx, current, { deleted_at: ctx.now });
    return { ok: true, value: { entry: null }, writeSet: buildWriteSet(ctx, state.workspace.id, [{ kind: "update", table: "catalog_entry", before: current, row }]) };
  }
  if (
    description === current.description &&
    sameJson(examples, current.examples) &&
    sameJson(tags, current.tags) &&
    owner_text === (current.owner_text ?? null) &&
    steward_text === (current.steward_text ?? null)
  )
    return fail(domainError("invalid", ENTRY_TEXTS.nothing));
  const row = nextVersion(ctx, current, { description, examples, tags, owner_text, steward_text });
  return { ok: true, value: { entry: row }, writeSet: buildWriteSet(ctx, state.workspace.id, [{ kind: "update", table: "catalog_entry", before: current, row }]) };
}
