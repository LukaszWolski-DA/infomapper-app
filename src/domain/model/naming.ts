// Naming rules (slice 63, D-108; acceptance doc § 3, D-T1): what a name of one kind should look like, and a proposal
// when it does not. One module for the model checks' group, «Rename to …», the import's warnings and the AI
// instructions' plain words, so the four never differ.
//
// Letters are Unicode letters, digits Unicode digits (Polish and German names are names). The styles:
//   - Title Case: words separated by one space, each starting with an upper-case letter or a digit (acronyms pass:
//     `CRM Customer`); strict, small words too (D-S6 a: `Date Of Birth`);
//   - snake_case, UPPER_SNAKE: lower-case (upper-case) letters and digits in words joined by one `_`;
//   - camelCase, PascalCase: a lower-case (upper-case) letter first, then letters and digits;
//   - lower case: no upper-case letter, anything else allowed (`belongs to`).
// A proposal splits the name into words (at spaces, `_`, `-`, any other character that is not a letter or a digit, a
// change from lower case or a digit to upper case, and an acronym before a capitalised word) and writes them in the
// style. It is offered only when it differs from the name and passes every rule of its kind; otherwise the line says
// what is wrong without one. Names only, never aliases (D-64).
//
// Key suffixes (N4, D-S5 a): attributes of the logical level only; a single-attribute primary key ends with the
// primary key suffix or a business key suffix; a business key that is no primary key ends with a business key suffix;
// foreign keys and copies are judged by style and length alone (a copy carries its original's name, D-63). Suffixes
// are compared ignoring case.

import type { NamingRule, NamingRuleKind, NamingStyle } from "../types";
import { NAMING_RULE_KINDS } from "../types";

/** What a rule says; a stored row has more columns. */
export type NamingRuleShape = Pick<NamingRule, "kind" | "style" | "max_length" | "pk_suffix" | "bk_suffixes">;
/** The workspace's rules by kind (`rulesByKind`). */
export type NamingRules = ReadonlyMap<NamingRuleKind, NamingRuleShape>;

// ---- words ----

export const STYLE_LABELS: Readonly<Record<NamingStyle, string>> = {
  any: "Any",
  title: "Title Case",
  snake: "snake_case",
  camel: "camelCase",
  pascal: "PascalCase",
  upper_snake: "UPPER_SNAKE",
  lower: "lower case",
};

/** An example of each style, beside the box's select and in the instructions (the prototype's `EX`). */
export const STYLE_EXAMPLES: Readonly<Record<NamingStyle, string>> = {
  any: "",
  title: "Sales Order",
  snake: "order_date",
  camel: "orderDate",
  pascal: "SalesOrder",
  upper_snake: "ORDER_DATE",
  lower: "places",
};

/** A kind in a line's sentence («attribute name breaks snake_case»): InfoMapper's and InfoCube's (stored values). */
export const KIND_WORDS: Readonly<Record<NamingRuleKind, string>> = {
  concept: "concept",
  entity: "entity",
  attribute: "attribute",
  relationship: "relationship label",
  fact: "fact",
  dimension: "dimension",
};

/** The box's rows and the instructions' lines (the prototype's `KINDS`). */
export const KIND_LABELS: Readonly<Record<NamingRuleKind, string>> = {
  concept: "Concepts",
  entity: "Entities",
  attribute: "Attributes",
  relationship: "Relationship labels",
  fact: "Facts",
  dimension: "Dimensions",
};

// ---- styles ----

const REST = "[\\p{L}\\p{M}\\p{Nd}]";
const TITLE_WORD = `[\\p{Lu}\\p{Lt}\\p{Nd}]${REST}*`;
const FITS: Readonly<Record<Exclude<NamingStyle, "any">, RegExp>> = {
  title: new RegExp(`^${TITLE_WORD}(?: ${TITLE_WORD})*$`, "u"),
  snake: /^[\p{Ll}\p{Lo}\p{M}\p{Nd}]+(?:_[\p{Ll}\p{Lo}\p{M}\p{Nd}]+)*$/u,
  upper_snake: /^[\p{Lu}\p{Lo}\p{M}\p{Nd}]+(?:_[\p{Lu}\p{Lo}\p{M}\p{Nd}]+)*$/u,
  camel: /^[\p{Ll}\p{Lo}][\p{L}\p{M}\p{Nd}]*$/u,
  pascal: /^[\p{Lu}\p{Lt}][\p{L}\p{M}\p{Nd}]*$/u,
  lower: /^[^\p{Lu}\p{Lt}]*$/u,
};

/** Whether a name is written in a style («Any»: always). */
export const fitsStyle = (name: string, style: NamingStyle): boolean => style === "any" || FITS[style].test(name);

/** A name's words: split at separators, case changes and acronyms (`CRMCustomer` → CRM, Customer). */
export function nameWords(name: string): string[] {
  return name
    .replace(/([\p{Ll}\p{Nd}])(\p{Lu})/gu, "$1 $2")
    .replace(/(\p{Lu}+)(\p{Lu}\p{Ll})/gu, "$1 $2")
    .split(/[^\p{L}\p{M}\p{Nd}]+/u)
    .filter(Boolean);
}

const isAcronym = (w: string) => [...w].length > 1 && w === w.toUpperCase() && w !== w.toLowerCase();
const capital = (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
/** Title and Pascal keep an acronym as it is. */
const cap = (w: string) => (isAcronym(w) ? w : capital(w));

/** The name written in a style; the name itself for «Any» or when it has no word. */
export function styled(name: string, style: NamingStyle): string {
  const w = nameWords(name);
  if (!w.length || style === "any") return name;
  switch (style) {
    case "title":
      return w.map(cap).join(" ");
    case "snake":
      return w.map((x) => x.toLowerCase()).join("_");
    case "upper_snake":
      return w.map((x) => x.toUpperCase()).join("_");
    case "camel":
      return w.map((x, i) => (i ? capital(x) : x.toLowerCase())).join("");
    case "pascal":
      return w.map(cap).join("");
    case "lower":
      return w.map((x) => x.toLowerCase()).join(" ");
  }
}

// ---- suffixes ----

/** A suffix as typed: letters, digits and `_`, 1–20 characters. */
const SUFFIX_RE = /^[\p{L}\p{Nd}_]{1,20}$/u;
export const SUFFIX_REFUSAL = "A suffix has letters, digits and _ only, at most 20 characters.";
export const SUFFIXES_TOO_MANY = "At most 5 business key suffixes.";

/** The business key suffixes of a stored text (`_number, _code`). */
export const suffixList = (text: string | null | undefined): string[] =>
  String(text ?? "")
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);

/** A typed list of suffixes as stored: trimmed, without repeats (case ignored), joined by ", "; null when empty. */
export function normalSuffixes(text: string | null | undefined): { ok: true; value: string | null } | { ok: false; message: string } {
  const out: string[] = [];
  for (const s of suffixList(text)) {
    if (!SUFFIX_RE.test(s)) return { ok: false, message: SUFFIX_REFUSAL };
    if (!out.some((x) => x.toLowerCase() === s.toLowerCase())) out.push(s);
  }
  if (out.length > 5) return { ok: false, message: SUFFIXES_TOO_MANY };
  return { ok: true, value: out.length ? out.join(", ") : null };
}

/** A primary key suffix as stored: trimmed, null when empty. */
export function normalSuffix(text: string | null | undefined): { ok: true; value: string | null } | { ok: false; message: string } {
  const s = String(text ?? "").trim();
  if (!s) return { ok: true, value: null };
  return SUFFIX_RE.test(s) ? { ok: true, value: s } : { ok: false, message: SUFFIX_REFUSAL };
}

const endsWith = (name: string, suffix: string) => name.toLowerCase().endsWith(suffix.toLowerCase());
/** A suffix in the style's case: UPPER_SNAKE upper-cases it; every other style takes it as typed. */
const inStyle = (suffix: string, style: NamingStyle) => (style === "upper_snake" ? suffix.toUpperCase() : suffix);

// ---- judging one name ----

/** What an attribute is, for the key suffixes (a logical attribute; null for any other name). */
export interface KeyFacts {
  /** The entity's only primary key attribute (D-S5 a: a part of a key of several attributes is not). */
  singlePrimaryKey: boolean;
  primaryKey: boolean;
  businessKey: boolean;
  /** A foreign key or a copy: style and length only. */
  foreignOrCopy: boolean;
}

export type NameProblem =
  | { t: "style"; style: NamingStyle }
  | { t: "pk"; suffix: string }
  | { t: "bk"; suffixes: readonly string[] }
  | { t: "length"; max: number };

export interface NameJudgement {
  problems: NameProblem[];
  /** The name the line proposes; null when none passes every rule of the kind. */
  proposal: string | null;
}

const length = (s: string) => [...s].length;

function keyProblems(name: string, rule: NamingRuleShape, keys: KeyFacts | null | undefined): NameProblem[] {
  if (rule.kind !== "attribute" || !keys || keys.foreignOrCopy) return [];
  const pk = rule.pk_suffix?.trim() || null;
  const bks = suffixList(rule.bk_suffixes);
  const out: NameProblem[] = [];
  if (keys.singlePrimaryKey && pk && !endsWith(name, pk) && !bks.some((s) => endsWith(name, s))) out.push({ t: "pk", suffix: pk });
  if (keys.businessKey && !keys.primaryKey && bks.length && !bks.some((s) => endsWith(name, s))) out.push({ t: "bk", suffixes: bks });
  return out;
}

/** What is wrong with a name under a rule, without a proposal (slice 63, D-S11 a: the marks and counts need no more). */
export const nameProblems = (name: string, rule: NamingRuleShape, keys: KeyFacts | null | undefined): NameProblem[] => [
  ...(fitsStyle(name, rule.style) ? [] : [{ t: "style", style: rule.style } as const]),
  ...keyProblems(name, rule, keys),
  ...(rule.max_length !== null && length(name) > rule.max_length ? [{ t: "length", max: rule.max_length } as const] : []),
];

/**
 * What is wrong with one name under its kind's rule, and the proposed name; null when it passes (or there is no rule,
 * or the name is empty). `keys`: a logical attribute's key facts.
 */
export function judgeName(rule: NamingRuleShape | undefined, name: string, keys?: KeyFacts | null): NameJudgement | null {
  if (!rule || !name) return null;
  const problems = nameProblems(name, rule, keys);
  if (!problems.length) return null;
  let to = name;
  if (problems.some((p) => p.t === "style")) to = styled(to, rule.style);
  for (const p of problems) {
    if (p.t === "pk") {
      const stripped = to.replace(/_?(id|key)$/i, "");
      to = (stripped || to) + inStyle(p.suffix, rule.style);
    } else if (p.t === "bk") to += inStyle(p.suffixes[0]!, rule.style);
  }
  const proposal = to !== name && to.trim() !== "" && nameProblems(to, rule, keys).length === 0 ? to : null;
  return { problems, proposal };
}

/** The problems in words («breaks snake_case; a primary key ends with _id»). */
export function problemsText(problems: readonly NameProblem[]): string {
  return problems
    .map((p) => {
      if (p.t === "style") return `breaks ${STYLE_LABELS[p.style]}`;
      if (p.t === "pk") return `a primary key ends with ${p.suffix}`;
      if (p.t === "bk") return `a business key ends with ${p.suffixes.join(" or ")}`;
      return `longer than ${p.max} characters`;
    })
    .join("; ");
}

/** A model check line's detail: «attribute name breaks snake_case; e.g. customer_id». */
export const nameLineDetail = (kind: NamingRuleKind, j: NameJudgement): string =>
  `${KIND_WORDS[kind]} name ${problemsText(j.problems)}${j.proposal ? `; e.g. ${j.proposal}` : ""}`;

/** A key facts' short key for a cache (null: no key facts). */
export const keyFactsCode = (k: KeyFacts | null | undefined): string =>
  k ? `${+k.singlePrimaryKey}${+k.primaryKey}${+k.businessKey}${+k.foreignOrCopy}` : "-";

/**
 * Names judged once per kind, key facts and name for one set of rules (slice 63, D-S11 a): `breaks` answers the marks
 * and counts without a proposal; `judge` gives the problems and the proposal where a line's words or its button are
 * read. Real models repeat names (`created_at`), so a map pays.
 */
export function nameJudge(rules: NamingRules) {
  const broken = new Map<string, boolean>();
  const judged = new Map<string, NameJudgement | null>();
  const key = (kind: NamingRuleKind, name: string, keys: KeyFacts | null | undefined) => `${kind}|${keyFactsCode(keys)}|${name}`;
  return {
    breaks(kind: NamingRuleKind, name: string, keys?: KeyFacts | null): boolean {
      const rule = rules.get(kind);
      if (!rule || !name) return false;
      const k = key(kind, name, keys);
      let b = broken.get(k);
      if (b === undefined) broken.set(k, (b = nameProblems(name, rule, keys).length > 0));
      return b;
    },
    judge(kind: NamingRuleKind, name: string, keys?: KeyFacts | null): NameJudgement | null {
      const k = key(kind, name, keys);
      let j = judged.get(k);
      if (j === undefined) judged.set(k, (j = judgeName(rules.get(kind), name, keys)));
      return j;
    },
  };
}

// ---- the workspace's rules ----

/** A rule that says something (a style other than Any, a length or a suffix). */
export const ruleSaysSomething = (r: NamingRuleShape): boolean =>
  r.style !== "any" || r.max_length !== null || (r.kind === "attribute" && (!!r.pk_suffix || !!r.bk_suffixes));

/** The live rules that say something, by kind. */
export function rulesByKind(rules: readonly (NamingRuleShape & { deleted_at?: string | null })[] | undefined): NamingRules {
  const out = new Map<NamingRuleKind, NamingRuleShape>();
  for (const r of rules ?? []) if (!r.deleted_at && ruleSaysSomething(r)) out.set(r.kind, r);
  return out;
}

/** The preset «Data warehouse» (N7): InfoMapper's kinds here, a module adds its own (InfoCube: facts and dimensions). */
export const CORE_DATA_WAREHOUSE: readonly NamingRuleShape[] = [
  { kind: "concept", style: "title", max_length: null, pk_suffix: null, bk_suffixes: null },
  { kind: "entity", style: "title", max_length: null, pk_suffix: null, bk_suffixes: null },
  { kind: "attribute", style: "snake", max_length: null, pk_suffix: "_id", bk_suffixes: "_number, _code" },
  { kind: "relationship", style: "lower", max_length: null, pk_suffix: null, bk_suffixes: null },
];

export const PRESET_SENTENCE =
  "Title Case for concepts, entities, facts and dimensions; snake_case for attributes, keys ending _id, business keys _number or _code; lower case labels.";

/** The rules in plain words for the AI instructions and the template (N8): one line per kind with a rule. */
export function namingRulesInWords(rules: NamingRules, kinds: readonly NamingRuleKind[]): string[] {
  const out: string[] = [];
  for (const kind of [...kinds].sort((a, b) => NAMING_RULE_KINDS.indexOf(a) - NAMING_RULE_KINDS.indexOf(b))) {
    const r = rules.get(kind);
    if (!r) continue;
    const parts: string[] = [];
    if (r.style !== "any") parts.push(`${STYLE_LABELS[r.style]} (e.g. ${STYLE_EXAMPLES[r.style]})`);
    if (kind === "attribute" && r.pk_suffix) parts.push(`a primary key of one attribute ends with ${r.pk_suffix}`);
    if (kind === "attribute" && r.bk_suffixes) parts.push(`business keys end with ${suffixList(r.bk_suffixes).join(" or ")}`);
    if (r.max_length !== null) parts.push(`at most ${r.max_length} characters`);
    if (parts.length) out.push(`${KIND_LABELS[kind]}: ${parts.join("; ")}`);
  }
  return out;
}
