// InfoCube's model checks (slice 20, PRD R4 and R5; prototype `modelChecks`' C4 and C5): every fact's hints gathered
// ("Facts to check"), and the logical model under approved dimensional mappings (InfoCube's principle 4: the LDM is its
// upstream), computed from the model as it stands (decision 4a): a type conflict by the app's rule (High) and inputs
// not covered by D-31's rule (Normal). Slice 22 (PRD item 8; prototype C6): a dimension's unknown member's typed values
// that do not fit their attribute's type (High), and dimensions a fact relates to without an unknown member (Normal).
// Slice 66 (D-112): a fact's key to a dimension that nothing feeds (High) and dimensions without a business key (Normal);
// a semi-additive measure that does not say across what is only unfinished (`cubeUnfinished`, "Not finished yet").
// InfoMapper reads them through the composition root (`ModuleChecks`) and never
// names InfoCube; the texts are the module's.

import type { Uuid } from "@/domain/ids";
import { coverageGapText, type CheckGroup, type CheckInput, type CheckItem, type CheckRef, type ModuleChecks } from "@/domain/model/checks";
import type { ModuleUnfinished, UnfinishedItem } from "@/domain/model/unfinished";
import { cubeIndex, factHints, typeWord, type CubeIndex, type Hint } from "./keys";
import { typesDiffer } from "./mappings";
import type { CubeAttribute, CubeEntity, CubeKey, CubeMapping, CubeMappingInput, CubeMeasure } from "./types";
import { unknownFit } from "./unknown-member";

/** A dimensional mapping's selection kind on the canvas (`CUBE_MAPPING_KIND` in `../canvas/lines.ts`; the test keeps them equal). */
export const CHECK_MAPPING_KIND = "cube_mapping";
/** "That mapping no longer exists." (a history place, D-38; InfoMapper's mapping's text): the canvas's and an arrival's. */
export const CUBE_MAPPING_GONE = "That mapping no longer exists.";

/** InfoCube's rows as a page or the home reads them (the page's come without `created_*` and `updated_*`). */
export interface CubeCheckRows {
  cubeEntities: readonly Omit<CubeEntity, "created_at" | "created_by" | "updated_at" | "updated_by">[];
  cubeMeasures: readonly Omit<CubeMeasure, "created_at" | "created_by" | "updated_at" | "updated_by">[];
  cubeKeys: readonly Omit<CubeKey, "created_at" | "created_by" | "updated_at" | "updated_by">[];
  cubeMappings: readonly Omit<CubeMapping, "created_at" | "created_by" | "updated_at" | "updated_by">[];
  cubeMappingInputs: readonly Omit<CubeMappingInput, "created_at" | "created_by" | "updated_at" | "updated_by">[];
  /** Slice 22: the unknown members' stored values; rows read before it have none. */
  cubeAttributes?: readonly Omit<CubeAttribute, "created_at" | "created_by" | "updated_at" | "updated_by">[];
}

export const NO_CHECK_ROWS: CubeCheckRows = { cubeEntities: [], cubeMeasures: [], cubeKeys: [], cubeMappings: [], cubeMappingInputs: [], cubeAttributes: [] };

export const CUBE_CHECK_TEXTS = {
  tag: "InfoCube",
  topic: "facts and dimensions (InfoCube)",
  allWell: "so do facts, dimensions and their feeds",
  facts: { title: "Facts to check", short: "fact hint", hint: "The hints from each fact's panel, for the whole project." },
  feeds: {
    title: "Approved feeds broken by the logical model",
    short: "type conflict",
    hint: "The type of a logical attribute no longer fits an approved dimensional mapping that reads it. Fix the logical side, or set the mapping back to In review.",
  },
  under: {
    title: "Approved feeds over logical attributes not yet covered",
    short: "input not covered",
    hint: "The dimensional mapping is approved, but what it reads has no approved source mapping, so it covers no requirement yet.",
  },
  unkval: {
    title: "Unknown member values that do not fit",
    short: "value does not fit",
    hint: "A value of a dimension's unknown member does not fit its attribute's type. Change the value or the type.",
  },
  nounk: {
    title: "Dimensions without an unknown member",
    short: "no unknown member",
    hint: "A fact row whose key is empty or has no match finds no row. Turn on the dimension's unknown member, or say in its description why not.",
  },
  factkey: {
    title: "Fact keys without a mapping",
    short: "key without a mapping",
    hint: "A fact's key to a dimension needs a dimensional mapping or a calculation.",
  },
  dimbk: {
    title: "Dimensions without a business key",
    short: "no business key",
    hint: "Mark the attribute that identifies a row in the source.",
  },
  unfedKey: (dimension: string, role: string | null) => `the key to ${dimension}${role ? ` (${role})` : ""} has no dimensional mapping and is not calculated`,
  noBusinessKey: "no attribute is marked as a business key",
  semi: { title: "“Not additive across” is empty", detail: "semi-additive, but not across what" },
  unknownValue: (sentence: string) => `unknown member: ${sentence}`,
  usedBy: (facts: readonly string[]) => `used by ${facts.join(", ")}`,
  typeConflict: (input: string, inputType: string, target: string, targetType: string) => `type conflict: ${input} is ${inputType}, ${target} is ${targetType}`,
} as const;

/**
 * InfoCube's groups (feeds, unkval, factkey, facts, nounk, dimbk, under) for the input's scope; empty groups included. They read the indexes the
 * page has already (step 2's bench): the requirement index's lookup (its feeds are the dimensional mappings, with their
 * approval, type conflict and inputs) and the cube index (the facts' hints), which a caller that has one passes in.
 */
export function cubeChecks(rows: CubeCheckRows, { model, lookup, scope }: CheckInput, index?: CubeIndex): ModuleChecks {
  const entities = model.entities.filter((e) => e.deleted_at === null);
  const inScope = (id: Uuid | undefined) => !!id && (!scope || scope.has(id));
  const cube =
    index ??
    cubeIndex({
      entities,
      attributes: model.attributes,
      relationships: model.relationships,
      cubeEntities: rows.cubeEntities as CubeEntity[],
      cubeMeasures: rows.cubeMeasures as CubeMeasure[],
      cubeKeys: rows.cubeKeys as CubeKey[],
    });
  const name = new Map(entities.map((e) => [e.id, e.name]));
  const label = (attributeId: Uuid) => {
    const a = lookup.attribute.get(attributeId);
    return `${(a && name.get(a.entity_id)) ?? "?"}.${a?.name ?? "?"}`;
  };

  // every fact's hints, in the model's order of entities
  const facts: CheckItem[] = [];
  for (const e of entities) {
    if (cube.roleOf(e.id) !== "fact" || !inScope(e.id)) continue;
    for (const h of factHints(cube, e.id)) {
      const go = hintTarget(h, e.id);
      facts.push({
        go,
        text: () => ({ name: e.name, detail: h.text }),
        panels: [],
        marks: [h.go.t === "attribute" ? { t: "attribute", id: h.go.id } : { t: "entity", id: e.id }],
        entities: [...new Set([e.id, ...entitiesOf(go)])],
        hintOf: e.id,
      });
    }
  }

  // slice 66 (E6): a key that carries a dimension and that nothing feeds; a relationship without a key is a fact's hint
  const factkey: CheckItem[] = [];
  for (const e of entities) {
    if (cube.roleOf(e.id) !== "fact" || !inScope(e.id)) continue;
    for (const k of cube.factKeys(e.id)) {
      const key = k.key;
      if (!key || key.is_calculated || lookup.feedsOf(key.id).length) continue;
      const go: CheckRef = { t: "attribute", id: key.id };
      factkey.push({
        go,
        text: () => ({ name: label(key.id), detail: CUBE_CHECK_TEXTS.unfedKey(name.get(k.dimensionId) ?? "?", k.role) }),
        panels: [go, { t: "entity", id: e.id }],
        marks: [go],
        entities: [e.id, k.dimensionId],
      });
    }
  }
  // a dimension, junk dimensions left out: they have no key in the source
  const dimbk: CheckItem[] = [];
  for (const e of entities) {
    if (cube.roleOf(e.id) !== "dimension" || !inScope(e.id) || cube.cubeOf(e.id)?.dim_kind === "junk") continue;
    if ((lookup.attributesOf.get(e.id) ?? []).some((a) => a.is_business_key)) continue;
    const ref: CheckRef = { t: "entity", id: e.id };
    dimbk.push({ go: ref, text: () => ({ name: e.name, detail: CUBE_CHECK_TEXTS.noBusinessKey }), panels: [ref], marks: [ref], entities: [e.id] });
  }

  // approved dimensional mappings: the lookup's feeds, by their targets in the model's order (entities, then attributes)
  const feeds: CheckItem[] = [];
  const under: CheckItem[] = [];
  for (const e of entities) {
    if (e.model_level !== "dimensional") continue;
    for (const target of lookup.attributesOf.get(e.id) ?? []) {
      for (const f of lookup.feedsOf(target.id)) {
        if (!f.approved) continue;
        const inputEntities = f.inputs.map((id) => lookup.attribute.get(id)?.entity_id).filter((id): id is Uuid => !!id);
        if (!inScope(e.id) && !inputEntities.some(inScope)) continue;
        const ref: CheckRef = { t: "ext", kind: CHECK_MAPPING_KIND, id: f.id };
        const name = () => `${f.inputs.map(label).join(" + ")} → ${label(target.id)}`;
        const named = inputEntities.length === 1 && inputEntities[0] !== e.id ? [e.id, inputEntities[0]!] : [...new Set([e.id, ...inputEntities])];
        if (f.typeConflict) {
          feeds.push({
            go: ref,
            text: () => {
              const differ = f.inputs.map((id) => ({ id, types: typesDiffer(lookup.attribute.get(id), target) })).find((x) => x.types);
              return { name: name(), detail: differ ? CUBE_CHECK_TEXTS.typeConflict(label(differ.id), differ.types![0], label(target.id), differ.types![1]) : CUBE_CHECK_TEXTS.typeConflict("?", "?", label(target.id), typeWord(target)) };
            },
            panels: [ref, { t: "attribute", id: target.id }, ...f.inputs.map((id): CheckRef => ({ t: "attribute", id }))],
            marks: [{ t: "attribute", id: target.id }],
            entities: named,
          });
        }
        // an input not covered by D-31's rule; its words when the line is shown
        if (f.inputs.some((id) => lookup.coverageOf(id) !== "covered")) {
          under.push({ go: ref, text: () => ({ name: name(), detail: f.inputs.map((id) => coverageGapText(lookup, id)).filter((t): t is string => !!t).join("; ") }), panels: [ref], marks: [], entities: named });
        }
      }
    }
  }

  // slice 22: the dimensions' unknown members, in the model's order of entities. The stored values come from the rows,
  // not from a cube index passed in (it may have been built without them).
  const unkval: CheckItem[] = [];
  const nounk: CheckItem[] = [];
  const values = new Map((rows.cubeAttributes ?? []).filter((v) => v.deleted_at === null && v.unknown_value != null).map((v) => [v.attribute_id, v.unknown_value!]));
  let factsOf: Map<Uuid, Uuid[]> | undefined;
  /** The live facts at the other end of each dimension's live relationships (never one to itself), each once. */
  const usedBy = (dimensionId: Uuid): Uuid[] => {
    if (!factsOf) {
      factsOf = new Map();
      for (const r of model.relationships) {
        if (r.deleted_at !== null || r.from_entity_id === r.to_entity_id) continue;
        for (const [d, f] of [[r.from_entity_id, r.to_entity_id], [r.to_entity_id, r.from_entity_id]] as const) {
          if (cube.roleOf(d) !== "dimension" || cube.roleOf(f) !== "fact" || !name.has(f)) continue;
          const list = factsOf.get(d) ?? factsOf.set(d, []).get(d)!;
          if (!list.includes(f)) list.push(f);
        }
      }
    }
    return factsOf.get(dimensionId) ?? [];
  };
  const order = new Map(entities.map((e, i) => [e.id, i]));
  for (const e of entities) {
    if (cube.roleOf(e.id) !== "dimension" || !inScope(e.id)) continue;
    if (!cube.unknownOn(e.id)) {
      const users = usedBy(e.id);
      if (!users.length) continue;
      const ref: CheckRef = { t: "entity", id: e.id };
      nounk.push({
        go: ref,
        text: () => ({ name: e.name, detail: CUBE_CHECK_TEXTS.usedBy([...users].sort((a, b) => order.get(a)! - order.get(b)!).map((f) => name.get(f)!)) }),
        panels: [ref],
        marks: [ref],
        entities: [e.id],
      });
      continue;
    }
    if (!values.size) continue;
    for (const a of lookup.attributesOf.get(e.id) ?? []) {
      const value = values.get(a.id);
      if (value === undefined || !unknownFit(value, a)) continue;
      const ref: CheckRef = { t: "attribute", id: a.id };
      unkval.push({ go: ref, text: () => ({ name: label(a.id), detail: CUBE_CHECK_TEXTS.unknownValue(unknownFit(value, a)!) }), panels: [ref], marks: [ref], entities: [e.id] });
    }
  }

  const group = (id: "facts" | "feeds" | "under" | "unkval" | "nounk" | "factkey" | "dimbk", items: CheckItem[], high = false): CheckGroup => ({ id, ...CUBE_CHECK_TEXTS[id], high, module: CUBE_CHECK_TEXTS.tag, items });
  return {
    topic: CUBE_CHECK_TEXTS.topic,
    allWell: CUBE_CHECK_TEXTS.allWell,
    groups: [
      group("feeds", feeds, true),
      group("unkval", unkval, true),
      group("factkey", factkey, true),
      group("facts", facts),
      group("nounk", nounk),
      group("dimbk", dimbk),
      group("under", under),
    ],
    // slice 63 (D-T3): a fact's and a dimension's naming kind, for InfoMapper's naming group
    namingKindOf: (entityId) => cubeNamingKind(cube.roleOf(entityId)),
  };

  function hintTarget(h: Hint, factId: Uuid): CheckRef {
    switch (h.go.t) {
      case "grain":
        return { t: "entity", id: factId };
      case "entity":
        return { t: "entity", id: h.go.id };
      case "relationship":
        return { t: "relationship", id: h.go.id };
      case "attribute":
        return { t: "attribute", id: h.go.id };
    }
  }
  function entitiesOf(ref: CheckRef): Uuid[] {
    if (ref.t === "entity") return [ref.id];
    if (ref.t === "attribute") return [cube.attribute(ref.id)?.entity_id].filter((id): id is Uuid => !!id);
    if (ref.t === "relationship") {
      const r = cube.relationship(ref.id);
      return r ? [r.from_entity_id, r.to_entity_id] : [];
    }
    return [];
  }
}

/**
 * InfoCube's part of "Not finished yet" (slice 66, U7): a semi-additive measure whose "Not additive across" is empty, in
 * the model's order of entities.
 */
export function cubeUnfinished(rows: Pick<CubeCheckRows, "cubeMeasures">, { model, lookup, scope }: CheckInput): ModuleUnfinished {
  const open = new Set(rows.cubeMeasures.filter((m) => m.deleted_at === null && m.additivity === "semi" && !m.semi_note?.trim()).map((m) => m.attribute_id));
  const items: UnfinishedItem[] = [];
  if (open.size)
    for (const e of model.entities) {
      if (e.deleted_at !== null || (scope && !scope.has(e.id))) continue;
      for (const a of lookup.attributesOf.get(e.id) ?? []) if (open.has(a.id)) items.push({ go: { t: "attribute", id: a.id }, entities: [e.id], text: () => ({ name: `${e.name}.${a.name}`, detail: CUBE_CHECK_TEXTS.semi.detail }) });
    }
  return { kinds: [{ id: "semi", title: CUBE_CHECK_TEXTS.semi.title, module: CUBE_CHECK_TEXTS.tag, items }] };
}

/** A dimensional entity's naming rule kind by its role (slice 63, D-T3): InfoCube's two stored kinds. */
export const cubeNamingKind = (role: CubeEntity["role"] | undefined): "fact" | "dimension" | null =>
  role === "fact" ? "fact" : role === "dimension" ? "dimension" : null;
