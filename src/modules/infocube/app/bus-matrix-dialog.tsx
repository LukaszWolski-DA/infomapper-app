"use client";

// The bus matrix (slice 15d, B-8 with R-8 and RP-10; prototype `openBusMatrix`): the Cube tab's "Bus matrix" opens it for
// every role who can open the workspace. Its rows are read when it opens (`busMatrixAction`, Y5): a snapshot of that
// moment. Facts with their grain in rows, dimensions with their SCD type in columns, one dot per relationship (filled
// when a key carries it), the facts per dimension in the footer. A name opens its entity and a dot its relationship, by
// the app's go-to rule (D13); the matrix closes.
//
// Slice 49 (AC-6, Q9): the whole screen, as an overlay over the page (a Radix dialog at `inset-0`, no route and no
// history step), so "← Back" and Esc return to the canvas as it was (its selection and view untouched). Dimensions are
// upright columns 32 px wide, the name and the SCD type side by side, the full name in a tooltip; the facts' column
// sticky on the left, the heads on top. Hovering a cell tints its row and column and the cell a little more, set on the
// cells' attributes from one listener: no React render per hover. The table reads no layout (CLAUDE.md).

import { useEffect, useState, type MouseEvent } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/ui/components/dialog";
import { useToast } from "@/ui/components/toast";
import type { TabDialogProps } from "@/ui/modules";
import { BUS_MATRIX_TEXTS as T, type BusMatrix } from "../domain/bus-matrix";
import { CubeIcon } from "../ui/cube-icon";
import { busMatrixAction } from "./actions";
import { cn } from "@/ui/lib/utils";
import { Button } from "@/ui/components/button";

const NAME = "truncate rounded px-1 text-left font-medium text-im-ink hover:bg-im-hover hover:underline";
/** Upright text: written top to bottom, turned to read from the bottom (Chromium, Firefox and Safari). */
const UPRIGHT = "[writing-mode:vertical-rl] rotate-180";
/** The crosshair's tints, set by `hover` as `data-hl` on the cells. */
const TINT = "data-[hl=line]:bg-im-hover data-[hl=cell]:bg-im-line";

/** Tints the hovered cell's row and column (`data-hl`), or clears them when the pointer leaves the cells. */
function hover(e: MouseEvent<HTMLTableElement>) {
  const table = e.currentTarget;
  const cell = (e.target as HTMLElement).closest<HTMLElement>('[data-testid="bus-cell"]');
  const key = cell ? `${cell.dataset.factId}|${cell.dataset.dimensionId}` : "";
  if (table.dataset.hover === key) return;
  table.dataset.hover = key;
  for (const el of table.querySelectorAll("[data-hl]")) el.removeAttribute("data-hl");
  if (!cell) return;
  for (const el of table.querySelectorAll<HTMLElement>(`[data-fact-id="${cell.dataset.factId}"], [data-dimension-id="${cell.dataset.dimensionId}"]`)) el.dataset.hl = "line";
  cell.dataset.hl = "cell";
}

/** The pointer left the table: no tints. */
function leave(e: MouseEvent<HTMLTableElement>) {
  const table = e.currentTarget;
  if (e.relatedTarget instanceof Node && table.contains(e.relatedTarget)) return;
  table.dataset.hover = "";
  for (const el of table.querySelectorAll("[data-hl]")) el.removeAttribute("data-hl");
}

export function BusMatrixDialog({ workspaceId, openEntity, openRelationship, onClose }: TabDialogProps) {
  const toast = useToast();
  const [matrix, setMatrix] = useState<BusMatrix | null>(null);

  useEffect(() => {
    let live = true;
    void busMatrixAction(workspaceId).then((r) => {
      if (!live) return;
      if (!r.ok) {
        toast(r.message);
        onClose();
      } else if (!r.value.facts.length && !r.value.dimensions.length) {
        toast(T.empty);
        onClose();
      } else setMatrix(r.value);
    });
    return () => {
      live = false;
    };
  }, [workspaceId, toast, onClose]);

  // Esc closes the matrix and nothing else: it never reaches the canvas, which would clear its selection (window,
  // capture phase, as the help's "?")
  const shown = !!matrix;
  useEffect(() => {
    if (!shown) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      e.preventDefault();
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [shown, onClose]);

  if (!matrix) return null;
  const go = (open: () => void) => {
    onClose();
    open();
  };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="inset-0 top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 bg-im-surface p-0 text-[13px] text-im-ink shadow-none sm:max-w-none"
        data-testid="dialog-bus-matrix"
      >
        <header className="flex flex-none items-start gap-4 border-b border-im-line px-5 py-3">
          <Button variant="secondary" size="sm" className="mt-0.5 flex-none" onClick={onClose} data-testid="button-bus-close">
            {T.back}
          </Button>
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-small text-im-ink-3">
              {matrix.workspace} · <CubeIcon /> InfoCube
            </div>
            <DialogTitle className="text-title font-semibold">{T.title}</DialogTitle>
            <DialogDescription className="mt-1 max-w-[760px] text-[13px] text-im-ink-2">{T.intro}</DialogDescription>
            <p className="mt-1 text-small text-im-ink-3">{T.legend}</p>
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-auto px-5 pb-5" data-testid="bus-matrix">
          <table className="border-separate border-spacing-0 text-[12.5px]" onMouseOver={hover} onMouseOut={leave} data-testid="bus-table">
            <thead>
              <tr>
                <th className="sticky left-0 top-0 z-30 min-w-[220px] max-w-[260px] border-b border-r border-im-line bg-im-surface px-2 py-1.5 text-left align-bottom font-semibold">
                  {T.fact} <small className="block text-[12px] font-normal text-im-ink-3">{T.grain}</small>
                </th>
                {matrix.dimensions.map((d) => (
                  <th
                    key={d.id}
                    className={cn("sticky top-0 z-20 w-8 min-w-8 max-w-8 border-b border-im-line bg-im-surface px-0 py-1.5 align-bottom font-normal", TINT)}
                    title={`${d.name} · ${d.history}`}
                    data-testid="bus-dimension"
                    data-entity-id={d.id}
                    data-dimension-id={d.id}
                  >
                    {/* one upright line: the name (at most 160 px, then an ellipsis) and the type after it, never cut */}
                    <div className={cn("mx-auto flex items-center gap-1 leading-4", UPRIGHT)}>
                      <button type="button" className={cn(NAME, "max-h-[160px] min-h-0 px-0 py-1")} onClick={() => go(() => openEntity(d.id))} data-testid="bus-open-entity">
                        {d.name}
                      </button>
                      <small className="flex-none whitespace-nowrap py-1 text-[12px] text-im-ink-3">{d.history}</small>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.facts.map((f) => (
                <tr key={f.id} data-testid="bus-fact" data-entity-id={f.id}>
                  <th className={cn("sticky left-0 z-10 max-w-[260px] border-b border-r border-im-line bg-im-surface px-2 py-1 text-left font-normal", TINT)} data-fact-id={f.id}>
                    <button type="button" className={cn(NAME, "block max-w-full")} title={f.name} onClick={() => go(() => openEntity(f.id))} data-testid="bus-open-entity">
                      {f.name}
                    </button>
                    <small className={`block truncate px-1 text-[12px] ${f.grain ? "text-im-ink-3" : "text-im-warn"}`} title={f.grain ?? undefined}>
                      {f.grain ?? T.noGrain}
                    </small>
                  </th>
                  {matrix.dimensions.map((d) => (
                    <td
                      key={d.id}
                      className={cn("h-10 w-8 min-w-8 max-w-8 border-b border-im-line/60 p-0 text-center", TINT)}
                      data-testid="bus-cell"
                      data-fact-id={f.id}
                      data-dimension-id={d.id}
                    >
                      {(matrix.cells[f.id]?.[d.id] ?? []).map((dot) => (
                        <button
                          key={dot.relationshipId}
                          type="button"
                          className={`mx-auto grid size-target place-items-center rounded text-[15px] leading-none hover:ring-1 hover:ring-im-line-control ${dot.key ? "text-im-logical" : "text-im-warn"}`}
                          title={dot.title}
                          onClick={() => go(() => openRelationship(dot.relationshipId))}
                          data-testid="bus-dot"
                          data-relationship-id={dot.relationshipId}
                          data-key={dot.key ?? ""}
                        >
                          {dot.key ? "●" : "○"}
                        </button>
                      ))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td className="sticky left-0 z-10 border-r border-im-line bg-im-surface px-2 py-1.5 text-left align-top font-semibold text-im-ink-2">{T.usedBy}</td>
                {matrix.dimensions.map((d) => (
                  <td key={d.id} className={cn("w-8 min-w-8 max-w-8 px-0 py-1.5 align-top text-im-ink-2", TINT)} data-testid="bus-used-by" data-dimension-id={d.id}>
                    <div className={cn("mx-auto text-[12px] leading-4", UPRIGHT)}>
                      {d.facts ? (
                        <>
                          {T.facts(d.facts)}
                          {d.facts > 1 && <span className="block font-medium text-im-logical">{T.conformed}</span>}
                        </>
                      ) : (
                        <span className="text-im-warn">{T.unused}</span>
                      )}
                    </div>
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
      </DialogContent>
    </Dialog>
  );
}
