"use client";

// Undo and redo on the canvas page (slice 1b): Ctrl+Z, Ctrl+Shift+Z or Ctrl+Y outside a text field, the two buttons
// in the top bar (prototype #tUndo, #tRedo) and the “Undo” link in toasts. Steps run one after the other, after the
// canvas has saved what is still on its way. Whether there is something to undo comes from the server with every
// fresh page; a card change saved without a fresh page (a move, a width) turns Undo on and Redo off right here.
// Slice 9: a step waits for the panels' saves on their way (`rowSaves.exclusive`); Ctrl+Z in a text field is the field's own.
// Slice 12a (D-65): the workspace home and the project home have the same buttons and keys, on the same history; they
// have no open canvas, so a canvas step's toast names its canvas. Every provider and every toast's “Undo” share one queue
// (F21): a toast shown by the page before it shows the next one still undoes in turn.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CanvasUiCtx } from "@/canvas/context";
import { doneStepMessage } from "@/domain/model/undo-history";
import { useToast } from "@/ui/components/toast";
import { reportSave } from "@/ui/save-state";
import { rowSaves } from "@/ui/row-saves";
import { undoAction, type UndoState } from "../_actions/undo";
import { cn } from "@/ui/lib/utils";
import { toolButtonVariants } from "@/ui/components/tool-button";

interface UndoApi {
  state: UndoState;
  undo: () => void;
  redo: () => void;
  /** Undoes the newest step even when this page thinks there is none: a toast's “Undo” always asks the server. */
  undoNow: () => void;
}

const UndoCtx = createContext<UndoApi | null>(null);
/** Only `undoNow`, which does not change with the state: a toast's “Undo” reads it without re-rendering on every step. */
const UndoNowCtx = createContext<(() => void) | null>(null);

/** One queue for the tab: steps run one after the other, whichever page or toast asked. */
let queue: Promise<void> = Promise.resolve();

// slice 49 (AD-47): the shared drop-down is a `<button role="combobox">`, its keys its own as a native select's were
const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) || el.getAttribute("role") === "combobox");

export function UndoProvider({
  workspaceId,
  projectId,
  canvasId,
  state: server,
  children,
}: {
  workspaceId: string;
  /** The open project, on canvas pages: a step that takes the open canvas out of it opens another canvas (slice 2a). */
  projectId?: string;
  /** The open canvas: a step on another canvas says which one in its toast. None on the home pages (slice 12a). */
  canvasId?: string;
  state: UndoState;
  children: ReactNode;
}) {
  const ui = useContext(CanvasUiCtx);
  const toast = useToast();
  /** What happened here since the server's state arrived; a fresh page replaces it. */
  const [local, setLocal] = useState<{ from: UndoState; state: UndoState } | null>(null);
  const state = local && local.from === server ? local.state : server;
  const serverRef = useRef(server);
  const stateRef = useRef(state);
  useEffect(() => {
    serverRef.current = server;
    stateRef.current = state;
  }, [server, state]);
  const run = useCallback(
    (mode: "undo" | "redo", always = false) => {
      // Nothing to undo: the keys do nothing, as in the prototype. A toast's “Undo” always asks the server.
      if (!always && !(mode === "undo" ? stateRef.current.canUndo : stateRef.current.canRedo)) return;
      queue = queue.then(async () => {
        // after the panels' saves on their way, and before any started meanwhile (slice 9, F5)
        const result = await rowSaves.exclusive(async () => {
          await ui.settled();
          // slice 30: the top bar's save state follows undo and redo as writes
          const r = await reportSave(undoAction(workspaceId, mode, projectId && canvasId ? { projectId, canvasId } : undefined), "change").catch(() => ({
            ok: false as const,
            message: "Something went wrong. Nothing was changed.",
          }));
          if (r.ok) rowSaves.answer(r.value.versions);
          return r;
        });
        if (!result.ok) {
          toast(result.message, "refusal");
          return;
        }
        setLocal({ from: serverRef.current, state: { canUndo: result.value.canUndo, canRedo: result.value.canRedo } });
        const { label, canvas } = result.value;
        toast(doneStepMessage(mode, label, canvas && canvas.id !== canvasId ? canvas.name : null));
      });
    },
    [ui, workspaceId, projectId, canvasId, toast],
  );
  const undo = useCallback(() => run("undo"), [run]);
  const redo = useCallback(() => run("redo"), [run]);
  const undoNow = useCallback(() => run("undo", true), [run]);

  useEffect(() => {
    ui.registerUndo({ undo: () => run("undo", true), noteSaved: () => setLocal({ from: serverRef.current, state: { canUndo: true, canRedo: false } }) });
    return () => ui.registerUndo(null);
  }, [ui, run]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || isTyping(e.target)) return;
      const k = e.key.toLowerCase();
      if (k === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (k === "y") {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  const api = useMemo(() => ({ state, undo, redo, undoNow }), [state, undo, redo, undoNow]);
  return (
    <UndoNowCtx.Provider value={undoNow}>
      <UndoCtx.Provider value={api}>{children}</UndoCtx.Provider>
    </UndoNowCtx.Provider>
  );
}

/** The page's undo, where there is one (canvas pages; the home pages since slice 12a). */
export const useUndo = () => useContext(UndoCtx);

/** The page's “undo the newest step”, for toasts (slice 12a); stable while the undo state changes. */
export const useUndoNow = () => useContext(UndoNowCtx);

const btn = cn(toolButtonVariants(), "px-1.5");
const svg = "size-4 fill-none stroke-current stroke-[1.5] [stroke-linecap:round] [stroke-linejoin:round]";

/** The top bar's Undo and Redo buttons. */
export function UndoButtons() {
  const api = useUndo();
  if (!api) return null;
  return (
    <div className="flex flex-none items-center" data-testid="group-undo">
      <button type="button" className={btn} title="Undo (Ctrl+Z)" data-testid="button-undo" disabled={!api.state.canUndo} onClick={api.undo}>
        <svg viewBox="0 0 16 16" className={svg} aria-hidden>
          <path d="M5.5 3.5L2.5 6.5l3 3" />
          <path d="M2.5 6.5h7a4 4 0 010 8H7" />
        </svg>
      </button>
      <button type="button" className={btn} title="Redo (Ctrl+Shift+Z)" data-testid="button-redo" disabled={!api.state.canRedo} onClick={api.redo}>
        <svg viewBox="0 0 16 16" className={svg} aria-hidden>
          <path d="M10.5 3.5l3 3-3 3" />
          <path d="M13.5 6.5h-7a4 4 0 000 8H9" />
        </svg>
      </button>
    </div>
  );
}
