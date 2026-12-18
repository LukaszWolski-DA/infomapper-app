"use client";

// Canvas tiles on the project home: open, ⋯ menu (Rename, In projects), "New canvas" and
// "Add a canvas from another project". Each tile's strip shows its canvas's thumbnail, rendered on the server and
// handed in as a slot, and its text the frame count (slice 12b, prototype `renderHome`).
// Slice 64 (AC-2, D-S2): every tile has an eye that hides it from the person's own tabs or shows it again; a hidden tile
// is faded with «Hidden from your tabs»; its menu (a reader's and a reviewer's too) has the same item. A change keeps the
// home's scroll and the eye's focus: the tiles keep their elements (`hidden-tabs.ts`).

import Link from "next/link";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { addCanvasToProjectAction } from "@/app/_actions/canvas";
import { useAction } from "@/app/_components/use-action";
import { canvasHref } from "@/app/_lib/paths";
import type { ProjectView } from "@/app/_lib/project-view";
import { TagIcon } from "@/app/_panels/labels-field";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/ui/components/dropdown-menu";
import { CanvasMenu, CanvasWindowMenu, DotsIcon, EyeIcon, EyeOffIcon, itemClass, menuClass, useNewCanvas, type TabHiding } from "./canvas-menu";
import { useHiddenTabs, useTabHiding } from "@/app/_components/hidden-tabs";
import { HIDE_ITEM, hiddenOnHome, KEEP_ONE_VISIBLE, SHOW_ITEM } from "@/domain/model/canvas-tabs";
import { cn } from "@/ui/lib/utils";
import { iconButtonVariants } from "@/ui/components/icon-button";
import { buttonVariants } from "@/ui/components/button";

export function CanvasTiles({
  view,
  thumbnails,
  frames,
}: {
  view: ProjectView;
  thumbnails: Readonly<Record<string, ReactNode>>;
  frames: Readonly<Record<string, number>>;
}) {
  const router = useRouter();
  const tabs = useTabHiding(view);

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-4" data-testid="tiles-canvases">
      {view.canvases.map((canvas) => {
        const href = canvasHref(view.workspaceId, view.project.id, canvas.id);
        const also = view.projects.filter((p) => p.id !== view.project.id && canvas.projectIds.includes(p.id));
        const m = frames[canvas.id] ?? 0;
        const hid = view.canHideTabs && tabs.hiddenSet.has(canvas.id);
        const last = tabs.isLast(canvas.id);
        const hiding: TabHiding | undefined = view.canHideTabs ? { hidden: hid, last, toggle: () => tabs.toggle(canvas.id, null) } : undefined;
        const menuButton = (
          <button
            type="button"
            title="Canvas options"
            aria-label={`Options for ${canvas.name}`}
            data-testid="button-canvas-menu"
            className={cn(iconButtonVariants(), "bg-im-surface opacity-0 shadow-[0_0_0_1px_var(--im-line)] focus-visible:opacity-100 group-hover:opacity-100 data-[state=open]:opacity-100")}
          >
            <DotsIcon />
          </button>
        );
        return (
          <div
            key={canvas.id}
            data-testid="tile-canvas"
            data-hidden={hid ? "true" : undefined}
            className="group relative overflow-hidden rounded-lg bg-im-surface shadow-[0_0_0_1px_var(--im-line),0_6px_16px_-12px_var(--im-shadow)] hover:shadow-[0_0_0_2px_var(--im-logical),0_10px_24px_-14px_var(--im-shadow)]"
          >
            <Link href={href} className="block text-left">
              <span className={cn("block h-[140px] border-b border-im-line bg-im-canvas", hid && "opacity-45")}>{thumbnails[canvas.id]}</span>
              <span className={cn("flex items-center gap-1.5 px-3 pb-0.5 pt-2.5 text-[13.5px] font-semibold", hid && "text-im-ink-3")}>
                {canvas.liveLabel && (
                  <span className="inline-flex flex-none text-im-ink-3" title={`Live canvas: shows everything labeled ${canvas.liveLabel}`} data-testid="tile-canvas-live">
                    <TagIcon className="size-[13px]" />
                  </span>
                )}
                <span className="truncate" data-testid="tile-canvas-name">
                  {canvas.name}
                </span>
                {hid && (
                  <span className="ml-auto flex-none whitespace-nowrap rounded-md border border-dashed border-im-line bg-im-canvas px-1.5 text-[12px] font-medium text-im-ink-2" data-testid="tile-canvas-hidden">
                    Hidden from your tabs
                  </span>
                )}
              </span>
              <span className="block px-3 pb-3 text-[12px] text-im-ink-3" data-testid="tile-canvas-meta">
                {canvas.cards} card{canvas.cards === 1 ? "" : "s"}
                {m ? `, ${m} frame${m === 1 ? "" : "s"}` : ""}
                {also.length ? `. Also in ${also.map((p) => p.name).join(", ")}` : ""}
              </span>
            </Link>
            {hiding && (
              // slice 64 (AC-2): one click hides it or shows it again; the last visible canvas keeps its place (H5)
              <button
                type="button"
                title={!hid && last ? KEEP_ONE_VISIBLE : hid ? SHOW_ITEM : HIDE_ITEM}
                aria-label={`${hid ? "Show" : "Hide"} ${canvas.name} ${hid ? "in" : "from"} my canvas tabs`}
                aria-pressed={hid}
                disabled={!hid && last}
                onClick={hiding.toggle}
                data-testid="button-tile-eye"
                className={cn(
                  iconButtonVariants(),
                  "absolute right-10 top-1.5 bg-im-surface shadow-[0_0_0_1px_var(--im-line)] disabled:opacity-0 group-hover:disabled:opacity-50",
                  hid ? "opacity-100" : "opacity-0 focus-visible:opacity-100 group-hover:opacity-100",
                )}
              >
                {hid ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            )}
            {view.canEdit ? (
              <div className="absolute right-1.5 top-1.5">
                <CanvasMenu view={view} canvas={canvas} currentCanvasId={null} onRename={() => router.push(`${href}?rename=1`)} hiding={hiding} trigger={menuButton} />
              </div>
            ) : (
              hiding && (
                <div className="absolute right-1.5 top-1.5">
                  <CanvasWindowMenu hiding={hiding} trigger={menuButton} />
                </div>
              )
            )}
          </div>
        );
      })}

    </div>
  );
}

/** «{n} hidden from your tabs» beside the Canvases heading (slice 64, AC-2), following the eyes at once. */
export function HiddenTabsCount({ view }: { view: ProjectView }) {
  const hidden = useHiddenTabs(view);
  if (!view.canHideTabs || !hidden.length) return null;
  return (
    <span className="text-[12px] font-normal text-im-ink-3" data-testid="text-hidden-count">
      {hiddenOnHome(hidden.length)}
    </span>
  );
}

/**
 * Slice 49 (S49-04, LF-28): "+ New canvas" and "Add from another project" as small buttons beside the Canvases heading,
 * no big empty tiles; the same actions and test ids as before.
 */
export function CanvasAddButtons({ view }: { view: ProjectView }) {
  const { create, pending } = useNewCanvas(view);
  const { run } = useAction();
  if (!view.canEdit) return null;
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <button type="button" data-testid="tile-new-canvas" className={buttonVariants({ size: "sm" })} disabled={pending} onClick={() => void create()}>
        + New canvas
      </button>
      {view.outside.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger className={buttonVariants({ size: "sm" })} data-testid="tile-add-canvas">
            Add from another project
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className={menuClass + " min-w-[230px]"} data-testid="menu-add-canvas">
            <DropdownMenuLabel className="truncate px-2.5 pb-1 pt-1.5 text-small font-semibold text-im-ink-2">
              Add to {view.project.name}
            </DropdownMenuLabel>
            <p className="mx-2.5 mb-1.5 max-w-[260px] text-small text-im-ink-3">
              The canvas stays in its other projects too; it is the same canvas, not a copy.
            </p>
            {view.outside.map((c) => (
              <DropdownMenuItem
                key={c.id}
                className={itemClass}
                data-testid="menu-item-add-canvas"
                onSelect={() =>
                  void run(
                    () => addCanvasToProjectAction({ workspaceId: view.workspaceId, canvasId: c.id, projectId: view.project.id }),
                    `${c.name} is now also in ${view.project.name}.`,
                  )
                }
              >
                <span className="truncate">{c.name}</span>
                <kbd className="text-small font-normal text-im-ink-3">{c.projectNames.join(", ")}</kbd>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </span>
  );
}
