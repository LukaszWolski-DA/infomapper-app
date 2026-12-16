"use client";

// The notes of a canvas (slice 3a; prototype renderNotes, .nt): their own layer in the viewport, above the frames and
// the cards (React Flow's viewport portal comes after the nodes), so a note is hit before what lies under it. Not React
// Flow nodes, not children of cards or frames: each note is placed from data (`noteAt`). Header: a note icon, “Note” or
// “on {card or frame}”, the ✓ that resolves it (↺ reopens). Body: the text, or “Empty note”; while editing a
// textarea (Ctrl+Enter or a click outside saves, Esc cancels). Footer: the date, and “resolved”. The right edge changes
// the width. Below 40 % zoom a note draws its header and a plain body of the same height (AD-24 rule 1). Colours are
// mixed in CSS, never `opacity` (AD-24 rule 4); nothing here re-renders while the canvas is idle or only panned.
// Slice 14a (D-66): a note shows its text draft (`note-drafts.ts`) instead of the stored text, read per note from the
// store, so a draft never re-renders the canvas; a refused draft adds the "Not saved" button to the header (one element,
// only then), which selects the note and opens its panel with the conflict line.

import { memo, useEffect, useLayoutEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";
import { useStore, ViewportPortal } from "@xyflow/react";
import type { Uuid } from "@/domain/ids";
import { guard, release } from "@/ui/leave-guard";
import { LOD_ZOOM } from "./geometry";
import { noteDate, type NoteData } from "./note-data";
import { useNoteDraft, type NoteDrafts } from "./note-drafts";

export interface ShownNote {
  note: NoteData;
  x: number;
  y: number;
  /** The card or frame it is pinned to, by name; null for a free note. */
  pinName: string | null;
  /** Its height as last measured (the plain body below 40 %). */
  height: number | undefined;
}

interface Props {
  notes: readonly ShownNote[];
  selectedId: Uuid | null;
  editingId: Uuid | null;
  canNote: boolean;
  onPointerDown: (e: ReactPointerEvent, id: Uuid, part: "body" | "resize") => void;
  onToggleStatus: (id: Uuid) => void;
  onEdit: (id: Uuid) => void;
  onCommit: (id: Uuid, text: string) => void;
  onCancel: (id: Uuid) => void;
  onHeight: (id: Uuid, h: number) => void;
  /** The notes' text drafts (slice 14a). */
  drafts: NoteDrafts;
  /** The "Not saved" mark clicked: the note selected and its panel open. */
  onOpenDraft: (id: Uuid) => void;
}

/** The mark's title and accessible name (slice 14a). */
export const MARK_TITLE = "Your text is not saved. Click to see it in the note's panel.";
export const MARK_TITLE_READ_ONLY = "Not saved. Open the note's panel to copy your text.";

function NoteLayer({ notes, selectedId, editingId, canNote, onPointerDown, onToggleStatus, onEdit, onCommit, onCancel, onHeight, drafts, onOpenDraft }: Props) {
  const lod = useStore((s) => s.transform[2] < LOD_ZOOM);
  return (
    <ViewportPortal>
      <div className="note-layer" data-testid="layer-notes">
        {notes.map((s) => (
          <NoteBox
            key={s.note.id}
            shown={s}
            selected={s.note.id === selectedId}
            editing={s.note.id === editingId}
            lod={lod}
            canNote={canNote}
            onPointerDown={onPointerDown}
            onToggleStatus={onToggleStatus}
            onEdit={onEdit}
            onCommit={onCommit}
            onCancel={onCancel}
            onHeight={onHeight}
            drafts={drafts}
            onOpenDraft={onOpenDraft}
          />
        ))}
      </div>
    </ViewportPortal>
  );
}

const NoteBox = memo(function NoteBox({
  shown: { note: n, x, y, pinName, height: measured },
  selected,
  editing,
  lod,
  canNote,
  onPointerDown,
  onToggleStatus,
  onEdit,
  onCommit,
  onCancel,
  onHeight,
  drafts,
  onOpenDraft,
}: Omit<Props, "notes" | "selectedId" | "editingId"> & { shown: ShownNote; selected: boolean; editing: boolean; lod: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  const resolved = n.status === "resolved";
  const draft = useNoteDraft(drafts, n.id);
  const text = draft ? draft.text : n.text;
  const refused = draft?.refusal ?? null;
  // its height is measured (it depends on the text) for the tether and the plain body below 40 %; not while it draws
  // that plain body, whose height comes from the measure (measuring it then made the note grow on every round, step 4)
  const height = useRef(0);
  const plain = useRef(lod);
  useLayoutEffect(() => {
    plain.current = lod && !editing;
  });
  useLayoutEffect(() => {
    const box = el.current;
    if (!box) return;
    const report = () => {
      if (plain.current) return;
      const h = box.offsetHeight;
      if (h && h !== height.current) {
        height.current = h;
        onHeight(n.id, h);
      }
    };
    report();
    const ro = new ResizeObserver(report);
    ro.observe(box);
    return () => ro.disconnect();
  }, [n.id, onHeight]);

  return (
    <div
      ref={el}
      className={`nt c-${n.color}${selected ? " sel" : ""}${resolved ? " resolved" : ""}${canNote ? " movable" : ""}`}
      style={{ left: x, top: y, width: n.width }}
      data-note={n.id}
      data-testid="note"
      data-status={n.status}
      data-color={n.color}
      data-pinned={pinName ? "true" : undefined}
      data-draft={refused ?? undefined}
      title={`${pinName ? `Pinned to ${pinName}. ` : ""}${canNote ? "Double-click to edit." : ""}`}
      onPointerDown={(e) => onPointerDown(e, n.id, (e.target as HTMLElement).closest("[data-note-resize]") ? "resize" : "body")}
      onDoubleClick={(e) => {
        if ((e.target as HTMLElement).closest("button, textarea, [data-note-resize]")) return;
        onEdit(n.id);
      }}
    >
      {/* the note icon is the header's ::before (a CSS mask) and the ✓ is pushed right by its margin, not a spacer: fewer
          elements per note, which every pan and zoom frame paints and layerizes (slice 3a, S3A-14) */}
      <div className="nt-head">
        {/* 11 px text at about 6.5 px a character, beside the icon, the gaps and the ✓ */}
        <span className={`pin${pinName && (pinName.length + 3) * 6.5 > n.width - 64 ? " clip" : ""}`} data-testid="note-pin">
          {pinName ? `on ${pinName}` : "Note"}
        </span>
        {refused && (
          <button
            type="button"
            className="nt-mark"
            title={refused === "copy" ? MARK_TITLE_READ_ONLY : MARK_TITLE}
            aria-label={refused === "copy" ? MARK_TITLE_READ_ONLY : MARK_TITLE}
            data-testid="note-not-saved"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => onOpenDraft(n.id)}
          >
            Not saved
          </button>
        )}
        {canNote && (
          <button
            type="button"
            className="ib"
            title={resolved ? "Reopen" : "Mark as resolved"}
            data-testid="button-note-resolve"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => onToggleStatus(n.id)}
          >
            {resolved ? "↺" : "✓"}
          </button>
        )}
      </div>
      {editing ? (
        <NoteEditor text={text} onCommit={(t) => onCommit(n.id, t)} onCancel={() => onCancel(n.id)} />
      ) : lod ? (
        // the header (26) and the plain body with its bottom margin (8) keep the note as high as it was measured
        <div className="nt-lod" style={{ height: Math.max(20, (measured ?? 80) - 34) }} />
      ) : (
        <>
          <div className={`nt-body${text ? "" : " empty"}`} data-testid="note-text">
            {text || "Empty note"}
          </div>
          <div className="nt-foot">
            {noteDate(n.createdAt)}
            {resolved && <span className="ok">resolved</span>}
          </div>
        </>
      )}
      {canNote && <div className="nt-rs" data-note-resize title="Drag to change the width" data-testid="note-resize" />}
    </div>
  );
});

/**
 * Writing a note in place (prototype startEditNote): grows with the text; Ctrl+Enter or leaving it saves, Esc cancels.
 * Text typed and not yet sent holds the leave guard (slice 14b).
 */
function NoteEditor({ text, onCommit, onCancel }: { text: string; onCommit: (text: string) => void; onCancel: () => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const cancelled = useRef(false);
  const grow = () => {
    const ta = ref.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${ta.scrollHeight}px`;
  };
  useEffect(() => {
    const ta = ref.current;
    if (!ta) return;
    grow();
    ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);
    return () => release(ref);
  }, []);
  return (
    <textarea
      ref={ref}
      defaultValue={text}
      placeholder="Summary, observation or question…"
      data-testid="input-note-text"
      className="nodrag nowheel"
      onInput={(e) => {
        grow();
        // typed and not yet sent: leaving the page asks first (slice 14b); a sent text is the note's draft
        guard(ref, e.currentTarget.value !== text, "typing");
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") {
          cancelled.current = true;
          e.currentTarget.blur();
        } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
      onBlur={(e) => {
        release(ref);
        if (cancelled.current) onCancel();
        else onCommit(e.currentTarget.value);
      }}
    />
  );
}

export default memo(NoteLayer);
