"use client";

// Back in the details panel (slice 49, AC-5, Q8, B9): the inspector records every single selection as a step of the
// panel's own history (`src/ui/panel-back.ts`), kept by the browser per workspace and person (localStorage, never sent
// to the server; not written in the example's window), and offers ‹ and › (`PanelBackButtons`, in `Kind`).
// - A card or a row is recorded as its entity, table, attribute or column, so the same object on another canvas is the
//   same step; several items, a bundle and nothing selected are no step; a selection the browser's Back or Forward
//   applies is none (`selectionOrigin`, B9).
// - Going on this canvas selects as a click does (`ui.show`, or `ui.showPlace` for a frame or a note), so it is a place
//   of the browser's history (D-38, B9). On another canvas it opens that canvas with an arrival address, as "Show on
//   canvas" does (slice 47, D-98; a frame by `?frame=`, a note by `?note=`).
// - Which canvas: the one the step was last selected on while it still shows the object, else this one when it does,
//   else the one that shows it best (`bestCanvas`); an object on no canvas opens its panel here.
// - Deleted objects are skipped; a frame or a note on another canvas is checked when it arrives.

import { useRouter } from "next/navigation";
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useModules } from "@/app/_components/modules";
import { extEntities, extTargetAttribute } from "@/compose/checks";
import { CanvasUiCtx, type ShowTarget } from "@/canvas/context";
import type { Selection } from "@/canvas/line-data";
import { selectionOrigin } from "@/canvas/selection-origin";
import { EXAMPLE_WORKSPACE_ID } from "@/data/example/workspace-id";
import { bestCanvas } from "@/domain/canvas/show";
import type { Uuid } from "@/domain/ids";
import { useToast } from "@/ui/components/toast";
import { BACK_TEXTS, EMPTY_BACK, panelBackKey, parseBackState, recordStep, stepTo, type BackState, type BackStep, type BackTarget } from "@/ui/panel-back";
import type { HostCard } from "./canvas-host";
import type { CanvasPlace, PanelContext } from "./inspector";
import type { PanelBackValue } from "./panel-back-buttons";
import { showAnchors, showQuery } from "./show-on-canvas";

/** What a selection is as a step; null for nothing, several items or a bundle. */
export function backTargetOf(sel: Selection, cards: readonly HostCard[]): BackTarget | null {
  if (!sel) return null;
  switch (sel.t) {
    case "card": {
      const c = cards.find((x) => x.id === sel.id);
      return c ? { t: c.kind === "ent" ? "entity" : "table", id: c.targetId } : null;
    }
    case "row": {
      const c = cards.find((x) => x.id === sel.cardId);
      return c ? { t: c.kind === "ent" ? "attribute" : "column", id: sel.id } : null;
    }
    case "element": {
      const t = ({ entity: "entity", attribute: "attribute", source_table: "table", source_column: "column", source_system: "system" } as const)[sel.kind];
      return t ? { t, id: sel.id } : null;
    }
    case "map":
    case "rel":
    case "req":
    case "label":
    case "frame":
    case "note":
      return { t: sel.t, id: sel.id };
    case "ext":
      return { t: "ext", kind: sel.kind, id: sel.id };
    default:
      return null;
  }
}

/** The step's target as "Show on canvas" knows it; null for a system, a label, a frame or a note. */
const showTargetOf = (t: BackTarget): ShowTarget | null =>
  t.t === "system" || t.t === "label" || t.t === "frame" || t.t === "note" ? null : (t as ShowTarget);

/** What the panel selects when nothing of the object is on this canvas (its panel only). */
const elementSelection = (t: BackTarget): Selection => {
  switch (t.t) {
    case "entity":
      return { t: "element", kind: "entity", id: t.id };
    case "attribute":
      return { t: "element", kind: "attribute", id: t.id };
    case "table":
      return { t: "element", kind: "source_table", id: t.id };
    case "column":
      return { t: "element", kind: "source_column", id: t.id };
    case "system":
      return { t: "element", kind: "source_system", id: t.id };
    case "ext":
      return { t: "ext", kind: t.kind, id: t.id };
    default:
      return { t: t.t, id: t.id } as Selection;
  }
};

export function usePanelBack(p: PanelContext, cards: readonly HostCard[]): PanelBackValue {
  const ui = useContext(CanvasUiCtx);
  const router = useRouter();
  const toast = useToast();
  const modules = useModules();
  const { ix, rx } = p;
  const key = panelBackKey(p.workspaceId, p.userId);
  // the example's window is everyone's and writes nothing of the person's (as the side panels' cookie, slice 48)
  const remember = p.workspaceId !== EXAMPLE_WORKSPACE_ID;
  const [state, setState] = useState<BackState>(EMPTY_BACK);
  const [loaded, setLoaded] = useState(false);
  const stateRef = useRef(state);

  // the browser's copy, read after hydration (the server has none)
  useEffect(() => {
    let kept = EMPTY_BACK;
    if (remember) {
      try {
        kept = parseBackState(window.localStorage.getItem(key));
      } catch {
        // blocked storage: this page's history only
      }
    }
    stateRef.current = kept;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the browser's copy, read after hydration
    setState(kept);
    setLoaded(true);
  }, [key, remember]);

  const save = useCallback(
    (next: BackState) => {
      stateRef.current = next;
      setState(next);
      if (!remember) return;
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // full or blocked storage: kept for this page only
      }
    },
    [key, remember],
  );

  const extEnds = useCallback((kind: string, id: Uuid) => extEntities(modules, ix.model, kind, id), [modules, ix.model]);

  /** The object's name as the page knows it now; null when the page cannot say (a frame or a note elsewhere, gone). */
  const nameOf = useCallback(
    (t: BackTarget, canvasId: string): string | null => {
      const attributeName = (id: string) => {
        const a = ix.attribute.get(id);
        return a ? `${ix.entity.get(a.entity_id)?.name ?? "?"}.${a.name}` : null;
      };
      switch (t.t) {
        case "entity":
          return ix.entity.get(t.id)?.name ?? null;
        case "attribute":
          return attributeName(t.id);
        case "table":
          return ix.table.get(t.id)?.name ?? null;
        case "column": {
          const c = ix.column.get(t.id);
          return c ? `${ix.table.get(c.source_table_id)?.name ?? "?"}.${c.name}` : null;
        }
        case "system":
          return ix.model.sourceSystems.find((s) => s.id === t.id)?.name ?? null;
        case "map": {
          const m = ix.mapping.get(t.id);
          return m ? `the mapping to ${attributeName(m.attribute_id) ?? "?"}` : null;
        }
        case "rel": {
          const r = ix.model.relationships.find((x) => x.id === t.id);
          return r ? `${ix.entity.get(r.from_entity_id)?.name ?? "?"} – ${ix.entity.get(r.to_entity_id)?.name ?? "?"}` : null;
        }
        case "req": {
          const q = rx.byId.get(t.id);
          return q ? `${q.key} ${q.name}` : null;
        }
        case "label":
          return p.labels.find((l) => l.id === t.id && l.deleted_at === null)?.name ?? null;
        case "frame":
          return canvasId === p.canvasId ? (ui.frameView(t.id)?.frame.name ?? null) : null;
        case "note":
          return canvasId === p.canvasId && ui.noteView(t.id) ? "a note" : null;
        case "ext": {
          const a = extTargetAttribute(modules, t.kind, t.id);
          return a ? `the mapping to ${attributeName(a) ?? "?"}` : null;
        }
      }
    },
    [ix, rx, p.labels, p.canvasId, ui, modules],
  );

  /** Whether the step's object still exists (a frame or a note elsewhere: while its canvas does). */
  const alive = useCallback(
    (s: BackStep): boolean => {
      const t = s.target;
      switch (t.t) {
        case "map":
          return ix.mapping.has(t.id);
        case "ext":
          return extEnds(t.kind, t.id) !== null;
        case "frame":
        case "note":
          return s.canvasId === p.canvasId ? (t.t === "frame" ? !!ui.frameView(t.id) : !!ui.noteView(t.id)) : p.places.some((c) => c.id === s.canvasId);
        default:
          return nameOf(t, s.canvasId) !== null;
      }
    },
    [ix, extEnds, p.canvasId, p.places, ui, nameOf],
  );

  /** Where the step opens: null for this canvas. */
  const whereOf = useCallback(
    (s: BackStep): CanvasPlace | null => {
      const t = s.target;
      if (t.t === "system" || t.t === "label") return null;
      const own = s.canvasId !== p.canvasId ? p.places.find((c) => c.id === s.canvasId) : undefined;
      if (t.t === "frame" || t.t === "note") return own ?? null;
      const anchors = showAnchors(t as ShowTarget, p, extEnds);
      const shows = (canvasId: string) => anchors.some((a) => p.canvasesOf[a]?.includes(canvasId));
      if (own && shows(own.id)) return own;
      if (shows(p.canvasId)) return null;
      const best = bestCanvas(anchors, p.canvasesOf, p.places, p.canvasId);
      return best && best !== p.canvasId ? (p.places.find((c) => c.id === best) ?? null) : null;
    },
    [p, extEnds],
  );

  // recording: every single selection, once the browser's copy is read; a card placed a moment ago is recorded once the
  // page knows it (its fresh page), as its entity or table
  const sel = ui.selection;
  const target = useMemo(() => backTargetOf(sel, cards), [sel, cards]);
  const targetKey = target ? JSON.stringify(target) : "";
  const fromHistory = useRef(false);
  useEffect(() => {
    fromHistory.current = selectionOrigin.takeFromHistory(sel);
  }, [sel]);
  useEffect(() => {
    if (!loaded || !target || fromHistory.current) return;
    const name = nameOf(target, p.canvasId) ?? stateRef.current.list[stateRef.current.index]?.name ?? "";
    const next = recordStep(stateRef.current, { canvasId: p.canvasId, target, name });
    if (next !== stateRef.current) save(next);
    // the cards and names are read as they are when the selection changes, never a step of their own
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetKey, loaded]);

  const go = useCallback(
    (index: number) => {
      const s = stateRef.current.list[index];
      if (!s) return;
      save({ list: stateRef.current.list, index });
      const place = whereOf(s);
      const t = s.target;
      if (place) {
        ui.leaveForJump();
        if (place.switchTo) toast(`Switched to the project ${place.switchTo}.`);
        const show = showTargetOf(t);
        const query = show ? showQuery(show) : `${t.t}=${t.id}`;
        router.push(`${place.href}?${query}`);
        return;
      }
      const show = showTargetOf(t);
      if (show) {
        if (!ui.show(show)) ui.select(elementSelection(t));
        return;
      }
      if (t.t === "frame" || t.t === "note") {
        ui.showPlace({ t: t.t, id: t.id });
        return;
      }
      ui.select(elementSelection(t));
    },
    [save, whereOf, ui, toast, router],
  );

  return useMemo<PanelBackValue>(() => {
    const move = (dir: -1 | 1) => {
      const i = loaded ? stepTo(state, dir, alive) : null;
      const s = i === null ? undefined : state.list[i];
      if (!s) return { enabled: false, title: dir < 0 ? BACK_TEXTS.noBack : BACK_TEXTS.noForward, go: () => {} };
      const place = whereOf(s);
      const name = nameOf(s.target, s.canvasId) ?? s.name;
      return { enabled: true, title: (dir < 0 ? BACK_TEXTS.back : BACK_TEXTS.forward)(name, place?.name ?? null), go: () => go(i!) };
    };
    return { back: move(-1), forward: move(1) };
  }, [state, loaded, alive, whereOf, nameOf, go]);
}
