// The agent's read tools over the store (slice 65, step 2; A2, A5, A6): `runAgentTool` checks a tool's input, reads one
// state of one workspace once and answers from it. It writes nothing and calls the app's own code: the model export
// (`modelExportFile`, the very file the dialog downloads), the lineage function (AD-42) and the model checks (D-75).
//
// **The rights are the caller's to give:** a tool reads only a workspace in `reader.workspaces`, the live workspaces the
// person may read at this call; any other answers "not found", as if it did not exist. No session, no cookies here.

import type { DataStore } from "@/data/ports";
import { AGENT_MAX_BYTES, refuse, sized, type AgentAnswer } from "@/domain/agent/answer";
import { CHAT_TEXT } from "@/domain/agent/chat-text";
import { agentModel, CORE_KINDS, namedIn, refOf, standaloneName, type AgentElement, type AgentModel, type AgentModule, type ElementRef, type Fragment } from "@/domain/agent/elements";
import { GUIDE_ABOUT, GUIDE_TOPICS, type GuideTopic } from "@/domain/agent/guide";
import { GUIDE_TEXT } from "@/domain/agent/guide-text";
import { filterFile, pickSections } from "@/domain/agent/narrow";
import { elementView } from "@/domain/agent/neighbours";
import { searchElements } from "@/domain/agent/search";
import { AGENT_TOOL_NAMES, agentInputs, chatTools, type AgentAnswerOf, type AgentInput, type AgentToolName } from "@/domain/agent/tools";
import { snapshotOfContent } from "@/domain/baseline/content";
import type { ChatAgent } from "@/domain/chat/provider";
import type { ExportState } from "@/domain/export/write";
import type { Uuid } from "@/domain/ids";
import { lineOf, modelChecks } from "@/domain/model/checks";
import { unfinished } from "@/domain/model/unfinished";
import { lineageIndex, type LineagePaths, type LineageStep, type PathStart } from "@/domain/model/lineage";
import type { WorkspaceSnapshot } from "@/domain/model/workspace-model";
import type { ModuleTable, Workspace } from "@/domain/types";
import { CUBE_AGENT } from "@/modules/infocube/domain/agent";
import { DOCUMENT_TABLES, documentStateFor } from "./documents";
import { changedAtTables, MODEL_EXPORT_TABLES, modelExportCounts, modelExportFile, newestRow } from "./model-export";

export const AGENT_MODULES: readonly AgentModule[] = [CUBE_AGENT];
const KINDS: readonly string[] = [...CORE_KINDS, ...AGENT_MODULES.flatMap((m) => m.kinds)];
/** The tools' inputs with the modules' kinds and sections. */
export const AGENT_INPUTS = agentInputs(
  AGENT_MODULES.flatMap((m) => m.kinds),
  AGENT_MODULES.map((m) => m.key),
);

/** Slice 70: what the chat's window sends with every request: the core of the modelling rules, what holds in the window, and its tools. */
export const CHAT_AGENT: ChatAgent = { system: `${CHAT_TEXT.core}\n\n${CHAT_TEXT.window}`, tools: chatTools(AGENT_INPUTS) };

/** What a state is read with: the export's module tables, and those the feeds and the checks read. */
const AGENT_TABLES: readonly ModuleTable[] = [...new Set<ModuleTable>([...MODEL_EXPORT_TABLES, ...DOCUMENT_TABLES])];

/** Who asks: the store, and the workspaces this person may read now. */
export interface AgentReader {
  readonly store: DataStore;
  readonly workspaces: readonly Workspace[];
  /** The chat «Ask the agent» (slice 70): the core of the modelling rules is its own text, and an answer says which elements it names. */
  readonly chat?: boolean;
  /** The most an answer may have, `AGENT_MAX_BYTES` without it. */
  readonly maxBytes?: number;
}

interface ReadState {
  readonly snapshot: WorkspaceSnapshot<ModuleTable>;
  readonly file: Fragment;
}

/** One state of a workspace: the live model or a live baseline, from one read; null when it is not there. */
async function readState(store: DataStore, workspace: Workspace, state: "live" | Uuid): Promise<ReadState | null> {
  const read = (snapshot: WorkspaceSnapshot<ModuleTable>, of: ExportState): ReadState => ({ snapshot, file: modelExportFile(snapshot, of) });
  if (state === "live") {
    const snapshot = await store.snapshot(workspace.id, AGENT_TABLES);
    if (!snapshot) return null;
    return read(snapshot, { kind: "live", changedAt: (await store.changeEvents.latestOf(workspace.id, changedAtTables(snapshot))) ?? newestRow(snapshot) });
  }
  const baseline = await store.baselines.get(workspace.id, state);
  if (!baseline || baseline.deleted_at !== null) return null;
  const [content, organization] = await Promise.all([store.baselines.content(workspace.id, baseline.id), store.organizations.get(workspace.organization_id)]);
  if (!content) return null;
  const snapshot = snapshotOfContent(content, { workspace, organization, people: [] }, AGENT_TABLES);
  return read(snapshot, { kind: "baseline", changedAt: baseline.created_at, id: baseline.id, name: baseline.name, note: baseline.note });
}

/** An answer's value with how to ask for less, or a refusal. */
type Made<N extends AgentToolName> = { value: AgentAnswerOf<N>; hint: string } | { ok: false; error: { code: "invalid" | "not_found" | "too_large"; message: string } };
interface Asked {
  readonly reader: AgentReader;
  readonly workspace: Workspace;
  readonly read: ReadState;
  readonly model: AgentModel;
}
const namedMessage = (line: { name: string; detail: string }) => ({ name: line.name, message: line.detail });
/** The tools that read one workspace's model; the list and the modelling rules (slice 69) need none. */
type StateTool = Exclude<AgentToolName, "list_workspaces" | "get_modeling_guide">;

const headOf = ({ workspace, read }: Asked) => ({ workspace: { id: workspace.id, name: workspace.name }, state: read.file.state as AgentAnswerOf<"find_elements">["state"] });
const noElement = () => refuse("not_found", "No element of this model has this id. Find it with find_elements; an element deleted since is only in an earlier baseline.");

const TOOLS: { readonly [N in StateTool]: (asked: Asked, input: AgentInput<N>) => Made<N> | Promise<Made<N>> } = {
  async get_model_overview({ reader, workspace, read }) {
    const { modules, ...counts } = modelExportCounts(read.file);
    const dictionaries = read.file.dictionaries as Fragment;
    const baselines = await reader.store.baselines.list(workspace.id);
    return {
      value: {
        state: read.file.state,
        // its settings name the modules on
        workspace: read.file.workspace,
        counts: { ...counts, ...modules },
        naming_rules: (dictionaries.naming_rules ?? []) as Fragment[],
        naming_conventions: (dictionaries.naming_conventions as string | undefined) ?? null,
        // what lies on a project's canvases is the export's `projects` section
        projects: ((read.file.projects ?? []) as Fragment[]).map((p) => Object.fromEntries(Object.entries(p).filter(([k]) => ["name", "id", "description", "canvases"].includes(k)))),
        baselines: baselines.map((b) => ({ id: b.id, name: b.name, ...(b.note ? { note: b.note } : {}), created_at: b.created_at })),
      } as unknown as AgentAnswerOf<"get_model_overview">,
      hint: "Ask get_model_export for the section “projects” or “dictionaries” instead.",
    };
  },

  find_elements(asked, input) {
    const found = searchElements(asked.model.elements, input.query, { kind: input.kind, kinds: KINDS });
    return { value: { ...headOf(asked), total: found.length, elements: found.slice(0, input.limit).map((f) => ({ ...f, found_in: [...f.found_in] })) }, hint: "Give more words, a kind or a smaller limit." };
  },

  get_element(asked, input) {
    const e = asked.model.byId.get(input.element_id);
    if (!e) return noElement();
    return { value: { ...headOf(asked), ...elementView(asked.model, e, AGENT_MODULES) } as AgentAnswerOf<"get_element">, hint: "Ask for one of its attributes or columns, or for its mappings with get_model_export." };
  },

  get_lineage(asked, input) {
    const { byId } = asked.model;
    const e = byId.get(input.element_id);
    if (!e) return noElement();
    const kind = e.shape;
    if (kind !== "entity" && kind !== "attribute" && kind !== "source_table" && kind !== "source_column")
      return refuse("invalid", `Lineage starts at an entity, a fact, a dimension, an attribute, a source table or a source column; this is a ${e.kind.replaceAll("_", " ")}. Ask for one of the elements get_element names around it.`);
    const state = documentStateFor(asked.read.snapshot);
    const index = lineageIndex(state.requirements, asked.read.snapshot.model);
    const start: PathStart = { kind, id: e.id };
    const refs = (steps: readonly LineageStep[]) => steps.flatMap(({ id, distance }) => (byId.has(id) ? [{ ...refOf(byId.get(id)!), distance }] : []));
    const links = (steps: readonly LineageStep[]) => steps.flatMap(({ id, distance }) => (byId.has(id) ? [{ ...(byId.get(id)!.data as { id: Uuid }), distance }] : []));
    const paths = (direction: "up" | "down") => {
      const p: LineagePaths = index.pathsOf(start, direction, input.depth === undefined ? {} : { depth: input.depth })!;
      return { entities: refs(p.entities), attributes: refs(p.attributes), source_tables: refs(p.tables), source_columns: refs(p.columns), mappings: links(p.mappings), dimensional_mappings: links(p.feeds) };
    };
    return {
      value: {
        ...headOf(asked),
        element: refOf(e),
        depth: input.depth ?? null,
        ...(input.direction !== "downstream" ? { upstream: paths("up") } : {}),
        ...(input.direction !== "upstream" ? { downstream: paths("down") } : {}),
        requirements: index.requirementsOf(start).flatMap((id): ElementRef[] => (byId.has(id) ? [refOf(byId.get(id)!)] : [])),
      },
      hint: "Ask for one direction, a smaller depth, or one attribute or column.",
    };
  },

  get_model_export(asked, input) {
    const named = (id: Uuid | undefined, kind: string): AgentElement | null | undefined => {
      if (!id) return undefined;
      const e = asked.model.byId.get(id);
      return e?.kind === kind ? e : null;
    };
    const system = named(input.source_system_id, "source_system");
    const concept = named(input.concept_id, "concept");
    if (system === null) return refuse("not_found", "No source system of this model has this id. Find it with find_elements and the kind source_system.");
    if (concept === null) return refuse("not_found", "No concept of this model has this id. Find it with find_elements and the kind concept.");
    const model = pickSections(filterFile(asked.read.file, { systemId: system?.id, conceptId: concept?.id }, AGENT_MODULES), input.sections);
    return {
      value: {
        filter: { ...(input.sections?.length ? { sections: input.sections } : {}), ...(system ? { source_system: refOf(system) } : {}), ...(concept ? { concept: refOf(concept) } : {}) },
        model,
      } as AgentAnswerOf<"get_model_export">,
      hint: `Ask for fewer sections (${AGENT_INPUTS.get_model_export.shape.sections.unwrap().element.options.join(", ")}), one source system or one concept.`,
    };
  },

  get_model_checks(asked, input) {
    const { snapshot } = asked.read;
    const state = documentStateFor(snapshot);
    // the whole model, as the conventions' box counts it (scope null)
    const checked = { model: snapshot.model, lookup: state.lookup, scope: null };
    const all = modelChecks(checked, state.modules.moduleChecks(checked)).groups.map((g) => ({ g, severity: g.high ? ("high" as const) : ("normal" as const) }));
    // slice 66 (D-T5): what is not finished yet; asked for alone, without the checks; with another filter, its counts only
    const lacking = unfinished(checked, state.modules.moduleUnfinished(checked)).filter((k) => !input.not_finished || input.not_finished === "all" || k.id === input.not_finished);
    const itemsToo = !!input.not_finished || (!input.group && !input.severity);
    const groups = all.filter(({ g, severity }) => !input.not_finished && (!input.group || g.id === input.group) && (!input.severity || severity === input.severity));
    return {
      value: {
        ...headOf(asked),
        groups: groups.map(({ g, severity }) => ({ group: g.id, title: g.title, severity, ...(g.module ? { module: g.module } : {}), hint: g.hint, count: g.items.length })),
        checks: groups.flatMap(({ g, severity }) =>
          g.items.map((item) => {
            const line = lineOf(item);
            return { group: g.id, severity, name: line.name, message: line.detail, element_ids: [...new Set([item.go.id, ...item.marks.map((m) => m.id), ...item.entities])] };
          }),
        ),
        not_finished: {
          kinds: lacking.map((k) => ({ kind: k.id, title: k.title, ...(k.module ? { module: k.module } : {}), count: k.items.length })),
          items: itemsToo ? lacking.flatMap((k) => k.items.map((item) => ({ kind: k.id, ...namedMessage(item.text()), element_ids: [...new Set([item.go.id, ...item.entities])] }))) : [],
        },
      },
      hint: "Ask for one group, one severity or one kind of not_finished.",
    };
  },
};

async function listWorkspaces({ store, workspaces }: AgentReader): Promise<AgentAnswerOf<"list_workspaces">> {
  const organizations = new Map((await Promise.all([...new Set(workspaces.map((w) => w.organization_id))].map((id) => store.organizations.get(id)))).flatMap((o) => (o ? [[o.id, o.name] as const] : [])));
  return { workspaces: workspaces.map((w) => ({ id: w.id, name: w.name, organization: organizations.get(w.organization_id) ?? "", ...(w.client_name ? { client: w.client_name } : {}), archived: w.archived_at !== null })) };
}

/**
 * A part of the modelling rules (slice 69), the same for every agent but for two places of the core: what an outside tool
 * and the chat can see differs (slice 70). It names the other parts.
 */
const guideAnswer = (topic: GuideTopic, chat = false): AgentAnswerOf<"get_modeling_guide"> => ({
  topic,
  guide: chat && topic === "core" ? CHAT_TEXT.core : GUIDE_TEXT[topic],
  other_topics: GUIDE_TOPICS.filter((t) => t !== topic).map((t) => ({ topic: t, about: GUIDE_ABOUT[t] })),
});

export const isAgentTool = (name: string): name is AgentToolName => (AGENT_TOOL_NAMES as readonly string[]).includes(name);

/** One call of a tool: the input as it came, checked here; the answer with its JSON, or a refusal with what to do. */
export async function runAgentTool(name: string, input: unknown, reader: AgentReader): Promise<AgentAnswer> {
  if (!isAgentTool(name)) return refuse("invalid", `There is no tool of this name. The tools: ${AGENT_TOOL_NAMES.join(", ")}.`);
  const parsed = AGENT_INPUTS[name].safeParse(input ?? {});
  if (!parsed.success) return refuse("invalid", parsed.error.issues.map((i) => `${i.path.length ? `${i.path.join(".")}: ` : ""}${i.message}`).join(" "));
  const max = reader.maxBytes ?? AGENT_MAX_BYTES;
  if (name === "list_workspaces") return sized(await listWorkspaces(reader), "Read fewer workspaces with this token.", max);
  if (name === "get_modeling_guide") return sized(guideAnswer((parsed.data as AgentInput<"get_modeling_guide">).topic, reader.chat), "Ask for one part.", max);

  const asked = parsed.data as AgentInput<"get_model_overview">;
  const workspace = reader.workspaces.find((w) => w.id === asked.workspace_id);
  if (!workspace) return refuse("not_found", "No workspace you may read has this id. list_workspaces gives those you may.");
  const read = await readState(reader.store, workspace, asked.state);
  if (!read) return refuse("not_found", asked.state === "live" ? "This workspace is no longer there." : "This workspace has no baseline with this id. get_model_overview lists its baselines.");
  const run = TOOLS[name] as (asked: Asked, input: unknown) => Made<StateTool> | Promise<Made<StateTool>>;
  const model = agentModel(read.file, AGENT_MODULES);
  const made = await run({ reader, workspace, read, model }, parsed.data);
  if ("ok" in made) return made;
  const answer = sized(made.value, made.hint, max);
  return answer.ok && reader.chat ? { ...answer, named: namedIn(answer.text, model).map((e) => [e.id, e.kind, standaloneName(e, model)] as const) } : answer;
}
