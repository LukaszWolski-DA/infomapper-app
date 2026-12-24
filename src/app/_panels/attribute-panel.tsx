"use client";

// The attribute panel (prototype insAttr): name, data type with its parameters (AD-27), flags with the business-key
// suggestion (AD-28), definition (rich text in the editor dialog, slice 4a), where it comes from (one row per mapping, D-49),
// “Add a source column” to create a mapping, and delete; slice 1b: its position on the entity (D-36). Slice 10c (D-63):
// a copy names its original (“Copied from”, or that it was deleted) with “Stop following”, its type and Personal data
// read-only; an original lists its copies, saves its type and Personal data with its copies held in the save chain
// (F4), and asks before a delete that leaves copies without it (F7). Slice 67: a primary key is never empty, so its “Can be
// empty” is disabled once off, with the reason under the flags; “Link as a copy of…” on a logical foreign key without a link.

import { useContext, useEffect, useId, useRef, useState } from "react";
import { createMappingAction } from "@/app/_actions/mapping";
import { deleteAttributeAction, updateAttributeAction } from "@/app/_actions/model";
import { useAction } from "@/app/_components/use-action";
import { useModules } from "@/app/_components/modules";
import { PANEL_SECTIONS } from "@/compose/panels";
import { CalculationSection } from "./calculation-section";
import { calculationsLoseInput } from "@/domain/model/derivations";
import { CanvasUiCtx } from "@/canvas/context";
import type { UpdateAttributeInput } from "@/domain/commands/attribute";
import { copiesBelow, copiesStopFollowing } from "@/domain/model/copies";
import { LINK_TEXTS, NEVER_EMPTY, NEVER_EMPTY_YET } from "@/domain/model/copy-link";
import { attributeCopiesImpact } from "@/domain/model/impact";
import { checkMappingTypes } from "@/domain/model/type-check";
import { LOGICAL_TYPE_DESCRIPTION, LOGICAL_TYPES, type Attribute, type LogicalType } from "@/domain/types";
import { useToast } from "@/ui/components/toast";
import { RichTextField } from "@/ui/rich-text/rich-text-field";
import { Actions, attributeDeleteParts, ConfirmDelete, Field, Flag, columnGroups, Hint, fieldKey, Kind, Li, Note, Fold, LongList, TextField, TypeDot, useChoice, useDraft, DraftLine, type FieldSave } from "./fields";
import { OtherEndButton, ShowOnCanvas, tableEnds, useOtherEnd } from "./show-on-canvas";
import { buttonVariants } from "@/ui/components/button";
import { inputVariants } from "@/ui/components/input";
import { usePanel } from "./inspector";
import { ItemLabels } from "./item-labels";
import { useMoveAttribute } from "./move-attribute";
import { attributeLabel, columnLabel, columnOptions, inputColumns, inputsLabel, typeCheckOf } from "./model-index";
import { usePanels } from "./panels-context";
import { RequirementsSection } from "./requirements-section";
import { ChecksBox } from "./checks-box";
import { LinkCopyDialog } from "./link-copy-dialog";
import { iconButtonVariants } from "@/ui/components/icon-button";
import { linkChipVariants } from "@/ui/components/chip";
import { Select } from "@/ui/components/select";
import { HelpTerm } from "@/ui/help-term";

export const STATUS_LABEL = { draft: "Draft", review: "In review", approved: "Approved" } as const;

const FLAGS = [
  ["isPrimaryKey", "is_primary_key", "Primary key"],
  ["isForeignKey", "is_foreign_key", "Foreign key"],
  ["isBusinessKey", "is_business_key", "Business key"],
  ["isPii", "is_pii", "Personal data"],
  ["isNullable", "is_nullable", "Can be empty"],
] as const;

type Change = Omit<UpdateAttributeInput, "attributeId" | "expectedVersion">;
type TypeInput = NonNullable<Change["type"]>;

/**
 * The toast after an attribute's delete: “Attribute deleted”, “… together with 2 mappings”, then “. 2 copies no longer
 * follow it” (slice 10c, F7).
 */
export const attributeDeleted = (mappings: number, copies: number, modules: readonly string[] = []): string => {
  // slice 15c (P10): a module's counts after InfoMapper's ("together with 2 mappings and 1 dimensional mapping")
  const together = [...(mappings ? [`${mappings} mapping${mappings > 1 ? "s" : ""}`] : []), ...modules];
  return `Attribute deleted${together.length ? ` together with ${together.join(" and ")}` : ""}${
    copies ? `. ${copies} ${copies === 1 ? "copy no longer follows" : "copies no longer follow"} it` : ""
  }`;
};

/** A number field for a type parameter: empty means none. */
const toNumber = (v: string): number | null => (v.trim() === "" ? null : Number(v));

export function AttributePanel({ attribute: a }: { attribute: Attribute }) {
  const p = usePanel();
  const otherEnd = useOtherEnd();
  const move = useMoveAttribute(p.ix, p.workspaceId);
  const ui = useContext(CanvasUiCtx);
  const { run, saveRow, saveRows } = useAction();
  const toast = useToast();
  const { nameFocus, setNameFocus } = usePanels();
  const nameRef = useRef<HTMLInputElement>(null);
  const [linking, setLinking] = useState(false);
  const neverEmptyId = useId();
  const ix = p.ix;
  const entity = ix.entity.get(a.entity_id);
  const mappings = ix.mappingsOf.get(a.id) ?? [];
  const mappedColumns = new Set(mappings.flatMap((m) => inputColumns(ix, m.id).map((c) => c.id)));
  // slice 10c: the original it was copied from, live or deleted (F6), and its own copies
  const originalId = a.copied_from_attribute_id;
  const original = originalId ? ix.attribute.get(originalId) : undefined;
  const lost = originalId && !original ? ix.model.lostOriginals.find((o) => o.id === originalId) : undefined;
  const copies = attributeCopiesImpact(ix.model.attributes, ix.model.entities, a.id);
  // what a module's rows lose with it (slice 15b, R4): a measure, a key's link; the second click names them
  const moduleDelete = useModules().attributeDeletes[a.id];
  // slice 18 (F12): the calculations that read it lose it as an input
  const calcUsers = ix.derivations.usersOf(a.id).map((id) => ix.attribute.get(id)?.name ?? "?");
  const deleteParts = attributeDeleteParts(mappings.length, copies.length ? copiesStopFollowing(copies.map((c) => c.label)) : undefined, moduleDelete, calculationsLoseInput(calcUsers));
  // a copy's type and Personal data follow its original while it has a link, live or deleted (F2)
  const followEditable = p.editable && !originalId;
  const follows = original ? attributeLabel(ix, original.id) : null;

  useEffect(() => {
    if (nameFocus !== a.id) return;
    nameRef.current?.focus();
    nameRef.current?.select();
    setNameFocus(null);
  }, [nameFocus, a.id, setNameFocus]);

  const save = (change: Change) => saveRow(a, (v) => updateAttributeAction(p.workspaceId, { attributeId: a.id, expectedVersion: v, ...change }));
  // a followed field writes the copies below it too (slice 10c, F4): they are held in the save chain until it answers
  const saveFollowed = (change: Change) =>
    saveRows([{ id: a.id, shown: a.version }, ...copiesBelow(ix.model.attributes, a.id).map((c) => ({ id: c.id }))], (versionOf) =>
      updateAttributeAction(p.workspaceId, { attributeId: a.id, expectedVersion: versionOf(a.id), ...change }),
    );
  // only the part that changed (slice 9, F1): a queued Scale save must not send back the precision this render showed
  const saveType = (patch: TypeInput) => saveFollowed({ type: patch });
  // a choice shows the newest stored value after a refusal (slice 13, R4)
  const dataType = useChoice(a.data_type, (t) => saveType({ dataType: t }), a.version);

  async function addColumn(columnId: string) {
    const sent = ui.selection;
    const result = await run(() => createMappingAction(p.workspaceId, { attributeId: a.id, sourceColumnId: columnId }));
    if (!result.ok) return;
    const column = ix.column.get(columnId);
    const fits = column ? checkMappingTypes({ kind: "direct", rule_expression: null }, a, [column]).ok : true;
    toast(`Mapped ${columnLabel(ix, columnId)} to ${attributeLabel(ix, a.id)}${fits ? "" : ". The data types don't fit."}`);
    // a selection made while the mapping was on its way stays (fix/late-selection-after-create)
    ui.selectMade(sent, { t: "map", id: result.value.mappingId });
  }

  async function remove() {
    const result = await saveRow(
      a,
      (v) => deleteAttributeAction(p.workspaceId, { attributeId: a.id, expectedVersion: v }),
      attributeDeleted(mappings.length, copies.length, moduleDelete?.toast),
      { undoable: true, deletes: true },
    );
    if (result.ok) ui.deselectDeleted(result.deleted);
  }

  const siblings = p.ix.attributesOf.get(a.entity_id) ?? [];
  const position = siblings.findIndex((x) => x.id === a.id) + 1;
  return (
    <div data-testid="panel-attribute" data-version={a.version}>
      <Kind action={<ShowOnCanvas target={{ t: "attribute", id: a.id }} />} title={a.name}>
        Attribute of{" "}
        <button
          type="button"
          className={linkChipVariants()}
          onClick={() => p.goEntity(a.entity_id)}
          data-testid="link-attribute-entity"
        >
          {entity?.name}
        </button>
      </Kind>
      <ChecksBox of={{ t: "attribute", id: a.id }} />
      <Field label="Name" htmlFor="f-an">
        <TextField key={fieldKey(a.id, "name")} version={a.version} id="f-an" value={a.name} required readOnly={!p.editable} onSave={(name) => save({ name })} testId="input-attribute-name" inputRef={nameRef} keep={{ key: fieldKey(a.id, "name"), field: "Name", object: a.name }} />
      </Field>
      <Field label="Alias" htmlFor="f-aalias">
        <TextField key={fieldKey(a.id, "alias")} version={a.version} id="f-aalias" value={a.alias ?? ""} readOnly={!p.editable} placeholder="Another name, e.g. a translation" onSave={(alias) => save({ alias })} testId="input-attribute-alias" keep={{ key: fieldKey(a.id, "alias"), field: "Alias", object: a.name }} />
      </Field>

      <Field label="Position on the entity">
        <div className="flex items-center gap-1.5" data-testid="position-attribute">
          <span className="mr-1 tabular-nums" data-testid="value-attribute-position">
            {position} of {siblings.length}
          </span>
          {p.editable && (
            <>
              <button type="button" className={iconButtonVariants()} title="Move to the top (Ctrl Shift ↑)" aria-label="Move to the top" disabled={position === 1} onClick={() => void move(a.id, "top")}>
                ⤒
              </button>
              <button type="button" className={iconButtonVariants()} title="Move up (Ctrl ↑)" aria-label="Move up" disabled={position === 1} onClick={() => void move(a.id, "up")}>
                ↑
              </button>
              <button type="button" className={iconButtonVariants()} title="Move down (Ctrl ↓)" aria-label="Move down" disabled={position === siblings.length} onClick={() => void move(a.id, "down")}>
                ↓
              </button>
              <button type="button" className={iconButtonVariants()} title="Move to the bottom (Ctrl Shift ↓)" aria-label="Move to the bottom" disabled={position === siblings.length} onClick={() => void move(a.id, "bottom")}>
                ⤓
              </button>
            </>
          )}
        </div>
      </Field>

      {originalId && (
        <Note testId="note-copied-from">
          {original ? (
            <>
              Copied from<HelpTerm term="copiedFrom" label="Copied from" className="ml-0.5" />{" "}
              <button type="button" className="font-mono text-xs text-im-logical underline-offset-2 hover:underline" onClick={() => p.goAttribute(original.id)} data-testid="link-copied-from">
                {attributeLabel(ix, original.id)}
              </button>
            </>
          ) : (
            <>
              Copied from<HelpTerm term="copiedFrom" label="Copied from" className="ml-0.5" /> {lost ? `${lost.entityName}.${lost.name}` : "an attribute"}, which was deleted.
            </>
          )}
          {p.editable && (
            <div className="mt-2">
              <button type="button" className={buttonVariants({ size: "sm" })} onClick={() => void save({ stopFollowing: true })} data-testid="button-stop-following">
                Stop following
              </button>
            </div>
          )}
        </Note>
      )}

      {/* slice 67: where “Copied from” will stand once it is linked */}
      {p.editable && !originalId && a.is_foreign_key && entity?.model_level === "logical" && (
        <div className="mt-3">
          <button type="button" className={buttonVariants({ size: "sm" })} onClick={() => setLinking(true)} data-testid="button-link-copy">
            {LINK_TEXTS.button}
          </button>
        </div>
      )}
      {linking && <LinkCopyDialog attribute={a} ix={ix} workspaceId={p.workspaceId} onClose={() => setLinking(false)} />}

      <Field label="Data type" htmlFor="f-at">
        {/* the parameters sit next to the type, and wrap under it when the panel is narrow */}
        <div className="flex flex-wrap gap-2" data-testid="field-attribute-type">
          <Select
            key={fieldKey(a.id, "type")}
            id="f-at"
            value={dataType.value}
            disabled={!followEditable}
            className="min-w-[120px] flex-1 basis-[120px]"
            data-testid="select-attribute-type"
            onValueChange={(v) => dataType.choose(v as LogicalType)}
            options={LOGICAL_TYPES.map((t) => ({ value: t, label: t, description: LOGICAL_TYPE_DESCRIPTION[t] }))}
          />
          {a.data_type === "string" && (
            <ParamField key={fieldKey(a.id, "length")} version={a.version} label="Length" value={a.type_length} disabled={!followEditable} onSave={(n) => saveType({ length: n })} testId="input-type-length" />
          )}
          {a.data_type === "decimal" && (
            <div className="flex flex-none gap-2">
              <ParamField key={fieldKey(a.id, "precision")} version={a.version} label="Precision" value={a.type_precision} disabled={!followEditable} onSave={(n) => saveType({ precision: n })} testId="input-type-precision" />
              <ParamField key={fieldKey(a.id, "scale")} version={a.version} label="Scale" value={a.type_scale} disabled={!followEditable} onSave={(n) => saveType({ scale: n })} testId="input-type-scale" />
            </div>
          )}
        </div>
        {a.data_type === "custom" && (
          <div className="mt-2">
            <TextField key={fieldKey(a.id, "custom")} version={a.version} value={a.custom_type ?? ""} readOnly={!followEditable} onSave={(customType) => saveType({ customType })} testId="input-type-custom" mono />
            <div className="mt-1 text-small text-im-ink-3">The type’s name, e.g. uuid.</div>
          </div>
        )}
        {/* the type and Personal data are the original's while it is a copy (slice 10c, item 6) */}
        {follows && (
          <div className="mt-1.5 text-small text-im-ink-3" data-testid="hint-follows">
            Follows {follows}.
          </div>
        )}
      </Field>

      <Field label="Flags" help="flags">
        <div className="flex flex-wrap gap-1.5" data-testid="flags-attribute">
          {FLAGS.map(([key, column, label]) =>
            key === "isPii" ? (
              <Flag key={key} on={a[column]} label={label} disabled={!followEditable} onToggle={() => void saveFollowed({ isPii: !a[column] })} />
            ) : key === "isNullable" && a.is_primary_key ? (
              // slice 67: a primary key is never empty; an older one still on may be turned off here
              <Flag key={key} on={a[column]} label={label} disabled={!p.editable || !a[column]} describedBy={neverEmptyId} onToggle={() => void save({ isNullable: false })} />
            ) : (
              <Flag key={key} on={a[column]} label={label} disabled={!p.editable} onToggle={() => void save({ [key]: !a[column] })} />
            ),
          )}
        </div>
        {a.is_primary_key && (
          <div id={neverEmptyId} className="mt-1.5 text-small text-im-ink-3" data-testid="hint-never-empty">
            {a.is_nullable ? NEVER_EMPTY_YET : NEVER_EMPTY}
          </div>
        )}
      </Field>
      {/* slice 63 (D-S3 b): AD-28's separate note went; the BK line of Model checks above carries «Mark as business key» */}

      {/* the modules' sections (slice 15b): a fact's attribute's "Carries" and Measure */}
      {PANEL_SECTIONS.attribute.map((S, i) => (
        <S key={i} attribute={a} />
      ))}

      <RichTextField
        key={fieldKey(a.id, "definition")}
        label="Definition"
        html={a.definition_html}
        text={a.definition_text}
        empty="What this attribute means for the business. Click to write it."
        editable={p.editable}
        subtitle="Attribute definition"
        title={attributeLabel(ix, a.id)}
        onSave={(html) => save({ definition: html })}
        testId="field-attribute-definition"
      />
      <ItemLabels target={{ kind: "attribute", id: a.id }} />
      <RequirementsSection target={{ kind: "attribute", id: a.id }} />

      {/* a fact's or a dimension's attribute is fed from the logical model, never from a column (slice 15c, C10) */}
      {entity?.model_level !== "dimensional" && (
      <Fold title="Comes from" count={mappings.length}>
        {mappings.length ? (
          <LongList
            items={mappings}
            testId="list-attribute-mappings"
            text={(m) => inputsLabel(ix, m.id)}
            render={(m) => (
              <Li
                key={m.id}
                onClick={() => p.goMapping(m.id)}
                meta={`${m.kind === "transform" ? "ƒ " : ""}${STATUS_LABEL[m.status]}`}
                aside={(() => {
                  // slice 47 (S47-05): the source tables it reads, placed left of this entity's card or shown
                  const columns = (ix.inputsOf.get(m.id) ?? []).map((i) => i.source_column_id);
                  if (!columns.length) return undefined;
                  const end = otherEnd({ ends: tableEnds(ix, columns), anchor: p.cardOf(a.entity_id), side: "left", show: { t: "column", id: columns[0]! }, open: () => p.goColumn(columns[0]!) });
                  return <OtherEndButton end={end} />;
                })()}
              >
                <span className="flex items-center gap-2">
                  <TypeDot ok={typeCheckOf(ix, m).ok} />
                  <span className="truncate font-mono text-xs">{inputsLabel(ix, m.id)}</span>
                </span>
              </Li>
            )}
          />
        ) : (
          <Hint>Not mapped yet. Pick a source column below.</Hint>
        )}
        {p.editable && (
          <Field label="Add a source column" htmlFor="f-addc">
            <Select value="" id="f-addc" placeholder="Choose a column…" options={columnGroups(columnOptions(ix, p.tablesHere, mappedColumns))} onValueChange={(id) => void addColumn(id)} data-testid="select-add-source-column" />
          </Field>
        )}
      </Fold>
      )}
      {PANEL_SECTIONS.attributeFeeds.map((S, i) => (
        <S key={i} attribute={a} />
      ))}
      {/* slice 18 (item 1): "Calculated from", both levels */}
      <CalculationSection attribute={a} />

      {copies.length > 0 && (
        <Fold title="Copies" count={copies.length} testId="fold-attribute-copies">
          <LongList
            items={copies}
            testId="list-attribute-copies"
            text={(c) => c.label}
            render={(c) => (
              <Li key={c.id} onClick={() => p.goAttribute(c.id)} testId="item-attribute-copy">
                <span className="truncate font-mono text-xs">{c.label}</span>
              </Li>
            )}
          />
        </Fold>
      )}

      {p.editable && (
        <Actions>
          {deleteParts.also || deleteParts.then ? (
            // With mappings or copies it still asks (slice 1b, item 13; slice 10c, F7); without, it goes at once with Undo
            // in the toast.
            <ConfirmDelete
              label="Delete attribute"
              also={deleteParts.also}
              then={deleteParts.then}
              onConfirm={() => void remove()}
              testId="button-delete-attribute"
            />
          ) : (
            <button type="button" className={buttonVariants({ variant: "danger" })} onClick={() => void remove()} data-testid="button-delete-attribute">
              Delete attribute
            </button>
          )}
        </Actions>
      )}
    </div>
  );
}

function ParamField({
  label,
  value,
  onSave,
  disabled,
  testId,
  version,
}: {
  label: string;
  value: number | null;
  onSave: FieldSave<number | null>;
  disabled?: boolean;
  testId: string;
  /** The shown version of the attribute (`useDraft`'s `version`). */
  version: number;
}) {
  // the text is the draft (slice 13); only a whole number or nothing is saved
  const { bind, defaultValue: initial, commit, keyDown, mark, takeStored, keepMine } = useDraft<HTMLInputElement>(value === null ? "" : String(value), (t) => onSave(t === "" ? null : Number(t)), {
    readOnly: disabled,
    version,
    prepare: (t) => {
      const n = toNumber(t);
      return n === null ? "" : Number.isInteger(n) ? String(n) : null;
    },
  });
  return (
    <>
    <input
      ref={bind}
      type="number"
      min={0}
      aria-label={label}
      title={label}
      placeholder={label}
      defaultValue={initial}
      disabled={disabled}
      data-testid={testId}
      // 84 px, not the input's usual full width (which made the type's parameters run out of the panel)
      className={`${inputVariants({ size: "sm" }).replace("w-full", "w-[84px]")} flex-none`}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        keyDown(e);
      }}
      onBlur={commit}
    />
    {mark && (
      <div className="basis-full">
        <DraftLine mark={mark} onUse={takeStored} onKeep={keepMine} />
      </div>
    )}
    </>
  );
}

