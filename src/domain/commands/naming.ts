// Naming rules (slice 63, D-108; acceptance doc § 2, § 5): a kind's rule, the preset «Data warehouse», clearing the
// rules, and «Rename to …». Each is one change group and one undo step, for owners, admins and modelers in a workspace
// that is not archived (`model.edit`, D-57's roles).
//
// A rule's row is made when its kind is first set (a kind without a row is «Any»); the page sends the row's version, or
// null for a kind without one, so two editors setting the same new kind at once are told by a stale version. The preset's
// rows are the composition's (`src/compose/naming.ts`: InfoMapper's kinds and a module's, D-T3).
//
// «Rename to …» (D-T2) computes the proposal again from the stored name and rules: a proposal that changed meanwhile is a
// stale version (the fresh page shows the new line); a name taken where the app compares duplicates is refused (D-S2 a:
// entities within their level, attributes within their entity, concepts in the workspace, labels never). The rename itself
// is the existing command's (`updateEntity`, `updateAttribute`, `renameConcept`, `updateRelationship`).

import { z } from "zod";
import { fail, newRowColumns, nextVersion, type CommandContext, type CommandResult, type Write } from "../changes";
import { domainError } from "../errors";
import { entityNamingKind, keyFactsOf, nameKey, type NameTarget } from "../model/checks";
import { judgeName, KIND_LABELS, normalSuffix, normalSuffixes, rulesByKind, type NamingRuleShape } from "../model/naming";
import type { WorkspaceAccess } from "../permissions";
import { NAMING_RULE_KINDS, NAMING_STYLES, type NamingRule, type NamingRuleKind, type WorkspaceModel } from "../types";
import { uuidSchema, versionSchema } from "../validation";
import { updateAttribute } from "./attribute";
import { renameConcept } from "./concept";
import { updateEntity } from "./entity";
import { updateRelationship } from "./relationship";
import { begin, done, nothingToChange, softDelete } from "./shared";

// ---- words ----

export const NAMING_RULE_LABEL = (kind: NamingRuleKind) => `Change the naming rule for ${KIND_LABELS[kind].toLowerCase()}`;
export const NAMING_PRESET_LABEL = "Use the naming preset Data warehouse";
export const NAMING_CLEAR_LABEL = "Clear the naming rules";
export const RENAME_TO_LABEL = (from: string, to: string) => `Rename ${from} to ${to}`;

export const NAMING_RULE_SAVED = (kind: NamingRuleKind) => `Saved the naming rule for ${KIND_LABELS[kind].toLowerCase()}.`;
export const NAMING_PRESET_SET = "Naming rules set from the preset Data warehouse.";
export const NAMING_RULES_CLEARED = "Naming rules cleared.";
export const RENAMED_TO = (from: string, to: string) => `Renamed ${from} to ${to}.`;
export const SUFFIXES_ATTRIBUTES_ONLY = "Key suffixes are for attributes only.";
export const PROPOSAL_CHANGED = "The name or the naming rules changed meanwhile.";
export const NO_PROPOSAL = "The name follows the naming rules now.";
export const TAKEN_ENTITY = (to: string, name: string) => `“${to}” is taken by another entity. Rename ${name} by hand.`;
export const TAKEN_ATTRIBUTE = (entity: string, to: string, name: string) => `${entity} already has ${to}. Rename ${name} by hand.`;
export const TAKEN_CONCEPT = (to: string, name: string) => `“${to}” is taken by another concept. Rename ${name} by hand.`;

const named = <T>(r: CommandResult<T>, label: string): CommandResult<T> => {
  if (r.ok) r.writeSet.label = label;
  return r;
};

export interface NamingRuleState {
  /** The workspace's naming rules as stored, deleted ones included or not (only live ones are read). */
  rules: readonly NamingRule[];
}

const liveRules = (state: NamingRuleState, access: WorkspaceAccess) => state.rules.filter((r) => r.workspace_id === access.workspace.id && r.deleted_at === null);

// ---- a kind's rule ----

const setInput = z
  .object({
    kind: z.enum(NAMING_RULE_KINDS),
    /** The kind's row's version as the page knows it; null: the page knows no row for the kind. */
    expectedVersion: versionSchema.nullable(),
    style: z.enum(NAMING_STYLES).optional(),
    /** 1–200; null clears it. */
    maxLength: z.number().int().min(1, "At least 1.").max(200, "At most 200.").nullable().optional(),
    pkSuffix: z.string().max(200).nullable().optional(),
    bkSuffixes: z.string().max(500).nullable().optional(),
  })
  .strict();
export type SetNamingRuleInput = z.input<typeof setInput>;

/** A kind's style, maximum length or key suffixes (AC-3): the kind's row made on its first change. */
export function setNamingRule(ctx: CommandContext, access: WorkspaceAccess, state: NamingRuleState, input: unknown): CommandResult<{ rule: NamingRule }> {
  const parsed = begin(access, "model.edit", setInput, input);
  if (!parsed.ok) return fail(parsed.error);
  const data = parsed.data;
  if (data.kind !== "attribute" && (data.pkSuffix != null || data.bkSuffixes != null)) return fail(domainError("invalid", SUFFIXES_ATTRIBUTES_ONLY));
  const patch: Partial<NamingRule> = {};
  if (data.style !== undefined) patch.style = data.style;
  if (data.maxLength !== undefined) patch.max_length = data.maxLength;
  if (data.pkSuffix !== undefined) {
    const s = normalSuffix(data.pkSuffix);
    if (!s.ok) return fail(domainError("invalid", s.message, { pkSuffix: s.message }));
    patch.pk_suffix = s.value;
  }
  if (data.bkSuffixes !== undefined) {
    const s = normalSuffixes(data.bkSuffixes);
    if (!s.ok) return fail(domainError("invalid", s.message, { bkSuffixes: s.message }));
    patch.bk_suffixes = s.value;
  }
  const before = liveRules(state, access).find((r) => r.kind === data.kind) ?? null;
  if ((before?.version ?? null) !== data.expectedVersion) return fail(domainError("stale_version", PROPOSAL_STALE));
  const base: NamingRuleShape = before ?? { kind: data.kind, style: "any", max_length: null, pk_suffix: null, bk_suffixes: null };
  const changed = (Object.keys(patch) as (keyof NamingRuleShape)[]).filter((k) => patch[k] !== base[k]);
  if (!changed.length) return fail(nothingToChange());
  let write: Write;
  let rule: NamingRule;
  if (before) {
    rule = nextVersion(ctx, before, patch);
    write = { kind: "update", table: "naming_rule", before, row: rule };
  } else {
    rule = { ...newRowColumns(ctx), workspace_id: access.workspace.id, ...base, ...patch };
    write = { kind: "insert", table: "naming_rule", row: rule };
  }
  return named(done(ctx, access, { rule }, [write]), NAMING_RULE_LABEL(data.kind));
}

/** A kind's row the page did not know (made or changed meanwhile): the stale version's own words are the app's. */
const PROPOSAL_STALE = "Someone changed this rule meanwhile.";

// ---- the preset and clearing ----

/**
 * «Use a preset: Data warehouse» (N7): every kind of the preset gets the preset's rule exactly (a length cleared), a kind
 * without a row gets one; kinds outside the preset stay. `preset`: the composition's rows (InfoMapper's and a module's).
 */
export function applyNamingPreset(
  ctx: CommandContext,
  access: WorkspaceAccess,
  state: NamingRuleState,
  input: unknown,
  preset: readonly NamingRuleShape[],
): CommandResult<{ rules: NamingRule[] }> {
  const parsed = begin(access, "model.edit", z.object({}).strict(), input);
  if (!parsed.ok) return fail(parsed.error);
  const live = liveRules(state, access);
  const writes: Write[] = [];
  const rules: NamingRule[] = [];
  for (const p of preset) {
    const before = live.find((r) => r.kind === p.kind);
    const values = { style: p.style, max_length: p.max_length, pk_suffix: p.pk_suffix, bk_suffixes: p.bk_suffixes };
    if (before) {
      if (before.style === values.style && before.max_length === values.max_length && before.pk_suffix === values.pk_suffix && before.bk_suffixes === values.bk_suffixes) continue;
      const row = nextVersion(ctx, before, values);
      writes.push({ kind: "update", table: "naming_rule", before, row });
      rules.push(row);
    } else {
      const row: NamingRule = { ...newRowColumns(ctx), workspace_id: access.workspace.id, kind: p.kind, ...values };
      writes.push({ kind: "insert", table: "naming_rule", row });
      rules.push(row);
    }
  }
  if (!writes.length) return fail(nothingToChange());
  return named(done(ctx, access, { rules }, writes), NAMING_PRESET_LABEL);
}

/** «Clear the rules»: every live rule goes (soft); every kind reads as «Any» again. */
export function clearNamingRules(ctx: CommandContext, access: WorkspaceAccess, state: NamingRuleState, input: unknown): CommandResult<{ cleared: number }> {
  const parsed = begin(access, "model.edit", z.object({}).strict(), input);
  if (!parsed.ok) return fail(parsed.error);
  const live = liveRules(state, access);
  if (!live.length) return fail(nothingToChange());
  return named(done(ctx, access, { cleared: live.length }, live.map((r) => softDelete(ctx, "naming_rule", r))), NAMING_CLEAR_LABEL);
}

// ---- «Rename to …» ----

const renameInput = z
  .object({
    target: z.enum(["concept", "entity", "attribute", "relationship"]),
    id: uuidSchema,
    expectedVersion: versionSchema,
    /** The proposal the person saw. */
    to: z.string().min(1).max(1000),
  })
  .strict();
export type RenameToProposalInput = z.input<typeof renameInput>;

export interface RenameToProposalState {
  /** The workspace's model as `model.load` gives it (its naming rules, stereotypes and lost originals included). */
  model: WorkspaceModel;
  /** A module's naming kind of an entity that is not logical (InfoCube: `fact`, `dimension`). */
  kindOf?: (entityId: string) => NamingRuleKind | null;
}

/** «Rename to {name}» (N6, AC-4; D-T2): one undo step, named «Rename {old} to {new}». */
export function renameToProposal(
  ctx: CommandContext,
  access: WorkspaceAccess,
  state: RenameToProposalState,
  input: unknown,
): CommandResult<{ target: NameTarget; id: string; from: string; to: string; version: number }> {
  const parsed = begin(access, "model.edit", renameInput, input);
  if (!parsed.ok) return fail(parsed.error);
  const { target, id, expectedVersion, to } = parsed.data;
  const m = state.model;
  const rules = rulesByKind(m.namingRules.filter((r) => r.workspace_id === access.workspace.id));
  const live = <R extends { deleted_at: string | null; workspace_id: string }>(rows: readonly R[]) => rows.filter((r) => r.deleted_at === null && r.workspace_id === access.workspace.id);
  // the proposal as the server reads it now: refused as stale when it is not the one the person saw
  const proposalIs = (proposal: string | null | undefined) => (proposal === to ? null : fail(domainError("stale_version", proposal ? PROPOSAL_CHANGED : NO_PROPOSAL)));
  const result = <T>(r: CommandResult<T>, from: string, version: (v: T) => number) =>
    r.ok ? named({ ...r, value: { target, id, from, to, version: version(r.value) } }, RENAME_TO_LABEL(from, to)) : r;

  if (target === "concept") {
    const c = m.concepts.find((x) => x.id === id) ?? null;
    if (c && c.deleted_at === null) {
      const stale = proposalIs(judgeName(rules.get("concept"), c.name)?.proposal);
      if (stale && c.version === expectedVersion) return stale;
      if (live(m.concepts).some((x) => x.id !== id && nameKey(x.name) === nameKey(to))) return fail(domainError("conflict", TAKEN_CONCEPT(to, c.name)));
    }
    return result(renameConcept(ctx, access, { concept: c }, { conceptId: id, expectedVersion, name: to }), c?.name ?? "", (v) => v.concept.version);
  }
  if (target === "entity") {
    const e = m.entities.find((x) => x.id === id) ?? null;
    if (e && e.deleted_at === null) {
      const kind = entityNamingKind(e, state.kindOf);
      const stale = proposalIs(kind ? judgeName(rules.get(kind), e.name)?.proposal : null);
      if (stale && e.version === expectedVersion) return stale;
      if (live(m.entities).some((x) => x.id !== id && x.model_level === e.model_level && nameKey(x.name) === nameKey(to))) return fail(domainError("conflict", TAKEN_ENTITY(to, e.name)));
    }
    const r = updateEntity(ctx, access, { entity: e, entities: live(m.entities), concept: null, stereotypes: m.stereotypes }, { entityId: id, expectedVersion, name: to });
    return result(r, e?.name ?? "", (v) => v.entity.version);
  }
  if (target === "attribute") {
    const a = m.attributes.find((x) => x.id === id) ?? null;
    if (a && a.deleted_at === null) {
      const e = m.entities.find((x) => x.id === a.entity_id);
      const siblings = live(m.attributes).filter((x) => x.entity_id === a.entity_id);
      const logical = e?.model_level === "logical";
      const keys = keyFactsOf(a, logical, siblings.filter((x) => x.is_primary_key).length);
      const stale = proposalIs(judgeName(rules.get("attribute"), a.name, keys)?.proposal);
      if (stale && a.version === expectedVersion) return stale;
      if (siblings.some((x) => x.id !== id && nameKey(x.name) === nameKey(to))) return fail(domainError("conflict", TAKEN_ATTRIBUTE(e?.name ?? "?", to, a.name)));
    }
    const r = updateAttribute(ctx, access, { attribute: a, attributes: live(m.attributes), entities: live(m.entities), lostOriginals: m.lostOriginals }, { attributeId: id, expectedVersion, name: to });
    return result(r, a?.name ?? "", (v) => v.attribute.version);
  }
  const rel = m.relationships.find((x) => x.id === id) ?? null;
  if (rel && rel.deleted_at === null) {
    const stale = proposalIs(rel.label?.trim() ? judgeName(rules.get("relationship"), rel.label.trim())?.proposal : null);
    if (stale && rel.version === expectedVersion) return stale;
  }
  const r = updateRelationship(ctx, access, { relationship: rel }, { relationshipId: id, expectedVersion, label: to });
  return result(r, rel?.label ?? "", (v) => v.relationship.version);
}
