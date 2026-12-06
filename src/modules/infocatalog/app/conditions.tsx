"use client";

// Conditions and the query line (slice 40, S40-04; the prototype's layout B: `.pf-cond`, `+ Condition`, `.pf-qline`).
// While the filters are open: each condition a chip (green for "has", orange for "has no") that opens it for a change,
// with ✕; "+ Condition" opens the dialog (Has / Has no × a layer × an optional "where" with its values); the query line
// says the whole filter in one line with "Copy". The page asks the server for every change; nothing here evaluates.

import { useState } from "react";
import { Button, buttonVariants } from "@/ui/components/button";
import { Check } from "@/ui/components/check";
import { ADD_CONDITION, CONDITION_EDIT, CONDITION_REMOVE, conditionChipVariants } from "@/ui/components/chip";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/ui/components/dialog";
import { Field } from "@/ui/components/field";
import { Segmented } from "@/ui/components/segmented";
import { Select } from "@/ui/components/select";
import { cn } from "@/ui/lib/utils";
import { CONDITION_LAYERS, conditionOptionsFor, conditionToken, type Condition, type ConditionLayer } from "../domain/conditions";
import type { CatalogView, ConditionView } from "../domain/view";

export const NO_VALUES = "No values in these results.";
const FIXED_OPTIONS: Readonly<Record<string, readonly { value: string; label: string }[]>> = {
  // slice 44 (S44-04): the two roles, from the domain's fixed values
  "people.role": conditionOptionsFor("people", "role", new Map()),
  "mapping.status": [
    { value: "draft", label: "Draft" },
    { value: "review", label: "In review" },
    { value: "approved", label: "Approved" },
  ],
  "requirement.kind": [
    { value: "need", label: "Business need" },
    { value: "data", label: "Data requirement" },
    { value: "business_rule", label: "Business rule" },
    { value: "dq_rule", label: "Data quality rule" },
    { value: "non_functional", label: "Non-functional" },
  ],
  "requirement.status": [
    { value: "draft", label: "Draft" },
    { value: "agreed", label: "Agreed" },
    { value: "implemented", label: "Implemented" },
    { value: "verified", label: "Verified" },
  ],
  "requirement.priority": [
    { value: "must", label: "Must" },
    { value: "should", label: "Should" },
    { value: "could", label: "Could" },
    { value: "wont", label: "Won't" },
  ],
};

/** The hint under the dialog (the prototype's): what the condition keeps. */
export function conditionHint(c: Condition, valueLabels: readonly string[]): string {
  // slice 44: a person's name counts own or inherited
  if (c.layer === "people") {
    const who = c.field && c.values.length === 1 ? (c.values[0] === "owner" ? "an owner" : "a steward") : "an owner or a steward";
    return `Keeps the items that have ${c.has ? who : `no ${who.replace(/^an? /, "").replace(" or a ", " or ")}`}, set on the item or inherited from its parent.`;
  }
  // slice 45: an entry, whatever it holds
  if (c.layer === "entry") return `Keeps the items that have ${c.has ? "a" : "no"} catalog entry, whatever it holds.`;
  const layer = CONDITION_LAYERS.find((l) => l.key === c.layer)!;
  return `Keeps the items that have ${c.has ? "" : "no "}${layer.label.toLowerCase()}${valueLabels.length ? ` matching: ${valueLabels.join(", ")}` : ""}. For an entity, its attributes' mappings and requirements count too.`;
}

/** The conditions' chips and "+ Condition", while the filters are open. */
export function ConditionChips({ view, onChange }: { view: CatalogView; onChange: (conditions: readonly string[]) => void }) {
  // the dialog: a new condition (null index) or the one at that place
  const [editing, setEditing] = useState<{ at: number | null } | null>(null);
  const tokens = view.conditions.map((c) => c.token);
  const save = (c: Condition) => {
    const t = conditionToken(c);
    const next = editing?.at === null || editing === null ? [...tokens, t] : tokens.map((x, i) => (i === editing.at ? t : x));
    onChange([...new Set(next)]);
    setEditing(null);
  };
  return (
    <div data-testid="row-catalog-conditions" className="flex flex-wrap items-center gap-1.5 pt-2">
      {view.conditions.map((c, i) => (
        <span key={c.token} data-testid="chip-catalog-condition" data-token={c.token} data-has={c.has} className={conditionChipVariants({ has: c.has })}>
          <button type="button" data-testid="button-condition-edit" className={CONDITION_EDIT} title={c.label} onClick={() => setEditing({ at: i })}>
            {c.label}
          </button>
          <button type="button" data-testid="button-condition-remove" aria-label={`Remove: ${c.label}`} className={CONDITION_REMOVE} onClick={() => onChange(tokens.filter((t) => t !== c.token))}>
            ✕
          </button>
        </span>
      ))}
      <button type="button" data-testid="button-catalog-add-condition" className={ADD_CONDITION} onClick={() => setEditing({ at: null })}>
        + Condition
      </button>
      {editing && <ConditionDialog view={view} start={editing.at === null ? null : view.conditions[editing.at]!} onCancel={() => setEditing(null)} onSave={save} />}
    </div>
  );
}

function ConditionDialog({ view, start, onCancel, onSave }: { view: CatalogView; start: ConditionView | null; onCancel: () => void; onSave: (c: Condition) => void }) {
  const [has, setHas] = useState(start ? start.has : true);
  const [layer, setLayer] = useState<ConditionLayer>((start?.layer as ConditionLayer) ?? "mapping");
  const [field, setField] = useState<string>(start?.field ?? "");
  const [values, setValues] = useState<readonly string[]>(start?.values ?? []);
  const spec = CONDITION_LAYERS.find((l) => l.key === layer)!;
  const options = field ? (FIXED_OPTIONS[`${layer}.${field}`] ?? view.conditionOptions?.[`${layer}.${field}`] ?? []) : [];
  const labels = options.filter((o) => values.includes(o.value)).map((o) => o.label);
  const condition: Condition = { has, layer, field: field || null, values: field ? values : [] };
  const ready = !field || values.length > 0;
  return (
    <Dialog open onOpenChange={(o) => !o && onCancel()}>
      <DialogContent data-testid="dialog-catalog-condition" className="gap-3 border-im-line bg-im-surface text-body text-im-ink sm:max-w-[460px]">
        <DialogTitle className="text-section">{start ? "Change the condition" : "Add a condition"}</DialogTitle>
        <DialogDescription className="sr-only">Keep only the items that have, or have no, an object of one layer.</DialogDescription>
        <Segmented
          testId="seg-condition-has"
          value={has ? "has" : "no"}
          options={[
            ["has", "Has"],
            ["no", "Has no"],
          ]}
          onChange={(v) => setHas(v === "has")}
        />
        <Field label="Layer">
          {({ id }) => (
            <Select
              id={id}
              data-testid="select-condition-layer"
              value={layer}
              onChange={(e) => {
                setLayer(e.currentTarget.value as ConditionLayer);
                setField("");
                setValues([]);
              }}
            >
              {CONDITION_LAYERS.map((l) => (
                <option key={l.key} value={l.key}>
                  {l.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {spec.fields.length > 0 && (
          <Field label="Where">
            {({ id }) => (
              <Select
                id={id}
                data-testid="select-condition-field"
                value={field}
                onChange={(e) => {
                  setField(e.currentTarget.value);
                  setValues([]);
                }}
              >
                <option value="">Any {spec.label.toLowerCase()}</option>
                {spec.fields.map((f) => (
                  <option key={f.key} value={f.key}>
                    {f.label} is…
                  </option>
                ))}
              </Select>
            )}
          </Field>
        )}
        {field && (
          <div data-testid="list-condition-values" className="max-h-[220px] overflow-y-auto rounded-md border border-im-line px-2 py-1">
            {options.length === 0 ? (
              <p className="m-0 py-1 text-small text-im-ink-3">{NO_VALUES}</p>
            ) : (
              options.map((o) => (
                <Check
                  key={o.value}
                  data-testid="check-condition-value"
                  data-value={o.value}
                  checked={values.includes(o.value)}
                  onChange={(e) => {
                    const on = e.currentTarget.checked;
                    setValues((vs) => (on ? [...vs, o.value] : vs.filter((v) => v !== o.value)));
                  }}
                  label={<span className="min-w-0 [overflow-wrap:anywhere]">{o.label}</span>}
                />
              ))
            )}
          </div>
        )}
        <p data-testid="text-condition-hint" className="m-0 text-small text-im-ink-3">
          {conditionHint(condition, labels)}
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" data-testid="button-condition-cancel" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="primary" data-testid="button-condition-save" disabled={!ready} onClick={() => onSave(condition)}>
            {start ? "Apply" : "Add"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** "Query" with the whole filter as one line and "Copy" (read only). */
export function QueryLine({ query, onCopy }: { query: string; onCopy: () => void }) {
  if (!query) return null;
  return (
    <div data-testid="line-catalog-query" className="flex min-w-0 items-center gap-2 pt-2 text-[12px] max-[700px]:flex-wrap">
      <span className="flex-none text-[11px] font-medium uppercase tracking-[.05em] text-im-ink-3">Query</span>
      <code data-testid="text-catalog-query" title={query} className="min-w-0 flex-1 truncate font-mono text-im-ink-2 max-[700px]:basis-full max-[700px]:whitespace-normal max-[700px]:[overflow-wrap:anywhere]">
        {query}
      </code>
      <button type="button" data-testid="button-catalog-query-copy" className={cn(buttonVariants({ variant: "quiet", size: "sm" }), "px-2")} onClick={onCopy}>
        Copy
      </button>
    </div>
  );
}
