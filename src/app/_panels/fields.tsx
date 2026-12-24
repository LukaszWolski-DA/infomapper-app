"use client";

// Building blocks of the right panel, styled after the prototype (.fld, .seg, .flags, .note, .list, .li, .pill,
// .actions). Text fields save when they lose the focus (prototype "change"). The panels save through `saveRow`
// (`useAction`, slice 9): one row's saves one after the other, each with the newest version known when it is sent.
// Slice 13 (D-66): a text field keeps what the person typed (its draft, `useDraft`) across the page's fresh values and
// after a refusal; a choice field shows the newest stored value after a refusal (`useChoice`). Fields are keyed by their
// object and field (`fieldKey`), never by their stored value.

import { PanelBackButtons } from "./panel-back-buttons";
import { ROW_NAME_WINS, ROW_PHYSICAL } from "@/ui/components/list-row";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type Ref, type TextareaHTMLAttributes } from "react";
import { buttonVariants } from "@/ui/components/button";
import { filterChipVariants } from "@/ui/components/chip";
import { DISCLOSURE_HEADER } from "@/ui/components/disclosure";
import { Field as UiField } from "@/ui/components/field";
import { inputVariants, textareaVariants } from "@/ui/components/input";
import { Segmented } from "@/ui/components/segmented";
import type { SelectGroup } from "@/ui/components/select";
import { cn } from "@/ui/lib/utils";
import { useToast } from "@/ui/components/toast";
import { choiceLanded, choiceSettled, choiceShown, FieldDraft, storedBy, versionBy, type Chosen, type SaveAnswer } from "@/ui/field-draft";
import { dropDraft, isGone, keepDraft, markGone, takeDraft, unmarkGone, updateDraft } from "@/ui/field-drafts";
import { guard, release, typing } from "@/ui/leave-guard";
import { HelpTerm } from "@/ui/help-term";
import { Chip } from "@/ui/components/chip";
import { useDensity, type Density } from "@/ui/components/density";
import type { HelpTermKey } from "@/domain/help/terms";

/** Slice 49 (S49-02): a details panel's title, one size in every panel: the object's name, 15 px semibold `ink`. */
export const PANEL_TITLE = "mb-1 break-words text-[15px] font-semibold leading-[22px] text-im-ink"

/**
 * A panel's kind line (12 px `ink-3`); `action` (slice 47: "Show on canvas") stands at its right end, the line's text
 * shrinking first. Slice 49 (S49-02, B5): `title` is the object's stored name under it (`PANEL_TITLE`; `mono` for tables
 * and columns), so a name typed in the Name field moves it only once it is saved.
 */
export const Kind = ({ children, action, title, mono }: { children: ReactNode; action?: ReactNode; title?: ReactNode; mono?: boolean }) => (
  <>
    {/* slice 49 (AC-5): the details panel's ‹ › at the line's right end, after "Show on canvas" (none outside the panel);
        slice 64 (D-S7): with «Add context…» too the buttons go to a second row rather than squeeze the kind's words */}
    <div className={cn("flex min-w-0 flex-wrap items-center gap-x-2 gap-y-2", title === undefined && "mb-1.5")}>
      <div className="min-w-28 flex-1 text-small text-im-ink-3" data-kind-line>
        {children}
      </div>
      {action}
      <PanelBackButtons />
    </div>
    {title !== undefined && (
      <h2 className={cn(PANEL_TITLE, mono && "font-mono")} data-testid="panel-title">
        {title}
      </h2>
    )}
  </>
);

/** A section's head: in a details panel 13 px semibold `ink` with a hairline above (slice 49, S49-02); on a page as before. */
const sectionHead = (density: Density) =>
  density === "panel" ? "mb-2 mt-4 border-t border-im-line pt-3 text-[13px] font-semibold text-im-ink" : "mb-2 mt-5 text-xs font-semibold text-im-ink-2";

export const Section = ({ children }: { children: ReactNode }) => <h3 className={sectionHead(useDensity())}>{children}</h3>;

/** A hint under a field or a section: 12 px `ink-3`, the panel's full width (slice 49, S49-02). */
export const Hint = ({ children }: { children: ReactNode }) => <p className="mt-1 text-small text-im-ink-3">{children}</p>;

/** Slice 37 (F10): the shared field (src/ui/components/field.tsx), its label 12/16 500 in `ink-2`, 12 px above the last. */
export function Field({ label, children, htmlFor, help }: { label: string; children: ReactNode; htmlFor?: string; help?: HelpTermKey }) {
  return (
    <UiField label={label} htmlFor={htmlFor} className="mt-3" aside={help && <HelpTerm term={help} label={label} />}>
      {children}
    </UiField>
  );
}

/**
 * The key of a panel field that shows the field `field` of the object `id`: stable while the object lives, so a save's
 * answer, an undo or another person's write never mounts it anew (slice 13; keyed by the stored value, text typed
 * during a save's round trip was lost with the field, and keyed by the object's version, a save on leaving one field
 * mounted the next one anew and took the focus Tab had just put there).
 */
export const fieldKey = (id: string, field: string): string => `${id}:${field}`;

/** What a field's save gives back: the action's answer (`ok`, `code`), so the field knows whether it was stored. */
export type FieldSave<V> = (value: V) => SaveAnswer | Promise<SaveAnswer>;

/** Where a field keeps its draft when its panel closes (slice 13, item 5a): its key, and its name for the toast. */
export interface DraftKeep {
  key: string;
  field: string;
  object: string;
}

/**
 * What a field shows under it after a refusal (slice 13, items 7–9): the other value, "Not saved", or "Not saved. You
 * can still copy it." (a permission or the archive: the field is read-only, its draft readable).
 */
export type DraftMark = { kind: "conflict"; other: string } | { kind: "notSaved" } | { kind: "copy" } | null;

/** Refusals after which the field shows its mark: a stale version, and a save cut behind one. */
const MARKED = new Set(["stale_version", "cut"]);
/** Refusals after which the draft stays readable while the page turns the field read-only (item 9). */
const READ_ONLY = new Set(["forbidden", "archived"]);

/**
 * A refused draft's state: `mark` (stale or cut: conflict or "Not saved" by its base), `locked` (a locked organization:
 * "Not saved", still editable), `copy` (read-only), `gone` (its object was deleted: the draft goes with it).
 */
type Refusal = { kind: "mark" | "locked" | "copy" | "gone"; base: string };

const refusalOf = (code: string, base: string): Refusal | null =>
  MARKED.has(code) ? { kind: "mark", base } : code === "locked" ? { kind: "locked", base } : READ_ONLY.has(code) ? { kind: "copy", base } : code === "not_found" ? { kind: "gone", base } : null;

const codeOf = (answer: SaveAnswer): string => (answer && typeof answer === "object" ? (answer.code ?? "") : "");

/**
 * A draft kept outside the field (slice 14a: a note's text, kept by the canvas for the note and shown on it): the field
 * shows it and its refusal's mark while it has neither the focus nor its own different text, and drops it with "Use
 * this" or Escape. Its saves go through the field's `save` as usual; the keeper records them.
 */
export interface OutsideDraft {
  draft: { text: string; base: string; refusal: "mark" | "locked" | "copy" | null } | null;
  drop: () => void;
}

/** Points an object ref at the element (a field's `inputRef`). */
function setRef<E>(ref: { current: E | null } | object, el: E | null): void {
  (ref as { current: E | null }).current = el;
}

/** The toast of a draft refused after its panel closed (slice 13, item 5a). */
export const notSavedAway = (field: string, object: string): string => `Not saved: ${field} of ${object}. Open it again to see your text.`;
/** Slice 46 (B6): a mapping's panel went with an input waiting for its rule; the input is parked for the mapping. */
export const parkedAway = (column: string, mapping: string): string => `Not saved: the input ${column} of ${mapping}. Open the mapping again to save it.`;

/**
 * A text field's draft (slice 13, D-66; the rules in `src/ui/field-draft.ts`): the element is uncontrolled, so typing
 * renders nothing. A stored value reaches it in an effect, written into the element only while it has neither the
 * focus nor a draft. `commit` (on leaving the field) saves the text when it differs from the value on its way or the
 * stored one; `prepare` trims or parses it (null: nothing to save); an empty `required` field goes back to the stored
 * value (D-59), with `onEmpty` (a toast) where one is wanted.
 *
 * After a stale refusal, or a save cut behind one, the refusal's fresh page decides the mark (F5): the field's stored
 * value differs from the one its draft started from (a conflict: the other value, "Use this", "Keep mine"; leaving the
 * field saves nothing, F6), or it does not ("Not saved": leaving the field saves it again). Escape puts the stored value
 * back (while a conflict shows, it is "Use this"). With `keep`, a draft whose field unmounts stays for the page
 * (`src/ui/field-drafts.ts`) and comes back when the field mounts again.
 *
 * `version` (fix/field-draft-after-undo): the version of the row the field saves, as shown. With it, a save stored with
 * the row's version its answer gives ends the draft once the field shows that version or a newer one (`FieldDraft.settle`):
 * the stored value is written into the element even when it never equalled the text (a command's trim) or the save's page
 * was drawn together with a later one (an Undo right after the save). `null`: the field's row has no version to show
 * (today's rules only).
 *
 * `onType` (slice 26, F1 a): called with the element's text whenever it changes, typed (the element's own `input` event)
 * or written by the field itself (a stored value taken, Escape, "Use this", a trim on leaving): what a live preview
 * reads before the field saves. It never saves and never renders the field.
 */
export function useDraft<E extends HTMLInputElement | HTMLTextAreaElement>(
  stored: string,
  save: FieldSave<string> | undefined,
  o: {
    prepare?: (text: string) => string | null;
    required?: boolean;
    onEmpty?: () => void;
    readOnly?: boolean;
    elementRef?: Ref<E>;
    keep?: DraftKeep;
    outside?: OutsideDraft;
    version?: number | null;
    onType?: (text: string) => void;
  } = {},
) {
  const toast = useToast();
  const element = useRef<E | null>(null);
  const [draft] = useState(() => new FieldDraft(stored));
  const [initial] = useState(stored);
  /** The refusal the mark comes from, with the stored value the refused draft started from. */
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  // mirrors for what runs after the field unmounted (a late answer, the cleanup)
  const refusalNow = useRef<Refusal | null>(null);
  const mounted = useRef(true);
  const lastText = useRef<string | null>(null);
  const keepNow = useRef<DraftKeep | undefined>(undefined);
  const toastNow = useRef(toast);
  /** The stored value and the row's version the field was last drawn with, for a save's answer that comes after them. */
  const storedNow = useRef(stored);
  const versionNow = useRef(o.version);
  /** The newest `onType` (slice 26): read by the element's listener and the field's own writes. */
  const typedNow = useRef(o.onType);
  /** The field's own write into its element; `onType` hears a change. */
  const [put] = useState(() => (el: HTMLInputElement | HTMLTextAreaElement, text: string) => {
    if (el.value === text) return;
    el.value = text;
    typedNow.current?.(text);
  });
  /**
   * The leave guard (slice 14b): held while the field has a refused draft (any mark but a deleted object's) or the focus
   * with typed text not yet sent; a sent text is a save on its way, which the save chain holds.
   */
  const [guardNow] = useState(() => (focused?: boolean) => {
    const el = element.current;
    const r = refusalNow.current;
    const typed = !!el && (focused ?? document.activeElement === el) && draft.hasDraft(el.value);
    guard(draft, (!!r && r.kind !== "gone") || typed);
    // slice 60 (D-S7): another window's changes wait for text typed here and not yet sent
    typing(draft, typed);
  });
  const [setRefusalNow] = useState(() => (r: Refusal | null) => {
    refusalNow.current = r;
    guardNow();
  });
  const refuse = (r: Refusal | null) => {
    setRefusalNow(r);
    setRefusal(r);
  };

  useEffect(() => {
    keepNow.current = o.keep;
    toastNow.current = toast;
    typedNow.current = o.onType;
  });
  const version = o.version;
  useEffect(() => {
    storedNow.current = stored;
    versionNow.current = version;
    const el = element.current;
    // a DOM write after the commit, never a layout read (CLAUDE.md, slice 6a)
    const take = el ? draft.receive(stored, el.value, document.activeElement === el, version) : "keep";
    if (el && take === "take") put(el, stored);
    if (take === "end" && refusalNow.current && refusalNow.current.kind !== "copy") {
      setRefusalNow(null);
      // the stored value came to equal the draft: its mark goes
      setRefusal(null);
    }
  }, [stored, version, draft, setRefusalNow, put]);
  // a draft kept outside the field (slice 14a): taken while the field has neither the focus nor a text of its own
  const outside = o.outside?.draft;
  const hasOutside = !!o.outside;
  useEffect(() => {
    const el = element.current;
    if (!hasOutside || !el || document.activeElement === el) return;
    if (outside) {
      put(el, outside.text);
      const r: Refusal | null = outside.refusal ? { kind: outside.refusal, base: outside.base } : null;
      if (refusalNow.current?.kind !== r?.kind || refusalNow.current?.base !== r?.base) {
        setRefusalNow(r);
        setRefusal(r);
      }
    } else if (refusalNow.current || draft.hasDraft(el.value)) {
      // the draft ended outside (stored, or "Use this" on the canvas): the stored value shows
      put(el, stored);
      draft.reset(stored);
      setRefusalNow(null);
      setRefusal(null);
    }
  }, [outside, hasOutside, stored, draft, setRefusalNow, put]);
  const keepKey = o.keep?.key;
  useEffect(() => {
    mounted.current = true;
    const page = window.location.pathname;
    if (keepKey) unmarkGone(keepKey);
    const back = keepKey ? takeDraft(keepKey) : null;
    const el = element.current;
    if (back && el) {
      put(el, back.text);
      draft.reset(back.base);
      setRefusalNow(back.refused ? { kind: "mark", base: back.base } : null);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- a draft kept while the panel was closed (item 5a)
      if (back.refused) setRefusal({ kind: "mark", base: back.base });
    }
    return () => {
      mounted.current = false;
      const text = lastText.current;
      const keep = keepNow.current;
      if (!keepKey || text === null || !draft.hasDraft(text)) return;
      // a deleted object takes its draft with it (answer 8); a read-only draft stays until the panel closes (item 9)
      if (refusalNow.current?.kind === "gone" || refusalNow.current?.kind === "copy" || isGone(keepKey)) return;
      // the field went with its page (a link, Back): its draft goes, as on another page (D-66); the address is already
      // the next page's, so a draft kept now would count as that page's (slice 14b, the leave guard)
      if (window.location.pathname !== page) return;
      const refused = !!refusalNow.current;
      keepDraft(keepKey, { text, base: refusalNow.current?.base ?? draft.taken, refused });
      // a refused draft whose panel closes (the refusal may land in the same commit as the new selection: a pending
      // save's transition holds the selection's): the toast says where it is
      if (refused && keep) toastNow.current(notSavedAway(keep.field, keep.object), "refusal");
    };
  }, [keepKey, draft, setRefusalNow, put]);

  // the field unmounted: a draft it leaves to `field-drafts` is held there
  useEffect(() => () => release(draft), [draft]);
  /** Typing, focus and blur change what the guard holds: read from the element, so no render is needed. */
  const [onType] = useState(() => (e: Event) => {
    guardNow(e.type === "blur" ? false : undefined);
    if (e.type === "input") typedNow.current?.((e.target as HTMLInputElement | HTMLTextAreaElement).value);
  });

  const { elementRef } = o;
  /** The element's ref callback; the text it had when it was last detached is what an unmount keeps. */
  const bind = (el: E | null) => {
    if (!el && element.current) lastText.current = element.current.value;
    for (const type of ["input", "focus", "blur"]) {
      element.current?.removeEventListener(type, onType);
      el?.addEventListener(type, onType);
    }
    element.current = el;
    if (typeof elementRef === "function") elementRef(el);
    else if (elementRef) setRef(elementRef, el);
  };

  const mark: DraftMark = !refusal
    ? null
    : refusal.kind === "copy"
      ? { kind: "copy" }
      : refusal.kind === "mark" && stored !== refusal.base
        ? { kind: "conflict", other: stored }
        : refusal.kind === "gone"
          ? null
          : { kind: "notSaved" };

  const send = (value: string) => {
    const n = draft.send(value);
    const answered = (answer: SaveAnswer) => {
      const ok = storedBy(answer);
      draft.answered(n, ok, versionBy(answer));
      const keep = keepNow.current;
      const code = codeOf(answer);
      // a deleted object (answer 8): its drafts go, and a save cut behind its refusal says nothing more
      if (ok === false && code === "not_found" && keep) markGone(keep.key);
      if (!mounted.current) {
        // the field's panel closed meanwhile: the kept draft is stored, or refused (item 5a)
        if (keep && ok === true) dropDraft(keep.key);
        else if (keep && ok === false && !isGone(keep.key) && updateDraft(keep.key, { refused: MARKED.has(code) })) {
          toastNow.current(notSavedAway(keep.field, keep.object), "refusal");
        }
        return;
      }
      const r = ok === false ? refusalOf(code, draft.taken) : null;
      if (r) refuse(r);
      // the page with the save's version may be drawn already (it came first): the stored value shows now
      const el = element.current;
      if (ok === true && el && draft.settle(storedNow.current, versionNow.current, el.value, document.activeElement === el)) put(el, storedNow.current);
    };
    Promise.resolve(save!(value)).then(answered, () => answered(false));
  };

  const commit = () => {
    const el = element.current;
    if (!el || o.readOnly || !save) return;
    // a conflict is settled by "Use this" or "Keep mine", never by leaving the field (F6); a read-only draft is for
    // copying only
    if (mark?.kind === "conflict" || mark?.kind === "copy") return;
    const raw = el.value;
    const value = o.prepare ? o.prepare(raw) : raw;
    if (value === null) return;
    if (o.required && !value) {
      put(el, stored);
      draft.reset(stored);
      refuse(null);
      o.onEmpty?.();
      return;
    }
    if (value !== raw) put(el, value);
    // the text is the stored save's, left untouched since: the field takes the stored value, saving nothing (an undo
    // while the field had the focus is not undone by leaving it)
    if (draft.settle(stored, version, value, false)) {
      put(el, stored);
      return;
    }
    if (!draft.shouldSave(value, stored)) return;
    send(value);
  };

  /** "Use this": the field takes the newest stored value; the draft ends. */
  const takeStored = () => {
    const el = element.current;
    if (el) put(el, stored);
    draft.reset(stored);
    refuse(null);
    if (keepKey) dropDraft(keepKey);
    o.outside?.drop();
  };
  /** "Keep mine": the draft is saved on the newest version, a deliberate overwrite. */
  const keepMine = () => {
    const el = element.current;
    if (!el || !save) return;
    draft.reset(stored);
    refuse(null);
    const value = o.prepare ? o.prepare(el.value) : el.value;
    if (value !== null && value !== stored) send(value);
  };
  /** Escape puts the stored value back; while a conflict shows, it is "Use this". */
  const keyDown = (e: KeyboardEvent<E>) => {
    if (e.key !== "Escape" || o.readOnly || mark?.kind === "copy") return;
    if (mark?.kind === "conflict" || e.currentTarget.value !== stored) takeStored();
  };
  return { bind, defaultValue: initial, commit, keyDown, mark, takeStored, keepMine };
}

/** The other value's fold: more than three lines or about 240 characters, counted from the text (no layout read). */
const isLong = (text: string): boolean => text.split("\n").length > 3 || text.length > 240;

/**
 * The mark under a field after a refusal (slice 13, items 7–8): "Changed meanwhile to: {value}" (or "Cleared
 * meanwhile.") with "Use this" and "Keep mine", or "Not saved". A long value is folded to three lines by CSS, with "Show
 * more" / "Show less".
 */
export function DraftLine({ mark, onUse, onKeep, mono, inline }: { mark: DraftMark; onUse: () => void; onKeep: () => void; mono?: boolean; inline?: boolean }) {
  const [more, setMore] = useState(false);
  if (!mark) return null;
  if (inline) return <InlineDraftLine mark={mark} onUse={onUse} onKeep={onKeep} />;
  if (mark.kind === "notSaved" || mark.kind === "copy")
    return (
      <div className="mt-1 text-xs font-medium text-im-warn" data-testid="draft-not-saved">
        {mark.kind === "copy" ? "Not saved. You can still copy it." : "Not saved"}
      </div>
    );
  const long = isLong(mark.other);
  return (
    <div className="mt-1 rounded-md bg-im-warn-soft px-2.5 py-2 text-xs text-im-ink" data-testid="draft-conflict" role="status">
      {mark.other ? (
        <>
          <div>Changed meanwhile to:</div>
          <div className={`mt-0.5 whitespace-pre-line break-words ${mono ? "font-mono" : ""} ${long && !more ? "line-clamp-3" : ""}`} data-testid="draft-other">
            {mark.other}
          </div>
        </>
      ) : (
        <div data-testid="draft-other">Cleared meanwhile.</div>
      )}
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        <button type="button" className={buttonVariants({ size: "sm" })} onClick={onUse} data-testid="button-use-this">
          Use this
        </button>
        <button type="button" className={buttonVariants({ size: "sm" })} onClick={onKeep} data-testid="button-keep-mine">
          Keep mine
        </button>
        {long && (
          <button type="button" className={buttonVariants({ size: "sm" })} onClick={() => setMore((m) => !m)} data-testid="button-draft-more">
            {more ? "Show less" : "Show more"}
          </button>
        )}
      </div>
    </div>
  );
}

const inlineButtonClass = cn(buttonVariants({ size: "xs" }), "flex-none");

/**
 * The same mark on one row after a field (slice 14b, a canvas's name in its tab, F4): the other value cut to fit, its full
 * text in the title; no fold, no layout read. The tab list clips anything below a tab, so it never goes under the field.
 */
function InlineDraftLine({ mark, onUse, onKeep }: { mark: NonNullable<DraftMark>; onUse: () => void; onKeep: () => void }) {
  if (mark.kind === "notSaved" || mark.kind === "copy")
    return (
      <span className="flex-none text-xs font-medium text-im-warn" data-testid="draft-not-saved">
        {mark.kind === "copy" ? "Not saved. You can still copy it." : "Not saved"}
      </span>
    );
  return (
    <span className="flex h-[28px] flex-none items-center gap-1.5 rounded-md bg-im-warn-soft px-2 text-xs font-normal text-im-ink" data-testid="draft-conflict" role="status">
      {mark.other ? (
        <>
          <span>Changed meanwhile to:</span>
          <span className="max-w-[180px] truncate font-medium" title={mark.other} data-testid="draft-other">
            {mark.other}
          </span>
        </>
      ) : (
        <span data-testid="draft-other">Cleared meanwhile.</span>
      )}
      <button type="button" className={inlineButtonClass} onClick={onUse} data-testid="button-use-this">
        Use this
      </button>
      <button type="button" className={inlineButtonClass} onClick={onKeep} data-testid="button-keep-mine">
        Keep mine
      </button>
    </span>
  );
}

/**
 * A choice field (a select, a check box; slice 13, R4): the choice shows from the click until the stored value changes;
 * after a refusal the field shows the stored value, which the refusal's fresh page brings. `version` is the shown
 * version of the row the save writes (fix/choice-after-undo): once the field is drawn with the version its stored
 * save's answer gave, or a newer one, the choice is forgotten whatever the stored value is (`choiceSettled`); `null`
 * where the row has none or the answer gives none, which keeps the slice 15b rule only.
 */
export function useChoice<T>(stored: T, save: FieldSave<T>, version: number | null) {
  const [chosen, setChosen] = useState<Chosen<T> | null>(null);
  // the choice is stored (slice 15b): forget it, so an undo that brings the old value back shows it (A → B → A showed B);
  // or its save's version is drawn, even when the save's page came in one commit with an undo's (fix/choice-after-undo)
  if (chosen && (choiceLanded(chosen, stored) || choiceSettled(chosen, version))) setChosen(null);
  const value = choiceShown(chosen, stored);
  const choose = (next: T) => {
    if (Object.is(next, value)) return;
    const mine: Chosen<T> = { value: next, on: stored };
    setChosen(mine);
    const back = () => setChosen((c) => (c === mine ? null : c));
    Promise.resolve(save(next)).then((answer) => {
      if (storedBy(answer) !== true) return back();
      const landed = versionBy(answer);
      if (landed !== null) setChosen((c) => (c === mine ? { ...mine, landed } : c));
    }, back);
  };
  return { value, choose };
}

/** A text field that saves on Enter or when it loses the focus. An empty required field goes back (D-59). */
export function TextField({
  id,
  value,
  onSave,
  readOnly,
  required,
  onEmpty,
  testId,
  inputRef,
  mono,
  placeholder,
  keep,
  invalid,
  version,
  onType,
  title,
  ellipsis,
}: {
  id?: string;
  value: string;
  onSave: FieldSave<string>;
  /** Slice 38: the field's title (an `invalid` reason wins), e.g. a document's full name. */
  title?: string;
  /** Slice 38: a long text ends with the browser's ellipsis while the field is not being edited. */
  ellipsis?: boolean;
  /** Slice 26: the text as typed, before it is saved (`useDraft`'s `onType`). */
  onType?: (text: string) => void;
  readOnly?: boolean;
  required?: boolean;
  /** An empty required field went back (a toast, where the server would have refused it: slice 13, F14). */
  onEmpty?: () => void;
  testId?: string;
  inputRef?: Ref<HTMLInputElement>;
  mono?: boolean;
  placeholder?: string;
  /** Keep the draft when the panel closes (slice 13, item 5a). */
  keep?: DraftKeep;
  /** Why the stored value is not valid (slice 22): the field is marked (`aria-invalid`, the warning border), this its title. */
  invalid?: string | null;
  /** The shown version of the row it saves, or null when there is none (`useDraft`'s `version`). Required, so no field goes without one by mistake. */
  version: number | null;
}) {
  const density = useDensity();
  const { bind, defaultValue: initial, commit, keyDown, mark, takeStored, keepMine } = useDraft<HTMLInputElement>(value, onSave, {
    version,
    prepare: (t) => t.trim(),
    required,
    onEmpty,
    readOnly,
    elementRef: inputRef,
    keep,
    onType,
  });
  return (
    <>
      <input
        id={id}
        ref={bind}
        defaultValue={initial}
        readOnly={readOnly}
        placeholder={placeholder}
        data-testid={testId}
        autoComplete="off"
        aria-invalid={invalid ? true : undefined}
        title={invalid || title || undefined}
        className={cn(inputVariants({ size: density === "panel" ? "sm" : "md" }), mono && "font-mono text-xs", ellipsis && "text-ellipsis")}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          keyDown(e);
        }}
        onBlur={commit}
      />
      <DraftLine mark={mark} onUse={takeStored} onKeep={keepMine} mono={mono} />
    </>
  );
}

/**
 * A plain-text area (definitions, notes, rules; AD-30) that saves when it loses the focus. `prepare` (slice 23): the text
 * as it is saved and compared (a trim, as `TextField`'s), so a saved trimmed text is no draft afterwards.
 */
export function TextArea({
  value,
  onSave,
  code,
  grow,
  ...rest
}: {
  value: string;
  onSave: FieldSave<string>;
  code?: boolean;
  /**
   * Slice 49 (S49-04, LF-24, T5): one line high, growing with its text (CSS `field-sizing: content`); where the browser
   * has no `field-sizing` (Firefox) the height follows the text on every input and on mount instead.
   */
  grow?: boolean;
  keep?: DraftKeep;
  outside?: OutsideDraft;
  prepare?: (text: string) => string | null;
  /** The shown version of the row it saves, or null when there is none (`useDraft`'s `version`). Required, so no field goes without one by mistake. */
  version: number | null;
  /** Slice 26: the text as typed, before it is saved (`useDraft`'s `onType`). */
  onType?: (text: string) => void;
} & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "defaultValue">) {
  const { keep, outside, prepare, version, onType, ...props } = rest;
  const density = useDensity();
  const { bind, defaultValue: initial, commit, keyDown, mark, takeStored, keepMine } = useDraft<HTMLTextAreaElement>(value, onSave, {
    version,
    readOnly: !!props.readOnly || !!props.disabled,
    keep,
    outside,
    prepare,
    onType,
  });
  const grown = useRef<HTMLTextAreaElement | null>(null);
  // T5's fallback: no `field-sizing` in this browser; the height from the text, read in an effect or an input, never in a commit
  const fit = useCallback(() => {
    const el = grown.current;
    if (!el || !grow || CSS.supports("field-sizing", "content")) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [grow]);
  useEffect(fit, [fit, value]);
  return (
    <>
      <textarea
        {...props}
        rows={grow ? 1 : props.rows}
        ref={(el) => {
          bind(el);
          grown.current = el;
        }}
        defaultValue={initial}
        className={cn(textareaVariants({ size: density === "panel" ? "sm" : "md" }), code && "font-mono text-xs", grow && "min-h-0 resize-none [field-sizing:content]")}
        onInput={(e) => {
          props.onInput?.(e);
          fit();
        }}
        onKeyDown={(e) => {
          props.onKeyDown?.(e);
          keyDown(e);
        }}
        onBlur={(e) => {
          props.onBlur?.(e);
          commit();
        }}
      />
      <DraftLine mark={mark} onUse={takeStored} onKeep={keepMine} mono={code} />
    </>
  );
}

/** Segmented buttons (prototype .seg): one of a few values. Slice 37: the shared `Segmented`, its props unchanged. */
export const Seg = Segmented;

/** A flag that toggles (prototype .flag). */
export function Flag({ on, label, onToggle, disabled, describedBy }: { on: boolean; label: string; onToggle: () => void; disabled?: boolean; /** The id of the text that says why (slice 67). */ describedBy?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-describedby={describedBy}
      disabled={disabled}
      onClick={onToggle}
      className={filterChipVariants({ on })}
    >
      {label}
    </button>
  );
}

export const Note = ({ warn, children, testId }: { warn?: boolean; children: ReactNode; testId?: string }) => (
  <div data-testid={testId} className={`mt-3 rounded-md px-2.5 py-2 text-xs text-im-ink ${warn ? "bg-im-warn-soft" : "bg-im-map-soft"}`}>
    {children}
  </div>
);

export const List = ({ children, testId }: { children: ReactNode; testId?: string }) => (
  <div className="flex flex-col gap-0.5" data-testid={testId}>
    {children}
  </div>
);

/**
 * A list row (prototype .li): name, then a muted meta text. Without onClick it is not a button. Slice 37: a long meta
 * (a column's attributes, `fname` → `Customer.preferred_contact_…`) is cut with an ellipsis at 60 % of the row, its full
 * text in its title, so it never runs out of the row.
 */
export function Li({
  children,
  meta,
  onClick,
  title,
  testId,
  physical,
  aside,
}: {
  children: ReactNode;
  meta?: ReactNode;
  onClick?: () => void;
  title?: string;
  testId?: string;
  /** Slice 38 (S38-05): the meta is physical names, the name wins (`ROW_NAME_WINS`); this is their full text, the meta's title. */
  physical?: string;
  /** Slice 47: a control after the row (the other end's icon), outside the row's own button. */
  aside?: ReactNode;
}) {
  const body = (
    <>
      <span className={physical !== undefined ? ROW_NAME_WINS : "min-w-0 flex-1 truncate"}>{children}</span>
      {meta !== undefined && (
        <span
          className={physical !== undefined ? ROW_PHYSICAL : "min-w-0 max-w-[60%] truncate whitespace-nowrap text-small text-im-ink-3"}
          title={physical !== undefined ? physical || undefined : typeof meta === "string" ? meta : undefined}
        >
          {meta}
        </span>
      )}
    </>
  );
  const cls = "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left";
  if (aside !== undefined && onClick)
    return (
      <div className="flex items-center gap-1 rounded-md hover:bg-im-hover">
        <button type="button" className={`${cls} min-w-0 flex-1`} onClick={onClick} title={title} data-testid={testId}>
          {body}
        </button>
        <span className="mr-1 flex flex-none items-center">{aside}</span>
      </div>
    );
  return onClick ? (
    <button type="button" className={`${cls} hover:bg-im-hover`} onClick={onClick} title={title} data-testid={testId}>
      {body}
    </button>
  ) : (
    <div className={cls} title={title} data-testid={testId}>
      {body}
    </div>
  );
}

/** Status dot of a mapping (prototype .st): green fits, orange has a type problem. */
export const TypeDot = ({ ok }: { ok: boolean }) => <span className={`size-2.5 flex-none rounded-full ${ok ? "bg-im-map" : "bg-im-warn"}`} />;

export const Actions = ({ children }: { children: ReactNode }) => <div className="mt-5 flex flex-wrap gap-2">{children}</div>;

/** Columns or attributes grouped by their table or entity, as the shared drop-down's groups (slice 49: was `GroupedSelect`). */
export const columnGroups = (groups: readonly { label: string; columns: readonly { id: string; label: string; detail?: string }[] }[]): SelectGroup[] =>
  groups.map((g) => ({ label: g.label, options: g.columns.map((c) => ({ value: c.id, label: c.label, detail: c.detail })) }));

/**
 * A delete button that asks for a second click (slice 1b keeps it for an attribute with mappings and a table with
 * columns; other deletes go at once with Undo in the toast): the first click turns it into
 * “Click again to delete”, with what goes along; it turns back after a few seconds or when the focus leaves.
 */
/**
 * The second click's text of a delete (slice 1b; slice 10c, F7): "Click again to delete", ", with {also}" for what goes
 * with it, "; {then}" for what it changes elsewhere (an attribute's copies).
 */
/**
 * The parts of an attribute's second click (slice 15b, R4): its mappings and a module's rows ("2 mappings and 1
 * measure"), its copies and what a module's rows change elsewhere, joined with "; "; undefined when there is none.
 */
export function attributeDeleteParts(
  mappings: number,
  copies: string | undefined,
  modules: { also: readonly string[]; then: readonly string[] } | undefined,
  /** Slice 18 (F12): the calculations that read it ("the calculation of net_amount loses this input"). */
  calculations?: string | null,
) {
  const also = [...(mappings ? [`${mappings} mapping${mappings > 1 ? "s" : ""}`] : []), ...(modules?.also ?? [])];
  const then = [...(copies ? [copies] : []), ...(calculations ? [calculations] : []), ...(modules?.then ?? [])];
  return { also: also.length ? also.join(" and ") : undefined, then: then.length ? then.join("; ") : undefined };
}

/** Slice 18 (F14): the Delete key on a relationship with lookups through it deletes nothing and says where to. */
export const relationshipDeleteAsks = (then: string): string => `Delete it from its menu or its panel: ${then}.`;

export const armedDeleteText = (also?: string, then?: string): string => `Click again to delete${also ? `, with ${also}` : ""}${then ? `; ${then}` : ""}`;

/** A delete that asks for a second click; `armedText` replaces the armed default (slice 12a: "Click again to delete the project"). */
export function ConfirmDelete({
  label,
  also,
  then,
  armedText,
  onConfirm,
  testId,
}: {
  label: string;
  also?: string;
  then?: string;
  armedText?: string;
  onConfirm: () => void;
  testId?: string;
}) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      type="button"
      // armed, the text may name an attribute's copies (slice 10c, F7): the button grows to hold it, as wide as its row and
      // no wider, its text wrapping (slice 46, B4: the shared look's `shrink-0` had let it run out of a narrow panel)
      className={armed ? cn(buttonVariants({ variant: "danger" }), "h-auto min-h-control-md w-full min-w-0 shrink whitespace-normal border-im-warn bg-im-warn-soft py-1.5 text-left") : buttonVariants({ variant: "danger" })}
      data-testid={testId}
      data-armed={armed || undefined}
      onBlur={() => setArmed(false)}
      onClick={() => {
        if (!armed) setArmed(true);
        else {
          setArmed(false);
          onConfirm();
        }
      }}
    >
      {armed ? (armedText ?? armedDeleteText(also, then)) : label}
    </button>
  );
}

// ---- folding sections and long lists (D-35) ----

const SECTIONS_KEY = "infomapper:sections-shut";
/** Slice 28: the folds that start shut remember the titles opened by hand instead. */
const OPENED_KEY = "infomapper:sections-open";
/** Sections fold per title, numbers aside (“Other sources for email” and “… for name” are different titles). */
const sectionKey = (title: string) => title.replace(/\d+/g, "#").replace(/\s+/g, " ").trim();

function readSet(name: string): Set<string> {
  try {
    const v = JSON.parse(window.localStorage.getItem(name) ?? "[]") as unknown;
    return new Set(Array.isArray(v) ? v.filter((k): k is string => typeof k === "string") : []);
  } catch {
    return new Set();
  }
}
function writeSet(name: string, set: Set<string>) {
  try {
    window.localStorage.setItem(name, JSON.stringify([...set]));
  } catch {
    // not remembered
  }
}

/**
 * A panel section whose heading folds it; the state is remembered per title in this browser (D-35). Slice 28: a fold
 * may start shut (`startShut`: shut until opened by hand, which is remembered) and keep its state under a prefix
 * (`storeKey`), so another page's titles never share it.
 */
export function Fold({ title, count, children, testId, openOn, flash, sectionRef, startShut = false, storeKey = "", help }: {
  title: string;
  /** Slice 48: the help's "?" beside the header (a button inside the disclosure button would be invalid). */
  help?: HelpTermKey;
  count?: number;
  children: ReactNode;
  testId?: string;
  /** Slice 20: a request to show the section opened (a counter; 0 asks nothing): unfolded, and remembered so. */
  openOn?: number;
  /** Slice 20: the section flashes once (the status bar's jump). */
  flash?: boolean;
  sectionRef?: React.Ref<HTMLElement>;
  /** Slice 28: shut until opened by hand (then remembered open). */
  startShut?: boolean;
  /** Slice 28: a prefix for the remembered state's key (the editor's `doc:`). */
  storeKey?: string;
}) {
  const density = useDensity();
  const key = storeKey + sectionKey(title);
  const isShut = () => (startShut ? !readSet(OPENED_KEY).has(key) : readSet(SECTIONS_KEY).has(key));
  const [shut, setShut] = useState(startShut);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only preference, read after mount
    setShut(startShut ? !readSet(OPENED_KEY).has(key) : readSet(SECTIONS_KEY).has(key));
  }, [key, startShut]);
  /** Remembers the fold open or shut. */
  const remember = (open: boolean) => {
    const set = readSet(startShut ? OPENED_KEY : SECTIONS_KEY);
    if (startShut === open) set.add(key);
    else set.delete(key);
    writeSet(startShut ? OPENED_KEY : SECTIONS_KEY, set);
  };
  useEffect(() => {
    if (!openOn) return;
    remember(true);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- asked for from outside (the status bar's count)
    setShut(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a request is the counter's change
  }, [openOn, key]);
  const toggle = () => {
    remember(isShut());
    setShut(isShut());
  };
  return (
    <section data-testid={testId} ref={sectionRef} data-flash={flash || undefined} className={flash ? "rounded bg-im-warn-soft transition-colors duration-300" : "transition-colors duration-300"}>
      <h3 className={cn("-ml-1", sectionHead(density), help && "flex items-center gap-0.5")}>
        <button
          type="button"
          aria-expanded={!shut}
          onClick={toggle}
          className={DISCLOSURE_HEADER}
        >
          <svg viewBox="0 0 16 16" aria-hidden className={`size-2.5 flex-none fill-none stroke-current stroke-[1.8] transition-transform ${shut ? "-rotate-90" : ""}`}>
            <path d="M4 6l4 4 4-4" />
          </svg>
          <span className="min-w-0 flex-1 truncate">{title}</span>
          {count !== undefined && count > 0 &&
            (density === "panel" ? (
              // slice 49 (S49-02): the count as a chip
              <Chip className="h-[20px] px-1.5 tabular-nums" data-testid="fold-count">{count}</Chip>
            ) : (
              <span className="text-[12px] font-normal text-im-ink-3">{count}</span>
            ))}
        </button>
        {help && <HelpTerm term={help} label={title} />}
      </h3>
      <div hidden={shut}>{children}</div>
    </section>
  );
}

/** Lists over 20 rows get a filter and “Show all” (D-35, prototype foldSections). */
export function LongList<T>({
  items,
  text,
  render,
  testId,
}: {
  items: readonly T[];
  text: (item: T) => string;
  render: (item: T) => ReactNode;
  testId?: string;
}) {
  const [q, setQ] = useState("");
  const [all, setAll] = useState(false);
  const long = items.length > 20;
  const query = q.trim().toLowerCase();
  const hits = query ? items.filter((i) => text(i).toLowerCase().includes(query)) : items;
  const shown = long && !all && !query ? hits.slice(0, 20) : hits;
  return (
    <>
      {long && (
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`Filter ${items.length} items…`}
          aria-label="Filter the list"
          data-testid="input-list-filter"
          className={cn(inputVariants({ size: "sm" }), "mb-1.5")}
        />
      )}
      <List testId={testId}>{shown.map(render)}</List>
      {long && !all && !query && hits.length > 20 && (
        <button type="button" className={`${buttonVariants({ size: "sm" })} mt-1`} onClick={() => setAll(true)} data-testid="button-show-all">
          Show all ({hits.length})
        </button>
      )}
    </>
  );
}
