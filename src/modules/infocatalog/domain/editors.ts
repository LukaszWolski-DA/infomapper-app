// The catalog editors' write (slice 44, S44-03; A4.1, A7.3; step 1's Q5 as Łukasz accepted it). Pure: the server reads
// the state (`catalogEditorsState`) and runs this through `runCommand`, which writes the rows and their change events in
// one transaction with the organization's lock and reads the actor's organization role again inside the write (AD-38).
//
// - **Who:** the organization's owners and admins (`organization_member.role`), while it holds the InfoCatalog licence.
// - **What:** the ticked members become editors (a new row each), the unticked ones stop (a soft delete): one change
//   group; a person who left the organization meanwhile is refused; nothing changed is "Nothing to change.".
// - **Where its change events go:** an organization setting has no workspace, and a change event needs one; as the
//   organization's password (slice 8), the events go into the log of the workspace the person is on, or, when that one
//   is archived (or not theirs), into their first live, not archived workspace of the organization by name.
// - **Concurrency:** the dialog sends the live rows (id and version) it opened with; any other state now is a stale
//   version, with who changed the list last and when.
// - **Never an undo step:** the table is outside undo (as `organization_member` and the licences).

import { buildWriteSet, fail, newRowColumns, nextVersion, type CommandContext, type CommandResult, type Write } from "@/domain/changes";
import { domainError } from "@/domain/errors";
import type { Uuid } from "@/domain/ids";
import type { OrganizationRole } from "@/domain/types";
import { CATALOG_EDITORS_TABLE, type CatalogEditor } from "./types";

/** The refusals' and the toast's words. */
export const EDITOR_TEXTS = {
  forbidden: (organization: string) => `Only the owners and admins of ${organization} change its settings.`,
  unlicensed: (organization: string) => `${organization} has no InfoCatalog licence.`,
  noWorkspace: "Organization settings can be changed from a workspace that is not archived.",
  notMember: (organization: string) => `A person you ticked is no longer a member of ${organization}. Reopen to see who is.`,
  changed: (person: string, time: string) => `${person} changed the catalog editors at ${time}. Reopen to see them.`,
  nothing: "Nothing to change.",
  saved: (organization: string) => `Saved the organization settings of ${organization}.`,
  // the screens (step 4; R1 a: no owner proposals in the sentence until InfoCatalog 3)
  section: "Catalog editors",
  sentence: (organization: string) =>
    `Catalog editors write catalog content (descriptions, examples, tags, owners and stewards) in every workspace of ${organization}, without a role in the workspace. The Owners, Admins and Modelers of a workspace do it there anyway.`,
  everyoneReads: "Everyone in the organization reads the catalog.",
  button: "Catalog editors",
  buttonShort: "editors",
  buttonTitle: (organization: string) => `Who writes catalog content in ${organization}`,
  listTitle: (organization: string) => `Catalog editors in ${organization}`,
  none: "No catalog editors yet.",
  grantedBy: "Granted by the organization's owners and admins in InfoMapper: the organization menu, Organization settings.",
  change: "Change in organization settings",
  close: "Close",
} as const;

/** What the server read before the write. */
export interface EditorsState {
  readonly organization: { readonly id: Uuid; readonly name: string };
  /** The actor's `organization_member.role`; null: no member (a guest or someone else). */
  readonly actorRole: OrganizationRole | null;
  /** Whether the organization holds the live `infocatalog` licence. */
  readonly licensed: boolean;
  /** The organization's members by id (never a guest). */
  readonly members: ReadonlySet<Uuid>;
  /** Every editor row of the organization, deleted ones included. */
  readonly rows: readonly CatalogEditor[];
  /** The workspace whose log takes the change events; null: the person has no live, not archived one there. */
  readonly eventWorkspaceId: Uuid | null;
  readonly nameOf: (userId: Uuid) => string;
  readonly timeOf: (iso: string) => string;
}

/** What the dialog sends: the ticked members, and the live rows it opened with. */
export interface EditorsInput {
  readonly organizationId: Uuid;
  readonly editors: readonly Uuid[];
  readonly known: readonly { readonly id: Uuid; readonly version: number }[];
}

const MAY_CHANGE: readonly OrganizationRole[] = ["owner", "admin"];

/** Who the organization's catalog editors are now: its live rows of members (the rights ignore anyone else's). */
export const liveEditors = (rows: readonly CatalogEditor[], members: ReadonlySet<Uuid>): CatalogEditor[] =>
  rows.filter((r) => r.deleted_at === null && members.has(r.user_id));

/** Sets the organization's catalog editors to the ticked members. */
export function setCatalogEditors(ctx: CommandContext, state: EditorsState, input: EditorsInput): CommandResult<{ editors: Uuid[]; toast: string }> {
  const name = state.organization.name;
  if (input.organizationId !== state.organization.id) return fail(domainError("not_found", "This organization does not exist."));
  if (!state.actorRole || !MAY_CHANGE.includes(state.actorRole)) return fail(domainError("forbidden", EDITOR_TEXTS.forbidden(name)));
  if (!state.licensed) return fail(domainError("forbidden", EDITOR_TEXTS.unlicensed(name)));
  if (!state.eventWorkspaceId) return fail(domainError("invalid", EDITOR_TEXTS.noWorkspace));

  // the version the dialog opened with (AD-12): the live rows, each with its version
  const live = state.rows.filter((r) => r.deleted_at === null);
  const same = live.length === input.known.length && input.known.every((k) => live.some((r) => r.id === k.id && r.version === k.version));
  if (!same) {
    const last = [...state.rows].sort((a, b) => (a.updated_at < b.updated_at ? 1 : a.updated_at > b.updated_at ? -1 : 0))[0];
    return fail(domainError("stale_version", last ? EDITOR_TEXTS.changed(state.nameOf(last.updated_by), state.timeOf(last.updated_at)) : EDITOR_TEXTS.changed("Someone", "")));
  }

  const wanted = new Set(input.editors);
  for (const id of wanted) if (!state.members.has(id)) return fail(domainError("invalid", EDITOR_TEXTS.notMember(name)));
  const writes: Write[] = [];
  for (const r of live) {
    // a departed person's live row is left as it is: it gives nothing, and the dialog never shows it
    if (!state.members.has(r.user_id) || wanted.has(r.user_id)) continue;
    writes.push({ kind: "update", table: CATALOG_EDITORS_TABLE, before: r, row: nextVersion(ctx, r, { deleted_at: ctx.now }) });
  }
  for (const id of wanted) {
    if (live.some((r) => r.user_id === id)) continue;
    const row: CatalogEditor = { ...newRowColumns(ctx), organization_id: state.organization.id, user_id: id };
    writes.push({ kind: "insert", table: CATALOG_EDITORS_TABLE, row });
  }
  if (!writes.length) return fail(domainError("invalid", EDITOR_TEXTS.nothing));
  return { ok: true, value: { editors: [...wanted], toast: EDITOR_TEXTS.saved(name) }, writeSet: buildWriteSet(ctx, state.eventWorkspaceId, writes) };
}

/**
 * The workspace whose log takes the change events: the page's, when it is one of the person's live, not archived
 * workspaces of the organization; else their first such workspace by name; null when they have none.
 */
export function eventWorkspaceOf(
  pageWorkspaceId: Uuid | null,
  organizationId: Uuid,
  mine: readonly { readonly id: Uuid; readonly name: string; readonly organization_id: Uuid; readonly archived_at: string | null; readonly deleted_at: string | null }[],
): Uuid | null {
  const open = mine.filter((w) => w.organization_id === organizationId && w.archived_at === null && w.deleted_at === null);
  if (pageWorkspaceId && open.some((w) => w.id === pageWorkspaceId)) return pageWorkspaceId;
  return [...open].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : a.id < b.id ? -1 : 1))[0]?.id ?? null;
}

/** Slice 44 (S44-03): what the settings dialog's "Catalog editors" shows: the members by name, who is an editor, the rows it knows. */
export interface CatalogEditorsSettings {
  readonly members: readonly { readonly userId: Uuid; readonly name: string; readonly editor: boolean }[];
  readonly known: readonly { readonly id: Uuid; readonly version: number }[];
}

/** Slice 44 (S44-03): InfoCatalog's read-only list: the editors' names, and for owners and admins where to change them. */
export interface CatalogEditorsList {
  readonly organization: string;
  readonly editors: readonly string[];
  /** The workspace page that opens the settings dialog (`?settings=organization`); null: the person may not change them. */
  readonly changeAt: Uuid | null;
}
