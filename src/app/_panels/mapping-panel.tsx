"use client";

// The mapping panel (prototype insMap, D-49): source and target, the type check message (D-01), the Inputs section
// (order, add, remove; a click on an input puts its column into the rule), how the value is carried (kind), the rule,
// status with four-eyes (AD-06), note, other sources of the attribute, delete. A second input turns the mapping
// into a transformation and is saved only together with a rule. Changing an approved mapping's inputs, kind or rule
// sends it back to review (D-51); the server says so and the panel shows it. Slice 1b: “Split into separate
// mappings” and “Merge mappings” with the attribute's other mappings, which needs a rule (D-49).

import { Select } from "@/ui/components/select";
import { useContext, useEffect, useRef, useState } from "react";
import {
  addMappingInputAction,
  deleteMappingAction,
  mergeMappingsAction,
  removeMappingInputAction,
  removeUnusedRuleAction,
  reorderMappingInputsAction,
  setMappingStatusAction,
  splitMappingAction,
  updateMappingAction,
} from "@/app/_actions/mapping";
import { useAction } from "@/app/_components/use-action";
import type { ActionResult } from "@/app/_lib/run-command";
import { CanvasUiCtx } from "@/canvas/context";
import type { Uuid } from "@/domain/ids";
import { FOUR_EYES_MESSAGE } from "@/domain/model/mapping-rules";
import { untilOf } from "@/domain/source-changes/rules";
import { formatColumnType } from "@/domain/model/type-check";
import type { Mapping, MappingKind, MappingStatus } from "@/domain/types";
import { useToast } from "@/ui/components/toast";
import { guard, release } from "@/ui/leave-guard";
import { dropParkedInput, parkedInputOf, parkInput, takeParkedInput } from "@/ui/parked-inputs";
import { STATUS_LABEL } from "./attribute-panel";
import { Actions, Field, fieldKey, Fold, parkedAway, columnGroups, Kind, Li, List, LongList, Note, Seg, TextArea, TypeDot, useDraft, DraftLine } from "./fields";
import { entityEnds, ShowOnCanvas, tableEnds, useOtherEnd } from "./show-on-canvas";
import { buttonVariants } from "@/ui/components/button";
import { usePanel } from "./inspector";
import { ApprovedBy } from "./approved-by";
import { ChecksBox } from "./checks-box";
import { RequirementsSection } from "./requirements-section";
import { ItemLabels } from "./item-labels";
import { usePanels } from "./panels-context";
import { columnLabel, columnOptions, inputsLabel, typeCheckOf } from "./model-index";
import { iconButtonVariants } from "@/ui/components/icon-button";
import { textareaVariants } from "@/ui/components/input";
import { cn } from "@/ui/lib/utils";
import { CHECK_LABEL } from "@/ui/components/check";

const KINDS = [
  ["direct", "Direct copy"],
  ["transform", "Transformation"],
] as const;
const STATUSES = [
  ["draft", STATUS_LABEL.draft],
  ["review", STATUS_LABEL.review],
  ["approved", STATUS_LABEL.approved],
] as const;

const iconButton = cn(iconButtonVariants({ size: "xs" }), "flex-none text-im-ink-3");

export function MappingPanel({ mapping: m }: { mapping: Mapping }) {
  const p = usePanel();
  const otherEnd = useOtherEnd();
  const ui = useContext(CanvasUiCtx);
  const { saveRow, saveRows } = useAction();
  const toast = useToast();
  const ix = p.ix;
  const attribute = ix.attribute.get(m.attribute_id);
  const inputs = ix.inputsOf.get(m.id) ?? [];
  const check = typeCheckOf(ix, m);
  const others = (ix.mappingsOf.get(m.attribute_id) ?? []).filter((x) => x.id !== m.id);
  const rule = useRef<HTMLTextAreaElement>(null);
  /**
   * A column picked as a further input, waiting for the rule it needs (D-49). Slice 46 (B6): never dropped without a
   * word: a panel that goes with one parks it for the mapping (`parked-inputs.ts`) and says so, and the mapping's panel
   * takes it back when it opens again; while one waits, leaving the page asks first.
   */
  const [pending, setPending] = useState<Uuid | null>(() => parkedInputOf(m.id));
  const pendingNow = useRef(pending);
  const parkNotice = useRef({ toast, words: (column: Uuid) => ({ column: column as string, mapping: "the mapping" }) });
  useEffect(() => {
    pendingNow.current = pending;
    guard(pendingNow, pending !== null);
  }, [pending]);
  const mounted = useRef(true);
  /** Parks the waiting column for this mapping and says so: the panel went before it was stored. */
  const park = (column: Uuid) => {
    parkInput(m.id, column);
    const words = parkNotice.current.words(column);
    parkNotice.current.toast(parkedAway(words.column, words.mapping), "refusal");
  };
  const parkNow = useRef(park);
  useEffect(() => {
    parkNow.current = park;
  });
  /** The park of an unmount, a task later: React's development mode unmounts and mounts a panel again at once. */
  const parkLater = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    mounted.current = true;
    if (parkLater.current) clearTimeout(parkLater.current);
    parkLater.current = null;
    // a parked input this panel showed from its first render is the panel's again
    if (pendingNow.current && pendingNow.current === parkedInputOf(m.id)) takeParkedInput(m.id);
    return () => {
      mounted.current = false;
      release(pendingNow);
      const column = pendingNow.current;
      // a save of it on its way decides when it answers (`savePending`)
      if (!column || gone.current || savingPending.current) return;
      parkLater.current = setTimeout(() => {
        parkLater.current = null;
        if (!mounted.current) parkNow.current(column);
      }, 0);
    };
  }, [m.id]);
  /** Saving the parked input: its blur and its Save button must not send it twice. */
  const savingPending = useRef(false);
  /** The mapping was deleted from this panel: nothing of it is parked. */
  const gone = useRef(false);
  /** Transformation chosen, but no rule written yet. */
  const [wantsRule, setWantsRule] = useState(false);

  // “Add to mapping …” from the canvas or the column panel (D-48): the column waits here for its rule.
  const { pendingInput, clearPendingInput } = p;
  useEffect(() => {
    if (pendingInput?.mappingId !== m.id) return;
    // a column already waiting is replaced by the new one: said, never silently (slice 46, B6)
    const before = pendingNow.current;
    if (before && before !== pendingInput.columnId) toast(`Not added: ${columnLabel(ix, before)}. ${columnLabel(ix, pendingInput.columnId)} waits for the rule instead.`, "refusal");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- takes over a request made outside the panel
    setPending(pendingInput.columnId);
    clearPendingInput();
    setTimeout(() => rule.current?.focus(), 0);
  }, [pendingInput, clearPendingInput, m.id, ix, toast]);

  /** “Merge mappings”: open, and the other mappings ticked to go into this one. */
  const [merging, setMerging] = useState<Set<Uuid> | null>(null);
  const mergeRule = useRef<HTMLTextAreaElement>(null);
  const { mergeFocus, setMergeFocus } = usePanels();
  useEffect(() => {
    if (mergeFocus !== m.id) return;
    setMergeFocus(null);
    if (!p.editable) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- takes over a request made in the toolbox
    setMerging(new Set());
  }, [mergeFocus, setMergeFocus, m.id, p.editable]);

  async function split() {
    await saveRow(
      m,
      (v) => splitMappingAction(p.workspaceId, ref(v)),
      (v) => v.notice ?? `Split into ${v.mappings} separate mappings.`,
    );
  }

  async function merge() {
    if (!merging?.size) return;
    const chosen = others.filter((o) => merging.has(o.id));
    // on the save chains of every mapping it merges (slice 10a): after their saves, with their newest versions
    const result = await saveRows(
      [m, ...chosen].map((x) => ({ id: x.id, shown: x.version })),
      (versionOf) =>
        mergeMappingsAction(p.workspaceId, {
          mappings: [ref(versionOf(m.id)), ...chosen.map((o) => ({ mappingId: o.id, expectedVersion: versionOf(o.id) }))],
          ruleExpression: mergeRule.current?.value ?? "",
        }),
      `Merged ${chosen.length + 1} mappings into one transformation.`,
    );
    if (result.ok) setMerging(null);
  }

  // “Edit transformation rule…” in the toolbox: a direct copy becomes a transformation waiting for its rule.
  const { ruleFocus, setRuleFocus } = usePanels();
  useEffect(() => {
    if (ruleFocus !== m.id) return;
    setRuleFocus(null);
    if (!p.editable) return;
    if (m.kind === "transform") setTimeout(() => rule.current?.focus(), 0);
    else {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- takes over a request made in the toolbox
      setWantsRule(true);
      setTimeout(() => rule.current?.focus(), 0);
    }
  }, [ruleFocus, setRuleFocus, m.id, m.kind, p.editable]);

  const kind: MappingKind = pending || wantsRule ? "transform" : m.kind;
  const ruleOpen = p.editable && kind === "transform";
  const ref = (expectedVersion: number) => ({ mappingId: m.id, expectedVersion });

  /** Runs a write of this mapping that may carry D-51's notice, after its earlier saves (slice 9). */
  async function write(action: (expectedVersion: number) => Promise<ActionResult<{ notice: string | null }>>) {
    const result = await saveRow(m, action);
    if (result.ok && result.value.notice) toast(result.value.notice);
    // for a field: stored, with the row's version (fix/field-draft-after-undo), or refused (its code left out, as before)
    return result.ok ? result : false;
  }

  const focusRule = () => setTimeout(() => rule.current?.focus(), 0);

  function chooseKind(next: MappingKind) {
    if (next === "transform") {
      if (m.rule_expression?.trim()) void write((v) => updateMappingAction(p.workspaceId, { ...ref(v), kind: "transform" }));
      else {
        setWantsRule(true);
        focusRule();
      }
    } else if (wantsRule || pending) {
      setWantsRule(false);
      // a direct copy has one input (D-49): the waiting column is not added, and the panel says so (slice 46, B6)
      if (pending) toast(`Not added: ${columnLabel(ix, pending)}. A direct copy has one input.`, "refusal");
      setPending(null);
    } else void write((v) => updateMappingAction(p.workspaceId, { ...ref(v), kind: "direct" }));
  }

  /** Leaving the rule saves it (or the transformation with it); null when nothing is sent. */
  function onRuleBlur(text: string): ReturnType<typeof write> | null {
    // slice 46 (B6): an input waiting for its rule is saved with it when the rule is left written; left empty, it waits
    if (pending) return text.trim() ? savePending(text) : null;
    const value = text.trim();
    if (wantsRule) {
      setWantsRule(false);
      return value ? write((v) => updateMappingAction(p.workspaceId, { ...ref(v), kind: "transform", ruleExpression: value })) : null;
    }
    if (m.kind === "transform" && value !== (m.rule_expression ?? "")) {
      return write((v) => updateMappingAction(p.workspaceId, { ...ref(v), ruleExpression: value || null }));
    }
    return null;
  }
  // the rule's draft (slice 13): kept across fresh pages and after a refusal; slice 21 (D-76): kept for this mapping when
  // the panel goes while the field still has it, as InfoCube's rule and this panel's Note
  const { bind: ruleBind, defaultValue: ruleInitial, commit: ruleCommit, keyDown: ruleKeyDown, mark: ruleMark, takeStored: ruleTake, keepMine: ruleKeep } = useDraft<HTMLTextAreaElement>(m.rule_expression ?? "", onRuleBlur, {
    elementRef: rule,
    readOnly: !p.editable,
    version: m.version,
    keep: { key: fieldKey(m.id, "rule"), field: "Transformation rule", object: `the mapping to ${attribute?.name ?? "?"}` },
  });

  /** A click on an input puts its column name into the rule, at the cursor (D-49). */
  function insert(columnId: Uuid) {
    const el = rule.current;
    const name = ix.column.get(columnId)?.name;
    if (!el || !name || el.disabled) return;
    const start = el.selectionStart ?? el.value.length, end = el.selectionEnd ?? start;
    el.setRangeText(name, start, end, "end");
    el.focus();
  }

  function addInput(columnId: Uuid) {
    if (m.rule_expression?.trim()) void write((v) => addMappingInputAction(p.workspaceId, { ...ref(v), sourceColumnId: columnId }));
    else {
      setPending(columnId);
      focusRule();
    }
  }

  async function savePending(ruleText?: string): ReturnType<typeof write> {
    const column = pendingNow.current;
    if (!column || savingPending.current) return false;
    savingPending.current = true;
    try {
      const result = await write((v) =>
        addMappingInputAction(p.workspaceId, { ...ref(v), sourceColumnId: column, ruleExpression: ruleText ?? rule.current?.value ?? "" }),
      );
      if (result && pendingNow.current === column) {
        pendingNow.current = null;
        if (mounted.current) setPending(null);
      }
      // the panel went while the save was on its way and it was refused: parked, and said (slice 46, B6)
      if (!result && !mounted.current && !gone.current) parkNow.current(column);
      return result;
    } finally {
      savingPending.current = false;
    }
  }

  function move(index: number, by: -1 | 1) {
    const ids = inputs.map((i) => i.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(index + by, 0, moved!);
    void write((v) => reorderMappingInputsAction(p.workspaceId, { ...ref(v), mappingInputIds: ids }));
  }

  async function remove() {
    const result = await saveRow(m, (v) => deleteMappingAction(p.workspaceId, ref(v)), "Mapping deleted", { undoable: true, deletes: true });
    if (result.ok) {
      // the mapping is gone with its waiting input: nothing is parked for it (slice 46, B6)
      gone.current = true;
      dropParkedInput(m.id);
      ui.deselectDeleted(result.deleted);
    }
  }

  // the words of the toast when the panel goes with an input waiting (slice 46, B6)
  useEffect(() => {
    parkNotice.current = {
      toast,
      words: (column) => ({ column: columnLabel(ix, column), mapping: `the mapping to ${attribute ? `${ix.entity.get(attribute.entity_id)?.name ?? "?"}.${attribute.name}` : "?"}` }),
    };
  });

  const first = inputs[0] ? ix.column.get(inputs[0].source_column_id) : undefined;
  const firstTable = first ? ix.table.get(first.source_table_id)?.name : undefined;
  const fourEyesBlocks = p.fourEyes && m.status !== "approved" && p.contentAuthors[m.id] === p.userId;
  // slice 47 (S47-05, A4): the trace pills place the other end beside the end that is here, or show it
  const inputTables = tableEnds(ix, inputs.map((i) => i.source_column_id));
  const entityCard = attribute ? p.cardOf(attribute.entity_id) : null;
  const inputEnd = first
    ? otherEnd({ ends: inputTables, anchor: entityCard, side: "left", show: { t: "column", id: first.id }, open: () => p.goColumn(first.id) })
    : null;
  const targetEnd = attribute
    ? otherEnd({
        ends: entityEnds(ix, [attribute.entity_id]),
        anchor: inputTables.map((t) => p.cardOf(t.id)).find((c) => c) ?? null,
        side: "right",
        show: { t: "attribute", id: attribute.id },
        open: () => p.goAttribute(attribute.id),
      })
    : null;

  return (
    <div data-testid="panel-mapping">
      <Kind action={<ShowOnCanvas target={{ t: "map", id: m.id }} />}>Mapping</Kind>
      {/* slice 66 (D-T1): the mapping's model checks: a type that does not fit, a rule that cannot run or is never used */}
      <ChecksBox of={{ t: "map", id: m.id }} />
      <div className="mb-1 mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-1.5">
        <button
          type="button"
          className="min-w-0 rounded-md bg-im-physical-soft px-2.5 py-[7px] text-left text-im-physical"
          onClick={inputEnd?.run}
          title={inputEnd?.title}
          data-testid="trace-input"
          data-end={inputEnd?.kind}
        >
          <small className="block text-small opacity-80">{inputs.length > 1 ? `${inputs.length} inputs` : firstTable}</small>
          <b className="block truncate font-mono text-xs font-medium">
            {inputs.map((i) => ix.column.get(i.source_column_id)?.name).join(", ")}
          </b>
        </button>
        <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-im-ink-3 stroke-[1.6]" aria-hidden>
          <path d="M2.5 8h11M9.5 4l4 4-4 4" />
        </svg>
        <button
          type="button"
          className="min-w-0 rounded-md bg-im-logical-soft px-2.5 py-[7px] text-left text-im-logical"
          onClick={targetEnd?.run}
          title={targetEnd?.title}
          data-testid="trace-target"
          data-end={targetEnd?.kind}
        >
          <small className="block text-small opacity-80">{attribute ? ix.entity.get(attribute.entity_id)?.name : ""}</small>
          <b className="block truncate font-medium">{attribute?.name}</b>
        </button>
      </div>
      <Note warn={!check.ok} testId="note-type-check">
        {check.message}
      </Note>

      <Fold title="Inputs" count={inputs.length} help="mappingInputs">
        <List testId="list-mapping-inputs">
          {inputs.map((i, index) => {
            const c = ix.column.get(i.source_column_id);
            const problem = check.problems.find((x) => x.source_column_id === i.source_column_id);
            return (
              <div key={i.id} className="flex items-center gap-1.5 rounded-md px-2 py-1 hover:bg-im-hover" data-testid="mapping-input">
                <span className="w-4 flex-none text-right text-small tabular-nums text-im-ink-3">{index + 1}</span>
                <button
                  type="button"
                  className="min-w-0 flex-1 truncate text-left font-mono text-xs disabled:cursor-default"
                  title={ruleOpen ? "Click to put this column into the rule" : columnLabel(ix, i.source_column_id)}
                  disabled={!ruleOpen}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => insert(i.source_column_id)}
                >
                  {columnLabel(ix, i.source_column_id)}
                </button>
                <span className={`flex-none font-mono text-small ${problem ? "text-im-warn" : "text-im-ink-3"}`} title={problem?.message}>
                  {c ? formatColumnType(c) : ""}
                </span>
                {/* a retired input is historical, until the day its column left the source (slice 7b, Q10) */}
                {c && untilOf(c) && (
                  <span className="flex-none text-small text-im-ink-3" title="Retired: historical" data-testid="input-until">
                    until {untilOf(c)}
                  </span>
                )}
                {p.editable && (
                  <>
                    <button type="button" className={iconButton} aria-label="Move up" disabled={index === 0} onClick={() => move(index, -1)}>
                      ↑
                    </button>
                    <button type="button" className={iconButton} aria-label="Move down" disabled={index === inputs.length - 1} onClick={() => move(index, 1)}>
                      ↓
                    </button>
                    <button
                      type="button"
                      className={iconButton}
                      aria-label={`Remove ${columnLabel(ix, i.source_column_id)}`}
                      data-testid="button-remove-input"
                      onClick={() => void write((v) => removeMappingInputAction(p.workspaceId, { ...ref(v), mappingInputId: i.id }))}
                    >
                      ×
                    </button>
                  </>
                )}
              </div>
            );
          })}
          {pending && (
            <div className="flex items-center gap-1.5 rounded-md border border-dashed border-im-line px-2 py-1" data-testid="mapping-input-pending">
              <span className="w-4 flex-none text-right text-small text-im-ink-3">{inputs.length + 1}</span>
              <button
                type="button"
                className="min-w-0 flex-1 truncate text-left font-mono text-xs"
                title="Click to put this column into the rule"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insert(pending)}
              >
                {columnLabel(ix, pending)}
              </button>
              <span className="text-small text-im-ink-3">not saved yet</span>
            </div>
          )}
        </List>
        {p.editable && !pending && (
          <div className="mt-2">
            <Select value="" placeholder="Add an input…" options={columnGroups(columnOptions(ix, p.tablesHere, new Set(inputs.map((i) => i.source_column_id))))} onValueChange={addInput} data-testid="select-add-input" />
          </div>
        )}
      </Fold>

      <Field label="How the value is carried" help="carried">
        <Seg value={kind} options={KINDS} onChange={chooseKind} disabled={!p.editable} testId="seg-mapping-kind" />
      </Field>
      <Field label="Transformation rule" htmlFor="f-rule">
        <textarea
          key={fieldKey(m.id, "rule")}
          ref={ruleBind}
          id="f-rule"
          defaultValue={ruleInitial}
          disabled={!ruleOpen}
          readOnly={!p.editable}
          placeholder={`e.g. CAST(${first?.name ?? "column"} AS date), a lookup, or plain words`}
          data-testid="input-mapping-rule"
          className={cn(textareaVariants({ size: "sm" }), "font-mono text-xs")}
          onBlur={(e) => {
            // a transformation chosen and its rule left empty: nothing to save, and the hint goes
            if (wantsRule && !pending && !e.currentTarget.value.trim()) setWantsRule(false);
            ruleCommit();
          }}
          onKeyDown={ruleKeyDown}
        />
        <DraftLine mark={ruleMark} onUse={ruleTake} onKeep={ruleKeep} mono />
        {/* slice 66 (D-S3 a): the rule a direct copy keeps and never uses */}
        {p.editable && kind === "direct" && m.kind === "direct" && m.rule_expression && (
          <button
            type="button"
            className={cn(buttonVariants({ size: "sm" }), "mt-1.5")}
            title="A direct copy never uses its rule. The status and the approval stay."
            onClick={() => void saveRow(m, (v) => removeUnusedRuleAction(p.workspaceId, ref(v)), "Rule removed", { undoable: true })}
            data-testid="button-remove-rule"
          >
            Remove the rule
          </button>
        )}
      </Field>
      {pending && (
        <Note warn testId="note-rule-needed">
          A mapping with more than one input needs a transformation rule. Write it: it is saved with the input when you leave
          the field, or with Save.
          <div className="mt-2 flex gap-2">
            <button type="button" className={buttonVariants()} onClick={() => void savePending()} data-testid="button-save-input">
              Save
            </button>
            <button type="button" className={buttonVariants()} onClick={() => setPending(null)}>
              Cancel
            </button>
          </div>
        </Note>
      )}
      {wantsRule && !pending && <Note warn>A transformation needs a rule. Write it; it is saved when you leave the field.</Note>}

      <Field label="Status" help="mappingStatus">
        <Seg
          value={m.status}
          options={STATUSES}
          disabled={!p.canSetStatus}
          testId="seg-mapping-status"
          onChange={(status: MappingStatus) => void saveRow(m, (v) => setMappingStatusAction(p.workspaceId, { ...ref(v), status }))}
        />
        <ApprovedBy mapping={m} people={p.people} />
      </Field>
      {/* why an import or a source change sent it back to review (slice 7a, item 37; 7b, F9; D-51); cleared by any change of status or content */}
      {m.status === "review" && m.review_reason && (
        <Note warn testId="note-review-reason">
          Sent back to review after a source change: {m.review_reason}.
        </Note>
      )}
      {fourEyesBlocks && <Note warn testId="note-four-eyes">{FOUR_EYES_MESSAGE}</Note>}
      <Field label="Note" htmlFor="f-note">
        <TextArea
          key={fieldKey(m.id, "note")}
          version={m.version}
          id="f-note"
          value={m.note_text ?? ""}
          readOnly={!p.editable}
          placeholder="Why this mapping, open questions, who decided"
          onSave={(note) => write((v) => updateMappingAction(p.workspaceId, { ...ref(v), note: note.trim() ? note : null }))}
          keep={{ key: fieldKey(m.id, "note"), field: "Note", object: `the mapping to ${attribute?.name ?? "?"}` }}
        />
      </Field>

      {others.length > 0 && attribute && (
        <Fold title={`Other sources for ${attribute.name}`} count={others.length}>
          <LongList
            items={others}
            text={(o) => inputsLabel(ix, o.id)}
            render={(o) => (
              <Li key={o.id} onClick={() => p.goMapping(o.id)} meta={STATUS_LABEL[o.status]}>
                <span className="flex items-center gap-2">
                  <TypeDot ok={typeCheckOf(ix, o).ok} />
                  <span className="truncate font-mono text-xs">{inputsLabel(ix, o.id)}</span>
                </span>
              </Li>
            )}
          />
        </Fold>
      )}

      <ItemLabels target={{ kind: "mapping", id: m.id }} />
      <RequirementsSection target={{ kind: "mapping", id: m.id }} />

      {merging && (
        <Fold title="Merge mappings" count={others.length}>
          <p className="mb-1.5 text-im-ink-3">Tick the mappings to combine with this one. Their inputs follow this mapping’s, in this order.</p>
          <List testId="list-merge-mappings">
            {others.map((o) => (
              <label key={o.id} className={cn(CHECK_LABEL, "cursor-pointer rounded-md px-2 py-1 hover:bg-im-hover")}>
                <input
                  type="checkbox"
                  checked={merging.has(o.id)}
                  data-testid="check-merge-mapping"
                  onChange={(e) => {
                    const next = new Set(merging);
                    if (e.target.checked) next.add(o.id);
                    else next.delete(o.id);
                    setMerging(next);
                  }}
                />
                <span className="min-w-0 flex-1 truncate font-mono text-xs">{inputsLabel(ix, o.id)}</span>
                <span className="text-small text-im-ink-3">{STATUS_LABEL[o.status]}</span>
              </label>
            ))}
          </List>
          <Field label="Transformation rule of the merged mapping" htmlFor="f-merge-rule">
            <textarea
              ref={mergeRule}
              id="f-merge-rule"
              defaultValue={m.rule_expression ?? ""}
              placeholder="e.g. COALESCE(crm_email, web_email)"
              data-testid="input-merge-rule"
              className={cn(textareaVariants({ size: "sm" }), "font-mono text-xs")}
            />
          </Field>
          <Note warn>The merged mapping is a transformation and goes to review; it needs a rule.</Note>
          <div className="mt-2 flex gap-2">
            <button type="button" className={buttonVariants()} disabled={!merging.size} onClick={() => void merge()} data-testid="button-merge">
              Merge
            </button>
            <button type="button" className={buttonVariants()} onClick={() => setMerging(null)}>
              Cancel
            </button>
          </div>
        </Fold>
      )}

      {p.editable && (
        <Actions>
          {inputs.length > 1 && (
            <button type="button" className={buttonVariants()} onClick={() => void split()} data-testid="button-split-mapping">
              Split into separate mappings
            </button>
          )}
          {others.length > 0 && !merging && (
            <button type="button" className={buttonVariants()} onClick={() => setMerging(new Set())} data-testid="button-merge-mappings">
              Merge mappings…
            </button>
          )}
          <button type="button" className={buttonVariants({ variant: "danger" })} onClick={() => void remove()} data-testid="button-delete-mapping">
            Delete mapping
          </button>
        </Actions>
      )}
    </div>
  );
}
