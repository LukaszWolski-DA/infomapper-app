// Mapping commands (AD-26, D-49): create from the attribute panel (“Add a source column”), edit kind, rule and note,
// the Inputs section (add, remove, order), status with four-eyes (AD-06), delete. Changing what an approved mapping
// does (inputs, their order, kind, rule) sends it back to review (D-51); `notice` then carries the message.
// Input changes also bump the mapping's version, so one expectedVersion guards the whole mapping.
// Slice 1b: split a combined mapping into one mapping per input, merge mappings of one attribute (D-49).

import { z } from "zod";
import { fail, newRowColumns, nextVersion, type CommandContext, type CommandResult, type Write } from "../changes";
import { domainError, notFound } from "../errors";
import type { Uuid } from "../ids";
import { mappingTargetRefusal } from "../model/levels";
import { afterContentChange, checkFourEyes, checkMappingShape } from "../model/mapping-rules";
import { plainTextPair } from "../model/plain-text";
import type { WorkspaceAccess } from "../permissions";
import { MAPPING_KINDS, MAPPING_STATUSES, type Attribute, type Entity, type LabelLink, type Mapping, type MappingInput, type RequirementLink, type SourceColumn } from "../types";
import { uuidSchema, versionSchema } from "../validation";
import { linksOnItems, softDeleteLinks } from "./label";
import { softDeleteRequirementLinks } from "./requirement";
import { begin, current, done, found, isLive, nextSortOrder, nothingToChange, plainTextSchema, softDelete } from "./shared";

const ruleSchema = z
  .string()
  .max(20000, "This rule is too long.")
  .nullable()
  .transform((v) => (v?.trim() ? v.trim() : null));

const ref = { mappingId: uuidSchema, expectedVersion: versionSchema };

/** The mapping's live inputs, in their order. */
function liveInputs(access: WorkspaceAccess, mapping: Mapping, inputs: readonly MappingInput[]): MappingInput[] {
  return inputs
    .filter((i) => isLive(i, access.workspace.id) && i.mapping_id === mapping.id)
    .sort((a, b) => a.sort_order - b.sort_order);
}

export interface MappingState {
  mapping: Mapping | null;
  /** The mapping's inputs (others are ignored). */
  inputs: readonly MappingInput[];
  /** The workspace's label links: those on a deleted mapping go with it (slice 3a). */
  labelLinks?: readonly LabelLink[];
  /** The workspace's requirement links: those on a deleted mapping go with it (slice 4a). */
  requirementLinks?: readonly RequirementLink[];
}

// ---- create ----

const createMappingInput = z.object({ attributeId: uuidSchema, sourceColumnId: uuidSchema }).strict();
export type CreateMappingInput = z.input<typeof createMappingInput>;

export interface CreateMappingState {
  attribute: Attribute | null;
  /** The attribute's entity (slice 15a): a fact's or a dimension's attribute takes no source column (B-6). */
  entity?: Pick<Entity, "model_level"> | null;
  column: SourceColumn | null;
  /** Live mappings of the attribute and their inputs, to refuse the same mapping twice. */
  mappings: readonly Mapping[];
  mappingInputs: readonly MappingInput[];
}

/** A direct draft mapping from one column to the attribute. An attribute can have several mappings (alternative sources). */
export function createMapping(
  ctx: CommandContext,
  access: WorkspaceAccess,
  state: CreateMappingState,
  input: unknown,
): CommandResult<{ mappingId: Uuid }> {
  const parsed = begin(access, "model.edit", createMappingInput, input);
  if (!parsed.ok) return fail(parsed.error);
  const { attributeId, sourceColumnId } = parsed.data;
  const attribute = found(state.attribute, access, attributeId, "attribute");
  if (!attribute.ok) return fail(attribute.error);
  const column = found(state.column, access, sourceColumnId, "source column");
  if (!column.ok) return fail(column.error);
  const level = mappingTargetRefusal(state.entity);
  if (level) return fail(level);

  const workspaceId = access.workspace.id;
  const mappingIds = new Set(state.mappings.filter((m) => isLive(m, workspaceId) && m.attribute_id === attributeId).map((m) => m.id));
  const exists = state.mappingInputs.some((i) => isLive(i, workspaceId) && mappingIds.has(i.mapping_id) && i.source_column_id === sourceColumnId);
  if (exists) return fail(domainError("conflict", "That mapping already exists."));

  const mapping: Mapping = {
    ...newRowColumns(ctx),
    workspace_id: workspaceId,
    attribute_id: attributeId,
    kind: "direct",
    rule_expression: null,
    status: "draft",
    note_html: null,
    note_text: null,
    approved_by: null,
    approved_at: null,
    review_reason: null,
  };
  const first: MappingInput = {
    ...newRowColumns(ctx),
    workspace_id: workspaceId,
    mapping_id: mapping.id,
    source_column_id: sourceColumnId,
    sort_order: 0,
  };
  return done(ctx, access, { mappingId: mapping.id }, [
    { kind: "insert", table: "mapping", row: mapping },
    { kind: "insert", table: "mapping_input", row: first },
  ]);
}

// ---- kind, rule, note ----

const updateMappingInput = z
  .object({ ...ref, kind: z.enum(MAPPING_KINDS).optional(), ruleExpression: ruleSchema.optional(), note: plainTextSchema.optional() })
  .strict();
export type UpdateMappingInput = z.input<typeof updateMappingInput>;

/** Kind, rule and note. A transform needs a rule; a direct copy reads exactly one column. */
export function updateMapping(
  ctx: CommandContext,
  access: WorkspaceAccess,
  state: MappingState,
  input: unknown,
): CommandResult<{ mapping: Mapping; notice: string | null }> {
  const parsed = begin(access, "model.edit", updateMappingInput, input);
  if (!parsed.ok) return fail(parsed.error);
  const { mappingId, expectedVersion, kind, ruleExpression, note } = parsed.data;
  const got = current(state.mapping, access, mappingId, expectedVersion, "mapping");
  if (!got.ok) return fail(got.error);
  const before = got.row;

  const patch: Partial<Mapping> = {};
  if (kind !== undefined && kind !== before.kind) patch.kind = kind;
  if (ruleExpression !== undefined && ruleExpression !== before.rule_expression) patch.rule_expression = ruleExpression;
  if (note !== undefined) {
    const { html, text } = plainTextPair(note);
    if (text !== before.note_text) Object.assign(patch, { note_html: html, note_text: text });
  }
  if (Object.keys(patch).length === 0) return fail(nothingToChange());

  const content = patch.kind !== undefined || patch.rule_expression !== undefined ? afterContentChange(before) : { patch: {}, notice: null };
  const row = nextVersion(ctx, before, { ...patch, ...content.patch });
  const shape = checkMappingShape(row.kind, row.rule_expression, liveInputs(access, before, state.inputs).length);
  if (shape) return fail(shape);
  return done(ctx, access, { mapping: row, notice: content.notice }, [{ kind: "update", table: "mapping", before, row }]);
}

/** The undo step's name (slice 66, D-S3 a). */
export const REMOVE_UNUSED_RULE = "Remove unused rule";
export const RULE_IS_USED = "This mapping is a transformation: it uses its rule.";
const removeUnusedRuleInput = z.object(ref).strict();
export type RemoveUnusedRuleInput = z.input<typeof removeUnusedRuleInput>;

/**
 * Removes the rule text a direct copy kept from when it was a transformation (slice 66, D-S3 a). The rule was never used,
 * so what the mapping does stays the same: its status and approval stay, an exception to D-51's first rule.
 */
export function removeUnusedRule(ctx: CommandContext, access: WorkspaceAccess, state: MappingState, input: unknown): CommandResult<{ mapping: Mapping }> {
  const parsed = begin(access, "model.edit", removeUnusedRuleInput, input);
  if (!parsed.ok) return fail(parsed.error);
  const got = current(state.mapping, access, parsed.data.mappingId, parsed.data.expectedVersion, "mapping");
  if (!got.ok) return fail(got.error);
  const before = got.row;
  if (before.kind !== "direct") return fail(domainError("invalid", RULE_IS_USED));
  if (before.rule_expression === null) return fail(nothingToChange());
  const row = nextVersion(ctx, before, { rule_expression: null });
  const result = done(ctx, access, { mapping: row }, [{ kind: "update", table: "mapping", before, row }]);
  if (result.ok) result.writeSet.label = REMOVE_UNUSED_RULE;
  return result;
}

// ---- inputs (D-49) ----

const addInputInput = z.object({ ...ref, sourceColumnId: uuidSchema, ruleExpression: ruleSchema.optional() }).strict();
export type AddMappingInputInput = z.input<typeof addInputInput>;

/**
 * Adds a column as the last input. A second input turns the mapping into a transform, which is saved only with a
 * rule: the rule comes in the same call, or the mapping already has one.
 */
export function addMappingInput(
  ctx: CommandContext,
  access: WorkspaceAccess,
  state: MappingState & { column: SourceColumn | null },
  input: unknown,
): CommandResult<{ mapping: Mapping; mappingInputId: Uuid; notice: string | null }> {
  const parsed = begin(access, "model.edit", addInputInput, input);
  if (!parsed.ok) return fail(parsed.error);
  const { mappingId, expectedVersion, sourceColumnId, ruleExpression } = parsed.data;
  const got = current(state.mapping, access, mappingId, expectedVersion, "mapping");
  if (!got.ok) return fail(got.error);
  const before = got.row;
  const column = found(state.column, access, sourceColumnId, "source column");
  if (!column.ok) return fail(column.error);
  const inputs = liveInputs(access, before, state.inputs);
  if (inputs.some((i) => i.source_column_id === sourceColumnId)) {
    return fail(domainError("conflict", "This column is already an input of the mapping."));
  }

  const content = afterContentChange(before);
  const row = nextVersion(ctx, before, {
    kind: inputs.length >= 1 ? "transform" : before.kind,
    rule_expression: ruleExpression !== undefined ? ruleExpression : before.rule_expression,
    ...content.patch,
  });
  const shape = checkMappingShape(row.kind, row.rule_expression, inputs.length + 1);
  if (shape) return fail(shape);

  const added: MappingInput = {
    ...newRowColumns(ctx),
    workspace_id: access.workspace.id,
    mapping_id: before.id,
    source_column_id: sourceColumnId,
    sort_order: nextSortOrder(inputs),
  };
  return done(ctx, access, { mapping: row, mappingInputId: added.id, notice: content.notice }, [
    { kind: "update", table: "mapping", before, row },
    { kind: "insert", table: "mapping_input", row: added },
  ]);
}

const removeInputInput = z.object({ ...ref, mappingInputId: uuidSchema }).strict();
export type RemoveMappingInputInput = z.input<typeof removeInputInput>;

/** Removes an input. The last input cannot go (delete the mapping instead); a transform stays a transform. */
export function removeMappingInput(
  ctx: CommandContext,
  access: WorkspaceAccess,
  state: MappingState,
  input: unknown,
): CommandResult<{ mapping: Mapping; notice: string | null }> {
  const parsed = begin(access, "model.edit", removeInputInput, input);
  if (!parsed.ok) return fail(parsed.error);
  const { mappingId, expectedVersion, mappingInputId } = parsed.data;
  const got = current(state.mapping, access, mappingId, expectedVersion, "mapping");
  if (!got.ok) return fail(got.error);
  const before = got.row;
  const inputs = liveInputs(access, before, state.inputs);
  const removed = inputs.find((i) => i.id === mappingInputId);
  if (!removed) return fail(notFound("input"));
  const shape = checkMappingShape(before.kind, before.rule_expression, inputs.length - 1);
  if (shape) return fail(shape);

  const content = afterContentChange(before);
  const row = nextVersion(ctx, before, content.patch);
  return done(ctx, access, { mapping: row, notice: content.notice }, [
    { kind: "update", table: "mapping", before, row },
    softDelete(ctx, "mapping_input", removed),
  ]);
}

const reorderInputsInput = z.object({ ...ref, mappingInputIds: z.array(uuidSchema).min(1) }).strict();
export type ReorderMappingInputsInput = z.input<typeof reorderInputsInput>;

/** Sets the order of the inputs, as used in the rule (first name, then last name). */
export function reorderMappingInputs(
  ctx: CommandContext,
  access: WorkspaceAccess,
  state: MappingState,
  input: unknown,
): CommandResult<{ mapping: Mapping; notice: string | null }> {
  const parsed = begin(access, "model.edit", reorderInputsInput, input);
  if (!parsed.ok) return fail(parsed.error);
  const { mappingId, expectedVersion, mappingInputIds } = parsed.data;
  const got = current(state.mapping, access, mappingId, expectedVersion, "mapping");
  if (!got.ok) return fail(got.error);
  const before = got.row;
  const inputs = liveInputs(access, before, state.inputs);
  const same = mappingInputIds.length === inputs.length && new Set(mappingInputIds).size === inputs.length &&
    inputs.every((i) => mappingInputIds.includes(i.id));
  if (!same) return fail(domainError("invalid", "The order must list every input of the mapping once."));

  const moved: Write[] = [];
  mappingInputIds.forEach((id, index) => {
    const i = inputs.find((x) => x.id === id)!;
    if (i.sort_order !== index) moved.push({ kind: "update", table: "mapping_input", before: i, row: nextVersion(ctx, i, { sort_order: index }) });
  });
  if (moved.length === 0) return fail(nothingToChange());
  const content = afterContentChange(before);
  const row = nextVersion(ctx, before, content.patch);
  return done(ctx, access, { mapping: row, notice: content.notice }, [{ kind: "update", table: "mapping", before, row }, ...moved]);
}

// ---- status (AD-06) ----

const setStatusInput = z.object({ ...ref, status: z.enum(MAPPING_STATUSES) }).strict();
export type SetMappingStatusInput = z.input<typeof setStatusInput>;

export interface SetMappingStatusState {
  mapping: Mapping | null;
  /** Who last changed the mapping's inputs, kind or rule (`lastContentEditor`). */
  contentAuthorId: Uuid;
}

/**
 * Draft, in review, approved. Reviewers may do this too. With four-eyes on, the last content author cannot approve.
 * Approving records who and when; leaving `approved` clears both. Every approval is in the change log.
 */
export function setMappingStatus(
  ctx: CommandContext,
  access: WorkspaceAccess,
  state: SetMappingStatusState,
  input: unknown,
): CommandResult<{ mapping: Mapping }> {
  const parsed = begin(access, "mapping.set_status", setStatusInput, input);
  if (!parsed.ok) return fail(parsed.error);
  const { mappingId, expectedVersion, status } = parsed.data;
  const got = current(state.mapping, access, mappingId, expectedVersion, "mapping");
  if (!got.ok) return fail(got.error);
  const before = got.row;
  if (status === before.status) return fail(nothingToChange());
  if (status === "approved") {
    const refused = checkFourEyes(access.workspace, ctx.actorId, state.contentAuthorId);
    if (refused) return fail(refused);
  }
  const row = nextVersion(ctx, before, {
    status,
    approved_by: status === "approved" ? ctx.actorId : null,
    approved_at: status === "approved" ? ctx.now : null,
    // an import's reason is answered by any change of status (slice 7a, step 1, answer 6)
    review_reason: null,
  });
  return done(ctx, access, { mapping: row }, [{ kind: "update", table: "mapping", before, row }]);
}

// ---- delete ----

const deleteMappingInput = z.object(ref).strict();
export type DeleteMappingInput = z.input<typeof deleteMappingInput>;

/** Deletes a mapping, its inputs and the label and requirement links on it. */
export function deleteMapping(ctx: CommandContext, access: WorkspaceAccess, state: MappingState, input: unknown): CommandResult {
  const parsed = begin(access, "model.edit", deleteMappingInput, input);
  if (!parsed.ok) return fail(parsed.error);
  const got = current(state.mapping, access, parsed.data.mappingId, parsed.data.expectedVersion, "mapping");
  if (!got.ok) return fail(got.error);
  const inputs = liveInputs(access, got.row, state.inputs);
  return done(ctx, access, undefined, [
    ...inputs.map((i) => softDelete(ctx, "mapping_input", i)),
    softDelete(ctx, "mapping", got.row),
    ...softDeleteLinks(ctx, linksOnItems(state.labelLinks, [{ kind: "mapping", id: got.row.id }])),
    ...softDeleteRequirementLinks(ctx, state.requirementLinks, [{ kind: "mapping", id: got.row.id }]),
  ]);
}

// ---- split and merge (D-49, slice 1b) ----

const splitInput = z.object(ref).strict();
export type SplitMappingInput = z.input<typeof splitInput>;

/**
 * “Split into separate mappings”: a mapping with several inputs becomes one direct mapping per input. The mapping
 * keeps its first input, its id and its note, and becomes a direct copy without the rule (the rule combined the
 * inputs); an approved mapping goes back to review (D-51). Every other input moves to a new direct draft mapping of
 * the same attribute, as if it had been mapped on its own. One change group.
 */
export function splitMapping(
  ctx: CommandContext,
  access: WorkspaceAccess,
  state: MappingState,
  input: unknown,
): CommandResult<{ mapping: Mapping; newMappingIds: Uuid[]; notice: string | null }> {
  const parsed = begin(access, "model.edit", splitInput, input);
  if (!parsed.ok) return fail(parsed.error);
  const got = current(state.mapping, access, parsed.data.mappingId, parsed.data.expectedVersion, "mapping");
  if (!got.ok) return fail(got.error);
  const before = got.row;
  const inputs = liveInputs(access, before, state.inputs);
  if (inputs.length < 2) return fail(domainError("invalid", "Only a mapping with more than one input can be split."));

  const content = afterContentChange(before);
  const row = nextVersion(ctx, before, { kind: "direct", rule_expression: null, ...content.patch });
  const writes: Write[] = [{ kind: "update", table: "mapping", before, row }];
  const newMappingIds: Uuid[] = [];
  for (const moved of inputs.slice(1)) {
    const mapping: Mapping = {
      ...newRowColumns(ctx),
      workspace_id: access.workspace.id,
      attribute_id: before.attribute_id,
      kind: "direct",
      rule_expression: null,
      status: "draft",
      note_html: null,
      note_text: null,
      approved_by: null,
      approved_at: null,
      review_reason: null,
    };
    newMappingIds.push(mapping.id);
    writes.push(
      { kind: "insert", table: "mapping", row: mapping },
      { kind: "update", table: "mapping_input", before: moved, row: nextVersion(ctx, moved, { mapping_id: mapping.id, sort_order: 0 }) },
    );
  }
  if (inputs[0]!.sort_order !== 0) {
    writes.push({ kind: "update", table: "mapping_input", before: inputs[0]!, row: nextVersion(ctx, inputs[0]!, { sort_order: 0 }) });
  }
  return done(ctx, access, { mapping: row, newMappingIds, notice: content.notice }, writes);
}

const mergeInput = z
  .object({
    mappings: z.array(z.object({ mappingId: uuidSchema, expectedVersion: versionSchema }).strict()).min(2, "Select at least two mappings to merge."),
    ruleExpression: ruleSchema,
  })
  .strict();
export type MergeMappingsInput = z.input<typeof mergeInput>;

export interface MergeMappingsState {
  /** The selected mappings (others are ignored). */
  mappings: readonly Mapping[];
  /** Their inputs. */
  inputs: readonly MappingInput[];
  /** The workspace's label links: those on the mappings that go move to the mapping that stays (slice 3a). */
  labelLinks?: readonly LabelLink[];
  /** The workspace's requirement links: moved the same way (slice 4a). */
  requirementLinks?: readonly RequirementLink[];
}

/**
 * “Merge mappings”: mappings of one attribute become one transform. The first selected mapping keeps its id and
 * note and receives all inputs in order (its own first, then each other mapping's, in the order selected); a column
 * that is already an input is not added twice. The others are deleted. The result is a transform with the given
 * rule (required) and status “review”, whatever the statuses were. The labels of the deleted ones move to the
 * mapping that stays, without a second link for a label it already has (slice 3a, Łukasz's decision after step 1;
 * the prototype drops them). Requirement links move the same way (slice 4a). One change group.
 */
export function mergeMappings(
  ctx: CommandContext,
  access: WorkspaceAccess,
  state: MergeMappingsState,
  input: unknown,
): CommandResult<{ mapping: Mapping }> {
  const parsed = begin(access, "model.edit", mergeInput, input);
  if (!parsed.ok) return fail(parsed.error);
  const { mappings: refs, ruleExpression } = parsed.data;
  if (new Set(refs.map((r) => r.mappingId)).size !== refs.length) return fail(domainError("invalid", "Each mapping can be selected only once."));
  const selected: Mapping[] = [];
  for (const r of refs) {
    const got = current(state.mappings.find((m) => m.id === r.mappingId), access, r.mappingId, r.expectedVersion, "mapping");
    if (!got.ok) return fail(got.error);
    selected.push(got.row);
  }
  const [target, ...others] = selected as [Mapping, ...Mapping[]];
  if (others.some((m) => m.attribute_id !== target.attribute_id)) {
    return fail(domainError("invalid", "Only mappings of the same attribute can be merged."));
  }

  const row = nextVersion(ctx, target, { kind: "transform", rule_expression: ruleExpression, status: "review", approved_by: null, approved_at: null, review_reason: null });
  const columns = new Set<Uuid>();
  const writes: Write[] = [{ kind: "update", table: "mapping", before: target, row }];
  let order = 0;
  for (const m of selected) {
    for (const i of liveInputs(access, m, state.inputs)) {
      if (columns.has(i.source_column_id)) {
        writes.push(softDelete(ctx, "mapping_input", i));
        continue;
      }
      columns.add(i.source_column_id);
      if (i.mapping_id !== target.id || i.sort_order !== order) {
        writes.push({ kind: "update", table: "mapping_input", before: i, row: nextVersion(ctx, i, { mapping_id: target.id, sort_order: order }) });
      }
      order++;
    }
  }
  const shape = checkMappingShape(row.kind, row.rule_expression, columns.size);
  if (shape) return fail(shape);
  writes.push(...others.map((m) => softDelete(ctx, "mapping", m)));
  const kept = new Set(linksOnItems(state.labelLinks, [{ kind: "mapping", id: target.id }]).map((k) => k.label_id));
  for (const k of linksOnItems(state.labelLinks, others.map((m) => ({ kind: "mapping" as const, id: m.id })))) {
    if (kept.has(k.label_id)) {
      writes.push(softDelete(ctx, "label_link", k));
    } else {
      kept.add(k.label_id);
      writes.push({ kind: "update", table: "label_link", before: k, row: nextVersion(ctx, k, { mapping_id: target.id }) });
    }
  }
  const traced = new Set(linksOnItems(state.requirementLinks, [{ kind: "mapping", id: target.id }]).map((k) => k.requirement_id));
  for (const k of linksOnItems(state.requirementLinks, others.map((m) => ({ kind: "mapping" as const, id: m.id })))) {
    if (traced.has(k.requirement_id)) {
      writes.push(softDelete(ctx, "requirement_link", k));
    } else {
      traced.add(k.requirement_id);
      writes.push({ kind: "update", table: "requirement_link", before: k, row: nextVersion(ctx, k, { mapping_id: target.id }) });
    }
  }
  return done(ctx, access, { mapping: row }, writes);
}
