// The "?" next to a term (slice 48, step 4a; AC-1; prototype 13b's `TERMS`, with Łukasz's step 1 corrections) and, since
// step 4b, next to a module or a feature (AC-2; prototype 13b's `MODS`, without the greyed InfoCatalog tile): one registry
// from a label to the help topics it explains (`HELP_TERMS` and its sibling `HELP_MODULES`, joined in `HELP_LABELS`). A panel piece names its key (`help` on `Field` and
// `Fold`, `HelpTerm` beside a toggle or a note) and draws the "?" only while its own label still reads as registered,
// so a renamed label loses its "?" instead of explaining the wrong thing. `where` names the files that draw each label:
// step 5's help test checks that each still holds it and that every topic named exists.

import { HELP_TOPICS } from "./topics";

export interface HelpTerm {
  /** The label as the panel shows it; with `prefix`, its start ("Role of …" with the entity's name after it). */
  readonly label: string;
  readonly prefix?: true;
  /** The topics the "?" explains, in order. */
  readonly topics: readonly string[];
  /** The files that draw the label with this key. */
  readonly where: readonly string[];
}

export const HELP_TERMS = {
  carried: { label: "How the value is carried", topics: ["direct", "transform"], where: ["src/app/_panels/mapping-panel.tsx"] },
  // slice 53 (D-G7, D-H10): InfoCube's dimensional mapping panel has its own (Lookups, then Dimensional mappings and "fed")
  cubeCarried: { label: "How the value is carried", topics: ["g_lookups", "g_feeds"], where: ["src/modules/infocube/app/mapping-panel.tsx"] },
  // slice 52 (D-D3, D-T4): the logical mapping panel's Status and Inputs (not InfoCube's dimensional mapping panel)
  mappingStatus: { label: "Status", topics: ["d_statuses", "m_foureyes"], where: ["src/app/_panels/mapping-panel.tsx"] },
  mappingInputs: { label: "Inputs", topics: ["d_combined", "transform"], where: ["src/app/_panels/mapping-panel.tsx"] },
  readsFrom: { label: "Reads from the logical model", topics: ["inputs"], where: ["src/modules/infocube/app/mapping-panel.tsx"] },
  calculatedFrom: { label: "Calculated from", topics: ["calc"], where: ["src/app/_panels/calculation-section.tsx"] },
  flags: { label: "Flags", topics: ["keys"], where: ["src/app/_panels/attribute-panel.tsx"] },
  copiedFrom: { label: "Copied from", topics: ["keys"], where: ["src/app/_panels/attribute-panel.tsx"] },
  // slice 53 (D-G7): Fact type and grain, then the two snapshots
  factType: { label: "Fact type", topics: ["fact", "g_periodic", "g_accumulating"], where: ["src/modules/infocube/app/sections.tsx"] },
  factless: { label: "Factless fact", topics: ["g_factless"], where: ["src/modules/infocube/app/sections.tsx"] },
  aggregateOf: { label: "Aggregate of", topics: ["g_aggregate"], where: ["src/modules/infocube/app/sections.tsx"] },
  dimKind: { label: "Kind", topics: ["g_junk"], where: ["src/modules/infocube/app/sections.tsx"] },
  grain: { label: "Grain", topics: ["fact"], where: ["src/modules/infocube/app/sections.tsx"] },
  measure: { label: "Measure", topics: ["measures"], where: ["src/modules/infocube/app/sections.tsx"] },
  additivity: { label: "Additivity", topics: ["measures"], where: ["src/modules/infocube/app/sections.tsx"] },
  history: { label: "History", topics: ["scd"], where: ["src/modules/infocube/app/sections.tsx"] },
  // slice 51 (D-C6): the logical topic first, then InfoCube's; a relationship to itself labels its ends by the loop
  roleOf: { label: "Role of ", prefix: true, topics: ["c_roles", "roles"], where: ["src/app/_panels/relationship-panel.tsx"] },
  roleAtEnd: { label: "Role at the ", prefix: true, topics: ["c_self"], where: ["src/app/_panels/relationship-panel.tsx"] },
  unknownMember: { label: "Unknown member", topics: ["unknown"], where: ["src/modules/infocube/app/sections.tsx"] },
  // slice 55 (Help 4a, D-R5, D-T7): a requirement's Kind, Part of and Coverage heading, and an element's Requirements section
  requirementKind: { label: "Kind", topics: ["e_kinds"], where: ["src/app/_panels/requirement-panel.tsx"] },
  partOf: { label: "Part of", topics: ["e_breakdown"], where: ["src/app/_panels/requirement-panel.tsx"] },
  coverage: { label: "Coverage", topics: ["e_coverage"], where: ["src/app/_panels/requirement-panel.tsx"] },
  requirements: { label: "Requirements", topics: ["e_linking"], where: ["src/app/_panels/requirements-section.tsx"] },
  // slice 56 (Help 4b, D-F5, D-T8): a frame's Stands for, a note's Attached to heading, an element's Labels field
  standsFor: { label: "Stands for", topics: ["f_frames"], where: ["src/app/_panels/frame-panel.tsx"] },
  attachedTo: { label: "Attached to", topics: ["f_notes"], where: ["src/app/_panels/note-panel.tsx"] },
  labels: { label: "Labels", topics: ["f_labels"], where: ["src/app/_panels/labels-field.tsx"] },
  // slice 57 (Help 4c, D-V5, D-T5): InfoDocumenter's editor: the Document panel's Model state heading and Mappings
  // included, the Style's Language of the document
  modelState: { label: "Model state", topics: ["h_baseline_docs"], where: ["src/modules/infodocumenter/app/editor.tsx"] },
  mappingsIncluded: { label: "Mappings included", topics: ["h_documents"], where: ["src/modules/infodocumenter/app/editor.tsx"] },
  docLanguage: { label: "Language of the document", topics: ["h_language"], where: ["src/modules/infodocumenter/app/style-panel.tsx"] },
  // slice 58 (Help 5a, D-J5, D-T3): InfoCatalog's drawer: the Lineage, Responsibility and Completeness headings
  lineage: { label: "Lineage", topics: ["j_lineage"], where: ["src/modules/infocatalog/app/item-drawer.tsx"] },
  responsibility: { label: "Responsibility", topics: ["j_people"], where: ["src/modules/infocatalog/app/item-drawer.tsx"] },
  completeness: { label: "Completeness", topics: ["j_completeness"], where: ["src/modules/infocatalog/app/item-drawer.tsx"] },
  // slice 59 (Help 5b, D-K5, D-T3): the People table's Role header and Settings' Documentation language
  personRole: { label: "Role", topics: ["k_roles"], where: ["src/app/w/[workspaceId]/page.tsx"] },
  workspaceLanguage: { label: "Documentation language", topics: ["k_settings", "h_language"], where: ["src/app/w/[workspaceId]/_components/settings-form.tsx"] },
  // slice 61 (D-S9): the model export's dialog title, with the workspace's name after it
  modelExport: { label: "Export the model of ", prefix: true, topics: ["a_export"], where: ["src/app/w/[workspaceId]/_components/model-export.tsx"] },
  // slice 62 (AC-7): the model import's dialog title, with the canvas's name after it
  modelImport: { label: "Import a model onto ", prefix: true, topics: ["c_import_model"], where: ["src/app/_panels/model-import/model-import-dialog.tsx"] },
  // slice 63 (N10): the Metadata conventions tab's box «Naming rules», its guide
  namingRules: { label: "Naming rules", topics: ["c_naming"], where: ["src/app/w/[workspaceId]/_components/naming-rules-box.tsx"] },
  // slice 64 (D-T12): «Add context…»'s dialog title, with the object's name after it
  addContext: { label: "Add the context of ", prefix: true, topics: ["f_context"], where: ["src/app/_panels/context-dialog.tsx"] },
  // slice 66 (D-S9): the project home's section «Not finished yet»
  unfinished: { label: "Not finished yet", topics: ["a_unfinished"], where: ["src/app/w/[workspaceId]/p/[projectId]/_components/project-unfinished.tsx"] },
  // slice 65: the person's «Access tokens» dialog and the Settings box «Agent access (read)», drawn only where agents may read
  accessTokens: { label: "Access tokens", topics: ["k_mcp"], where: ["src/app/_components/access-tokens.tsx"] },
  agentAccess: { label: "Agent access (read)", topics: ["k_mcp", "k_agent"], where: ["src/app/w/[workspaceId]/_components/agent-access-box.tsx"] },
  // slice 70: the chat's window and its dialog «Provider and key»; drawn there in the window itself (`HelpTerm`'s `inPlace`)
  askAgent: { label: "Agent", topics: ["k_agent"], where: ["src/app/_chat/chat-window.tsx"] },
  providerKey: { label: "Provider and key", topics: ["k_agent"], where: ["src/app/_chat/key-dialog.tsx"] },
} as const satisfies Readonly<Record<string, HelpTerm>>;

/**
 * The modules and features (step 4b, AC-2): the Settings' "Data Vault 2.0 mode" and "Four-eyes approval" check boxes and
 * the InfoCube and InfoDocumenter boxes' headings, the workspace home's "Baselines ({n})" tab and the InfoCatalog tile's
 * name on the apps' page. Each explains its module's topic (What it is for, How to use it, In the example).
 */
export const HELP_MODULES = {
  dataVault: { label: "Data Vault 2.0 mode", topics: ["m_dv2"], where: ["src/app/w/[workspaceId]/_components/settings-form.tsx"] },
  fourEyes: { label: "Four-eyes approval", topics: ["m_foureyes"], where: ["src/app/w/[workspaceId]/_components/settings-form.tsx"] },
  infoCube: { label: "InfoCube", topics: ["m_infocube"], where: ["src/modules/infocube/app/infocube-box.tsx"] },
  infoDocumenter: { label: "InfoDocumenter", topics: ["m_infodoc"], where: ["src/modules/infodocumenter/app/settings-box.tsx"] },
  baselines: { label: "Baselines (", prefix: true, topics: ["m_baselines"], where: ["src/app/w/[workspaceId]/page.tsx"] },
  infoCatalog: { label: "InfoCatalog", topics: ["m_infocatalog"], where: ["src/modules/infocatalog/app/landing.tsx"] },
} as const satisfies Readonly<Record<string, HelpTerm>>;

/** Every "?" place: the terms and the modules. */
export const HELP_LABELS: Readonly<Record<HelpTermKey, HelpTerm>> = { ...HELP_TERMS, ...HELP_MODULES };

export type HelpTermKey = keyof typeof HELP_TERMS | keyof typeof HELP_MODULES;

/** Whether a label reads as the registry's text for `key` (the whole text, or its start for a prefix). */
export function termMatches(key: HelpTermKey, label: string): boolean {
  const term: HelpTerm = HELP_LABELS[key];
  return term.prefix ? label.startsWith(term.label) && label.length > term.label.length : label === term.label;
}

/** The topics of a label's "?": its key's while the label matches, else none (no "?"). */
export function termTopics(key: HelpTermKey, label: string) {
  if (!termMatches(key, label)) return [];
  return HELP_LABELS[key].topics.map((id) => HELP_TOPICS.find((t) => t.id === id)).filter((t) => t !== undefined);
}
