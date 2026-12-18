import "server-only";
import { getDataStore } from "@/data";
import type { Uuid } from "@/domain/ids";
import { hiddenInProject } from "@/domain/model/canvas-tabs";
import { can } from "@/domain/permissions";
import type { CanvasLook } from "@/domain/types";
import { cardsPerCanvas } from "../_panels/stats";
import type { ShellData } from "./shell";

/** What the project home and the canvas tabs show. Plain data, safe to pass to client components. */
export interface ProjectView {
  workspaceId: Uuid;
  project: { id: Uuid; name: string; description: string | null; version: number };
  /** May edit the project's name and description (slice 9, D-59). The server checks again. */
  canEditProject: boolean;
  /** May delete the project from its home (slice 12a, D-65): `project.delete`, not archived. The server checks again. */
  canDeleteProject: boolean;
  /** May create, rename and move canvases between projects. The server checks again. */
  canEdit: boolean;
  /** The project's canvases in tab order, with the projects each one is in, their number of cards and their look. */
  canvases: { id: Uuid; name: string; version: number; projectIds: Uuid[]; cards: number; look: CanvasLook; liveLabel: string | null }[];
  projects: { id: Uuid; name: string }[];
  /** Canvases of this workspace that are not in this project ("Add a canvas from another project"). */
  outside: { id: Uuid; name: string; projectNames: string[] }[];
  /**
   * The canvases of this project the person hid from their own tabs, in tab order (slice 64, D-S3; a project with nothing
   * visible reads as none hidden, D-T8). `canvases` keeps every canvas: the project's stats, checks and tree read it.
   */
  hidden: Uuid[];
  /** The person's live hides in every project, as stored (the canvas page's «Show on canvas» reads them, H3). */
  hiddenTabs: { projectId: Uuid; canvasId: Uuid }[];
  /** May hide canvases from their own tabs (`canvas.hide_tab`, every role, also when archived; never in the example). */
  canHideTabs: boolean;
}

export async function loadProjectView(shell: ShellData): Promise<ProjectView> {
  const store = getDataStore();
  const workspaceId = shell.workspace.id;
  const projectId = shell.project!.id;
  const [workspace, member, project, projects, canvases, links, items, labels, hiddenRows] = await Promise.all([
    store.workspaces.get(workspaceId),
    store.workspaces.getMember(workspaceId, shell.user.id),
    store.projects.get(workspaceId, projectId),
    store.projects.list(workspaceId),
    store.canvases.list(workspaceId),
    store.canvases.listLinksOfProject(workspaceId, projectId),
    store.canvasItems.list(workspaceId),
    store.labels.list(workspaceId),
    store.canvases.hiddenTabs(workspaceId, shell.user.id),
  ]);
  /** A live canvas's label (slice 3b): the tab's and the tile's tag icon. */
  const liveLabelOf = (labelId: Uuid | null) => (labelId ? (labels.find((l) => l.id === labelId && l.deleted_at === null)?.name ?? null) : null);
  const cards = cardsPerCanvas(items);
  const linksByCanvas = new Map<Uuid, Uuid[]>();
  for (const c of canvases) {
    const of = await store.canvases.listLinksOfCanvas(workspaceId, c.id);
    linksByCanvas.set(c.id, of.map((l) => l.project_id));
  }
  const projectName = (id: Uuid) => projects.find((p) => p.id === id)?.name ?? "";
  const inProject = new Set(links.map((l) => l.canvas_id));
  const order = links.filter((l) => canvases.some((c) => c.id === l.canvas_id)).map((l) => l.canvas_id);
  const hidden = hiddenInProject(hiddenRows, projectId, order);

  return {
    workspaceId,
    project: { id: project!.id, name: project!.name, description: project!.description, version: project!.version },
    canEdit: can({ workspace: workspace!, member }, "canvas.create"),
    canEditProject: can({ workspace: workspace!, member }, "project.edit"),
    canDeleteProject: can({ workspace: workspace!, member }, "project.delete"),
    canvases: links.map((l) => {
      const c = canvases.find((x) => x.id === l.canvas_id)!;
      return { id: c.id, name: c.name, version: c.version, projectIds: linksByCanvas.get(c.id) ?? [], cards: cards.get(c.id) ?? 0, look: c.look, liveLabel: liveLabelOf(c.live_label_id) };
    }),
    projects: projects.map((p) => ({ id: p.id, name: p.name })),
    outside: canvases
      .filter((c) => !inProject.has(c.id))
      .map((c) => ({ id: c.id, name: c.name, projectNames: (linksByCanvas.get(c.id) ?? []).map(projectName) })),
    hidden: order.filter((id) => hidden.has(id)),
    hiddenTabs: hiddenRows.map((r) => ({ projectId: r.project_id, canvasId: r.canvas_id })),
    canHideTabs: !shell.example && can({ workspace: workspace!, member }, "canvas.hide_tab"),
  };
}
