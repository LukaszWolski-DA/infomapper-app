// The router in front of the adapter (slice 48, step 2b): a read of the help's example (its workspace, its organization,
// its made-up people) goes to the example's read-only store, everything else to the adapter as before. A write set that
// touches the example is refused before the adapter sees it. Reads that list or search across workspaces (a person's
// organizations and workspaces, the catalog's organizations, sign-in's users) stay the adapter's alone, so the example is
// on nobody's list (H5.1). Fix/help-1-content (Q5): a catalog read whose scope is the example's organization goes to the
// example, which every signed-in person reads, read-only; the page asks for it only by its address (`catalogReadableFor`).
//
// A later port that reads by workspace adds its rule here (`ROUTES`); without one it reads the adapter only, and the
// example's pages would find nothing there (`tests/example-store.test.ts` checks every port's methods are decided).

import type { WriteSet } from "@/domain/changes";
import type { Uuid } from "@/domain/ids";
import type { DataStore } from "../ports";
import { EXAMPLE_IDS } from "./ids";
import { EXAMPLE_USER_IDS, exampleStore, exampleWriteRefusal, isExampleOrganization, isExampleWorkspace } from "./store";
import type { LocalSchema } from "../local/schema";

type Rule = (...args: unknown[]) => boolean;
const byWorkspace: Rule = (id) => isExampleWorkspace(id as Uuid);
const byOrganization: Rule = (id) => isExampleOrganization(id as Uuid);
const byUser: Rule = (id) => EXAMPLE_USER_IDS.has(id as Uuid);
/** A catalog read (`userId, unlocked, scope, …`) of the example's organization. */
const byCatalogScope: Rule = (_user, _unlocked, scope) => isExampleOrganization((scope as { organizationId?: Uuid } | undefined)?.organizationId);
/** The adapter's alone: lists, searches and sign-in. */
const ADAPTER = null;

type Repository = Exclude<keyof DataStore, "snapshot" | "apply">;
/**
 * Per repository, each method's rule on its arguments (the first, but a catalog read's scope): the example's when it holds; `ADAPTER` never; "workspace" for
 * a repository whose every method takes the workspace first.
 */
export const ROUTES: { [R in Repository]: "workspace" | { [M in keyof DataStore[R]]: Rule | typeof ADAPTER } } = {
  users: { list: ADAPTER, get: byUser, getByEmail: ADAPTER, getByAuthUserId: ADAPTER, getAuthUserId: ADAPTER, listForWorkspace: byWorkspace },
  organizations: { get: byOrganization, listForUser: ADAPTER, getMember: byOrganization, listMembershipsOfUsers: ADAPTER, getAccess: byOrganization, listLicences: byOrganization },
  workspaces: { get: byWorkspace, listForUser: ADAPTER, getMember: byWorkspace, listMembers: byWorkspace },
  invitations: { listOpen: byWorkspace, get: byWorkspace, getByTokenHash: ADAPTER },
  passwordResets: { getByTokenHash: ADAPTER, listOfUser: ADAPTER },
  catalog: { readable: ADAPTER, read: byCatalogScope, organizationSuggestions: ADAPTER, organizationEditors: ADAPTER },
  baselines: "workspace",
  modules: "workspace",
  projects: "workspace",
  canvases: "workspace",
  model: "workspace",
  canvasItems: "workspace",
  frames: "workspace",
  labels: "workspace",
  notes: "workspace",
  requirements: "workspace",
  changeEvents: "workspace",
  undoHistory: "workspace",
  // slice 65: tokens and the call log are the adapter's, the example's calls too; the example has no switch to read
  agentAccess: { tokenByHash: ADAPTER, tokensOfUser: ADAPTER, tokensOfWorkspace: byWorkspace, switchOf: byWorkspace, used: ADAPTER, logCall: ADAPTER, lastCalls: byWorkspace },
};

/** Whether a write set writes a row of the example or a change event in its log. */
export function touchesExample(writeSet: WriteSet): boolean {
  const rowOf = (r: unknown) => (r ?? {}) as { workspace_id?: Uuid; organization_id?: Uuid };
  return (
    writeSet.events.some((e) => isExampleWorkspace(e.workspace_id)) ||
    writeSet.writes.some((w) =>
      [rowOf("row" in w ? w.row : undefined), rowOf("before" in w ? w.before : undefined)].some((r) => isExampleWorkspace(r.workspace_id) || isExampleOrganization(r.organization_id)),
    )
  );
}

/** The adapter with the example in front of it, for the tables `schema` knows. */
export function withExample(adapter: DataStore, schema: LocalSchema): DataStore {
  const example = exampleStore(schema);
  const routed = {} as Record<string, unknown>;
  for (const [name, rules] of Object.entries(ROUTES) as [Repository, (typeof ROUTES)[Repository]][]) {
    const real = adapter[name] as unknown as Record<string, (...args: unknown[]) => unknown>;
    const ex = example[name] as unknown as Record<string, (...args: unknown[]) => unknown>;
    const repository: Record<string, (...args: unknown[]) => unknown> = {};
    for (const method of Object.keys(real)) {
      const rule = rules === "workspace" ? byWorkspace : (rules as Record<string, Rule | null>)[method];
      repository[method] = rule ? (...args: unknown[]) => (rule(...args) ? ex[method]!(...args) : real[method]!(...args)) : (...args: unknown[]) => real[method]!(...args);
    }
    routed[name] = repository;
  }
  return {
    ...(routed as unknown as Omit<DataStore, "snapshot" | "apply">),
    snapshot: (workspaceId, tables) => (isExampleWorkspace(workspaceId) ? example.snapshot(workspaceId, tables) : adapter.snapshot(workspaceId, tables)),
    apply: async (writeSet, options) => {
      if (!touchesExample(writeSet)) return adapter.apply(writeSet, options);
      const workspace = (await example.workspaces.get(EXAMPLE_IDS.workspace))!;
      return { ok: false, error: exampleWriteRefusal(workspace) };
    },
  };
}
