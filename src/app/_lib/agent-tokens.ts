import "server-only";
// A person's side of an agent's access (slice 65, step 3a): the workspace's switch, making a token, revoking it. Server
// functions, not server actions: nothing in the browser calls them until step 3b's screen. The token is in `makeToken`'s
// answer once and nowhere else; the domain and the store get its SHA-256.

import { STORE_SCHEMA } from "@/compose";
import { getDataStore, isExampleWorkspace, type DataStore } from "@/data";
import { AGENT_READ_OFF, isAgentReadOn } from "@/data/agent-read";
import type { CommandContext, CommandResult } from "@/domain/changes";
import { createAccessToken, revokeAccessToken, setAgentRead, type MadeToken } from "@/domain/commands/agent-access";
import { uuidv7, type Uuid } from "@/domain/ids";
import type { WorkspaceAccess } from "@/domain/permissions";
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

/** A new token for the person, with the token itself, this once. The help's example is always readable and never chosen. */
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
    return createAccessToken(ctx, accesses, { ...input, workspaceIds, tokenHash });
  });
  return made.ok ? { ok: true, value: { ...made.value, token } } : made;
}

/** Revokes the person's own token at once; an archived workspace or a locked organization never stands in the way. */
export async function revokeToken(session: Session, tokenId: Uuid): Promise<ActionResult<{ tokenId: Uuid }>> {
  if (!isAgentReadOn()) return off();
  return write(session, async (ctx, store) => revokeAccessToken(ctx, (await store.agentAccess.tokensOfUser(ctx.actorId)).find((t) => t.token.id === tokenId) ?? null));
}
