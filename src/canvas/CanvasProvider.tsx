"use client";

// Wraps the canvas page so the canvas, the panels and the tools in the top bar share one React Flow instance and one
// selection.
// Per-browser view preferences (whether the Overview is open, the notation) stay in the browser (data model
// section 12). The notation is one setting for every canvas (D-22). Slice 3a: whether resolved notes are hidden, per
// person (`userId`) in this browser, for every canvas.

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ReactFlowProvider } from "@xyflow/react";
import { CanvasUiCtx, type CanvasHandle, type CanvasHost, type CanvasMode, type CanvasUiApi, type Notation, type UndoHooks } from "./context";
import type { Selection } from "./line-data";
import { selectionHolder } from "./selection-now";
import { NO_NOTE_DRAFTS } from "./note-drafts";

const OVERVIEW_KEY = "infomapper:overview";
const NOTATION_KEY = "infomapper:notation";
/** Resolved notes hidden on the canvas, per person in this browser (slice 3a). */
export const hideResolvedKey = (userId: string) => `infomapper:notes:hide-resolved:${userId}`;

export function readPreference(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writePreference(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // private mode or blocked storage: the preference is simply not remembered
  }
}

export function CanvasProvider({ children, userId = "" }: { children: ReactNode; userId?: string }) {
  const [overviewOpen, setOverviewOpen] = useState(true);
  const [hideResolved, setHideResolvedState] = useState(false);
  const [notation, setNotationState] = useState<Notation>("ie");
  const [selection, setSelection] = useState<Selection>(null);
  // the selection as it is now: every select goes through the holder, React's state follows (fix/late-selection-remaining)
  const [holder] = useState(() => selectionHolder(setSelection));
  const handle = useRef<CanvasHandle | null>(null);
  const host = useRef<CanvasHost | null>(null);
  const undo = useRef<UndoHooks | null>(null);
  const [mode, setMode] = useState<CanvasMode>(null);
  const [layoutKey, setLayoutKey] = useState("");
  const [flash, setFlash] = useState<CanvasUiApi["flash"]>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flashRow = useCallback((rowId: string) => {
    if (flashTimer.current) clearTimeout(flashTimer.current);
    setFlash((f) => ({ rowId, n: (f?.n ?? 0) + 1 }));
    flashTimer.current = setTimeout(() => setFlash(null), 700);
  }, []);
  const flashBox = useCallback((box: { x: number; y: number; w: number; h: number }) => {
    if (flashTimer.current) clearTimeout(flashTimer.current);
    setFlash((f) => ({ box, n: (f?.n ?? 0) + 1 }));
    flashTimer.current = setTimeout(() => setFlash(null), 700);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once after mount: localStorage is not available on the server
    if (readPreference(OVERVIEW_KEY) === "closed") setOverviewOpen(false);
    if (readPreference(NOTATION_KEY) === "uml") setNotationState("uml");
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once after mount: localStorage is not available on the server
    setHideResolvedState(readPreference(hideResolvedKey(userId)) === "1");
  }, [userId]);
  const setHideResolved = useCallback(
    (hide: boolean) => {
      writePreference(hideResolvedKey(userId), hide ? "1" : "0");
      setHideResolvedState(hide);
    },
    [userId],
  );

  const setNotation = useCallback((n: Notation) => {
    writePreference(NOTATION_KEY, n);
    setNotationState(n);
  }, []);

  const toggleOverview = useCallback(() => {
    setOverviewOpen((open) => {
      writePreference(OVERVIEW_KEY, open ? "closed" : "open");
      return !open;
    });
  }, []);

  const api = useMemo<CanvasUiApi>(
    () => ({
      overviewOpen,
      toggleOverview,
      notation,
      setNotation,
      selection,
      select: holder.select,
      selectionNow: holder.now,
      // the selection as it is when the answer arrives, not as the delete's caller saw it
      deselectDeleted: holder.deselectDeleted,
      // the selection as it is when the answer arrives, compared with the one the action was sent with
      selectMade: holder.selectMade,
      fit: () => handle.current?.fit(),
      shiftView: (dx) => handle.current?.shiftView(dx),
      place: (target, rows, options) => handle.current?.place(target, rows, options) ?? Promise.resolve(null),
      remove: (cardId) => handle.current?.remove(cardId),
      centerOn: (cardId) => handle.current?.centerOn(cardId),
      showPlace: (sel, view) => handle.current?.showPlace(sel, view) ?? null,
      show: (target, options) => handle.current?.show(target, options) ?? false,
      showLit: (lit) => handle.current?.showLit(lit),
      leaveForJump: () => handle.current?.leaveForJump(),
      freeSpot: () => handle.current?.freeSpot() ?? { x: 40, y: 40 },
      besideSpot: (anchorCardId, height, side, gap) => handle.current?.besideSpot(anchorCardId, height, side, gap) ?? null,
      registerCanvas: (h) => {
        handle.current = h;
      },
      placeAt: (target, rows, at) => handle.current?.placeAt(target, rows, at),
      setCardView: (cardId, view) => handle.current?.setCardView(cardId, view),
      showRow: (cardId, rowId) => handle.current?.showRow(cardId, rowId),
      fitWidth: (cardId) => handle.current?.fitWidth(cardId),
      placeBeside: (cards, anchorCardId, side) => handle.current?.placeBeside(cards, anchorCardId, side),
      contextHere: () => handle.current?.contextHere() ?? { entities: new Set(), tables: new Set(), requirements: new Set() },
      addContext: (input) => handle.current?.addContext(input) ?? Promise.resolve(null),
      settled: () => handle.current?.settled() ?? Promise.resolve(),
      cardView: (cardId) => handle.current?.cardView(cardId) ?? null,
      withCard: (cardId, write) => (handle.current ? handle.current.withCard(cardId, write) : write(1)),
      selectAll: () => handle.current?.selectAll(),
      arrangeSelection: (mode) => handle.current?.arrangeSelection(mode),
      fitSelectionWidths: () => handle.current?.fitSelectionWidths(),
      removeSelection: () => handle.current?.removeSelection(),
      placeSourcesOfSelection: (sourcesOf) => handle.current?.placeSourcesOfSelection(sourcesOf),
      createFrameAt: (at) => handle.current?.createFrameAt(at),
      frameView: (frameId) => handle.current?.frameView(frameId) ?? null,
      framesView: () => handle.current?.framesView() ?? [],
      cardFrame: (cardId) => handle.current?.cardFrame(cardId) ?? null,
      frameAt: (at) => handle.current?.frameAt(at) ?? null,
      frameRefs: () => handle.current?.frameRefs() ?? [],
      putInNewFrame: (cardIds, fromCard) => handle.current?.putInNewFrame(cardIds, fromCard),
      arrangeIntoFrames: () => handle.current?.arrangeIntoFrames(),
      updateFrame: (frameId, patch) => handle.current?.updateFrame(frameId, patch) ?? Promise.resolve({ ok: false, code: "unexpected" }),
      deleteFrame: (frameId) => handle.current?.deleteFrame(frameId),
      fitFrame: (frameId) => handle.current?.fitFrame(frameId),
      zoomToFrame: (frameId) => handle.current?.zoomToFrame(frameId),
      showRect: (rect) => handle.current?.showRect(rect),
      selectFrameCards: (frameId) => handle.current?.selectFrameCards(frameId),
      setFrameCollapsed: (frameId, collapsed) => handle.current?.setFrameCollapsed(frameId, collapsed),
      setAllFramesCollapsed: (collapsed) => handle.current?.setAllFramesCollapsed(collapsed),
      resetView: (parts) => handle.current?.resetView(parts) ?? Promise.resolve(false),
      setNames: (dimension, mode) => handle.current?.setNames(dimension, mode) ?? Promise.resolve(false),
      bundleView: (key) => handle.current?.bundleView(key) ?? null,
      noteView: (noteId) => handle.current?.noteView(noteId) ?? null,
      newNote: (where) => handle.current?.newNote(where),
      editNote: (noteId) => handle.current?.editNote(noteId),
      updateNote: (noteId, patch) => handle.current?.updateNote(noteId, patch) ?? Promise.resolve(undefined),
      noteDrafts: () => handle.current?.noteDrafts() ?? NO_NOTE_DRAFTS,
      pinNote: (noteId, pin) => handle.current?.pinNote(noteId, pin),
      unpinNote: (noteId) => handle.current?.unpinNote(noteId),
      deleteNote: (noteId) => handle.current?.deleteNote(noteId),
      notesView: () => handle.current?.notesView() ?? [],
      showNote: (noteId) => handle.current?.showNote(noteId),
      requirementCard: (requirementId) => handle.current?.requirementCard(requirementId) ?? null,
      placeRequirementCard: (requirementId) => handle.current?.placeRequirementCard(requirementId),
      removeRequirementCard: (requirementId, options) => handle.current?.removeRequirementCard(requirementId, options),
      placeRequirementCardsBeside: (ids, target) => handle.current?.placeRequirementCardsBeside(ids, target),
      showRequirementCard: (requirementId) => handle.current?.showRequirementCard(requirementId),
      addToCanvas: (target, rows) => handle.current?.addToCanvas(target, rows),
      flash,
      flashRow,
      flashBox,
      mode,
      setMode,
      host: () => host.current,
      registerHost: (h) => {
        host.current = h;
      },
      undo: () => undo.current,
      registerUndo: (u) => {
        undo.current = u;
      },
      layoutKey,
      publishLayout: setLayoutKey,
      hideResolved,
      setHideResolved,
    }),
    [overviewOpen, toggleOverview, notation, setNotation, selection, holder, mode, flash, flashRow, flashBox, layoutKey, hideResolved, setHideResolved],
  );

  return (
    <ReactFlowProvider>
      <CanvasUiCtx.Provider value={api}>{children}</CanvasUiCtx.Provider>
    </ReactFlowProvider>
  );
}
