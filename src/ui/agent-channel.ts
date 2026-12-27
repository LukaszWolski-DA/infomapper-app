// What the windows of one person tell each other about the chat «Ask the agent» (slice 70, D-T10): a `BroadcastChannel` per
// person, since removing the key and signing out concern the chat windows of every workspace. A main window tells what it shows
// and has selected, and the cards of its canvas (names as InfoMapper writes them, at most 50 of each); a chat window asks for it, and asks one of them to
// select an element or to mark several; that one answers. A message about a model carries its workspace. Nothing here ever holds a key; whatever else arrives is dropped (`agentMessageOf`).

import { NO_VIEW, SUBJECT_MAX, type MainView, type Named, type Place, type SubjectElement } from "@/domain/chat/subject";

export const agentChannelName = (personId: string): string => `infomapper-agent:${personId}`;

/** `key-stored`: a key is remembered on this device now, read it there; `key-removed`: forget it; `signed-out`: the same, and stop. */
const PLAIN = ["key-stored", "key-removed", "signed-out"] as const;

export type AgentMessage =
  | { readonly t: (typeof PLAIN)[number] }
  /** A chat window asks the main windows of its workspace what they show. */
  | { readonly t: "ask"; readonly workspace: string }
  /** A main window's view; `used`: when the person last used that window, so the newest one leads. */
  | { readonly t: "view"; readonly workspace: string; readonly window: string; readonly used: number; readonly view: MainView }
  /** A main window closed, or left the workspace. */
  | { readonly t: "gone"; readonly workspace: string; readonly window: string }
  /** A chat window: select this element, or fade everything but these (view state only). */
  | { readonly t: "select"; readonly workspace: string; readonly window: string; readonly element: SubjectElement }
  | { readonly t: "mark"; readonly workspace: string; readonly window: string; readonly elements: readonly SubjectElement[] }
  /** To every main window of the workspace. */
  | { readonly t: "unmark"; readonly workspace: string }
  /** The main window's answers. `here`: how many of the elements are on its canvas; with none, nothing is marked. */
  | { readonly t: "selected"; readonly workspace: string; readonly window: string; readonly found: Found }
  | { readonly t: "marked"; readonly workspace: string; readonly window: string; readonly here: number; readonly of: number }
  /** The marks ended there. */
  | { readonly t: "unmarked"; readonly workspace: string; readonly window: string };

/** Shown on the canvas or in the details panel; no longer in the model; or the window has no canvas to show it on. */
const FOUND = ["shown", "gone", "no_canvas"] as const;
export type Found = (typeof FOUND)[number];
/** At most this many elements of one answer are marked. */
export const MARKS_MAX = 500;

const ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const NAME_MAX = 1000;
type Raw = Record<string, unknown>;

const shape = (v: unknown, keys: readonly string[]): v is Raw => !!v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === keys.length && keys.every((k) => k in v);
const isId = (v: unknown): v is string => typeof v === "string" && ID.test(v);
const isName = (v: unknown): v is string => typeof v === "string" && v.length <= NAME_MAX;
const isCount = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;
const isPlace = (v: unknown): v is Place | null => v === null || (shape(v, ["id", "name"]) && isId(v.id) && isName(v.name));
const isElement = (v: unknown): v is SubjectElement => shape(v, ["kind", "id", "name"]) && typeof v.kind === "string" && /^[a-z_]{1,40}$/.test(v.kind) && isId(v.id) && isName(v.name);
const isNamed = ({ elements, more }: Raw): boolean => Array.isArray(elements) && elements.length <= SUBJECT_MAX && elements.every(isElement) && isCount(more);
const isCards = (v: unknown): v is Named => shape(v, ["elements", "more"]) && isNamed(v);
const isView = (v: unknown): v is MainView => shape(v, ["canvas", "project", "elements", "more", "cards"]) && isPlace(v.canvas) && isPlace(v.project) && isNamed(v) && isCards(v.cards);

/** The message as it arrived, or null: one known kind in its exact shape and nothing else. */
export function agentMessageOf(data: unknown): AgentMessage | null {
  if (!data || typeof data !== "object") return null;
  const t = (data as Raw).t;
  const plain = PLAIN.find((k) => k === t);
  if (plain) return shape(data, ["t"]) ? { t: plain } : null;
  if (t === "ask") return shape(data, ["t", "workspace"]) && isId(data.workspace) ? (data as AgentMessage) : null;
  if (t === "unmark") return shape(data, ["t", "workspace"]) && isId(data.workspace) ? (data as AgentMessage) : null;
  const of = (...more: string[]) => (shape(data, ["t", "workspace", "window", ...more]) && isId(data.workspace) && isId(data.window) ? data : null);
  const good = (raw: Raw | null, check: (raw: Raw) => boolean = () => true) => (raw && check(raw) ? (raw as AgentMessage) : null);
  if (t === "gone" || t === "unmarked") return good(of());
  if (t === "select") return good(of("element"), (m) => isElement(m.element));
  if (t === "mark") return good(of("elements"), (m) => Array.isArray(m.elements) && m.elements.length <= MARKS_MAX && m.elements.every(isElement));
  if (t === "selected") return good(of("found"), (m) => FOUND.some((f) => f === m.found));
  if (t === "marked") return good(of("here", "of"), (m) => isCount(m.here) && isCount(m.of));
  if (t === "view") return good(of("used", "view"), (m) => isCount(m.used) && isView(m.view));
  return null;
}

/** An open end of the channel; a browser without channels has nobody to tell and hears nothing. */
export function agentChannel(personId: string, heard?: (message: AgentMessage) => void): { tell: (message: AgentMessage) => void; close: () => void } {
  if (typeof BroadcastChannel === "undefined") return { tell: () => undefined, close: () => undefined };
  const channel = new BroadcastChannel(agentChannelName(personId));
  if (heard)
    channel.onmessage = (e: MessageEvent<unknown>) => {
      const message = agentMessageOf(e.data);
      if (message) heard(message);
    };
  return { tell: (message) => channel.postMessage(message), close: () => channel.close() };
}

/** Tells the person's other windows once. */
export function tellAgentWindows(personId: string, message: AgentMessage): void {
  const channel = agentChannel(personId);
  channel.tell(message);
  channel.close();
}

/** Listens until the answer is called. */
export const onAgentMessage = (personId: string, heard: (message: AgentMessage) => void): (() => void) => agentChannel(personId, heard).close;

/** The main windows of one workspace as a chat window knows them: the one used last leads (D-T10). */
export class MainWindows {
  private readonly open = new Map<string, { used: number; view: MainView }>();
  private last: MainView | null = null;

  constructor(private readonly workspace: string) {}

  /** The view that leads after a message, or null when nothing changes for this workspace. */
  hear(message: AgentMessage): MainView | null {
    if ((message.t !== "view" && message.t !== "gone") || message.workspace !== this.workspace) return null;
    if (message.t === "view") this.open.set(message.window, message);
    else this.open.delete(message.window);
    const leads = this.byUse()[0]?.[1];
    // no window left: the project last known
    this.last = leads ? leads.view : { ...NO_VIEW, project: this.last?.project ?? null };
    return this.last;
  }

  private byUse() {
    return [...this.open].sort(([, a], [, b]) => b.used - a.used);
  }
  /** The window that shows an element: the one used last among those with a canvas; else why there is none. */
  forCanvas(): { readonly window: string } | "none" | "no_canvas" {
    const window = this.byUse().find(([, { view }]) => view.canvas)?.[0];
    return window ? { window } : this.open.size ? "no_canvas" : "none";
  }
  /** A window that no longer answers (its browser tab ended without a word). */
  drop(window: string): void {
    this.open.delete(window);
  }
}

/** Where a main window leaves its id, for the chat window it opened. */
const WINDOW_ID = "__imMainWindow";
export const nameMainWindow = (id: string): void => void ((window as unknown as Record<string, unknown>)[WINDOW_ID] = id);

/**
 * Brings the main window forward when it is hidden (another tab in front, or minimized) and it is the one that opened this
 * chat; one in sight stays where it is, since coming forward it could cover the chat. The browser may refuse.
 */
export function bringForward(id: string, opener: unknown = window.opener): void {
  try {
    const w = opener as (Window & Record<string, unknown>) | null;
    if (w && !w.closed && w[WINDOW_ID] === id && w.document.visibilityState === "hidden") w.focus();
  } catch {
    // another site's page by now
  }
}
