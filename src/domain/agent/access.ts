// Who an agent reads for (slice 65, step 3a; A3, A7, A12): the workspace's switch, a person's access tokens with their
// workspaces, and the log of the agents' calls. The rows' types, when a token counts, and which workspaces it reads now.
// Pure: the server hashes tokens and hands on only the hash (`src/app/_lib/agent-session.ts`).
//
// The tables join the store as a module's do (AD-33): absent from the local file until their first row, so its format
// stays as it is and a file or a database without them works while `INFOMAPPER_AGENT_READ` is unset.

import type { BaselineFlag } from "../baseline/tables";
import type { ModuleTableClass } from "../commands/undo";
import type { Uuid } from "../ids";
import type { StandardColumns, Timestamp, Workspace } from "../types";

/** The switch «agents may read this workspace»: on while the workspace has a live row, off without one (the default). */
export type AgentReadWorkspace = StandardColumns;

/** A person's access token for an agent: its SHA-256 only (`SECRET_COLUMNS`), never the token. */
export interface AccessToken {
  id: Uuid;
  /** The person it reads for, who made it. */
  user_id: Uuid;
  name: string;
  token_hash: string;
  created_at: Timestamp;
  expires_at: Timestamp;
  revoked_at: Timestamp | null;
  /** When an agent last used it, to a few minutes (`LAST_USED_STEP_MS`); no change event. */
  last_used_at: Timestamp | null;
}

/** A workspace a token may read, fixed when the token is made. */
export interface AccessTokenWorkspace {
  access_token_id: Uuid;
  workspace_id: Uuid;
  created_at: Timestamp;
}

/** One call of an agent: who, which tool, which workspace, when. Never what was asked or answered. */
export interface AgentCall {
  id: Uuid;
  /** Null: the chat «Ask the agent», which reads with the person's own session (slice 70). */
  access_token_id: Uuid | null;
  user_id: Uuid;
  tool: string;
  /** Null when the tool names no workspace, or one this token does not read. */
  workspace_id: Uuid | null;
  occurred_at: Timestamp;
}

export interface AgentAccessRows {
  agent_read_workspace: AgentReadWorkspace;
  access_token: AccessToken;
  access_token_workspace: AccessTokenWorkspace;
}
export type AgentAccessTable = keyof AgentAccessRows;

declare module "@/domain/types" {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the augmentation adds the agent's tables
  interface WritableRows extends AgentAccessRows {}
}

/** People's and workspaces' settings: never an undo step, never in a baseline. */
export const AGENT_ACCESS_UNDO: Readonly<Record<AgentAccessTable, ModuleTableClass>> = {
  agent_read_workspace: "outside undo",
  access_token: "outside undo",
  access_token_workspace: "outside undo",
};
export const AGENT_ACCESS_BASELINE: Readonly<Record<AgentAccessTable, BaselineFlag>> = { agent_read_workspace: "out", access_token: "out", access_token_workspace: "out" };
export const AGENT_ACCESS_TABLES = Object.keys(AGENT_ACCESS_UNDO) as AgentAccessTable[];

/** A token with the workspaces it was made for. */
export interface TokenRead {
  readonly token: AccessToken;
  readonly workspaceIds: readonly Uuid[];
}

/** `last_used_at` is written again only when it is this old: an agent makes many calls in a row. */
export const LAST_USED_STEP_MS = 5 * 60_000;
export const lastUsedDue = (token: AccessToken, now: Timestamp): boolean => token.last_used_at === null || Date.parse(now) - Date.parse(token.last_used_at) >= LAST_USED_STEP_MS;

/** Whether the token works at `now`: neither revoked nor expired. */
export const tokenLive = (token: AccessToken, now: Timestamp): boolean => token.revoked_at === null && Date.parse(token.expires_at) > Date.parse(now);

/** What the server read about one workspace of a token, at this call. */
export interface TokenWorkspace {
  readonly workspace: Workspace;
  /** The person is a member of it now. */
  readonly member: boolean;
  /** Its switch is on. */
  readonly on: boolean;
  /** When its organization's password last changed (the local adapter only; null: it has none). */
  readonly passwordChangedAt: Timestamp | null;
}

/** An organization's new password ends the tokens made before it, for that organization's workspaces. */
export const endedByPassword = (token: AccessToken, w: Pick<TokenWorkspace, "passwordChangedAt">) => w.passwordChangedAt !== null && Date.parse(token.created_at) <= Date.parse(w.passwordChangedAt);

/**
 * The workspaces the token reads now, or null when it no longer works: every workspace it was made for is in an
 * organization whose password changed since.
 */
export function tokenWorkspaces(token: AccessToken, all: readonly TokenWorkspace[]): Workspace[] | null {
  if (all.length && all.every((w) => endedByPassword(token, w))) return null;
  return all.filter((w) => !endedByPassword(token, w) && w.member && w.on).map((w) => w.workspace);
}
