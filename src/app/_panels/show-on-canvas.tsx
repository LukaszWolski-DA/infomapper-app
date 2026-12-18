"use client";

// Navigation to the canvas (slice 47, D-98): "Show on canvas" at the end of an element panel's kind line, and the jump
// the model check lines and the other ends use. On the open canvas the canvas's show function selects, opens, centres
// and flashes the object (`ui.show`); not here, the canvas that shows it best opens (`bestCanvas`: the most of its
// anchors, the open project's tabs first) with an arrival address the same function shows. Every jump is a history
// place with the view it leaves (A5). Not on any canvas: the button is disabled with its reason.

import { useRouter } from "next/navigation";
import { useCallback, useContext, useId } from "react";
import { useModules } from "@/app/_components/modules";
import { extEntities } from "@/compose/checks";
import { CanvasUiCtx, type CardTarget, type ShowTarget } from "@/canvas/context";
import { bestCanvas } from "@/domain/canvas/show";
import type { Uuid } from "@/domain/ids";
import type { CheckRef } from "@/domain/model/checks";
import { CONTEXT_TEXTS } from "@/domain/model/context";
import { Button } from "@/ui/components/button";
import { iconButtonVariants } from "@/ui/components/icon-button";
import { cn } from "@/ui/lib/utils";
import { useToast } from "@/ui/components/toast";
import { usePanel, type CanvasPlace, type PanelContext } from "./inspector";

export const SHOW_TEXTS = {
  label: "Show on canvas",
  here: "Show it on this canvas",
  nowhere: "Not on any canvas.",
  opens: (place: Pick<CanvasPlace, "name" | "switchTo">) => (place.switchTo ? `Opens ${place.name} in ${place.switchTo}` : `Opens ${place.name}`),
  gone: "It is no longer on this canvas.",
};

/** What a model check line shows (slice 47, S47-04). */
export function checkTarget(r: CheckRef): ShowTarget {
  if (r.t === "relationship") return { t: "rel", id: r.id };
  if (r.t === "ext") return { t: "ext", kind: r.kind, id: r.id };
  return { t: r.t, id: r.id };
}

/** The address part an arrival shows an object by (the arrivals the canvas page knows, slice 47). */
export function showQuery(target: ShowTarget): string {
  switch (target.t) {
    case "entity":
      return `card=entity:${target.id}`;
    case "table":
      return `card=source:${target.id}`;
    case "attribute":
    case "column":
      return `row=${target.id}`;
    case "map":
      return `map=${target.id}`;
    case "rel":
      return `rel=${target.id}`;
    case "ext":
      return `ext=${encodeURIComponent(`${target.kind}:${target.id}`)}`;
    case "req":
      return `req=${target.id}`;
  }
}

/**
 * The elements whose cards show an object (`canvasesOf`'s keys): an entity's or a table's own card; an attribute's
 * entity, a column's table; a mapping's target entity and input tables; a relationship's two entities; a module's
 * object's entities; a requirement's card and its scope's entities and tables (slice 4b-2's item 23).
 */
export function showAnchors(target: ShowTarget, p: Pick<PanelContext, "ix" | "rx">, extEnds: (kind: string, id: Uuid) => Uuid[] | null): Uuid[] {
  const { ix } = p;
  const model = ix.model;
  switch (target.t) {
    case "entity":
    case "table":
      return [target.id];
    case "attribute":
      return [ix.attribute.get(target.id)?.entity_id].filter((x): x is Uuid => !!x);
    case "column":
      return [ix.column.get(target.id)?.source_table_id].filter((x): x is Uuid => !!x);
    case "map": {
      const m = model.mappings.find((x) => x.id === target.id);
      if (!m) return [];
      const columns = new Set(model.mappingInputs.filter((i) => i.mapping_id === m.id && i.deleted_at === null).map((i) => i.source_column_id));
      const tables = model.sourceColumns.filter((c) => columns.has(c.id)).map((c) => c.source_table_id);
      return [ix.attribute.get(m.attribute_id)?.entity_id, ...tables].filter((x): x is Uuid => !!x);
    }
    case "rel": {
      const r = model.relationships.find((x) => x.id === target.id);
      return r ? [r.from_entity_id, r.to_entity_id] : [];
    }
    case "ext":
      return extEnds(target.kind, target.id) ?? [];
    case "req": {
      if (!p.rx.byId.has(target.id)) return [];
      const scope = p.rx.scope(target.id);
      return [target.id, ...scope.entities, ...scope.tables];
    }
  }
}

/** Where a jump to an object goes: this canvas, another canvas, or nowhere. */
export function useShowJump() {
  const p = usePanel();
  const ui = useContext(CanvasUiCtx);
  const router = useRouter();
  const toast = useToast();
  const modules = useModules();
  const extEnds = useCallback((kind: string, id: Uuid) => extEntities(modules, p.ix.model, kind, id), [modules, p.ix.model]);
  /** The canvas that shows it best, or null. */
  const whereOf = useCallback(
    (target: ShowTarget): CanvasPlace | null => {
      const best = bestCanvas(showAnchors(target, p, extEnds), p.canvasesOf, p.places, p.canvasId);
      return best ? (p.places.find((c) => c.id === best) ?? null) : null;
    },
    [p, extEnds],
  );
  /** Shows the object: here by the canvas, else on the canvas that shows it best. False: on no canvas. */
  const jump = useCallback(
    (target: ShowTarget): boolean => {
      const place = whereOf(target);
      if (!place) return false;
      if (place.id === p.canvasId) {
        if (!ui.show(target, { jump: true })) toast(SHOW_TEXTS.gone);
        return true;
      }
      ui.leaveForJump();
      if (place.switchTo) toast(`Switched to the project ${place.switchTo}.`);
      router.push(`${place.href}?${showQuery(target)}`);
      return true;
    },
    [whereOf, p.canvasId, ui, toast, router],
  );
  return { whereOf, jump };
}

/** "Show on canvas" at the right end of a panel's kind line (slice 47, S47-01, S47-02). */
export function ShowOnCanvas({ target }: { target: ShowTarget }) {
  const p = usePanel();
  const { whereOf, jump } = useShowJump();
  const reasonId = useId();
  const place = whereOf(target);
  const title = !place ? SHOW_TEXTS.nowhere : place.id === p.canvasId ? SHOW_TEXTS.here : SHOW_TEXTS.opens(place);
  return (
    <>
      <Button
        variant="quiet"
        size="sm"
        className="-my-1.5 flex-none px-2"
        disabled={!place}
        title={title}
        aria-describedby={place ? undefined : reasonId}
        onClick={() => jump(target)}
        data-testid="button-show-on-canvas"
        data-opens={place && place.id !== p.canvasId ? place.id : undefined}
      >
        <svg viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current stroke-[1.5]" aria-hidden>
          <circle cx="8" cy="8" r="4.5" />
          <path d="M8 1v3M8 12v3M1 8h3M12 8h3" />
        </svg>
        {SHOW_TEXTS.label}
      </Button>
      {!place && (
        <span id={reasonId} className="sr-only">
          {SHOW_TEXTS.nowhere}
        </span>
      )}
    </>
  );
}

/**
 * «Add context…» after «Show on canvas» in the entity and the source table panel (slice 64, D-S7): for editors and not on
 * a live canvas (as the card menu's item); disabled with «Place it on this canvas first.» without a card here.
 */
export function AddContextButton({ targetId }: { targetId: Uuid }) {
  const p = usePanel();
  const reasonId = useId();
  if (!p.contextOffered) return null;
  const here = !!p.cardOf(targetId);
  return (
    <>
      <Button
        variant="quiet"
        size="sm"
        className="-my-1.5 flex-none px-2"
        disabled={!here}
        title={here ? undefined : CONTEXT_TEXTS.notHere}
        aria-describedby={here ? undefined : reasonId}
        onClick={() => p.addContextFor(targetId)}
        data-testid="button-add-context"
      >
        {CONTEXT_TEXTS.item}
      </Button>
      {!here && (
        <span id={reasonId} className="sr-only">
          {CONTEXT_TEXTS.notHere}
        </span>
      )}
    </>
  );
}

/** A card the other end needs: an entity or a table, with its rows for the card's size. */
export interface EndCard {
  id: Uuid;
  target: CardTarget;
  rows: number;
}

/**
 * The other end of a feed, a mapping or a dimensional mapping (slice 47, S47-05, A4): its cards placed beside the
 * selected card (`placeBeside`, on the side "Feeding sources" uses: sources left, entities right; one undo step), or
 * shown when they are all on the canvas already; readers and reviewers get the card shown when it is here and its panel
 * otherwise. `kind`: what a click does now, for the tooltip and the tests.
 */
export interface OtherEnd {
  kind: "show" | "place" | "open";
  title: string;
  run: () => void;
}

export function useOtherEnd(): (o: { ends: readonly EndCard[]; anchor: Uuid | null; side: "left" | "right"; show: ShowTarget; open: () => void }) => OtherEnd {
  const p = usePanel();
  const ui = useContext(CanvasUiCtx);
  const { jump } = useShowJump();
  return useCallback(
    (o: { ends: readonly EndCard[]; anchor: Uuid | null; side: "left" | "right"; show: ShowTarget; open: () => void }) => {
      const missing = o.ends.filter((e) => !p.cardOf(e.id));
      if (!missing.length) return { kind: "show" as const, title: OTHER_END_TEXTS.show, run: (): void => void jump(o.show) };
      if (!p.editable) return { kind: "open" as const, title: OTHER_END_TEXTS.open, run: o.open };
      return {
        kind: "place" as const,
        title: o.anchor ? OTHER_END_TEXTS.placeBeside : OTHER_END_TEXTS.place,
        run: () => {
          if (o.anchor) ui.placeBeside(missing, o.anchor, o.side);
          else for (const m of missing) void ui.place(m.target, m.rows);
        },
      };
    },
    [p, ui, jump],
  );
}

export const OTHER_END_TEXTS = {
  show: "On this canvas. Click to show it.",
  placeBeside: "Click to place it next to this card.",
  place: "Click to place it on this canvas.",
  open: "Not on this canvas. Click to open its panel.",
};

/** The icon at a row's end that places or shows the other end (slice 47, A4); the row's own click stays. */
export function OtherEndButton({ end }: { end: OtherEnd }) {
  return (
    <button
      type="button"
      className={cn(iconButtonVariants({ size: "xs" }), "flex-none text-im-ink-3 enabled:hover:bg-im-surface enabled:hover:text-im-ink")}
      // named by what it does, not by the row's object: the row's own button keeps that name (S7B-04 finds it by it)
      aria-label={end.title}
      title={end.title}
      onClick={end.run}
      data-testid="button-other-end"
      data-end={end.kind}
    >
      {end.kind === "show" ? (
        <svg viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current stroke-[1.5]" aria-hidden>
          <circle cx="8" cy="8" r="4.5" />
          <path d="M8 1v3M8 12v3M1 8h3M12 8h3" />
        </svg>
      ) : (
        <svg viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current stroke-[1.5]" aria-hidden>
          <rect x="2.5" y="4" width="11" height="8" rx="1.5" />
          <path d="M2.5 6.5h11" />
        </svg>
      )}
    </button>
  );
}

/** The tables of some columns as the other end's cards, once each, in the columns' order. */
export function tableEnds(ix: PanelContext["ix"], columnIds: readonly Uuid[]): EndCard[] {
  const tables = [...new Set(columnIds.map((c) => ix.column.get(c)?.source_table_id).filter((t): t is Uuid => !!t))];
  return tables.map((id) => ({ id, target: { sourceTableId: id }, rows: (ix.columnsOf.get(id) ?? []).length }));
}

/** Entities as the other end's cards, once each. */
export function entityEnds(ix: PanelContext["ix"], entityIds: readonly (Uuid | undefined)[]): EndCard[] {
  return [...new Set(entityIds.filter((e): e is Uuid => !!e))].map((id) => ({ id, target: { entityId: id }, rows: (ix.attributesOf.get(id) ?? []).length }));
}
