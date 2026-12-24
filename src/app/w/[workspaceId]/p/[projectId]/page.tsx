import { TimingRecord } from "@/app/_lib/timing";
import { AppShell } from "@/app/_components/app-shell";
import { UndoButtons, UndoProvider } from "@/app/_components/undo";
import { loadProjectView } from "@/app/_lib/project-view";
import { loadShell } from "@/app/_lib/shell";
import { projectOpenNotes, projectRequirements, projectStats } from "@/app/_panels/stats";
import Link from "next/link";
import { canvasHref, projectHref } from "@/app/_lib/paths";
import { thumbnailHrefs } from "@/app/_lib/thumbnails";
import { getDataStore } from "@/data";
import { moduleHomeData } from "@/compose";
import type { Uuid } from "@/domain/ids";
import { projectLabels, type ProjectLabelContext } from "@/domain/model/labels";
import { buildRequirementIndex } from "@/domain/model/requirement-index";
import { modelConsistency } from "@/domain/source-changes/consistency";
import type { CanvasItem, WorkspaceModel } from "@/domain/types";
import { CanvasThumbnail } from "@/ui/canvas-thumbnail";
import { ProjectConsistency } from "./_components/project-consistency";
import { ChecksStat, ProjectChecks } from "./_components/project-checks";
import { ProjectUnfinished } from "./_components/project-unfinished";
import { homeChecks, homeUnfinished, projectModelChecks, projectUnfinished } from "@/app/_lib/project-checks";
import { ProjectDelete } from "./_components/project-delete";
import { ProjectHeading } from "./_components/project-heading";
import { ProjectLabels } from "./_components/project-labels";
import { ProjectNotes } from "./_components/project-notes";
import { ProjectRequirements } from "./_components/project-requirements";
import { CanvasAddButtons, CanvasTiles, HiddenTabsCount } from "./_components/project-tiles";

/** What `projectLabels` needs to know about the cards on some canvases. */
function labelContext(model: WorkspaceModel, items: readonly CanvasItem[]): ProjectLabelContext {
  const mappingEnds = new Map<Uuid, { attributeId: Uuid; columnIds: Uuid[] }>(model.mappings.map((m) => [m.id, { attributeId: m.attribute_id, columnIds: [] }]));
  for (const i of model.mappingInputs) mappingEnds.get(i.mapping_id)?.columnIds.push(i.source_column_id);
  return {
    entitiesHere: new Set(items.flatMap((i) => (i.entity_id ? [i.entity_id] : []))),
    tablesHere: new Set(items.flatMap((i) => (i.source_table_id ? [i.source_table_id] : []))),
    entityOfAttribute: new Map(model.attributes.map((a) => [a.id, a.entity_id])),
    tableOfColumn: new Map(model.sourceColumns.map((c) => [c.id, c.source_table_id])),
    mappingEnds,
  };
}

// Project home (D-29): the project's canvases as tiles; the labels used on them and pinned to the project, and the
// number and list of their open notes (slice 3a); the requirements whose scope touches its canvases (slice 4a); model
// consistency (slice 7b, item 25); its name and description, editable (slice 9, D-59); Undo and Redo, buttons and keys,
// on the person's history of the workspace, and "Delete this project" at its end (slice 12a, D-65). Each tile shows its
// canvas's thumbnail and frame count (slice 12b), computed here from the rows the page reads anyway: the thumbnail is
// a server-rendered slot referring to the drawing's address (PRD P5); nothing of it goes into `loadProjectView`, which
// the canvas page shares (step 1, F3).
export default async function ProjectHomePage({ params }: PageProps<"/w/[workspaceId]/p/[projectId]">) {
  const { workspaceId, projectId } = await params;
  const shell = await loadShell({ workspaceId, projectId });
  const view = await loadProjectView(shell);
  const n = view.canvases.length;
  const store = getDataStore();
  const ws = shell.workspace.id;
  const [model, items, labels, links, pins, notes, frames, allCanvases, requirements, requirementLinks, sourceChanges, history] = await Promise.all([
    store.model.load(ws),
    store.canvasItems.list(ws),
    store.labels.list(ws),
    store.labels.listLinks(ws),
    store.labels.listPins(ws),
    store.notes.list(ws),
    store.frames.list(ws),
    store.canvases.list(ws),
    store.requirements.list(ws),
    store.requirements.listLinks(ws),
    store.model.listChanges(ws),
    store.undoHistory.state(ws, shell.user.id),
  ]);
  // labels with a live canvas (slice 3b): “Open live canvas” instead of “Open as live canvas”
  const withLive = new Set(allCanvases.filter((c) => c.deleted_at === null && c.live_label_id).map((c) => c.live_label_id!));
  const st = projectStats(model, items, view.canvases.map((c) => c.id));

  // Labels: pinned first, then by items; each opens on the first canvas (tab order) where it marks something.
  const pinned = new Set(pins.filter((p) => p.project_id === view.project.id).map((p) => p.label_id));
  const itemsOf = (canvasIds: readonly Uuid[]) => items.filter((i) => canvasIds.includes(i.canvas_id));
  const rows = projectLabels(labels, links, pinned, labelContext(model, itemsOf(view.canvases.map((c) => c.id))));
  const usedOn = view.canvases.map((c) => ({ id: c.id, labels: new Set(projectLabels(labels, links, new Set(), labelContext(model, itemsOf([c.id]))).map((r) => r.label.id)) }));
  const projectLabelRows = rows.map(({ label, items: count, pinned: isPinned }) => {
    const canvasId = usedOn.find((c) => c.labels.has(label.id))?.id ?? view.canvases[0]!.id;
    return { id: label.id, name: label.name, items: count, pinned: isPinned, live: withLive.has(label.id), href: `${canvasHref(ws, view.project.id, canvasId)}?label=${label.id}` };
  });

  // Requirements whose scope touches the project's canvases (slice 4a): one index for the page
  // what feeds the facts and dimensions (slice 15d, D4): the requirements follow dimensional mappings; the thumbnails count them.
  // One read of the module's rows serves the model checks too (slice 20, F19).
  const homeData = await moduleHomeData(shell.workspace, model);
  const { rowFeeds, feeds } = homeData;
  const requirementIndex = buildRequirementIndex(requirements, requirementLinks, model, feeds);
  const projectReqs = projectRequirements(requirementIndex, items, view.canvases.map((c) => c.id));
  const reqCovered = projectReqs.filter((r) => r.done).length;

  // Model consistency (slice 7b, item 25): computed on every load; each line opens its object on a canvas (F15)
  const consistency = modelConsistency(model, items, view.canvases.map((c) => c.id), requirementIndex, projectReqs, sourceChanges);
  const firstCanvasId = view.canvases[0]!.id;
  // Model checks (slice 20, PRD items 1–2): the project's scope, after consistency; 20 lines per group rendered here
  const canvasIds = view.canvases.map((c) => c.id);
  const homeRead = { data: homeData, lookup: requirementIndex.lookup };
  const checkWhere = { workspaceId: ws, projectId: view.project.id, canvasIds, items, hidden: view.hidden };
  const checks = homeChecks(await projectModelChecks(shell.workspace, model, items, canvasIds, homeRead), checkWhere);
  // "Not finished yet" (slice 66): what the model still lacks, in the same scope; no check, no mark, not counted above
  const lacking = homeUnfinished(await projectUnfinished(shell.workspace, model, items, canvasIds, homeRead), checkWhere, undefined, undefined, shell.standing === "full");
  const consistencyHref = (canvasId: string, query: string) => `${canvasHref(ws, view.project.id, canvasId || firstCanvasId)}?${query}`;

  // Open notes: canvas by canvas in tab order; each opens its canvas with the note selected (S3A-05)
  const openNotes = projectOpenNotes(notes, view.canvases, items, frames, model).map((n) => ({
    ...n,
    href: `${canvasHref(ws, view.project.id, n.canvasId)}?note=${n.id}`,
  }));

  // Thumbnails and frame counts (slice 12b): one index for the page, the canvases' rows grouped once
  const tabCanvases = view.canvases.flatMap((c) => allCanvases.filter((x) => x.id === c.id));
  // a fact's or a dimension's rows count their feeds, as on the canvas (slice 15c, C12)
  const hrefs = thumbnailHrefs(ws, tabCanvases, { items, frames, notes }, { model, requirements, labels, labelLinks: links, rowFeeds });
  const thumbnails = Object.fromEntries(view.canvases.map((c) => [c.id, <CanvasThumbnail key={c.id} href={hrefs.get(c.id) ?? null} />]));
  const frameCounts = Object.fromEntries(view.canvases.map((c) => [c.id, frames.filter((f) => f.canvas_id === c.id).length]));

  // slice 38 (B3): the workspace's other projects, as the project switcher lists them
  const otherProjects = shell.projects.filter((p) => p.id !== view.project.id);
  return (
    <UndoProvider workspaceId={ws} state={history}>
    {/* slice 38 (S38-03, B4): a page, as the workspace home: no side panels, no panels' toggles, no panels' cookie */}
    <AppShell shell={shell} project={{ view, currentCanvasId: null, tools: <UndoButtons />, page: true }} follow>
      <div data-testid="page-project-home" className="min-h-full bg-im-surface px-[clamp(16px,4vw,48px)] pb-12 pt-7">
        {/* up to 1,320 px, centred, the prototype's gutters */}
        <div className="mx-auto max-w-[1320px]">
          <div className="mb-1 text-xs text-im-ink-3">Project</div>
          <ProjectHeading workspaceId={ws} project={view.project} editable={view.canEditProject} />
          <div className="mb-1 mt-3.5 flex flex-wrap gap-2 [&>span]:rounded-[14px] [&>span]:bg-im-surface [&>span]:px-[11px] [&>span]:py-[3px] [&>span]:text-xs [&>span]:text-im-ink-2 [&>span]:shadow-[0_0_0_1px_var(--im-line)] [&_b]:font-semibold [&_b]:text-im-ink">
            <span>
              <b>{n}</b> canvas{n === 1 ? "" : "es"}
            </span>
            <span>
              <b>{st.entities}</b> entit{st.entities === 1 ? "y" : "ies"}
            </span>
            <span>
              <b>{st.sourceTables}</b> source table{st.sourceTables === 1 ? "" : "s"}
            </span>
            <span>
              <b>{st.mapped}</b> of <b>{st.attributes}</b> attributes mapped
            </span>
            <span data-testid="stat-open-notes">
              <b>{openNotes.length}</b> open note{openNotes.length === 1 ? "" : "s"}
            </span>
            <span data-testid="stat-requirements">
              <b>{projectReqs.length}</b> requirement{projectReqs.length === 1 ? "" : "s"}, <b>{reqCovered}</b> covered
            </span>
            <ChecksStat count={checks.count} high={checks.high} />
          </div>
          {/* slice 38 (S38-03): two columns above 1,100 px (the prototype's .pg-cols): the work on the left, the lists on the
              right; one column at 1,100 px and less, in the same order */}
          <div data-testid="columns-project-home" className="grid grid-cols-1 items-start gap-x-12 min-[1101px]:grid-cols-[minmax(0,1fr)_420px]">
            <div data-testid="column-project-work" className="min-w-0">
              {/* slice 49 (S49-04, LF-26): Canvases first under the stats, the two add buttons beside the heading (LF-28) */}
              <div className="mb-2.5 mt-7 flex flex-wrap items-center gap-2">
                <h3 className="text-[13px] font-semibold text-im-ink">Canvases</h3>
                <HiddenTabsCount view={view} />
                <CanvasAddButtons view={view} />
              </div>
              <CanvasTiles view={view} thumbnails={thumbnails} frames={frameCounts} />
              <ProjectConsistency consistency={consistency} href={consistencyHref} projectId={view.project.id} />
              <ProjectChecks checks={checks} workspaceId={ws} projectId={view.project.id} editable={shell.standing === "full"} />
              <ProjectUnfinished lacking={lacking} workspaceId={ws} projectId={view.project.id} />
            </div>
            <div data-testid="column-project-lists" className="min-w-0">
              <h3 className="mb-2.5 mt-7 text-[13px] font-semibold text-im-ink">Requirements</h3>
              <ProjectRequirements
                projectId={view.project.id}
                requirements={projectReqs}
                canvases={view.canvases.map((c) => ({ id: c.id, href: canvasHref(ws, view.project.id, c.id) }))}
              />
              <h3 className="mb-2.5 mt-7 text-[13px] font-semibold text-im-ink">Labels in this project</h3>
              <ProjectLabels workspaceId={ws} projectId={view.project.id} labels={projectLabelRows} editable={shell.standing === "full"} />
              <h3 className="mb-2.5 mt-7 text-[13px] font-semibold text-im-ink">Open notes</h3>
              <ProjectNotes notes={openNotes} />
              {/* slice 38 (B3): what the prototype's right panel said; not shown with one project */}
              {otherProjects.length > 0 && (
                <section data-testid="section-other-projects">
                  <h3 className="mb-1.5 mt-7 text-[13px] font-semibold text-im-ink-2">Other projects</h3>
                  <p className="mb-2.5 text-[12.5px] text-im-ink-3">
                    The model is shared by all {shell.projects.length} projects: an entity changed here is changed everywhere.
                  </p>
                  <div className="flex flex-col">
                    {otherProjects.map((p) => (
                      <Link
                        key={p.id}
                        href={projectHref(ws, p.id)}
                        data-testid="item-other-project"
                        className="flex min-h-target items-baseline gap-2 rounded-md px-2 py-1.5 text-[13px] hover:bg-im-hover"
                      >
                        <span className="min-w-0 flex-1 truncate">{p.name}</span>
                        <span className="flex-none text-[12px] text-im-ink-3">
                          {p.canvasCount} canvas{p.canvasCount === 1 ? "" : "es"}
                        </span>
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>
          {view.canDeleteProject && (
            <ProjectDelete
              workspaceId={ws}
              project={{ id: view.project.id, name: view.project.name, version: view.project.version }}
              only={shell.projects.length < 2}
              // the preview (P4): from the page's own data, the projects each canvas is in
              deleted={view.canvases.filter((c) => c.projectIds.every((id) => id === view.project.id)).map((c) => c.name)}
              staying={view.canvases.filter((c) => c.projectIds.some((id) => id !== view.project.id)).map((c) => c.name)}
            />
          )}
        </div>
      </div>
    </AppShell>
    {/* slice 29 (Q9): the page's reads, hidden, with INFOMAPPER_TIMING=1 only */}
    <TimingRecord />
    </UndoProvider>
  );
}
