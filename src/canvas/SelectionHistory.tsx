"use client";

// Selection places (slice 6b, D-38; step 1 answers 3–5): a selection on the canvas is a place in the browser's history.
// Selecting one item pushes an entry without a URL (`history.pushState(null, "")`: no route, no request, no render) and
// keeps the selection in the places store under the new entry's key (`history-places.ts`); the same item again records
// nothing, and so do a deselection, a multi-selection and a bundle. A selection made on arrival (`?card`, `?label`,
// `?req`, `?note`; slice 7b: `?map`, `?row`, `?system`) belongs to the page's own entry. Back or Forward onto an entry selects its place (`ui.showPlace`:
// as a click, never opening the details panel, centred when off screen), or nothing for the page's own entry; a place
// that no longer exists becomes the canvas without a selection and a toast. A traversal to a place on another canvas
// lets the route change first; the canvas drawn after it applies the place once it is mounted. A reload starts without a
// selection. Renders nothing; reads the selection from the canvas context, never re-renders `ModelCanvas` itself.

import { usePathname, useSearchParams } from "next/navigation";
import { useContext, useEffect, useRef, useState } from "react";
import { useToast } from "@/ui/components/toast";
import { navigationApi, readPlace, savePlace, traversal, type Place } from "@/ui/history-places";
import { helpHistory } from "@/ui/help-store";
import { canvasReady } from "./canvas-ready";
import { jumpRecorder, type JumpRecorder } from "./jump-history";
import { CanvasUiCtx, type PlaceGone } from "./context";
import { selectionOrigin } from "./selection-origin";
import type { Selection } from "./line-data";

const GONE: Record<Exclude<PlaceGone, { text: string }>, string> = {
  card: "That card is no longer on this canvas.",
  row: "That row is no longer on this canvas.",
  map: "That mapping no longer exists.",
  rel: "That relationship no longer exists.",
  frame: "That frame is no longer on this canvas.",
  note: "That note is no longer on this canvas.",
  req: "That requirement no longer exists.",
  label: "That label no longer exists.",
  element: "That element no longer exists.",
  // slice 7a: a system disappears when the import that created it is undone
  source_system: "That source system no longer exists.",
};

// slice 20: `entity`, `rel` and `ext` from the project home's model checks
// slice 49: `frame` from the details panel's ‹ ›
const ARRIVAL = ["card", "label", "req", "note", "map", "row", "system", "entity", "rel", "ext", "frame"];

/** The place a selection stands for, or null when it is not one (nothing, several items, a bundle). */
const placeOf = (canvasId: string, sel: Selection): Place | null => (!sel || sel.t === "multi" || sel.t === "bundle" ? null : { canvasId, sel });
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
/** The same place, whatever view a jump left on it (slice 47). */
const samePlace = (a: Place, b: Place) => a.canvasId === b.canvasId && same(a.sel, b.sel);

export function SelectionHistory({
  canvasId,
  labelIds,
  arrivalGone,
}: {
  canvasId: string;
  labelIds: readonly string[];
  /** Slice 20: an arrival address whose object is gone, said once with the places' words. */
  arrivalGone?: { t: "element" | "rel" | "frame"; id: string } | { t: "ext"; text: string };
}) {
  const ui = useContext(CanvasUiCtx);
  const toast = useToast();
  const pathname = usePathname();
  const search = useSearchParams();
  const [pagePath] = useState(pathname);
  // a selection asked for by the address the page was opened with: it belongs to the page's own entry
  // (a page drawn again for Back gets its first query from Next.js's cache, but its arrival no longer selects: the
  // canvas acts on an arrival only while the address holds it, slice 47; the address is read in effects, never here,
  // since during a navigation's render it is still the previous page's)
  const arrival = useRef(ARRIVAL.some((k) => search.has(k)));
  // the selection a traversal is applying: not recorded again
  const applying = useRef(false);
  const latest = useRef({ ui, toast, labelIds });
  useEffect(() => {
    latest.current = { ui, toast, labelIds };
  });

  // the address lost its arrival parameter (the canvas drops it once it has selected): later selections push
  useEffect(() => {
    if (!ARRIVAL.some((k) => search.has(k))) arrival.current = false;
  }, [search]);

  // an arrival whose object is gone (slice 20, answer 9): said as a history place that no longer exists, once
  const said = useRef(false);
  useEffect(() => {
    if (!arrivalGone || said.current || window.location.search.length <= 1) return;
    said.current = true;
    latest.current.toast(arrivalGone.t === "ext" ? arrivalGone.text : GONE[arrivalGone.t]);
    window.history.replaceState(null, "", window.location.pathname);
  }, [arrivalGone]);

  // recording
  useEffect(() => {
    const nav = navigationApi();
    const key = nav?.currentEntry?.key;
    if (!nav || !key) return;
    if (applying.current) {
      applying.current = false;
      return;
    }
    // slice 47 (S47-06's race): a Back pressed before this page recorded its arrival's selection makes the entry another
    // page's; recording then would give that entry this canvas's place
    if (window.location.pathname !== pagePath) return;
    const place = placeOf(canvasId, ui.selection);
    if (!place) return;
    let storage: Storage;
    try {
      storage = window.sessionStorage;
    } catch {
      return;
    }
    const keys = () => nav.entries().map((e) => e.key);
    const current = readPlace(storage, key);
    if (current && samePlace(current, place)) return;
    if (arrival.current) {
      arrival.current = false;
      savePlace(storage, key, place, keys());
      return;
    }
    window.history.pushState(null, "");
    savePlace(storage, nav.currentEntry!.key, place, keys());
  }, [ui.selection, canvasId, pagePath]);

  // jumps (slice 47, D-98, A5): the entry a jump leaves keeps its view, the jump's own entry holds its selection and the
  // view it set, pushed even when the selection stays the same
  useEffect(() => {
    const entry = () => {
      const nav = navigationApi();
      const key = nav?.currentEntry?.key;
      if (!nav || !key) return null;
      try {
        return { nav, key, storage: window.sessionStorage };
      } catch {
        return null;
      }
    };
    /** What the entry being left stands for: the selection shown now when it is a place, else the entry's own. */
    const leftSel = (storage: Storage, key: string): unknown => placeOf(canvasId, latest.current.ui.selection)?.sel ?? readPlace(storage, key)?.sel ?? null;
    const recorder: JumpRecorder = {
      jump: (sel, from, to) => {
        const e = entry();
        if (!e) return;
        const keys = () => e.nav.entries().map((x) => x.key);
        savePlace(e.storage, e.key, { canvasId, sel: leftSel(e.storage, e.key), view: from }, keys());
        arrival.current = false;
        window.history.pushState(null, "");
        savePlace(e.storage, e.nav.currentEntry!.key, { canvasId, sel, view: to }, keys());
      },
      leave: (from) => {
        const e = entry();
        if (e) savePlace(e.storage, e.key, { canvasId, sel: leftSel(e.storage, e.key), view: from }, e.nav.entries().map((x) => x.key));
      },
    };
    jumpRecorder.current = recorder;
    return () => {
      if (jumpRecorder.current === recorder) jumpRecorder.current = null;
    };
  }, [canvasId]);

  // applying a place: the entry's own, or nothing for the page's entry; a jump's entry brings its view back
  const apply = useRef((place: Place | null) => {
    const { ui, toast, labelIds } = latest.current;
    const target: Selection = place?.sel as Selection ?? null;
    if (!same(ui.selection, target)) applying.current = true;
    // slice 49 (B9): the details panel's ‹ › history never takes a step from the browser's Back and Forward
    selectionOrigin.fromHistory(target);
    if (!target) {
      if (place?.view) ui.showPlace(null, place.view);
      else ui.select(null);
      return;
    }
    if (target.t === "label" && !labelIds.includes(target.id)) {
      if (ui.selection) applying.current = true;
      ui.select(null);
      toast(GONE.label);
      return;
    }
    const gone = ui.showPlace(target, place?.view);
    if (gone) toast(typeof gone === "string" ? GONE[gone] : gone.text);
  });

  useEffect(() => {
    const onPop = () => {
      const nav = navigationApi();
      const key = nav?.currentEntry?.key;
      if (!nav || !key) return;
      // slice 48 (step 3a): opening or closing the help is no place of the canvas: its selection and view stay
      if (helpHistory.skipKey === key) {
        helpHistory.skipKey = null;
        return;
      }
      let place: Place | null = null;
      try {
        place = readPlace(window.sessionStorage, key);
      } catch {
        // blocked storage: no place
      }
      // another page: the route changes first, the canvas drawn after it applies the place (`traversal.key`)
      if (window.location.pathname !== pagePath || (place && place.canvasId !== canvasId)) return;
      apply.current(place);
    };
    // capture phase, ahead of Next.js's own listener (see `HistoryNav`)
    window.addEventListener("popstate", onPop, true);
    return () => window.removeEventListener("popstate", onPop, true);
  }, [pagePath, canvasId]);

  // arriving by a traversal from another page: once this canvas is ready (its view set, its nodes there), the place of
  // the entry the traversal landed on. Slice 47 (S47-06's race): "ready" is read when the effect runs and again on the
  // store's change, never from this component's render: a page drawn for Back renders while the canvas it replaces still
  // says ready, and applying then (before this canvas registered) lost the place; the frame after the change lets this
  // canvas finish its own effects first.
  useEffect(() => {
    const key = navigationApi()?.currentEntry?.key;
    if (!key || traversal.key !== key) return;
    let frame = 0;
    const run = () => {
      if (!canvasReady.get() || traversal.key !== key) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!canvasReady.get() || traversal.key !== key) return;
        traversal.key = null;
        let place: Place | null = null;
        try {
          place = readPlace(window.sessionStorage, key);
        } catch {
          // blocked storage: no place
        }
        if (place && place.canvasId === canvasId) apply.current(place);
      });
    };
    run();
    const unsubscribe = canvasReady.subscribe(run);
    return () => {
      unsubscribe();
      cancelAnimationFrame(frame);
    };
  }, [canvasId]);

  return null;
}
