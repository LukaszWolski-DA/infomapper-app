// What a question of the chat «Ask the agent» is about (slice 70, D-T3, D-T10): what the main window shows and has selected,
// which part of it the person asks about, and the block sent before the question. A hint for the agent, never a limit. Pure.

/** At most this many elements go with a question; the rest is a number. */
export const SUBJECT_MAX = 50;
const NAME_MAX = 300;

export interface SubjectElement {
  readonly kind: string;
  readonly id: string;
  readonly name: string;
}
export interface Place {
  readonly id: string;
  readonly name: string;
}
/** Elements that go with a question. `more`: the number of those beyond `SUBJECT_MAX`. */
export interface Named {
  readonly elements: readonly SubjectElement[];
  readonly more: number;
}
/** What a main window shows now: the selected elements, and the cards of its canvas. */
export interface MainView extends Named {
  readonly canvas: Place | null;
  readonly project: Place | null;
  readonly cards: Named;
}
/** Nothing in front of the person but the workspace: its home, Documentation, Baselines, or no window at all. */
export const NO_VIEW: MainView = { canvas: null, project: null, elements: [], more: 0, cards: { elements: [], more: 0 } };

/** The elements in the order given, each once: the first `SUBJECT_MAX` named, the others counted. */
export function namedElements(elements: readonly SubjectElement[]): Named {
  const once = [...new Map(elements.map((e) => [e.id, e])).values()];
  return { elements: once.slice(0, SUBJECT_MAX).map((e) => ({ ...e, name: e.name.slice(0, NAME_MAX) })), more: Math.max(0, once.length - SUBJECT_MAX) };
}

export const mainView = (canvas: Place | null, project: Place | null, selected: readonly SubjectElement[], cards: readonly SubjectElement[]): MainView => ({
  canvas,
  project,
  ...namedElements(selected),
  cards: namedElements(canvas ? cards : []),
});

export type SubjectScope = "selection" | "canvas" | "project" | "model";
export const SUBJECT_SCOPES: readonly SubjectScope[] = ["selection", "canvas", "project", "model"];

export type Subject =
  | ({ readonly about: "selection" } & Named)
  | ({ readonly about: "canvas" } & Place & Named)
  | ({ readonly about: "project" } & Place)
  | { readonly about: "model" };

/** What the window's subject line holds: the main window's view, the part chosen by hand, and a subject that stays. */
export interface SubjectState {
  readonly view: MainView;
  /** Chosen by the person; null follows the main window: its selection, else its canvas, else its project. */
  readonly chosen: SubjectScope | null;
  readonly pinned: Subject | null;
}
export const NO_SUBJECT: SubjectState = { view: NO_VIEW, chosen: null, pinned: null };

export const hasScope = (view: MainView, scope: SubjectScope): boolean => (scope === "selection" ? view.elements.length > 0 : scope === "model" || view[scope] !== null);
export const scopeOf = ({ view, chosen }: SubjectState): SubjectScope => (chosen && hasScope(view, chosen) ? chosen : SUBJECT_SCOPES.find((s) => hasScope(view, s))!);

/** The subject of a question asked now. */
export function subjectOf(state: SubjectState): Subject {
  if (state.pinned) return state.pinned;
  const scope = scopeOf(state);
  if (scope === "selection") return { about: scope, elements: state.view.elements, more: state.view.more };
  if (scope === "canvas") return { about: scope, ...state.view.canvas!, ...state.view.cards };
  return scope === "project" ? { about: scope, ...state.view.project! } : { about: scope };
}

/** The elements a subject names, which an answer may link to. */
export const elementsOf = (subject: Subject): readonly SubjectElement[] => ("elements" in subject ? subject.elements : []);

const idsOf = (view: MainView) => view.elements.map((e) => e.id).join();
/** The main window shows something else: a new selection is what the person means now, whatever they chose before. */
export const withView = (state: SubjectState, view: MainView): SubjectState => ({ ...state, view, chosen: view.elements.length > 0 && idsOf(view) !== idsOf(state.view) ? null : state.chosen });
export const withScope = (state: SubjectState, chosen: SubjectScope): SubjectState => ({ ...state, chosen, pinned: null });
/** «Stay with this» and «Follow the selection». */
export const withPin = (state: SubjectState): SubjectState => ({ ...state, pinned: state.pinned ? null : subjectOf(state) });

/** What the subject names, as the window writes it. */
export function subjectText(subject: Subject): string {
  if (subject.about === "model") return "Whole model";
  if (subject.about !== "selection") return `This ${subject.about}: ${subject.name}`;
  const names = subject.elements.map((e) => e.name);
  const count = names.length + subject.more;
  return count > 3 ? `${names[0]}, ${names[1]} and ${count - 2} more` : names.join(", ");
}

/** The block before a question. `<` in a name is escaped, so no name can close it. */
export function subjectBlock(subject: Subject, workspace: string, date: string): string {
  const place = subject.about === "canvas" || subject.about === "project" ? { id: subject.id, name: subject.name } : {};
  const named = "elements" in subject ? { elements: subject.elements.map(({ kind, id, name }) => ({ kind, id, name })), more: subject.more } : {};
  const body = { date, workspace, about: subject.about, ...place, ...named };
  return `<subject>${JSON.stringify(body).replaceAll("<", "\\u003c")}</subject>`;
}

/** A day as the person's calendar has it, `2026-12-27`. */
export const localDay = (d: Date): string => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
