// Slice 65: the agent's tools called over every workspace of the rows, live and at each baseline, with a spread of
// inputs; shared by the unit tests (the local adapter) and the contract suite (both adapters must answer alike).

import { runAgentTool, type AgentReader } from "@/compose/agent-read";
import type { AgentAnswer } from "@/domain/agent/answer";
import type { Workspace } from "@/domain/types";
import type { DataStore } from "@/data/ports";

export interface AgentCall {
  readonly tool: string;
  readonly input: Record<string, unknown>;
  readonly answer: AgentAnswer;
}

export async function readerOf(store: DataStore, ids: readonly string[]): Promise<AgentReader> {
  return { store, workspaces: (await Promise.all(ids.map((id) => store.workspaces.get(id)))).filter((w): w is Workspace => !!w) };
}

/** `perKind`: how many elements of each kind get_element and get_lineage are asked for. */
export async function agentCalls(reader: AgentReader, { perKind }: { perKind: number }): Promise<AgentCall[]> {
  const out: AgentCall[] = [];
  const call = async (tool: string, input: Record<string, unknown>) => {
    const answer = await runAgentTool(tool, input, reader);
    out.push({ tool, input, answer });
    return answer;
  };
  await call("list_workspaces", {});
  await call("get_modeling_guide", { topic: "review" });
  for (const w of reader.workspaces) {
    for (const state of ["live", ...(await reader.store.baselines.list(w.id)).map((b) => b.id)]) {
      const at = { workspace_id: w.id, state };
      await call("get_model_overview", at);
      await call("get_model_checks", at);
      await call("get_model_export", at);
      for (const section of ["dictionaries", "entities", "sources", "cube"]) await call("get_model_export", { ...at, sections: [section] });
      const seen = new Map<string, { id: string }[]>();
      for (const query of ["e", "customer", "order", "a"]) {
        const found = await call("find_elements", { ...at, query, limit: 200 });
        if (found.ok) for (const e of (found.value as { elements: { id: string; kind: string }[] }).elements) if (!seen.get(e.kind)?.some((x) => x.id === e.id)) seen.set(e.kind, [...(seen.get(e.kind) ?? []), e]);
      }
      for (const [kind, elements] of seen)
        for (const { id } of elements.slice(0, perKind)) {
          await call("get_element", { ...at, element_id: id });
          await call("get_lineage", { ...at, element_id: id });
          await call("get_lineage", { ...at, element_id: id, direction: "upstream", depth: 1 });
          if (kind === "source_system") await call("get_model_export", { ...at, source_system_id: id });
          if (kind === "concept") await call("get_model_export", { ...at, concept_id: id });
        }
    }
  }
  return out;
}
