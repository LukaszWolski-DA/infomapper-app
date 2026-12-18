// «Add context…» (slice 64, AC-5 to AC-7; acceptance doc § 5, D-S4, D-S11, D-T2 to D-T4): what the dialog would add
// around an entity of either level or a source table. Pure, from AD-42's lineage function (`stepsOf`, `requirementsOf`)
// and the requirement index (`of`, D-34), never a walk of its own.
//
// - **Lineage:** Sources (up), Targets (down), Source to target (both) or None; One step or the whole chain (D-T2).
// - **Related entities:** the ends of the object's live relationships, one step (a relationship joins entities of one
//   level, `levels.ts`), not offered for a source table; minus what the lineage brings.
// - **Requirements (D-S4):** «Linked to it» is what the object's Requirements section lists (`RequirementIndex.of`:
//   direct, via its attributes or columns, via mappings onto them); «Also through its lineage» adds, for every object the
//   lineage reaches (on the canvas already or not), the requirements InfoCatalog's Lineage shows for it (AD-42's
//   `requirementsOf`, D-92's C1). Related entities bring none.
// - **On the canvas already** (D-T4): left out of what is added, counted apart; they keep their place.

import type { Uuid } from "../ids";
import type { LineageIndex, LineageStep } from "./lineage";
import type { RequirementIndex } from "./requirement-index";

export const CONTEXT_LINEAGE = ["sources", "targets", "both", "none"] as const;
export type ContextLineage = (typeof CONTEXT_LINEAGE)[number];
export const CONTEXT_FAR = ["one", "chain"] as const;
export type ContextFar = (typeof CONTEXT_FAR)[number];
export const CONTEXT_REQUIREMENTS = ["none", "linked", "lineage"] as const;
export type ContextRequirements = (typeof CONTEXT_REQUIREMENTS)[number];

export interface ContextOptions {
  lineage: ContextLineage;
  far: ContextFar;
  related: boolean;
  requirements: ContextRequirements;
}

/** Where «Add context…» starts: a logical entity, a fact or a dimension (an entity of the dimensional level), a table. */
export type ContextStartKind = "logical" | "dimensional" | "table";

/** AC-6's defaults: Source to target for a logical entity, Sources for a fact or a dimension, Targets for a table. */
export function contextDefaults(kind: ContextStartKind): ContextOptions {
  return { lineage: kind === "logical" ? "both" : kind === "dimensional" ? "sources" : "targets", far: "one", related: false, requirements: "none" };
}

/** Over this many cards the preview warns (AC-6). */
export const CONTEXT_WARN_OVER = 30;
/** At most this many cards at once (D-S11: the canvas's own limit, `placeManyOnCanvas`). */
export const CONTEXT_MAX_CARDS = 200;

export const CONTEXT_TEXTS = {
  title: (name: string) => `Add the context of ${name}`,
  intro: "Lineage follows mappings (sources and targets). Related entities and requirements are added only when you choose them.",
  lineage: "Lineage",
  lineageOptions: { sources: "Sources", targets: "Targets", both: "Source to target", none: "None" } satisfies Record<ContextLineage, string>,
  far: "How far",
  farOptions: { one: "One step", chain: "The whole chain" } satisfies Record<ContextFar, string>,
  related: "Also related entities",
  relatedOptions: { no: "No", yes: "By relationships" },
  requirements: "Also requirements",
  requirementsOptions: { none: "None", linked: "Linked to it", lineage: "Also through its lineage" } satisfies Record<ContextRequirements, string>,
  adds: (n: number, here: number) => `Adds ${n} ${n === 1 ? "card" : "cards"}${here ? `; ${here} already on this canvas` : ""}.`,
  nothing: (here: number) => (here ? `Nothing to add: all ${here} already on this canvas.` : "Nothing to add."),
  groups: { sources: "Sources", targets: "Targets", related: "Related entities", requirements: "Requirements" },
  more: (n: number) => `and ${n} more`,
  many: "That is many cards for one canvas. Consider One step, or a new canvas for this context.",
  tooMany: `At most ${CONTEXT_MAX_CARDS} cards at once. Choose One step, or a new canvas.`,
  add: (n: number) => (n ? `Add ${n} ${n === 1 ? "card" : "cards"}` : "Add"),
  cancel: "Cancel",
  undo: (name: string) => `Add the context of ${name}`,
  added: (n: number, name: string) => `Added ${n} ${n === 1 ? "card" : "cards"} around ${name}.`,
  notHere: "Place it on this canvas first.",
  item: "Add context…",
} as const;

/** One card the context names: an entity, a source table or a requirement; `distance` for the lineage's. */
export interface ContextCard {
  readonly kind: "entity" | "source_table" | "requirement";
  readonly id: Uuid;
  readonly distance?: number;
}

export interface ContextGroups {
  /** What is added, each without the cards already on the canvas, nearest first. */
  readonly sources: readonly ContextCard[];
  readonly targets: readonly ContextCard[];
  readonly related: readonly ContextCard[];
  readonly requirements: readonly ContextCard[];
  /** How many cards the context names that are on the canvas already (the start left out). */
  readonly here: number;
  /** How many are added. */
  readonly total: number;
}

export interface ContextInput {
  readonly start: { kind: "entity" | "source_table"; id: Uuid };
  readonly lineage: LineageIndex;
  readonly requirements: RequirementIndex;
  /** The workspace's live relationships between entities. */
  readonly relationships: readonly { from_entity_id: Uuid; to_entity_id: Uuid; deleted_at: string | null }[];
  /** What the canvas holds now. */
  readonly onCanvas: { readonly entities: ReadonlySet<Uuid>; readonly tables: ReadonlySet<Uuid>; readonly requirements: ReadonlySet<Uuid> };
}

const asCards = (steps: readonly LineageStep[], kind: "entity" | "source_table"): ContextCard[] => steps.map((s) => ({ kind, id: s.id, distance: s.distance }));

/** The cards a context names, by the dialog's options (AC-6). Null for a start the model does not have. */
export function contextGroups(input: ContextInput, options: ContextOptions): ContextGroups | null {
  const { start, lineage, onCanvas } = input;
  const oneStep = options.far === "one";
  const walk = (direction: "up" | "down"): ContextCard[] | null => {
    const s = lineage.stepsOf(start, direction, { oneStep });
    if (!s) return null;
    // tables then entities at each distance: a table's sources are none, an entity's are tables and logical entities
    return [...asCards(s.tables, "source_table"), ...asCards(s.entities, "entity")].sort((a, b) => a.distance! - b.distance!);
  };
  const up = options.lineage === "sources" || options.lineage === "both" ? walk("up") : [];
  const down = options.lineage === "targets" || options.lineage === "both" ? walk("down") : [];
  if (up === null || down === null) return null;

  const isHere = (c: ContextCard) =>
    c.kind === "entity" ? onCanvas.entities.has(c.id) : c.kind === "source_table" ? onCanvas.tables.has(c.id) : onCanvas.requirements.has(c.id);
  const named = new Set<string>([`${start.kind}:${start.id}`]);
  const take = (cards: readonly ContextCard[]) => {
    const out: ContextCard[] = [];
    for (const c of cards) {
      const k = `${c.kind}:${c.id}`;
      if (named.has(k)) continue;
      named.add(k);
      out.push(c);
    }
    return out;
  };
  const sources = take(up);
  const targets = take(down);

  const related: ContextCard[] = [];
  if (options.related && start.kind === "entity") {
    const ends: Uuid[] = [];
    for (const r of input.relationships) {
      if (r.deleted_at !== null || r.from_entity_id === r.to_entity_id) continue;
      if (r.from_entity_id === start.id) ends.push(r.to_entity_id);
      else if (r.to_entity_id === start.id) ends.push(r.from_entity_id);
    }
    related.push(...take(ends.filter((id) => input.requirements.lookup.entities.has(id)).map((id) => ({ kind: "entity" as const, id }))));
  }

  const reqIds: Uuid[] = [];
  if (options.requirements !== "none") {
    const own = input.requirements.of({ kind: start.kind, id: start.id });
    for (const r of [...own.direct, ...own.indirect.map((x) => x.requirement)]) reqIds.push(r.id);
    if (options.requirements === "lineage") {
      for (const c of [...sources, ...targets]) for (const id of lineage.requirementsOf({ kind: c.kind as "entity" | "source_table", id: c.id })) reqIds.push(id);
    }
  }
  const order = new Map(input.requirements.requirements.map((r, i) => [r.id, i]));
  const requirementCards = take([...new Set(reqIds)].sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0)).map((id) => ({ kind: "requirement" as const, id })));

  const all = [...sources, ...targets, ...related, ...requirementCards];
  const here = all.filter(isHere).length;
  const keep = (cards: readonly ContextCard[]) => cards.filter((c) => !isHere(c));
  const groups = { sources: keep(sources), targets: keep(targets), related: keep(related), requirements: keep(requirementCards) };
  return { ...groups, here, total: groups.sources.length + groups.targets.length + groups.related.length + groups.requirements.length };
}

/** What the dialog's button allows (D-S11): nothing to add, or more than the canvas places at once. */
export function contextAddRefusal(groups: ContextGroups): string | null {
  if (groups.total === 0) return null;
  return groups.total > CONTEXT_MAX_CARDS ? CONTEXT_TEXTS.tooMany : null;
}
