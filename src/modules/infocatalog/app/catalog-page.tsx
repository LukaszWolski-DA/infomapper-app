"use client";

// InfoCatalog's search page (slice 39, S39-03; the prototype's layout B, iteration 5): one calm centred column (at most
// 1,100 px) under the platform's bar (the apps button, "InfoCatalog", the organization or its select, the account). One
// search field ("/" puts the cursor in it), the scope, the kind tabs with counts ("All" first; a kind with no result
// disabled; a module's tabs only where it is on), the results as a plain table, the first 200 and "{n} more: narrow the
// search"; an empty field shows example searches and "Browse all …". The state is in the address (C7): the page's first
// answer comes from the server, then each change asks the server again (`search`, C1), 150 ms after the last keystroke,
// an older answer dropped. Read only: nothing here writes.
//
// Step 6 (S39-04): a click on a result (or Enter) opens its details in the drawer (`item-drawer.tsx`, the shared
// `Drawer`); from 1,100 px the column moves left and the results stay clickable. ↑ ↓ (or j k) move through the results
// and the drawer follows; Esc closes it. An item's own address is the catalog's with `item=` (C7); a connected item opens
// in the same drawer and "← Back" returns. The way back from InfoMapper ends when the catalog opens again.
//
// Slice 40 (S40-03): "Filters · {n} ▾" under the search field (`filters.tsx`) with the values ticked, "Clear", and, while
// open, the four facets' chips. The values ticked are in the address (`f=`, C7); an answer the server cleaned of
// values no item in scope has writes its own address. S40-04: the conditions' chips, "+ Condition" and the query line
// with "Copy" under them, the conditions in the address too (`c=`).
//
// Slice 41 (S41-01, S41-02): the tabs "Search" and "Lineage table" in the bar; the table's settings in the address too
// (`table-address.ts`), each change asking the server for the table (`catalogTableAction`), the row filter 150 ms after
// the last keystroke; a cell opens its item in the drawer, which works in both tabs; the drawer's "Open as a table" and
// its "+{n} more" open the table from its item.
//
// S41-05: the drawer's icon button opens the details window (`window-page.tsx`) for a second screen, named per tab and
// joined by this tab's `BroadcastChannel` (`domain/window.ts`); while it is open the drawer stays closed, the results or
// the table take the width, and every item picked (a result, ↑ ↓ or j k, a table's cell) is sent to it as an address
// only; when it closes the drawer comes back with the current item. A reload finds the window again (`hello`, `here`).
//
// Step 7 (Łukasz's acceptance notes, `domain/table-follow.ts`): a table's cell puts the drawer's item on "← Back"'s
// trail, and the start item's name opens it (1); the tab takes the context when it changed since the table last saw it
// (2); in the table ↑ ↓ and j k walk one column, and the drawer has "Previous item" and "Next item" in both tabs (3); the
// table ticks the column of the drawer's item, highlights its rows and says when it is in none (4); a pick asks the
// server for the item only, never for the table (5).

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { PlatformBar, type PlatformUser } from "@/app/_components/platform-bar";
import type { CatalogLink } from "@/domain/catalog/details";
import type { TextRange } from "@/domain/catalog/match";
import type { CatalogOrganization } from "@/domain/permissions";
import { dropCatalogReturn, keepCatalogReturn } from "@/ui/catalog-return";
import { shownTheme } from "@/ui/theme-sync";
import { chipVariants, filterChipVariants } from "@/ui/components/chip";
import { Drawer, DRAWER_ROOM } from "@/ui/components/drawer";
import { useToast } from "@/ui/components/toast";
import { Input } from "@/ui/components/input";
import { Select } from "@/ui/components/select";
import { TAB_COUNT, tabsListVariants, tabVariants } from "@/ui/components/tabs";
import { buttonVariants } from "@/ui/components/button";
import { cn } from "@/ui/lib/utils";
import { addressOf } from "../domain/address";
import { DEFAULT_TABLE } from "../domain/table-address";
import { itemRefText, parseItemRef, type CatalogItemView } from "../domain/item";
import { ALL_TAB } from "../domain/search";
import { scopeOptions, type CatalogRowView, type CatalogState, type CatalogView } from "../domain/view";
import { tableParams, type CatalogTabKey, type TableState } from "../domain/table-address";
import { COLUMN_LABELS, columnsFor, PICKABLE, startsTable, type ColumnKey } from "../domain/lineage-table";
import { columnRefs, rowsHolding, type CatalogTableView } from "../domain/table-view";
import { columnOfKind, contextKey, FOLLOW_TEXTS, followColumn, nextInColumn, tableOnOpen, type TableContext } from "../domain/table-follow";
import { ConditionChips, QueryLine } from "./conditions";
import { LineageTable } from "./lineage-table";
import { ExportButtons, useExports } from "./exports";
import { FacetChips, FiltersLine } from "./filters";
import { ItemDrawer } from "./item-drawer";
import { CatalogEditorsButton } from "./editors";
import { HelpPage } from "@/app/_components/help-page";
import type { HelpPlace } from "@/data/example/places";
import type { EntryActions } from "./entry-box";
import { channelName, MAIN_START, mainReduce, WINDOW_FEATURES, WINDOW_TEXTS, windowAddress, windowMessageOf, windowName, type MainSide, type WindowMessage } from "../domain/window";

/** This tab's channel id, kept in the tab's `sessionStorage` so a reload finds its window again (§ 8). */
const WINDOW_ID_KEY = "im-catalog-window";
function tabChannelId(): string {
  try {
    const known = window.sessionStorage.getItem(WINDOW_ID_KEY);
    if (known && /^[a-z0-9-]{8,64}$/.test(known)) return known;
    const id = crypto.randomUUID();
    window.sessionStorage.setItem(WINDOW_ID_KEY, id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

export const SEARCH_PLACEHOLDER = "Search entities, attributes, sources, mappings, requirements, relationships…";
export const EXAMPLE_SEARCHES = ["customer", "personal data", "cust_no", "email", "REQ-102", "order status"] as const;
const DEBOUNCE_MS = 150;

export interface CatalogPageProps {
  user: PlatformUser;
  organization: CatalogOrganization;
  /** Every organization whose catalog the person reads (the select, when more than one). */
  organizations: readonly { id: string; name: string }[];
  /** Fix/help-1-content (B8): the help's example's catalog: its mark, read only, no way to the person's own catalogs. */
  example?: boolean;
  view: CatalogView;
  /** `panel` (slice 40): the filters are open, so the answer brings the facets. */
  search: (state: CatalogState & { panel?: boolean }) => Promise<{ ok: true; view: CatalogView } | { ok: false }>;
  /** The item its address opens (step 6), or none. */
  item: CatalogItemView | null;
  openItem: (org: string, ref: string) => Promise<{ ok: true; item: CatalogItemView } | { ok: false }>;
  /** Slice 41: the lineage table's first answer (when the address opens that tab), or none. */
  table: CatalogTableView | null;
  tableAction: (state: CatalogState) => Promise<{ ok: true; view: CatalogTableView } | { ok: false }>;
  /** Slice 42 (S42-02, S42-04): the entry's save and the organization's tags. */
  entryActions: EntryActions;
  /** Slice 58 (D-T3): the help's places, for the help page the drawer's "?" opens. */
  helpPlaces: Readonly<Record<string, HelpPlace>>;
}

const NOT_IN_CATALOG = "That item is not in InfoCatalog.";
const rowRef = (r: CatalogRowView) => itemRefText({ kind: r.kind, workspaceId: r.workspaceId, id: r.id });
const inTextField = (t: EventTarget | null) => {
  const el = t as HTMLElement | null;
  // slice 42: a dialog's own keys (Esc closes it, not the drawer)
  return !!el && typeof el.closest === "function" && (!!el.closest("input, textarea, select, [contenteditable='true'], [role='dialog']") || el.isContentEditable);
};

export const TAB_SEARCH = "Search";
export const TAB_LINEAGE = "Lineage table";

/** The table's settings as the address writes them: what `data-table` says the page shows. */
const tableKey = (tab: CatalogTabKey, t: TableState) => {
  const p = new URLSearchParams();
  tableParams(tab, t, p);
  return p.toString();
};

export function CatalogPage({ user, organization, organizations, example: helpExample = false, view: first, search, item: firstItem, openItem, table: firstTable, tableAction, entryActions, helpPlaces }: CatalogPageProps) {
  const [view, setView] = useState(first);
  const [q, setQ] = useState(first.state.q);
  const asked = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const toast = useToast();
  // the drawer: the item shown, the ones "← Back" returns to, the reference asked for last (an older answer is dropped)
  const [item, setItem] = useState<CatalogItemView | null>(firstItem);
  const [trail, setTrail] = useState<readonly CatalogItemView[]>([]);
  const [busy, setBusy] = useState(false);
  const itemNow = useRef<string | null>(firstItem?.ref ?? null);
  // S41-05: the item picked (the drawer's, or the window's while it is open) and the details window's side
  const [picked, setPicked] = useState<string | null>(firstItem?.ref ?? null);
  const [win, setWin] = useState<MainSide>(MAIN_START);
  const winNow = useRef<MainSide>(MAIN_START);
  const winRef = useRef<Window | null>(null);
  const channel = useRef<{ id: string; ch: BroadcastChannel } | null>(null);
  const post = (m: WindowMessage) => channel.current?.ch.postMessage(m);
  const itemAsked = useRef(0);
  const stateNow = useRef({ state: first.state, q: first.state.q });
  useEffect(() => {
    stateNow.current = { state: view.state, q };
  }, [view.state, q]);

  // slice 41: the tab and the table's settings, the newest asked for (the search's state keeps its own)
  const [tab, setTab] = useState<CatalogTabKey>(first.state.tab);
  const tabNow = useRef<CatalogTabKey>(first.state.tab);
  const tableNow = useRef<TableState>(firstTable?.state.table ?? first.state.table);
  const [tableView, setTableView] = useState<CatalogTableView | null>(firstTable);
  const [tableBusy, setTableBusy] = useState(false);
  const [rowFilter, setRowFilter] = useState((firstTable?.state.table ?? first.state.table).filter);
  const tableAsked = useRef(0);
  const filterTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // step 7 (note 3): the table's cell last opened (its row and column), which the arrows walk from
  const [cursor, setCursor] = useState<{ row: number | null; column: ColumnKey | null }>({ row: null, column: null });
  // step 7 (note 2): the context the table saw last (null: never opened in this page and its settings the defaults)
  const contextNow = (): TableContext => ({ item: itemNow.current, q: stateNow.current.q, kind: stateNow.current.state.kind, filters: stateNow.current.state.filters, conditions: stateNow.current.state.conditions });
  const lastContext = useRef<string | null>(
    first.state.tab === "lineage" || tableKey("lineage", first.state.table) !== tableKey("lineage", DEFAULT_TABLE)
      ? contextKey({ item: first.state.item, q: first.state.q, kind: first.state.kind, filters: first.state.filters, conditions: first.state.conditions })
      : null,
  );
  // step 7 (note 4): the drawer's item the table has followed already (its column ticked once, not again)
  const followed = useRef<string | null>(first.state.tab === "lineage" ? first.state.item : null);

  // slice 41 (S41-03, S41-04): the exports, each made on the server from the state the page shows
  const exports = useExports();
  const stateForExport = (): CatalogState => ({ ...stateNow.current.state, q: stateNow.current.q, item: itemNow.current, tab: tabNow.current, table: tableNow.current });

  /** The address of what the page shows now: the search, the tab and the table, and the item in the drawer. */
  const addressNow = useCallback(() => addressOf({ ...stateNow.current.state, q: stateNow.current.q, item: itemNow.current, tab: tabNow.current, table: tableNow.current }), []);

  // slice 40: the filters open (the facets' chips and counts come with every answer while they are)
  const [panel, setPanel] = useState(false);
  const panelNow = useRef(false);
  const ask = (state: CatalogState, open: boolean = panelNow.current) => {
    const n = ++asked.current;
    stateNow.current = { state, q: state.q };
    window.history.replaceState(null, "", addressNow());
    void search({ ...state, tab: tabNow.current, table: tableNow.current, panel: open }).then((r) => {
      if (n !== asked.current || !r.ok) return;
      setView(r.view);
      // values no item in scope has are dropped by the server (C7): the address says what is shown
      if (JSON.stringify([r.view.state.filters, r.view.state.conditions]) !== JSON.stringify([state.filters, state.conditions])) {
        stateNow.current = { state: { ...stateNow.current.state, filters: r.view.state.filters, conditions: r.view.state.conditions }, q: stateNow.current.q };
        window.history.replaceState(null, "", addressNow());
      }
    });
  };

  /** Slice 41: asks the server for the table of these settings (and the search's scope, text, filters and conditions). */
  const askTable = useCallback(
    (table: TableState, scope: string | null = stateNow.current.state.scope) => {
      const n = ++tableAsked.current;
      tableNow.current = table;
      stateNow.current = { state: { ...stateNow.current.state, scope }, q: stateNow.current.q };
      window.history.replaceState(null, "", addressNow());
      setTableBusy(true);
      void tableAction({ ...stateNow.current.state, q: stateNow.current.q, item: itemNow.current, tab: "lineage", table }).then((r) => {
        if (n !== tableAsked.current) return;
        setTableBusy(false);
        if (!r.ok) return;
        setTableView(r.view);
        setCursor((c) => ({ ...c, row: null }));
        // a start or a "related to" the server dropped: the address says what is shown
        if (tableKey("lineage", r.view.state.table) !== tableKey("lineage", table)) {
          tableNow.current = r.view.state.table;
          window.history.replaceState(null, "", addressNow());
        }
      });
    },
    [addressNow, tableAction],
  );
  const showTab = (next: CatalogTabKey) => {
    if (next === tabNow.current) return;
    // step 7 (note 2): what the table leaves with is the context it saw; opening it again compares
    if (tabNow.current === "lineage") lastContext.current = contextKey(contextNow());
    tabNow.current = next;
    setTab(next);
    window.history.replaceState(null, "", addressNow());
    const st = stateNow.current;
    if (next === "lineage") {
      const context = contextNow();
      const taken = tableOnOpen(lastContext.current, context, tableNow.current);
      lastContext.current = contextKey(context);
      if (taken) {
        if (filterTimer.current) clearTimeout(filterTimer.current);
        setRowFilter(taken.filter);
        // the table starts from the drawer's item: nothing to follow (note 4)
        followed.current = itemNow.current;
        askTable(taken);
        return;
      }
    }
    // the other tab may have changed the scope or the search meanwhile: ask again
    if (next === "lineage" && (!tableView || tableView.state.scope !== st.state.scope || tableView.state.q !== st.q)) askTable(tableNow.current);
    if (next === "search" && view.state.scope !== st.state.scope) ask({ ...view.state, q: st.q, scope: st.state.scope });
  };
  const changeTable = (patch: Partial<TableState>) => askTable({ ...tableNow.current, ...patch });
  const typeRowFilter = (text: string) => {
    setRowFilter(text);
    if (filterTimer.current) clearTimeout(filterTimer.current);
    filterTimer.current = setTimeout(() => askTable({ ...tableNow.current, filter: text }), DEBOUNCE_MS);
  };
  /**
   * The drawer's "Open as a table" and "+{n} more" (S41-01), and the details window's (step 5's answers): the table from
   * an item, its kind's layers and the layer clicked.
   */
  const tableFrom = (ref: string, kind: string, layer?: string) => {
    followed.current = ref;
    tabNow.current = "lineage";
    setTab("lineage");
    setRowFilter("");
    askTable({ start: ref, columns: columnsFor(kind, layer), show: tableNow.current.show, gapsOnly: false, relatedTo: null, filter: "", sort: null });
  };
  const tableFromNow = useRef(tableFrom);
  useEffect(() => {
    tableFromNow.current = tableFrom;
  });

  const close = useCallback(() => {
    itemAsked.current++;
    itemNow.current = null;
    setPicked(null);
    setItem(null);
    setTrail([]);
    setBusy(false);
    window.history.replaceState(null, "", addressNow());
  }, [addressNow]);

  /** Opens an item in the drawer; `back`: the items "← Back" then returns to. */
  const show = useCallback(
    (ref: string, back: readonly CatalogItemView[]) => {
      itemNow.current = ref;
      setPicked(ref);
      // S41-05: while the details window is open, the pick goes there as an address (it follows unless pinned)
      if (winNow.current.open) {
        window.history.replaceState(null, "", addressNow());
        channel.current?.ch.postMessage({ t: "show", ref } satisfies WindowMessage);
        return;
      }
      const n = ++itemAsked.current;
      setBusy(true);
      window.history.replaceState(null, "", addressNow());
      void openItem(organization.id, ref).then((r) => {
        if (n !== itemAsked.current) return;
        if (!r.ok) {
          toast(NOT_IN_CATALOG);
          close();
          return;
        }
        setBusy(false);
        setItem(r.item);
        setTrail(back);
      });
    },
    [addressNow, openItem, organization.id, toast, close],
  );
  const openRow = useCallback((r: CatalogRowView) => show(rowRef(r), []), [show]);
  const openLink = (l: CatalogLink) => {
    if (item) show(itemRefText({ kind: l.ref.kind, workspaceId: item.workspaceId, id: l.ref.id }), [...trail, item]);
  };
  const goBack = () => {
    const last = trail.at(-1);
    if (!last) return;
    itemAsked.current++;
    itemNow.current = last.ref;
    setPicked(last.ref);
    setItem(last);
    setTrail(trail.slice(0, -1));
    setBusy(false);
    window.history.replaceState(null, "", addressNow());
  };

  /** Step 7 (note 1): a table's cell opens its item with the drawer's item on "← Back"'s trail. */
  const openCell = (ref: string, column: ColumnKey, row: number) => {
    setCursor({ row, column });
    if (ref === itemNow.current) return;
    show(ref, item && item.ref === itemNow.current ? [...trail, item] : []);
  };
  const openStartItem = (ref: string) => {
    if (ref === itemNow.current) return;
    show(ref, item && item.ref === itemNow.current ? [...trail, item] : []);
  };

  /** Step 7 (note 3): the next or previous item, in the search's results or the table's column; null where there is none. */
  const stepTarget = (dir: 1 | -1, now: string | null, inTab: CatalogTabKey): { ref: string; row?: number; column?: ColumnKey } | null => {
    if (inTab === "search") {
      const at = now ? view.rows.findIndex((r) => rowRef(r) === now) : -1;
      const next = at < 0 ? undefined : view.rows[at + dir];
      return next ? { ref: rowRef(next) } : null;
    }
    if (!tableView) return null;
    const column = followColumn(tableView.columns.map((c) => c.key), cursor.column, now);
    if (!column) return null;
    const refs = columnRefs(tableView, column);
    const j = nextInColumn(refs, cursor.row, now, dir);
    return j === null ? null : { ref: refs[j]!, row: j, column };
  };
  const stepTable = (dir: 1 | -1) => {
    const to = stepTarget(dir, itemNow.current, tabNow.current);
    if (!to || to.row === undefined) return;
    setCursor({ row: to.row, column: to.column ?? null });
    show(to.ref, []);
  };

  // S41-05: the details window's channel, this tab's own; a reload asks whether its window is still open
  const showNow = useRef(show);
  useEffect(() => {
    showNow.current = show;
  }, [show]);
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const id = tabChannelId();
    const ch = new BroadcastChannel(channelName(id));
    channel.current = { id, ch };
    ch.onmessage = (e) => {
      const m = windowMessageOf(e.data);
      if (!m) return;
      const step = mainReduce(winNow.current, m);
      winNow.current = step.state;
      setWin(step.state);
      if (step.reply) ch.postMessage(step.reply);
      if (step.drawerBack) {
        winRef.current = null;
        if (itemNow.current) showNow.current(itemNow.current, []);
      }
      if (step.table) {
        const r = parseItemRef(step.table.ref);
        if (r) {
          window.focus();
          tableFromNow.current(step.table.ref, r.kind, step.table.layer);
        }
      }
      if (step.navigate) {
        keepCatalogReturn(window.sessionStorage, { path: addressNow(), workspaceId: step.navigate.workspaceId });
        window.focus();
        window.location.assign(step.navigate.href);
      }
    };
    ch.postMessage({ t: "hello" } satisfies WindowMessage);
    const gone = () => ch.postMessage({ t: "main-closed" } satisfies WindowMessage);
    window.addEventListener("pagehide", gone);
    // C6: the window takes this tab's theme when the person chooses one
    const watch = new MutationObserver(() => ch.postMessage({ t: "theme", theme: shownTheme() } satisfies WindowMessage));
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      watch.disconnect();
      window.removeEventListener("pagehide", gone);
      ch.close();
      channel.current = null;
    };
  }, [addressNow]);
  /** Step 5's answers: "Details window ↗" while the window is open: brings it forward and sends it the current item. */
  const raiseWindow = () => {
    const id = channel.current?.id;
    if (!id) return;
    // after a reload of this page the window's handle is gone: its name finds it again without loading anything
    let w = winRef.current;
    if (!w || w.closed) {
      try {
        w = window.open("", windowName(id));
      } catch {
        w = null;
      }
      winRef.current = w;
    }
    w?.focus();
    if (itemNow.current) post({ t: "show", ref: itemNow.current });
  };
  const windowButton = win.open ? (
    <button type="button" data-testid="button-catalog-window" title={WINDOW_TEXTS.windowButtonTitle} className={cn(buttonVariants({ variant: "quiet", size: "sm" }), "px-2")} onClick={raiseWindow}>
      {WINDOW_TEXTS.windowButton}
    </button>
  ) : null;

  /** S41-05: the drawer's icon button: opens the details window, or brings it forward with the current item. */
  const popOut = (from: CatalogItemView) => {
    const id = channel.current?.id;
    if (!id) return;
    if (winNow.current.open) {
      // a second click: the window to the front (where the browser allows it) and the current item shown
      winRef.current?.focus();
      post({ t: "show", ref: from.ref });
      return;
    }
    let opened: Window | null = null;
    try {
      opened = window.open(windowAddress(organization.id, from.ref, id), windowName(id), WINDOW_FEATURES);
    } catch {
      opened = null;
    }
    if (!opened) {
      toast(WINDOW_TEXTS.blocked);
      return;
    }
    winRef.current = opened;
    const next = { open: true, pinned: false };
    winNow.current = next;
    setWin(next);
    toast(WINDOW_TEXTS.opened);
  };

  // the catalog is open again: InfoMapper's way back to it ends (C7)
  useEffect(() => dropCatalogReturn(window.sessionStorage), []);
  // slice 40 (C7): an address whose filter values the server dropped (malformed, or no item in scope has them) is
  // written again as what the page shows
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search);
    if (JSON.stringify([asked.getAll("f"), asked.getAll("c")]) !== JSON.stringify([first.state.filters, first.state.conditions])) window.history.replaceState(null, "", addressNow());
  }, [first.state.filters, first.state.conditions, addressNow]);

  // Esc closes the drawer; ↑ ↓ (or j k) move through the results and the drawer follows (outside a text field)
  const rows = view.rows;
  const stepTableNow = useRef(stepTable);
  useEffect(() => {
    stepTableNow.current = stepTable;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || inTextField(e.target)) return;
      if (e.key === "Escape" && itemNow.current && !winNow.current.open) {
        e.preventDefault();
        close();
        return;
      }
      const step = e.key === "ArrowDown" || e.key === "j" ? 1 : e.key === "ArrowUp" || e.key === "k" ? -1 : 0;
      // step 7 (note 3): in the lineage table they walk the column of the item last opened there
      if (tabNow.current !== "search") {
        if (!step || !itemNow.current) return;
        e.preventDefault();
        stepTableNow.current(step);
        return;
      }
      if (!step || !itemNow.current || !rows.length) return;
      e.preventDefault();
      const at = rows.findIndex((r) => rowRef(r) === itemNow.current);
      const next = rows[at < 0 ? (step > 0 ? 0 : rows.length - 1) : Math.min(rows.length - 1, Math.max(0, at + step))]!;
      if (rowRef(next) === itemNow.current) return;
      openRow(next);
      const el = document.querySelector<HTMLElement>(`[data-testid="row-catalog-result"][data-ref="${CSS.escape(rowRef(next))}"]`);
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ block: "nearest" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rows, close, openRow]);
  /** Step 7 (note 3): the drawer's "Previous item" and "Next item" in the search: the results' neighbour, as the keys. */
  const stepSearch = (dir: 1 | -1) => {
    const to = stepTarget(dir, itemNow.current, "search");
    if (!to) return;
    show(to.ref, []);
    document.querySelector<HTMLElement>(`[data-testid="row-catalog-result"][data-ref="${CSS.escape(to.ref)}"]`)?.scrollIntoView({ block: "nearest" });
  };
  const change = (patch: Partial<CatalogState>, open?: boolean) => {
    if (timer.current) clearTimeout(timer.current);
    ask({ ...view.state, q, ...patch }, open);
  };
  const type = (text: string) => {
    setQ(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => ask({ ...view.state, q: text }), DEBOUNCE_MS);
  };
  const toggleFilter = (token: string) => {
    const now = view.state.filters;
    change({ filters: now.includes(token) ? now.filter((t) => t !== token) : [...now, token] });
  };
  const togglePanel = () => {
    const open = !panelNow.current;
    panelNow.current = open;
    setPanel(open);
    // opening asks for the facets' counts (an answer without filters has none)
    if (open && !view.facets) change({}, open);
  };
  const copyQuery = () => {
    const text = view.query;
    void navigator.clipboard.writeText(text).then(
      () => toast("Query copied."),
      () => toast(text),
    );
  };
  /** Slice 42 (S42-05): a tag chip in the drawer searches for "#{tag}" in the current scope, in every kind. */
  const searchTag = (tag: string) => {
    const text = `#${tag}`;
    if (tabNow.current !== "search") showTab("search");
    setQ(text);
    change({ q: text, kind: ALL_TAB });
  };
  const example = (text: string) => {
    setQ(text);
    change({ q: text });
    field.current?.focus();
  };

  // step 7 (note 4): the drawer's item in the table: its column ticked once (with a toast), its rows highlighted and the
  // first (or the row the arrows reached) scrolled into view; a pick otherwise asks nothing of the server (note 5)
  useEffect(() => {
    if (tab !== "lineage" || !tableView || tableBusy || !picked || followed.current === picked) return;
    followed.current = picked;
    const t = tableView.state.table;
    if (picked === t.start) return;
    const kind = parseItemRef(picked)?.kind;
    const col = kind ? columnOfKind(kind) : null;
    if (!col || t.columns.includes(col) || (col === "dim" && !tableView.infocube)) return;
    toast(FOLLOW_TEXTS.columnAdded(COLUMN_LABELS[col]));
    askTable({ ...tableNow.current, columns: PICKABLE.filter((k) => k === col || tableNow.current.columns.includes(k)) });
  }, [tab, tableView, tableBusy, picked, askTable, toast]);
  useEffect(() => {
    if (tab !== "lineage" || !tableView || !picked) return;
    const holding = rowsHolding(tableView, picked);
    if (!holding.length) return;
    const at = cursor.row !== null && holding.includes(cursor.row) ? cursor.row : holding[0]!;
    document.querySelectorAll<HTMLElement>('[data-testid="row-lineage"]')[at]?.scrollIntoView({ block: "nearest" });
  }, [tab, tableView, picked, cursor.row]);

  // "/" puts the cursor in the field, outside a text field
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.closest("input, textarea, select, [contenteditable='true']") || t.isContentEditable)) return;
      e.preventDefault();
      field.current?.focus();
      field.current?.select();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  useEffect(() => () => void (filterTimer.current && clearTimeout(filterTimer.current)), []);

  const { state } = view;
  const browsing = !state.q.trim();
  // step 7 (note 4): the drawer's item in none of the table's rows, even with its column ticked
  const pickedKind = picked ? parseItemRef(picked)?.kind : undefined;
  const pickedColumn = pickedKind ? columnOfKind(pickedKind) : null;
  const missing =
    tab === "lineage" && tableView && !tableBusy && picked && pickedKind && item && item.ref === picked && picked !== tableView.state.table.start && startsTable(pickedKind) && (!pickedColumn || tableView.state.table.columns.includes(pickedColumn)) && !rowsHolding(tableView, picked).length
      ? { name: item.name, onStart: () => tableFrom(picked, pickedKind) }
      : null;
  const many = organizations.length > 1;
  return (
    <div className="flex min-h-dvh flex-col bg-im-surface">
      <PlatformBar
        title={
          <>
            InfoCatalog
            {!many && <small className="ml-1.5 text-xs font-normal text-im-ink-3">{organization.name}</small>}
          </>
        }
        user={user}
        example={helpExample}
      >
        <div role="tablist" aria-label="Views" data-testid="tabs-catalog-view" className={cn(tabsListVariants({ density: "bar" }), "ml-2 max-[601px]:ml-0")}>
          {(
            [
              ["search", TAB_SEARCH],
              ["lineage", TAB_LINEAGE],
            ] as const
          ).map(([key, label]) => (
            <button key={key} type="button" role="tab" data-testid="tab-catalog-view" data-view={key} aria-selected={tab === key} className={tabVariants({ density: "bar" })} onClick={() => showTab(key)}>
              {label}
            </button>
          ))}
        </div>
        {/* slice 44 (S44-03): who writes catalog content in the organization, read only */}
        {!helpExample && <CatalogEditorsButton organizationId={organization.id} organizationName={organization.name} />}
        {many && (
          <Select
            size="bar"
            aria-label="Organization"
            data-testid="select-catalog-organization"
            className="w-auto max-w-[240px] max-[601px]:max-w-[110px]"
            value={organization.id}
            fit
            onValueChange={(org) => window.location.assign(addressOf({ org, q: "", scope: null, kind: ALL_TAB, item: null, filters: [], conditions: [], tab: "search", table: DEFAULT_TABLE }))}
            options={organizations.map((o) => ({ value: o.id, label: o.name }))}
          />
        )}
      </PlatformBar>
      <main data-testid="page-catalog" data-tab={tab} data-table={tab === "lineage" && tableView ? tableKey("lineage", tableView.state.table) : undefined} data-organization={organization.id} data-query={state.q} data-kind={state.kind} data-scope={state.scope ?? ""} data-filters={state.filters.join("|")} data-conditions={state.conditions.join(";")} data-item={picked ?? ""} data-window={win.open ? (win.pinned ? "pinned" : "open") : undefined} className={cn("mx-auto w-full max-w-[1100px] px-6 pb-16 pt-9 max-[601px]:px-4", item && !win.open && DRAWER_ROOM)}>
        {tab === "lineage" ? (
          tableView && (
            <LineageTable
              view={tableView}
              organization={organization}
              busy={tableBusy}
              drawerItem={item ? { ref: item.ref, label: `${item.kindLabel.toLowerCase()} ${item.name}` } : null}
              current={picked}
              filterText={rowFilter}
              onTable={changeTable}
              onScope={(scope) => askTable(tableNow.current, scope)}
              onFilter={typeRowFilter}
              onOpen={openCell}
              onStartItem={openStartItem}
              missing={missing}
              exportButtons={
                <>
                  {windowButton}
                  <ExportButtons what="table" formats={["md", "csv"]} busy={exports.busy} onExport={(f) => exports.run("table", f, stateForExport())} />
                </>
              }
            />
          )
        ) : (
          <>
            <div className="relative">
              <svg viewBox="0 0 18 18" className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 fill-none stroke-im-ink-3 stroke-[1.6]" aria-hidden>
                <circle cx="8" cy="8" r="5.5" />
                <path d="M12 12l4 4" />
              </svg>
              <Input
                ref={field}
                size="search"
                type="search"
                data-testid="input-catalog-search"
                aria-label="Search the catalog"
                placeholder={SEARCH_PLACEHOLDER}
                autoComplete="off"
                value={q}
                onChange={(e) => type(e.currentTarget.value)}
              />
            </div>
            <div className="flex min-h-[30px] flex-wrap items-center gap-2.5 pt-3">
              <FiltersLine open={panel} labels={view.filterLabels} conditions={view.conditions} onToggle={togglePanel} onClear={() => change({ filters: [], conditions: [] })} />
              <Select
                size="sm"
                aria-label="Where to search"
                data-testid="select-catalog-scope"
                className="w-auto max-w-[320px]"
                value={state.scope ?? ""}
                fit
                onValueChange={(v) => change({ scope: v || null })}
                options={scopeOptions(organization)}
              />
            </div>
            {panel && view.facets && (
              <>
                <FacetChips facets={view.facets} onToggle={toggleFilter} onClearFacet={(f) => change({ filters: view.state.filters.filter((t) => !f.options.some((o) => o.token === t)) })} />
                <ConditionChips view={view} onChange={(conditions) => change({ conditions })} />
                <QueryLine query={view.query} onCopy={copyQuery} />
              </>
            )}
            <div role="tablist" aria-label="Kinds" data-testid="tabs-catalog-kinds" className={cn(tabsListVariants({ density: "panel" }), "mt-3 flex-wrap gap-x-3.5 border-b border-im-line max-[600px]:flex-nowrap")}>
              {view.tabs.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  data-testid="tab-catalog-kind"
                  data-kind={t.key}
                  aria-selected={state.kind === t.key}
                  disabled={t.key !== ALL_TAB && t.key !== state.kind && t.count === 0}
                  onClick={() => change({ kind: state.kind === t.key && t.key !== ALL_TAB ? ALL_TAB : t.key })}
                  className={cn(tabVariants({ density: "panel" }), "disabled:cursor-default disabled:opacity-45 disabled:hover:text-im-ink-3")}
                >
                  {t.label}
                  <span className={TAB_COUNT}>{t.count.toLocaleString("en")}</span>
                </button>
              ))}
            </div>
            <div className="pt-4">
              {browsing && state.kind === ALL_TAB ? (
                <EmptyState view={view} onExample={example} onBrowse={(kind) => change({ kind })} />
              ) : view.rows.length === 0 ? (
                <Nothing view={view} organization={organization.name} />
              ) : (
                <Results view={view} current={picked} onOpen={openRow} exportButtons={
                  <span className="flex items-center gap-1">
                    {windowButton}
                    <ExportButtons what="results" formats={["md", "csv"]} busy={exports.busy} onExport={(f) => exports.run("results", f, stateForExport())} />
                  </span>
                }
              />
              )}
            </div>
          </>
        )}
      </main>
      {item && !win.open && (
        <Drawer label="Details" onClose={close} testId="drawer-catalog">
          <ItemDrawer item={item} catalogPath={addressNow} canGoBack={trail.length > 0} busy={busy} onBack={goBack} onClose={close} onOpen={openLink} onTable={(layer) => tableFrom(item.ref, item.kind, layer)} onMarkdown={() => exports.run("item", "md", { ...stateForExport(), item: item.ref })} markdownBusy={exports.busy === "item:md"} onPopOut={() => popOut(item)} onStep={(dir) => (tab === "search" ? stepSearch(dir) : stepTable(dir))} canPrevious={!!stepTarget(-1, picked, tab)} canNext={!!stepTarget(1, picked, tab)} entry={{ actions: entryActions, org: organization.id, onSaved: () => show(item.ref, trail) }} onTag={searchTag} />
        </Drawer>
      )}
      {exports.dialog}
      {/* slice 58 (D-T3): the help page the drawer's "?" opens; its Esc and Back come before the drawer's (help-store) */}
      <HelpPage places={helpPlaces} example={helpExample} />
    </div>
  );
}

function Box({ testId, title, children }: { testId: string; title: string; children: ReactNode }) {
  return (
    <div data-testid={testId} className="rounded-lg border border-dashed border-im-line bg-im-surface p-[22px] text-im-ink-2">
      <h3 className="m-0 mb-1.5 text-[15px] font-semibold text-im-ink">{title}</h3>
      {children}
    </div>
  );
}

function EmptyState({ view, onExample, onBrowse }: { view: CatalogView; onExample: (q: string) => void; onBrowse: (kind: string) => void }) {
  return (
    <Box testId="box-catalog-empty" title="What are you looking for?">
      Type a name, a word from a definition or a classification. Or browse everything of one kind.
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {EXAMPLE_SEARCHES.map((t) => (
          <button key={t} type="button" data-testid="button-catalog-example" className={filterChipVariants()} onClick={() => onExample(t)}>
            {t}
          </button>
        ))}
      </div>
      <div className="mt-3.5 grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-2.5">
        {view.tabs
          .filter((t) => t.key !== ALL_TAB && t.count > 0)
          .map((t) => (
            <button
              key={t.key}
              type="button"
              data-testid="button-catalog-browse"
              data-kind={t.key}
              title={`Browse all ${t.label.toLowerCase()}`}
              className={cn(filterChipVariants(), "h-auto min-h-target flex-col items-start gap-0 whitespace-normal rounded-md px-3 py-2 text-left")}
              onClick={() => onBrowse(t.key)}
            >
              <b className="text-[16px] font-semibold text-im-ink">{t.count.toLocaleString("en")}</b>
              <span>Browse all {t.label.toLowerCase()}</span>
            </button>
          ))}
      </div>
    </Box>
  );
}

function Nothing({ view, organization }: { view: CatalogView; organization: string }) {
  const tab = view.tabs.find((t) => t.key === view.state.kind);
  const what = view.state.kind === ALL_TAB ? "items" : (tab?.label ?? "items").toLowerCase();
  const q = view.state.q.trim();
  return (
    <Box testId="box-catalog-nothing" title="Nothing found">
      No {what}
      {q ? ` match “${q}”` : " found"} in {view.state.scope ? "this workspace" : organization}. Check the spelling, or search the whole organization.
    </Box>
  );
}

const COLUMNS = "grid-cols-[minmax(0,2.3fr)_108px_minmax(0,1.3fr)_minmax(0,1.5fr)]";
const COLUMNS_MANY = "grid-cols-[minmax(0,2.1fr)_108px_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.4fr)]";

function Results({ view, current, onOpen, exportButtons }: { view: CatalogView; current: string | null; onOpen: (r: CatalogRowView) => void; exportButtons: ReactNode }) {
  const cols = view.many ? COLUMNS_MANY : COLUMNS;
  return (
    <>
      <div className="flex items-center justify-between gap-2 pb-1">
        <div data-testid="text-catalog-summary" className="px-0.5 text-xs text-im-ink-3">
          {view.total.toLocaleString("en")} result{view.total === 1 ? "" : "s"}
        </div>
        {exportButtons}
      </div>
      <div role="table" aria-label="Results" data-testid="table-catalog-results" className="flex flex-col">
        <div role="row" className={cn("grid items-baseline gap-x-4 border-b border-im-line px-2.5 py-1.5 text-[12px] text-im-ink-3 max-[900px]:hidden", cols)}>
          <span role="columnheader">Item</span>
          <span role="columnheader">Kind</span>
          <span role="columnheader">Details</span>
          {view.many && <span role="columnheader">Workspace</span>}
          <span role="columnheader">Marks</span>
        </div>
        {view.rows.map((r) => (
          <Row key={r.key} row={r} cols={cols} many={view.many} current={current === rowRef(r)} onOpen={onOpen} />
        ))}
      </div>
      {view.more > 0 && (
        <p data-testid="text-catalog-more" className="m-0 px-2.5 pt-3 text-[12.5px] text-im-ink-3">
          {view.more.toLocaleString("en")} more: narrow the search
        </p>
      )}
    </>
  );
}

function Row({ row, cols, many, current, onOpen }: { row: CatalogRowView; cols: string; many: boolean; current: boolean; onOpen: (r: CatalogRowView) => void }) {
  return (
    <div
      role="row"
      tabIndex={0}
      aria-current={current || undefined}
      data-testid="row-catalog-result"
      data-kind={row.kind}
      data-id={row.id}
      data-workspace={row.workspaceId}
      data-ref={rowRef(row)}
      onClick={() => onOpen(row)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && e.target === e.currentTarget) {
          e.preventDefault();
          onOpen(row);
        }
      }}
      className={cn(
        "grid cursor-pointer items-baseline gap-x-4 rounded-md border-b border-im-line/70 px-2.5 py-3 outline-none hover:bg-im-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-im-logical max-[900px]:grid-cols-1 max-[900px]:gap-y-1",
        current && "bg-im-logical-soft hover:bg-im-logical-soft",
        cols,
      )}
    >
      <span role="cell" className="min-w-0 font-medium [overflow-wrap:anywhere]">
        <span data-testid="text-result-name">
          <Marked text={row.name} ranges={row.nameRanges} />
        </span>
        {row.definition && (
          <small data-testid="text-result-definition" className="mt-0.5 block truncate text-[12.5px] font-normal text-im-ink-3" title={row.definition.text}>
            <Marked text={row.definition.text} ranges={row.definition.ranges} />
          </small>
        )}
      </span>
      <span role="cell" data-testid="text-result-kind" className="text-[12px] uppercase tracking-[.05em] text-im-ink-3">
        {row.kindLabel}
      </span>
      <span role="cell" data-testid="cell-result-details" className="min-w-0 text-[12.5px] text-im-ink-2 [overflow-wrap:anywhere]">
        <span data-testid="text-result-path">
          <Marked text={row.path} ranges={row.pathRanges} />
        </span>
        {/* slice 42 (S42-05): the item's catalog tags after the path, outside its text */}
        {row.tags.length > 0 && (
          <span data-testid="text-result-tags" className="mt-0.5 block text-xs text-im-ink-3">
            {row.tags.map((t) => `#${t}`).join(" ")}
          </span>
        )}
        {/* slice 44 (S44-04): the effective owner after the tags */}
        {row.owner && (
          <span data-testid="text-result-owner" className="mt-0.5 block text-xs text-im-ink-3 [overflow-wrap:anywhere]">
            Owner: {row.owner}
          </span>
        )}
      </span>
      {many && (
        <span role="cell" data-testid="text-result-workspace" className="min-w-0 text-[12.5px] text-im-ink-2 [overflow-wrap:anywhere]">
          {row.workspace}
        </span>
      )}
      <span role="cell" data-testid="text-result-marks" className="flex flex-wrap gap-1">
        {row.marks.map((m) => (
          <span key={m.text} className={chipVariants({ tone: m.tone === "pii" ? "pii" : "neutral" })}>
            {m.text}
          </span>
        ))}
        {/* slice 45 (S45-01): "{met}/{total} filled" only while something is missing */}
        {row.completeness && (
          <span data-testid="text-result-completeness" title={row.completeness.title} className={chipVariants({ tone: "pii" })}>
            {row.completeness.text}
          </span>
        )}
      </span>
    </div>
  );
}

/** A text with its matches highlighted (`<mark>`), from the domain's ranges; never HTML from the text. */
function Marked({ text, ranges }: { text: string; ranges: readonly TextRange[] }) {
  if (!ranges.length) return <>{text}</>;
  const out: ReactNode[] = [];
  let at = 0;
  for (const [start, end] of ranges) {
    if (start > at) out.push(text.slice(at, start));
    out.push(
      <mark key={start} className="rounded-[2px] bg-[#FFE9A8] text-inherit dark:bg-[#5A4A14]">
        {text.slice(start, end)}
      </mark>,
    );
    at = end;
  }
  if (at < text.length) out.push(text.slice(at));
  return <>{out}</>;
}
