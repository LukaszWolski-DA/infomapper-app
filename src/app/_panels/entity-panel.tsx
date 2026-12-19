"use client";

// The entity panel (prototype insEntity): name (focused right after “+”, D-46), stereotype, concept, definition
// (rich text in the editor dialog, slice 4a), attributes with their sources and “Add attribute”, feeding sources (placed beside the card,
// “Add the N missing to this canvas”, B-08), relationships,
// “Remove from this canvas” and “Delete from model…” with the impact dialog (D-47).

import { ROW_NAME_WINS, ROW_PHYSICAL } from "@/ui/components/list-row";
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { addAttributeAction, updateEntityAction } from "@/app/_actions/model";
import type { UpdateEntityInput } from "@/domain/commands/entity";
import { useAction } from "@/app/_components/use-action";
import { useModules } from "@/app/_components/modules";
import { PANEL_SECTIONS } from "@/compose/panels";
import { CanvasUiCtx } from "@/canvas/context";
import type { Uuid } from "@/domain/ids";
import type { Entity } from "@/domain/types";
import { stereotypeIndex } from "@/domain/model/stereotypes";
import { useToast } from "@/ui/components/toast";
import { RichTextField } from "@/ui/rich-text/rich-text-field";
import { DeleteEntityDialog } from "./delete-entity-dialog";
import { Actions, Field, fieldKey, Fold, Hint, Kind, Li, LongList, TextField, useChoice } from "./fields";
import { AddContextButton, ShowOnCanvas } from "./show-on-canvas";
import { buttonVariants } from "@/ui/components/button";
import { usePanel } from "./inspector";
import { ItemLabels } from "./item-labels";
import { OnCanvases } from "./on-canvases";
import { CardFrame } from "./card-frame";
import { NotesHere } from "./notes-here";
import { useMoveAttribute } from "./move-attribute";
import { feedingSources, inputsLabel } from "./model-index";
import { usePanels } from "./panels-context";
import { RequirementsSection } from "./requirements-section";
import { ChecksBox } from "./checks-box";
import { Select } from "@/ui/components/select";


/** `cardId` is null when the entity has no card on this canvas (a go-to link's fallback, slice 4a): its panel only. */
export function EntityPanel({ entity: e, cardId }: { entity: Entity; cardId: Uuid | null }) {
  const p = usePanel();
  const modules = useModules();
  const role = modules.roles[e.id];
  // a fact's or a dimension's rows are fed by a module (slice 15c, C10): its list's title, texts and counts
  const feed = role?.feed;
  const feedOf = (id: Uuid) => (feed ? (modules.rowFeeds[id]?.list ?? "") : (ix.mappingsOf.get(id) ?? []).map((m) => inputsLabel(ix, m.id)).join(", "));
  const move = useMoveAttribute(p.ix, p.workspaceId);
  /** Dragging in the attribute list: which attribute, and where it would go. */
  const [order, setOrder] = useState<{ dragging: string | null; over: { id: string; after: boolean } | null }>({ dragging: null, over: null });
  const ui = useContext(CanvasUiCtx);
  const { run, saveRow } = useAction();
  const toast = useToast();
  const { nameFocus, setNameFocus } = usePanels();
  const nameRef = useRef<HTMLInputElement>(null);
  const [deleting, setDeleting] = useState(false);
  const ix = p.ix;
  const attributes = ix.attributesOf.get(e.id) ?? [];
  const feeds = feedingSources(ix, e.id);
  /** Feeding sources not on this canvas, to place on the left of the card (B-08). */
  const missing = feeds.filter((f) => !p.cardOf(f.table.id)).map((f) => ({ target: { sourceTableId: f.table.id }, rows: (ix.columnsOf.get(f.table.id) ?? []).length }));
  const relationships = ix.model.relationships.filter((r) => r.from_entity_id === e.id || r.to_entity_id === e.id);

  useEffect(() => {
    if (!cardId || nameFocus !== cardId) return;
    nameRef.current?.focus();
    nameRef.current?.select();
    setNameFocus(null);
  }, [nameFocus, cardId, setNameFocus]);

  async function save(change: Omit<UpdateEntityInput, "entityId" | "expectedVersion">) {
    const result = await saveRow(e, (v) => updateEntityAction(p.workspaceId, { entityId: e.id, expectedVersion: v, ...change }));
    if (result.ok && result.value.warning) toast(result.value.warning);
    return result;
  }
  // choice fields show the newest stored value after a refusal (slice 13, R4)
  const stereotype = useChoice(e.stereotype, (s) => save({ stereotype: s }), e.version);
  const concept = useChoice(e.concept_id, (c) => save({ conceptId: c }), e.version);
  // the workspace's stereotypes in the list's order, value the code and text the name (slice 24, item 10, F24)
  const stereotypes = useMemo(() => stereotypeIndex(ix.model.stereotypes), [ix.model.stereotypes]);
  const stereotypeOptions = stereotypes.of(stereotype.value)
    ? stereotypes.live
    : [...stereotypes.live, { code: stereotype.value, name: stereotypes.name(stereotype.value), definition: null }];
  const stereotypeDefinition = stereotypes.definition(stereotype.value);

  const saveDefinition = (html: string) => saveRow(e, (v) => updateEntityAction(p.workspaceId, { entityId: e.id, expectedVersion: v, definition: html }));

  async function addAttribute() {
    const sent = ui.selectionNow();
    const result = await run(() => addAttributeAction(p.workspaceId, { entityId: e.id }));
    if (!result.ok) return;
    const id = result.value.attributeId;
    // a selection made while the add was on its way stays, and so does the focus (fix/late-selection-remaining)
    if (ui.selectMade(sent, cardId ? { t: "row", cardId, id } : { t: "element", kind: "attribute", id })) setNameFocus(id);
  }

  return (
    <div data-testid="panel-entity">
      {/* slice 49 (Łukasz, 10 December 2026): the kind line names the stored stereotype ("Entity · Object"); a fact or a
          dimension has its role instead of a stereotype, its line stays "Entity" */}
      <Kind action={<><ShowOnCanvas target={{ t: "entity", id: e.id }} /><AddContextButton targetId={e.id} /></>} title={e.name}>
        {!role && e.stereotype ? `Entity · ${stereotypes.name(e.stereotype)}` : "Entity"}
      </Kind>
      {/* slice 20 (PRD item 6): its own model checks and its attributes' */}
      <ChecksBox of={{ t: "entity", id: e.id }} />
      <Field label="Name" htmlFor="f-en">
        <TextField key={fieldKey(e.id, "name")} version={e.version} id="f-en" value={e.name} required readOnly={!p.editable} onSave={(name) => save({ name })} testId="input-entity-name" inputRef={nameRef} keep={{ key: fieldKey(e.id, "name"), field: "Name", object: e.name }} />
      </Field>
      <Field label="Alias" htmlFor="f-ealias">
        <TextField key={fieldKey(e.id, "alias")} version={e.version} id="f-ealias" value={e.alias ?? ""} readOnly={!p.editable} placeholder="Another name, e.g. a translation" onSave={(alias) => save({ alias })} testId="input-entity-alias" keep={{ key: fieldKey(e.id, "alias"), field: "Alias", object: e.name }} />
      </Field>
      <div className="grid grid-cols-2 gap-2.5">
        {role ? (
          // a fact or dimension has its role, not a stereotype (slice 15a, D-67, Q4): read only
          <Field label="Role">
            <div className="flex min-h-7 items-center py-1" data-testid="text-entity-role">
              <span className="flex items-center gap-1 font-semibold" title={role.title}>
                <span className={`im-mark ${role.mark}`} aria-hidden />
                {role.text}
              </span>
            </div>
          </Field>
        ) : (
        <Field label="Stereotype" htmlFor="f-es">
          <Select
            key={fieldKey(e.id, "stereotype")}
            id="f-es"
            value={stereotype.value}
            disabled={!p.editable}
            data-testid="select-entity-stereotype"
            onValueChange={(v) => stereotype.choose(v)}
            options={stereotypeOptions.map((s) => ({ value: s.code, label: s.name, description: s.definition ?? undefined }))}
          />
        </Field>
        )}
        <Field label="Concept" htmlFor="f-ec">
          <Select
            key={fieldKey(e.id, "concept")}
            id="f-ec"
            value={concept.value}
            disabled={!p.editable}
            data-testid="select-entity-concept"
            onValueChange={(v) => concept.choose(v)}
            options={ix.model.concepts.map((c) => ({ value: c.id, label: c.name, dot: c.color }))}
          />
        </Field>
      </div>
      {/* slice 49 (S49-02, LF-8): the stereotype's description under both fields, the panel's full width */}
      {!role && stereotypeDefinition && (
        <div className="mt-1.5 text-small text-im-ink-3" data-testid="text-entity-stereotype-definition">
          {stereotypeDefinition}
        </div>
      )}
      <RichTextField
        key={fieldKey(e.id, "definition")}
        label="Definition"
        html={e.definition_html}
        text={e.definition_text}
        empty="What this entity means for the business. Click to write it."
        editable={p.editable}
        subtitle="Entity definition"
        title={e.name}
        onSave={saveDefinition}
        testId="field-entity-definition"
      />
      {/* the modules' sections (slice 15b): a fact's or a dimension's */}
      {PANEL_SECTIONS.entity.map((S, i) => (
        <S key={i} entity={e} />
      ))}

      <ItemLabels target={{ kind: "entity", id: e.id }} />

      <Fold title={feed?.list ?? "Attributes and their sources"} count={attributes.length}>
        {attributes.length ? (
          <LongList
            items={attributes}
            testId="list-entity-attributes"
            text={(a) => `${a.name} ${feedOf(a.id)}`}
            render={(a) => {
              // slice 18: a calculated attribute without a mapping or feed of its own says so
              const fed = feedOf(a.id) || (ix.derivations.isCalculated(a.id) ? "calculated" : "");
              const meta = fed ? <span className="font-mono text-xs">{fed}</span> : <span className="italic">{feed?.none ?? "unmapped"}</span>;
              if (!p.editable) {
                return (
                  <Li key={a.id} onClick={() => p.goAttribute(a.id)} meta={meta} physical={fed}>
                    {a.name}
                  </Li>
                );
              }
              // Drag to reorder (D-36, prototype .li.ord): the line above or below shows where it goes.
              const hint = order.over?.id === a.id ? (order.over.after ? "shadow-[inset_0_-2px_0_var(--im-logical)]" : "shadow-[inset_0_2px_0_var(--im-logical)]") : "";
              return (
                <div
                  key={a.id}
                  draggable
                  data-testid="attribute-order-item"
                  data-attribute={a.id}
                  className={`flex w-full cursor-grab items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-im-hover ${hint} ${order.dragging === a.id ? "text-im-ink-3" : ""}`}
                  onClick={() => p.goAttribute(a.id)}
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", `attrorder:${a.id}`);
                    setOrder({ dragging: a.id, over: null });
                  }}
                  onDragOver={(e) => {
                    if (!order.dragging) return;
                    e.preventDefault();
                    const r = e.currentTarget.getBoundingClientRect();
                    const after = e.clientY >= r.top + r.height / 2;
                    if (order.over?.id !== a.id || order.over.after !== after) setOrder({ dragging: order.dragging, over: { id: a.id, after } });
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const from = attributes.findIndex((x) => x.id === order.dragging);
                    const target = attributes.findIndex((x) => x.id === a.id);
                    let to = order.over?.after ? target + 1 : target;
                    if (from < to) to--;
                    const id = order.dragging;
                    setOrder({ dragging: null, over: null });
                    if (id && from >= 0) void move(id, to);
                  }}
                  onDragEnd={() => setOrder({ dragging: null, over: null })}
                >
                  <span className="w-3 flex-none text-[11px] tracking-[-2px] text-im-ink-3" aria-hidden data-grip>
                    ⋮⋮
                  </span>
                  {/* slice 38 (S38-05): the name wins, the physical names shorten, their full text in the title */}
                  <span className={ROW_NAME_WINS}>{a.name}</span>
                  <span className={ROW_PHYSICAL} title={fed || undefined}>
                    {meta}
                  </span>
                </div>
              );
            }}
          />
        ) : (
          <Hint>No attributes yet.</Hint>
        )}
        {p.editable && (
          <div className="mt-2 flex gap-2">
            <button type="button" className={buttonVariants({ size: "sm" })} onClick={() => void addAttribute()} data-testid="button-add-attribute">
              Add attribute
            </button>
          </div>
        )}
      </Fold>

      {/* slice 15d (D14): a fact's or a dimension's "Fed from concepts" stands where "Feeding sources" does */}
      {role && PANEL_SECTIONS.entityFeeds.map((S, i) => <S key={i} entity={e} />)}
      {!role && (
      <Fold title="Feeding sources" count={feeds.length}>
        {feeds.length ? (
          <LongList
            items={feeds}
            text={(f) => f.table.name}
            render={({ table, mappings }) => {
              const here = p.cardOf(table.id);
              const dot = here ? "bg-im-physical" : p.elsewhere(table.id) ? "shadow-[inset_0_0_0_1.5px_var(--im-ink-3)]" : "";
              return (
                <Li
                  key={table.id}
                  title={here ? "On this canvas. Click to show it." : "Click to place it next to this card."}
                  onClick={() =>
                    here
                      ? (ui.select({ t: "card", id: here }), ui.centerOn(here))
                      : cardId
                        ? ui.placeBeside([{ target: { sourceTableId: table.id }, rows: (ix.columnsOf.get(table.id) ?? []).length }], cardId, "left")
                        : ui.place({ sourceTableId: table.id }, (ix.columnsOf.get(table.id) ?? []).length)
                  }
                  meta={`${ix.systemName.get(table.source_system_id) ?? ""}, ${mappings} mapping${mappings === 1 ? "" : "s"}`}
                >
                  <span className="flex items-center gap-2">
                    <span className={`size-[7px] flex-none rounded-full ${dot}`} />
                    <span className="truncate font-mono text-xs">{table.name}</span>
                  </span>
                </Li>
              );
            }}
          />
        ) : (
          <Hint>No source table maps into this entity yet.</Hint>
        )}
        {p.editable && cardId && missing.length > 0 && (
          <div className="mt-2 flex gap-2">
            <button type="button" className={buttonVariants({ size: "sm" })} onClick={() => ui.placeBeside(missing, cardId, "left")} data-testid="button-feed-all">
              {missing.length === feeds.length ? "Add all to this canvas" : `Add the ${missing.length} missing to this canvas`}
            </button>
          </div>
        )}
      </Fold>
      )}

      {relationships.length > 0 && (
        <Fold title="Relationships" count={relationships.length}>
          <LongList
            items={relationships}
            text={(r) => `${ix.entity.get(r.from_entity_id)?.name} ${r.label ?? ""} ${ix.entity.get(r.to_entity_id)?.name}`}
            render={(r) => (
              <Li key={r.id} onClick={() => ui.select({ t: "rel", id: r.id })}>
                {ix.entity.get(r.from_entity_id)?.name} {r.label || "relates to"} {ix.entity.get(r.to_entity_id)?.name}
              </Li>
            )}
          />
        </Fold>
      )}

      <RequirementsSection target={{ kind: "entity", id: e.id }} />
      {cardId && <NotesHere pin={{ cardId }} />}
      <OnCanvases kind="entity" targetId={e.id} cardId={cardId} />
      {cardId && <CardFrame cardId={cardId} kind="ent" />}

      {p.editable && (
        <Actions>
          {cardId ? (
            <button type="button" className={buttonVariants()} onClick={() => ui.remove(cardId)} data-testid="button-remove-card">
              {p.live ? "Remove from this canvas (unlabel)…" : "Remove from this canvas"}
            </button>
          ) : (
            // slice 4b-2, item 16 (prototype add-card): where “Remove from this canvas” stands when the card is not here
            <button type="button" className={buttonVariants()} onClick={() => ui.addToCanvas({ entityId: e.id }, attributes.length)} data-testid="button-add-card">
              Add to this canvas
            </button>
          )}
          <button type="button" className={buttonVariants({ variant: "danger" })} onClick={() => setDeleting(true)} data-testid="button-delete-entity">
            Delete from model…
          </button>
        </Actions>
      )}
      {deleting && <DeleteEntityDialog entity={e} onClose={() => setDeleting(false)} />}
    </div>
  );
}
