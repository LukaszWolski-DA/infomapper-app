// The draft forms the import accepts and never writes (slice 62, D-S1 as Łukasz answered it): the names of prototype 19's
// template and of the 11 December example, read as `model/v1`'s. One table, listed in `docs/formats/model-v1.md`
// ("Accepted on import, never written", a test keeps the two equal). Each kind found in a file gives one warning in the
// review, with how many times it was found. The template, the instructions and the schema use model/v1's names only.
// Pure.

export type ToleratedKind = "title" | "pk" | "type_brackets" | "type_case" | "boolean_text" | "cardinality_key" | "cardinality_token" | "role" | "stereotype_name";

export interface ToleratedForm {
  kind: ToleratedKind;
  /** Where it is written. */
  where: string;
  /** The draft form, as the table in the format's doc shows it. */
  draft: string;
  /** What it is read as, in model/v1's names. */
  read: string;
}

export const TOLERATED_FORMS: readonly ToleratedForm[] = [
  { kind: "title", where: "the head", draft: "`model: <title>`", read: "nothing, it is ignored (an export names its workspace in `workspace.name`)" },
  { kind: "pk", where: "an attribute", draft: "`pk`", read: "`primary_key`" },
  { kind: "type_brackets", where: "an attribute", draft: "`type: String(20)`, `type: Decimal(12,2)`", read: "`type: string` with `length: 20`; `type: decimal` with `precision: 12`, `scale: 2`" },
  { kind: "type_case", where: "an attribute", draft: "`type: Integer`, `String`, `JSON` (any case)", read: "the code in lower case: `integer`, `string`, `json`" },
  { kind: "boolean_text", where: "a flag (`primary_key`, `business_key`, `personal_data`, `nullable`, …)", draft: "`yes`, `no`, `y`, `n`, `x`, `1`, `0`, `\"true\"`, `\"false\"`", read: "`true` or `false`" },
  { kind: "cardinality_key", where: "a relationship", draft: "`from_card`, `to_card`", read: "`from_cardinality`, `to_cardinality`" },
  { kind: "cardinality_token", where: "a relationship", draft: "`1..1`, `0..*`, `*`, `1..*`, `0..N`, `1..N`", read: "`1`, `0..n`, `0..n`, `1..n`, `0..n`, `1..n`" },
  { kind: "role", where: "a relationship", draft: "`role`", read: "the role of its one end (`from_role` when the from end is the one side, else `to_role`)" },
  { kind: "stereotype_name", where: "an entity", draft: "`stereotype: Object` (a stereotype's name)", read: "that stereotype's code (`object`)" },
];

const FORM = new Map(TOLERATED_FORMS.map((f) => [f.kind, f]));

const strip = (s: string) => s.replace(/`/g, "");
/** The one warning of a kind found `count` times. */
export const toleratedWarning = (kind: ToleratedKind, count: number): string => {
  const f = FORM.get(kind)!;
  return `${strip(f.draft)} (${count === 1 ? "once" : `${count} times`}) is an older form: it was read as ${strip(f.read)}. The template has the current names.`;
};

// ---- the readings ----

const TRUE_TEXT = new Set(["true", "yes", "y", "x", "1"]);
const FALSE_TEXT = new Set(["false", "no", "n", "0", ""]);

/** A flag: `true`/`false`, or a tolerated text or number (`tolerated`), or unreadable (`null`). */
export function readFlag(v: unknown): { value: boolean; tolerated: boolean } | null {
  if (typeof v === "boolean") return { value: v, tolerated: false };
  if (typeof v === "number" && (v === 0 || v === 1)) return { value: v === 1, tolerated: true };
  if (typeof v === "string") {
    const s = v.trim().toLowerCase();
    if (TRUE_TEXT.has(s)) return { value: true, tolerated: true };
    if (FALSE_TEXT.has(s)) return { value: false, tolerated: true };
  }
  return null;
}

export type CardinalityToken = "0..1" | "1" | "0..n" | "1..n";
const CARDINALITIES: Record<string, CardinalityToken> = {
  "0..1": "0..1",
  "1": "1",
  "1..1": "1",
  "0..n": "0..n",
  "0..*": "0..n",
  "*": "0..n",
  "n": "0..n",
  "1..n": "1..n",
  "1..*": "1..n",
};

/** A cardinality: model/v1's token, a tolerated form, or unreadable (`null`). */
export function readCardinality(v: unknown): { token: CardinalityToken; tolerated: boolean } | null {
  if (typeof v !== "string" && typeof v !== "number") return null;
  const raw = String(v).trim();
  const s = raw.replace(/\s+/g, "").toLowerCase();
  const token = CARDINALITIES[s];
  if (!token) return null;
  return { token, tolerated: raw !== token };
}

/** min and max of a token, as the relationship row holds them. */
export const cardinalityEnds = (t: CardinalityToken): { min: 0 | 1; max: "1" | "n" } => ({ min: t.startsWith("0") ? 0 : 1, max: t.endsWith("n") ? "n" : "1" });

/** The table as `docs/formats/model-v1.md` lists it ("Accepted on import, never written"); a test keeps the doc equal. */
export const toleratedTable = (): string =>
  ["| Where | Written as | Read as |", "| --- | --- | --- |", ...TOLERATED_FORMS.map((f) => `| ${f.where} | ${f.draft} | ${f.read} |`)].join("\n");
