// The commands of an agent's read access (slice 65, step 3a): the workspace's switch, making a token and revoking it. The
// server makes the token and hands these commands only its SHA-256 (`tokenHash`), as an invitation's (AD-40). Their change
// events never hold the hash (`SECRET_COLUMNS`); none is an undo step.

import { z } from "zod";
import { tokenLive, type AccessToken, type AgentReadWorkspace, type TokenRead } from "../agent/access";
import { buildWriteSet, fail, newRowColumns, type CommandContext, type CommandResult, type Write } from "../changes";
import { domainError, notFound } from "../errors";
import type { Uuid } from "../ids";
import { checkPermission, type WorkspaceAccess } from "../permissions";
import { parseInput, uuidSchema } from "../validation";
import { begin, done, softDelete } from "./shared";

/** How long a token works: 30 days, or 90. */
export const TOKEN_DAYS = [30, 90] as const;
const DAY_MS = 24 * 3_600_000;

export const TOKEN_REVOKED_ALREADY = "This token is revoked already.";
export const SWITCH_UNCHANGED = (on: boolean) => `Agents ${on ? "may read this workspace" : "cannot read this workspace"} already.`;

const switchInput = z.object({ on: z.boolean() }).strict();

/** The person already has a working token of this name (step 3b): the list tells tokens apart by their names. */
export const TOKEN_NAME_TAKEN = (name: string) => `You already have a token called «${name}». Choose another name.`;
const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Turns the workspace's switch on or off: its owners and admins. On as its other settings, so never in an archived
 * workspace; off always, there too (AD-52). `row`: its live row, or null.
 */
export function setAgentRead(ctx: CommandContext, access: WorkspaceAccess, row: AgentReadWorkspace | null, input: unknown): CommandResult<{ on: boolean }> {
  const stops = switchInput.safeParse(input).data?.on === false;
  const parsed = begin(access, stops ? "workspace.stop_agent_read" : "workspace.edit_settings", switchInput, input);
  if (!parsed.ok) return fail(parsed.error);
  const { on } = parsed.data;
  if (on === (row !== null)) return fail(domainError("invalid", SWITCH_UNCHANGED(on)));
  const write: Write = row
    ? softDelete(ctx, "agent_read_workspace", row)
    : { kind: "insert", table: "agent_read_workspace", row: { ...newRowColumns(ctx), workspace_id: access.workspace.id } };
  return done(ctx, access, { on }, [write]);
}

const createInput = z
  .object({
    name: z.string().trim().min(1, "Give the token a name.").max(80, "The name can have at most 80 characters."),
    workspaceIds: z.array(uuidSchema).max(100, "At most 100 workspaces."),
    days: z.union([z.literal(TOKEN_DAYS[0]), z.literal(TOKEN_DAYS[1])], "Choose 30 or 90 days.").default(TOKEN_DAYS[0]),
    tokenHash: z.string().regex(/^[0-9a-f]{64}$/, "Not a token's hash."),
  })
  .strict();

export interface MadeToken {
  tokenId: Uuid;
  name: string;
  expiresAt: string;
}

/**
 * A token for the actor, for workspaces they are a member of (any role, an archived one too: a token only reads). Whether
 * agents may read a workspace is its switch's, asked at every call. Without a workspace it reads the help's example only,
 * which every token reads and which has no row here; then there is no workspace's log to write into, as for a revoke.
 * `own`: the person's tokens; the name of one that still works is taken.
 */
export function createAccessToken(ctx: CommandContext, accesses: readonly WorkspaceAccess[], own: readonly AccessToken[], input: unknown): CommandResult<MadeToken> {
  const parsed = parseInput(createInput, input);
  if (!parsed.ok) return fail(parsed.error);
  const { name, days, tokenHash } = parsed.data;
  const taken = own.find((t) => t.user_id === ctx.actorId && tokenLive(t, ctx.now) && sameName(t.name, name));
  if (taken) return fail(domainError("conflict", TOKEN_NAME_TAKEN(name)));
  const ids = [...new Set(parsed.data.workspaceIds)];
  for (const id of ids) {
    const access = accesses.find((a) => a.workspace.id === id);
    if (!access) return fail(notFound("workspace"));
    if (access.member && access.member.user_id !== ctx.actorId) return fail(notFound("workspace"));
    const denied = checkPermission(access, "workspace.view");
    if (denied) return fail(denied);
  }
  const row: AccessToken = {
    id: ctx.newId(),
    user_id: ctx.actorId,
    name,
    token_hash: tokenHash,
    created_at: ctx.now,
    expires_at: new Date(Date.parse(ctx.now) + days * DAY_MS).toISOString(),
    revoked_at: null,
    last_used_at: null,
  };
  const writeSet = buildWriteSet(ctx, ids[0] ?? row.id, [
    { kind: "insert", table: "access_token", row },
    ...ids.map((workspace_id): Write => ({ kind: "insert", table: "access_token_workspace", row: { access_token_id: row.id, workspace_id, created_at: ctx.now } })),
  ]);
  // each workspace's log says only that the token reads that workspace; the token itself is in the first one's
  writeSet.events = ids.length ? writeSet.events.map((e, i) => (i === 0 ? e : { ...e, workspace_id: ids[i - 1]! })) : [];
  return { ok: true, value: { tokenId: row.id, name, expiresAt: row.expires_at }, writeSet };
}

/**
 * Revokes the actor's own token, always: no workspace is asked, so an archived or deleted one, a locked organization or a
 * lost membership does not stand in the way. Its change event goes into the log of the token's first workspace; a token
 * left without any (its workspaces' rows were replaced by a restore) has no log to go into.
 */
export function revokeAccessToken(ctx: CommandContext, read: TokenRead | null): CommandResult<{ tokenId: Uuid }> {
  if (!read || read.token.user_id !== ctx.actorId) return fail(notFound("token"));
  const { token, workspaceIds } = read;
  if (token.revoked_at !== null) return fail(domainError("invalid", TOKEN_REVOKED_ALREADY));
  const writeSet = buildWriteSet(ctx, workspaceIds[0] ?? token.id, [{ kind: "update", table: "access_token", before: token, row: { ...token, revoked_at: ctx.now } }]);
  if (!workspaceIds.length) writeSet.events = [];
  return { ok: true, value: { tokenId: token.id }, writeSet };
}
