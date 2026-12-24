"use server";

// Mapping writes from the right panel (slice 1a, AD-26, D-49): create from the attribute panel, kind, rule and note,
// the Inputs section, status with four-eyes (AD-06), delete; slice 1b: split and merge (D-49). Changes to an approved mapping's inputs, kind or rule
// send it back to review (D-51); the domain's notice comes back for a toast.

import { revalidatePath } from "next/cache";
import type { DataStore } from "@/data";
import type { CommandContext, CommandResult } from "@/domain/changes";
import {
  addMappingInput,
  createMapping,
  deleteMapping,
  mergeMappings,
  removeMappingInput,
  removeUnusedRule,
  reorderMappingInputs,
  setMappingStatus,
  splitMapping,
  updateMapping,
  type AddMappingInputInput,
  type MergeMappingsInput,
  type RemoveMappingInputInput,
  type RemoveUnusedRuleInput,
  type ReorderMappingInputsInput,
  type SetMappingStatusInput,
  type UpdateMappingInput,
} from "@/domain/commands/mapping";
import type { Uuid } from "@/domain/ids";
import { lastContentEditor } from "@/domain/model/mapping-rules";
import type { WorkspaceAccess } from "@/domain/permissions";
import type { WorkspaceModel } from "@/domain/types";
import { runCommand, type ActionResult, type CommandOptions, type Saved } from "../_lib/run-command";

const NOT_FOUND = { ok: false as const, error: { code: "not_found" as const, message: "This workspace does not exist." } };

async function mappingCommand<T>(
  workspaceId: unknown,
  build: (ctx: CommandContext, access: WorkspaceAccess, model: WorkspaceModel, store: DataStore) => Promise<CommandResult<T>> | CommandResult<T>,
  options: CommandOptions = {},
): Promise<ActionResult<T>> {
  const result = await runCommand<T>(async (ctx, store, user) => {
    if (typeof workspaceId !== "string") return NOT_FOUND;
    const workspace = await store.workspaces.get(workspaceId);
    if (!workspace) return NOT_FOUND;
    const access = { workspace, member: await store.workspaces.getMember(workspace.id, user.id) };
    return build(ctx, access, await store.model.load(workspace.id), store);
  }, options);
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

const byId = <R extends { id: string }>(rows: readonly R[], id: unknown): R | null => rows.find((r) => r.id === id) ?? null;
const mappingState = (model: WorkspaceModel, mappingId: unknown) => ({
  mapping: byId(model.mappings, mappingId),
  inputs: model.mappingInputs.filter((i) => i.mapping_id === mappingId),
});
type Notice = { notice: string | null };
/** The notice and the mapping's new version (slice 9: the panel's next save sends it). */
const withNotice = <T extends Notice & { mapping: { version: number } }>(r: CommandResult<T>): CommandResult<Saved<Notice>> =>
  r.ok ? { ...r, value: { notice: r.value.notice, version: r.value.mapping.version } } : r;

/** “Add a source column” in the attribute panel: a direct draft mapping. */
export async function createMappingAction(
  workspaceId: string,
  input: { attributeId: string; sourceColumnId: string },
): Promise<ActionResult<{ mappingId: Uuid }>> {
  return mappingCommand(workspaceId, (ctx, access, model) =>
    createMapping(
      ctx,
      access,
      {
        attribute: byId(model.attributes, input?.attributeId),
        entity: byId(model.entities, byId(model.attributes, input?.attributeId)?.entity_id),
        column: byId(model.sourceColumns, input?.sourceColumnId),
        mappings: model.mappings,
        mappingInputs: model.mappingInputs,
      },
      input,
    ),
  );
}

/** Kind, rule and note. */
export async function updateMappingAction(workspaceId: string, input: UpdateMappingInput): Promise<ActionResult<Saved<Notice>>> {
  return mappingCommand(workspaceId, (ctx, access, model) => withNotice(updateMapping(ctx, access, mappingState(model, input?.mappingId), input)));
}

/** Slice 66 (D-S3 a): the rule a direct copy keeps and never uses goes; the approval stays. */
export async function removeUnusedRuleAction(workspaceId: string, input: RemoveUnusedRuleInput): Promise<ActionResult<Saved>> {
  return mappingCommand(workspaceId, (ctx, access, model) => {
    const r = removeUnusedRule(ctx, access, mappingState(model, input?.mappingId), input);
    return r.ok ? { ...r, value: { version: r.value.mapping.version } } : r;
  });
}

/** A further input; a second one needs the rule in the same save (D-49). */
export async function addMappingInputAction(workspaceId: string, input: AddMappingInputInput): Promise<ActionResult<Saved<Notice>>> {
  return mappingCommand(workspaceId, (ctx, access, model) =>
    withNotice(
      addMappingInput(ctx, access, { ...mappingState(model, input?.mappingId), column: byId(model.sourceColumns, input?.sourceColumnId) }, input),
    ),
  );
}

export async function removeMappingInputAction(workspaceId: string, input: RemoveMappingInputInput): Promise<ActionResult<Saved<Notice>>> {
  return mappingCommand(workspaceId, (ctx, access, model) => withNotice(removeMappingInput(ctx, access, mappingState(model, input?.mappingId), input)));
}

export async function reorderMappingInputsAction(workspaceId: string, input: ReorderMappingInputsInput): Promise<ActionResult<Saved<Notice>>> {
  return mappingCommand(workspaceId, (ctx, access, model) =>
    withNotice(reorderMappingInputs(ctx, access, mappingState(model, input?.mappingId), input)),
  );
}

/** Draft, in review, approved; reviewers too. Four-eyes reads the mapping's change log (AD-06). */
export async function setMappingStatusAction(workspaceId: string, input: SetMappingStatusInput): Promise<ActionResult<Saved>> {
  return mappingCommand(workspaceId, async (ctx, access, model, store) => {
    const mapping = byId(model.mappings, input?.mappingId);
    const events = mapping ? await store.changeEvents.listForMapping(access.workspace.id, mapping.id) : [];
    const contentAuthorId = mapping ? lastContentEditor(mapping, events) : ctx.actorId;
    const result = setMappingStatus(ctx, access, { mapping, contentAuthorId }, input);
    return result.ok ? { ...result, value: { version: result.value.mapping.version } } : result;
  });
}

export async function deleteMappingAction(workspaceId: string, input: { mappingId: string; expectedVersion: number }): Promise<ActionResult<null>> {
  return mappingCommand(workspaceId, async (ctx, access, model, store) => {
    const [labelLinks, requirementLinks] = await Promise.all([store.labels.listLinks(access.workspace.id), store.requirements.listLinks(access.workspace.id)]);
    const result = deleteMapping(ctx, access, { ...mappingState(model, input?.mappingId), labelLinks, requirementLinks }, input);
    return result.ok ? { ...result, value: null } : result;
  });
}

/** “Split into separate mappings” (D-49): one direct mapping per input. */
export async function splitMappingAction(
  workspaceId: string,
  input: { mappingId: string; expectedVersion: number },
): Promise<ActionResult<Saved<{ mappings: number; notice: string | null }>>> {
  return mappingCommand(workspaceId, (ctx, access, model) => {
    const result = splitMapping(ctx, access, mappingState(model, input?.mappingId), input);
    // the kept mapping's version: its next save sends it (slice 10a, F16)
    return result.ok ? { ...result, value: { mappings: result.value.newMappingIds.length + 1, notice: result.value.notice, version: result.value.mapping.version } } : result;
  });
}

/**
 * “Merge mappings” (D-49): mappings of one attribute become one transformation with the given rule. The answer carries
 * the versions it wrote (slice 10a: a save over several rows).
 */
export async function mergeMappingsAction(workspaceId: string, input: MergeMappingsInput): Promise<ActionResult<{ mappingId: Uuid }>> {
  return mappingCommand(workspaceId, async (ctx, access, model, store) => {
    const ids = new Set(Array.isArray(input?.mappings) ? input.mappings.map((m) => m?.mappingId) : []);
    const [labelLinks, requirementLinks] = await Promise.all([store.labels.listLinks(access.workspace.id), store.requirements.listLinks(access.workspace.id)]);
    const result = mergeMappings(
      ctx,
      access,
      { mappings: model.mappings.filter((m) => ids.has(m.id)), inputs: model.mappingInputs.filter((i) => ids.has(i.mapping_id)), labelLinks, requirementLinks },
      input,
    );
    return result.ok ? { ...result, value: { mappingId: result.value.mapping.id } } : result;
  }, { versions: true });
}
