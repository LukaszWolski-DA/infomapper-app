// "Not finished yet" (slice 66, D-112, D-T4): what the model still lacks, computed from the model as it stands, read only.
// A finding is an error (a model check) or only something not done yet (here); never both. Nothing here marks a card,
// counts in the status bar or is a model check, and no canvas page computes it: only the project home and the agent's
// `get_model_checks` call it (`tests/model-checks.test.ts` holds that). A module adds its kinds (`ModuleUnfinished`) through
// `src/compose/checks.ts`. As in the checks, an item's words are built only where they are shown.

import type { Uuid } from "../ids";
import type { Attribute, Entity } from "../types";
import type { CheckInput, CheckRef } from "./checks";
import { hasWords } from "./plain-text";

export interface UnfinishedItem {
  readonly go: CheckRef;
  /** The entity it is about: the home's scope and the canvas its line opens. */
  readonly entities: readonly Uuid[];
  /** Slice 67: the row a button on the whole kind corrects, with the version shown («Turn off for all»). */
  readonly fix?: { readonly id: Uuid; readonly version: number };
  readonly text: () => { name: string; detail: string };
}
export interface UnfinishedKind {
  readonly id: string;
  readonly title: string;
  readonly module?: string;
  readonly items: readonly UnfinishedItem[];
}
export interface ModuleUnfinished {
  readonly kinds: readonly UnfinishedKind[];
}

export const UNFINISHED_TEXTS = {
  title: "Not finished yet",
  intro: "What the model still lacks. Normal while you are working on it: nothing here marks a card or counts as a model check.",
  empty: "Nothing is unfinished.",
  nosource: { title: "No source", detail: "neither mapped nor calculated" },
  nodef: { title: "No definition", detail: "no definition" },
  nopk: { title: "No primary key", detail: "no attribute is a primary key" },
  pkempty: { title: "Primary keys that may be empty", detail: "a primary key cannot be empty: turn “Can be empty” off" },
  /** Slice 67: the kind's button, its title and its toast. */
  turnOff: (n: number) => (n === 1 ? "Turn off" : `Turn off for all ${n}`),
  turnOffTitle: "Turns “Can be empty” off for these primary keys, in one step. Model checks may then show foreign keys that disagree with their relationship.",
  turnedOff: (n: number) => `“Can be empty” turned off for ${n} primary key${n === 1 ? "" : "s"}`,
  dictid: { title: "Dictionaries with only an id", detail: (names: readonly string[]) => `only ${names.join(", ")}: no name or description to show` },
} as const;

const NONE: readonly Attribute[] = [];

/** The kinds that have something, InfoMapper's first, in their order; the entities of `scope` only (null: the whole model). */
export function unfinished({ model, lookup, scope }: CheckInput, modules: readonly ModuleUnfinished[] = []): UnfinishedKind[] {
  const nosource: UnfinishedItem[] = [], nodef: UnfinishedItem[] = [], nopk: UnfinishedItem[] = [], pkempty: UnfinishedItem[] = [], dictid: UnfinishedItem[] = [];
  const ofEntity = (e: Entity, detail: () => string): UnfinishedItem => ({ go: { t: "entity", id: e.id }, entities: [e.id], text: () => ({ name: e.name, detail: detail() }) });
  const ofAttribute = (e: Entity, about: readonly Uuid[], a: Attribute, detail: string): UnfinishedItem => ({ go: { t: "attribute", id: a.id }, entities: about, text: () => ({ name: `${e.name}.${a.name}`, detail }) });

  for (const e of model.entities) {
    if (e.deleted_at !== null || (scope && !scope.has(e.id))) continue;
    if (!hasWords(e.definition_text)) nodef.push(ofEntity(e, () => UNFINISHED_TEXTS.nodef.detail));
    if (e.model_level !== "logical") continue;
    const attributes = lookup.attributesOf.get(e.id) ?? NONE;
    const about = [e.id];
    for (const a of attributes) {
      // an attribute whose columns all left the source keeps its mapping: model consistency lists it (D-S7 a)
      if (!a.is_calculated && !lookup.mappingsOfAttribute.get(a.id)?.length) nosource.push(ofAttribute(e, about, a, UNFINISHED_TEXTS.nosource.detail));
      if (!hasWords(a.definition_text)) nodef.push(ofAttribute(e, about, a, UNFINISHED_TEXTS.nodef.detail));
      if (a.is_primary_key && a.is_nullable) pkempty.push({ ...ofAttribute(e, about, a, UNFINISHED_TEXTS.pkempty.detail), fix: { id: a.id, version: a.version } });
    }
    if (!attributes.some((a) => a.is_primary_key)) nopk.push(ofEntity(e, () => UNFINISHED_TEXTS.nopk.detail));
    // only ids: every attribute a primary key, a foreign key or a copy; a business key is something to show (D-S8 a) unless it is one of them
    if (e.stereotype === "dictionary" && attributes.length && attributes.every((a) => a.is_primary_key || a.is_foreign_key || a.copied_from_attribute_id))
      dictid.push(ofEntity(e, () => UNFINISHED_TEXTS.dictid.detail(attributes.map((a) => a.name))));
  }
  const kinds: UnfinishedKind[] = [
    { id: "nosource", title: UNFINISHED_TEXTS.nosource.title, items: nosource },
    { id: "nodef", title: UNFINISHED_TEXTS.nodef.title, items: nodef },
    { id: "nopk", title: UNFINISHED_TEXTS.nopk.title, items: nopk },
    { id: "pkempty", title: UNFINISHED_TEXTS.pkempty.title, items: pkempty },
    { id: "dictid", title: UNFINISHED_TEXTS.dictid.title, items: dictid },
    ...modules.flatMap((m) => m.kinds),
  ];
  return kinds.filter((k) => k.items.length > 0);
}
