import "server-only";
// Who an agent's request reads for (slice 65, step 3a; A3, A7): the request's bearer token, no cookie. The token is hashed
// at once and only its hash is looked up; neither is ever logged. Asked again at every request, from what is stored now:
// the token is neither revoked nor expired; for each workspace it was made for, the workspace is live, the person is
// still a member and the workspace's switch is on, and (local adapter) its organization's password has not changed since
// the token was made (D-58: that password is the session's proof there). The help's example needs none of the three.

import { STORE_SCHEMA } from "@/compose";
import type { AgentReader } from "@/compose/agent-read";
import { EXAMPLE_IDS, getDataStore, isPostgresMode, type DataStore } from "@/data";
import { lastUsedDue, tokenLive, tokenWorkspaces, type AccessToken, type TokenWorkspace } from "@/domain/agent/access";
import type { Uuid } from "@/domain/ids";
import { hashOfToken } from "./link-tokens";

export interface AgentSession {
  readonly token: AccessToken;
  readonly reader: AgentReader;
}

/** The token of an `Authorization: Bearer …` header, or null. */
const bearerOf = (request: Request): string | null => /^Bearer +(\S+) *$/i.exec(request.headers.get("authorization") ?? "")?.[1] ?? null;

/** What the checks need to know about one workspace of the token; null when it is gone. */
async function workspaceNow(store: DataStore, userId: Uuid, workspaceId: Uuid): Promise<TokenWorkspace | null> {
  const workspace = await store.workspaces.get(workspaceId);
  if (!workspace) return null;
  const [member, on, password] = await Promise.all([
    store.workspaces.getMember(workspaceId, userId),
    store.agentAccess.switchOf(workspaceId),
    // online people sign in with their own account; an organization has no password there (DB5)
    isPostgresMode() ? null : store.organizations.getAccess(workspace.organization_id),
  ]);
  return { workspace, member: member !== null, on: on !== null, passwordChangedAt: password?.changed_at ?? null };
}

/** The session of an agent's request, or null: no token, an unknown, altered, expired, revoked or ended one. */
export async function agentSession(request: Request, now = new Date().toISOString()): Promise<AgentSession | null> {
  const tokenHash = hashOfToken(bearerOf(request));
  if (!tokenHash) return null;
  const store = getDataStore(STORE_SCHEMA);
  const read = await store.agentAccess.tokenByHash(tokenHash);
  if (!read || !tokenLive(read.token, now)) return null;
  const { token } = read;
  const all = await Promise.all(read.workspaceIds.map((id) => workspaceNow(store, token.user_id, id)));
  const workspaces = tokenWorkspaces(token, all.filter((w) => w !== null));
  if (!workspaces) return null;
  if (lastUsedDue(token, now)) await store.agentAccess.used(token.id, now);
  const example = await store.workspaces.get(EXAMPLE_IDS.workspace);
  return { token, reader: { store, workspaces: example ? [...workspaces, example] : workspaces } };
}
