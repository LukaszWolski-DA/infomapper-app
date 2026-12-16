"use client";

// The details window for a second screen (slice 41, S41-05; the prototype's `popOut`, `winHead`, `winView` and its
// `message` listener; acceptance § 8, C6 (a)): the drawer's content (`ItemDrawer`, `variant: "window"`) under its own
// header, "InfoCatalog · details window", with "Follows the selection in the main window" and "Pin this item" (pinned:
// "Pinned to this item" and "Follow again"). It listens on its main tab's channel (`ch=`) for the items picked there and
// reads each from the server with the drawer's action, rights and address; a chip opens its item here with "← Back";
// a link into InfoMapper is asked of the main tab ("Opened in the main window."), or opened here when no main tab
// answers within 500 ms; "Open as a table" and "+{n} more" open the lineage table in the main tab (step 5's answers).
// The theme follows the main tab's choice. Read only; nothing travels but addresses.

import { useCallback, useEffect, useRef, useState } from "react";
import type { CatalogLink } from "@/domain/catalog/details";
import { buttonVariants } from "@/ui/components/button";
import { useToast } from "@/ui/components/toast";
import { keepCatalogReturn } from "@/ui/catalog-return";
import { chooseTheme } from "@/ui/theme-sync";
import { cn } from "@/ui/lib/utils";
import { stateOf } from "../domain/address";
import { itemRefText, type CatalogItemView } from "../domain/item";
import { channelName, OPEN_WAIT_MS, pinStep, WINDOW_TEXTS, windowAddress, windowMessageOf, windowReduce, type WindowMessage, type WindowSide } from "../domain/window";
import { useExports } from "./exports";
import { ItemDrawer } from "./item-drawer";
import { HelpPage } from "@/app/_components/help-page";
import type { HelpPlace } from "@/data/example/places";

const NOT_IN_CATALOG = "That item is not in InfoCatalog.";

export interface WindowPageProps {
  organizationId: string;
  item: CatalogItemView;
  /** The main tab's channel id (`ch=`). */
  channel: string;
  openItem: (org: string, ref: string) => Promise<{ ok: true; item: CatalogItemView } | { ok: false; signedOut?: true }>;
  /** Slice 58 (D-T3): the help's places, for the help page the drawer's "?" opens, and whether this is the example's. */
  helpPlaces: Readonly<Record<string, HelpPlace>>;
  example: boolean;
}

export function WindowPage({ organizationId, item: first, channel, openItem, helpPlaces, example }: WindowPageProps) {
  const toast = useToast();
  const [item, setItem] = useState(first);
  const [trail, setTrail] = useState<readonly CatalogItemView[]>([]);
  const [busy, setBusy] = useState(false);
  const [side, setSide] = useState<WindowSide>({ ref: first.ref, pinned: false, mainGone: false });
  const sideNow = useRef(side);
  const asked = useRef(0);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const waiting = useRef<{ timer: ReturnType<typeof setTimeout> } | null>(null);
  const exports = useExports();
  const post = (m: WindowMessage) => channelRef.current?.postMessage(m);

  /** Reads an item and shows it; `back`: the items "← Back" returns to. A session gone: the page again (to sign in). */
  const load = useCallback(
    (ref: string, back: readonly CatalogItemView[]) => {
      const n = ++asked.current;
      setBusy(true);
      window.history.replaceState(null, "", windowAddress(organizationId, ref, channel));
      void openItem(organizationId, ref).then((r) => {
        if (n !== asked.current) return;
        setBusy(false);
        if (!r.ok) {
          if (r.signedOut) window.location.reload();
          else toast(NOT_IN_CATALOG);
          return;
        }
        setItem(r.item);
        setTrail(back);
      });
    },
    [channel, openItem, organizationId, toast],
  );

  useEffect(() => {
    const ch = new BroadcastChannel(channelName(channel));
    channelRef.current = ch;
    ch.onmessage = (e) => {
      const m = windowMessageOf(e.data);
      if (!m) return;
      if (m.t === "opened" && waiting.current) {
        clearTimeout(waiting.current.timer);
        waiting.current = null;
        toast(WINDOW_TEXTS.openedInMain);
        return;
      }
      const step = windowReduce(sideNow.current, m);
      sideNow.current = step.state;
      setSide(step.state);
      if (step.reply) ch.postMessage(step.reply);
      if (step.show) load(step.show, []);
      if (step.theme) chooseTheme(step.theme);
    };
    // the main tab learns the window is open (also after its own reload, which asks with `hello`)
    ch.postMessage({ t: "here", pinned: sideNow.current.pinned } satisfies WindowMessage);
    const gone = () => ch.postMessage({ t: "closed" } satisfies WindowMessage);
    window.addEventListener("pagehide", gone);
    return () => {
      window.removeEventListener("pagehide", gone);
      ch.close();
      channelRef.current = null;
    };
  }, [channel, load, toast]);

  const pin = (on: boolean) => {
    const step = pinStep(sideNow.current, on);
    sideNow.current = step.state;
    setSide(step.state);
    if (step.reply) post(step.reply);
  };
  const openLink = (l: CatalogLink) => load(itemRefText({ kind: l.ref.kind, workspaceId: item.workspaceId, id: l.ref.id }), [...trail, item]);
  const goBack = () => {
    const last = trail.at(-1);
    if (!last) return;
    asked.current++;
    setBusy(false);
    setItem(last);
    setTrail(trail.slice(0, -1));
    window.history.replaceState(null, "", windowAddress(organizationId, last.ref, channel));
  };
  /** A link into InfoMapper: the main tab opens it; without its answer in time, this window does. */
  const navigate = (href: string, workspaceId: string) => {
    if (waiting.current) clearTimeout(waiting.current.timer);
    post({ t: "open", href, workspaceId });
    const timer = setTimeout(() => {
      waiting.current = null;
      keepCatalogReturn(window.sessionStorage, { path: `/catalog?${new URLSearchParams({ org: organizationId, item: item.ref }).toString()}`, workspaceId });
      window.location.assign(href);
    }, OPEN_WAIT_MS);
    waiting.current = { timer };
  };
  /** Step 5's answers: "Open as a table" and "+{n} more" ask the main tab for the lineage table; the window keeps its item. */
  const openTable = (layer?: string) => {
    if (waiting.current) clearTimeout(waiting.current.timer);
    post(layer ? { t: "table", ref: item.ref, layer } : { t: "table", ref: item.ref });
    // no main tab to answer: nothing happens (the window has no table of its own)
    waiting.current = { timer: setTimeout(() => (waiting.current = null), OPEN_WAIT_MS) };
  };
  useEffect(() => () => void (waiting.current && clearTimeout(waiting.current.timer)), []);

  return (
    <div className="flex min-h-dvh flex-col bg-im-surface">
      <header data-testid="bar-window" className="sticky top-0 z-[2] flex min-h-12 flex-wrap items-center gap-x-2.5 gap-y-1 border-b border-im-line bg-im-surface px-4 py-1.5">
        <span className="text-sm font-semibold">{WINDOW_TEXTS.brand}</span>
        <span className="text-xs text-im-ink-3">· {WINDOW_TEXTS.hint}</span>
        <span className="flex-1" />
        <span data-testid="text-window-follow" data-pinned={side.pinned ? "true" : "false"} className="inline-flex items-center gap-1.5 text-xs text-im-ink-2">
          <span aria-hidden className={cn("size-2 rounded-full", side.pinned ? "bg-im-ink-3" : "bg-im-map")} />
          {side.pinned ? WINDOW_TEXTS.pinned : WINDOW_TEXTS.follows}
        </span>
        <button type="button" data-testid="button-window-pin" aria-pressed={side.pinned} className={buttonVariants({ variant: "secondary", size: "sm" })} onClick={() => pin(!side.pinned)}>
          {side.pinned ? WINDOW_TEXTS.follow : WINDOW_TEXTS.pin}
        </button>
      </header>
      <main data-testid="page-catalog-window" data-item={item.ref} data-channel={channel} className="mx-auto w-full max-w-[1200px] px-6 pb-12 pt-5 max-[601px]:px-4">
        <ItemDrawer
          item={item}
          variant="window"
          catalogPath={() => `/catalog?${new URLSearchParams({ org: organizationId, item: item.ref }).toString()}`}
          canGoBack={trail.length > 0}
          busy={busy}
          onBack={goBack}
          onClose={() => window.close()}
          onOpen={openLink}
          onNavigate={navigate}
          onTable={openTable}
          onMarkdown={() => exports.run("item", "md", { ...stateOf({}, organizationId), item: item.ref })}
          markdownBusy={exports.busy === "item:md"}
        />
      </main>
      {exports.dialog}
      <HelpPage places={helpPlaces} example={example} />
    </div>
  );
}
