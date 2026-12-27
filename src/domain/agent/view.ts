// What the screens of the agents' access show (slice 65, step 3b), as plain data for the browser: the person's tokens and
// the workspaces to pick from («Access tokens…»), and the workspace's box in Settings. Never a hash, never a token.

import type { Uuid } from "../ids";
import type { Timestamp, WorkspaceRole } from "../types";

/**
 * One workspace of a token as it is now: read; its switch is off; the person is no longer a member; its organization's
 * password changed since (local); its organization is locked in this session (its name is not shown); deleted.
 */
export type TokenReach = "on" | "off" | "left" | "ended" | "locked" | "deleted";

export interface TokenWorkspaceView {
  readonly id: Uuid;
  /** Null where the person may not see it: `left`, `locked`, `deleted`. */
  readonly name: string | null;
  readonly reach: TokenReach;
}

export interface TokenView {
  readonly id: Uuid;
  readonly name: string;
  readonly createdAt: Timestamp;
  readonly expiresAt: Timestamp;
  readonly expired: boolean;
  readonly lastUsedAt: Timestamp | null;
  /** The workspaces it was made for, by name; the help's example, which every token reads, is not among them. */
  readonly workspaces: readonly TokenWorkspaceView[];
}

/** A workspace the person may give a token; `on`: agents may read it now. */
export interface TokenChoice {
  readonly id: Uuid;
  readonly name: string;
  readonly organization: string;
  readonly role: WorkspaceRole;
  readonly archived: boolean;
  readonly on: boolean;
}

export interface TokensView {
  /** Not revoked, the newest first. */
  readonly tokens: readonly TokenView[];
  readonly choices: readonly TokenChoice[];
  /** The help's example's name. */
  readonly example: string;
  /** The local server: an organization's new password ends tokens there. */
  readonly local: boolean;
}

/** How many calls «Last reads» shows. */
export const LAST_READS = 5;

export interface AgentBoxView {
  readonly workspaceId: Uuid;
  readonly name: string;
  readonly client: string | null;
  readonly archived: boolean;
  /** The help's example: always readable, no switch. */
  readonly example: boolean;
  /** The person is an owner or an admin here. */
  readonly manages: boolean;
  /** Who turned it on and when, or null while it is off. */
  readonly on: { readonly by: string; readonly at: Timestamp } | null;
  /** The working tokens, of everyone, that list the workspace. */
  readonly tokens: number;
  /** The last calls, for owners and admins only; else null. `chat`: from the chat «Ask the agent», with no token (slice 70). */
  readonly reads: readonly { readonly id: Uuid; readonly at: Timestamp; readonly who: string; readonly tool: string; readonly chat: boolean }[] | null;
}
