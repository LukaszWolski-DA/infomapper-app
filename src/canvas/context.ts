"use client";

import { createContext, type PointerEvent as ReactPointerEvent } from "react";
import type { Uuid } from "@/domain/ids";
import type { NameDimension } from "@/domain/model/aliases";
import type { Lit } from "@/domain/model/lit";
import type { NameMode } from "@/domain/types";
import type { TraceTarget } from "@/domain/model/requirements";
import type { ArrangeMode } from "./arrange";
import type { FrameData, FrameStats } from "./frame-data";
import type { NoteData } from "./note-data";
import { NO_NOTE_DRAFTS, type NoteDrafts } from "./note-drafts";
import type { Selection } from "./line-data";
import type { CanvasSave } from "./save-cuts";
import type { Bundle } from "./line-geometry";
import type { ViewReset } from "./useFrames";

/** What the card nodes may do and see; kept in a context so node data stays plain and memo-friendly. */
export interface CanvasCardsApi {
  /** The user may change the canvas (owner, admin, modeler; not archived). */
  editable: boolean;
  selection: Selection;
  select: (sel: Selection) => void;
  toggleCollapse: (cardId: string) => void;
  cycleFilter: (cardId: string) => void;
  /** The relate button on an entity card: click, then click the other entity. */
  startRelate: (cardId: string) => void;
  /** Double-click on the width handle. */
  fitWidth: (cardId: string) => void;
  /** Shift+click on a card: in or out of the selection (slice 2a). */
  toggleCard: (cardId: string) => void;
  /** Collapsed frames (slice 2c): the block's header is pressed (the frame's own press: move, select, Shift+click). */
  framePress: (e: ReactPointerEvent, frameId: string) => void;
  /** Collapse or expand a frame. */
  setFrameCollapsed: (frameId: string, collapsed: boolean) => void;
  /** A card row of a block: expand the frame and select that card. */
  openMember: (frameId: string, cardId: string) => void;
  /** A press on a requirement card's link handle (slice 17): the link drag. */
  startLinkDrag: (e: ReactPointerEvent, requirementId: string, key: string) => void;
}

const noop = () => {};
export const CanvasCardsCtx = createContext<CanvasCardsApi>({
  editable: false,
  selection: null,
  select: noop,
  toggleCollapse: noop,
  cycleFilter: noop,
  startRelate: noop,
  fitWidth: noop,
  toggleCard: noop,
  framePress: noop,
  setFrameCollapsed: noop,
  openMember: noop,
  startLinkDrag: noop,
});

/**
 * Measurement-only switches (slice 2a diagnosis, AD-31): only the measurement-only production build passes them, from
 * `?diag=nolines`, `?diag=blocks`, `?diag=noframes`, `?diag=nolabels` or `?diag=collapsed`. Users never see them.
 */
export interface Diagnosis {
  /** No line layer at all. */
  noLines?: boolean;
  /** Every card drawn as its below-40 % block, at any zoom. */
  blocks?: boolean;
  /** No frames at all (slice 2b, S2B-14). */
  noFrames?: boolean;
  /** Frames without their names and chips (slice 2b, S2B-14). */
  noLabels?: boolean;
  /** Every frame shown collapsed, nothing saved (slice 2c, S2C-12). */
  collapsed?: boolean;
}
export const DiagnosisCtx = createContext<Diagnosis>({});

/** Relationship ends: crow's foot (Information Engineering) or UML multiplicity. Shared by all canvases (D-22). */
export type Notation = "ie" | "uml";

/** An element of the model that can get a card: an entity or a source table. */
export type CardTarget = { entityId: Uuid } | { sourceTableId: Uuid };

/**
 * What "Show on canvas", a model check line, a shown other end and an arrival show (slice 47, D-98): an entity (a fact
 * or a dimension too) or a table by its card, an attribute or a column by its row, a mapping and a relationship by their
 * ends' cards, a module's object (InfoCube's dimensional mapping) by its ends, a requirement by its card, else its scope's
 * cards.
 */
export type ShowTarget =
  | { t: "entity"; id: Uuid }
  | { t: "table"; id: Uuid }
  | { t: "attribute"; id: Uuid }
  | { t: "column"; id: Uuid }
  | { t: "map"; id: Uuid }
  | { t: "rel"; id: Uuid }
  | { t: "ext"; kind: string; id: Uuid }
  | { t: "req"; id: Uuid };

/** What the mounted canvas offers the panels and the top bar; registered by the canvas once it is mounted. */
export interface CanvasHandle {
  /** Fits all cards into the view. */
  fit: () => void;
  /**
   * Moves the view by `dx` screen pixels at once, without a canvas render (slice 5a, item 6): the left panel's change
   * of width, so the model stays where it was on the screen.
   */
  shiftView: (dx: number) => void;
  /** Places an element in a free spot of the view, or shows its card when it is already here. `rows` sizes the card. */
  /** Answers the card's id once it is here (null when nothing was placed, or on a live canvas, which adds it later). */
  place: (target: CardTarget, rows: number, options?: { quiet?: boolean }) => Promise<Uuid | null>;
  /** Takes a card off this canvas (D-02); waits for the card's pending saves. */
  remove: (cardId: Uuid) => void;
  /** Moves the view so the card is in the middle. */
  centerOn: (cardId: Uuid) => void;
  /**
   * Back or Forward onto a selection place (slice 6b): selects it as a click would and centres it at the same zoom when
   * it is off screen; returns what is gone when the place no longer exists (then nothing is selected). Slice 47: a jump's
   * place brings its `view` back instead (a null selection with a view: nothing selected, the view set).
   */
  showPlace: (sel: Selection, view?: { x: number; y: number; zoom: number }) => PlaceGone | null;
  /**
   * Shows an object on this canvas (slice 47, D-98): selects it, opens a collapsed card or a row filter that hides its
   * row (D-72: one undo step for editors, in the browser only for readers and reviewers), brings it into view by the
   * zoom rule (S47-03) and flashes a row or a card. `jump`: a history place with the view it leaves (A5); an arrival is
   * none. `unsaved`: the row opens in the browser only, for editors too (the chat «Ask the agent» changes nothing, slice 70).
   * False when nothing of it is on this canvas (nothing changes).
   */
  show: (target: ShowTarget, options?: { jump?: boolean; unsaved?: boolean }) => boolean;
  /** Brings a lit set's cards into view unless they all are (slice 70, the agent's marks): the view only. */
  showLit: (lit: Lit) => void;
  /** Before a jump opens another canvas (slice 47): the history entry left keeps the view it had. */
  leaveForJump: () => void;
  /** A free spot near the middle of the view for a new entity (D-46). */
  freeSpot: () => { x: number; y: number };
  /**
   * Where a new card of the given height goes beside a card on this canvas (`besideSpots`: a column `gap` px to its
   * side, from its top down, moved down until it covers nothing); null without that card. Slice 15c: a module's new card.
   */
  besideSpot: (anchorCardId: Uuid, height: number, side: "left" | "right", gap?: number) => { x: number; y: number } | null;
  /** Places an element with the top middle of its card at a canvas point (toolbox “Add an entity or table here”). */
  placeAt: (target: CardTarget, rows: number, at: { x: number; y: number }) => void;
  /** “Fit width to names” (D-37): the narrowest width at which every name of the card fits. */
  fitWidth: (cardId: Uuid) => void;
  /**
   * Collapses or expands a card, or sets its row filter (toolbox); saved like the card's own buttons. Slice 11: an entity
   * card's names or aliases; a choice equal to the canvas's mode follows the canvas again.
   */
  setCardView: (cardId: Uuid, view: { collapsed?: boolean; rowFilter?: RowFilter; entityNames?: NameMode; attributeNames?: NameMode }) => void;
  /**
   * Selects a row of a card on this canvas and flashes it (slice 17, D-72: an attribute found in the object browser); a
   * collapsed card, or a row filter that hides the row, opens first, one undo step "Show row".
   */
  showRow: (cardId: Uuid, rowId: Uuid) => void;
  /**
   * Places elements beside a card in one change (B-08): feeding sources on the left, fed entities on the right, each
   * in a free spot. Elements already here are skipped.
   */
  placeBeside: (cards: readonly { target: CardTarget; rows: number }[], anchorCardId: Uuid, side: "left" | "right") => void;
  /** What is on this canvas now (slice 64, «Add context…»'s preview counts it apart, D-T4). */
  contextHere: () => ContextHere;
  /**
   * «Add context…» (slice 64, AC-7): the cards around the anchor card by `contextLayout`, in one change and one undo
   * step; then the object and everything added are selected (D-S5) and the view fits them. Null when it was added, else
   * the refusal's text for the dialog (D-T6).
   */
  addContext: (input: ContextAdd) => Promise<string | null>;
  /** Resolves once every card change still on its way has been saved (before an undo). */
  settled: () => Promise<void>;
  /**
   * A card's collapse state and row filter as the canvas shows them now (changed without a fresh page); slice 11: what
   * its header and rows show, name or alias.
   */
  cardView: (cardId: Uuid) => { collapsed: boolean; rowFilter: RowFilter; entityNames: NameMode; attributeNames: NameMode } | null;
  /**
   * A model write that also writes a card (slice 15c: a header drop opens the card): run on the card's queue after its
   * writes on their way, with the card's version known then; the answer's `versions` give the card its new one.
   */
  withCard: <T extends { ok: boolean; versions?: Record<string, number> }>(cardId: Uuid, write: (expectedVersion: number) => Promise<T>) => Promise<T>;
  /** Selects every card on the canvas (Ctrl+A, toolbox “Select all”; slice 2a). */
  selectAll: () => void;
  /** The selected cards aligned, stacked or lined up, in one change (slice 2a). */
  arrangeSelection: (mode: ArrangeMode) => void;
  /** “Fit widths to names” for every selected card, in one change. */
  fitSelectionWidths: () => void;
  /** Takes the selected cards off this canvas in one change, with Undo in the toast. */
  removeSelection: () => void;
  /**
   * “Add sources of selected entities”: the missing feeding source tables of each selected entity, beside its card,
   * in one change. `sourcesOf` gives an entity's feeding source tables and their row counts (the page knows the model).
   */
  placeSourcesOfSelection: (sourcesOf: (entityId: Uuid) => { sourceTableId: Uuid; rows: number }[]) => void;
  /** “New frame here” (slice 2b): a 480 × 320 frame centred on a canvas point. */
  createFrameAt: (at: { x: number; y: number }) => void;
  /** A frame as the canvas shows it now, with its cards and numbers (they change without a fresh page). */
  frameView: (frameId: Uuid) => FrameView | null;
  /** Every frame of the canvas as it shows them now, largest first. */
  framesView: () => FrameView[];
  /** The frame a card belongs to on this canvas now. */
  cardFrame: (cardId: Uuid) => FrameData | null;
  /** The smallest frame around a canvas point (the Entity tool takes a concept frame's concept, D-46). */
  frameAt: (at: { x: number; y: number }) => FrameData | null;
  /** Every frame at the version the canvas knows: a new card may make one grow (slice 2b). */
  frameRefs: () => { frameId: Uuid; expectedVersion: number }[];
  /**
   * Puts cards in a new frame around them (PRD item 12): a selection takes only itself; one card (`fromCard`) also
   * takes the free cards fully inside the new frame.
   */
  putInNewFrame: (cardIds: readonly Uuid[], fromCard: boolean) => void;
  /** “Arrange into frames by concept and system” (canvas overview). */
  arrangeIntoFrames: () => void;
  /** Renames a frame or changes what it stands for (the frame panel); resolves whether it was saved, and why not (slice 14a). */
  updateFrame: (frameId: Uuid, patch: FramePatch) => Promise<CanvasSave>;
  /** Deletes a frame; its cards stay. The toast offers Undo. */
  deleteFrame: (frameId: Uuid) => void;
  fitFrame: (frameId: Uuid) => void;
  zoomToFrame: (frameId: Uuid) => void;
  /** Brings a rectangle of the canvas into view (slice 62: what an import placed, AC-6), through `showBounds`. */
  showRect: (rect: { x: number; y: number; width: number; height: number }) => void;
  /** Selects the frame's cards (toolbox “Select its cards”). */
  selectFrameCards: (frameId: Uuid) => void;
  /**
   * Collapses a frame into one block or expands it (slice 2c, D-07). Editors save it; reviewers and readers change only
   * what their own tab shows (item 11).
   */
  setFrameCollapsed: (frameId: Uuid, collapsed: boolean) => void;
  /** “Collapse all” / “Expand all” (canvas overview), saved or in this tab only, as one frame. */
  setAllFramesCollapsed: (collapsed: boolean) => void;
  /**
   * The view-state bar (slice 6a): row filters to All, cards and frames expanded, the parts asked for, in one change (one
   * undo step); reviewers and readers expand frames in this tab only. Resolves whether a step was saved.
   */
  resetView: (parts: ViewReset) => Promise<boolean>;
  /**
   * The top bar's “Entity aliases” and “Attribute aliases” (slice 11): the canvas's mode in one dimension, every card's
   * exception there cleared, in one change (one undo step). Resolves whether it was saved.
   */
  setNames: (dimension: NameDimension, mode: NameMode) => Promise<boolean>;
  /** A bundle of lines at a collapsed frame as the canvas draws it now (slice 2c, the bundle panel). */
  bundleView: (key: string) => Bundle | null;
  /** A note as the canvas has it now (slice 3a, the note panel), or null. */
  noteView: (noteId: Uuid) => NoteView | null;
  /** A new note to write on the canvas: free at a canvas point, or pinned to a card or frame (to its right). */
  newNote: (where: { at: { x: number; y: number } } | { cardId: Uuid } | { frameId: Uuid }) => void;
  /** Opens a note's text for editing on the canvas (“Edit text”, “Edit on the canvas”). */
  editNote: (noteId: Uuid) => void;
  /** Changes a note's text, colour, status or width; saved at once, one undo step each; resolves whether it was saved (slice 14a). */
  updateNote: (noteId: Uuid, patch: NotePatch) => Promise<CanvasSave | undefined>;
  /** The notes' text drafts (slice 14a), which the note panel's text field adopts. */
  noteDrafts: () => NoteDrafts;
  pinNote: (noteId: Uuid, pin: { cardId: Uuid } | { frameId: Uuid }) => void;
  unpinNote: (noteId: Uuid) => void;
  /** Deletes a note; the toast offers Undo. */
  deleteNote: (noteId: Uuid) => void;
  /** Every saved note of this canvas as the canvas has it now, with what it is pinned to (slice 3a, step 4: panels). */
  notesView: () => NoteListItem[];
  /** Selects a note and brings it into view when it is shown and outside the view (a panel's link). */
  showNote: (noteId: Uuid) => void;
  /** A requirement's card on this canvas as the canvas has it now (slice 4b-2), or null. */
  requirementCard: (requirementId: Uuid) => { cardId: Uuid; key: string; name: string } | null;
  /** “Place its card on this canvas” (slice 4b-2, item 13): at the top centre of the view. */
  placeRequirementCard: (requirementId: Uuid) => void;
  /** “Remove its card from this canvas” (item 7): the requirement stays; `deselect` clears the selection after. */
  removeRequirementCard: (requirementId: Uuid, options?: { deselect?: boolean }) => void;
  /** “Place card”, “Add all to this canvas” (slice 4b-2, items 14–15): requirements' cards beside an element. */
  placeRequirementCardsBeside: (requirementIds: readonly Uuid[], target: TraceTarget) => void;
  /** A requirement's card already here: selected and brought into view. */
  showRequirementCard: (requirementId: Uuid) => void;
  /** “Add to this canvas” on an entity or table panel without its card (item 16): the view's centre, upper third. */
  addToCanvas: (target: CardTarget, rows: number) => void;
}

/** A selection place that no longer exists, by kind (slice 6b, item 7: its toast). */
export type PlaceGone =
  | "card"
  | "row"
  | "map"
  | "rel"
  | "frame"
  | "note"
  | "req"
  | "label"
  | "element"
  | "source_system"
  /** A module's object (slice 15c): the module's own text ("That mapping no longer exists."). */
  | { text: string };

/** A note as the panels list it (the card and frame panels, the canvas overview). */
export interface NoteListItem {
  id: Uuid;
  /** Its text; the lists show the first line, or “Empty note”. */
  text: string;
  status: NoteData["status"];
  pinCardId: Uuid | null;
  pinFrameId: Uuid | null;
  /** The card or frame it is pinned to, by name; null for a free note. */
  pinName: string | null;
}

/** What the note panel and toolbox may change (slice 3a, items 10 and 11). */
export interface NotePatch {
  text?: string;
  color?: NoteData["color"];
  status?: NoteData["status"];
  width?: number;
}

/** A note as the canvas shows it now, for the note panel and toolbox. */
export interface NoteView {
  note: NoteData;
  /** A new note not saved yet (it is saved when its text is written). */
  draft: boolean;
  /** The card or frame it is pinned to, by name. */
  pinnedTo: { kind: "card" | "frame"; id: Uuid; name: string } | null;
  /** The frame a free note is in, by name. */
  frameName: string | null;
  /** What it can be pinned to on this canvas (“Pin to”): the cards that show and the frames. */
  targets: { kind: "card" | "frame"; id: Uuid; label: string }[];
}

/** A card in a frame, for the frame panel. */
export interface FrameMember {
  id: Uuid;
  kind: "ent" | "src";
  targetId: Uuid;
  name: string;
  misplaced: boolean;
}

/** A frame as the canvas shows it now: its cards and the numbers of its label (slice 2b). */
export interface FrameView {
  frame: FrameData;
  cardIds: Uuid[];
  members: FrameMember[];
  stats: FrameStats;
}

/** What the frame panel may change (slice 2b, item 9). */
export interface FramePatch {
  name?: string;
  kind?: "concept" | "source_system" | "free";
  conceptId?: Uuid;
  sourceSystemId?: Uuid;
  color?: string;
}

/** A card's row filter; `labeled` only on a live canvas (slice 3b). */
export type RowFilter = "all" | "labeled" | "mapped" | "unmapped" | "keys";

/**
 * A source column row dropped on an entity card (slice 1b, D-48): on one of its attribute rows, or anywhere else on
 * the card (its header, an empty card). `at` is the drop point on the screen, for the choice that may follow.
 */
export interface ColumnDrop {
  columnId: Uuid;
  target: { attributeId: Uuid } | { entityId: Uuid };
  at: { x: number; y: number };
}

/** Where a row's drag starts (slice 15c): a source column's row or an entity's attribute row. */
export type RowDragFrom = { columnId: Uuid } | { attributeId: Uuid };

/** What a row's drag may be dropped on (slice 15c): an attribute's row, an entity card elsewhere, a column's row. */
export type RowDropTarget = { attributeId: Uuid } | { entityId: Uuid } | { columnId: Uuid };

/** What a drop there would do: map (the row under the mouse is marked), nothing, or a refusal shown on the release. */
export type RowDropVerdict = "ok" | "none" | { refuse: string };

/**
 * A drag the page allowed (slice 15c): the cards that stay lit under the veil while it lasts (X3; null: no veil), and
 * what a drop on each target would do.
 */
export interface RowDrag {
  lit: { entities: readonly Uuid[]; tables: readonly Uuid[] } | null;
  plan: (target: RowDropTarget) => RowDropVerdict;
}

/** An entity row's drop (slice 15c): where it started and where it landed. */
export interface RowDrop {
  attributeId: Uuid;
  target: RowDropTarget;
  /** The drop point on the screen. */
  at: { x: number; y: number };
}

/** What a right-click without moving was on (slice 1b, D-19). The canvas has already selected it. */
export type ToolboxTarget =
  | { kind: "canvas" }
  | { kind: "card"; cardId: Uuid }
  /** A right-click on a card of a selection of several (slice 2a): the group's toolbox. */
  | { kind: "selection" }
  | { kind: "row"; cardId: Uuid; rowId: Uuid }
  | { kind: "map"; mappingId: Uuid }
  | { kind: "rel"; relationshipId: Uuid }
  /** A frame's name, handle or an empty spot inside it (slice 2b). */
  | { kind: "frame"; frameId: Uuid }
  /** A bundle of lines at a collapsed frame (slice 2c). */
  | { kind: "bundle"; key: string }
  /** A note (slice 3a): before the card or frame under it. */
  | { kind: "note"; noteId: Uuid }
  /** A requirement's card (slice 4b-2): the requirement is selected. */
  | { kind: "requirement"; requirementId: Uuid; cardId: Uuid }
  /** A module's line (slice 15c): its object is selected. */
  | { kind: "ext"; extKind: string; id: Uuid };

export interface ToolboxRequest {
  target: ToolboxTarget;
  /** Where the toolbox opens, on the screen. */
  screen: { x: number; y: number };
  /** The same point on the canvas, for “here” actions. */
  at: { x: number; y: number };
}

/**
 * A canvas tool that changes what a click does: the Entity tool (D-46), drawing a relationship from a card, or the
 * Hand tool (D-18, slice 2a), with which a left drag anywhere pans. One at a time; Esc ends it.
 */
export type CanvasMode = { kind: "entity" } | { kind: "relate"; fromCardId: Uuid } | { kind: "hand" } | { kind: "frame" } | { kind: "note" } | null;

/**
 * What the canvas asks of the page around it. The canvas knows gestures and positions; the page knows the model and
 * runs the writes, so it registers these handlers.
 */
export interface CanvasHost {
  dropColumn: (drop: ColumnDrop) => void;
  /**
   * A row's drag (slice 15c, C4, C5): what the page says of a drag from a source column's row or an entity's row, once
   * it starts; null: no drag from this row (an entity row with neither a module's drag nor, slice 21, a logical row's
   * drag onto a column: InfoMapper's, while a table card is on the canvas).
   */
  rowDrag: (from: RowDragFrom) => RowDrag | null;
  /** An entity row dropped (slice 15c): the module decides (`RowDrag.plan` said "ok" or gave a refusal). */
  dropRow: (drop: RowDrop) => void;
  /** Delete or Backspace with a module's object selected (slice 15c): deleted at once, with Undo in the toast. */
  deleteExt: (kind: string, id: Uuid) => void;
  /** The module's text when its object no longer exists (a history place, slice 15c); null while it does. */
  extGone: (kind: string, id: Uuid) => string | null;
  /** The entities a module's object joins (slice 47: what showing it brings into view); null when it is gone. */
  extEnds: (kind: string, id: Uuid) => Uuid[] | null;
  /** The Entity tool or “New entity here”: a new entity whose card's top left is at a canvas point. */
  /** `screen`: where the concept picker opens when no concept frame is under `at` (slice 17, D-72). */
  createEntityAt: (at: { x: number; y: number }, o?: { name?: string; screen?: { x: number; y: number } }) => void;
  /** A relationship from one entity card to another (relate button or “Draw a relationship from here”). */
  relate: (fromCardId: Uuid, toCardId: Uuid) => void;
  openToolbox: (request: ToolboxRequest) => void;
  /** Ctrl/Alt + ↑/↓ with an attribute selected (D-36): one place up or down, with Shift to the top or bottom. */
  moveAttribute: (attributeId: Uuid, how: AttributeMove) => void;
  /** Delete or Backspace with a mapping or relationship line selected: deleted at once, with Undo in the toast. */
  deleteLine: (line: { t: "map" | "rel"; id: Uuid }) => void;
  /** A frame was just made (slice 2b): its name is ready to type in the right panel. */
  frameCreated: (frameId: Uuid) => void;
  /** Shows the details panel (slice 14a: a note's "Not saved" mark leads there on purpose). */
  openDetails: () => void;
}

/** The entities, tables and requirement cards on the canvas now (slice 64). */
export interface ContextHere {
  entities: ReadonlySet<Uuid>;
  tables: ReadonlySet<Uuid>;
  requirements: ReadonlySet<Uuid>;
}

/** A card «Add context…» places: its target, its height and, in the lineage, its distance (slice 64). */
export type ContextPlaced = { h: number; distance?: number } & ({ target: CardTarget } | { requirementId: Uuid });

export interface ContextAdd {
  anchorCardId: Uuid;
  /** The object's name, for the toast and the undo step. */
  name: string;
  sources: readonly ContextPlaced[];
  targets: readonly ContextPlaced[];
  related: readonly ContextPlaced[];
  requirements: readonly ContextPlaced[];
}

/** The page's undo (slice 1b), for the canvas's own toasts and for card changes saved without a fresh page. */
export interface UndoHooks {
  /** Undoes the person's last step (the toast's “Undo”). */
  undo: () => void;
  /** A card change was saved: there is something to undo now, and nothing to redo. */
  noteSaved: () => void;
}

export type AttributeMove = "up" | "down" | "top" | "bottom";

/** Shared between the canvas, the panels and the canvas tools in the top bar (notation, zoom, fit). */
export interface CanvasUiApi extends CanvasHandle {
  overviewOpen: boolean;
  toggleOverview: () => void;
  notation: Notation;
  setNotation: (n: Notation) => void;
  /** What is selected on the canvas; the right panel shows it. */
  selection: Selection;
  select: (sel: Selection) => void;
  /**
   * After a delete's answer (fix/selection-after-delete): clears the selection only if it still points at a row the
   * delete removed, its cascades included (`deleted`: the answer's `deleted`; `selectionDeleted`). A selection the
   * person made while the delete was on its way stays. Every delete that used to clear the selection calls it.
   */
  deselectDeleted: (deleted: readonly string[] | undefined) => void;
  /**
   * The selection as it is now (fix/late-selection-remaining), also between a click and the render that draws it.
   * Read it as `sent` when an action is sent (after any question that comes first), never during a render.
   */
  selectionNow: () => Selection;
  /**
   * After an answer that selects what it made (fix/late-selection-after-create): selects `made` only if the selection is
   * still `sent`, the one the action was sent with (`selectionAfterAnswer`). A selection the person made while the
   * action was on its way stays. Answers whether it took (fix/late-selection-remaining): the answer's other effects
   * (the details panel, a name's focus, the view) follow it; its toast shows either way.
   */
  selectMade: (sent: Selection, made: Selection) => boolean;
  registerCanvas: (handle: CanvasHandle | null) => void;
  /** The active canvas tool, shared with the top bar's Entity tool button. */
  mode: CanvasMode;
  setMode: (mode: CanvasMode) => void;
  /** A row that was just moved flashes briefly (D-36); `n` restarts the flash. Slice 47: a shown card's box flashes too. */
  flash: { rowId: Uuid; n: number; box?: undefined } | { box: { x: number; y: number; w: number; h: number }; n: number; rowId?: undefined } | null;
  flashRow: (rowId: Uuid) => void;
  /** A shown card (or a requirement card, or a collapsed frame's block) flashes: its box on the canvas (slice 47). */
  flashBox: (box: { x: number; y: number; w: number; h: number }) => void;
  /** The page's handlers for what happens on the canvas; null until the page registers them. */
  host: () => CanvasHost | null;
  registerHost: (host: CanvasHost | null) => void;
  undo: () => UndoHooks | null;
  registerUndo: (undo: UndoHooks | null) => void;
  /**
   * Changes whenever the canvas changes its frames or which cards are in them (slice 2b), so the panels that show
   * frames draw again; positions alone do not change it.
   */
  layoutKey: string;
  publishLayout: (key: string) => void;
  /**
   * Resolved notes hidden on the canvas (slice 3a, item 12): a preference of this person in this browser (data model
   * section 12), for every canvas; not saved on the server and not an undo step.
   */
  hideResolved: boolean;
  setHideResolved: (hide: boolean) => void;
}

export const CanvasUiCtx = createContext<CanvasUiApi>({
  overviewOpen: true,
  toggleOverview: noop,
  notation: "ie",
  setNotation: noop,
  selection: null,
  select: noop,
  deselectDeleted: noop,
  selectionNow: () => null,
  selectMade: () => false,
  fit: noop,
  shiftView: noop,
  place: async () => null,
  remove: noop,
  centerOn: noop,
  showPlace: () => null,
  show: () => false,
  showLit: noop,
  leaveForJump: noop,
  freeSpot: () => ({ x: 0, y: 0 }),
  besideSpot: () => null,
  placeAt: noop,
  fitWidth: noop,
  setCardView: noop,
  showRow: noop,
  placeBeside: noop,
  contextHere: () => ({ entities: new Set(), tables: new Set(), requirements: new Set() }),
  addContext: async () => null,
  settled: () => Promise.resolve(),
  cardView: () => null,
  withCard: (_cardId, write) => write(1),
  selectAll: noop,
  arrangeSelection: noop,
  fitSelectionWidths: noop,
  removeSelection: noop,
  placeSourcesOfSelection: noop,
  createFrameAt: noop,
  frameView: () => null,
  framesView: () => [],
  cardFrame: () => null,
  frameAt: () => null,
  frameRefs: () => [],
  putInNewFrame: noop,
  arrangeIntoFrames: noop,
  updateFrame: () => Promise.resolve({ ok: false, code: "unexpected" }),
  deleteFrame: noop,
  fitFrame: noop,
  zoomToFrame: noop,
  showRect: noop,
  selectFrameCards: noop,
  setFrameCollapsed: noop,
  setAllFramesCollapsed: noop,
  resetView: () => Promise.resolve(false),
  setNames: () => Promise.resolve(false),
  bundleView: () => null,
  noteView: () => null,
  newNote: noop,
  editNote: noop,
  updateNote: () => Promise.resolve(undefined),
  noteDrafts: () => NO_NOTE_DRAFTS,
  pinNote: noop,
  unpinNote: noop,
  deleteNote: noop,
  notesView: () => [],
  showNote: noop,
  requirementCard: () => null,
  placeRequirementCard: noop,
  removeRequirementCard: noop,
  placeRequirementCardsBeside: noop,
  showRequirementCard: noop,
  addToCanvas: noop,
  registerCanvas: noop,
  mode: null,
  setMode: noop,
  flash: null,
  flashRow: noop,
  flashBox: noop,
  host: () => null,
  registerHost: noop,
  undo: () => null,
  registerUndo: noop,
  layoutKey: "",
  publishLayout: noop,
  hideResolved: false,
  setHideResolved: noop,
});

/** Drag data of a left-panel item dropped onto the canvas: JSON `{ target: CardTarget, rows: number }`. */
export const CARD_DRAG_TYPE = "application/x-infomapper-card";
/** Drag data of a requirement row of an element panel (slice 4b-2, item 14): JSON `{ requirementId, key }`; it places the card. */
export const REQ_CARD_DRAG_TYPE = "application/x-infomapper-requirement-card";
/** Drag data of a requirement of the left panel (slice 4b-2, item 17): JSON `{ requirementId, key }`; it links or places. */
export const REQ_DRAG_TYPE = "application/x-infomapper-requirement";
