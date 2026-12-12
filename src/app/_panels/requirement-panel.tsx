"use client";

// The requirement panel (slice 4a, PRD items 23–27, prototype insReq): ID and kind, name, description (rich text with
// its kind's template), Rule or Check and “When it fails” by kind, status and priority, owner and external reference,
// “Part of” (never a cycle) and “Broken down into”, coverage with its gaps, what it traces to, and “Delete
// requirement”. Reviewers change the status only; readers and archived workspaces nothing. Slice 4b-2 (items 7, 13):
// “Place its card on this canvas” or “Remove its card from this canvas”. Everything comes from the requirement index.

import { useContext, useEffect, useRef } from "react";
import { deleteRequirementAction, setRequirementStatusAction, unlinkRequirementAction, updateRequirementAction } from "@/app/_actions/requirement";
import { useAction } from "@/app/_components/use-action";
import { CanvasUiCtx } from "@/canvas/context";
import type { UpdateRequirementInput } from "@/domain/commands/requirement";
import { targetOf } from "@/domain/model/labels";
import { templateHtml } from "@/domain/model/requirement-templates";
import { coverageText } from "./requirement-ui";
import { coverageParts, ENTITY_GAP_REASON, GAP_REASONS, NOT_FED_REASON, fourEyesRequirementMessage, KIND_NAMES, PRIORITY_NAMES, STATUS_NAMES, usesExpression, usesSeverity } from "@/domain/model/requirements";
import { REQUIREMENT_KINDS, REQUIREMENT_PRIORITIES, REQUIREMENT_STATUSES, type Requirement, type RequirementLink } from "@/domain/types";
import { NAME_REQUIRED } from "@/domain/validation";
import { useToast } from "@/ui/components/toast";
import { RichTextField } from "@/ui/rich-text/rich-text-field";
import { Actions, Field, Hint, Kind, List, Note, Section, Seg, TextArea, TextField, fieldKey, useChoice } from "./fields";
import { ShowOnCanvas } from "./show-on-canvas";
import { HelpTerm } from "@/ui/help-term";
import { buttonVariants } from "@/ui/components/button";
import { usePanel } from "./inspector";
import { attributeLabel, columnLabel, inputsLabel } from "./model-index";
import { usePanels } from "./panels-context";
import { requirementNameFocus } from "./requirements-section";
import { Select } from "@/ui/components/select";
import { iconButtonVariants } from "@/ui/components/icon-button";
import { cn } from "@/ui/lib/utils";

type Field = UpdateRequirementInput["field"];
type Value<F extends Field> = Extract<UpdateRequirementInput, { field: F }>["value"];

const TYPE: Record<string, string> = { entity: "entity", attribute: "attribute", mapping: "mapping", source_table: "table", source_column: "column" };

export function RequirementPanel({ requirement: r }: { requirement: Requirement }) {
  const p = usePanel();
  const ui = useContext(CanvasUiCtx);
  const { run, saveRow } = useAction();
  const { nameFocus, setNameFocus } = usePanels();
  const toast = useToast();
  const nameRef = useRef<HTMLInputElement>(null);
  const ix = p.ix;
  const coverage = p.rx.coverage(r.id);
  const links = p.rx.linksOf(r.id);
  const children = p.rx.children(r.id);

  useEffect(() => {
    if (nameFocus !== requirementNameFocus(r.id)) return;
    nameRef.current?.focus();
    nameRef.current?.select();
    setNameFocus(null);
  }, [nameFocus, r.id, setNameFocus]);

  /** Saves one field; the answer tells the field whether it was stored, and why not (slice 13). */
  const save = <F extends Field>(field: F, value: Value<F>) =>
    saveRow(r, (v) => updateRequirementAction(p.workspaceId, { requirementId: r.id, expectedVersion: v, field, value } as UpdateRequirementInput));
  // a refused text field keeps its draft, a choice shows the newest stored value (slice 13, D-66); an empty name goes
  // back with the server's message (D-59, F14), an empty key goes to the server, which refuses it ("Enter a key.")
  const kind = useChoice(r.kind, (k) => save("kind", k), r.version);
  const parent = useChoice(r.parent_id ?? "", (id) => save("parent_id", id || null), r.version);
  const setStatus = (status: string) =>
    void saveRow(r, (v) => setRequirementStatusAction(p.workspaceId, { requirementId: r.id, expectedVersion: v, status }));
  async function remove() {
    const result = await saveRow(r, (v) => deleteRequirementAction(p.workspaceId, { requirementId: r.id, expectedVersion: v }), (x) => x.message, { undoable: true, deletes: true });
    if (result.ok) ui.deselectDeleted(result.deleted);
  }
  const unlink = (k: RequirementLink) =>
    void run(() => unlinkRequirementAction(p.workspaceId, { requirementLinkId: k.id, expectedVersion: k.version }), "Unlinked.", { undoable: true });

  // “Part of”: every requirement that is not this one or below it
  const below = new Set<string>([r.id]);
  const queue = [r.id];
  while (queue.length) {
    for (const c of p.rx.children(queue.shift()!)) {
      if (below.has(c.id)) continue;
      below.add(c.id);
      queue.push(c.id);
    }
  }
  const parents = p.rx.requirements.filter((x) => !below.has(x.id));

  // slice 4b-1 (PRD item 11): entity items first, then attribute items as before; a click goes to the element
  const gaps = [
    ...coverage.entityGaps.map((id) => ({ id, why: ENTITY_GAP_REASON, mapped: false, label: ix.entity.get(id)?.name ?? "", go: () => p.goEntity(id) })),
    // slice 15d (D5, Y1, Y3, option A): a fact's or a dimension's attribute is "not fed"; with approved mappings or feeds
    // the reason says why they do not count, the same set at both levels
    ...coverage.notMapped.map((id) => ({ id, why: p.rx.isDimensional(id) ? NOT_FED_REASON : "unmapped", mapped: false, label: attributeLabel(ix, id), go: () => p.goAttribute(id) })),
    ...coverage.notApproved.map((id) => ({ id, why: GAP_REASONS[p.rx.gapReason(id) ?? "none"], mapped: true, label: attributeLabel(ix, id), go: () => p.goAttribute(id) })),
  ];
  const traced = (k: RequirementLink) => {
    const t = targetOf(k);
    if (!t) return null;
    const name =
      t.kind === "entity"
        ? ix.entity.get(t.id)?.name
        : t.kind === "attribute"
          ? ix.attribute.has(t.id) && attributeLabel(ix, t.id)
          : t.kind === "mapping"
            ? ix.mapping.has(t.id) && `${inputsLabel(ix, t.id)} → ${attributeLabel(ix, ix.mapping.get(t.id)!.attribute_id)}`
            : t.kind === "source_table"
              ? ix.table.get(t.id)?.name
              : ix.column.has(t.id) && columnLabel(ix, t.id);
    if (!name) return null;
    const go = { entity: p.goEntity, attribute: p.goAttribute, mapping: p.goMapping, source_table: p.goTable, source_column: p.goColumn }[t.kind];
    return { name, type: TYPE[t.kind]!, go: () => go(t.id), mono: t.kind !== "entity" && t.kind !== "attribute" };
  };
  const rid = r.id;
  const kindName = KIND_NAMES[r.kind].toLowerCase();

  return (
    <div data-testid="panel-requirement" data-version={r.version}>
      <Kind action={<ShowOnCanvas target={{ t: "req", id: r.id }} />} title={`${r.key} ${r.name}`}>
        Requirement
      </Kind>
      <div className="grid grid-cols-2 gap-2.5">
        <Field label="ID" htmlFor="f-rqk">
          <TextField key={fieldKey(rid, "key")} version={r.version} id="f-rqk" value={r.key} mono readOnly={!p.editable} onSave={(key) => save("key", key)} testId="input-req-key" keep={{ key: fieldKey(rid, "key"), field: "ID", object: r.key }} />
        </Field>
        <Field label="Kind" htmlFor="f-rqkind" help="requirementKind">
          <Select key={fieldKey(rid, "kind")} id="f-rqkind" value={kind.value} disabled={!p.editable} onValueChange={(v) => kind.choose(v as Requirement["kind"])} data-testid="select-req-kind" options={REQUIREMENT_KINDS.map((k) => ({ value: k, label: KIND_NAMES[k] }))} />
        </Field>
      </div>
      <Field label="Name" htmlFor="f-rqn">
        <TextField key={fieldKey(rid, "name")} version={r.version} id="f-rqn" inputRef={nameRef} value={r.name} readOnly={!p.editable} onSave={(name) => save("name", name)} required onEmpty={() => toast(NAME_REQUIRED, "refusal")} testId="input-req-name" keep={{ key: fieldKey(rid, "name"), field: "Name", object: r.key }} />
      </Field>
      <RichTextField
        key={fieldKey(rid, "description")}
        label="Description"
        html={r.description_html}
        text={r.description_text}
        empty={`No description yet. Click to write it; a ${kindName} template guides you.`}
        editable={p.editable}
        subtitle={`${r.key} · ${KIND_NAMES[r.kind]}`}
        title={`${r.name}: description`}
        template={templateHtml(r.kind)}
        onSave={(html) => save("description", html)}
        testId="field-req-description"
      />
      {usesExpression(r.kind) && (
        <Field label={r.kind === "dq_rule" ? "Check" : "Rule"} htmlFor="f-rqe">
          <TextArea
            key={fieldKey(rid, "expression")}
            version={r.version}
            id="f-rqe"
            code
            value={r.expression ?? ""}
            readOnly={!p.editable}
            placeholder="An expression or plain words"
            onSave={(text) => save("expression", text)}
            keep={{ key: fieldKey(rid, "expression"), field: r.kind === "dq_rule" ? "Check" : "Rule", object: r.key }}
            data-testid="input-req-expression"
          />
        </Field>
      )}
      {usesSeverity(r.kind) && (
        <Field label="When it fails">
          <Seg value={r.severity ?? "warn"} options={[["warn", "Warn"], ["block", "Block the load"]] as const} disabled={!p.editable} onChange={(s) => void save("severity", s)} testId="seg-req-severity" />
        </Field>
      )}
      <Field label="Status">
        <Seg value={r.status} options={REQUIREMENT_STATUSES.map((s) => [s, STATUS_NAMES[s]] as const)} disabled={!p.canSetStatus} onChange={setStatus} testId="seg-req-status" />
      </Field>
      {/* as the mapping panel's four-eyes note: Agreed stays clickable, the server refuses (AD-06) */}
      {p.fourEyes && p.canSetStatus && r.status !== "agreed" && p.requirementAuthors[r.id] === p.userId && (
        <Note warn testId="note-req-four-eyes">
          {fourEyesRequirementMessage(r.key)}
        </Note>
      )}
      <Field label="Priority">
        <Seg value={r.priority} options={REQUIREMENT_PRIORITIES.map((s) => [s, PRIORITY_NAMES[s]] as const)} disabled={!p.editable} onChange={(s) => void save("priority", s)} testId="seg-req-priority" />
      </Field>
      <div className="grid grid-cols-2 gap-2.5">
        <Field label="Owner" htmlFor="f-rqo">
          <TextField key={fieldKey(rid, "owner")} version={r.version} id="f-rqo" value={r.owner_name ?? ""} readOnly={!p.editable} onSave={(owner) => save("owner_name", owner || null)} testId="input-req-owner" keep={{ key: fieldKey(rid, "owner"), field: "Owner", object: r.key }} />
        </Field>
        <Field label="External reference" htmlFor="f-rqr">
          <TextField key={fieldKey(rid, "ref")} version={r.version} id="f-rqr" value={r.external_ref ?? ""} readOnly={!p.editable} placeholder="e.g. JIRA-481" onSave={(ref) => save("external_ref", ref || null)} testId="input-req-ref" />
        </Field>
      </div>
      <Field label="Part of" htmlFor="f-rqp" help="partOf">
        <Select
          key={fieldKey(rid, "parent")}
          id="f-rqp"
          value={parent.value}
          disabled={!p.editable}
          onValueChange={(v) => parent.choose(v)}
          data-testid="select-req-parent"
          options={[{ value: "", label: "None (top level)" }, ...parents.map((x) => ({ value: x.id, label: `${x.key}  ${x.name}` }))]}
        />
      </Field>
      {children.length > 0 && (
        <p className="mt-1.5 text-im-ink-2" data-testid="text-req-children">
          Broken down into{" "}
          {children.map((c, i) => (
            <span key={c.id}>
              {i > 0 && ", "}
              <button type="button" className="font-mono text-im-req hover:underline" onClick={() => p.goRequirement(c.id)} data-testid="link-req-child">
                {c.key}
              </button>
            </span>
          ))}
          .
        </p>
      )}

      {/* slice 55 (D-T7): a Section has no help of its own; the "?" stands beside the heading's text */}
      <Section>
        <span className="flex items-center gap-0.5">
          Coverage
          <HelpTerm term="coverage" label="Coverage" />
        </span>
      </Section>
      {/* slice 4b-1 (PRD items 10–11): coverage counts items, entities and attributes; the tooltip names the parts */}
      <div className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-0.5 text-im-ink-2" data-testid="grid-req-coverage">
        <span>In scope</span>
        <span className="text-right font-semibold text-im-ink" title={coverageParts(coverage.parts)} data-testid="text-req-coverage">
          {coverageText(coverage.covered.length, coverage.total)}
        </span>
        {coverage.parts.entities > 0 && (
          <>
            <span>Entities without an approved mapping</span>
            <span className="text-right">{coverage.entityGaps.length}</span>
          </>
        )}
        <span>Mapped, not approved yet</span>
        <span className="text-right">{coverage.notApproved.length}</span>
        <span>Not mapped</span>
        <span className="text-right">{coverage.notMapped.length}</span>
      </div>
      {gaps.length > 0 && (
        <List testId="list-req-gaps">
          {gaps.map((g) => (
            <button key={g.id} type="button" className="mt-0.5 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-im-hover" onClick={g.go} data-testid="item-req-gap" data-why={g.why}>
              <span className={`size-2.5 flex-none rounded-full ${g.mapped ? "bg-im-warn" : "shadow-[inset_0_0_0_1.5px_var(--im-ink-3)]"}`} />
              <span className="min-w-0 flex-1 truncate">{g.label}</span>
              <span className="whitespace-nowrap text-small text-im-ink-3">{g.why}</span>
            </button>
          ))}
        </List>
      )}

      <Section>Traces to</Section>
      {links.length ? (
        <List testId="list-req-traces">
          {links.map((k) => {
            const t = traced(k);
            if (!t) return null;
            return (
              <div key={k.id} className="flex items-center gap-1 rounded-md hover:bg-im-hover" data-testid="item-req-trace" data-type={t.type}>
                <button type="button" className={`min-w-0 flex-1 truncate px-2 py-1.5 text-left ${t.mono ? "font-mono text-xs" : ""}`} onClick={t.go}>
                  {t.name}
                </button>
                <span className="whitespace-nowrap text-small text-im-ink-3">{t.type}</span>
                {p.editable && (
                  <button type="button" className={cn(iconButtonVariants({ size: "xs" }), "mr-1 flex-none text-im-ink-3 enabled:hover:bg-im-surface enabled:hover:text-im-warn")} aria-label="Unlink" title="Unlink" onClick={() => unlink(k)} data-testid="button-trace-unlink">
                    ×
                  </button>
                )}
              </div>
            );
          })}
        </List>
      ) : (
        <Hint>Nothing yet. Link it from the panel of an entity, attribute, mapping, table or column.</Hint>
      )}

      {p.editable && (
        <Actions>
          {ui.requirementCard(r.id) ? (
            <button type="button" className={buttonVariants()} onClick={() => ui.removeRequirementCard(r.id)} data-testid="button-requirement-uncard">
              Remove its card from this canvas
            </button>
          ) : (
            <button type="button" className={buttonVariants()} onClick={() => ui.placeRequirementCard(r.id)} data-testid="button-requirement-card">
              Place its card on this canvas
            </button>
          )}
          <button type="button" className={buttonVariants({ variant: "danger" })} onClick={() => void remove()} data-testid="button-delete-requirement">
            Delete requirement
          </button>
        </Actions>
      )}
    </div>
  );
}
