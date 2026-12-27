import "server-only";
// A person's side of an agent's access (slice 65, steps 3a and 3b): the workspace's switch, making a token, revoking it, and
// what the two screens read. The browser calls them through `src/app/_actions/agent-access.ts`. The token is in
// `makeToken`'s answer once and nowhere else; the domain and the store get its SHA-256.

import { STORE_SCHEMA } from "@/compose";
import { EXAMPLE_IDS, getDataStore, isExampleWorkspace, isPostgresMode, type DataStore } from "@/data";
import { AGENT_READ_OFF, isAgentReadOn } from "@/data/agent-read";
import { endedByPassword, tokenLive, type AccessToken } from "@/domain/agent/access";
import { LAST_READS, type AgentBoxView, type TokenChoice, type TokenReach, type TokensView } from "@/domain/agent/view";
import type { CommandContext, CommandResult } from "@/domain/changes";
import { createAccessToken, revokeAccessToken, setAgentRead, type MadeToken } from "@/domain/commands/agent-access";
import { uuidv7, type Uuid } from "@/domain/ids";
import { can, isArchived, type WorkspaceAccess } from "@/domain/permissions";
import type { AppUser } from "@/domain/types";
import { recordingStore } from "./checked-access";
import { retryWhenStale } from "./fresh-retry";
import { newLinkToken } from "./link-tokens";
import type { ActionResult } from "./run-command";
import type { Session } from "./session";
import { lockedRefusal } from "./unlock";

type Refusal = Extract<ActionResult, { ok: false }>;
const off = (): Refusal => ({ ok: false, code: "invalid", message: AGENT_READ_OFF });
const noWorkspace = (): Refusal => ({ ok: false, code: "not_found", message: "This workspace does not exist." });

/** One write as the person: its command built from fresh reads, again when a row changed meanwhile, and applied. */
async function write<T>(session: Session, build: (ctx: CommandContext, store: DataStore) => Promise<CommandResult<T> | Refusal>): Promise<ActionResult<T>> {
  const store = getDataStore(STORE_SCHEMA);
  return retryWhenStale(
    async (): Promise<ActionResult<T>> => {
      const recorded = recordingStore(store, session.user.id);
      const result = await build({ actorId: session.user.id, now: new Date().toISOString(), newId: () => uuidv7() }, recorded.store);
      if (!result.ok) return "error" in result ? { ok: false, ...result.error } : result;
      const applied = await store.apply(result.writeSet, { access: recorded.checkedFor(result.writeSet.events[0]?.workspace_id) });
      return applied.ok ? { ok: true, value: result.value } : { ok: false, ...applied.error };
    },
    (r) => !r.ok && r.code === "stale_version",
  );
}

/** The person's access to a workspace in an organization this session has unlocked, or the refusal. */
async function accessTo(session: Session, store: DataStore, workspaceId: Uuid): Promise<WorkspaceAccess | Refusal> {
  const workspace = await store.workspaces.get(workspaceId);
  if (!workspace) return noWorkspace();
  const locked = await lockedRefusal(store, session.unlocked, workspace.organization_id);
  return locked ?? { workspace, member: await store.workspaces.getMember(workspaceId, session.user.id) };
}

/** Lets agents read a workspace, or stops them; its owners and admins. */
export async function switchAgentRead(session: Session, workspaceId: Uuid, on: boolean): Promise<ActionResult<{ on: boolean }>> {
  if (!isAgentReadOn()) return off();
  return write(session, async (ctx, store) => {
    const access = await accessTo(session, store, workspaceId);
    return "ok" in access ? access : setAgentRead(ctx, access, await store.agentAccess.switchOf(workspaceId), { on });
  });
}

/** A new token for the person, with the token itself, this once. Every token reads the help's example, so it is never stored. */
export async function makeToken(session: Session, input: { name: string; workspaceIds: readonly Uuid[]; days?: number }): Promise<ActionResult<MadeToken & { token: string }>> {
  if (!isAgentReadOn()) return off();
  const { token, tokenHash } = newLinkToken();
  const workspaceIds = [...new Set(input.workspaceIds)].filter((id) => !isExampleWorkspace(id));
  const made = await write<MadeToken>(session, async (ctx, store) => {
    const accesses: WorkspaceAccess[] = [];
    for (const id of workspaceIds) {
      const access = await accessTo(session, store, id);
      if ("ok" in access) return access;
      accesses.push(access);
    }
    const own = (await store.agentAccess.tokensOfUser(ctx.actorId)).map((t) => t.token);
    return createAccessToken(ctx, accesses, own, { ...input, workspaceIds, tokenHash });
  });
  return made.ok ? { ok: true, value: { ...made.value, token } } : made;
}

/** Revokes the person's own token at once; an archived workspace or a locked organization never stands in the way. */
export async function revokeToken(session: Session, tokenId: Uuid): Promise<ActionResult<{ tokenId: Uuid }>> {
  if (!isAgentReadOn()) return off();
  return write(session, async (ctx, store) => revokeAccessToken(ctx, (await store.agentAccess.tokensOfUser(ctx.actorId)).find((t) => t.token.id === tokenId) ?? null));
}

/** When the organization's password last changed: the local adapter's only, online it has none (D-58, DB5). */
const passwordChangedAt = async (store: DataStore, organizationId: Uuid) => (isPostgresMode() ? null : ((await store.organizations.getAccess(organizationId))?.changed_at ?? null));

/** What a token's workspace is to it now, for its person in this session; the name only where they may see it. */
async function reachOf(store: DataStore, session: Session, token: AccessToken, workspaceId: Uuid): Promise<{ id: Uuid; name: string | null; reach: TokenReach }> {
  const workspace = await store.workspaces.get(workspaceId);
  if (!workspace) return { id: workspaceId, name: null, reach: "deleted" };
  const [member, on, changedAt] = await Promise.all([
    store.workspaces.getMember(workspaceId, token.user_id),
    store.agentAccess.switchOf(workspaceId),
    passwordChangedAt(store, workspace.organization_id),
  ]);
  if (!member) return { id: workspaceId, name: null, reach: "left" };
  if (!session.unlocked.has(workspace.organization_id)) return { id: workspaceId, name: null, reach: "locked" };
  return { id: workspaceId, name: workspace.name, reach: endedByPassword(token, { passwordChangedAt: changedAt }) ? "ended" : on ? "on" : "off" };
}

/** The person's tokens that are not revoked, and the workspaces they may give a new one. */
export async function tokensView(session: Session, now = new Date().toISOString()): Promise<ActionResult<TokensView>> {
  if (!isAgentReadOn()) return off();
  const store = getDataStore(STORE_SCHEMA);
  const [own, workspaces, organizations, example] = await Promise.all([
    store.agentAccess.tokensOfUser(session.user.id),
    store.workspaces.listForUser(session.user.id),
    store.organizations.listForUser(session.user.id),
    store.workspaces.get(EXAMPLE_IDS.workspace),
  ]);
  const shown = own.filter((t) => t.token.revoked_at === null).sort((a, b) => b.token.created_at.localeCompare(a.token.created_at));
  const byName = (a: { name: string | null }, b: { name: string | null }) => (a.name === null ? 1 : b.name === null ? -1 : a.name.localeCompare(b.name));
  const tokens = await Promise.all(
    shown.map(async ({ token, workspaceIds }) => ({
      id: token.id,
      name: token.name,
      createdAt: token.created_at,
      expiresAt: token.expires_at,
      expired: !tokenLive(token, now),
      lastUsedAt: token.last_used_at,
      workspaces: (await Promise.all(workspaceIds.map((id) => reachOf(store, session, token, id)))).sort(byName),
    })),
  );
  // the workspaces of an organization this session has not unlocked are not offered, as their pages are not (D-58)
  const choices = await Promise.all(
    workspaces
      .filter((w) => session.unlocked.has(w.organization_id))
      .map(async (w): Promise<TokenChoice | null> => {
        const [member, on] = await Promise.all([store.workspaces.getMember(w.id, session.user.id), store.agentAccess.switchOf(w.id)]);
        return member && { id: w.id, name: w.name, organization: organizations.find((o) => o.id === w.organization_id)?.name ?? "", role: member.role, archived: isArchived(w), on: on !== null };
      }),
  );
  return { ok: true, value: { tokens, choices: choices.filter((c) => c !== null), example: example?.name ?? "", local: !isPostgresMode() } };
}

/**
 * The box «Agent access (read)» of a workspace's Settings, or null while this server takes no agents. `people`: whom the
 * workspace's pages may name (F10). The last calls are read for owners and admins only.
 */
export async function agentBoxView(access: WorkspaceAccess, people: readonly AppUser[], now = new Date().toISOString()): Promise<AgentBoxView | null> {
  if (!isAgentReadOn()) return null;
  const { workspace } = access;
  const base = { workspaceId: workspace.id, name: workspace.name, client: workspace.client_name, archived: isArchived(workspace), example: isExampleWorkspace(workspace.id), manages: can(access, "workspace.stop_agent_read") };
  if (base.example) return { ...base, on: null, tokens: 0, reads: null };
  const store = getDataStore(STORE_SCHEMA);
  const [row, tokens, changedAt, calls] = await Promise.all([
    store.agentAccess.switchOf(workspace.id),
    store.agentAccess.tokensOfWorkspace(workspace.id),
    passwordChangedAt(store, workspace.organization_id),
    base.manages ? store.agentAccess.lastCalls(workspace.id, LAST_READS) : null,
  ]);
  const working = tokens.filter(({ token }) => tokenLive(token, now) && !endedByPassword(token, { passwordChangedAt: changedAt }));
  const members = await Promise.all(working.map(({ token }) => store.workspaces.getMember(workspace.id, token.user_id)));
  // a member who left without ever writing here is not among the workspace's people, but their calls stay in its log
  const named = async (id: Uuid) => (people.find((p) => p.id === id) ?? (await store.users.get(id)))?.display_name ?? "";
  return {
    ...base,
    on: row && { by: await named(row.created_by), at: row.created_at },
    tokens: members.filter((m) => m !== null).length,
    reads: calls && (await Promise.all(calls.map(async (c) => ({ id: c.id, at: c.occurred_at, who: await named(c.user_id), tool: c.tool, chat: c.access_token_id === null })))),
  };
}
