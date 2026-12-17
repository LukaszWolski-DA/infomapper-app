// Reading an `ldm/v1` file (slice 62, D-T2, D-T4): YAML and JSON by one parser (`yaml`'s `parseDocument`, YAML 1.2, a
// key twice an error, aliases capped), every problem with its line and column. The reader walks the description's keys
// (`format.ts`), turns the tolerated draft forms into model/v1's (`tolerated.ts`, one warning per kind), reads each
// field's value (types, flags, cardinalities) and leaves the rules between objects to the plan (`plan.ts`). It never
// stops at the first problem: errors and warnings are listed all at once (L3). Pure.

import { LineCounter, parseDocument, type Document } from "yaml";
import { LOGICAL_TYPES, type LogicalType } from "../types";
import { namedList } from "../model/copies";
import { LDM_HEADS, LDM_KEYS, LDM_MAX_TEXT, MODEL_V1_HEAD_KEYS, MODEL_V1_OTHER_SECTIONS } from "./format";
import { readCardinality, readFlag, TOLERATED_FORMS, toleratedWarning, type CardinalityToken, type ToleratedKind } from "./tolerated";

export interface Problem {
  message: string;
  line?: number;
  column?: number;
}
type At = { line: number; column: number } | null;

export interface ReadConcept {
  at: At;
  index: number;
  id: string | null;
  name: string;
  definition: string | null;
}

export interface ReadType {
  type: LogicalType;
  customType: string | null;
  length: number | null;
  precision: number | null;
  scale: number | null;
}

export interface ReadAttribute {
  at: At;
  index: number;
  id: string | null;
  name: string;
  alias: string | null;
  /** null: missing or not a type of the app (the plan's default, `string`, with the reader's warning). */
  type: ReadType | null;
  primaryKey: boolean;
  foreignKey: boolean;
  businessKey: boolean;
  personalData: boolean;
  /** Absent: the plan's default (D-S12). */
  nullable: boolean | null;
  definition: string | null;
  copyOf: string | null;
  copyOfId: string | null;
  copyOfDeleted: boolean;
  calculated: { rule: string | null; inputs: { name: string | null; id: string | null }[] } | null;
}

export interface ReadEntity {
  at: At;
  index: number;
  id: string | null;
  name: string;
  alias: string | null;
  concept: string | null;
  conceptId: string | null;
  stereotype: string | null;
  definition: string | null;
  attributes: ReadAttribute[];
}

export interface ReadRelationship {
  at: At;
  index: number;
  id: string | null;
  from: string | null;
  fromId: string | null;
  to: string | null;
  toId: string | null;
  label: string | null;
  /** null: missing or unreadable (the reader's error); the plan still checks its ends and its role. */
  fromCardinality: CardinalityToken | null;
  toCardinality: CardinalityToken | null;
  fromRole: string | null;
  toRole: string | null;
  /** The draft `role` (tolerated): the one end's role, placed by the plan. */
  role: string | null;
  description: string | null;
}

export interface LdmRead {
  errors: Problem[];
  warnings: Problem[];
  /** The head's value, when readable. */
  head: string | null;
  concepts: ReadConcept[];
  entities: ReadEntity[];
  relationships: ReadRelationship[];
  /** A `model/v1` file's stereotypes (code and name), to match a code the workspace lacks by its name. */
  dictionary: { code: string; name: string }[];
}

const EMPTY = (): LdmRead => ({ errors: [], warnings: [], head: null, concepts: [], entities: [], relationships: [], dictionary: [] });

export const READ_TEXTS = {
  tooLarge: "The file is too large for one import (at most 10 MB of text).",
  empty: "The file is empty.",
  notYaml: (detail: string) => `The file is not readable as YAML or JSON: ${detail}`,
  notAModel: "The file holds no model: it should be a map whose key `infomapper` is `ldm/v1`.",
  head: (found: string | null) =>
    found === null
      ? "The key `infomapper` is missing: write `infomapper: ldm/v1` first, so InfoMapper knows the file is one of its models."
      : `The file says “infomapper: ${found}”; this InfoMapper reads ldm/v1 and model/v1.`,
  notList: (key: string) => `“${key}” should be a list.`,
  notMap: (what: string) => `${what} should be a map of fields.`,
  ignoredSection: (key: string, count: number) =>
    `${count ? `${count} ${count === 1 ? "item" : "items"} of` : "The section"} “${key}” ${count === 1 ? "is" : "are"} not imported: this import reads the logical model only (concepts, entities, relationships).`,
  unknownKey: (path: string, count: number) => `“${path}” is not part of ldm/v1 (${count === 1 ? "once" : `${count} times`}); it is ignored.`,
  notText: (what: string, key: string) => `${what}: “${key}” is not text; it is ignored.`,
  flag: (what: string, key: string) => `${what}: “${key}” should be true or false; it is ignored.`,
  number: (what: string, key: string) => `${what}: “${key}” should be a whole number; it is ignored.`,
  unknownType: (raw: string, labels: string[]) =>
    `The type “${raw}” is not one of ${LOGICAL_TYPES.join(", ")} (${namedList(labels)}); ${labels.length === 1 ? "it becomes" : "they become"} string.`,
  noType: (labels: string[]) => `No type (${namedList(labels)}); ${labels.length === 1 ? "it becomes" : "they become"} string.`,
  customWithout: (what: string) => `${what}: the type custom needs \`custom_type\`; it becomes string.`,
  paramIgnored: (what: string, key: string, type: string) => `${what}: a ${type} has no ${key}; it is ignored.`,
  scale: (what: string) => `${what}: the scale is larger than the precision, or has no precision; both are ignored.`,
  cardinality: (what: string, key: string, raw: unknown) =>
    raw === undefined || raw === null
      ? `The relationship ${what} has no ${key}: write one of 1, 0..1, 0..n, 1..n.`
      : `The relationship ${what}: ${key} “${String(raw)}” is not one of 1, 0..1, 0..n, 1..n.`,
} as const;

const isMap = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** Reads the text into what the plan checks. */
export function readLdm(text: string): LdmRead {
  const out = EMPTY();
  if (text.length > LDM_MAX_TEXT) return { ...out, errors: [{ message: READ_TEXTS.tooLarge }] };
  if (!text.trim()) return { ...out, errors: [{ message: READ_TEXTS.empty }] };

  const lines = new LineCounter();
  const doc = parseDocument(text.replace(/^﻿/, ""), { version: "1.2", uniqueKeys: true, prettyErrors: false, lineCounter: lines });
  if (doc.errors.length) {
    for (const e of doc.errors) {
      const pos = lines.linePos(e.pos[0]);
      out.errors.push({ message: READ_TEXTS.notYaml(e.message.split("\n")[0]!.replace(/ at line \d+, column \d+:?$/, "")), line: pos.line, column: pos.col });
    }
    return out;
  }
  let root: unknown;
  try {
    root = doc.toJS({ maxAliasCount: 100 });
  } catch (e) {
    return { ...out, errors: [{ message: READ_TEXTS.notYaml(e instanceof Error ? e.message : String(e)) }] };
  }
  if (!isMap(root)) return { ...out, errors: [{ message: READ_TEXTS.notAModel }] };
  return walk(root, doc, lines, out);
}

function walk(root: Record<string, unknown>, doc: Document, lines: LineCounter, out: LdmRead): LdmRead {
  const at = (path: readonly (string | number)[]): At => {
    const node = doc.getIn(path, true) as { range?: [number, number, number] } | undefined;
    const r = node?.range ?? (path.length ? (doc.getIn(path.slice(0, -1), true) as { range?: [number, number, number] } | undefined)?.range : undefined);
    if (!r) return null;
    const p = lines.linePos(r[0]);
    return { line: p.line, column: p.col };
  };
  const problem = (message: string, where: At): Problem => (where ? { message, line: where.line, column: where.column } : { message });
  const error = (message: string, where: At) => out.errors.push(problem(message, where));
  const warn = (message: string, where: At) => out.warnings.push(problem(message, where));

  // each tolerated kind once, with its count; unknown keys once per path; unknown types once per text
  const tolerated = new Map<ToleratedKind, number>();
  const tolerate = (kind: ToleratedKind) => tolerated.set(kind, (tolerated.get(kind) ?? 0) + 1);
  const unknown = new Map<string, { count: number; at: At }>();
  const unknownKey = (pattern: string, where: At) => {
    const u = unknown.get(pattern);
    if (u) u.count++;
    else unknown.set(pattern, { count: 1, at: where });
  };
  const badTypes = new Map<string, { labels: string[]; at: At }>();
  const noType: { labels: string[]; at: At } = { labels: [], at: null };

  // ---- the head ----
  const head = root.infomapper;
  out.head = typeof head === "string" ? head : head === undefined ? null : String(head);
  if (typeof head !== "string" || !(LDM_HEADS as readonly string[]).includes(head)) error(READ_TEXTS.head(out.head), at(["infomapper"]));

  for (const key of Object.keys(root)) {
    if ((LDM_KEYS.head as readonly string[]).includes(key) || (MODEL_V1_HEAD_KEYS as readonly string[]).includes(key)) continue;
    if (key === "model") tolerate("title");
    else if ((MODEL_V1_OTHER_SECTIONS as readonly string[]).includes(key)) warn(READ_TEXTS.ignoredSection(key, sectionCount(key, root[key])), at([key]));
    else unknownKey(key, at([key]));
  }

  // ---- text fields ----
  const textOf = (obj: Record<string, unknown>, key: string, what: string, path: (string | number)[]): string | null => {
    const v = obj[key];
    if (v === undefined || v === null) return null;
    if (typeof v === "string") return v.trim() || null;
    if (typeof v === "number" || typeof v === "boolean") return String(v);
    warn(READ_TEXTS.notText(what, key), at([...path, key]));
    return null;
  };
  /** A definition keeps its line breaks (CommonMark); only its ends are trimmed. */
  const markdownOf = (obj: Record<string, unknown>, key: string, what: string, path: (string | number)[]): string | null => {
    const v = obj[key];
    if (typeof v === "string") return v.replace(/^\s*\n|\s+$/g, "") || null;
    return textOf(obj, key, what, path);
  };
  const flagOf = (obj: Record<string, unknown>, key: string, what: string, path: (string | number)[]): boolean | null => {
    const v = obj[key];
    if (v === undefined || v === null) return null;
    const f = readFlag(v);
    if (!f) {
      warn(READ_TEXTS.flag(what, key), at([...path, key]));
      return null;
    }
    if (f.tolerated) tolerate("boolean_text");
    return f.value;
  };
  const intOf = (obj: Record<string, unknown>, key: string, what: string, path: (string | number)[]): number | null => {
    const v = obj[key];
    if (v === undefined || v === null) return null;
    const n = typeof v === "string" && /^\s*\d+\s*$/.test(v) ? Number(v) : v;
    if (typeof n === "number" && Number.isInteger(n) && n >= 0) return n;
    warn(READ_TEXTS.number(what, key), at([...path, key]));
    return null;
  };
  const listOf = (obj: Record<string, unknown>, key: string, path: (string | number)[]): unknown[] => {
    const v = obj[key];
    if (v === undefined || v === null) return [];
    if (Array.isArray(v)) return v;
    error(READ_TEXTS.notList(key), at([...path, key]));
    return [];
  };
  const keysOf = (obj: Record<string, unknown>, known: readonly string[], drafts: readonly string[], pattern: string, path: (string | number)[]) => {
    for (const k of Object.keys(obj)) if (!known.includes(k) && !drafts.includes(k)) unknownKey(`${pattern}.${k}`, at([...path, k]));
  };

  // ---- dictionaries ----
  if (isMap(root.dictionaries)) {
    for (const s of Array.isArray(root.dictionaries.stereotypes) ? root.dictionaries.stereotypes : []) {
      if (isMap(s) && typeof s.code === "string" && typeof s.name === "string") out.dictionary.push({ code: s.code, name: s.name });
    }
  }

  // ---- concepts ----
  listOf(root, "concepts", []).forEach((c, i) => {
    const path = ["concepts", i];
    if (!isMap(c)) return error(READ_TEXTS.notMap(`Concept ${i + 1}`), at(path));
    keysOf(c, LDM_KEYS.concept, [], "concepts[]", path);
    out.concepts.push({ at: at(path), index: i, id: textOf(c, "id", `Concept ${i + 1}`, path), name: textOf(c, "name", `Concept ${i + 1}`, path) ?? "", definition: markdownOf(c, "definition", `Concept ${i + 1}`, path) });
  });

  // ---- entities and attributes ----
  listOf(root, "entities", []).forEach((e, i) => {
    const path = ["entities", i];
    if (!isMap(e)) return error(READ_TEXTS.notMap(`Entity ${i + 1}`), at(path));
    keysOf(e, LDM_KEYS.entity, [], "entities[]", path);
    const name = textOf(e, "name", `Entity ${i + 1}`, path) ?? "";
    const what = name || `Entity ${i + 1}`;
    const entity: ReadEntity = {
      at: at(path),
      index: i,
      id: textOf(e, "id", what, path),
      name,
      alias: textOf(e, "alias", what, path),
      concept: textOf(e, "concept", what, path),
      conceptId: textOf(e, "concept_id", what, path),
      stereotype: textOf(e, "stereotype", what, path),
      definition: markdownOf(e, "definition", what, path),
      attributes: [],
    };
    listOf(e, "attributes", path).forEach((a, j) => {
      const apath = [...path, "attributes", j];
      if (!isMap(a)) return warn(READ_TEXTS.notMap(`${what}: attribute ${j + 1}`), at(apath));
      keysOf(a, LDM_KEYS.attribute, ["pk"], "entities[].attributes[]", apath);
      const aname = textOf(a, "name", `${what}: attribute ${j + 1}`, apath) ?? "";
      const label = `${what}.${aname || `attribute ${j + 1}`}`;
      let primaryKey = flagOf(a, "primary_key", label, apath);
      if (a.pk !== undefined) {
        tolerate("pk");
        primaryKey ??= flagOf(a, "pk", label, apath);
      }
      const calc = a.calculated;
      let calculated: ReadAttribute["calculated"] = null;
      if (isMap(calc)) {
        const inputs = Array.isArray(calc.inputs) ? calc.inputs : [];
        calculated = {
          rule: textOf(calc, "rule", label, [...apath, "calculated"]),
          inputs: inputs.map((x) =>
            isMap(x) ? { name: typeof x.attribute === "string" ? x.attribute : null, id: typeof x.attribute_id === "string" ? x.attribute_id : null } : { name: typeof x === "string" ? x : null, id: null },
          ),
        };
      } else if (calc !== undefined && calc !== null) warn(READ_TEXTS.notMap(`${label}: “calculated”`), at([...apath, "calculated"]));
      const type = typeOf(a, label, apath);
      entity.attributes.push({
        at: at(apath),
        index: j,
        id: textOf(a, "id", label, apath),
        name: aname,
        alias: textOf(a, "alias", label, apath),
        type,
        primaryKey: primaryKey ?? false,
        foreignKey: flagOf(a, "foreign_key", label, apath) ?? false,
        businessKey: flagOf(a, "business_key", label, apath) ?? false,
        personalData: flagOf(a, "personal_data", label, apath) ?? false,
        nullable: flagOf(a, "nullable", label, apath),
        definition: markdownOf(a, "definition", label, apath),
        copyOf: textOf(a, "copy_of", label, apath),
        copyOfId: textOf(a, "copy_of_id", label, apath),
        copyOfDeleted: flagOf(a, "copy_of_deleted", label, apath) ?? false,
        calculated,
      });
    });
    out.entities.push(entity);
  });

  // an attribute's type: model/v1's code with its own fields, or a tolerated `String(20)`
  function typeOf(a: Record<string, unknown>, label: string, path: (string | number)[]): ReadType | null {
    const raw = a.type;
    if (raw === undefined || raw === null || raw === "") {
      noType.labels.push(label);
      noType.at ??= at(path);
      return null;
    }
    const m = typeof raw === "string" ? raw.trim().match(/^([A-Za-z_]+)\s*(?:\(\s*(\d+)\s*(?:,\s*(\d+)\s*)?\))?$/) : null;
    const code = m?.[1]!.toLowerCase();
    if (!m || !(LOGICAL_TYPES as readonly string[]).includes(code!)) {
      const key = String(raw);
      const b = badTypes.get(key) ?? { labels: [], at: at([...path, "type"]) };
      b.labels.push(label);
      badTypes.set(key, b);
      return null;
    }
    if (m[1] !== code) tolerate("type_case");
    const t: ReadType = { type: code as LogicalType, customType: null, length: null, precision: null, scale: null };
    let length = intOf(a, "length", label, path);
    let precision = intOf(a, "precision", label, path);
    let scale = intOf(a, "scale", label, path);
    if (m[2] !== undefined) {
      tolerate("type_brackets");
      const p1 = Number(m[2]);
      const p2 = m[3] === undefined ? null : Number(m[3]);
      if (t.type === "decimal") {
        precision ??= p1;
        scale ??= p2;
      } else length ??= p1;
    }
    const ignore = (key: string, v: number | null) => v !== null && warn(READ_TEXTS.paramIgnored(label, key, t.type), at([...path, key]));
    switch (t.type) {
      case "string":
        t.length = length && length > 0 ? length : null;
        ignore("precision", precision);
        ignore("scale", scale);
        break;
      case "decimal":
        if (scale !== null && (precision === null || scale > precision)) warn(READ_TEXTS.scale(label), at([...path, "scale"]));
        else {
          t.precision = precision && precision > 0 ? Math.min(precision, 100) : null;
          t.scale = t.precision === null ? null : scale;
        }
        ignore("length", length);
        break;
      case "custom": {
        const custom = textOf(a, "custom_type", label, path);
        if (!custom) {
          warn(READ_TEXTS.customWithout(label), at([...path, "type"]));
          return { type: "string", customType: null, length: null, precision: null, scale: null };
        }
        t.customType = custom.slice(0, 100);
        break;
      }
      default:
        ignore("length", length);
        ignore("precision", precision);
        ignore("scale", scale);
    }
    return t;
  }

  // ---- relationships ----
  listOf(root, "relationships", []).forEach((r, i) => {
    const path = ["relationships", i];
    if (!isMap(r)) return error(READ_TEXTS.notMap(`Relationship ${i + 1}`), at(path));
    keysOf(r, LDM_KEYS.relationship, ["from_card", "to_card", "role"], "relationships[]", path);
    const from = textOf(r, "from", `Relationship ${i + 1}`, path);
    const to = textOf(r, "to", `Relationship ${i + 1}`, path);
    const what = `${from ?? "?"} → ${to ?? "?"}`;
    const card = (key: "from" | "to"): CardinalityToken | null => {
      const model = `${key}_cardinality`;
      const draft = `${key}_card`;
      const k = r[model] !== undefined ? model : r[draft] !== undefined ? draft : model;
      if (k === draft) tolerate("cardinality_key");
      const c = readCardinality(r[k]);
      if (!c) {
        error(READ_TEXTS.cardinality(what, model, r[k]), at(r[k] === undefined ? path : [...path, k]));
        return null;
      }
      if (c.tolerated) tolerate("cardinality_token");
      return c.token;
    };
    const fromCardinality = card("from");
    const toCardinality = card("to");
    const role = textOf(r, "role", what, path);
    if (r.role !== undefined) tolerate("role");
    out.relationships.push({
      at: at(path),
      index: i,
      id: textOf(r, "id", what, path),
      from,
      fromId: textOf(r, "from_id", what, path),
      to,
      toId: textOf(r, "to_id", what, path),
      label: textOf(r, "label", what, path),
      fromCardinality,
      toCardinality,
      fromRole: textOf(r, "from_role", what, path),
      toRole: textOf(r, "to_role", what, path),
      role,
      description: textOf(r, "description", what, path),
    });
  });

  // ---- the gathered warnings, in a fixed order ----
  for (const [raw, b] of badTypes) warn(READ_TEXTS.unknownType(raw, b.labels), b.at);
  if (noType.labels.length) warn(READ_TEXTS.noType(noType.labels), noType.at);
  for (const [pattern, u] of unknown) warn(READ_TEXTS.unknownKey(pattern, u.count), u.at);
  for (const f of TOLERATED_FORMS) if (tolerated.has(f.kind)) out.warnings.push({ message: toleratedWarning(f.kind, tolerated.get(f.kind)!) });
  return out;
}

function sectionCount(key: string, v: unknown): number {
  if (Array.isArray(v)) return v.length;
  if (key === "sources" && isMap(v) && Array.isArray(v.systems)) return v.systems.length;
  if (key === "cube" && isMap(v)) return Object.values(v).reduce<number>((n, x) => n + (Array.isArray(x) ? x.length : 0), 0);
  return 0;
}
