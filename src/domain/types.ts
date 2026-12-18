// Row types for the tables built so far (slices 0 to 4a). Names and columns mirror docs/data-model-v2.md and
// supabase/migrations/20261002000000_initial_schema.sql, so the Supabase adapter can map them one to one.
// Timestamps are ISO 8601 strings (timestamptz).

import type { Uuid } from "./ids";

export type Timestamp = string;

// ---- Closed value lists (text + CHECK in the database, AD-18) ----

export const ORGANIZATION_ROLES = ["owner", "admin", "member"] as const;
export type OrganizationRole = (typeof ORGANIZATION_ROLES)[number];

export const WORKSPACE_ROLES = ["owner", "admin", "modeler", "reviewer", "reader"] as const;
export type WorkspaceRole = (typeof WORKSPACE_ROLES)[number];

export const DOC_LANGUAGES = ["en", "pl", "de"] as const;
export type DocLanguage = (typeof DOC_LANGUAGES)[number];

export const CHANGE_OPERATIONS = ["create", "update", "delete", "restore"] as const;
export type ChangeOperation = (typeof CHANGE_OPERATIONS)[number];

// ---- Standard columns (AD-12) ----

export interface VersionedColumns {
  id: Uuid;
  version: number;
  created_at: Timestamp;
  created_by: Uuid;
  updated_at: Timestamp;
  updated_by: Uuid;
  deleted_at: Timestamp | null;
}

export interface StandardColumns extends VersionedColumns {
  workspace_id: Uuid;
}

// ---- Tenancy and access ----

export interface AppUser {
  id: Uuid;
  email: string;
  display_name: string;
  created_at: Timestamp;
  last_seen_at: Timestamp | null;
  /**
   * The Supabase Auth account signed in as this person (slice 29, L3; data-model-v2.md §3). Only on Postgres: the local
   * adapter's file has no such column, so it is absent there and reads as null (no format change).
   */
  auth_user_id?: Uuid | null;
}

export interface Organization extends VersionedColumns {
  name: string;
}

export interface OrganizationMember {
  organization_id: Uuid;
  user_id: Uuid;
  role: OrganizationRole;
  created_at: Timestamp;
}

/** The modules an organization may hold a licence for (slice 15a, C-7, AD-35; InfoDocumenter since slice 25, InfoCatalog since slice 39). */
export const LICENSED_MODULES = ["infocube", "infodoc", "infocatalog"] as const;
export type LicensedModule = (typeof LICENSED_MODULES)[number];

/**
 * An organization's licence for a module (slice 15a, C-7): one live row per organization and module; ending it
 * soft-deletes the row. An organization's row, not a workspace's (no `workspace_id`, as `organization_access`); outside
 * undo.
 */
export interface OrganizationLicence extends VersionedColumns {
  organization_id: Uuid;
  module: LicensedModule;
}

/**
 * An organization's password for signing in during development (slice 8, F5): a table of its own, so the hash never
 * travels with an organization row. Read only on the server; its change events carry a marker instead of the hash
 * (`SECRET_COLUMNS`).
 */
export interface OrganizationAccess {
  organization_id: Uuid;
  /** scrypt parameters, salt and key in one string, made by the server's password adapter; opaque to the domain. */
  access_hash: string;
  changed_at: Timestamp;
  changed_by: Uuid;
  version: number;
}

export interface Workspace extends VersionedColumns {
  organization_id: Uuid;
  name: string;
  client_name: string | null;
  description: string | null;
  doc_language: DocLanguage;
  dv2_mode: boolean;
  four_eyes: boolean;
  /** InfoCube turned on here by an owner or admin (slice 15a, C-7); it works only while the organization holds the licence. */
  infocube: boolean;
  /**
   * InfoDocumenter turned on here by an owner or admin (slice 25, AD-35): on only with the organization's licence, off at
   * any time; its documents are kept while it is off.
   */
  infodoc: boolean;
  /**
   * Shown in InfoCatalog to everyone in the organization (slice 39, A2.3): off by default; the workspace's members find
   * it there either way. No module switch: InfoCatalog has none per workspace.
   */
  catalog_shown: boolean;
  archived_at: Timestamp | null;
  archived_by: Uuid | null;
  requirement_key_next: number;
  /** The workspace's naming conventions, plain text, trimmed, never empty (slice 23, F11): a setting outside undo. */
  naming_conventions: string | null;
}

export interface WorkspaceMember {
  workspace_id: Uuid;
  user_id: Uuid;
  role: WorkspaceRole;
  added_by: Uuid | null;
  created_at: Timestamp;
}

/** The roles an invitation may give (slice 33, P2.1): never Owner (`invitation_role_ck`). */
export const INVITATION_ROLES = ["admin", "modeler", "reviewer", "reader"] as const;
export type InvitationRole = (typeof INVITATION_ROLES)[number];

/**
 * An invitation to a workspace by a link the inviter copies (slice 33, AD-40). The link holds a one-time token; the row
 * holds only its SHA-256 (`token_hash`, never in a change event: `SECRET_COLUMNS`). Pending while neither accepted nor
 * revoked; a pending one past `expires_at` is expired and may be renewed ("New link": a new hash and expiry on the same
 * row). Outside undo, as every people table.
 */
export interface Invitation {
  id: Uuid;
  workspace_id: Uuid;
  /** Lower case (`invitation_email_lower`). */
  email: string;
  role: InvitationRole;
  token_hash: string;
  invited_by: Uuid;
  created_at: Timestamp;
  expires_at: Timestamp;
  accepted_at: Timestamp | null;
  revoked_at: Timestamp | null;
}

/**
 * A one-time link to set a new password (slice 33, PT4, D1), made by an Owner or Admin on a workspace's People tab:
 * `workspace_id` is that workspace, and its change events go into its log. Live while neither used nor revoked and
 * before `expires_at`; a newer link for the same person revokes the earlier one. Outside undo.
 */
export interface PasswordReset {
  id: Uuid;
  workspace_id: Uuid;
  app_user_id: Uuid;
  token_hash: string;
  created_by: Uuid;
  created_at: Timestamp;
  expires_at: Timestamp;
  used_at: Timestamp | null;
  revoked_at: Timestamp | null;
}

// ---- Model (data model section 4) ----

/**
 * An entity's stereotype is a code of its workspace's list (slice 24, D-79): the five built-in codes (fixed, never
 * removed) or an own one's. The list's rows are `Stereotype`; names and definitions are the workspace's.
 */
export type StereotypeCode = string;

/**
 * An entity's model level (slice 15a, C-3, AD-34): set when it is created, never changed. InfoMapper knows the level,
 * not what the dimensional level means (C-4): a dimensional entity's description is a module's.
 */
export const MODEL_LEVELS = ["logical", "dimensional"] as const;
export type ModelLevel = (typeof MODEL_LEVELS)[number];

export const LOGICAL_TYPES = ["string", "integer", "decimal", "boolean", "date", "datetime", "json", "custom"] as const;
export type LogicalType = (typeof LOGICAL_TYPES)[number];

/** What each data type holds, one line under it in the Data type drop-down (slice 49, Łukasz's B1, 9 December 2026). */
export const LOGICAL_TYPE_DESCRIPTION: Record<LogicalType, string> = {
  string: "Text of any length.",
  integer: "Whole numbers, e.g. a count or a key.",
  decimal: "Numbers with a fraction, e.g. an amount or a rate.",
  boolean: "Yes or no.",
  date: "A calendar day, without a time.",
  datetime: "A day and a time of day, e.g. when an order was placed.",
  json: "A structured document stored as one value.",
  custom: "A platform's own type, named in the field below.",
};

export const CARDINALITY_MAX = ["1", "n"] as const;
export type CardinalityMax = (typeof CARDINALITY_MAX)[number];
export type CardinalityMin = 0 | 1;

export interface Concept extends StandardColumns {
  name: string;
  description_html: string | null;
  description_text: string | null;
  /** `#RRGGBB` from the concept palette, never violet (D-41). */
  color: string;
  sort_order: number;
}

export interface Entity extends StandardColumns {
  concept_id: Uuid;
  name: string;
  /** Another name (slice 11, D-64): free text, trimmed, null when empty. A canvas may show it instead of the name. */
  alias: string | null;
  /** Set on create, never changed (slice 15a, C-3); every entity from before slice 15a is logical. */
  model_level: ModelLevel;
  /**
   * A code of the workspace's stereotypes (slice 24): never a name, so a rename changes no entity. A dimensional entity
   * keeps `object`, never shown or changed (C-5; slice 15 acceptance, Q4).
   */
  stereotype: StereotypeCode;
  definition_html: string | null;
  definition_text: string | null;
}

/** An attribute's type: logical type plus optional parameters (AD-27). */
export interface AttributeType {
  data_type: LogicalType;
  custom_type: string | null;
  type_length: number | null;
  type_precision: number | null;
  type_scale: number | null;
}

export interface Attribute extends StandardColumns, AttributeType {
  entity_id: Uuid;
  name: string;
  /** Another name (slice 11, D-64), as an entity's. */
  alias: string | null;
  sort_order: number;
  is_primary_key: boolean;
  is_foreign_key: boolean;
  is_business_key: boolean;
  is_pii: boolean;
  is_nullable: boolean;
  definition_html: string | null;
  definition_text: string | null;
  /**
   * The attribute this one was copied from (slice 10c): null when not made by paste or after "Stop following". It may
   * point to a deleted attribute (a lost reference).
   */
  copied_from_attribute_id: Uuid | null;
  /**
   * Calculated from other attributes of the same entity (slice 18, D-73): its inputs are `attribute_input` rows, and a
   * calculated attribute may have none yet (Q1). `calc_rule` is its plain-text rule, null when not calculated.
   */
  is_calculated: boolean;
  calc_rule: string | null;
}

/**
 * An attribute a calculated attribute reads, in order (slice 18): of the same entity, never itself, never closing a
 * cycle (the domain's checks); one live row per pair.
 */
export interface AttributeInput extends StandardColumns {
  attribute_id: Uuid;
  input_attribute_id: Uuid;
  sort_order: number;
}

export interface Relationship extends StandardColumns {
  from_entity_id: Uuid;
  to_entity_id: Uuid;
  label: string | null;
  from_min: CardinalityMin;
  from_max: CardinalityMax;
  to_min: CardinalityMin;
  to_max: CardinalityMax;
  description: string | null;
  /**
   * A role name for each end (slice 15b, D-68): what the entity at that end is in this relationship ("Ship date",
   * "billing"). Any relationship, any level; trimmed, null when not named. InfoCube reads the role at a dimension's end.
   */
  from_role: string | null;
  to_role: string | null;
}

// ---- Sources (data model section 5) ----

/** `file` (slice 7a): a flat file described like a table, with its format in `file_format`. */
export const SOURCE_OBJECT_TYPES = ["table", "view", "file"] as const;
export type SourceObjectType = (typeof SOURCE_OBJECT_TYPES)[number];

export interface SourceSystem extends StandardColumns {
  name: string;
  description: string | null;
}

export interface SourceTable extends StandardColumns {
  source_system_id: Uuid;
  database_name: string;
  schema_name: string;
  name: string;
  object_type: SourceObjectType;
  /** For a file: `xlsx`, `csv`, `json`… as the import file calls it (slice 7a). */
  file_format: string | null;
  row_count: number | null;
  comment: string | null;
  /** Not in the last import that judged it (slice 7a, P3): a status, not a delete. */
  missing_since: Timestamp | null;
  /** Kept as historical after it left the source (slice 7b, P6); cleared when it comes back. */
  retired_since: Timestamp | null;
  /** The modeller's own note, plain text (slice 7c, P8, AD-17): separate from the source's comment. */
  note_html: string | null;
  note_text: string | null;
}

export interface SourceColumn extends StandardColumns {
  source_table_id: Uuid;
  name: string;
  ordinal: number;
  /** Physical type as in the source, e.g. `varchar`. */
  data_type: string;
  /** -1 (`MAX_LENGTH`) is `max`, shown as `max` (slice 7a). */
  type_length: number | null;
  type_precision: number | null;
  type_scale: number | null;
  is_nullable: boolean;
  is_primary_key: boolean;
  is_foreign_key: boolean;
  default_value: string | null;
  comment: string | null;
  /** Not in the last import that judged it (slice 7a, P3). */
  missing_since: Timestamp | null;
  /** Kept as historical after it left the source (slice 7b, P6); cleared when it comes back. */
  retired_since: Timestamp | null;
  /** The modeller decided the column is not needed (slice 7b, P10); “Mark as needed” takes it back. */
  not_needed: boolean;
  /** The modeller's own note, plain text (slice 7c, P8, AD-17). */
  note_html: string | null;
  note_text: string | null;
}

// ---- Classifications (slice 7c, P1–P3) ----

export const CLASSIFICATION_SCOPES = ["column", "table"] as const;
export type ClassificationScope = (typeof CLASSIFICATION_SCOPES)[number];

/** Built in (General group), built in for Data Vault 2.0, or the workspace's own (P3). */
export const CLASSIFICATION_ORIGINS = ["builtin", "data_vault", "own"] as const;
export type ClassificationOrigin = (typeof CLASSIFICATION_ORIGINS)[number];

/**
 * One entry of the workspace's classification list (P3). A built-in one has a `code` the rules read (`BK`, `PII`…),
 * fixed for good; renaming changes only `name`. `name_key` is the normalized name the server writes (`norm`), unique per
 * workspace and scope among live rows. Removed ones are soft-deleted; restoring a built-in one brings the same row back.
 * Slice 23 (D-78): an own one may have a code too, set when it is added and never changed; built-in ones are told by
 * `origin`, never by having a code. Every one has an optional definition, plain text.
 */
export interface Classification extends StandardColumns {
  code: string | null;
  name: string;
  name_key: string;
  scope: ClassificationScope;
  origin: ClassificationOrigin;
  /** What it means, plain text, trimmed, never empty (slice 23). */
  definition: string | null;
}

// ---- Entity stereotypes (slice 24, D-79) ----

/** Built in (the five fixed codes, never removed) or the workspace's own. */
export const STEREOTYPE_ORIGINS = ["builtin", "own"] as const;
export type StereotypeOrigin = (typeof STEREOTYPE_ORIGINS)[number];

/**
 * One entry of the workspace's stereotype list. `code` is what entities keep: set when the row is made, never changed,
 * unique in the workspace among every row (removed and deleted ones too), so a code is never given twice. `name_key` is
 * the normalized name the server writes (D-78's comparison), unique among live rows. Removing an own one soft-deletes
 * it; built-in rows are never deleted.
 */
export interface Stereotype extends StandardColumns {
  code: StereotypeCode;
  name: string;
  name_key: string;
  /** What it means, plain text, trimmed, never empty. */
  definition: string | null;
  origin: StereotypeOrigin;
}

// ---- Naming rules (slice 63, D-108) ----

/**
 * The stored kinds of name a rule is for (the SQL CHECK `naming_rule_kind_ck`): InfoMapper's four, then InfoCube's two
 * (`fact`, `dimension`), which only the module's contribution offers and judges (`src/compose/naming.ts`, D-T3).
 */
export const NAMING_RULE_KINDS = ["concept", "entity", "attribute", "relationship", "fact", "dimension"] as const;
export type NamingRuleKind = (typeof NAMING_RULE_KINDS)[number];
/** InfoMapper's own kinds (AD-33: core code names no module's kind). */
export const CORE_NAMING_KINDS = ["concept", "entity", "attribute", "relationship"] as const satisfies readonly NamingRuleKind[];

export const NAMING_STYLES = ["any", "title", "snake", "camel", "pascal", "upper_snake", "lower"] as const;
export type NamingStyle = (typeof NAMING_STYLES)[number];

/**
 * A workspace's naming rule for one kind of name (slice 63): made when the kind is first set, one live row per kind; a
 * kind without a row is «Any». `pk_suffix` and `bk_suffixes` are for attributes only; `bk_suffixes` is the suffixes
 * joined by ", " (AD-18: no arrays), normalised by the domain (`normalSuffixes`).
 */
export interface NamingRule extends StandardColumns {
  kind: NamingRuleKind;
  style: NamingStyle;
  /** At most this many characters, 1–200; null: no limit. */
  max_length: number | null;
  pk_suffix: string | null;
  bk_suffixes: string | null;
}

/** One classification on one source table or column (AD-15): exactly one of the two is set. */
export interface ClassificationLink extends StandardColumns {
  classification_id: Uuid;
  source_table_id: Uuid | null;
  source_column_id: Uuid | null;
}

/** Closed list (slice 7a): foreign keys an import declares; room for later kinds. */
export const SOURCE_RELATIONSHIP_KINDS = ["declared"] as const;
export type SourceRelationshipKind = (typeof SOURCE_RELATIONSHIP_KINDS)[number];

/** A foreign key between two source tables (slice 7a): `name` is unique per from-table among live rows, in any case. */
export interface SourceRelationship extends StandardColumns {
  source_table_id: Uuid;
  to_source_table_id: Uuid;
  name: string;
  kind: SourceRelationshipKind;
  missing_since: Timestamp | null;
}

/** One column pair of a source relationship, in key order. */
export interface SourceRelationshipColumn extends StandardColumns {
  source_relationship_id: Uuid;
  from_column_id: Uuid;
  to_column_id: Uuid;
  sort_order: number;
}

export const IMPORT_CHANNELS = ["file", "query", "ddl"] as const;
export type ImportChannel = (typeof IMPORT_CHANNELS)[number];

/**
 * One import into a source system (slice 7a): who and when are the standard `created_by` and `created_at`; the counts
 * are the summary's (“2 new tables, 5 new columns…”).
 */
export interface SourceImport extends StandardColumns {
  source_system_id: Uuid;
  channel: ImportChannel;
  /** The file's name, “pasted query result” or “{script} (translated)”. */
  source_label: string;
  tables_new: number;
  columns_new: number;
  columns_changed: number;
  columns_renamed: number;
  columns_missing: number;
  relationships_new: number;
  /** Changes to resolve the import raised, and how many of them are high (slice 7b, item 8). */
  changes_raised: number;
  changes_high: number;
}

// ---- Changes to resolve (slice 7b) ----

/** What a source change is about (slice 7b, P4). */
export const SOURCE_CHANGE_KINDS = ["column_left", "table_left", "new_column", "new_table", "type_conflict", "business_key_changed", "rule_updated"] as const;
export type SourceChangeKind = (typeof SOURCE_CHANGE_KINDS)[number];

export const SOURCE_CHANGE_SEVERITIES = ["high", "normal"] as const;
export type SourceChangeSeverity = (typeof SOURCE_CHANGE_SEVERITIES)[number];

export const SOURCE_CHANGE_STATUSES = ["open", "resolved"] as const;
export type SourceChangeStatus = (typeof SOURCE_CHANGE_STATUSES)[number];

/**
 * A change to resolve (slice 7b, P3): what an import found that needs a decision, stored as it was at the time, and
 * how it was settled. The object's ids stay when the object is deleted (soft deletes); `object_label` names it then.
 */
export interface SourceChange extends StandardColumns {
  source_system_id: Uuid;
  /** The import that raised it; “Decide column by column” keeps the table change's import. */
  source_import_id: Uuid;
  kind: SourceChangeKind;
  severity: SourceChangeSeverity;
  status: SourceChangeStatus;
  source_table_id: Uuid | null;
  source_column_id: Uuid | null;
  mapping_id: Uuid | null;
  /** `dbo.customers.email_addr`, as it was named when raised. */
  object_label: string;
  /** The text written when it was raised. */
  detail: string;
  resolution: string | null;
  resolved_by: Uuid | null;
  resolved_at: Timestamp | null;
}

// ---- Mappings (data model section 6, AD-26) ----

export const MAPPING_KINDS = ["direct", "transform"] as const;
export type MappingKind = (typeof MAPPING_KINDS)[number];

export const MAPPING_STATUSES = ["draft", "review", "approved"] as const;
export type MappingStatus = (typeof MAPPING_STATUSES)[number];

export interface Mapping extends StandardColumns {
  attribute_id: Uuid;
  kind: MappingKind;
  rule_expression: string | null;
  status: MappingStatus;
  note_html: string | null;
  note_text: string | null;
  approved_by: Uuid | null;
  approved_at: Timestamp | null;
  /** Why an import sent the approved mapping back to review (slice 7a, P6); cleared on any status or content change. */
  review_reason: string | null;
}

export interface MappingInput extends StandardColumns {
  mapping_id: Uuid;
  source_column_id: Uuid;
  sort_order: number;
}

/** The live model of one workspace (slice 1a). */
export interface WorkspaceModel {
  /** In panel order (sort_order). */
  concepts: Concept[];
  entities: Entity[];
  /** Per entity in model order (sort_order, D-36). */
  attributes: Attribute[];
  relationships: Relationship[];
  sourceSystems: SourceSystem[];
  sourceTables: SourceTable[];
  /** Per table in physical order (ordinal). */
  sourceColumns: SourceColumn[];
  mappings: Mapping[];
  /** Per mapping in rule order (sort_order). */
  mappingInputs: MappingInput[];
  /** Slice 18: the inputs of calculated attributes, per attribute in order (sort_order). */
  attributeInputs: AttributeInput[];
  /** Foreign keys between source tables (slice 7a). */
  sourceRelationships: SourceRelationship[];
  /** Per relationship in key order (sort_order). */
  sourceRelationshipColumns: SourceRelationshipColumn[];
  /** The workspace's classification list, removed ones included (slice 7c: a removed built-in one can be restored). */
  classifications: Classification[];
  /** Live links only. */
  classificationLinks: ClassificationLink[];
  /** Slice 24: the workspace's entity stereotypes, removed ones included (their codes stay taken). */
  stereotypes: Stereotype[];
  /** Slice 63: the workspace's live naming rules, one per kind at most, in `NAMING_RULE_KINDS`' order. */
  namingRules: NamingRule[];
  /** The deleted originals that live copies point to, by name (slice 10c, F6). */
  lostOriginals: LostOriginal[];
}

/** A deleted attribute that a live copy points to: what its panel names (slice 10c, F6). */
export interface LostOriginal {
  id: Uuid;
  name: string;
  entityName: string;
}

// ---- Requirements (data model section 7, slice 4a) ----

export const REQUIREMENT_KINDS = ["need", "data", "business_rule", "dq_rule", "non_functional"] as const;
export type RequirementKind = (typeof REQUIREMENT_KINDS)[number];

export const REQUIREMENT_STATUSES = ["draft", "agreed", "implemented", "verified"] as const;
export type RequirementStatus = (typeof REQUIREMENT_STATUSES)[number];

export const REQUIREMENT_PRIORITIES = ["must", "should", "could", "wont"] as const;
export type RequirementPriority = (typeof REQUIREMENT_PRIORITIES)[number];

export const REQUIREMENT_SEVERITIES = ["warn", "block"] as const;
export type RequirementSeverity = (typeof REQUIREMENT_SEVERITIES)[number];

/**
 * A requirement (D-30): `key` such as `REQ-104`, unique per workspace among live rows, compared case-insensitively.
 * `expression` and `severity` are kept when the kind changes; the panel shows them for the kinds that use them.
 */
export interface Requirement extends StandardColumns {
  key: string;
  kind: RequirementKind;
  name: string;
  description_html: string | null;
  description_text: string | null;
  expression: string | null;
  severity: RequirementSeverity | null;
  status: RequirementStatus;
  priority: RequirementPriority;
  owner_name: string | null;
  external_ref: string | null;
  parent_id: Uuid | null;
}

/** A requirement traced to one model element (AD-15): exactly one of the five targets is set. */
export interface RequirementLink extends StandardColumns {
  requirement_id: Uuid;
  entity_id: Uuid | null;
  attribute_id: Uuid | null;
  mapping_id: Uuid | null;
  source_table_id: Uuid | null;
  source_column_id: Uuid | null;
}

// ---- Organisation of work ----

export interface Project extends StandardColumns {
  name: string;
  description: string | null;
}

/** A canvas's look (D-12): background and grid, and its layer mode (D-22). Stored as JSON in `canvas.look`. */
export const CANVAS_BACKGROUNDS = ["grey", "white", "blue", "warm"] as const;
export type CanvasBackground = (typeof CANVAS_BACKGROUNDS)[number];

export const CANVAS_GRIDS = ["dots", "lines", "none"] as const;
export type CanvasGrid = (typeof CANVAS_GRIDS)[number];

/** Everything, only the mapping lines, or only the relationship lines; cards always show. */
export const CANVAS_LAYERS = ["all", "mappings", "relationships"] as const;
export type CanvasLayer = (typeof CANVAS_LAYERS)[number];

export interface CanvasLook {
  background: CanvasBackground;
  grid: CanvasGrid;
  layer: CanvasLayer;
  /**
   * Relationship lines hidden by kind (slice 16, item 3, D-71): present, as true, only while that kind is hidden, so
   * a look stored before slice 16 reads as both shown (`src/domain/model/canvas-look.ts`).
   */
  hideEntityRelationships?: true;
  hideSourceRelationships?: true;
  /**
   * Slice 27, step 4 (Q6): the page outline for documentation, present only while it is on, so an older look and the
   * column's SQL default read as off (no file format).
   */
  pageOutline?: PageOutline;
}

/** "Page outline for documentation" (the prototype's `d.page`): the paper, its orientation and the smallest names. */
export const OUTLINE_PAPERS = ["A4", "A3"] as const;
export const OUTLINE_ORIENTATIONS = ["portrait", "landscape"] as const;
export const OUTLINE_PT = [6, 7, 8] as const;
export interface PageOutline {
  paper: (typeof OUTLINE_PAPERS)[number];
  orientation: (typeof OUTLINE_ORIENTATIONS)[number];
  pt: (typeof OUTLINE_PT)[number];
}

export const DEFAULT_CANVAS_LOOK: CanvasLook = { background: "grey", grid: "dots", layer: "all" };

export interface Canvas extends StandardColumns {
  name: string;
  live_label_id: Uuid | null;
  look: CanvasLook;
  /**
   * Names or aliases on this canvas's entity cards, headers and attribute rows apart (slice 11, D-64); null = names.
   * Ordinary columns, unlike the look: a change is an undo step.
   */
  entity_names: NameMode | null;
  attribute_names: NameMode | null;
}

/**
 * A canvas the person hid from their own canvas tabs in one project (slice 64, D-S1 to D-S3, AD-51): one live row per
 * person, project and canvas; showing it again soft-deletes the row. Outside undo (a person's view state); never in a
 * baseline, an export or a document. `user_id` is always the row's author (`canvas_tab_hidden_own_ck`).
 */
export interface CanvasTabHidden extends StandardColumns {
  user_id: Uuid;
  project_id: Uuid;
  canvas_id: Uuid;
}

export interface ProjectCanvas {
  project_id: Uuid;
  canvas_id: Uuid;
  workspace_id: Uuid;
  sort_order: number;
  added_at: Timestamp;
  added_by: Uuid;
}

/** What a canvas shows for entity or attribute names (slice 11, D-64): the name, or the alias where there is one. */
export const NAME_MODES = ["name", "alias"] as const;
export type NameMode = (typeof NAME_MODES)[number];

export const ROW_FILTERS = ["all", "mapped", "unmapped", "keys", "labeled"] as const;
export type RowFilter = (typeof ROW_FILTERS)[number];

export const LIVE_LEVELS = ["full", "context"] as const;
export type LiveLevel = (typeof LIVE_LEVELS)[number];

/** One card on one canvas (AD-16): exactly one of entity_id, source_table_id, requirement_id is set. */
export interface CanvasItem extends StandardColumns {
  canvas_id: Uuid;
  entity_id: Uuid | null;
  source_table_id: Uuid | null;
  requirement_id: Uuid | null;
  x: number;
  y: number;
  /** null = default width (D-37). */
  width: number | null;
  collapsed: boolean;
  row_filter: RowFilter;
  frame_id: Uuid | null;
  live_level: LiveLevel | null;
  /** An entity card's exception to its canvas's names (slice 11, D-64); null = as the canvas. Always null on other cards. */
  entity_names: NameMode | null;
  attribute_names: NameMode | null;
}

/** What a frame stands for (D-04, D-05): a concept, a source system, or only an area of this canvas. */
export const FRAME_KINDS = ["concept", "source_system", "free"] as const;
export type FrameKind = (typeof FRAME_KINDS)[number];

/**
 * An area of one canvas (AD-16, D-04): a concept frame has a concept, a source frame a source system, a free frame
 * neither (`frame_ref_ck`). Cards belong to it through `canvas_item.frame_id`. `collapsed` stays false until slice 2c.
 */
export interface Frame extends StandardColumns {
  canvas_id: Uuid;
  name: string;
  kind: FrameKind;
  concept_id: Uuid | null;
  source_system_id: Uuid | null;
  /** `#RRGGBB`; the colour of a free frame (a concept frame takes its concept's colour). */
  color: string | null;
  x: number;
  y: number;
  width: number;
  height: number;
  collapsed: boolean;
}

// ---- Working layer (data model section 8, slice 3a) ----

/**
 * A working label such as `CR-23` (D-08): kept apart from the model's own tags. `name_key` is the lower-case copy the
 * server writes; it carries the case-insensitive unique name per workspace.
 */
export interface Label extends StandardColumns {
  name: string;
  name_key: string;
}

/** One label on one item (AD-15): exactly one of the five targets is set. */
export interface LabelLink extends StandardColumns {
  label_id: Uuid;
  entity_id: Uuid | null;
  attribute_id: Uuid | null;
  mapping_id: Uuid | null;
  source_table_id: Uuid | null;
  source_column_id: Uuid | null;
}

/** A label pinned to a project's home (D-29). A link row: removed, not soft-deleted. */
export interface ProjectPinnedLabel {
  project_id: Uuid;
  label_id: Uuid;
  workspace_id: Uuid;
}

export const NOTE_COLORS = ["yellow", "blue", "green", "pink", "grey"] as const;
export type NoteColor = (typeof NOTE_COLORS)[number];

export const NOTE_STATUSES = ["open", "resolved"] as const;
export type NoteStatus = (typeof NOTE_STATUSES)[number];

/**
 * A note on a canvas (D-20, D-21). Free: `x`, `y` are its place on the canvas and `frame_id` the frame it was dropped
 * in. Pinned to a card (`pin_canvas_item_id`) or a frame (`pin_frame_id`), at most one: `x`, `y` are its offset from
 * that element, and it is in no frame.
 */
export interface Note extends StandardColumns {
  canvas_id: Uuid;
  body_html: string | null;
  body_text: string | null;
  color: NoteColor;
  status: NoteStatus;
  resolved_at: Timestamp | null;
  resolved_by: Uuid | null;
  width: number;
  pin_canvas_item_id: Uuid | null;
  pin_frame_id: Uuid | null;
  x: number;
  y: number;
  frame_id: Uuid | null;
}

// ---- History ----

export type RowImage = Record<string, unknown>;

/**
 * A baseline (slice 35, D-87; AD-03, AD-14): the state of a whole workspace's model at a moment, with a name. Only the name
 * and the note change (each with the row's version, D-59); a delete is soft. Outside undo; every write a change event. Its
 * content (`baseline.snapshot` in SQL, a file of its own locally) is never part of this row: only the insert's write
 * carries it (`BaselineInsert`), the change events leave it out (`IMAGE_LEFT_OUT`) and the store reads it apart
 * (`baselines.snapshot`), so a rename never writes it and a list never reads it. The three counts are the list's summary,
 * written with the row and never changed: logical entities, mappings and requirements, as the Overview counts them.
 */
export interface Baseline extends StandardColumns {
  /** Trimmed, 1 to 120 characters. */
  name: string;
  /** The name in lower case with repeated spaces as one: unique among the workspace's live baselines. */
  name_key: string;
  /** Trimmed, at most 1,000 characters; null when empty. */
  note: string | null;
  /** The content's format when it was taken (`SNAPSHOT_SCHEMA`, `src/domain/baseline/upgrade.ts`). */
  snapshot_schema: number;
  entity_count: number;
  mapping_count: number;
  requirement_count: number;
}

export interface ChangeEvent {
  id: Uuid;
  workspace_id: Uuid;
  change_group_id: Uuid;
  occurred_at: Timestamp;
  user_id: Uuid;
  object_type: string;
  object_id: Uuid;
  operation: ChangeOperation;
  before_image: RowImage | null;
  after_image: RowImage | null;
  context_label_id: Uuid | null;
}

/** InfoMapper's own tables a command may write, with their row types. */
export interface CoreWritableRows {
  app_user: AppUser;
  organization: Organization;
  organization_member: OrganizationMember;
  organization_access: OrganizationAccess;
  organization_licence: OrganizationLicence;
  workspace: Workspace;
  workspace_member: WorkspaceMember;
  invitation: Invitation;
  password_reset: PasswordReset;
  project: Project;
  canvas: Canvas;
  project_canvas: ProjectCanvas;
  canvas_tab_hidden: CanvasTabHidden;
  concept: Concept;
  entity: Entity;
  attribute: Attribute;
  attribute_input: AttributeInput;
  relationship: Relationship;
  source_system: SourceSystem;
  source_table: SourceTable;
  source_column: SourceColumn;
  source_relationship: SourceRelationship;
  source_relationship_column: SourceRelationshipColumn;
  source_import: SourceImport;
  source_change: SourceChange;
  classification: Classification;
  classification_link: ClassificationLink;
  stereotype: Stereotype;
  naming_rule: NamingRule;
  mapping: Mapping;
  mapping_input: MappingInput;
  requirement: Requirement;
  requirement_link: RequirementLink;
  canvas_item: CanvasItem;
  frame: Frame;
  label: Label;
  label_link: LabelLink;
  project_pinned_label: ProjectPinnedLabel;
  note: Note;
  baseline: Baseline;
}
export type CoreTable = keyof CoreWritableRows;

/**
 * The tables a command may write: InfoMapper's and the modules' (slice 15a, AD-33). A module adds its own by augmenting
 * this interface from its domain part (`declare module "@/domain/types"`); InfoMapper's code never names them, and
 * `src/compose/tables.ts` checks that each one is known to undo and to the local adapter.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the modules augment it
export interface WritableRows extends CoreWritableRows {}
export type WritableTable = keyof WritableRows;
/** A module's table: a writable table that is not InfoMapper's own. */
export type ModuleTable = Exclude<WritableTable, CoreTable>;

/**
 * Link tables without an id or `deleted_at`: their rows are removed, not soft-deleted (data model, change_event). The
 * two membership tables since slice 8 (a person removed from a workspace or an organization, F4).
 */
export const LINK_TABLES = ["project_canvas", "project_pinned_label", "workspace_member", "organization_member"] as const;
export type LinkTable = (typeof LINK_TABLES)[number];
