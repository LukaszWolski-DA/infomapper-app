import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { parseSidePanelsCookie, sidePanelsCookieName } from "@/ui/side-panels-cookie";
import { LookFrame } from "@/canvas/look";
import { CanvasTabs } from "@/app/w/[workspaceId]/p/[projectId]/_components/canvas-tabs";
import type { ProjectView } from "../_lib/project-view";
import type { ShellData } from "../_lib/shell";
import { Breadcrumbs, type Trail } from "./breadcrumbs";
import { SidePanelsGrid, SidePanelsProvider } from "./side-panels";
import { HelpPage } from "./help-page";
import { MainWindow } from "./main-window";
import { TopBar } from "./top-bar";
import { WindowSync } from "./window-sync";
import { areTestHooksOn } from "@/data/local/measure-mode";

interface ProjectFrame {
  view: ProjectView;
  currentCanvasId: string | null;
  renameOnOpen?: boolean;
  /** Tools for the top bar: the working context and Undo and Redo on canvas pages, Undo and Redo on the project home (slice 12a). */
  tools?: ReactNode;
  /** The canvas toolbar over the canvas's area, on canvas pages (slice 38): before the page's content, so it comes after the navigation row in Tab order. */
  canvasTools?: ReactNode;
  /** Panel contents on canvas pages; project pages show placeholders. */
  left?: ReactNode;
  right?: ReactNode;
  /** The view-state bar at the right end of the breadcrumbs row, on canvas pages (slice 6a). */
  viewState?: ReactNode;
  /** The status bar under the panels, on canvas pages. */
  status?: ReactNode;
  /** The page was opened to show something's details: a hidden right panel opens (slice 5a, Q4). */
  openDetails?: boolean;
  /**
   * A page, not a canvas (slice 38, S38-03, B4): the project home. The canvas tabs and the navigation row as on a canvas
   * page, but no side panels, no panels' toggles, and the panels' cookie neither read nor written.
   */
  page?: boolean;
}

/**
 * The page frame. Workspace pages: top bar, breadcrumbs, content. The project home (slice 38): top bar, canvas tabs,
 * breadcrumbs, content, no side panels. Canvas pages, as in the prototype:
 * left panel | canvas tabs, breadcrumbs and content | right panel. Canvas pages fill the panels. The panels show, hide
 * and slide over the canvas on narrow screens as `SidePanelsProvider` (around the page) says (slice 5a).
 */
export async function AppShell({
  shell,
  project,
  tools,
  trail,
  savePair = true,
  follow = false,
  children,
}: {
  shell: ShellData;
  project?: ProjectFrame;
  /** The top bar's tools on workspace pages: Undo and Redo on the workspace home (slice 12a). */
  tools?: ReactNode;
  /** A workspace page's breadcrumbs after the workspace (slice 25's document pages); else "Workspace home". */
  trail?: Trail;
  /** The top bar's save indicator and badge (slice 30); off where the page draws them in its own bar (F16). */
  savePair?: boolean;
  /**
   * Slice 60 (D-S6): the page reads its data again after another window of this browser stored a change in the
   * workspace (canvas pages and both homes). Every workspace page tells the others of its own writes.
   */
  follow?: boolean;
  children: ReactNode;
}) {
  // slice 48 (step 3a): the help over the whole page, opened from the top bar or the workspace menu; slice 60: the
  // change signal between windows
  const help = (
    <>
      <HelpPage places={shell.helpPlaces} example={shell.example} />
      <WindowSync workspaceId={shell.workspace.id} follow={follow} testHooks={areTestHooksOn()} />
      {/* slice 70: what this window shows, for the chat «Ask the agent» */}
      {shell.agentRead && (
        <MainWindow
          personId={shell.user.id}
          workspaceId={shell.workspace.id}
          canvas={shell.page === "canvas" ? shell.canvas : null}
          project={shell.page === "workspace" ? null : shell.project}
        />
      )}
    </>
  );
  if (!project) {
    return (
      <div className="flex h-dvh min-h-0 flex-col bg-im-surface text-im-ink">
        <TopBar shell={shell} tools={tools} savePair={savePair} trail={trail} />
        <Breadcrumbs shell={shell} />
        {/* slice 64 (AC-8, D-T11): `relative`, as the two other modes' `<main>`, so a positioned descendant (slice 63's
            `sr-only` label in the Naming rules table) belongs to `<main>`'s scrolling, not to the window's: one scrollbar */}
        <main className="relative min-h-0 flex-1 overflow-auto">{children}</main>
        {help}
      </div>
    );
  }
  if (project.page) {
    return (
      <div className="flex h-dvh min-h-0 flex-col bg-im-surface text-im-ink">
        <TopBar shell={shell} tools={project.tools} />
        <LookFrame className="flex min-h-0 min-w-0 flex-1 flex-col">
          <CanvasTabs view={project.view} currentCanvasId={project.currentCanvasId} renameOnOpen={!!project.renameOnOpen} />
          <Breadcrumbs shell={shell}>{project.viewState}</Breadcrumbs>
          <main className="relative min-h-0 flex-1 overflow-auto">{children}</main>
        </LookFrame>
        {help}
      </div>
    );
  }
  const panels = parseSidePanelsCookie((await cookies()).get(sidePanelsCookieName(shell.user.id))?.value);
  return (
    <SidePanelsProvider userId={shell.user.id} initial={panels} openRight={!!project.openDetails} remember={!shell.example}>
    <div className="flex h-dvh min-h-0 flex-col bg-im-surface text-im-ink">
      <TopBar shell={shell} tools={project.tools} panelToggles />
      <SidePanelsGrid
        left={project.left ?? <PanelPlaceholder>Open a canvas to work with the model, sources and requirements.</PanelPlaceholder>}
        right={project.right ?? <PanelPlaceholder>Open a canvas to see the details of what you select.</PanelPlaceholder>}
      >
        {/* The open canvas's background colours the tabs and the canvas (prototype #center[data-bg], slice 2a). */}
        <LookFrame className="flex min-h-0 min-w-0 flex-col">
          <CanvasTabs view={project.view} currentCanvasId={project.currentCanvasId} renameOnOpen={!!project.renameOnOpen} />
          <Breadcrumbs shell={shell}>{project.viewState}</Breadcrumbs>
          <main className="relative min-h-0 flex-1 overflow-auto">
            {project.canvasTools}
            {children}
          </main>
        </LookFrame>
      </SidePanelsGrid>
      {project.status}
      {help}
    </div>
    </SidePanelsProvider>
  );
}

const PanelPlaceholder = ({ children }: { children: ReactNode }) => (
  <div className="grid flex-1 place-items-center p-6 text-center text-xs text-im-ink-3">{children}</div>
);
