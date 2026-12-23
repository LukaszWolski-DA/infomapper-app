// The help's example as a read-only store (slice 48, step 2b; H5.1, H5.4, H5.5): the committed seed
// (`example-db.json`, built by `npm run example:build`) read by the local adapter's reads (`localReads`), in every mode,
// Postgres included. Nothing of it is ever written: `apply` refuses every write set, as the reader the person is, and the
// undo history is always empty. Its baselines' contents are the committed `example-baselines.json` (fix/help-1-content).
// Every signed-in person is the example's Reader (`getMember`); the example is on nobody's
// list (`listForUser` answers nothing). `withExample` (`./router.ts`) puts it in front of the adapter.

import { checkPermission } from "@/domain/permissions";
import { emptyHistory, stateOfHistory } from "@/domain/model/undo-history";
import type { Uuid } from "@/domain/ids";
import type { Workspace, WorkspaceMember } from "@/domain/types";
import type { DataStore } from "../ports";
import { localReads } from "../local/reads";
import { upgradeRows, type DevDb, type LocalSchema } from "../local/schema";
import { EXAMPLE_AT, EXAMPLE_IDS, EXAMPLE_PEOPLE } from "./ids";
import seed from "./example-db.json";
import baselines from "./example-baselines.json";

/** The example's people by id (the made-up ones; the viewer is no row of it). */
export const EXAMPLE_USER_IDS: ReadonlySet<Uuid> = new Set(Object.values(EXAMPLE_PEOPLE).map((p) => p.id));

export const isExampleWorkspace = (workspaceId: Uuid | null | undefined): boolean => workspaceId === EXAMPLE_IDS.workspace;
export const isExampleOrganization = (organizationId: Uuid | null | undefined): boolean => organizationId === EXAMPLE_IDS.organization;

/** The person's membership of the example: a Reader, whoever is signed in (H5.5). Never stored. */
export const exampleReader = (userId: Uuid): WorkspaceMember => ({
  workspace_id: EXAMPLE_IDS.workspace,
  user_id: userId,
  role: "reader",
  added_by: EXAMPLE_PEOPLE.alex.id,
  created_at: EXAMPLE_AT,
});

/** The refusal of a write to the example: the reader's, by the app's own rule (Łukasz's answer 3: no text of its own). */
export function exampleWriteRefusal(workspace: Workspace) {
  return checkPermission({ workspace, member: exampleReader(EXAMPLE_PEOPLE.alex.id) }, "model.edit")!;
}

const stores = new WeakMap<LocalSchema, DataStore>();

/** The example's store for the tables `schema` knows, made once per schema and process. */
export function exampleStore(schema: LocalSchema): DataStore {
  const made = stores.get(schema);
  if (made) return made;
  const db: Readonly<DevDb> = upgradeRows(seed as unknown as DevDb, schema);
  // fix/help-1-content (Q4): a baseline's content from the committed `example-baselines.json`, as the local adapter's
  // from its folder; a copy each time, so nothing of the committed content is shared with a reader
  const contents = baselines as unknown as Readonly<Record<string, unknown>>;
  const reads = localReads(async () => db, schema, async (baselineId) => (baselineId in contents ? structuredClone(contents[baselineId]) : null));
  const workspace = db.workspace.find((w) => isExampleWorkspace(w.id))!;
  // fix/help-1-content (Q5): the example's catalog for everyone signed in, licence or not, by the catalog's own rules
  // (`catalogReadable`) over the rows with the person as a member of its organization and the example's Reader: a Reader
  // writes no catalog content and is no catalog editor, so it reads only. Never stored; the session unlocks the example.
  const asViewer = (userId: Uuid) =>
    localReads(
      async () => ({
        ...db,
        organization_member: [...db.organization_member, { organization_id: EXAMPLE_IDS.organization, user_id: userId, role: "member", created_at: EXAMPLE_AT }],
        workspace_member: [...db.workspace_member, exampleReader(userId)],
      }),
      schema,
      async () => null,
    ).catalog;
  const unlocked: ReadonlySet<Uuid> = new Set([EXAMPLE_IDS.organization]);
  const store: DataStore = {
    ...reads,
    catalog: {
      ...reads.catalog,
      readable: (userId) => asViewer(userId).readable(userId, unlocked),
      read: (userId, _unlocked, scope, tables) => asViewer(userId).read(userId, unlocked, scope, tables),
    },
    organizations: { ...reads.organizations, listForUser: async () => [] },
    workspaces: {
      ...reads.workspaces,
      listForUser: async () => [],
      getMember: async (workspaceId, userId) => (isExampleWorkspace(workspaceId) ? exampleReader(userId) : null),
    },
    // slice 65: every signed-in person's agent reads the example without a switch; no token names it (the router sends
    // only the reads by workspace here)
    agentAccess: { tokenByHash: async () => null, tokensOfUser: async () => [], tokensOfWorkspace: async () => [], switchOf: async () => null, used: async () => undefined, logCall: async () => undefined, lastCalls: async () => [] },
    undoHistory: { state: async () => stateOfHistory(emptyHistory), next: async () => null, drop: async () => undefined },
    apply: async () => ({ ok: false, error: exampleWriteRefusal(workspace) }),
  };
  stores.set(schema, store);
  return store;
}

/**
 * Fix/help-1-content (Q5): the example's catalog as the person reads it (its organization with its one workspace,
 * read-only), for the composition's `catalogReadableFor` when an address names the example's organization. The router
 * keeps `catalog.readable` the adapter's, so the example is on nobody's list.
 */
export const exampleCatalogReadable = (userId: Uuid, schema: LocalSchema) => exampleStore(schema).catalog.readable(userId, new Set());
