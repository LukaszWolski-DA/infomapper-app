"use server";

// Naming rules (slice 63, D-108): a kind's rule, the preset «Data warehouse» and clearing them, edited in the Metadata
// conventions tab; «Rename to …» on a model check line (the project home, the panels). Each is one write through its
// domain command (AD-23), one change group, one undo step; the commands check the role and the archive.

import { revalidatePath } from "next/cache";
import type { DataStore } from "@/data";
import { DATA_WAREHOUSE_PRESET, storeNamingKindOf } from "@/compose/naming";
import type { CommandContext, CommandResult } from "@/domain/changes";
import {
  applyNamingPreset,
  clearNamingRules,
  renameToProposal,
  setNamingRule,
  type RenameToProposalInput,
  type SetNamingRuleInput,
} from "@/domain/commands/naming";
import type { NameTarget } from "@/domain/model/checks";
import type { Uuid } from "@/domain/ids";
import type { WorkspaceAccess } from "@/domain/permissions";
import type { WorkspaceModel } from "@/domain/types";
import { runCommand, type ActionResult, type Saved } from "../_lib/run-command";

const NOT_FOUND = { ok: false as const, error: { code: "not_found" as const, message: "This workspace does not exist." } };

async function loadAccess(store: DataStore, workspaceId: unknown, userId: Uuid): Promise<WorkspaceAccess | null> {
  if (typeof workspaceId !== "string") return null;
  const workspace = await store.workspaces.get(workspaceId);
  if (!workspace) return null;
  return { workspace, member: await store.workspaces.getMember(workspace.id, userId) };
}

/** Runs a command with the workspace's model; on success the pages are fresh again (the lines and the box show it). */
async function command<T>(
  workspaceId: unknown,
  build: (ctx: CommandContext, access: WorkspaceAccess, model: WorkspaceModel, store: DataStore) => Promise<CommandResult<T>> | CommandResult<T>,
): Promise<ActionResult<T>> {
  const result = await runCommand<T>(async (ctx, store, user) => {
    const access = await loadAccess(store, workspaceId, user.id);
    if (!access) return NOT_FOUND;
    return build(ctx, access, await store.model.load(access.workspace.id), store);
  });
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

/** A kind's style, length or suffixes: the row made on its first change (`expectedVersion` null). */
export async function setNamingRuleAction(workspaceId: string, input: SetNamingRuleInput): Promise<ActionResult<Saved<{ id: string }>>> {
  return command(workspaceId, (ctx, access, m) => {
    const r = setNamingRule(ctx, access, { rules: m.namingRules }, input);
    return r.ok ? { ...r, value: { id: r.value.rule.id, version: r.value.rule.version } } : r;
  });
}

/** «Use a preset: Data warehouse» (N7): every kind, InfoCube's too (D-S7 a). */
export async function applyNamingPresetAction(workspaceId: string): Promise<ActionResult<{ rules: number }>> {
  return command(workspaceId, (ctx, access, m) => {
    const r = applyNamingPreset(ctx, access, { rules: m.namingRules }, {}, DATA_WAREHOUSE_PRESET);
    return r.ok ? { ...r, value: { rules: r.value.rules.length } } : r;
  });
}

/** «Clear the rules». */
export async function clearNamingRulesAction(workspaceId: string): Promise<ActionResult<{ cleared: number }>> {
  return command(workspaceId, (ctx, access, m) => clearNamingRules(ctx, access, { rules: m.namingRules }, {}));
}

/** «Rename to {name}» (N6, D-T2): the proposal computed again on the server; refused when it changed or is taken. */
export async function renameToProposalAction(
  workspaceId: string,
  input: RenameToProposalInput,
): Promise<ActionResult<Saved<{ target: NameTarget; id: string; from: string; to: string }>>> {
  return command(workspaceId, async (ctx, access, m, store) =>
    renameToProposal(ctx, access, { model: m, kindOf: await storeNamingKindOf(store, access.workspace, m) }, input),
  );
}
