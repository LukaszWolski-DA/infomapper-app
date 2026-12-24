"use client";

// The right panel when nothing is selected (prototype insOverview, the parts of slice 1a): what is on this canvas,
// mapping coverage per entity, and the mappings with a type problem to look at. Slice 2a: the canvas's look
// (background and grid) for those who may change it. Slice 2b: the frames on this canvas, each a link, and “Arrange
// into frames by concept and system”. Slice 2c: “Collapse all” and “Expand all” when the canvas has frames. Slice 3a:
// “Notes on this canvas” (prototype insOverview): the open notes as links, “All N notes are resolved.” or how to make
// one, and “Show resolved notes on the canvas”, this person's preference in this browser (not saved, no undo step).

import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useChecks, useModules } from "@/app/_components/modules";
import { cn } from "@/ui/lib/utils";
import { CHECK_LABEL } from "@/ui/components/check";
import { checksJump, checksJumpHandled } from "@/canvas/checks";
import { useValue } from "@/canvas/value-store";
import { CHECK_TEXTS, lineOf, type CheckRef, type IndexedItem } from "@/domain/model/checks";
import { CanvasUiCtx } from "@/canvas/context";
import { frameColor } from "@/canvas/frame-data";
import { firstLine } from "@/canvas/note-data";
import { LookControls, PageOutlineControls, useCanvasLook } from "@/canvas/look";
import { Actions, Fold, Hint, Kind, Li, LongList, PANEL_TITLE, TypeDot } from "./fields";
import { buttonVariants } from "@/ui/components/button";
import { usePanel } from "./inspector";
import { checkTarget, useShowJump } from "./show-on-canvas";
import { NoteRow } from "./note-row";
import { inputsLabel, typeCheckOf } from "./model-index";
import { coverage } from "./stats";

export function OverviewPanel({ entityIds, tableCount, canvasName, canvasCount }: { entityIds: string[]; tableCount: number; canvasName: string; canvasCount: number }) {
  const p = usePanel();
  const ui = useContext(CanvasUiCtx);
  const look = useCanvasLook();
  const frames = ui.framesView();
  const conceptColor = (id: string) => p.ix.model.concepts.find((c) => c.id === id)?.color;
  const cov = coverage(p.ix, entityIds, useModules());
  const problems = p.ix.model.mappings.filter((m) => !typeCheckOf(p.ix, m).ok);
  const ents = cov.length;
  const notes = ui.notesView();
  const openNotes = notes.filter((n) => n.status === "open");
  return (
    <div data-testid="inspector-overview">
      {p.live && (
        // a live canvas says what it is (prototype insOverview, slice 3b PRD item 8)
        <div className="mb-3.5 rounded-lg border border-dashed border-im-ink-3 bg-im-hover px-3 py-2.5 text-im-ink-2" data-testid="box-live-canvas">
          This is the live canvas for <b className="font-semibold text-im-ink">{p.live.labelName}</b>. Everything labeled {p.live.labelName} appears here by itself.
          Adding an entity here adds the label; removing one takes the label off.
          <div className="mt-2">
            <button type="button" className={buttonVariants({ size: "sm" })} onClick={() => p.goLabel(p.live!.labelId)} data-testid="button-live-open-label">
              Open label
            </button>
          </div>
        </div>
      )}
      <Kind>Nothing selected</Kind>
      <h2 className={PANEL_TITLE}>Model workspace</h2>
      <Hint>
        {ents} entit{ents === 1 ? "y" : "ies"} and {tableCount} source table{tableCount === 1 ? "" : "s"} on <b>{canvasName}</b>. The
        model is shared by {canvasCount} canvas{canvasCount === 1 ? "" : "es"}. Select anything to see and edit its details here.
      </Hint>
      {ents > 0 && (
        <Fold title="Mapping coverage" count={ents}>
          <LongList
            items={cov}
            testId="list-coverage"
            text={(c) => c.entity.name}
            render={({ entity, attributes, mapped, feed }) => (
              // a fact's or a dimension's: "{n} of {m} fed", "Attributes fed from the logical model" (slice 15c, P17)
              <Li key={entity.id} onClick={() => p.goEntity(entity.id)} meta={`${mapped} of ${attributes}${feed ? ` ${feed.word}` : ""}`} title={feed?.title} testId="item-coverage">
                <span className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate">{entity.name}</span>
                  <span className="h-[5px] w-[60px] flex-none overflow-hidden rounded-[3px] bg-im-line">
                    <i className="block h-full bg-im-map" style={{ width: `${attributes ? (mapped / attributes) * 100 : 0}%` }} />
                  </span>
                </span>
              </Li>
            )}
          />
        </Fold>
      )}
      <CanvasChecks entityIds={entityIds} />
      {problems.length > 0 && (
        <Fold title="Needs attention" count={problems.length}>
          <LongList
            items={problems}
            testId="list-needs-attention"
            text={(m) => inputsLabel(p.ix, m.id)}
            render={(m) => (
              <Li key={m.id} onClick={() => p.goMapping(m.id)} meta="type">
                <span className="flex items-center gap-2">
                  <TypeDot ok={false} />
                  <span className="truncate font-mono text-xs">{inputsLabel(p.ix, m.id)}</span>
                </span>
              </Li>
            )}
          />
        </Fold>
      )}
      <Fold title="Notes on this canvas" count={openNotes.length} testId="section-canvas-notes">
        {notes.length ? (
          <>
            {openNotes.length ? (
              <LongList
                items={openNotes}
                testId="list-canvas-notes"
                text={(n) => firstLine(n.text)}
                render={(n) => (
                  // a note with a draft shows its draft, row by row (slice 14a); the filter reads the stored text
                  <NoteRow key={n.id} id={n.id} text={n.text} testId="canvas-note-link" onClick={() => ui.showNote(n.id)} meta={n.pinName ?? ""} />
                )}
              />
            ) : (
              <p className="text-im-ink-2" data-testid="text-notes-resolved">
                All {notes.length} notes are resolved.
              </p>
            )}
            <label className={cn(CHECK_LABEL, "mt-2 text-xs text-im-ink-2")}>
              <input
                type="checkbox"
                checked={!ui.hideResolved}
                onChange={(e) => ui.setHideResolved(!e.target.checked)}
                data-testid="checkbox-show-resolved"
              />
              Show resolved notes on the canvas
            </label>
          </>
        ) : (
          <p className="text-im-ink-2" data-testid="text-no-notes">
            No notes yet. Use the Note tool (<kbd>N</kbd>) or right-click the canvas or a card.
          </p>
        )}
      </Fold>
      <Fold title="Frames on this canvas" count={frames.length} testId="section-frames">
        {frames.length ? (
          <LongList
            items={frames}
            testId="list-frames"
            text={(v) => v.frame.name}
            render={({ frame: f, stats }) => (
              <Li
                key={f.id}
                testId="frame-link"
                onClick={() => {
                  ui.select({ t: "frame", id: f.id });
                  ui.zoomToFrame(f.id);
                }}
                meta={
                  <>
                    {stats.cards} card{stats.cards === 1 ? "" : "s"}
                    {stats.typeProblems > 0 && <span className="text-im-warn">, {stats.typeProblems} type</span>}
                  </>
                }
              >
                <span className="flex items-center gap-2">
                  <span className="size-2.5 flex-none rounded-[3px]" style={{ background: frameColor(f, conceptColor) }} />
                  <span className="min-w-0 flex-1 truncate">{f.name}</span>
                </span>
              </Li>
            )}
          />
        ) : (
          <p className="text-im-ink-2" data-testid="text-no-frames">
            No frames yet. Draw one with the Frame tool (<kbd>A</kbd>), or let the canvas arrange itself.
          </p>
        )}
        {(frames.length > 0 || p.editable) && (
          <Actions>
            {/* slice 2c, item 8: every role (reviewers and readers in their own tab only, item 11) */}
            {frames.length > 0 && (
              <>
                <button type="button" className={buttonVariants({ size: "sm" })} onClick={() => ui.setAllFramesCollapsed(true)} data-testid="button-frames-collapse-all">
                  Collapse all
                </button>
                <button type="button" className={buttonVariants({ size: "sm" })} onClick={() => ui.setAllFramesCollapsed(false)} data-testid="button-frames-expand-all">
                  Expand all
                </button>
              </>
            )}
            {p.editable && (
              <button type="button" className={buttonVariants({ size: "sm" })} onClick={() => ui.arrangeIntoFrames()} data-testid="button-arrange-frames">
                Arrange into frames by concept and system
              </button>
            )}
          </Actions>
        )}
      </Fold>
      {look?.editable && (
        <Fold title="Canvas look" testId="section-canvas-look">
          <LookControls part="background" look={look.look} onChange={look.setLook} />
          <div className="mt-2">
            <LookControls part="grid" look={look.look} onChange={look.setLook} />
          </div>
          {/* slice 27, step 4 (Q6): while InfoDocumenter is on */}
          {look.outlines && <PageOutlineControls outline={look.look.pageOutline} onChange={look.setLook} />}
        </Fold>
      )}
    </div>
  );
}

/**
 * "Model checks" for the cards on this canvas (slice 20, PRD item 5, Z5; prototype `chkOverview`): High first, each line
 * with its "!", its name and its group's short label, the whole text as its title; a click selects its object and
 * centres its card. The words are built when the group is shown. The status bar's count opens and flashes it once
 * (`checksJump`), scrolling it into view on the next frame, never in a commit.
 */
function CanvasChecks({ entityIds }: { entityIds: string[] }) {
  const p = usePanel();
  const ui = useContext(CanvasUiCtx);
  const index = useChecks();
  const showJump = useShowJump();
  const jump = useValue(checksJump);
  const items = useMemo(() => (index ? index.onCanvas(entityIds) : []), [index, entityIds]);
  const lines = useMemo(() => items.map((x) => ({ x, line: lineOf(x.item) })), [items]);
  const ref = useRef<HTMLElement>(null);
  const [flash, setFlash] = useState(false);
  const [opened, setOpened] = useState(0);
  const any = items.length > 0;
  useEffect(() => {
    if (!any || jump <= checksJumpHandled.get()) return;
    // marked as handled in the frame: a mount that is undone at once (a remount, React's development double run) leaves
    // the request for the next one
    let done = 0;
    const frame = requestAnimationFrame(() => {
      checksJumpHandled.set(jump);
      setOpened(jump);
      ref.current?.scrollIntoView({ block: "start" });
      setFlash(true);
      done = window.setTimeout(() => setFlash(false), 900);
    });
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(done);
    };
  }, [jump, any]);
  if (!lines.length) return null;
  const open = (x: IndexedItem) => {
    const go: CheckRef = x.item.go;
    // slice 47 (S47-04): as "Show on canvas"; the old go-to only when no canvas shows it
    if (showJump.jump(checkTarget(go))) return;
    if (go.t === "entity") return p.goEntity(go.id);
    if (go.t === "attribute") {
      p.goAttribute(go.id);
      const card = p.cardOf(p.ix.attribute.get(go.id)?.entity_id ?? "");
      if (card) ui.centerOn(card);
      return;
    }
    ui.select(go.t === "relationship" ? { t: "rel", id: go.id } : go.t === "map" ? { t: "map", id: go.id } : { t: "ext", kind: go.kind, id: go.id });
    const card = x.item.entities.map((e) => p.cardOf(e)).find((c) => c);
    if (card) ui.centerOn(card);
  };
  return (
    <Fold title={CHECK_TEXTS.title} count={lines.length} testId="section-canvas-checks" openOn={opened} flash={flash} sectionRef={ref}>
      <Hint>{CHECK_TEXTS.canvasHint}</Hint>
      <LongList
        items={lines}
        testId="list-canvas-checks"
        text={({ line }) => line.name}
        render={({ x, line }) => (
          <Li key={`${x.group.id}:${line.go.t}:${line.go.id}:${line.name}`} onClick={() => open(x)} meta={x.group.short} title={`${x.group.title}: ${line.detail}`} testId="item-canvas-check">
            <span className="flex items-center gap-2">
              <span className={`w-2.5 flex-none -skew-x-12 text-center text-sm font-bold italic leading-none ${x.group.high ? "text-im-warn" : "text-im-ink-3"}`} aria-hidden>
                !
              </span>
              <span className="truncate">{line.name}</span>
            </span>
          </Li>
        )}
      />
    </Fold>
  );
}
