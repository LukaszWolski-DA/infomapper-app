import { TimingRecord } from "@/app/_lib/timing";
import { placeCardAction, placeCardsAction, placeContextAction, placeRequirementCardsAction, removeCardAction, removeCardsAction, updateCardAction } from "@/app/_actions/canvas-item";
import {
  arrangeIntoFramesAction,
  createFrameAction,
  deleteFrameAction,
  fitFrameAction,
  moveOnCanvasAction,
  putInNewFrameAction,
  resetCanvasViewAction,
  setCanvasNamesAction,
  resizeFrameAction,
  setAllFramesCollapsedAction,
  setFrameCollapsedAction,
  updateFrameAction,
} from "@/app/_actions/frame";
import { saveCanvasLookAction } from "@/app/_actions/canvas";
import { linkRequirementAction } from "@/app/_actions/requirement";
import { labelForLiveCanvasAction, removeFromLiveCanvasAction } from "@/app/_actions/live";
import { liveNoticesFor } from "@/app/_lib/live-notices";
import { createNoteAction, deleteNoteAction, moveNoteAction, moveNotesAction, pinNoteAction, unpinNoteAction, updateNoteAction } from "@/app/_actions/note";
import { AppShell } from "@/app/_components/app-shell";
import { ModulesProvider } from "@/app/_components/modules";
import { moduleLines, moduleView, requirementFeeds, STORE_SCHEMA } from "@/compose";
import { extEntities, extGoneText } from "@/compose/checks";
import { CREATE_ACTIONS } from "@/compose/actions";
import { NO_MODULES } from "@/ui/modules";
import { MovedNotice } from "@/app/_components/moved-notice";
import { canvasTitle } from "@/ui/titles";
import { getSession } from "@/app/_lib/session";
import { workspaceAccess } from "@/app/_lib/shell";
import type { Metadata } from "next";
import { ViewStateBar } from "@/app/_components/view-state-bar";
import { UndoButtons, UndoProvider } from "@/app/_components/undo";
import { WorkingContextButton, WorkingContextProvider } from "@/app/_components/working-context";
import { loadProjectView } from "@/app/_lib/project-view";
import { canvasHref } from "@/app/_lib/paths";
import { hiddenPlaces } from "@/domain/model/canvas-tabs";
import { leaveMissingCanvas, loadShell } from "@/app/_lib/shell";
import { Inspector } from "@/app/_panels/inspector";
import { LeftPanel } from "@/app/_panels/left-panel";
import { PanelsProvider } from "@/app/_panels/panels-context";
import { StatusBar } from "@/app/_panels/status-bar";
import { buildTree } from "@/app/_panels/tree-data";
import { systemImports } from "@/app/_panels/import/system-imports";
import { buildCards, type CardData } from "@/canvas/card-data";
import { buildRequirementCards } from "@/canvas/requirement-card-data";
import { buildFrames, conceptsOf } from "@/canvas/frame-data";
import { FrameToolButton } from "@/canvas/FrameToolButton";
import { buildLines, type CanvasLines, type ModuleLineData, type Selection } from "@/canvas/line-data";
import type { ShowTarget } from "@/canvas/context";
import { buildNotes } from "@/canvas/note-data";
import { NoteToolButton } from "@/canvas/NoteToolButton";
import { MoreTools } from "@/canvas/MoreTools";
import { MORE_FOCUS, MORE_NAMES, MORE_TOOLS } from "@/canvas/more-breakpoints";
import { CanvasToolbar, ToolbarSeparator } from "@/canvas/CanvasToolbar";
import { NamesMenu } from "@/canvas/NamesMenu";
import { CanvasProvider } from "@/canvas/CanvasProvider";
import { EntityToolButton } from "@/canvas/EntityToolButton";
import { HandToolButton } from "@/canvas/HandToolButton";
import { FocusButton } from "@/canvas/Focus";
import { ChangesButton } from "@/canvas/Changes";
import { changesImport } from "@/canvas/changes-import";
import { LayerSwitch } from "@/canvas/LayerSwitch";
import { CanvasLookProvider } from "@/canvas/look";
import { ModelCanvas } from "@/canvas/ModelCanvas";
import { SelectionHistory } from "@/canvas/SelectionHistory";
import { CanvasThrowHook, TestHooks } from "@/canvas/TestHooks";
import { CanvasErrorBoundary } from "@/app/_components/canvas-error-boundary";
import { NotationSwitch } from "@/canvas/NotationSwitch";
import { ZoomControls } from "@/canvas/ZoomControls";
import { getDataStore } from "@/data";
import { areTestHooksOn, isMeasurementBuild } from "@/data/local/measure-mode";
import { labelItemCounts, labelNamesByItem } from "@/domain/model/labels";
import { liveMembership, liveRemoveQuestion, liveRemoveWhat } from "@/domain/model/live";
import { contextCookieName, parseContextCookie } from "@/ui/working-context-cookie";
import { cookies } from "next/headers";
import { lastContentEditor } from "@/domain/model/mapping-rules";
import { buildRequirementIndex } from "@/domain/model/requirement-index";
import { lastRequirementEditor } from "@/domain/model/requirements";
import { RememberLastCanvas } from "@/app/_lib/last-canvas";
import type { WorkspaceModel } from "@/domain/types";
import { workspacePeople } from "@/app/_lib/people";

// Canvas page: tabs, the left panel (model and sources), the model canvas and the right panel (slice 1a); the Entity
// tool and Undo and Redo in the top bar (slice 1b); the Hand tool, a selection of several cards, the canvas's look and
// layer mode, and “On canvases” in the panels (slice 2a); frames and the Frame tool (slice 2b); working labels: their
// marks on the canvas, the Labels field and the label panel, notes on the canvas (slice 3a). `?card=entity:<id>` or `?card=source:<id>` selects that card
// and shows it on arrival, `?label=<id>` opens that label's panel, `?note=<id>` selects that note (the project home's open
// notes); `?map=`, `?row=` and `?system=` select a mapping, a row or a source system (model consistency, slice 7b);
// `?moved=1` says that the address you opened is no longer in this project.
/**
 * «{canvas} · InfoMapper» in the tab or the canvas's own window (slice 60, D-S5): Next.js's metadata, so the server's HTML
 * has it and a fresh page (a rename, another window's change) brings it. Only for those who may open the canvas, by the
 * workspace's pages' own access (`workspaceAccess`, as the thumbnails); otherwise the root layout's «InfoMapper», and the
 * page itself goes where it goes.
 */
export async function generateMetadata({ params }: PageProps<"/w/[workspaceId]/p/[projectId]/c/[canvasId]">): Promise<Metadata> {
  const { workspaceId, canvasId } = await params;
  const session = await getSession();
  if (!session) return {};
  const access = await workspaceAccess(session.user, workspaceId, session.unlocked);
  if (access === "missing" || "locked" in access) return {};
  const canvas = await getDataStore().canvases.get(workspaceId, canvasId);
  return canvas && canvas.deleted_at === null ? { title: canvasTitle(canvas.name) } : {};
}

export default async function CanvasPage({
  params,
  searchParams,
}: PageProps<"/w/[workspaceId]/p/[projectId]/c/[canvasId]">) {
  const { workspaceId, projectId, canvasId } = await params;
  const query = await searchParams;
  const renameOnOpen = query.rename === "1";
  const shell = await loadShell({ workspaceId, projectId, canvasId });
  const view = await loadProjectView(shell);
  // the composition root's tables: the modules' rows are read for the page (slice 15a)
  const store = getDataStore(STORE_SCHEMA);
  const ws = shell.workspace.id;
  // when the data is read: a page that arrives late must not put back an older state, nor hide a card, frame or note
  // created after it (slice 3a step 5, slice 3b step 1: `mergeFresh`)
  const readAt = new Date().toISOString();
  const [model, allItems, canvases, workspace, history, projects, frameRows, labels, labelLinks, noteRows, users, requirements, requirementLinks, imports, sourceChanges] = await Promise.all([
    store.model.load(ws),
    store.canvasItems.list(ws),
    store.canvases.list(ws),
    store.workspaces.get(ws),
    store.undoHistory.state(ws, shell.user.id),
    store.projects.list(ws),
    store.frames.list(ws),
    store.labels.list(ws),
    store.labels.listLinks(ws),
    store.notes.listOfCanvas(ws, canvasId),
    workspacePeople(store, workspaceId),
    store.requirements.list(ws),
    store.requirements.listLinks(ws),
    store.model.listImports(ws),
    store.model.listChanges(ws),
  ]);
  // measurement-only switches (slice 2a diagnosis): only in the measurement-only production build (AD-31); slice 3a:
  // `nolabelmarks` draws no label mark (rows, headers, lines), `nonotes` no note
  const diag = isMeasurementBuild() && typeof query.diag === "string" ? query.diag.split(",") : [];
  const labelNames = diag.includes("nolabelmarks") ? new Map<string, string[]>() : labelNamesByItem(labels, labelLinks);
  const frames = buildFrames(frameRows.filter((f) => f.canvas_id === canvasId));
  const conceptFrames: Record<string, number> = {};
  for (const f of frameRows) if (f.concept_id && canvases.some((c) => c.id === f.canvas_id)) conceptFrames[f.concept_id] = (conceptFrames[f.concept_id] ?? 0) + 1;
  // a delete that landed after `loadShell` read the canvas (slice 12a): the same way as arriving at a deleted canvas (D-38)
  const canvas = canvases.find((c) => c.id === canvasId) ?? (await leaveMissingCanvas(ws, projectId, canvasId));
  const undoState = history;
  // Four-eyes (AD-06): the panel says beforehand who may not approve; the server checks again.
  const fourEyes = !!workspace?.four_eyes;
  const events = fourEyes ? await store.changeEvents.list(ws) : [];
  const contentAuthors = Object.fromEntries(model.mappings.map((m) => [m.id, fourEyes ? lastContentEditor(m, events) : ""]).filter(([, u]) => u));
  // the modules' part (slice 15a, AD-33): roles on cards and in panels, their tabs and creates
  const modules = workspace ? await moduleView(store, workspace, model, CREATE_ACTIONS, events) : NO_MODULES;
  const liveCanvases = new Set(canvases.map((c) => c.id));
  const items = allItems.filter((i) => liveCanvases.has(i.canvas_id));
  // a live canvas (slice 3b): its label, what that label makes relevant (computed once here, never while rendering),
  // and the mappings that carry it (the others are drawn faded)
  const liveLabel = canvas.live_label_id ? (labels.find((l) => l.id === canvas.live_label_id && l.deleted_at === null) ?? null) : null;
  const liveLinks = liveLabel ? labelLinks.filter((k) => k.deleted_at === null) : [];
  const membership = liveLabel ? liveMembership(liveLabel.id, { ...model, links: liveLinks }) : null;
  const liveMappings = liveLabel ? new Set(liveLinks.filter((k) => k.label_id === liveLabel.id && k.mapping_id).map((k) => k.mapping_id!)) : null;
  const cards = buildCards(model, items.filter((i) => i.canvas_id === canvasId), labelNames, liveLabel && membership
      ? {
          labelName: liveLabel.name,
          relevantRows: membership.relevantRows,
          removeOf: (target) => {
            const q = liveRemoveQuestion(liveLabel.id, target, { ...model, links: liveLinks });
            return { direct: !!q.direct, what: liveRemoveWhat(q, target.kind), others: q.viaRows.length + q.viaMappings.length };
          },
        }
      : null,
    sourceChanges,
    canvas,
    modules.roles,
    modules.rowMarks,
    modules.rowFeeds,
  );
  // requirements (slice 4a): the index is built once per page here for the left panel; the panels build theirs once
  // per data version in the browser
  const requirementIndex = buildRequirementIndex(requirements, requirementLinks, model, requirementFeeds(modules, model));
  // requirement cards (slice 4b-2): this canvas's cards with a requirement, drawn from the same index
  const requirementCards = buildRequirementCards(items.filter((i) => i.canvas_id === canvasId), requirementIndex);
  const tree = buildTree(model, items, canvasId, view.canvases.map((c) => c.id), requirementIndex, sourceChanges, modules.tabs);
  // the status bar's requirements for the whole workspace (PRD item 31), and who last changed each requirement's content
  // for the panel's four-eyes hint (AD-06; only with four-eyes on, the server checks again)
  const requirementCounts = { count: requirementIndex.requirements.length, covered: requirementIndex.coveredCount };
  const requirementAuthors = fourEyes ? Object.fromEntries(requirementIndex.requirements.map((r) => [r.id, lastRequirementEditor(r, events)])) : {};
  const editable = shell.standing === "full";
  // the working context (slice 3b): for those who change labels (AD-05: the same roles as model editors), from this
  // person's browser; the labels with how many items each marks, for its menu and the status bar
  const itemCounts = labelItemCounts(labelLinks);
  const countedLabels = labels.filter((l) => l.deleted_at === null).map((l) => ({ id: l.id, name: l.name, items: itemCounts.get(l.id) ?? 0 }));
  const contextCookie = parseContextCookie((await cookies()).get(contextCookieName(shell.user.id, ws))?.value);
  // notes: editors and reviewers write them (Łukasz's step 0 answer 1); readers and an archived workspace only read
  const canNote = shell.standing !== "none";
  const userName = (id: string) => users.find((u) => u.id === id)?.display_name ?? "someone";
  const notes = diag.includes("nonotes") ? [] : buildNotes(noteRows, frameRows.filter((f) => f.canvas_id === canvasId), userName);
  const focus = typeof query.card === "string" ? /^(entity|source):(.+)$/.exec(query.card) : null;
  const focusCardId = focus ? (cards.find((c) => c.kind === (focus[1] === "entity" ? "ent" : "src") && c.targetId === focus[2])?.id ?? null) : null;
  const focusLabelId = typeof query.label === "string" && labels.some((l) => l.id === query.label) ? query.label : null;
  // `?req=<id>`: the project home's requirements open this canvas with the requirement's panel (slice 4a)
  const focusRequirementId = typeof query.req === "string" && requirementIndex.byId.has(query.req) ? query.req : null;
  const focusNoteId = typeof query.note === "string" && noteRows.some((n) => n.id === query.note) ? query.note : null;
  // `?frame=<id>` (slice 49, the details panel's ‹ ›): a frame of this canvas; gone, said as a history place is
  const frameAsked = typeof query.frame === "string" ? query.frame : null;
  const focusFrameId = frameAsked && frames.some((f) => f.id === frameAsked) ? frameAsked : null;
  const frameGone = frameAsked && !focusFrameId ? ({ t: "frame", id: frameAsked } as const) : undefined;
  // `?map=`, `?row=<attribute or column id>`, `?system=` (slice 7b, F15): the project home's model consistency
  const focusSelection = arrivalSelection(query, model, cards);
  // `?entity=`, `?rel=`, `?ext={kind}:{id}` (slice 20, F17, answer 9): the project home's model checks; the card to
  // centre on for a relationship or a module's object, and what to say when the object is gone
  const checkArrival = focusSelection ? null : checkArrivalOf(query, model, cards, modules);
  // slice 47 (D-98, A1): every arrival that names an object is shown by the canvas's one show function; the selections
  // above are what it selects when nothing of the object is on this canvas
  const arrivalShow = arrivalShowOf(query, model, checkArrival);
  const arrivalFallback = focusSelection ?? checkArrival?.selection ?? (focusRequirementId ? ({ t: "req", id: focusRequirementId } as const) : undefined);

  // “On canvases” (slice 2a): every canvas of the workspace and where it opens, and the canvases each element is on.
  // A canvas outside this project opens in the first project that has it (assumption 4).
  const projectOrder = new Map(projects.map((p, i) => [p.id, i]));
  // slice 47: the tie-break of "Show on canvas" (the open project's canvases in its tab order, then the others)
  const tabOrder = new Map(view.canvases.map((c, i) => [c.id, i]));
  const canvasLinks = await Promise.all(
    canvases.map(async (c) => (await store.canvases.listLinksOfCanvas(ws, c.id)).sort((a, b) => (projectOrder.get(a.project_id) ?? 0) - (projectOrder.get(b.project_id) ?? 0))),
  );
  // slice 64 (H3, D-T9): a canvas hidden from the person's tabs in the project a jump opens it in is chosen last
  const hiddenWhere = hiddenPlaces(view.hiddenTabs, canvasLinks.flat());
  const places = canvases.map((c, i) => {
    const links = canvasLinks[i]!;
    const here = links.some((l) => l.project_id === projectId);
    const project = here ? null : projects.find((p) => p.id === links[0]?.project_id);
    return {
      id: c.id,
      name: c.name,
      href: canvasHref(ws, project?.id ?? projectId, c.id),
      where: c.id === canvasId ? "this canvas" : here ? "open" : `in ${project?.name ?? ""}`,
      switchTo: project?.name ?? null,
      rank: tabOrder.get(c.id) ?? tabOrder.size + canvases.indexOf(c),
      ...(hiddenWhere.has(`${project?.id ?? projectId}:${c.id}`) ? { hidden: true } : {}),
    };
  });
  const canvasesOf: Record<string, string[]> = {};
  for (const i of items) {
    // slice 47: a requirement's card counts for "Show on canvas" too (slice 4b-2's item 23)
    const target = i.entity_id ?? i.source_table_id ?? i.requirement_id;
    if (target) (canvasesOf[target] ??= []).push(i.canvas_id);
  }
  // the import wizard (slice 7a): the same objects the inspector gets, so the payload carries them once, and when each
  // system was last imported (the list is newest first)
  const lastImports: Record<string, string> = {};
  for (const i of imports) lastImports[i.source_system_id] ??= i.created_at;
  // the Changes view's select (slice 7b, item 26): every import, newest first
  const systemName = new Map(model.sourceSystems.map((s) => [s.id, s.name]));
  const changeImports = systemImports(imports, userName).map((i) => changesImport(i.id, systemName.get(i.systemId) ?? "?", i.at, i.label));
  const importData = editable
    ? { model, requirements, requirementLinks, canvasesOf, canvasNames: Object.fromEntries(canvases.map((c) => [c.id, c.name])), lastImports, changes: sourceChanges, dataVault: !!workspace?.dv2_mode }
    : undefined;

  return (
    <CanvasProvider userId={shell.user.id}>
      <CanvasLookProvider
        key={canvasId}
        canvasId={canvasId}
        look={canvas.look}
        version={canvas.version}
        editable={editable}
        save={saveCanvasLookAction.bind(null, ws)}
        outlines={modules.pageOutline === true}
      >
      <ModulesProvider view={modules} model={model} requirements={requirements} requirementLinks={requirementLinks}>
      <PanelsProvider>
        <UndoProvider workspaceId={ws} projectId={projectId} canvasId={canvasId} state={undoState}>
          <WorkingContextProvider workspaceId={ws} userId={shell.user.id} labels={countedLabels} initial={contextCookie} canLabel={editable}>
          <AppShell
            shell={shell}
            follow
            project={{
              view,
              currentCanvasId: canvasId,
              renameOnOpen,
              tools: <TopBarTools />,
              canvasTools: <CanvasTools editable={editable} canNote={canNote} />,
              left: <LeftPanel workspaceId={ws} canvasId={canvasId} tree={tree} editable={editable} conceptFrames={conceptFrames} importData={importData} />,
              right: (
                <Inspector
                  workspaceId={ws}
                  canvasId={canvasId}
                  canvasName={shell.canvas?.name ?? ""}
                  canvasCount={canvases.length}
                  model={model}
                  cards={cards.map((c) => ({ id: c.id, kind: c.kind, targetId: c.targetId, collapsed: c.collapsed, rowFilter: c.rowFilter, liveLevel: c.liveLevel }))}
                  tree={tree}
                  editable={editable}
                  canSetStatus={shell.standing !== "none"}
                  canNote={canNote}
                  userId={shell.user.id}
                  fourEyes={fourEyes}
                  contentAuthors={contentAuthors}
                  places={places}
                  canvasesOf={canvasesOf}
                  labels={labels}
                  labelLinks={labelLinks}
                  requirements={requirements}
                  requirementLinks={requirementLinks}
                  requirementAuthors={requirementAuthors}
                  projectId={projectId}
                  liveCanvases={Object.fromEntries(canvases.filter((c) => c.live_label_id && c.deleted_at === null).map((c) => [c.live_label_id!, c.id]))}
                  live={liveLabel ? { labelId: liveLabel.id, labelName: liveLabel.name } : null}
                  canCreateCanvas={editable}
                  imports={systemImports(imports, userName)}
                  importData={importData}
                  changes={sourceChanges}
                  people={Object.fromEntries(users.map((u) => [u.id, u.display_name]))}
                  dataVault={!!workspace?.dv2_mode}
                />
              ),
              openDetails: !!(focusCardId || focusLabelId || focusRequirementId || focusNoteId || focusFrameId || focusSelection || checkArrival?.selection),
              // `?diag=noviewbar` (measurement build only, slice 6a S6A-09): the page without the bar, to time a switch alone
              viewState: diag.includes("noviewbar") ? undefined : <ViewStateBar editable={editable} live={liveLabel ? { labelName: liveLabel.name } : null} />,
              status: (
                <StatusBar
                  model={model}
                  entityIds={cards.filter((c) => c.kind === "ent").map((c) => c.targetId)}
                  requirements={requirementCounts}
                  openNotes={noteRows.filter((n) => n.deleted_at === null && n.status === "open").length}
                  sourceChanges={sourceChanges.filter((c) => c.deleted_at === null && c.status === "open").length}
                />
              ),
            }}
          >
            {query.moved === "1" && <MovedNotice project={view.project.name} canvas={canvas.name} />}
            <RememberLastCanvas projectId={projectId} canvasId={canvasId} />
            {/* selections as places in the browser's history (slice 6b) */}
            <SelectionHistory key={canvasId} canvasId={canvasId} labelIds={labels.filter((l) => l.deleted_at === null).map((l) => l.id)} arrivalGone={checkArrival?.gone ?? frameGone} />
            {/* the measuring hook (slice 4p): e2e dev server and measurement build only */}
            {areTestHooksOn() && <TestHooks indexData={{ model, requirements, requirementLinks }} />}
            {/* an error inside the canvas shows a message in its place; the panels and the top bar keep working (slice 4p) */}
            <CanvasErrorBoundary>
            <ModelCanvas
              key={canvasId}
              canvasId={canvasId}
              cards={cards}
              names={{ entity_names: canvas.entity_names, attribute_names: canvas.attribute_names, version: canvas.version }}
              lines={withModuleLines(buildLines(model, cards, labelNames, liveMappings), moduleLines(modules, model, cards))}
              editable={editable}
              saveCard={updateCardAction.bind(null, ws)}
              placeCard={placeCardAction.bind(null, ws, canvasId)}
              placeCards={placeCardsAction.bind(null, ws, canvasId)}
              removeCard={removeCardAction.bind(null, ws)}
              removeCards={removeCardsAction.bind(null, ws, canvasId)}
              requirementCards={requirementCards}
              placeRequirementCards={placeRequirementCardsAction.bind(null, ws, canvasId)}
              placeContext={placeContextAction.bind(null, ws)}
              linkRequirement={linkRequirementAction.bind(null, ws)}
              frames={frames}
              concepts={conceptsOf(model)}
              frameWrites={{
                moveOnCanvas: moveOnCanvasAction.bind(null, ws, canvasId),
                createFrame: createFrameAction.bind(null, ws, canvasId),
                updateFrame: updateFrameAction.bind(null, ws),
                resizeFrame: resizeFrameAction.bind(null, ws),
                fitFrame: fitFrameAction.bind(null, ws),
                deleteFrame: deleteFrameAction.bind(null, ws),
                putInNewFrame: putInNewFrameAction.bind(null, ws, canvasId),
                arrangeIntoFrames: arrangeIntoFramesAction.bind(null, ws, canvasId),
                setFrameCollapsed: setFrameCollapsedAction.bind(null, ws),
                setAllFramesCollapsed: setAllFramesCollapsedAction.bind(null, ws, canvasId),
                resetCanvasView: resetCanvasViewAction.bind(null, ws, canvasId),
                setCanvasNames: setCanvasNamesAction.bind(null, ws, canvasId),
              }}
              entityConcepts={Object.fromEntries(model.entities.map((e) => [e.id, e.concept_id]))}
              focusCardId={focusCardId}
              focusLabelId={focusLabelId}
              focusRequirementId={focusRequirementId}
              centerRequirement={query.from === "catalog"}
              focusNoteId={focusNoteId}
              focusFrameId={focusFrameId}
              focusSelection={focusSelection ?? checkArrival?.selection}
              focusCenter={checkArrival?.center}
              arrivalShow={arrivalShow}
              arrivalFallback={arrivalFallback}
              // fading (slice 4p): the same objects the inspector gets, so the page's payload carries them once
              fadeData={{ model, requirements, requirementLinks, changes: sourceChanges }}
              changeImports={changeImports}
              notes={notes}
              readAt={readAt}
              canNote={canNote}
              userName={shell.user.name}
              noteWrites={{
                createNote: createNoteAction.bind(null, ws, canvasId),
                updateNote: updateNoteAction.bind(null, ws),
                moveNote: moveNoteAction.bind(null, ws),
                pinNote: pinNoteAction.bind(null, ws),
                unpinNote: unpinNoteAction.bind(null, ws),
                deleteNote: deleteNoteAction.bind(null, ws),
                moveNotes: moveNotesAction.bind(null, ws, canvasId),
              }}
              diagnosis={diag.length ? { noLines: diag.includes("nolines"), blocks: diag.includes("blocks"), noFrames: diag.includes("noframes"), noLabels: diag.includes("nolabels"), collapsed: diag.includes("collapsed") } : undefined}
              live={
                liveLabel
                  ? {
                      labelId: liveLabel.id,
                      labelName: liveLabel.name,
                      names: Object.fromEntries([...model.entities, ...model.sourceTables].map((r) => [r.id, r.name])),
                      labelElement: labelForLiveCanvasAction.bind(null, ws, liveLabel.id),
                      removeCard: removeFromLiveCanvasAction.bind(null, ws),
                      notices: liveNoticesFor(shell.user.id, canvasId),
                    }
                  : null
              }
            />
            {areTestHooksOn() && <CanvasThrowHook />}
            </CanvasErrorBoundary>
          </AppShell>
          </WorkingContextProvider>
        </UndoProvider>
      </PanelsProvider>
      </ModulesProvider>
      </CanvasLookProvider>
      {/* slice 29 (Q9): the page's reads, hidden, with INFOMAPPER_TIMING=1 only */}
      <TimingRecord />
    </CanvasProvider>
  );
}

/** What `?map=`, `?row=` or `?system=` selects on arrival (slice 7b, F15); a row whose card is not here is its element. */
function arrivalSelection(query: Record<string, string | string[] | undefined>, model: WorkspaceModel, cards: readonly CardData[]): Selection | undefined {
  const { map, row, system } = query;
  if (typeof map === "string" && model.mappings.some((m) => m.id === map)) return { t: "map", id: map };
  if (typeof system === "string" && model.sourceSystems.some((s) => s.id === system)) return { t: "element", kind: "source_system", id: system };
  if (typeof row !== "string") return undefined;
  const attribute = model.attributes.find((a) => a.id === row);
  const column = attribute ? undefined : model.sourceColumns.find((c) => c.id === row);
  if (!attribute && !column) return undefined;
  const card = cards.find((c) => (attribute ? c.kind === "ent" && c.targetId === attribute.entity_id : c.kind === "src" && c.targetId === column!.source_table_id));
  return card ? { t: "row", cardId: card.id, id: row } : { t: "element", kind: attribute ? "attribute" : "source_column", id: row };
}

/**
 * What an arrival shows (slice 47, D-98, A1): `?card=entity:|source:`, `?row=`, `?map=`, `?entity=`, `?rel=`, `?ext=`
 * and `?req=` name an object that exists; `?system=`, `?label=` and `?note=` keep their own arrivals.
 */
function arrivalShowOf(query: Record<string, string | string[] | undefined>, model: WorkspaceModel, check: ReturnType<typeof checkArrivalOf>): ShowTarget | undefined {
  const { card, row, map, entity, rel, ext, req } = query;
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  const c = one(card) ? /^(entity|source):(.+)$/.exec(one(card)!) : null;
  if (c) return c[1] === "entity" ? (model.entities.some((e) => e.id === c[2]) ? { t: "entity", id: c[2]! } : undefined) : model.sourceTables.some((t) => t.id === c[2]) ? { t: "table", id: c[2]! } : undefined;
  const r = one(row);
  if (r) return model.attributes.some((a) => a.id === r) ? { t: "attribute", id: r } : model.sourceColumns.some((x) => x.id === r) ? { t: "column", id: r } : undefined;
  const m = one(map);
  if (m) return model.mappings.some((x) => x.id === m) ? { t: "map", id: m } : undefined;
  const e = one(entity);
  if (e) return model.entities.some((x) => x.id === e) ? { t: "entity", id: e } : undefined;
  const l = one(rel);
  if (l) return model.relationships.some((x) => x.id === l) ? { t: "rel", id: l } : undefined;
  const x = one(ext);
  if (x && check?.selection?.t === "ext") return { t: "ext", kind: check.selection.kind, id: check.selection.id };
  const q = one(req);
  if (q) return { t: "req", id: q };
  return undefined;
}

/**
 * `?entity=`, `?rel=` or `?ext={kind}:{id}` (slice 20): what the project home's model checks open. An entity with a card
 * here is its card, else its panel; a relationship or a module's object is selected and its first card here centred.
 * A gone object is said by the selection history's words (`GONE`).
 */
function checkArrivalOf(
  query: Record<string, string | string[] | undefined>,
  model: WorkspaceModel,
  cards: readonly CardData[],
  modules: Parameters<typeof extEntities>[0],
): { selection?: Selection; center?: string; gone?: { t: "element" | "rel"; id: string } | { t: "ext"; text: string } } | null {
  const { entity, rel, ext } = query;
  const cardOf = (entityIds: readonly string[]) => entityIds.map((e) => cards.find((c) => c.kind === "ent" && c.targetId === e)?.id).find((id) => id);
  if (typeof entity === "string") {
    if (!model.entities.some((e) => e.id === entity)) return { gone: { t: "element", id: entity } };
    const card = cardOf([entity]);
    return { selection: card ? { t: "card", id: card } : { t: "element", kind: "entity", id: entity } };
  }
  if (typeof rel === "string") {
    const r = model.relationships.find((x) => x.id === rel);
    if (!r) return { gone: { t: "rel", id: rel } };
    return { selection: { t: "rel", id: rel }, center: cardOf([r.from_entity_id, r.to_entity_id]) };
  }
  if (typeof ext === "string") {
    const at = ext.indexOf(":");
    const kind = ext.slice(0, at), id = ext.slice(at + 1);
    if (at < 1 || !id) return null;
    const ends = extEntities(modules, model, kind, id);
    if (!ends) return { gone: { t: "ext", text: extGoneText(kind) ?? "That element no longer exists." } };
    return { selection: { t: "ext", kind, id }, center: cardOf(ends) };
  }
  return null;
}

// The top bar's tools on a canvas page (slice 38, DS3.1): the working context and Undo and Redo; the canvas's own
// controls are in its toolbar.
const TopBarTools = () => (
  <>
    <WorkingContextButton />
    <UndoButtons />
  </>
);

// The canvas toolbar (slice 38, S38-01): what is shown | Focus, Changes | the tools | the notation | “Names ▾” | zoom |
// “More”. On a narrow canvas the names, then Focus, Changes and the notation, then the four tools leave for “More”
// (slice 6a's order, `more-breakpoints.ts`): each wrapper is the group's own element in the toolbar (`display:
// contents` while it fits), with the hairline before it.
const CanvasTools = ({ editable, canNote }: { editable: boolean; canNote: boolean }) => (
  <CanvasToolbar>
    <LayerSwitch />
    <span className={`contents ${MORE_FOCUS.inBar}`}>
      <ToolbarSeparator />
      <FocusButton />
      <ChangesButton />
    </span>
    <span className={`contents ${MORE_TOOLS.inBar}`}>
      <ToolbarSeparator />
      <HandToolButton />
      {editable && <EntityToolButton />}
      {canNote && <NoteToolButton />}
      {editable && <FrameToolButton />}
    </span>
    <span className={`contents ${MORE_FOCUS.inBar}`}>
      <ToolbarSeparator />
      <NotationSwitch />
    </span>
    <span className={`contents ${MORE_NAMES.inBar}`}>
      <ToolbarSeparator />
      <NamesMenu />
    </span>
    <ToolbarSeparator />
    <ZoomControls />
    <MoreTools editable={editable} canNote={canNote} />
  </CanvasToolbar>
);

/** The modules' lines beside InfoMapper's (slice 15c): absent when there are none, so nothing more is drawn. */
function withModuleLines(lines: CanvasLines, modules: ModuleLineData[]): CanvasLines {
  return modules.length ? { ...lines, modules } : lines;
}
