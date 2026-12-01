// The details window for a second screen (slice 41, S41-05; acceptance § 8, C6 (a), guardrail 5, AD-43 as proposed): the
// messages between the main catalog tab and its window, one `BroadcastChannel` per main tab, and what each side does with
// them, as pure reducers. A message carries only an item's address (`{kind}:{workspaceId}:{id}`), a place in InfoMapper
// (a path of the app) and the window's lifecycle, never model data: the window reads its item from the server through the
// drawer's route, port and rights.
//
// - **The main tab** opens the window (`window.open` with a name per tab) and sends `show` for every item picked (a result,
//   ↑ ↓, a lineage table's cell); on its load it sends `hello` and learns from `here` that its window is open (a reload),
//   from `closed` that it went; on `pagehide` it sends `main-closed`; it answers `open` (InfoMapper in the main tab) with
//   `opened`; it sends its theme when the person chooses one (C6).
// - **The window** answers `hello` with `here`, sends `here` when it loads and `closed` on `pagehide`, `pinned` when pinned
//   or followed again; it follows `show` unless pinned; it asks the main tab to open InfoMapper (`open`) and opens it
//   itself when no `opened` comes within `OPEN_WAIT_MS`; its "Open as a table" and "+{n} more" ask the main tab to open
//   the lineage table from its item (`table`), which answers `opened` too.

import { parseItemRef } from "./item";

export type ThemeName = "light" | "dark" | "system";

export type WindowMessage =
  | { readonly t: "show"; readonly ref: string }
  | { readonly t: "hello" }
  | { readonly t: "here"; readonly pinned: boolean }
  | { readonly t: "pinned"; readonly on: boolean }
  | { readonly t: "closed" }
  | { readonly t: "main-closed" }
  | { readonly t: "open"; readonly href: string; readonly workspaceId: string }
  | { readonly t: "opened" }
  /** Step 5's answers: the window's "Open as a table" or "+{n} more" (`layer`), the lineage table in the main tab. */
  | { readonly t: "table"; readonly ref: string; readonly layer?: string }
  | { readonly t: "theme"; readonly theme: ThemeName };

/** How long the window waits for the main tab's `opened` before it opens InfoMapper itself. */
export const OPEN_WAIT_MS = 500;
/** The window's size (the prototype's). */
export const WINDOW_FEATURES = "popup=yes,width=1200,height=860";
export const WINDOW_PATH = "/catalog/window";

/** The channel of one main tab. */
export const channelName = (id: string): string => `infocatalog-window:${id}`;
/** The window's name for `window.open`: one per main tab, so two catalog tabs never steer each other's window. */
export const windowName = (id: string): string => `infocatalog-details-${id}`;
/** A main tab's id: what `crypto.randomUUID` gives, and nothing else from an address. */
export const isChannelId = (id: unknown): id is string => typeof id === "string" && /^[a-z0-9-]{8,64}$/.test(id);

/** The window's address: the organization, the item and the channel. */
export const windowAddress = (org: string, ref: string, channel: string): string => `${WINDOW_PATH}?${new URLSearchParams({ org, item: ref, ch: channel }).toString()}`;

/** A path of the app the window may ask the main tab to open: same origin, never a protocol or another host. */
const safePath = (href: unknown): href is string => typeof href === "string" && href.startsWith("/") && !href.startsWith("//") && !/[\s\\]/.test(href) && href.length <= 2000;

/** A message from the channel, checked (another tab's or a stale script's message is dropped). */
export function windowMessageOf(data: unknown): WindowMessage | null {
  const x = data as Record<string, unknown> | null;
  if (!x || typeof x !== "object") return null;
  switch (x.t) {
    case "show":
      return typeof x.ref === "string" && parseItemRef(x.ref) ? { t: "show", ref: x.ref } : null;
    case "hello":
    case "closed":
    case "main-closed":
    case "opened":
      return { t: x.t };
    case "here":
      return { t: "here", pinned: x.pinned === true };
    case "pinned":
      return { t: "pinned", on: x.on === true };
    case "open":
      return safePath(x.href) && typeof x.workspaceId === "string" ? { t: "open", href: x.href, workspaceId: x.workspaceId } : null;
    case "theme":
      return x.theme === "light" || x.theme === "dark" || x.theme === "system" ? { t: "theme", theme: x.theme } : null;
    case "table":
      if (typeof x.ref !== "string" || !parseItemRef(x.ref)) return null;
      if (x.layer === undefined) return { t: "table", ref: x.ref };
      return typeof x.layer === "string" && /^[a-z]{1,24}$/.test(x.layer) ? { t: "table", ref: x.ref, layer: x.layer } : null;
    default:
      return null;
  }
}

// ---- the main tab ----

export interface MainSide {
  /** The window is open (it said `here`). */
  readonly open: boolean;
  readonly pinned: boolean;
}
export const MAIN_START: MainSide = { open: false, pinned: false };

export interface MainStep {
  readonly state: MainSide;
  readonly reply?: WindowMessage;
  /** The window went: the drawer comes back with the current item. */
  readonly drawerBack?: true;
  /** Open this place of InfoMapper in the main tab. */
  readonly navigate?: { readonly href: string; readonly workspaceId: string };
  /** Open the lineage table from this item, with the layer clicked (the drawer's rules). */
  readonly table?: { readonly ref: string; readonly layer?: string };
}

export function mainReduce(s: MainSide, m: WindowMessage): MainStep {
  switch (m.t) {
    case "here":
      return { state: { open: true, pinned: m.pinned } };
    case "pinned":
      return { state: { ...s, pinned: m.on } };
    case "closed":
      return s.open ? { state: MAIN_START, drawerBack: true } : { state: MAIN_START };
    case "open":
      return { state: s, reply: { t: "opened" }, navigate: { href: m.href, workspaceId: m.workspaceId } };
    case "table":
      return { state: s, reply: { t: "opened" }, table: m.layer ? { ref: m.ref, layer: m.layer } : { ref: m.ref } };
    default:
      // the main tab's own messages (show, hello, main-closed, opened, theme) are not for it
      return { state: s };
  }
}

/** What the main tab does with an item picked: the window shows it (unless pinned, which the window decides), or the drawer. */
export const pickedGoesTo = (s: MainSide): "window" | "drawer" => (s.open ? "window" : "drawer");

// ---- the window ----

export interface WindowSide {
  /** The item the window shows (its own trail aside). */
  readonly ref: string;
  readonly pinned: boolean;
  /** The main tab said it went (closed or reloading); a `hello` brings it back. */
  readonly mainGone: boolean;
}

export interface WindowStep {
  readonly state: WindowSide;
  readonly reply?: WindowMessage;
  /** Read and show this item (a new pick in the main tab). */
  readonly show?: string;
  /** Show this theme (C6). */
  readonly theme?: ThemeName;
}

export function windowReduce(s: WindowSide, m: WindowMessage): WindowStep {
  switch (m.t) {
    case "show":
      if (s.pinned || m.ref === s.ref) return { state: { ...s, mainGone: false } };
      return { state: { ...s, ref: m.ref, mainGone: false }, show: m.ref };
    case "hello":
      return { state: { ...s, mainGone: false }, reply: { t: "here", pinned: s.pinned } };
    case "main-closed":
      return { state: { ...s, mainGone: true } };
    case "theme":
      return { state: s, theme: m.theme };
    default:
      // the window's own messages, and `opened` (its wait handles it)
      return { state: s };
  }
}

/** The window pinned or followed again: its new state and the message the main tab learns it from. */
export const pinStep = (s: WindowSide, on: boolean): WindowStep => ({ state: { ...s, pinned: on }, reply: { t: "pinned", on } });

export const WINDOW_TEXTS = {
  button: "Open the details in a window of their own: drag it to a second screen",
  opened: "The details have their own window now: drag it to your second screen. It follows what you pick here.",
  blocked: "The browser blocked the new window. Allow pop-ups for this page; until then the details stay in the side panel.",
  brand: "InfoCatalog",
  hint: "details window",
  follows: "Follows the selection in the main window",
  pinned: "Pinned to this item",
  pin: "Pin this item",
  follow: "Follow again",
  openedInMain: "Opened in the main window.",
  /** Step 5's answers: the main page's summary line, while the window is open. */
  windowButton: "Details window ↗",
  windowButtonTitle: "Bring the details window forward with the current item",
} as const;
