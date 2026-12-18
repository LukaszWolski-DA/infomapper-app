"use client";

// «Add the context of {name}» (slice 64, AC-6, AC-7; prototype 21.1 inside 22.1, `CTX`): the lineage (Sources, Targets,
// Source to target, None), how far (One step, The whole chain), related entities and requirements, each adding only what
// it names. A live preview counts what would be added, by group and kind with the first 12 names, and the cards on the
// canvas apart (D-T4); over 30 it warns, over 200 «Add» is disabled with the reason (D-S11). Its answers stay inside it
// (D-107, D-T6): a refusal is drawn under the preview; only an add that took closes it.
//
// The lineage index is built the first time the dialog or a card menu needs it (AD-42's one function, `lineageIndex`),
// never with the page; an option change recomputes the plan only (acceptance doc § 10's bars).

import { useContext, useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { useModules } from "@/app/_components/modules";
import { newCardHeight } from "@/canvas/geometry";
import { CanvasUiCtx, type ContextPlaced } from "@/canvas/context";
import { requirementCardHeightOf } from "@/canvas/requirement-card-data";
import type { Uuid } from "@/domain/ids";
import {
  CONTEXT_FAR,
  CONTEXT_LINEAGE,
  CONTEXT_REQUIREMENTS,
  CONTEXT_TEXTS,
  CONTEXT_WARN_OVER,
  contextAddRefusal,
  contextDefaults,
  contextGroups,
  type ContextCard,
  type ContextOptions,
  type ContextStartKind,
} from "@/domain/model/context";
import type { LineageIndex } from "@/domain/model/lineage";
import type { RequirementIndex } from "@/domain/model/requirement-index";
import { Button } from "@/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/ui/components/dialog";
import { Segmented } from "@/ui/components/segmented";
import { cn } from "@/ui/lib/utils";
import { HelpTerm } from "@/ui/help-term";
import { helpState, subscribeHelp } from "@/ui/help-store";
import type { ModelIndex } from "./model-index";

/** Where the dialog starts: the object's card on this canvas. */
export interface ContextStart {
  cardId: Uuid;
  kind: "entity" | "source_table";
  id: Uuid;
  name: string;
  startKind: ContextStartKind;
}

const NAMES_SHOWN = 12;
const PLURAL: Record<string, string> = { entity: "entities", fact: "facts", dimension: "dimensions", "source table": "source tables" };
const KIND_EDGE: Record<string, string> = {
  entity: "border-l-im-logical",
  fact: "border-l-im-logical",
  dimension: "border-l-im-logical",
  "source table": "border-l-im-physical",
  requirement: "border-l-im-req",
};

export function ContextDialog({
  start,
  ix,
  rx,
  lineageOf,
  onClose,
}: {
  start: ContextStart;
  ix: ModelIndex;
  rx: RequirementIndex;
  /** AD-42's index over `rx`, built on its first call (shared with the card menu's quick items). */
  lineageOf: () => LineageIndex;
  onClose: () => void;
}) {
  const ui = useContext(CanvasUiCtx);
  const modules = useModules();
  const ids = useId();
  // read once when the dialog opens: the index, and what the canvas holds (the dialog is modal: nothing changes it meanwhile)
  const lineage = useMemo(() => lineageOf(), [lineageOf]);
  const here = useMemo(() => ui.contextHere(), [ui]);
  // the help page lies over the app: a modal dialog would keep it from being clicked, so it closes when the help opens
  useEffect(() => subscribeHelp(() => helpState().topic !== null && onClose()), [onClose]);
  const [options, setOptions] = useState<ContextOptions>(() => contextDefaults(start.startKind));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const groups = useMemo(
    () => contextGroups({ start: { kind: start.kind, id: start.id }, lineage, requirements: rx, relationships: ix.model.relationships, onCanvas: here }, options),
    [start.kind, start.id, lineage, rx, ix.model.relationships, here, options],
  );
  const set = (patch: Partial<ContextOptions>) => {
    setError(null);
    setOptions((o) => ({ ...o, ...patch }));
  };

  /** "fact", "dimension" (a module's role, its first word), "entity" or "source table". */
  const kindOf = (c: ContextCard): string => {
    if (c.kind === "source_table") return "source table";
    if (c.kind === "requirement") return "requirement";
    const role = modules.roles[c.id]?.text.split(" · ")[0]?.toLowerCase();
    return role === "fact" || role === "dimension" ? role : "entity";
  };
  const nameOf = (c: ContextCard): string =>
    c.kind === "entity"
      ? (ix.entity.get(c.id)?.name ?? "")
      : c.kind === "source_table"
        ? (ix.table.get(c.id)?.name ?? "")
        : (() => {
            const r = rx.byId.get(c.id);
            return r ? `${r.key} ${r.name}` : "";
          })();
  const countText = (cards: readonly ContextCard[]) => {
    if (cards.length && cards[0]!.kind === "requirement") return `${cards.length} requirement ${cards.length === 1 ? "card" : "cards"}`;
    const by = new Map<string, number>();
    for (const c of cards) by.set(kindOf(c), (by.get(kindOf(c)) ?? 0) + 1);
    return [...by].map(([k, n]) => `${n} ${n === 1 ? k : (PLURAL[k] ?? `${k}s`)}`).join(", ");
  };

  const total = groups?.total ?? 0;
  const refusal = groups ? contextAddRefusal(groups) : null;

  async function add() {
    if (!groups || !total || refusal) return;
    const placed = (c: ContextCard): ContextPlaced =>
      c.kind === "requirement"
        ? { requirementId: c.id, h: requirementCardHeightOf(rx.byId.get(c.id)?.name ?? "") }
        : c.kind === "entity"
          ? { target: { entityId: c.id }, h: newCardHeight((ix.attributesOf.get(c.id) ?? []).length), distance: c.distance }
          : { target: { sourceTableId: c.id }, h: newCardHeight((ix.columnsOf.get(c.id) ?? []).length), distance: c.distance };
    setBusy(true);
    const message = await ui.addContext({
      anchorCardId: start.cardId,
      name: start.name,
      sources: groups.sources.map(placed),
      targets: groups.targets.map(placed),
      related: groups.related.map(placed),
      requirements: groups.requirements.map(placed),
    });
    setBusy(false);
    if (message) setError(message);
    else onClose();
  }

  const row = (label: string, id: string, control: ReactNode) => (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span id={id} className="w-[132px] flex-none text-[12.5px] text-im-ink-2">
        {label}
      </span>
      {control}
    </div>
  );
  const group = (key: keyof typeof CONTEXT_TEXTS.groups, cards: readonly ContextCard[]) =>
    cards.length ? (
      <div className="mb-2" data-testid={`context-group-${key}`} data-count={cards.length}>
        <b className="font-semibold">{CONTEXT_TEXTS.groups[key]}</b> <span className="text-im-ink-3" data-testid="context-group-count">{countText(cards)}</span>
        <div className="mt-1 flex flex-wrap gap-1">
          {cards.slice(0, NAMES_SHOWN).map((c) => (
            <span key={`${c.kind}:${c.id}`} className={cn("rounded-sm border border-l-[3px] border-im-line bg-im-surface px-1.5 py-0.5 text-[12px]", KIND_EDGE[kindOf(c)])} data-testid="context-name">
              {nameOf(c)}
            </span>
          ))}
          {cards.length > NAMES_SHOWN && (
            <span className="rounded-sm border border-im-line px-1.5 py-0.5 text-[12px] text-im-ink-3" data-testid="context-more">
              {CONTEXT_TEXTS.more(cards.length - NAMES_SHOWN)}
            </span>
          )}
        </div>
      </div>
    ) : null;

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="max-w-[640px] gap-0 border-im-line bg-im-surface text-[13px] text-im-ink" data-testid="dialog-add-context">
        <DialogTitle className="flex items-center gap-1 text-base font-semibold" data-testid="context-title">
          {`Add the context of ${start.name}`}
          {/* D-T12: the guide's "?" by the title (registered as "Add the context of " and the object's name) */}
          <HelpTerm term="addContext" label={`Add the context of ${start.name}`} />
        </DialogTitle>
        <DialogDescription className="mt-1.5 text-[12.5px] text-im-ink-3">{CONTEXT_TEXTS.intro}</DialogDescription>
        <div className="mt-3 flex flex-col gap-2.5">
          {row(
            CONTEXT_TEXTS.lineage,
            `${ids}-l`,
            <Segmented
              value={options.lineage}
              options={CONTEXT_LINEAGE.map((v) => [v, CONTEXT_TEXTS.lineageOptions[v]] as const)}
              onChange={(lineage) => set({ lineage })}
              labelledBy={`${ids}-l`}
              testId="seg-context-lineage"
            />,
          )}
          {row(
            CONTEXT_TEXTS.far,
            `${ids}-f`,
            <Segmented
              value={options.far}
              options={CONTEXT_FAR.map((v) => [v, CONTEXT_TEXTS.farOptions[v]] as const)}
              onChange={(far) => set({ far })}
              labelledBy={`${ids}-f`}
              disabled={options.lineage === "none"}
              testId="seg-context-far"
            />,
          )}
          {start.kind === "entity" &&
            row(
              CONTEXT_TEXTS.related,
              `${ids}-r`,
              <Segmented
                value={options.related ? "yes" : "no"}
                options={[
                  ["no", CONTEXT_TEXTS.relatedOptions.no],
                  ["yes", CONTEXT_TEXTS.relatedOptions.yes],
                ]}
                onChange={(v) => set({ related: v === "yes" })}
                labelledBy={`${ids}-r`}
                testId="seg-context-related"
              />,
            )}
          {row(
            CONTEXT_TEXTS.requirements,
            `${ids}-q`,
            <Segmented
              value={options.requirements}
              options={CONTEXT_REQUIREMENTS.map((v) => [v, CONTEXT_TEXTS.requirementsOptions[v]] as const)}
              onChange={(requirements) => set({ requirements })}
              labelledBy={`${ids}-q`}
              testId="seg-context-requirements"
            />,
          )}
        </div>
        <div className="mt-3 border-t border-im-line pt-2.5" data-testid="context-preview" data-total={total} data-here={groups?.here ?? 0}>
          {total ? (
            <p className="mb-2" data-testid="context-adds">
              <b className="font-semibold">{CONTEXT_TEXTS.adds(total, groups!.here).replace(/\.$/, "")}</b>
              {"."}
            </p>
          ) : (
            <p className="mb-2 text-im-ink-3" data-testid="context-adds">
              {CONTEXT_TEXTS.nothing(groups?.here ?? 0)}
            </p>
          )}
          {groups && (
            <>
              {group("sources", groups.sources)}
              {group("targets", groups.targets)}
              {group("related", groups.related)}
              {group("requirements", groups.requirements)}
            </>
          )}
          {total > CONTEXT_WARN_OVER && !refusal && (
            <p className="text-[12.5px] text-im-warn" data-testid="context-warning">
              {CONTEXT_TEXTS.many}
            </p>
          )}
          {refusal && (
            <p className="text-[12.5px] text-im-warn" data-testid="context-refusal">
              {refusal}
            </p>
          )}
          {error && (
            <p className="text-[12.5px] text-im-warn" role="alert" data-testid="context-error">
              {error}
            </p>
          )}
        </div>
        <DialogFooter className="mt-4">
          <Button onClick={onClose} disabled={busy} data-testid="button-context-cancel">
            {CONTEXT_TEXTS.cancel}
          </Button>
          <Button variant="primary" disabled={!total || !!refusal || busy} title={refusal ?? undefined} onClick={() => void add()} data-testid="button-context-add">
            {CONTEXT_TEXTS.add(total)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
