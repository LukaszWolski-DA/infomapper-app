// The closed value lists the file uses (slice 61, F10, AC-4): every code with its label and one line. One source for the
// schema's enums, the writer's codes and the file's `dictionaries.values`, so the three never differ. English always:
// the codes and their words are the format's, not the workspace's language. A module adds its own lists through its
// contribution (`contribution.ts`). Pure.

import { LOGICAL_TYPE_DESCRIPTION, LOGICAL_TYPES } from "../types";
import { KIND_NAMES, PRIORITY_NAMES, STATUS_NAMES } from "../model/requirements";

export interface ValueWord {
  readonly label: string;
  readonly meaning: string;
}
/** One list: its codes in their order, each with its words. */
export type ValueList = Readonly<Record<string, ValueWord>>;

const fromTypes = Object.fromEntries(
  LOGICAL_TYPES.map((t) => [t, { label: t === "datetime" ? "Date and time" : t[0]!.toUpperCase() + t.slice(1), meaning: LOGICAL_TYPE_DESCRIPTION[t] }]),
) as ValueList;

const REQUIREMENT_KIND_MEANING: Record<keyof typeof KIND_NAMES, string> = {
  need: "What the business needs, in its own words.",
  data: "Data that must be available.",
  business_rule: "A rule the data follows; its expression says how.",
  dq_rule: "A data quality check; its expression says what is checked, its severity what a breach does.",
  non_functional: "A requirement on how, not what (timeliness, volume, security).",
};

const REQUIREMENT_STATUS_MEANING: Record<keyof typeof STATUS_NAMES, string> = {
  draft: "Being written.",
  agreed: "Agreed with the business (with four-eyes, by someone other than its last editor).",
  implemented: "Built.",
  verified: "Built and checked.",
};

export const CORE_VALUES = {
  data_type: fromTypes,
  cardinality: {
    "0..1": { label: "Zero or one", meaning: "At most one, and none is allowed." },
    "1": { label: "Exactly one", meaning: "Always exactly one." },
    "0..n": { label: "Zero or many", meaning: "Any number, none included." },
    "1..n": { label: "One or many", meaning: "At least one." },
  },
  stereotype_origin: {
    builtin: { label: "Built in", meaning: "One of the five stereotypes every workspace has; its code never changes." },
    own: { label: "This workspace", meaning: "Added in this workspace." },
  },
  classification_scope: {
    column: { label: "Column", meaning: "Given to source columns." },
    table: { label: "Table", meaning: "Given to source tables." },
  },
  classification_origin: {
    builtin: { label: "General", meaning: "Built in; its code is read by InfoMapper's rules." },
    data_vault: { label: "Data Vault 2.0", meaning: "Built in for Data Vault 2.0; its code is read by InfoMapper's rules." },
    own: { label: "This workspace", meaning: "Added in this workspace; it may have a code of its own." },
  },
  source_object_type: {
    table: { label: "Table", meaning: "A table of a database." },
    view: { label: "View", meaning: "A view of a database." },
    file: { label: "File", meaning: "A flat file described like a table; its format is `file_format`." },
  },
  source_status: {
    present: { label: "In the source", meaning: "In the last import that judged it." },
    missing: { label: "Missing", meaning: "Not in the last import that judged it; kept, not deleted." },
    retired: { label: "Retired", meaning: "Left the source and kept as historical." },
  },
  source_relationship_kind: {
    declared: { label: "Declared", meaning: "A foreign key the import declared." },
  },
  mapping_kind: {
    direct: { label: "Direct copy", meaning: "One source column copied into the attribute." },
    transform: { label: "Transformation", meaning: "One or more columns turned into the attribute by its rule." },
  },
  mapping_status: {
    draft: { label: "Draft", meaning: "Being written; not ready for review." },
    review: { label: "In review", meaning: "Waiting for a reviewer's approval." },
    approved: { label: "Approved", meaning: "Approved by a reviewer (with four-eyes, someone other than its last editor)." },
  },
  requirement_kind: Object.fromEntries(
    Object.entries(KIND_NAMES).map(([k, label]) => [k, { label, meaning: REQUIREMENT_KIND_MEANING[k as keyof typeof KIND_NAMES] }]),
  ) as ValueList,
  requirement_status: Object.fromEntries(Object.entries(STATUS_NAMES).map(([k, label]) => [k, { label, meaning: REQUIREMENT_STATUS_MEANING[k as keyof typeof STATUS_NAMES] }])) as ValueList,
  requirement_priority: Object.fromEntries(
    Object.entries(PRIORITY_NAMES).map(([k, label]) => [k, { label, meaning: `MoSCoW: ${label.toLowerCase()} have.` }]),
  ) as ValueList,
  requirement_severity: {
    warn: { label: "Warn", meaning: "A data quality rule whose breach is reported." },
    block: { label: "Block", meaning: "A data quality rule whose breach stops the load." },
  },
} as const satisfies Record<string, ValueList>;

/**
 * Slice 63 (D-T5): the naming rules' two lists, written into `dictionaries.values` only when the file holds
 * `dictionaries.naming_rules`, so a workspace without rules writes what it wrote before (apart from `format_revision`).
 */
export const NAMING_VALUES = {
  naming_kind: {
    concept: { label: "Concepts", meaning: "The names of concepts." },
    entity: { label: "Entities", meaning: "The names of logical entities." },
    attribute: { label: "Attributes", meaning: "The names of attributes at both levels; key suffixes at the logical level only." },
    relationship: { label: "Relationship labels", meaning: "The labels of relationships at both levels; never their roles." },
    fact: { label: "Facts", meaning: "The names of InfoCube's facts." },
    dimension: { label: "Dimensions", meaning: "The names of InfoCube's dimensions." },
  },
  naming_style: {
    any: { label: "Any", meaning: "Any name." },
    title: { label: "Title Case", meaning: "Words separated by one space, each starting with an upper-case letter or a digit (Sales Order)." },
    snake: { label: "snake_case", meaning: "Lower-case letters and digits in words joined by one _ (order_date)." },
    camel: { label: "camelCase", meaning: "A lower-case letter first, then letters and digits (orderDate)." },
    pascal: { label: "PascalCase", meaning: "An upper-case letter first, then letters and digits (SalesOrder)." },
    upper_snake: { label: "UPPER_SNAKE", meaning: "Upper-case letters and digits in words joined by one _ (ORDER_DATE)." },
    lower: { label: "lower case", meaning: "No upper-case letter (places)." },
  },
} as const satisfies Record<string, ValueList>;

