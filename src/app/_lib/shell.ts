import "server-only";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { EXAMPLE_IDS, getDataStore, helpPlaces, isExampleWorkspace, isPostgresMode, type HelpPlace } from "@/data";
import { isAgentReadOn } from "@/data/agent-read";
import type { Uuid } from "@/domain/ids";
import { can, checkCreateWorkspace, isArchived, isGuest } from "@/domain/permissions";
import type { AppUser, Workspace, WorkspaceMember, WorkspaceRole } from "@/domain/types";
import { shownSettings } from "@/compose/organization-settings";
import { goneByMe } from "./gone-project";
import { missingCanvasWay } from "./missing-canvas";
import { nextCanvasFor } from "./next-canvas";
import { LAST_PROJECTS_COOKIE, parseLastProjects } from "./preferences";
import { canvasHref } from "./paths";
import { standingOf, type Standing } from "./roles";
import { getSession } from "./session";

/** Everything the top bar and breadcrumbs show. Plain data, safe to pass to client components. */
export interface ShellData {
  user: { id: Uuid; name: string; email: string; homeOrganizations: string[] };
  organization: { id: Uuid; name: string };
  /** `locked`: not yet unlocked in this session; choosing it asks for its password once (slice 8, item 5). */
  organizations: { id: Uuid; name: string; guest: boolean; workspaceCount: number; firstWorkspaceId: Uuid | null; locked: boolean }[];
  /** `infocube`: the workspace's InfoCube switch (slice 20: the home's model checks name the module's topics). */
  workspace: { id: Uuid; name: string; archived: boolean; infocube: boolean };
  /**
   * Which server the page runs on (slice 30): `online` on Postgres, where people and organizations are made by script
   * until the people slice (no "New organization…", "Add person" disabled, B5).
   */
  server: { kind: "local" } | { kind: "online"; name: string | null };
  /** Workspaces of the current organization the user is a member of. */
  workspaces: { id: Uuid; name: string; archived: boolean; role: WorkspaceRole }[];
  role: WorkspaceRole;
  guest: boolean;
  standing: Standing;
  /** The project shown in the top bar: the one open, else the last used in this workspace, else the first. */
  project: { id: Uuid; name: string } | null;
  projects: { id: Uuid; name: string; canvasCount: number }[];
  canvas: { id: Uuid; name: string } | null;
  page: "workspace" | "project" | "canvas";
  /** Whether "New workspace" (current organization) and "New project" are offered. The server checks again. */
  canCreateWorkspace: boolean;
  canCreateProject: boolean;
  /** Slice 39 (S39-01): the top bar's "All apps", while the person reads this organization's InfoCatalog. */
  allApps: boolean;
  /**
   * Slice 44 (S44-03): the sections of "Organization settings…" the person sees (`shownSettings`: the organization's
   * owners and admins, while a module's section is shown); empty: no menu item.
   */
  organizationSettings: string[];
  /**
   * Slice 48 (step 2c): this page is the help's example (its window): the bar's mark, the path without menus, no side
   * panels' cookie written.
   */
  example: boolean;
  /** Slice 48 (step 2c): the example's overview, which "Open the example" opens in its window; null in the example. */
  exampleHref: string | null;
  /** Slice 65: this server lets agents read (`INFOMAPPER_AGENT_READ`): the person's menu has «Access tokens…». */
  agentRead: boolean;
  /** Slice 48 (step 3a): each help topic's place in the example ("Open in example"), by the topic's id. */
  helpPlaces: Readonly<Record<string, HelpPlace>>;
}

interface Where {
  workspaceId: string;
  projectId?: string;
  canvasId?: string;
  /** A workspace page's path after `/w/{id}` that is neither a project nor a canvas (slice 25: `/d/{document}[/view]`). */
  rest?: string;
}

/**
 * Loads the shell for a workspace page. Not a member, or unknown ids: 404 (S0-11). A member's page of an organization
 * this session has not unlocked asks for its password and comes back here afterwards (slice 8, item 4, F3).
 */
export async function loadShell(where: Where): Promise<ShellData> {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  return loadShellFor(session.user, where, session.unlocked);
}

/**
 * Whether this person may open the workspace now: "missing" when it does not exist or they are not a member, "locked"
 * when its organization is not unlocked in this session (slice 8). Pages (`loadShellFor`) and the thumbnail route
 * (slice 12b) answer from the same check.
 */
export async function workspaceAccess(
  user: AppUser,
  workspaceId: string,
  unlocked: ReadonlySet<Uuid>,
): Promise<"missing" | { locked: Workspace } | { workspace: Workspace; member: WorkspaceMember }> {
  const store = getDataStore();
  const workspace = await store.workspaces.get(workspaceId);
  const member = workspace ? await store.workspaces.getMember(workspace.id, user.id) : null;
  if (!workspace || !member) return "missing";
  if (!unlocked.has(workspace.organization_id)) return { locked: workspace };
  return { workspace, member };
}

export async function loadShellFor(user: AppUser, where: Where, unlocked: ReadonlySet<Uuid>): Promise<ShellData> {
  const store = getDataStore();
  const access = await workspaceAccess(user, where.workspaceId, unlocked);
  if (access === "missing") notFound();
  if ("locked" in access) {
    const workspace = access.locked;
    const path = `/w/${workspace.id}${where.projectId ? `/p/${where.projectId}` : ""}${where.canvasId ? `/c/${where.canvasId}` : ""}${where.rest ?? ""}`;
    redirect(`/sign-in?org=${workspace.organization_id}&next=${encodeURIComponent(path)}`);
  }
  const { workspace, member } = access;

  const [organizations, myWorkspaces, myOrgMemberships, projects, licences] = await Promise.all([
    store.organizations.listForUser(user.id),
    store.workspaces.listForUser(user.id),
    store.organizations.listMembershipsOfUsers([user.id]),
    store.projects.list(workspace.id),
    store.organizations.listLicences(workspace.organization_id),
  ]);
  // slice 48 (step 2b): the help's example's organization is on nobody's list, so it is read by its id
  const example = isExampleWorkspace(workspace.id);
  const organization = example ? await store.organizations.get(workspace.organization_id) : organizations.find((o) => o.id === workspace.organization_id);
  if (!organization) notFound();

  const workspacesHere = myWorkspaces.filter((w) => w.organization_id === organization.id);
  const roles = await Promise.all(workspacesHere.map((w) => store.workspaces.getMember(w.id, user.id)));
  const projectRows = await Promise.all(
    projects.map(async (p) => ({
      id: p.id,
      name: p.name,
      canvasCount: (await store.canvases.listLinksOfProject(workspace.id, p.id)).length,
    })),
  );

  let project: { id: Uuid; name: string } | null = null;
  let canvas: { id: Uuid; name: string } | null = null;
  if (where.projectId) {
    project = projectRows.find((p) => p.id === where.projectId) ?? null;
    // a project that no longer exists (deleted, or never in this workspace) opens the workspace home with a toast, for
    // every arrival: a typed address, a link, Back or Forward (slice 6b, step 1 answer 5); drawn again as the result of
    // your own action that removed it (its delete, an undo or a redo), without that toast: the action has its own
    // (slice 12a, F2)
    if (!project) await leaveMissingCanvas(workspace.id, where.projectId, where.canvasId ?? "");
  } else {
    const remembered = parseLastProjects((await cookies()).get(LAST_PROJECTS_COOKIE)?.value)[workspace.id];
    project = projectRows.find((p) => p.id === remembered) ?? projectRows[0] ?? null;
  }
  if (where.canvasId) {
    const links = project ? await store.canvases.listLinksOfProject(workspace.id, project.id) : [];
    const row = links.some((l) => l.canvas_id === where.canvasId)
      ? await store.canvases.get(workspace.id, where.canvasId)
      : null;
    // A canvas no longer in this project (slice 2a): `leaveMissingCanvas`
    if (!row) return leaveMissingCanvas(workspace.id, where.projectId!, where.canvasId);
    canvas = { id: row.id, name: row.name };
  }

  const homeOrgIds = new Set(myOrgMemberships.map((m) => m.organization_id));
  const archived = isArchived(workspace);
  return {
    user: {
      id: user.id,
      name: user.display_name,
      email: user.email,
      homeOrganizations: organizations.filter((o) => homeOrgIds.has(o.id)).map((o) => o.name),
    },
    organization: { id: organization.id, name: organization.name },
    organizations: organizations.map((o) => {
      const mine = myWorkspaces.filter((w) => w.organization_id === o.id);
      return {
        id: o.id,
        name: o.name,
        guest: !homeOrgIds.has(o.id),
        workspaceCount: mine.length,
        firstWorkspaceId: mine[0]?.id ?? null,
        locked: !unlocked.has(o.id),
      };
    }),
    workspace: { id: workspace.id, name: workspace.name, archived, infocube: !!workspace.infocube },
    // Q7: the badge's value, from the adapter and a plain variable naming the database environment (`dev`)
    server: isPostgresMode() ? { kind: "online", name: process.env.INFOMAPPER_SERVER_NAME?.trim() || null } : { kind: "local" },
    workspaces: workspacesHere.map((w, i) => ({ id: w.id, name: w.name, archived: isArchived(w), role: roles[i]!.role })),
    role: member.role,
    // the example's Reader is no guest: the example is everyone's (H5.1)
    guest: !example && isGuest(workspace, user.id, myOrgMemberships),
    standing: standingOf(member.role, archived),
    project,
    projects: projectRows,
    canvas,
    page: where.canvasId ? "canvas" : where.projectId ? "project" : "workspace",
    canCreateWorkspace:
      checkCreateWorkspace(organization.id, myOrgMemberships.find((m) => m.organization_id === organization.id) ?? null) === null,
    canCreateProject: can({ workspace, member }, "project.create"),
    // slice 54 (D-P1 (b)): everyone signed in, never in the example's window (D-100, H5.2)
    allApps: !example,
    organizationSettings: shownSettings(myOrgMemberships.find((m) => m.organization_id === organization.id)?.role ?? null, licences),
    example,
    exampleHref: example ? null : canvasHref(EXAMPLE_IDS.workspace, EXAMPLE_IDS.project("a"), EXAMPLE_IDS.canvas("overview")),
    agentRead: isAgentReadOn(),
    helpPlaces: helpPlaces(),
  };
}

/**
 * Leaves a canvas page whose canvas is not there, by `missingCanvasWay` (D-38): `loadShell` when the canvas or its
 * project is gone, and the canvas page when its own read no longer has the canvas that `loadShell` saw, because a delete
 * landed in between (slice 12a, the race of step 2's run). A project that no longer exists leads to the workspace home
 * (`?gone=project`, or silently after your own action that removed it, `gone-project.ts`); a canvas no longer in its
 * project opens the project's first other canvas (`?moved=1`, or after your own action the one it chose,
 * `next-canvas.ts`). Never returns.
 */
export async function leaveMissingCanvas(workspaceId: string, projectId: string, canvasId: string): Promise<never> {
  const store = getDataStore();
  const projectLive = !!(await store.projects.get(workspaceId, projectId));
  const ownAction = (await headers()).has("next-action");
  const way = missingCanvasWay({
    workspaceId,
    projectId,
    canvasId,
    projectLive,
    links: projectLive ? await store.canvases.listLinksOfProject(workspaceId, projectId) : [],
    ownAction,
    next: ownAction && canvasId ? await nextCanvasFor(canvasId) : null,
    projectGoneByMe: ownAction && !projectLive && (await goneByMe(projectId)),
  });
  if ("to" in way) redirect(way.to);
  notFound();
}
