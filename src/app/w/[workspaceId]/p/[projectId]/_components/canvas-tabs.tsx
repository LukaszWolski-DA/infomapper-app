"use client";

// Canvas tabs above the canvas, as in the prototype: Home, one tab per canvas of the project (double-click to
// rename, ⋯ for options) and "New canvas". The rename keeps what was typed until its answer (slice 14b, D-66): after a
// refusal the field stays with slice 13's line on one row inside the tab (F4). Slice 60 (W3, W5, D-S3): every tab's menu
// opens its canvas in a window of its own, for every role; the example's tabs have no menu (it is a window of its own).
// Slice 64 (AC-1, AC-3, H1 to H5): a person hides canvases from their own tabs; a hidden canvas that is open is a
// temporary tab (italic, a crossed eye), which leaves the strip once another canvas opens; «+N hidden ▾» at the strip's
// end lists the others (a name opens it, an eye shows it again, «Show all in my tabs»).

import { Chip } from "@/ui/components/chip";
import { CANVAS_TAB, CANVAS_TAB_ON, tabsListVariants } from "@/ui/components/tabs";
import { iconButtonVariants } from "@/ui/components/icon-button";
import { BUTTON_LAYOUT, buttonVariants } from "@/ui/components/button";
import { inputVariants } from "@/ui/components/input";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ComponentPropsWithRef, type KeyboardEvent } from "react";
import { renameCanvasAction } from "@/app/_actions/canvas";
import { useAction } from "@/app/_components/use-action";
import { DraftLine, useDraft } from "@/app/_panels/fields";
import { NAME_REQUIRED } from "@/domain/validation";
import { useToast } from "@/ui/components/toast";
import { canvasHref, projectHref } from "@/app/_lib/paths";
import type { ProjectView } from "@/app/_lib/project-view";
import { TagIcon } from "@/app/_panels/labels-field";
import { cn } from "@/ui/lib/utils";
import { openCanvasWindow } from "@/ui/canvas-window";
import { EXAMPLE_WORKSPACE_ID } from "@/data/example/workspace-id";
import { useTabHiding } from "@/app/_components/hidden-tabs";
import { hiddenCount, HIDDEN_TAB_TITLE, SHOW_ITEM, tabStrip } from "@/domain/model/canvas-tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/ui/components/dropdown-menu";
import { CanvasMenu, CanvasWindowMenu, DotsIcon, EyeIcon, EyeOffIcon, itemClass, menuClass, sectionClass, useNewCanvas, type TabHiding } from "./canvas-menu";

const HomeIcon = () => (
  <svg viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current stroke-[1.5]" aria-hidden>
    <rect x="2" y="2.5" width="5" height="5" rx="1" />
    <rect x="9" y="2.5" width="5" height="5" rx="1" />
    <rect x="2" y="9" width="5" height="5" rx="1" />
    <rect x="9" y="9" width="5" height="5" rx="1" />
  </svg>
);

// slice 38 (B8): the shared tab look and its strip with the fade at its end on a narrow screen
const tabClass = CANVAS_TAB;
const onClass = CANVAS_TAB_ON;

export function CanvasTabs({
  view,
  currentCanvasId,
  renameOnOpen,
}: {
  view: ProjectView;
  currentCanvasId: string | null;
  renameOnOpen: boolean;
}) {
  const [renaming, setRenaming] = useState<string | null>(renameOnOpen && view.canEdit ? currentCanvasId : null);
  const router = useRouter();
  const { create, pending } = useNewCanvas(view);
  const toast = useToast();
  /** No "Open in a new window" in the example: it has its one window already (D-100, Łukasz 16 December 2026). */
  const windows = view.workspaceId !== EXAMPLE_WORKSPACE_ID;
  const tabs = useTabHiding(view);
  const strip = view.canHideTabs ? tabStrip(tabs.order, tabs.hiddenSet, currentCanvasId) : { tabs: view.canvases.map((c) => ({ id: c.id, temporary: false })), hidden: [] };
  const hidingOf = (canvasId: string): TabHiding | undefined =>
    view.canHideTabs ? { hidden: tabs.hiddenSet.has(canvasId), last: tabs.isLast(canvasId), toggle: () => tabs.toggle(canvasId, currentCanvasId) } : undefined;
  const openWindow = (canvas: ProjectView["canvases"][number]) =>
    void openCanvasWindow(new URL(canvasHref(view.workspaceId, view.project.id, canvas.id), window.location.origin).href, canvas, (text) => toast(text));

  function closeRename(canvas: ProjectView["canvases"][number]) {
    setRenaming((r) => (r === canvas.id ? null : r));
  }
  /**
   * Drops ?rename=1 the first time the field is left, before its save is sent, as before slice 14b: the router then
   * applies the save's page before a link clicked right after it (once the field closed on its answer, a late page took
   * the person back to the canvas from the project home, S0-06).
   */
  function leftRename(canvas: ProjectView["canvases"][number]) {
    const href = canvasHref(view.workspaceId, view.project.id, canvas.id);
    if (renameOnOpen && window.location.pathname === href && window.location.search.includes("rename=1")) router.replace(href);
  }

  return (
    <div
      role="tablist"
      aria-label="Canvases"
      data-testid="tabs-canvases"
      className={tabsListVariants({ density: "canvas" })}
    >
      <Link
        role="tab"
        aria-selected={currentCanvasId === null}
        href={projectHref(view.workspaceId, view.project.id)}
        title="Project home: all canvases of this project"
        data-testid="tab-home"
        className={cn(tabClass, "gap-1.5 px-3", currentCanvasId === null && onClass)}
      >
        <HomeIcon />
        <span>Home</span>
      </Link>

      {strip.tabs.map(({ id, temporary }) => {
        const canvas = view.canvases.find((c) => c.id === id)!;
        const on = canvas.id === currentCanvasId;
        return (
          <div
            key={canvas.id}
            role="tab"
            aria-selected={on}
            data-testid="tab-canvas"
            data-temporary={temporary ? "true" : undefined}
            title={temporary ? HIDDEN_TAB_TITLE : view.canEdit ? "Double-click to rename" : undefined}
            className={cn(tabClass, "group pl-3 pr-1", on && onClass, temporary && "italic")}
            // a click in the tab's menu (a portal) reaches this handler through React's tree: only a click on the tab itself
            // opens its canvas (slice 14b: on the save chain a delete is sent after this push, which then opened the
            // deleted canvas)
            onClick={(e) => e.currentTarget.contains(e.target as Node) && renaming !== canvas.id && router.push(canvasHref(view.workspaceId, view.project.id, canvas.id))}
            onDoubleClick={() => view.canEdit && setRenaming(canvas.id)}
          >
            {renaming === canvas.id ? (
              <TabRename view={view} canvas={canvas} onLeave={() => leftRename(canvas)} onClose={() => closeRename(canvas)} />
            ) : (
              <>
                {temporary && (
                  <span className="inline-flex text-im-ink-3" data-testid="tab-canvas-temporary">
                    <EyeOffIcon className="size-[13px]" />
                  </span>
                )}
                {canvas.liveLabel && (
                  <span className="inline-flex text-im-ink-3" title={`Live canvas: shows everything labeled ${canvas.liveLabel}`} data-testid="tab-canvas-live">
                    <TagIcon />
                  </span>
                )}
                <span className="max-w-[200px] truncate" data-testid="tab-canvas-name">
                  {canvas.name}
                </span>
              </>
            )}
            {/* slice 49 (S49-04, LF-29): the count as a chip close to the name */}
            <Chip className="-ml-0.5 h-[18px] px-1.5 font-normal tabular-nums" data-testid="tab-canvas-count">
              {canvas.cards}
            </Chip>
            {view.canEdit ? (
              <CanvasMenu
                view={view}
                canvas={canvas}
                currentCanvasId={currentCanvasId}
                onRename={() => {
                  if (!on) router.push(`${canvasHref(view.workspaceId, view.project.id, canvas.id)}?rename=1`);
                  else setRenaming(canvas.id);
                }}
                onOpenWindow={windows ? () => openWindow(canvas) : undefined}
                hiding={hidingOf(canvas.id)}
                trigger={<MenuButton canvasName={canvas.name} on={on} />}
              />
            ) : windows ? (
              <CanvasWindowMenu onOpenWindow={() => openWindow(canvas)} hiding={hidingOf(canvas.id)} trigger={<MenuButton canvasName={canvas.name} on={on} />} />
            ) : (
              <span className="w-1" />
            )}
          </div>
        );
      })}

      {strip.hidden.length > 0 && (
        <HiddenMenu
          names={strip.hidden.map((id) => ({ id, name: view.canvases.find((c) => c.id === id)?.name ?? "" }))}
          open={(id) => router.push(canvasHref(view.workspaceId, view.project.id, id))}
          show={tabs.show}
          showAll={tabs.showAll}
        />
      )}

      {view.canEdit && (
        <button
          type="button"
          title="Create an empty canvas over the same model"
          data-testid="button-new-canvas"
          disabled={pending}
          onClick={() => void create()}
          className={cn(buttonVariants({ variant: "quiet", size: "sm" }), BUTTON_LAYOUT, "mb-[3px] text-body")}
        >
          <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-current stroke-[1.5]" aria-hidden>
            <path d="M8 3.5v9M3.5 8h9" strokeLinecap="round" />
          </svg>
          New canvas
        </button>
      )}
    </div>
  );
}

/**
 * «+N hidden ▾» (slice 64, AC-3; prototype 22.1's `openHidMenu`): the project's canvases hidden from the person's tabs,
 * except the open one. A name opens it as a temporary tab; the eye shows it again; «Show all in my tabs».
 */
function HiddenMenu({ names, open, show, showAll }: { names: { id: string; name: string }[]; open: (id: string) => void; show: (id: string) => void; showAll: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          title="Canvases hidden from your tabs"
          data-testid="button-hidden-tabs"
          className={cn(buttonVariants({ variant: "quiet", size: "sm" }), BUTTON_LAYOUT, "mb-[3px] flex-none text-body text-im-ink-2")}
        >
          {hiddenCount(names.length)} ▾
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className={menuClass + " min-w-[230px]"} data-testid="menu-hidden-tabs">
        <DropdownMenuLabel className={sectionClass}>Hidden from your tabs</DropdownMenuLabel>
        {names.map((c) => (
          <div key={c.id} className="flex items-center" data-testid="row-hidden-tab" data-canvas={c.id}>
            <DropdownMenuItem className={cn(itemClass, "min-w-0 flex-1")} title="Open it without showing it in your tabs" onSelect={() => open(c.id)} data-testid="menu-item-open-hidden">
              <span className="truncate">{c.name}</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              className={cn(itemClass, "flex-none justify-center px-1.5")}
              title={SHOW_ITEM}
              aria-label={`Show ${c.name} in my canvas tabs`}
              onSelect={() => show(c.id)}
              data-testid="menu-item-show-hidden"
            >
              <EyeIcon />
            </DropdownMenuItem>
          </div>
        ))}
        <DropdownMenuSeparator className="mx-0.5 my-1 bg-im-line" />
        <DropdownMenuItem className={itemClass} onSelect={showAll} data-testid="menu-item-show-all-tabs">
          Show all in my tabs
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * A tab's ⋯: always shown on the open tab, on hover or focus on the others. The menu's trigger (`asChild`) hands it its
 * ref, state and handlers, so they reach the button; a click never reaches the tab (it would open the canvas).
 */
function MenuButton({ canvasName, on, onClick, ...trigger }: { canvasName: string; on: boolean } & ComponentPropsWithRef<"button">) {
  return (
    <button
      type="button"
      title="Canvas options"
      aria-label={`Options for ${canvasName}`}
      data-testid="button-canvas-menu"
      {...trigger}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.(e);
      }}
      className={cn(
        iconButtonVariants({ size: "xs" }),
        on ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100",
      )}
    >
      <DotsIcon />
    </button>
  );
}

/**
 * A canvas's name in its tab (slice 14b, items 4–5): slice 13's draft (`useDraft`) saved on the save chain of the
 * canvas's row. The field stays until its answer: a stored name closes it; a refusal keeps the typed name with its mark
 * on one row after the field (the conflict line, "Not saved", or read-only "Not saved. You can still copy it."). Escape
 * puts the stored name back ("Use this" during a conflict) and closes it; an empty name goes back with "Enter a name.".
 */
function TabRename({ view, canvas, onLeave, onClose }: { view: ProjectView; canvas: ProjectView["canvases"][number]; onLeave: () => void; onClose: () => void }) {
  const toast = useToast();
  const { saveRow } = useAction();
  const save = async (name: string) => {
    const result = await saveRow(canvas, (v) => renameCanvasAction({ workspaceId: view.workspaceId, canvasId: canvas.id, expectedVersion: v, name }), `Renamed the canvas to ${name}.`);
    // stored, or the canvas is gone (its page goes where D-38 says)
    if (result.ok || result.code === "not_found") onClose();
    return result;
  };
  const readOnly = !view.canEdit;
  const { bind, defaultValue, commit, keyDown: draftKeyDown, mark, takeStored, keepMine } = useDraft<HTMLInputElement>(canvas.name, save, { prepare: (t) => t.trim(), required: true, onEmpty: () => toast(NAME_REQUIRED, "refusal"), readOnly, version: canvas.version });

  const leave = (el: HTMLInputElement) => {
    onLeave();
    // a conflict is settled by "Use this" or "Keep mine", never by leaving (D-66); a read-only draft only closes
    if (mark?.kind === "conflict") return;
    if (readOnly || mark?.kind === "copy") return onClose();
    const name = el.value.trim();
    commit();
    // nothing to send (the stored name, or empty: back to it with the toast): the field closes; a sent save closes it
    // on its answer
    if (!name || name === canvas.name) onClose();
  };
  const keyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    e.stopPropagation();
    if (e.key === "Enter") e.currentTarget.blur();
    if (e.key === "Escape") {
      onLeave();
      draftKeyDown(e);
      onClose();
    }
  };
  return (
    <>
      <input
        ref={bind}
        autoFocus
        aria-label="Canvas name"
        data-testid="input-canvas-name"
        defaultValue={defaultValue}
        readOnly={readOnly || mark?.kind === "copy"}
        onFocus={(e) => e.currentTarget.select()}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={keyDown}
        onBlur={(e) => leave(e.currentTarget)}
        className={cn(inputVariants({ size: "sm" }), "w-[180px] font-medium")}
      />
      <DraftLine
        inline
        mark={mark}
        onUse={() => {
          takeStored();
          onClose();
        }}
        onKeep={keepMine}
      />
    </>
  );
}
