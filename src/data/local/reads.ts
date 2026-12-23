// The local adapter's reads (AD-29; slice 48, step 2b): every port the adapter answers from rows, apart from where the rows
// come from. The JSON-file adapter (`./store.ts`) reads its file; the help's read-only example (`src/data/example/store.ts`)
// its committed seed. Nothing here touches a file, so it may run in any mode (the file's guard stays in `./file.ts`).

import { listedInvitations } from "@/domain/commands/invitations";
import { MAPPING_LOG } from "@/domain/model/mapping-rules";
import type { WorkspaceRows } from "@/domain/commands/undo";
import type { Uuid } from "@/domain/ids";
import { byTabOrder, liveLabelLinksOf, liveProjectCanvasesOf, liveProjectPinsOf, liveRequirementLinksOf, workspaceModelOf, workspacePeopleOf, workspaceSnapshotOf } from "@/domain/model/workspace-model";
import type { ModuleTable, WritableRows } from "@/domain/types";
import type { CatalogEditorRecord, DataStore } from "../ports";
import { byMemberName, newestImportFirst, oldestChangeFirst } from "../order";
import { shapedBaselineContent } from "../baselines";
import { assertWorkspaceTable } from "../rows";
import { catalogReadOf } from "../catalog";
import { CATALOG_WORKSPACE_TABLES } from "@/domain/catalog/read";
import { catalogReadable, type CatalogEditorRow } from "@/domain/permissions";
import { newestBaselineFirst } from "@/domain/baseline/names";
import { latestChange } from "@/domain/export/changed-at";
import { readRows, rowsOf, type AnyRow, type DevDb, type LocalSchema, type StoreTable } from "./schema";

const live = <R extends { deleted_at: string | null }>(rows: R[]): R[] => rows.filter((r) => r.deleted_at === null);

/**
 * What `catalogReadable` reads, from the file: every row of the five tables and (slice 44) of the catalog editors' table
 * the composition root names (the rule picks the person's).
 */
const catalogRightsOf = (db: DevDb, userId: Uuid, unlocked: ReadonlySet<Uuid>, schema: LocalSchema) => ({
  userId,
  unlocked,
  organizations: db.organization,
  memberships: db.organization_member,
  licences: db.organization_licence,
  workspaces: db.workspace,
  workspaceMembers: db.workspace_member,
  editors: schema.catalogEditors ? (rowsOf(db, schema.catalogEditors as StoreTable) as unknown as CatalogEditorRow[]) : [],
});

/** Every port but the undo history, the agents' access (`./agent-tables.ts`) and the write, read from the rows `load` gives (in their current shape). */
export type LocalReads = Omit<DataStore, "undoHistory" | "apply" | "agentAccess">;

/**
 * The reads over the rows `load` answers. `readContent`: a baseline's stored content by its id, or null (the file
 * adapter's `<data file>.baselines/<id>.json`).
 */
export function localReads(load: () => Promise<Readonly<DevDb>>, schema: LocalSchema, readContent: (baselineId: Uuid) => Promise<unknown | null>): LocalReads {
  /** Links whose project and canvas both still exist. */
  const liveLinks = (db: DevDb, workspaceId: Uuid) => liveProjectCanvasesOf(db, workspaceId);

  /** Live label links whose label and item are live too (slice 29, F1: the domain's rule, shared with Postgres). */
  const liveLabelLinks = (db: Readonly<DevDb>, workspaceId: Uuid) => liveLabelLinksOf(db, workspaceId);

  /** Live requirement links whose requirement and element are live too (the domain deletes links with their elements). */
  const liveRequirementLinks = (db: Readonly<DevDb>, workspaceId: Uuid) => liveRequirementLinksOf(db, workspaceId);

  return {
    users: {
      list: async () => (await load()).app_user,
      get: async (userId) => (await load()).app_user.find((u) => u.id === userId) ?? null,
      getByEmail: async (email) => (await load()).app_user.find((u) => u.email === email) ?? null,
      // slice 29: the local adapter has no Supabase accounts
      getByAuthUserId: async () => null,
      getAuthUserId: async () => null,
      listForWorkspace: async (workspaceId) => workspacePeopleOf(await load(), workspaceId),
    },

    organizations: {
      get: async (organizationId) =>
        live((await load()).organization).find((o) => o.id === organizationId) ?? null,
      listForUser: async (userId) => {
        const db = await load();
        const orgIds = new Set(db.organization_member.filter((m) => m.user_id === userId).map((m) => m.organization_id));
        const wsIds = new Set(db.workspace_member.filter((m) => m.user_id === userId).map((m) => m.workspace_id));
        for (const w of live(db.workspace)) if (wsIds.has(w.id)) orgIds.add(w.organization_id);
        return live(db.organization).filter((o) => orgIds.has(o.id));
      },
      getMember: async (organizationId, userId) =>
        (await load()).organization_member.find((m) => m.organization_id === organizationId && m.user_id === userId) ??
        null,
      listMembershipsOfUsers: async (userIds) => {
        const wanted = new Set(userIds);
        return (await load()).organization_member.filter((m) => wanted.has(m.user_id));
      },
      getAccess: async (organizationId) =>
        (await load()).organization_access.find((a) => a.organization_id === organizationId) ?? null,
      listLicences: async (organizationId) => live((await load()).organization_licence).filter((l) => l.organization_id === organizationId),
    },

    // slice 35 (D-87): the rows from the data file, a content from its own file (`baselineFolder`)
    baselines: {
      list: async (workspaceId) => live((await load()).baseline.filter((b) => b.workspace_id === workspaceId)).sort(newestBaselineFirst),
      listAll: async (workspaceId) => (await load()).baseline.filter((b) => b.workspace_id === workspaceId),
      get: async (workspaceId, baselineId) => (await load()).baseline.find((b) => b.id === baselineId && b.workspace_id === workspaceId && b.deleted_at === null) ?? null,
      content: async (workspaceId, baselineId) => {
        const row = (await load()).baseline.find((b) => b.id === baselineId && b.workspace_id === workspaceId && b.deleted_at === null);
        if (!row) return null;
        const stored = await readContent(baselineId);
        return stored === null ? null : shapedBaselineContent(stored, row.snapshot_schema, schema);
      },
    },

    // slice 39 (C1): the rights by the domain's rule over the file's rows, then the shared read
    catalog: {
      readable: async (userId, unlocked) => catalogReadable(catalogRightsOf(await load(), userId, unlocked, schema)),
      read: async (userId, unlocked, scope, tables) => {
        for (const table of tables) assertWorkspaceTable(schema, table);
        const db = await load();
        const rows: Record<string, readonly unknown[]> = { workspace: db.workspace, organization: db.organization, app_user: db.app_user };
        for (const table of CATALOG_WORKSPACE_TABLES) rows[table] = (db as unknown as Record<string, unknown[]>)[table] ?? [];
        const modules: Partial<Record<ModuleTable, unknown[]>> = {};
        for (const table of tables) modules[table] = readRows(db, table as StoreTable, schema);
        return catalogReadOf(rows as never, catalogReadable(catalogRightsOf(db, userId, unlocked, schema)), scope, modules as never);
      },
      // slice 42, slice 44: names only, across the organization's live workspaces, for a person who reads its catalog
      organizationSuggestions: async (userId, unlocked, organizationId, table) => {
        assertWorkspaceTable(schema, table);
        const db = await load();
        if (!catalogReadable(catalogRightsOf(db, userId, unlocked, schema)).some((o) => o.id === organizationId)) return { tags: [], people: [], members: [] };
        const ids = new Set(db.workspace.filter((w) => w.organization_id === organizationId && w.deleted_at === null).map((w) => w.id));
        const rows = (readRows(db, table as StoreTable, schema) as AnyRow[]).filter((r) => r.deleted_at === null && ids.has(r.workspace_id as Uuid));
        const memberIds = new Set(db.organization_member.filter((m) => m.organization_id === organizationId).map((m) => m.user_id));
        return {
          tags: rows.map((r) => (Array.isArray(r.tags) ? (r.tags as string[]) : [])),
          people: rows.flatMap((r) => [r.owner_text, r.steward_text].filter((v): v is string => typeof v === "string")),
          members: db.app_user.filter((u) => memberIds.has(u.id)).map((u) => u.display_name),
        };
      },
      // slice 44: the organization's members by name and its editors' rows (no rights here: the callers check)
      organizationEditors: async (organizationId) => {
        const db = await load();
        const memberIds = new Set(db.organization_member.filter((m) => m.organization_id === organizationId).map((m) => m.user_id));
        const members = db.app_user
          .filter((u) => memberIds.has(u.id))
          .map((u) => ({ userId: u.id, name: u.display_name }))
          .sort(byMemberName);
        const editors = schema.catalogEditors ? (rowsOf(db, schema.catalogEditors as StoreTable) as unknown as CatalogEditorRecord[]).filter((e) => e.organization_id === organizationId) : [];
        return { members, editors };
      },
    },

    modules: {
      list: async (workspaceId, table) => {
        assertWorkspaceTable(schema, table);
        const rows = readRows(await load(), table, schema) as unknown as { workspace_id: Uuid; deleted_at: string | null }[];
        return rows.filter((r) => r.workspace_id === workspaceId && r.deleted_at === null) as never;
      },
    },

    workspaces: {
      get: async (workspaceId) => live((await load()).workspace).find((w) => w.id === workspaceId) ?? null,
      listForUser: async (userId) => {
        const db = await load();
        const wsIds = new Set(db.workspace_member.filter((m) => m.user_id === userId).map((m) => m.workspace_id));
        return live(db.workspace).filter((w) => wsIds.has(w.id));
      },
      getMember: async (workspaceId, userId) =>
        (await load()).workspace_member.find((m) => m.workspace_id === workspaceId && m.user_id === userId) ?? null,
      listMembers: async (workspaceId) => (await load()).workspace_member.filter((m) => m.workspace_id === workspaceId),
    },

    invitations: {
      listOpen: async (workspaceId) => listedInvitations((await load()).invitation.filter((i) => i.workspace_id === workspaceId)),
      get: async (workspaceId, invitationId) => (await load()).invitation.find((i) => i.workspace_id === workspaceId && i.id === invitationId) ?? null,
      getByTokenHash: async (tokenHash) => (await load()).invitation.find((i) => i.token_hash === tokenHash) ?? null,
    },

    passwordResets: {
      getByTokenHash: async (tokenHash) => (await load()).password_reset.find((r) => r.token_hash === tokenHash) ?? null,
      listOfUser: async (userId) => (await load()).password_reset.filter((r) => r.app_user_id === userId),
    },

    projects: {
      get: async (workspaceId, projectId) =>
        live((await load()).project).find((p) => p.workspace_id === workspaceId && p.id === projectId) ?? null,
      list: async (workspaceId) => live((await load()).project).filter((p) => p.workspace_id === workspaceId),
    },

    canvases: {
      get: async (workspaceId, canvasId) =>
        live((await load()).canvas).find((c) => c.workspace_id === workspaceId && c.id === canvasId) ?? null,
      list: async (workspaceId) => live((await load()).canvas).filter((c) => c.workspace_id === workspaceId),
      listLinksOfProject: async (workspaceId, projectId) =>
        liveLinks(await load(), workspaceId)
          .filter((l) => l.project_id === projectId)
          .sort(byTabOrder),
      listLinksOfCanvas: async (workspaceId, canvasId) =>
        liveLinks(await load(), workspaceId).filter((l) => l.canvas_id === canvasId),
      hiddenTabs: async (workspaceId, userId) =>
        live((await load()).canvas_tab_hidden ?? []).filter((r) => r.workspace_id === workspaceId && r.user_id === userId),
    },

    model: {
      // slice 25 (F1): the live filter, the orders and the lost originals are the domain's one rule
      load: async (workspaceId) => workspaceModelOf(await load(), workspaceId),
      listImports: async (workspaceId, sourceSystemId) =>
        live((await load()).source_import)
          .filter((i) => i.workspace_id === workspaceId && (sourceSystemId === undefined || i.source_system_id === sourceSystemId))
          .sort(newestImportFirst),
      listChanges: async (workspaceId) =>
        live((await load()).source_change)
          .filter((c) => c.workspace_id === workspaceId)
          .sort(oldestChangeFirst),
      loadForUndo: async (workspaceId) => {

        const db = await load();
        const rows = {} as Record<string, unknown[]>;
        for (const table of schema.undoable) rows[table] = readRows(db, table as StoreTable, schema).filter((r) => r.workspace_id === workspaceId);
        return rows as unknown as WorkspaceRows;
      },
    },

    canvasItems: {
      get: async (workspaceId, canvasItemId) =>
        live((await load()).canvas_item).find((i) => i.workspace_id === workspaceId && i.id === canvasItemId) ?? null,
      list: async (workspaceId) => live((await load()).canvas_item).filter((i) => i.workspace_id === workspaceId),
      listOfCanvas: async (workspaceId, canvasId) =>
        live((await load()).canvas_item).filter((i) => i.workspace_id === workspaceId && i.canvas_id === canvasId),
    },

    frames: {
      list: async (workspaceId) => live((await load()).frame).filter((f) => f.workspace_id === workspaceId),
      listOfCanvas: async (workspaceId, canvasId) =>
        live((await load()).frame).filter((f) => f.workspace_id === workspaceId && f.canvas_id === canvasId),
    },

    labels: {
      list: async (workspaceId) => live((await load()).label).filter((l) => l.workspace_id === workspaceId),
      get: async (workspaceId, labelId) =>
        live((await load()).label).find((l) => l.workspace_id === workspaceId && l.id === labelId) ?? null,
      listLinks: async (workspaceId) => liveLabelLinks(await load(), workspaceId),
      getLink: async (workspaceId, labelLinkId) => liveLabelLinks(await load(), workspaceId).find((k) => k.id === labelLinkId) ?? null,
      listPins: async (workspaceId) => liveProjectPinsOf(await load(), workspaceId),
    },

    notes: {
      list: async (workspaceId) => {
        const db = await load();
        const canvases = new Set(live(db.canvas).filter((c) => c.workspace_id === workspaceId).map((c) => c.id));
        return live(db.note).filter((n) => n.workspace_id === workspaceId && canvases.has(n.canvas_id));
      },
      listOfCanvas: async (workspaceId, canvasId) =>
        live((await load()).note).filter((n) => n.workspace_id === workspaceId && n.canvas_id === canvasId),
      get: async (workspaceId, noteId) => live((await load()).note).find((n) => n.workspace_id === workspaceId && n.id === noteId) ?? null,
    },

    requirements: {
      list: async (workspaceId) => live((await load()).requirement).filter((r) => r.workspace_id === workspaceId),
      get: async (workspaceId, requirementId) =>
        live((await load()).requirement).find((r) => r.workspace_id === workspaceId && r.id === requirementId) ?? null,
      listLinks: async (workspaceId) => liveRequirementLinks(await load(), workspaceId),
      getLink: async (workspaceId, requirementLinkId) => liveRequirementLinks(await load(), workspaceId).find((k) => k.id === requirementLinkId) ?? null,
    },

    changeEvents: {
      list: async (workspaceId) => (await load()).change_event.filter((e) => e.workspace_id === workspaceId),
      listForMapping: async (workspaceId, mappingId, log = MAPPING_LOG) =>
        (await load()).change_event.filter(
          (e) =>
            e.workspace_id === workspaceId &&
            ((e.object_type === log.mapping && e.object_id === mappingId) ||
              (e.object_type === log.input && (e.after_image ?? e.before_image)?.mapping_id === mappingId)),
        ),
      listForRequirement: async (workspaceId, requirementId) =>
        (await load()).change_event.filter((e) => e.workspace_id === workspaceId && e.object_type === "requirement" && e.object_id === requirementId),
      // slice 61: the domain's rule over the file's events (Postgres runs it as SQL)
      latestOf: async (workspaceId, modelTables) =>
        latestChange(
          (await load()).change_event.filter((e) => e.workspace_id === workspaceId),
          new Set(modelTables),
        ),
    },

    // slice 25 (F1): one read of the file, so a write cannot fall between the model and the modules' rows
    snapshot: async (workspaceId, tables) => {
      const db = await load();
      const modules: Partial<Record<ModuleTable, unknown[]>> = {};
      for (const table of tables) {
        assertWorkspaceTable(schema, table);
        modules[table] = readRows(db, table as StoreTable, schema);
      }
      return workspaceSnapshotOf(db, workspaceId, modules as { [K in (typeof tables)[number]]: WritableRows[K][] });
    },
  };
}
