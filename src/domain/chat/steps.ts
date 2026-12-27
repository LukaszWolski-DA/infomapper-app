// The agent's steps in words (slice 70): what one read of the model was, for the person. Pure.

import { CHAT_TEXTS } from "./words";
import type { SubjectElement } from "./subject";
import type { ToolCall } from "./provider";

/** The elements of this conversation by id: what the tools answered and what the subjects held. */
export type KnownElements = ReadonlyMap<string, SubjectElement>;

const T = CHAT_TEXTS.steps;

export function stepText({ name, input }: ToolCall, known: KnownElements): string {
  const text = (key: string) => (typeof input[key] === "string" ? (input[key] as string) : undefined);
  const named = (key: string) => known.get(text(key)?.toLowerCase() ?? "")?.name;
  switch (name) {
    case "get_model_overview":
      return T.overview;
    case "find_elements":
      return T.search(text("query") ?? "");
    case "get_element":
      return T.read(named("element_id") ?? T.element);
    case "get_lineage":
      return T.lineage(named("element_id") ?? T.element);
    case "get_model_checks":
      return T.checks;
    case "get_modeling_guide":
      return T.rules((text("topic") ?? "core").replaceAll("_", " "));
    case "get_model_export": {
      const sections = Array.isArray(input.sections) ? input.sections.map((s) => String(s).replaceAll("_", " ")).join(", ") : "";
      return T.read([sections, named("source_system_id") ?? named("concept_id") ?? ""].filter(Boolean).join(", ") || T.model);
    }
    default:
      return T.read(T.model);
  }
}
