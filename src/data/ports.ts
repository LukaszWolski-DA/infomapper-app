// Repository interfaces (AD-19). The app talks to stored data only through these.
// Adapters: the local JSON file (src/data/local, AD-29) and Postgres (src/data/postgres; reads since slice 29, writes since slice 30).
// Every read of workspace data takes the workspace id and filters on it. Soft-deleted rows are never returned.

import type { WriteSet } from "@/domain/changes";
import type { CheckedAccess } from "@/domain/commands/access-check";
import type { WorkspaceRows } from "@/domain/commands/undo";
import type { DomainError } from "@/domain/errors";
import type { Uuid } from "@/domain/ids";
import type { HistoryChange, UndoState, UndoStep } from "@/domain/model/undo-history";
import type { MappingLog } from "@/domain/model/mapping-rules";
import type { WorkspaceSnapshot } from "@/domain/model/workspace-model";
import type { BaselineContent } from "@/domain/baseline/content";
import type { AgentCall, AgentReadWorkspace, TokenRead } from "@/domain/agent/access";
import type { CatalogRead, CatalogScope } from "@/domain/catalog/read";
import type { CatalogEditorRow, CatalogOrganization } from "@/domain/permissions";
import type {
  AppUser,
  Baseline,
  Canvas,
  CanvasItem,
  ChangeEvent,
  Frame,
  Invitation,
  Label,
  LabelLink,
  Note,
  ModuleTable,
  Organization,
  OrganizationAccess,
  OrganizationLicence,
  OrganizationMember,
  PasswordReset,
  Project,
  ProjectCanvas,
  CanvasTabHidden,
  ProjectPinnedLabel,
  Requirement,
  RequirementLink,
  SourceChange,
  SourceImport,
  Workspace,
  WorkspaceMember,
  WritableRows,
  WorkspaceModel,
} from "@/domain/types";

export type { WorkspaceModel } from "@/domain/types";

export interface UserRepository {
  list(): Promise<AppUser[]>;
  get(userId: Uuid): Promise<AppUser | null>;
  /** The account with this e-mail address (compared as stored: trimmed, lower case), or null. */
  getByEmail(email: string): Promise<AppUser | null>;
  /**
   * The person a Supabase Auth account is linked to (`app_user.auth_user_id`, slice 29, L3), or null. On Postgres only:
   * the local adapter has no accounts and always answers null.
   */
  getByAuthUserId(authUserId: Uuid): Promise<AppUser | null>;
  /**
   * The Supabase Auth account linked to the person (slice 33, D5), or null; the one read that hands it out, for the link
   * pages' commands only. The local adapter has no accounts and always answers null.
   */
  getAuthUserId(userId: Uuid): Promise<Uuid | null>;
  /**
   * The people a workspace's pages may name (slice 8, F10): its members and everyone with a change event in it, removed
   * people included, so earlier work keeps its author's name. Never anyone else.
   */
  listForWorkspace(workspaceId: Uuid): Promise<AppUser[]>;
}

/**
 * Hashing and checking organization passwords (slice 8, F19). Server only: the adapter (scrypt from `node:crypto`,
 * `src/data/password.ts`, step 3) stores parameters, salt and key in one string and compares in constant time. The
 * domain never calls it; its commands take the hash as opaque input. Neither the password nor the hash is ever logged.
 */
export interface PasswordHasher {
  hash(password: string): Promise<string>;
  verify(password: string, stored: string): Promise<boolean>;
}

export interface OrganizationRepository {
  get(organizationId: Uuid): Promise<Organization | null>;
  /** Organizations the user is a member of, or a guest in through a workspace membership. */
  listForUser(userId: Uuid): Promise<Organization[]>;
  getMember(organizationId: Uuid, userId: Uuid): Promise<OrganizationMember | null>;
  /** All organization memberships of the given users (to tell guests apart). */
  listMembershipsOfUsers(userIds: readonly Uuid[]): Promise<OrganizationMember[]>;
  /**
   * The organization's access row with its password hash (slice 8, F5). Server only: the hash never goes into page
   * data, an action's result or a log line.
   */
  getAccess(organizationId: Uuid): Promise<OrganizationAccess | null>;
  /** The organization's live licences (slice 15a, C-7): one per module it may use. */
  listLicences(organizationId: Uuid): Promise<OrganizationLicence[]>;
}

/**
 * A module's tables, read by name (slice 15a, AD-33): the store knows them from the composition root's schema. A table
 * not in the file yet has no rows.
 */
export interface ModuleRowRepository {
  /** The workspace's live rows of the table. */
  list<T extends ModuleTable>(workspaceId: Uuid, table: T): Promise<WritableRows[T][]>;
}

export interface WorkspaceRepository {
  get(workspaceId: Uuid): Promise<Workspace | null>;
  /** Workspaces the user is a member of. */
  listForUser(userId: Uuid): Promise<Workspace[]>;
  getMember(workspaceId: Uuid, userId: Uuid): Promise<WorkspaceMember | null>;
  listMembers(workspaceId: Uuid): Promise<WorkspaceMember[]>;
}

/**
 * Invitations by link (slice 33, AD-40). A link's page finds its invitation by the hash of its token, whatever its
 * workspace: the token is the only key it has.
 */
export interface InvitationRepository {
  /** The workspace's invitations neither accepted nor revoked, expired ones included (D6), in the stored order. */
  listOpen(workspaceId: Uuid): Promise<Invitation[]>;
  /** One of the workspace's invitations, in any state. */
  get(workspaceId: Uuid, invitationId: Uuid): Promise<Invitation | null>;
  /** The invitation whose token has this SHA-256, in any state, or null. */
  getByTokenHash(tokenHash: string): Promise<Invitation | null>;
}

/** Password reset links (slice 33, PT4). */
export interface PasswordResetRepository {
  /** The link whose token has this SHA-256, in any state, or null. */
  getByTokenHash(tokenHash: string): Promise<PasswordReset | null>;
  /** Every link made for the person, in any workspace and state, in the stored order. */
  listOfUser(userId: Uuid): Promise<PasswordReset[]>;
}

export interface ProjectRepository {
  get(workspaceId: Uuid, projectId: Uuid): Promise<Project | null>;
  list(workspaceId: Uuid): Promise<Project[]>;
}

export interface CanvasRepository {
  get(workspaceId: Uuid, canvasId: Uuid): Promise<Canvas | null>;
  list(workspaceId: Uuid): Promise<Canvas[]>;
  /** Links of a project to its live canvases, in tab order. */
  listLinksOfProject(workspaceId: Uuid, projectId: Uuid): Promise<ProjectCanvas[]>;
  /** Links of a canvas to its live projects. */
  listLinksOfCanvas(workspaceId: Uuid, canvasId: Uuid): Promise<ProjectCanvas[]>;
  /**
   * The person's live rows of canvases hidden from their own tabs, in every project of the workspace (slice 64, D-S3,
   * AD-51), in the stored order. A row may name a canvas or a project deleted since: the readers keep live ones only.
   */
  hiddenTabs(workspaceId: Uuid, userId: Uuid): Promise<CanvasTabHidden[]>;
}

/**
 * InfoCatalog's catalog index (slice 39, A1.2 guardrail 1, C1): who reads what, checked inside the adapter by the
 * domain's `catalogReadable`, and the readable workspaces' rows in one consistent read, one statement per table on
 * Postgres whatever the number of workspaces. A workspace the person may not read is never read.
 */
/** Slice 44: a catalog editor's row as the store holds it (the module's table the composition root names). */
export interface CatalogEditorRecord extends CatalogEditorRow {
  readonly id: Uuid;
  readonly version: number;
  readonly created_at: string;
  readonly created_by: Uuid;
  readonly updated_at: string;
  readonly updated_by: Uuid;
}

/** Slice 44: an organization's members and catalog editors, for "Organization settings…" and its command. */
export interface OrganizationEditors {
  /** The organization's members (never a guest), by name: their id and display name. */
  readonly members: readonly { readonly userId: Uuid; readonly name: string }[];
  /** Every row of the editors' table for the organization, deleted ones included (who changed it last), stored order. */
  readonly editors: readonly CatalogEditorRecord[];
}

/** Slice 44: the names the catalog entry's dialog suggests (`CatalogRepository.organizationSuggestions`). */
export interface OrganizationSuggestions {
  readonly tags: string[][];
  readonly people: string[];
  readonly members: string[];
}

export interface CatalogRepository {
  /** The licensed organizations whose catalog the person reads, each with its readable workspaces. */
  readable(userId: Uuid, unlocked: ReadonlySet<Uuid>): Promise<CatalogOrganization[]>;
  /**
   * A snapshot of each readable workspace in scope (an organization's, or one workspace) with the named module tables'
   * live rows; frames, labels and change events are left out. Null when the person may not read the scope: "not found",
   * never another answer that would say it exists. A table the store does not know throws.
   */
  read<T extends ModuleTable>(userId: Uuid, unlocked: ReadonlySet<Uuid>, scope: CatalogScope, tables: readonly T[]): Promise<CatalogRead<T> | null>;
  /**
   * Slice 42 (S42-04), slice 44 (step 1's Q2): what the catalog entry's dialog suggests, for the whole organization: the
   * `tags` of a module table's live rows and their `owner_text` and `steward_text` (`people`, nulls left out) in **every**
   * live workspace of the organization, including those the person does not read, and the display names of the
   * organization's members (`members`; never a guest, who has no row). Only names leave (never an item, a workspace or an
   * account). Empty unless the person reads the organization's catalog (`catalogReadable`). In the stored order; the
   * domain folds and sorts them (`tagList`, `peopleList`). A table the store does not know throws.
   */
  organizationSuggestions(userId: Uuid, unlocked: ReadonlySet<Uuid>, organizationId: Uuid, table: ModuleTable): Promise<OrganizationSuggestions>;
  /**
   * Slice 44 (S44-03): the organization's members and its catalog editors' rows, from the editors' table the composition
   * root names (none: no rows). No rights inside: the command and the dialog's loader check the organization role.
   */
  organizationEditors(organizationId: Uuid): Promise<OrganizationEditors>;
}

export interface ModelRepository {
  /** Every live model row of the workspace, from concepts to mapping inputs. */
  load(workspaceId: Uuid): Promise<WorkspaceModel>;
  /** Every row of the undoable tables, deleted ones included (undo and redo, slice 1b). */
  loadForUndo(workspaceId: Uuid): Promise<WorkspaceRows>;
  /** The live imports of the workspace (slice 7a), newest first; of one system when given. */
  listImports(workspaceId: Uuid, sourceSystemId?: Uuid): Promise<SourceImport[]>;
  /** The workspace's live changes to resolve (slice 7b), open and resolved, oldest first. */
  listChanges(workspaceId: Uuid): Promise<SourceChange[]>;
}


export interface CanvasItemRepository {
  get(workspaceId: Uuid, canvasItemId: Uuid): Promise<CanvasItem | null>;
  /** Cards on every canvas of the workspace (for the delete impact, D-47). */
  list(workspaceId: Uuid): Promise<CanvasItem[]>;
  listOfCanvas(workspaceId: Uuid, canvasId: Uuid): Promise<CanvasItem[]>;
}

export interface FrameRepository {
  /** Frames on every canvas of the workspace (concept deletion turns concept frames into free ones, D-47). */
  list(workspaceId: Uuid): Promise<Frame[]>;
  listOfCanvas(workspaceId: Uuid, canvasId: Uuid): Promise<Frame[]>;
}

/** Working labels (slice 3a): the workspace's labels, what they mark, and the labels pinned to its projects. */
export interface LabelRepository {
  list(workspaceId: Uuid): Promise<Label[]>;
  get(workspaceId: Uuid, labelId: Uuid): Promise<Label | null>;
  /** Links whose label and item are both live. */
  listLinks(workspaceId: Uuid): Promise<LabelLink[]>;
  getLink(workspaceId: Uuid, labelLinkId: Uuid): Promise<LabelLink | null>;
  /** Pins of live labels to live projects. */
  listPins(workspaceId: Uuid): Promise<ProjectPinnedLabel[]>;
}

/** Notes on canvases (slice 3a). */
export interface NoteRepository {
  /** Notes on every live canvas of the workspace (the project home, deleting an entity from every canvas). */
  list(workspaceId: Uuid): Promise<Note[]>;
  listOfCanvas(workspaceId: Uuid, canvasId: Uuid): Promise<Note[]>;
  get(workspaceId: Uuid, noteId: Uuid): Promise<Note | null>;
}

/** Requirements (slice 4a): the workspace's requirements and what they trace to. */
export interface RequirementRepository {
  list(workspaceId: Uuid): Promise<Requirement[]>;
  get(workspaceId: Uuid, requirementId: Uuid): Promise<Requirement | null>;
  /** Links whose requirement and element are both live. */
  listLinks(workspaceId: Uuid): Promise<RequirementLink[]>;
  getLink(workspaceId: Uuid, requirementLinkId: Uuid): Promise<RequirementLink | null>;
}

export interface ChangeEventRepository {
  /** The change log of a workspace, oldest first. */
  list(workspaceId: Uuid): Promise<ChangeEvent[]>;
  /**
   * Events about one mapping and its inputs, oldest first (four-eyes, AD-06). `log` names the tables (slice 15c, C11):
   * InfoMapper's `mapping` and `mapping_input` by default, a module's own otherwise.
   */
  listForMapping(workspaceId: Uuid, mappingId: Uuid, log?: Pick<MappingLog, "mapping" | "input">): Promise<ChangeEvent[]>;
  /** Events about one requirement, oldest first (four-eyes, AD-06; slice 4a). */
  listForRequirement(workspaceId: Uuid, requirementId: Uuid): Promise<ChangeEvent[]>;
  /**
   * Slice 61 (D-S1, acceptance §12): the newest `occurred_at` of the workspace's events that move a model export's
   * `changed_at` (`changedAtCounts`, `src/domain/export/changed-at.ts`): every event of `modelTables`, a project's, and a
   * canvas's, a card's and a project link's membership, never layout. Null without one.
   */
  latestOf(workspaceId: Uuid, modelTables: readonly string[]): Promise<string | null>;
}

/**
 * The undo history of each person in each workspace (slice 1b; split in slice 30, F3, F4). The local adapter keeps it in
 * memory (Q4 (a)); Postgres stores it (`undo_step`). A step is recorded, undone or redone only with its write, through
 * `apply`'s `history`; these calls read it, and drop a step that can no longer be reverted. Steps whose change group is no
 * longer in the change log (fresh demo data) are left out.
 */
/**
 * Baselines (slice 35, D-87): their rows never carry the content (the list reads none); the content is read alone, one
 * baseline at a time, in its current shape (the upgrade chain and the modules' row rules, `shapedBaselineContent` in
 * `src/data/baselines.ts`), never written back.
 */
export interface BaselineRepository {
  /** The workspace's live baselines, newest first (`newestBaselineFirst`). */
  list(workspaceId: Uuid): Promise<Baseline[]>;
  /** The workspace's baselines, deleted ones too (a command's state: the names it compares). */
  listAll(workspaceId: Uuid): Promise<Baseline[]>;
  /** A live baseline, or null. */
  get(workspaceId: Uuid, baselineId: Uuid): Promise<Baseline | null>;
  /** A live baseline's content in the current schema, or null. */
  content(workspaceId: Uuid, baselineId: Uuid): Promise<BaselineContent | null>;
}

export interface UndoHistoryRepository {
  /** What the pages show: is there something to undo, to redo. Never reads a step's events. */
  state(workspaceId: Uuid, userId: Uuid): Promise<UndoState>;
  /** The step undo (or redo) reverts next, with its change group's events, or null. */
  next(workspaceId: Uuid, userId: Uuid, mode: "undo" | "redo"): Promise<UndoStep | null>;
  /** Drops the step `changeGroupId` if it is still the next one of `mode` (a refused revert, slice 1b). */
  drop(workspaceId: Uuid, userId: Uuid, mode: "undo" | "redo", changeGroupId: Uuid): Promise<void>;
}

/**
 * An agent's read access (slice 65, step 3a). **Only while `INFOMAPPER_AGENT_READ=on`:** every call throws otherwise, before
 * it reads anything (`assertAgentReadOn`), so nothing else in the app may call it. A token's and a switch's writes go
 * through `apply`; `used` and `logCall` are the store's bookkeeping, no command and no change event.
 */
export interface AgentAccessRepository {
  /** The token with this hash, whatever its state, with its workspaces; or null. */
  tokenByHash(tokenHash: string): Promise<TokenRead | null>;
  /** The person's tokens, expired and revoked ones too. */
  tokensOfUser(userId: Uuid): Promise<TokenRead[]>;
  /** Every person's tokens that list the workspace, expired and revoked ones too (step 3b: how many read it). */
  tokensOfWorkspace(workspaceId: Uuid): Promise<TokenRead[]>;
  /** The workspace's live switch row (on), or null (off). */
  switchOf(workspaceId: Uuid): Promise<AgentReadWorkspace | null>;
  /** Sets the token's `last_used_at`; never back. */
  used(tokenId: Uuid, at: string): Promise<void>;
  /** Adds one call to the log: the table `agent_call`, or locally a line in the file beside the data file. */
  logCall(call: AgentCall): Promise<void>;
  /** The newest `limit` calls that read this workspace, newest first (step 3b's «Last reads»). */
  lastCalls(workspaceId: Uuid, limit: number): Promise<AgentCall[]>;
}

export type ApplyResult = { ok: true } | { ok: false; error: DomainError };

/** How a write set is applied (slice 30). */
export interface ApplyOptions {
  /**
   * The access the command was checked with (B3, L1): inside the write, before its rows, the store reads the actor's
   * role and the workspace's archive again and refuses when either differs (`accessChangedRefusal`).
   */
  access?: CheckedAccess;
  /**
   * The person's undo history as this write changes it (slice 30, F4): written with the rows, in the same transaction on
   * Postgres and in the same serialised write locally. The write set's change group is the step recorded or the revert.
   */
  history?: HistoryChange;
}

export interface DataStore {
  users: UserRepository;
  organizations: OrganizationRepository;
  workspaces: WorkspaceRepository;
  invitations: InvitationRepository;
  passwordResets: PasswordResetRepository;
  projects: ProjectRepository;
  canvases: CanvasRepository;
  model: ModelRepository;
  canvasItems: CanvasItemRepository;
  frames: FrameRepository;
  labels: LabelRepository;
  notes: NoteRepository;
  requirements: RequirementRepository;
  changeEvents: ChangeEventRepository;
  undoHistory: UndoHistoryRepository;
  modules: ModuleRowRepository;
  baselines: BaselineRepository;
  /** Slice 39: InfoCatalog's read (`CatalogRepository`). */
  catalog: CatalogRepository;
  /** Slice 65: tokens, switches and the call log of the agents; the agent's own code only. */
  agentAccess: AgentAccessRepository;
  /**
   * One consistent read of a live workspace (slice 25, F1): its model, requirements, projects and cards, people and the
   * named module tables' live rows, all from one state of the data. Null when the workspace is not live. A table the
   * store does not know throws.
   */
  snapshot<T extends ModuleTable>(workspaceId: Uuid, tables: readonly T[]): Promise<WorkspaceSnapshot<T> | null>;
  /**
   * Applies the rows and change events of one command together or not at all (AD-13). Refuses a stale version,
   * unknown ids, duplicate keys and broken rules with the same error a database would cause.
   */
  apply(writeSet: WriteSet, options?: ApplyOptions): Promise<ApplyResult>;
}
