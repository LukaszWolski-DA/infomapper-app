"use client";

// The active working context (slice 3b, D-26; prototype renderCtxBtn, setCtx, renderCtxList, pickCtx, #tCtx): while it
// is on, everything the person creates or changes in the model gets its label, in the same undo step (the server does
// that, `completeLiveWrites`). It is a preference of one person in one workspace, kept in their browser (a cookie the
// browser writes, so every write carries it; `working-context-cookie.ts`) until they switch it off. Only owners,
// admins and modelers get the switch (AD-05). A deleted label switches it off with a toast. Slice 60 (D-S2): it is one per
// browser, so every window of the workspace follows a switch at once: a switch tells the other windows
// (`announceChange`), and each window reads the cookie again on every signal (`onWindowSignal`).

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { createLabelAction } from "@/app/_actions/label";
import { contextMenuEntries, type CountedLabel } from "@/domain/model/labels";
import { useToast } from "@/ui/components/toast";
import { useWorkingContext, WorkingContextCtx, type WorkingContextApi } from "@/ui/working-context";
import { CONTEXT_COOKIE_MAX_AGE, contextCookieName, formatContextCookie, parseContextCookie } from "@/ui/working-context-cookie";
import { announceChange, onWindowSignal } from "./window-sync";
import { useAction } from "./use-action";
import { TagIcon } from "../_panels/labels-field";
import { cn } from "@/ui/lib/utils";
import { MENU_CONTENT, MENU_HEAD, MENU_ITEM } from "@/ui/components/menu";
import { inputVariants } from "@/ui/components/input";
import { toolButtonVariants } from "@/ui/components/tool-button";

const writeCookie = (name: string, value: string | null) => {
  document.cookie = value === null ? `${name}=; path=/; max-age=0; samesite=lax` : `${name}=${value}; path=/; max-age=${CONTEXT_COOKIE_MAX_AGE}; samesite=lax`;
};

/** The cookie's value as this browser holds it now (slice 60: another window may have switched it). */
const readCookie = (name: string): string | null => {
  for (const part of document.cookie.split(";")) {
    const at = part.indexOf("=");
    if (at > 0 && part.slice(0, at).trim() === name) return part.slice(at + 1).trim() || null;
  }
  return null;
};

export function WorkingContextProvider({
  workspaceId,
  userId,
  labels,
  initial,
  canLabel,
  children,
}: {
  workspaceId: string;
  userId: string;
  /** The workspace's live labels with how many items each marks (fresh with every page). */
  labels: CountedLabel[];
  /** The context as the browser's cookie had it when the page was made. */
  initial: { labelId: string; name: string } | null;
  /** Owners, admins and modelers of a workspace that is not archived. */
  canLabel: boolean;
  children: ReactNode;
}) {
  const toast = useToast();
  const { run } = useAction();
  const cookie = contextCookieName(userId, workspaceId);
  const [activeId, setActiveId] = useState<string | null>(canLabel ? (initial?.labelId ?? null) : null);
  /** A label created here that the page does not list yet (its fresh page is on its way). */
  const [created, setCreated] = useState<CountedLabel | null>(null);
  /** The active label's last known name, for the toast when it was deleted. */
  const nameRef = useRef(initial?.name ?? "");

  const active = useMemo(() => labels.find((l) => l.id === activeId) ?? (created && created.id === activeId ? created : null), [labels, activeId, created]);
  useEffect(() => {
    if (active) nameRef.current = active.name;
  }, [active]);

  // roles without label rights never send a context (a stale cookie would have their writes saved without it anyway)
  useEffect(() => {
    if (!canLabel && initial) writeCookie(cookie, null);
  }, [canLabel, initial, cookie]);

  // slice 60 (D-S2): another window switched it: follow the cookie at once; a label that window made and this page does
  // not list yet is held as created until the refresh lists it (else it would read as deleted)
  const activeNow = useRef(activeId);
  useEffect(() => {
    activeNow.current = activeId;
  }, [activeId]);
  useEffect(
    () =>
      onWindowSignal(() => {
        if (!canLabel) return;
        const now = parseContextCookie(readCookie(cookie));
        const id = now?.labelId ?? null;
        if (id === activeNow.current) return;
        if (now) {
          nameRef.current = now.name;
          if (!labels.some((l) => l.id === now.labelId)) setCreated({ id: now.labelId, name: now.name, items: 0 });
        }
        activeNow.current = id;
        setActiveId(id);
      }),
    [canLabel, cookie, labels],
  );

  // a label created here is listed by the fresh page; a label deleted elsewhere switches the context off
  useEffect(() => {
    if (created && labels.some((l) => l.id === created.id)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the fresh page now lists the created label
      setCreated(null);
      return;
    }
    if (!activeId || labels.some((l) => l.id === activeId) || created?.id === activeId) return;
    writeCookie(cookie, null);
    setActiveId(null);
    toast(`The working context ${nameRef.current || "label"} was deleted, so it is off now.`);
  }, [labels, activeId, created, cookie, toast]);

  const turnOn = useCallback(
    (label: { id: string; name: string }, silent = false) => {
      writeCookie(cookie, formatContextCookie(label.id, label.name));
      announceChange();
      nameRef.current = label.name;
      setActiveId(label.id);
      if (!silent) toast(`Working on ${label.name}: everything you create or change in the model gets this label. Layout changes don't.`);
    },
    [cookie, toast],
  );

  const set = useCallback(
    (labelId: string | null, options?: { silent?: boolean }) => {
      if (labelId === null) {
        writeCookie(cookie, null);
        announceChange();
        setActiveId(null);
        if (!options?.silent) toast("Working context switched off.");
        return;
      }
      const label = labels.find((l) => l.id === labelId);
      if (label) turnOn(label, options?.silent);
    },
    [labels, cookie, toast, turnOn],
  );

  const create = useCallback(
    (name: string) => {
      void run(() => createLabelAction(workspaceId, { name })).then((r) => {
        if (!r.ok) return;
        setCreated({ id: r.value.labelId, name: r.value.name, items: 0 });
        turnOn({ id: r.value.labelId, name: r.value.name });
      });
    },
    [run, workspaceId, turnOn],
  );

  const api = useMemo<WorkingContextApi | null>(() => (canLabel ? { active, labels, set, create } : null), [canLabel, active, labels, set, create]);
  return <WorkingContextCtx.Provider value={api}>{children}</WorkingContextCtx.Provider>;
}

// the bar's flexible item (slice 16): it shrinks once the switchers are at their minimum, its label cut inside it
// rather than running out of it, and never below 40 px (slice 38, S38-02: the canvas's controls left the bar, which
// closes slice 37's limitation at 1,201–1,250 px); 4 px padding up to 1,000 px
const btn = cn(toolButtonVariants(), "min-w-target max-w-full flex-initial px-2 max-[1001px]:px-1 aria-pressed:text-im-ink");

/** The top bar's switch left of Undo, and its menu (PRD item 1). */
export function WorkingContextButton() {
  const api = useWorkingContext();
  /** Where the menu opens (under the button; the menu is in a portal, so the top bar's overflow does not clip or scroll it). */
  const [open, setOpen] = useState<{ left: number; top: number } | null>(null);
  const [typed, setTyped] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node) && !menu.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [open]);

  const entries = useMemo(() => contextMenuEntries(api?.labels ?? [], api?.active?.id ?? null, typed), [api, typed]);
  if (!api) return null;
  const { active } = api;
  const close = () => {
    setOpen(null);
    setTyped("");
  };
  const toggle = () => {
    if (open) return close();
    const r = box.current!.getBoundingClientRect();
    setOpen({ left: Math.max(8, Math.min(r.left, window.innerWidth - 308)), top: r.bottom + 6 });
  };
  const pick = (choice: { create: string } | CountedLabel) => {
    close();
    if ("create" in choice) api.create(choice.create);
    else api.set(choice.id);
  };
  const first = entries.create !== null ? { create: entries.create } : entries.labels[0];
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    e.stopPropagation();
    if (e.key === "Enter") {
      e.preventDefault();
      if (first) pick(first);
    } else if (e.key === "Escape") close();
  };

  // slice 16, item 5: the bar's flexible item once the switchers are at their minimum; the label shrinks, so a font's
  // extra pixels never make the bar scroll
  return (
    <div ref={box} className="relative flex min-w-target">
      <button
        type="button"
        className={btn}
        aria-pressed={!!active}
        aria-expanded={!!open}
        title={active ? `Working on ${active.name}. Everything you create or change in the model gets this label.` : "Working context: while active, everything you create or change in the model gets this label"}
        data-testid="button-context"
        onClick={toggle}
      >
        {active ? (
          <>
            <span className="size-2 flex-none rounded-full bg-im-logical" aria-hidden />
            <span className="min-w-10 max-w-[180px] truncate max-[1301px]:max-w-[120px] max-[1001px]:max-w-[90px]">Working on {active.name}</span>
          </>
        ) : (
          <>
            <TagIcon className="size-4" />
            <span className="hidden min-[1881px]:inline">No working context</span>
          </>
        )}
      </button>
      {open &&
        createPortal(
          <div
            ref={menu}
            style={{ left: open.left, top: open.top }}
            className={cn("fixed z-50 flex w-[300px] flex-col p-1.5", MENU_CONTENT)}
            data-testid="menu-context"
          >
            <div className={MENU_HEAD}>Working context</div>
            <p className="px-2 pb-2 text-xs leading-snug text-im-ink-2">
              While a context is on, everything you create or change in the model gets its label, and shows up on its live canvas. Layout changes are
              not labeled.
            </p>
            <input
              autoFocus
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={onKey}
              placeholder="Find or create a label, e.g. CR-23"
              autoComplete="off"
              spellCheck={false}
              className={cn(inputVariants(), "mx-1 mb-1 w-auto")}
              data-testid="input-context"
            />
            <div role="listbox" className="flex flex-col" data-testid="list-context">
              {entries.create !== null && (
                <button
                  type="button"
                  role="option"
                  aria-selected
                  className={cn(MENU_ITEM, "bg-im-hover px-2 py-1.5")}
                  onClick={() => pick({ create: entries.create! })}
                  data-testid="option-context-create"
                >
                  <span className="min-w-0 flex-1 truncate font-medium text-im-logical">Create “{entries.create}”</span>
                  <span className="text-xs text-im-ink-3">new label</span>
                </button>
              )}
              {entries.labels.map((l, i) => (
                <button
                  key={l.id}
                  type="button"
                  role="option"
                  aria-selected={entries.create === null && i === 0}
                  className={cn(MENU_ITEM, "px-2 py-1.5", entries.create === null && i === 0 && "bg-im-hover")}
                  onClick={() => pick(l)}
                  data-testid="option-context"
                >
                  <span className="text-im-ink-3">
                    <TagIcon />
                  </span>
                  <span className="min-w-0 flex-1 truncate">{l.name}</span>
                  <span className="text-xs text-im-ink-3">{l.id === active?.id ? "active" : `${l.items} items`}</span>
                </button>
              ))}
              {entries.create === null && !entries.labels.length && <div className="px-2 py-1.5 text-im-ink-3">No labels yet. Type a name to create one.</div>}
            </div>
            {active && (
              <>
                <hr className="my-1 border-im-line" />
                <button type="button" className={cn(MENU_ITEM, "px-2 py-1.5")} onClick={() => (close(), api.set(null))} data-testid="button-context-off">
                  Stop working on {active.name}
                </button>
              </>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}

/** The status bar's part (prototype .ctxw): “Working on {name}, items labeled N”. */
export function WorkingContextStatus() {
  const api = useWorkingContext();
  if (!api?.active) return null;
  return (
    <span data-testid="status-context" className="[&_b]:!text-im-ink">
      Working on <b>{api.active.name}</b>, items labeled <b>{api.active.items}</b>
    </span>
  );
}
