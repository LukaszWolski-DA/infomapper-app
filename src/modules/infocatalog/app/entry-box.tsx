"use client";

// The drawer's Catalog box and the entry dialog (slice 42, S42-02 to S42-04; the prototype's `catalogHtml` and
// `editEntry` without owner and steward; step 1's § 2, C1 a, C7 a). The box reads the item's entry as the server sent it
// (a reader of a personal-data item never receives a real value); a writer (`catalogWritable`) gets "Write a catalog
// entry" or "Edit catalog entry", which opens the dialog on the shared `Dialog`. The dialog saves through the page's
// server action (`runCommand`: one transaction, the role and the archive read again) and shows every refusal in itself;
// after "changed meanwhile" it keeps the person's text and saves nothing more. Built from the design system's components
// (D-89): `Button`, `IconButton`, `Input`, `Textarea`, `Segmented`, `Field`, `chipVariants`, `TAG_CHIP`.
// Slice 44 (S44-01, S44-02, R3 a): the dialog's Owner and Data steward, text fields with the organization's names as the
// browser's own suggestions (`<datalist>`), the empty field's placeholder saying what it would inherit; a requirement's
// owner read only; a mapping's line and no fields. "Set owner and steward" opens the dialog with the Owner field focused.

import { useEffect, useId, useRef, useState } from "react";
import { foldText } from "@/domain/catalog/fold";
import { Button, buttonVariants } from "@/ui/components/button";
import { chipVariants, TAG_CHIP } from "@/ui/components/chip";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/ui/components/dialog";
import { Field, FIELD_LABEL } from "@/ui/components/field";
import { IconButton } from "@/ui/components/icon-button";
import { Input, Textarea } from "@/ui/components/input";
import { Segmented } from "@/ui/components/segmented";
import { useToast } from "@/ui/components/toast";
import { LocalMinute } from "@/ui/local-minute";
import { minuteText } from "@/ui/local-time";
import { cn } from "@/ui/lib/utils";
import { ENTRY_TEXTS } from "../domain/entry";
import { BOX_TEXTS, type CatalogBoxView, type EntryExampleView, type EntryView } from "../domain/entry-view";
import { ENTRY_LIMITS } from "../domain/types";
import { RESP_TEXTS, type ResponsibilityView } from "../domain/responsibility-view";

/** The dialog's words (the PRD's and the prototype's). */
export const DIALOG_TEXTS = {
  title: (name: string) => `Catalog entry: ${name}`,
  sentence: "Written in InfoCatalog for the people who use the data. The model's name and definition stay as the modeller keeps them.",
  description: "Description",
  examples: "Examples",
  value: "Value",
  note: "Note",
  addExample: "+ Add an example",
  removeExample: "Remove example",
  tags: "Tags (comma between them)",
  list: (organization: string) => `One list for ${organization}:`,
  emptyList: (organization: string) => `One list for ${organization}. A new tag joins it when you save.`,
  personalData: "Personal data: made-up values only. InfoCatalog cannot check that a value is made up: marking it 'Made up' is your statement.",
  save: "Save",
  cancel: "Cancel",
  saved: "Catalog entry saved.",
  removed: "Catalog entry removed.",
} as const;

/** What the page hands the drawer to save an entry and read the organization's tags (server actions of `src/app`). */
export interface EntryActions {
  save: (input: {
    org: string;
    ref: string;
    version: number | null;
    description: string;
    examples: { value: string; note: string; madeUp: boolean }[];
    tags: string;
    /** Slice 44: absent when the dialog shows no such field (kept as stored). */
    owner?: string;
    steward?: string;
  }) => Promise<{ ok: true } | { ok: false; code: string; message: string; fields?: Record<string, string> }>;
  /** The organization's tags and (slice 44) its people's names, for a writer of the item's workspace. */
  tags: (org: string, ref: string) => Promise<{ ok: true; tags: string[]; people?: string[] } | { ok: false }>;
}

const MADE_UP = [
  ["made", BOX_TEXTS.madeUp],
  ["real", BOX_TEXTS.real],
] as const;

/** The box's content under its heading (the drawer draws the section). */
export function CatalogBoxBody({ box, onEdit, onTag }: { box: CatalogBoxView; onEdit?: () => void; onTag?: (tag: string) => void }) {
  const [shown, setShown] = useState(false);
  if (box.kind === "none")
    return (
      <p data-testid="text-catalog-none" className="m-0 text-im-ink-3">
        {BOX_TEXTS.noEntries}
      </p>
    );
  const e = box.entry;
  const button = box.writable && onEdit && (
    <Button variant="secondary" size="sm" data-testid="button-catalog-edit" className="mt-2.5" onClick={onEdit}>
      {e ? BOX_TEXTS.edit : BOX_TEXTS.write}
    </Button>
  );
  if (!e)
    return (
      <>
        <p data-testid="text-catalog-empty" className="m-0 text-im-ink-3">
          {BOX_TEXTS.empty}
        </p>
        {button}
      </>
    );
  const hidden = box.personalData && !shown;
  return (
    <div data-testid="box-catalog-entry" data-version={e.version}>
      {e.description && (
        <p data-testid="text-catalog-description" className="m-0 whitespace-pre-wrap text-im-ink-2 [overflow-wrap:anywhere]">
          {e.description}
        </p>
      )}
      {e.examples.length > 0 && (
        <div className="mt-2.5">
          <div className="mb-1 text-xs font-medium text-im-ink-2">{BOX_TEXTS.examples}</div>
          {hidden ? (
            <Button variant="quiet" size="sm" data-testid="button-catalog-show-examples" className="-ml-2.5" onClick={() => setShown(true)}>
              {BOX_TEXTS.show}
            </Button>
          ) : (
            <>
              <ul data-testid="list-catalog-examples" className="m-0 flex list-none flex-col gap-1.5 p-0">
                {e.examples.map((x, i) => (
                  <Example key={i} example={x} personalData={box.personalData} />
                ))}
              </ul>
              {box.personalData && (
                <Button variant="quiet" size="sm" data-testid="button-catalog-hide-examples" className="-ml-2.5 mt-1" onClick={() => setShown(false)}>
                  {BOX_TEXTS.hide}
                </Button>
              )}
            </>
          )}
        </div>
      )}
      {e.tags.length > 0 && (
        <div data-testid="list-catalog-tags" className="mt-2.5 flex flex-wrap gap-1">
          {e.tags.map((t) =>
            onTag ? (
              <button key={t} type="button" data-testid="button-catalog-tag" data-tag={t} title={`Search for #${t}`} className={TAG_CHIP} onClick={() => onTag(t)}>
                #{t}
              </button>
            ) : (
              <span key={t} data-testid="button-catalog-tag" data-tag={t} className={cn(chipVariants({ tone: "neutral" }), "h-auto min-h-[22px] whitespace-normal [overflow-wrap:anywhere]")}>
                #{t}
              </span>
            ),
          )}
        </div>
      )}
      <p data-testid="text-catalog-by" className="m-0 mt-2.5 text-xs text-im-ink-3">
        Changed by {e.changedBy}, <LocalMinute iso={e.changedAt} />
      </p>
      {button}
    </div>
  );
}

function Example({ example: x, personalData }: { example: EntryExampleView; personalData: boolean }) {
  return (
    <li data-testid="row-catalog-example" data-made-up={x.madeUp ? "true" : "false"} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <code className="font-mono text-[12.5px] text-im-ink [overflow-wrap:anywhere]">{x.value}</code>
      {x.note && <span className="min-w-0 text-im-ink-2 [overflow-wrap:anywhere]">{x.note}</span>}
      <span className={chipVariants({ tone: x.madeUp ? "neutral" : "pii" })}>{x.madeUp ? BOX_TEXTS.madeUp : BOX_TEXTS.real}</span>
      {personalData && !x.madeUp && (
        <span data-testid="text-catalog-real-warning" className="basis-full text-xs text-im-warn">
          {BOX_TEXTS.realOnPersonalData}
        </span>
      )}
    </li>
  );
}

interface Row {
  key: number;
  value: string;
  note: string;
  madeUp: boolean;
}

/** The tags field's tags, folded (a leading "#" and blanks dropped), to add a chip's tag once. */
const fieldTags = (text: string) => new Set(text.split(",").map((t) => foldText(t.trim().replace(/^#/, "").trim())).filter(Boolean));

/** The dialog: Description, Examples (up to 10), Tags with the organization's list, Save and Cancel. */
export function EntryDialog({
  name,
  org,
  itemRef,
  box,
  responsibility,
  focusPeople = false,
  actions,
  onClose,
  onSaved,
}: {
  name: string;
  org: string;
  itemRef: string;
  box: Extract<CatalogBoxView, { kind: "entry" }>;
  /** Slice 44: the item's Responsibility (null: a kind without people, no fields). */
  responsibility?: ResponsibilityView | null;
  /** Slice 44 (R3 a): opened by "Set owner and steward": its first people field focused. */
  focusPeople?: boolean;
  actions: EntryActions;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const start: EntryView | null = box.entry;
  // the rows' keys: the stored examples 0 to n - 1, each added one the next number
  const next = useRef(start?.examples.length ?? 0);
  const [description, setDescription] = useState(start?.description ?? "");
  const [rows, setRows] = useState<Row[]>(() => (start?.examples ?? []).map((x, key) => ({ key, value: x.value, note: x.note ?? "", madeUp: x.madeUp })));
  const [tags, setTags] = useState((start?.tags ?? []).join(", "));
  const [list, setList] = useState<readonly string[] | null>(null);
  // slice 44: the owner and the steward as typed, and the organization's names
  const people = responsibility?.kind === "people" || responsibility?.kind === "requirement" ? responsibility : null;
  const [owner, setOwner] = useState(people?.own.owner ?? "");
  const [steward, setSteward] = useState(people?.own.steward ?? "");
  const [names, setNames] = useState<readonly string[]>([]);
  const namesId = useId();
  const firstPeople = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const [saving, setSaving] = useState(false);
  const focusRow = useRef<number | null>(null);
  const tagsField = useRef<HTMLInputElement>(null);

  // the organization's list, asked when the dialog opens (only a writer's answer has it)
  useEffect(() => {
    let live = true;
    void actions.tags(org, itemRef).then((r) => {
      if (!live) return;
      setList(r.ok ? r.tags : []);
      setNames(r.ok ? (r.people ?? []) : []);
    });
    return () => {
      live = false;
    };
  }, [actions, org, itemRef]);
  useEffect(() => {
    if (focusRow.current === null) return;
    document.querySelector<HTMLInputElement>(`[data-testid="input-catalog-example-value"][data-row="${focusRow.current}"]`)?.focus();
    focusRow.current = null;
  }, [rows]);

  const change = (key: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const add = () => {
    const r: Row = { key: next.current++, value: "", note: "", madeUp: true };
    focusRow.current = r.key;
    setRows((rs) => [...rs, r]);
  };
  const addTag = (t: string) => {
    if (!fieldTags(tags).has(foldText(t))) {
      const kept = tags.split(",").map((x) => x.trim()).filter(Boolean);
      setTags([...kept, t].join(", "));
    }
    tagsField.current?.focus();
  };
  const save = async () => {
    setSaving(true);
    setError(null);
    const r = await actions.save({
      org,
      ref: itemRef,
      version: start?.version ?? null,
      description,
      examples: rows.map(({ value, note, madeUp }) => ({ value, note, madeUp })),
      tags,
      ...(people?.kind === "people" ? { owner } : {}),
      ...(people ? { steward } : {}),
    });
    setSaving(false);
    if (r.ok) {
      // the people the entry holds after the save (a requirement's owner is the model's, never the entry's)
      const ownPeople = !!people && (people.kind === "people" && !!owner.trim() || !!steward.trim());
      const empty = !description.trim() && rows.every((x) => !x.value.trim() && !x.note.trim()) && !fieldTags(tags).size && !ownPeople;
      toast(start && empty ? DIALOG_TEXTS.removed : DIALOG_TEXTS.saved);
      onSaved();
      onClose();
      return;
    }
    if (r.code === "stale_version") {
      // who and when in the browser's zone; the text stays, and nothing more is saved from this dialog
      setStale(true);
      setError(r.fields?.changedAt ? ENTRY_TEXTS.changed(r.fields.changedBy ?? BOX_TEXTS.someone, minuteText(r.fields.changedAt)) : r.message);
      return;
    }
    setError(r.message);
  };
  const close = () => {
    // after "changed meanwhile" the drawer reads the entry again, so reopening shows the newer one
    if (stale) onSaved();
    onClose();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent
        data-testid="dialog-catalog-entry"
        onOpenAutoFocus={(e) => {
          // R3 a: "Set owner and steward" opens the dialog at the people's first field (the Owner; a requirement's steward)
          const field = focusPeople ? firstPeople.current : null;
          if (!field) return;
          e.preventDefault();
          field.focus();
          field.scrollIntoView({ block: "center" });
        }}
        className="max-h-[92vh] gap-3 overflow-y-auto border-im-line bg-im-surface text-body text-im-ink sm:max-w-[640px]">
        <DialogTitle className="pr-8 text-section [overflow-wrap:anywhere]">{DIALOG_TEXTS.title(name)}</DialogTitle>
        <DialogDescription asChild>
          <p className="m-0 text-body text-im-ink-2">{DIALOG_TEXTS.sentence}</p>
        </DialogDescription>
        <Field label={DIALOG_TEXTS.description}>
          {({ id }) => (
            <Textarea id={id} data-testid="input-catalog-description" rows={6} value={description} placeholder="What it means in practice, how people use it, known quirks…" onChange={(e) => setDescription(e.currentTarget.value)} />
          )}
        </Field>
        <div role="group" aria-labelledby="catalog-examples-label">
          <div id="catalog-examples-label" className={FIELD_LABEL}>
            {DIALOG_TEXTS.examples}
          </div>
          {box.personalData && (
            <p data-testid="text-catalog-pii-warning" className="m-0 mb-1.5 rounded-md bg-im-warn-soft px-2.5 py-1.5 text-small text-im-warn">
              {DIALOG_TEXTS.personalData}
            </p>
          )}
          <div className="flex flex-col gap-2">
            {rows.map((r, i) => (
              <div key={r.key} data-testid="row-catalog-example-edit">
                <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] items-center gap-1.5 max-[600px]:grid-cols-[minmax(0,1fr)_auto]">
                  <Input
                    data-testid="input-catalog-example-value"
                    data-row={r.key}
                    aria-label={`${DIALOG_TEXTS.value} ${i + 1}`}
                    placeholder={DIALOG_TEXTS.value}
                    className="font-mono max-[600px]:col-span-2"
                    value={r.value}
                    onChange={(e) => change(r.key, { value: e.currentTarget.value })}
                  />
                  <Input data-testid="input-catalog-example-note" aria-label={`${DIALOG_TEXTS.note} ${i + 1}`} placeholder={DIALOG_TEXTS.note} className="max-[600px]:col-span-2" value={r.note} onChange={(e) => change(r.key, { note: e.currentTarget.value })} />
                  {/* below 600 px the value and the note each on a line of their own, the mark and remove under them */}
                  <div className="flex items-center gap-1 max-[600px]:col-span-2 max-[600px]:justify-end">
                    <Segmented
                      testId="seg-catalog-example-mark"
                      value={r.madeUp ? "made" : "real"}
                      options={MADE_UP}
                      disabledValues={box.personalData ? ["real"] : undefined}
                      onChange={(v) => change(r.key, { madeUp: v === "made" })}
                    />
                    <IconButton label={DIALOG_TEXTS.removeExample} title={DIALOG_TEXTS.removeExample} data-testid="button-catalog-example-remove" onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}>
                      <svg viewBox="0 0 16 16" className="fill-none stroke-current stroke-[1.6]" aria-hidden>
                        <path d="M4 4l8 8M12 4l-8 8" />
                      </svg>
                    </IconButton>
                  </div>
                </div>
                {box.personalData && !r.madeUp && (
                  <p data-testid="text-catalog-real-warning" className="m-0 mt-1 text-small text-im-warn">
                    {BOX_TEXTS.realOnPersonalData}
                  </p>
                )}
              </div>
            ))}
          </div>
          {rows.length < ENTRY_LIMITS.examples && (
            <Button variant="quiet" size="sm" data-testid="button-catalog-example-add" className="-ml-2.5 mt-1" onClick={add}>
              {DIALOG_TEXTS.addExample}
            </Button>
          )}
        </div>
        <Field label={DIALOG_TEXTS.tags}>
          {({ id }) => <Input id={id} ref={tagsField} data-testid="input-catalog-tags" value={tags} placeholder="e.g. Finance, KPI" onChange={(e) => setTags(e.currentTarget.value)} />}
        </Field>
        <div data-testid="list-catalog-org-tags" data-loaded={list ? "true" : undefined} className="-mt-1 flex min-h-target flex-wrap items-center gap-1 text-small text-im-ink-3">
          {list && <span className="mr-1">{list.length ? DIALOG_TEXTS.list(box.organization) : DIALOG_TEXTS.emptyList(box.organization)}</span>}
          {(list ?? []).map((t) => (
            <button key={t} type="button" data-testid="button-catalog-org-tag" data-tag={t} className={TAG_CHIP} onClick={() => addTag(t)}>
              #{t}
            </button>
          ))}
        </div>
        {responsibility?.kind === "mapping" && (
          <p data-testid="text-catalog-mapping-people" className="m-0 text-small text-im-ink-3">
            {RESP_TEXTS.mapping}
          </p>
        )}
        {people && (
          <div data-testid="group-catalog-people">
            <div className="grid grid-cols-2 gap-2.5 max-[600px]:grid-cols-1">
              {people.kind === "people" ? (
                <Field label={RESP_TEXTS.owner}>
                  {({ id }) => (
                    <Input id={id} ref={firstPeople} data-testid="input-catalog-owner" list={namesId} autoComplete="off" maxLength={ENTRY_LIMITS.name} value={owner} placeholder={people.owner.placeholder} onChange={(e) => setOwner(e.currentTarget.value)} />
                  )}
                </Field>
              ) : (
                <Field label={RESP_TEXTS.owner} hint={RESP_TEXTS.requirementOwner}>
                  {({ id, hintId }) => <Input id={id} data-testid="input-catalog-owner" readOnly aria-describedby={hintId} value={people.owner.text ?? RESP_TEXTS.notSet} />}
                </Field>
              )}
              <Field label={RESP_TEXTS.steward}>
                {({ id }) => (
                  <Input
                    id={id}
                    ref={people.kind === "requirement" ? firstPeople : undefined}
                    data-testid="input-catalog-steward"
                    list={namesId}
                    autoComplete="off"
                    maxLength={ENTRY_LIMITS.name}
                    value={steward}
                    placeholder={people.steward.placeholder}
                    onChange={(e) => setSteward(e.currentTarget.value)}
                  />
                )}
              </Field>
            </div>
            <p data-testid="text-catalog-people-hint" className="m-0 mt-1 text-small text-im-ink-3">
              {RESP_TEXTS.hint(box.organization)} {RESP_TEXTS.optional(people.parentKind)}
            </p>
            <datalist id={namesId} data-testid="list-catalog-people" data-loaded={list ? "true" : undefined}>
              {names.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
          </div>
        )}
        {error && (
          <p data-testid="text-catalog-entry-error" role="alert" className="m-0 rounded-md bg-im-warn-soft px-2.5 py-1.5 text-small text-im-warn [overflow-wrap:anywhere]">
            {error}
          </p>
        )}
        <div className="mt-1 flex justify-end gap-2">
          <button type="button" data-testid="button-catalog-entry-cancel" className={buttonVariants({ variant: "secondary" })} onClick={close}>
            {DIALOG_TEXTS.cancel}
          </button>
          <Button variant="primary" data-testid="button-catalog-entry-save" disabled={saving || stale} aria-busy={saving || undefined} onClick={() => void save()}>
            {DIALOG_TEXTS.save}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
