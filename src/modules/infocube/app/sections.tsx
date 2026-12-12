"use client";

// InfoCube's sections in InfoMapper's panels (slice 15b, B-4, B-5 with R-4, R-1 to R-6; prototype `cubeEntitySection`,
// `cubeMeasureSection`, `relKeySection`): a fact's grain, measures, dimensions (one row per relationship, with Add key)
// and hints; a dimension's SCD type and "Used by"; a fact's attribute's "Carries" and Measure; a fact – dimension
// relationship's key. InfoMapper's panels render them through the composition root (`src/compose/panels.ts`) and never
// name them. Everything is derived in the browser from the model and InfoCube's rows of the page (`ModuleView.data`);
// every write is a module command on the save chain (slice 9, 10a): grain, SCD and additivity with their row checked,
// a measure turned on with its attribute held, a key's link and Add key with the rows they write held. Slice 22 (D-77;
// prototype `unkSection`): a dimension's unknown member, its flag and one value per attribute, each saved with its
// attribute held and the row the page knows checked; a fact's Dimensions say "no match → {key value}" on a row's second line.

import { useCallback, useContext, useEffect, useMemo, useRef } from "react";
import { useAction } from "@/app/_components/use-action";
import { useModules } from "@/app/_components/modules";
import { Field, fieldKey, Flag, Fold, Hint, Li, Note, Seg, TextField, useChoice } from "@/app/_panels/fields";
import { buttonVariants } from "@/ui/components/button";
import { usePanel } from "@/app/_panels/inspector";
import { CanvasUiCtx } from "@/canvas/context";
import type { Uuid } from "@/domain/ids";
import type { Attribute, Entity, Relationship } from "@/domain/types";
import { useToast } from "@/ui/components/toast";
import { asRole, cubeIndex, dimensionAs, factEnds, factHints, NO_HINTS, roleAt, typeWord, usedBy, type CubeIndex, type Hint as CubeHint } from "../domain/keys";
import { baseChoices } from "../domain/aggregates";
import type { CubeAttribute, CubeEntity, CubeKey, CubeMeasure, DimKind, FactType, History } from "../domain/types";
import { UNKNOWN_TEXTS, unknownDefault, unknownFit, unknownValueOf } from "../domain/unknown-member";
import { DIM_KIND_NAMES, FACT_TYPE_NAMES, type CubePageRows } from "../domain/view";
import { addKeyAction, linkKeyAction, setMeasureAction, setUnknownValueAction, updateCubeEntityAction, updateMeasureAction } from "./actions";
import { Select } from "@/ui/components/select";
import { linkChipVariants } from "@/ui/components/chip";
import { HelpTerm } from "@/ui/help-term";

export const ADDITIVITY_LABEL = { additive: "Additive", semi: "Semi-additive", non: "Non-additive" } as const;
export const ADDITIVITY_MARK = { additive: "Σ", semi: "Σ~", non: "∅Σ" } as const;
const ADDITIVITY_OPTIONS = [
  ["additive", ADDITIVITY_LABEL.additive],
  ["semi", ADDITIVITY_LABEL.semi],
  ["non", ADDITIVITY_LABEL.non],
] as const;
// slice 19 (D-74, prototype cubeEntitySection): the history in two rows, each value with its sentence
const HISTORY_OPTIONS = [
  ["keep", "0 · keep"],
  ["overwrite", "1 · overwrite"],
  ["history", "2 · history"],
  ["snapshot", "Snapshot"],
] as const;
export const HISTORY_SENTENCE: Record<History, string> = {
  keep: "SCD 0: values never change once loaded.",
  overwrite: "SCD 1: a change overwrites the old value; no history.",
  history: "SCD 2: a change adds a new version; the old one stays with its validity.",
  snapshot:
    "Snapshot: each snapshot keeps the whole dimension as it was on that date (in Data Vault, usually from a PIT table); a row is the business key and the snapshot date. Facts join it by the snapshot date.",
};
export const SCD_TECHNICAL = "Technical columns (valid from, valid to, current, snapshot date) are a physical matter and are not modelled here.";

// slice 19 (D-74, prototype FTYPE_D, DKIND_D): a fact's type and a dimension's kind
const FACT_TYPE_OPTIONS = [
  ["transaction", "Transaction"],
  ["periodic", "Periodic"],
  ["accumulating", "Accumulating"],
] as const;
export const FACT_TYPE_SENTENCE: Record<FactType, string> = {
  transaction: "One row per event or business transaction, written once.",
  periodic: "One row per period and its dimensions (e.g. a month-end balance), whether or not anything happened.",
  accumulating: "One row per process instance (e.g. an order), updated as it passes its milestones; usually several dates.",
};
export const FACTLESS_SENTENCE = {
  on: "It records that something happened, or could happen, with no amounts: counting its rows is its measure.",
  off: "Turn on when the fact deliberately has no measures (an event or a coverage).",
} as const;
const DIM_KIND_OPTIONS = [
  ["standard", DIM_KIND_NAMES.standard],
  ["junk", DIM_KIND_NAMES.junk],
] as const;
export const DIM_KIND_SENTENCE: Record<DimKind, string> = {
  standard: "A dimension of one business object or topic.",
  junk: "Low-cardinality flags and indicators gathered in one dimension instead of many small ones on the fact.",
};
export const OUTRIGGER_SENTENCE = "A dimension referenced by another dimension, not by a fact. It follows from the relationship.";
export const NOT_AN_AGGREGATE = "Not an aggregate";
/** The factless switch's label, also its "?" (slice 53, D-G7). */
export const FACTLESS_LABEL = "Factless fact";
const sentenceClass = "mt-1.5 text-[12px] text-im-ink-3";
const NUMERIC = new Set<Attribute["data_type"]>(["integer", "decimal"]);

const NO_ROWS: CubePageRows = { cubeEntities: [], cubeMeasures: [], cubeKeys: [], cubeMappings: [], cubeMappingInputs: [], cubeAttributes: [] };

/**
 * The index of the model and InfoCube's rows on this page, once per data version. The page's rows come without
 * `created_*` and `updated_*` (O8): the reads here never touch them.
 */
function useCube(): CubeIndex {
  const p = usePanel();
  const rows = (useModules().data.infocube as CubePageRows | undefined) ?? NO_ROWS;
  const { entities, attributes, relationships } = p.ix.model;
  return useMemo(
    () =>
      cubeIndex({
        entities,
        attributes,
        relationships,
        cubeEntities: rows.cubeEntities as CubeEntity[],
        cubeMeasures: rows.cubeMeasures as CubeMeasure[],
        cubeKeys: rows.cubeKeys as CubeKey[],
        cubeAttributes: rows.cubeAttributes as CubeAttribute[],
      }),
    [entities, attributes, relationships, rows],
  );
}

/** Add key (R-3): the new attribute, the fact's order and the link in one undo step, the rows it writes held. */
function useAddKey(cube: CubeIndex) {
  const p = usePanel();
  const { saveRows } = useAction();
  return (relationshipId: Uuid, factId: Uuid) => {
    const currentKeyId = cube.linkOfRelationship(relationshipId)?.id ?? null;
    const rows = [{ id: relationshipId }, ...cube.attributesOf(factId).map((a) => ({ id: a.id }))];
    return saveRows(rows, () => addKeyAction(p.workspaceId, { relationshipId, currentKeyId }), (v) => v.toast, { undoable: true });
  };
}

/** A dimension's key in a fact's Dimensions list; slice 19: "· snapshot" after a snapshot dimension's (`snapshotOf`: its name). */
const keyMeta = (key: Attribute | null, snapshotOf: string | null = null) => (
  <>
    {key ? <span>key {key.name}</span> : <span className="text-im-warn">no key</span>}
    {snapshotOf && (
      <>
        {" · "}
        <span title={`${snapshotOf} is a snapshot dimension: the fact joins it by the snapshot date`} data-testid="mark-cube-snapshot">
          snapshot
        </span>
      </>
    )}
  </>
);

const focusGrain = () => {
  const el = document.getElementById("f-grain");
  el?.scrollIntoView({ block: "nearest" });
  el?.focus();
};

// ---- the entity panel: a fact's or a dimension's section ----

export function CubeEntitySection({ entity }: { entity: Entity }) {
  const cube = useCube();
  const row = cube.cubeOf(entity.id);
  if (!row) return null;
  return row.role === "fact" ? <FactSection entity={entity} row={row} cube={cube} /> : <DimensionSection entity={entity} row={row} cube={cube} />;
}

function FactSection({ entity, row, cube }: { entity: Entity; row: CubeEntity; cube: CubeIndex }) {
  const p = usePanel();
  const ui = useContext(CanvasUiCtx);
  const { saveRow } = useAction();
  const addKey = useAddKey(cube);
  const measures = cube.attributesOf(entity.id).flatMap((a) => {
    const m = cube.measureOf(a.id);
    return m ? [{ a, m }] : [];
  });
  const keys = cube.factKeys(entity.id);
  const hints = factHints(cube, entity.id);
  const go = (h: CubeHint) => {
    const to = h.go;
    if (to.t === "grain") focusGrain();
    else if (to.t === "entity") p.goEntity(to.id);
    else if (to.t === "attribute") p.goAttribute(to.id);
    else ui.select({ t: "rel", id: to.id });
  };
  // slice 19 (D-74): the type, factless and the base, each saved on the chain with the row checked
  const save = (change: Omit<Parameters<typeof updateCubeEntityAction>[1], "cubeEntityId" | "expectedVersion">) =>
    saveRow(row, (v) => updateCubeEntityAction(p.workspaceId, { cubeEntityId: row.id, expectedVersion: v, ...change }));
  const type = useChoice<FactType>(row.fact_type ?? "transaction", (factType) => save({ factType }), row.version);
  const factless = useChoice<boolean>(!!row.is_factless, (isFactless) => save({ isFactless }), row.version);
  const aggregates = cube.aggregates();
  const base = aggregates.baseOf(entity.id);
  const baseChoice = useChoice<string>(base ?? "", (id) => save({ baseFactEntityId: id || null }), row.version);
  const choices = baseChoices(aggregates, entity.id, p.ix.model.entities.map((e) => e.id), (id) => cube.roleOf(id) === "fact");
  const aggregatedBy = aggregates.aggregatesOf(entity.id);
  const snapshotDimension = (id: Uuid) => cube.cubeOf(id)?.history === "snapshot";
  // slice 22: the dimension's unknown member's key value: its first primary key's (as Add key uses the first), stored or default
  const noMatch = (k: { dimensionId: Uuid; pk: Attribute | null }) =>
    k.pk && cube.unknownOn(k.dimensionId) ? { value: unknownValueOf(cube, k.pk) } : null;
  return (
    <Fold title="Fact" testId="section-cube-fact">
      <div className="rounded-lg border border-im-line px-3 pb-3 pt-0.5">
        <Field label="Fact type" help="factType">
          <Seg key={fieldKey(row.id, "fact_type")} value={type.value} options={FACT_TYPE_OPTIONS} disabled={!p.editable} onChange={(v) => type.choose(v)} testId="seg-cube-fact-type" />
          <p className={sentenceClass} data-testid="text-cube-fact-type">
            <b className="font-semibold">{FACT_TYPE_NAMES[type.value]}.</b> {FACT_TYPE_SENTENCE[type.value]}
          </p>
        </Field>
        <div className="mt-3">
          {/* slice 53 (D-G7, D-T4): the "?" right after the toggle, beside its group, as Unknown member's (slice 48): the
              group holds the toggle alone, so the toggle is the only button named "Factless fact" in it */}
          <div className="flex items-center gap-0.5">
            <div className="flex flex-wrap gap-1.5" data-testid="field-cube-factless">
              <Flag on={factless.value} label={FACTLESS_LABEL} disabled={!p.editable} onToggle={() => factless.choose(!factless.value)} />
            </div>
            <HelpTerm term="factless" label={FACTLESS_LABEL} />
          </div>
          <p className={sentenceClass} data-testid="text-cube-factless">
            {factless.value ? FACTLESS_SENTENCE.on : FACTLESS_SENTENCE.off}
          </p>
        </div>
        <Field label="Aggregate of" htmlFor="f-base" help="aggregateOf">
          <Select
            id="f-base"
            value={baseChoice.value}
            disabled={!p.editable}
            onValueChange={(v) => baseChoice.choose(v)}
            data-testid="select-cube-base"
            options={[
              { value: "", label: NOT_AN_AGGREGATE },
              // a base no longer offered (made meanwhile) still shows as chosen
              ...[...(base && !choices.includes(base) ? [base] : []), ...choices].map((id) => ({ value: id, label: cube.nameOf(id) })),
            ]}
          />
          {base && (
            <p className={sentenceClass} data-testid="text-cube-base">
              It summarises{" "}
              <button type="button" className={linkChipVariants({ tone: "neutral" })} onClick={() => p.goEntity(base)} data-testid="link-cube-base">
                {cube.nameOf(base)}
              </button>{" "}
              at a coarser grain: its dimensions should be {cube.nameOf(base)}&apos;s or fewer.
            </p>
          )}
        </Field>
        {aggregatedBy.length > 0 && (
          <Field label="Aggregated by">
            <div data-testid="list-cube-aggregated-by">
              {aggregatedBy.map((id) => (
                <Li key={id} onClick={() => p.goEntity(id)} meta={cube.cubeOf(id)?.grain?.trim() || "no grain"} testId="item-cube-aggregated-by">
                  {cube.nameOf(id)}
                </Li>
              ))}
            </div>
          </Field>
        )}
        <Field label="Grain" htmlFor="f-grain" help="grain">
          <TextField
            key={fieldKey(row.id, "grain")}
            version={row.version}
            id="f-grain"
            value={row.grain ?? ""}
            readOnly={!p.editable}
            placeholder="One row per … e.g. one order line"
            onSave={(grain) => saveRow(row, (v) => updateCubeEntityAction(p.workspaceId, { cubeEntityId: row.id, expectedVersion: v, grain }))}
            keep={{ key: fieldKey(row.id, "grain"), field: "Grain", object: entity.name }}
            testId="input-cube-grain"
          />
        </Field>
        <Field label="Measures">
          {measures.length ? (
            <div data-testid="list-cube-measures">
              {measures.map(({ a, m }) => (
                <Li key={a.id} onClick={() => p.goAttribute(a.id)} meta={`${ADDITIVITY_MARK[m.additivity]} ${ADDITIVITY_LABEL[m.additivity]}${m.semi_note ? `, ${m.semi_note}` : ""}`} testId="item-cube-measure">
                  {a.name}
                </Li>
              ))}
            </div>
          ) : (
            <Hint>{factless.value ? "None: a factless fact. Count its rows." : "None yet. Open a numeric attribute and turn on Measure."}</Hint>
          )}
        </Field>
        <Field label="Dimensions">
          {keys.length ? (
            <div data-testid="list-cube-dimensions">
              {keys.map((k) => (
                <div key={k.relationshipId} className="flex items-center gap-2" data-testid="item-cube-dimension" data-relationship={k.relationshipId}>
                  <div className="min-w-0 flex-1">
                    <Li onClick={() => ui.select({ t: "rel", id: k.relationshipId })} meta={keyMeta(k.key, snapshotDimension(k.dimensionId) ? cube.nameOf(k.dimensionId) : null)}>
                      {dimensionAs(cube, k)}
                    </Li>
                    {/* slice 22 (Łukasz's review of step 3): the unknown member's key value on the row's second line, so
                        the dimension's name and its key stay whole on the first; this row only, the shared row unchanged */}
                    {k.key && noMatch(k) && (
                      <div
                        className="-mt-1 truncate px-2 pb-1 text-right text-small text-im-ink-3"
                        title={UNKNOWN_TEXTS.noMatchTitle(k.key.name, cube.nameOf(k.dimensionId))}
                        data-testid="mark-cube-no-match"
                      >
                        {UNKNOWN_TEXTS.noMatch(noMatch(k)!.value)}
                      </div>
                    )}
                  </div>
                  {!k.key && p.editable && (
                    <button
                      type="button"
                      className={`${buttonVariants({ size: "sm" })} disabled:opacity-50`}
                      disabled={!k.pk}
                      title={k.pk ? undefined : `${cube.nameOf(k.dimensionId)} has no primary key yet.`}
                      onClick={() => void addKey(k.relationshipId, entity.id)}
                      data-testid="button-cube-add-key"
                    >
                      Add key
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <Hint>None yet. Draw a relationship to a dimension.</Hint>
          )}
        </Field>
        <Field label="Hints">
          <div className="flex flex-col gap-1" data-testid="list-cube-hints">
            {hints.length ? (
              hints.map((h, i) => (
                <button
                  type="button"
                  key={`${i}:${h.text}`}
                  className="rounded-md bg-im-warn-soft px-2 py-1 text-left text-small text-im-ink shadow-[inset_2px_0_0_var(--im-warn)] hover:bg-im-hover"
                  onClick={() => go(h)}
                  data-testid="item-cube-hint"
                >
                  {h.text}
                </button>
              ))
            ) : (
              <span className="text-[12px] text-im-ink-2" data-testid="text-cube-hints-ok">
                {NO_HINTS}
              </span>
            )}
          </div>
        </Field>
      </div>
    </Fold>
  );
}

function DimensionSection({ entity, row, cube }: { entity: Entity; row: CubeEntity; cube: CubeIndex }) {
  const p = usePanel();
  const { saveRow } = useAction();
  const save = (change: Omit<Parameters<typeof updateCubeEntityAction>[1], "cubeEntityId" | "expectedVersion">) =>
    saveRow(row, (version) => updateCubeEntityAction(p.workspaceId, { cubeEntityId: row.id, expectedVersion: version, ...change }));
  const kind = useChoice<DimKind>(row.dim_kind ?? "standard", (dimKind) => save({ dimKind }), row.version);
  const choice = useChoice<History>(row.history ?? "overwrite", (history) => save({ history }), row.version);
  const users = usedBy(cube, entity.id, p.ix.model.relationships);
  const outOf = cube.outriggers().outOf(entity.id);
  const outs = cube.outriggers().outs(entity.id);
  // the prototype focuses an empty period when Snapshot is chosen; the field mounts with the choice
  const focusPeriod = useRef(false);
  const chooseHistory = (v: History) => {
    focusPeriod.current = v === "snapshot" && !row.snapshot_period;
    choice.choose(v);
  };
  const periodRef = useCallback((el: HTMLInputElement | null) => {
    if (el && focusPeriod.current) {
      focusPeriod.current = false;
      el.focus();
    }
  }, []);
  return (
    <Fold title="Dimension" testId="section-cube-dimension">
      <div className="rounded-lg border border-im-line px-3 pb-3 pt-0.5">
        <Field label="Kind" help="dimKind">
          <Seg key={fieldKey(row.id, "dim_kind")} value={kind.value} options={DIM_KIND_OPTIONS} disabled={!p.editable} onChange={(v) => kind.choose(v)} testId="seg-cube-kind-dim" />
          <p className={sentenceClass} data-testid="text-cube-dim-kind">
            {DIM_KIND_SENTENCE[kind.value]}
          </p>
        </Field>
        {outOf.length > 0 && (
          <Field label="Outrigger of">
            <div data-testid="list-cube-outrigger-of">
              {outOf.map((id) => (
                <Li key={id} onClick={() => p.goEntity(id)} meta="from the relationship" testId="item-cube-outrigger-of">
                  {cube.nameOf(id)}
                </Li>
              ))}
            </div>
            <p className={sentenceClass}>{OUTRIGGER_SENTENCE}</p>
          </Field>
        )}
        {outs.length > 0 && (
          <Field label="Outriggers">
            <div data-testid="list-cube-outriggers">
              {outs.map((id) => (
                <Li key={id} onClick={() => p.goEntity(id)} meta="outrigger" testId="item-cube-outrigger">
                  {cube.nameOf(id)}
                </Li>
              ))}
            </div>
          </Field>
        )}
        <Field label="History" help="history">
          <Seg key={fieldKey(row.id, "scd")} value={choice.value} options={HISTORY_OPTIONS} columns={2} disabled={!p.editable} onChange={chooseHistory} testId="seg-cube-scd" />
          <p className={sentenceClass} data-testid="text-cube-scd">
            {HISTORY_SENTENCE[choice.value]} {SCD_TECHNICAL}
          </p>
        </Field>
        {choice.value === "snapshot" && (
          <Field label="Snapshot period" htmlFor="f-snap">
            <TextField
              key={fieldKey(row.id, "snapshot_period")}
              version={row.version}
              id="f-snap"
              value={row.snapshot_period ?? ""}
              readOnly={!p.editable}
              placeholder="e.g. Month-end, Daily"
              inputRef={periodRef}
              onSave={(snapshotPeriod) => save({ snapshotPeriod })}
              keep={{ key: fieldKey(row.id, "snapshot_period"), field: "Snapshot period", object: entity.name }}
              testId="input-cube-snapshot-period"
            />
          </Field>
        )}
        <UnknownMember entity={entity} row={row} cube={cube} save={save} />
        <Field label="Used by">
          {users.length ? (
            <div data-testid="list-cube-used-by">
              {users.map((k) => (
                <Li key={k.relationshipId} onClick={() => p.goEntity(k.factId)} meta={keyMeta(k.key)} testId="item-cube-used-by">
                  {`${cube.nameOf(k.factId)}${asRole(k.role)}`}
                </Li>
              ))}
            </div>
          ) : outOf.length ? (
            <Hint>{`No fact uses it directly; it is reached through ${outOf.map((id) => cube.nameOf(id)).join(", ")}.`}</Hint>
          ) : (
            <Hint>No fact uses it yet.</Hint>
          )}
        </Field>
      </div>
    </Fold>
  );
}

// ---- slice 22: a dimension's unknown member ----

type Known = { id: string; version: number } | null;
/**
 * The newest row an answer gave per attribute, with the page's row when it came (acceptance F3): a save sent before the
 * fresh page arrives sends the answer's row; once the page shows another row than it did then, the page's is newer.
 */
const answered = new Map<Uuid, { row: Known; page: string }>();
const keyOfRow = (row: Known | undefined) => (row ? `${row.id}:${row.version}` : "");

function UnknownMember({
  entity,
  row,
  cube,
  save,
}: {
  entity: Entity;
  row: CubeEntity;
  cube: CubeIndex;
  save: (change: { hasUnknownMember: boolean }) => ReturnType<ReturnType<typeof useAction>["saveRow"]>;
}) {
  const p = usePanel();
  const { saveRows } = useAction();
  const flag = useChoice<boolean>(row.has_unknown_member !== false, (hasUnknownMember) => save({ hasUnknownMember }), row.version);
  const attributes = cube.attributesOf(entity.id);
  // the rows as the page shows them now, for a save sent later than it was started
  const shown = useRef<(attributeId: Uuid) => Known>(() => null);
  useEffect(() => {
    shown.current = (attributeId) => {
      const r = cube.unknownOf(attributeId);
      return r ? { id: r.id, version: r.version } : null;
    };
  }, [cube]);

  /** Sets or clears an attribute's value: its saves one at a time (the attribute held), each with the newest row known. */
  const saveValue = (a: Attribute, value: string) =>
    saveRows([{ id: a.id }], async () => {
      const page = shown.current(a.id);
      const last = answered.get(a.id);
      const current = last && last.page === keyOfRow(page) ? last.row : page;
      const result = await setUnknownValueAction(p.workspaceId, { attributeId: a.id, value, current });
      if (result.ok) answered.set(a.id, { row: result.value.row, page: keyOfRow(shown.current(a.id)) });
      else answered.delete(a.id);
      return result;
    });

  return (
    <div className="mt-3" data-testid="field-cube-unknown">
      {/* slice 48 (Łukasz's answer 2): the "?" right after the toggle, beside its group (the group holds the toggle alone) */}
      <div className="flex items-center gap-0.5">
        <div className="flex flex-wrap gap-1.5" data-testid="flag-cube-unknown">
          <Flag on={flag.value} label={UNKNOWN_TEXTS.flag} disabled={!p.editable} onToggle={() => flag.choose(!flag.value)} />
        </div>
        <HelpTerm term="unknownMember" label={UNKNOWN_TEXTS.flag} />
      </div>
      <p className={sentenceClass} data-testid="text-cube-unknown">
        {flag.value ? UNKNOWN_TEXTS.on : UNKNOWN_TEXTS.off}
      </p>
      {flag.value &&
        (attributes.length ? (
          <div className="mt-1.5 grid gap-1" data-testid="list-cube-unknown">
            {attributes.map((a) => {
              const stored = cube.unknownOf(a.id)?.unknown_value ?? "";
              const bad = stored ? unknownFit(stored, a) : null;
              const id = `f-uv-${a.id}`;
              return (
                <div key={a.id} data-testid="item-cube-unknown" data-attribute={a.id}>
                  <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-2">
                    <label htmlFor={id} className="flex min-w-0 flex-col">
                      <span className="truncate" title={a.name}>
                        {a.name}
                      </span>
                      <span className="text-small text-im-ink-3">
                        {typeWord(a)}
                        {a.is_primary_key ? " · PK" : ""}
                      </span>
                    </label>
                    <div className="min-w-0">
                      <TextField
                        key={fieldKey(a.id, "unknown_value")}
                        // the value's row comes and goes with the value, and its answer is that row: no version to follow
                        version={null}
                        id={id}
                        value={stored}
                        readOnly={!p.editable}
                        placeholder={unknownDefault(a) || UNKNOWN_TEXTS.emptyDefault}
                        invalid={bad}
                        onSave={(value) => saveValue(a, value)}
                        keep={{ key: fieldKey(a.id, "unknown_value"), field: UNKNOWN_TEXTS.field, object: `${entity.name}.${a.name}` }}
                        testId="input-cube-unknown"
                      />
                    </div>
                  </div>
                  {bad && (
                    <p className="mb-0.5 text-small text-im-warn" data-testid="text-cube-unknown-bad">
                      {bad}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-1.5" data-testid="text-cube-unknown-none">
            {UNKNOWN_TEXTS.noAttributes}
          </p>
        ))}
    </div>
  );
}

// ---- the attribute panel: a fact's attribute's "Carries" and Measure ----

export function CubeAttributeSection({ attribute: a }: { attribute: Attribute }) {
  const cube = useCube();
  if (cube.roleOf(a.entity_id) !== "fact") return null;
  return <FactAttributeSection a={a} cube={cube} />;
}

function FactAttributeSection({ a, cube }: { a: Attribute; cube: CubeIndex }) {
  const p = usePanel();
  const ui = useContext(CanvasUiCtx);
  const toast = useToast();
  const { saveRow, saveRows } = useAction();
  const m = cube.measureOf(a.id);
  const carried = cube.carriedBy(a.id);
  const ends = carried ? factEnds(carried, cube.roleOf) : null;

  async function toggle() {
    if (m) return saveRow(m, (v) => setMeasureAction(p.workspaceId, { on: false, attributeId: a.id, measureId: m.id, expectedVersion: v }), undefined, { deletes: true });
    const result = await saveRows([{ id: a.id }], () => setMeasureAction(p.workspaceId, { on: true, attributeId: a.id }));
    if (result.ok && result.value.warning) toast(result.value.warning);
    return result;
  }

  return (
    <>
      {a.is_foreign_key && (
        <Field label="Carries">
          {carried && ends ? (
            <div data-testid="list-cube-carries">
              <Li onClick={() => ui.select({ t: "rel", id: carried.id })} meta="relationship" testId="item-cube-carries">
                {dimensionAs(cube, { dimensionId: ends.dimension, role: roleAt(carried, ends.dimension) })}
              </Li>
            </div>
          ) : (
            <p className="mt-1 text-im-warn" data-testid="text-cube-carries-none">
              No dimension. Pick this key in a relationship to a dimension.
            </p>
          )}
        </Field>
      )}
      <Fold title="Measure" testId="section-cube-measure" help="measure">
        <div className="rounded-lg border border-im-line px-3 py-2.5">
          <div className="flex flex-wrap gap-1.5" data-testid="flag-cube-measure">
            <Flag on={!!m} label="Measure" disabled={!p.editable} onToggle={() => void toggle()} />
          </div>
          {!m && (
            <p className="mt-1.5 text-[12px] text-im-ink-3" data-testid="text-cube-not-measure">
              {a.is_foreign_key ? "A foreign key carries a dimension's key; it is not a measure." : "Not a measure: a degenerate dimension or a descriptive value of the fact."}
            </p>
          )}
          {m && <MeasureFields a={a} m={m} />}
        </div>
      </Fold>
    </>
  );
}

function MeasureFields({ a, m }: { a: Attribute; m: CubeMeasure }) {
  const p = usePanel();
  const { saveRow } = useAction();
  const save = (change: { additivity?: CubeMeasure["additivity"]; semiNote?: string | null }) =>
    saveRow(m, (v) => updateMeasureAction(p.workspaceId, { measureId: m.id, expectedVersion: v, ...change }));
  const additivity = useChoice(m.additivity, (v) => save({ additivity: v }), m.version);
  return (
    <>
      <Field label="Additivity" help="additivity">
        <Seg key={fieldKey(m.id, "additivity")} value={additivity.value} options={ADDITIVITY_OPTIONS} disabled={!p.editable} onChange={(v) => additivity.choose(v)} testId="seg-cube-additivity" />
      </Field>
      {m.additivity === "semi" && (
        <Field label="Not additive across" htmlFor="f-semi">
          <TextField
            key={fieldKey(m.id, "semi")}
            version={m.version}
            id="f-semi"
            value={m.semi_note ?? ""}
            readOnly={!p.editable}
            placeholder="e.g. Date (a balance)"
            onSave={(semiNote) => save({ semiNote })}
            keep={{ key: fieldKey(m.id, "semi"), field: "Not additive across", object: a.name }}
            testId="input-cube-semi"
          />
        </Field>
      )}
      {!NUMERIC.has(a.data_type) && (
        <Note warn testId="hint-cube-measure-type">
          Its type is {typeWord(a)}. Measures are usually Integer or Decimal.
        </Note>
      )}
    </>
  );
}

// ---- the relationship panel: a fact – dimension relationship's key (R-1, R-3) ----

export function CubeRelationshipSection({ relationship: r }: { relationship: Relationship }) {
  const cube = useCube();
  const ends = factEnds(r, cube.roleOf);
  if (!ends) return null;
  return <KeySection r={r} fact={ends.fact} dimension={ends.dimension} cube={cube} />;
}

function KeySection({ r, fact, dimension, cube }: { r: Relationship; fact: Uuid; dimension: Uuid; cube: CubeIndex }) {
  const p = usePanel();
  const { saveRows } = useAction();
  const addKey = useAddKey(cube);
  const key = cube.keyOf(r.id);
  const pk = cube.pkOf(dimension);
  // the fact's foreign keys that carry nothing else (an inactive link's attribute is no foreign key, R3)
  const options = cube.attributesOf(fact).filter((a) => a.is_foreign_key && (a.id === key?.id || !cube.linkOfAttribute(a.id)));
  const choice = useChoice(key?.id ?? "", (attributeId) => {
    const currentKeyId = cube.linkOfRelationship(r.id)?.id ?? null;
    const rows = [{ id: r.id }, ...(attributeId ? [{ id: attributeId }] : [])];
    return saveRows(rows, () => linkKeyAction(p.workspaceId, { relationshipId: r.id, currentKeyId, attributeId: attributeId || null }));
    // no version: the key is a cube_key row of its own (or none), and the answer gives no version (fix/choice-after-undo)
  }, null);
  return (
    <Fold title="InfoCube" testId="section-cube-key">
      <div className="rounded-lg border border-im-line px-3 pb-3 pt-0.5">
        <Field label={`Key in ${cube.nameOf(fact)}`} htmlFor="f-rkey">
          <Select
            key={fieldKey(r.id, "key")}
            id="f-rkey"
            value={choice.value}
            disabled={!p.editable}
            data-testid="select-cube-key"
            onValueChange={(v) => choice.choose(v)}
            options={[{ value: "", label: "None" }, ...options.map((a) => ({ value: a.id, label: a.name }))]}
          />
        </Field>
        {!key && p.editable && (
          <div className="mt-2">
            <button type="button" className={`${buttonVariants({ size: "sm" })} disabled:opacity-50`} disabled={!pk} onClick={() => void addKey(r.id, fact)} data-testid="button-cube-add-key">
              Add key
            </button>
          </div>
        )}
        {!pk && (
          <p className="mt-1.5 text-[12px] text-im-warn" data-testid="text-cube-no-pk">
            {cube.nameOf(dimension)} has no primary key yet.
          </p>
        )}
      </div>
    </Fold>
  );
}
