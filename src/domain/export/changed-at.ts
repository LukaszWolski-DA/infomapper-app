// Which change log entries move a live file's `state.changed_at` (slice 61, D-S1 as refined on 17 December 2026,
// acceptance §12): every change of what the file holds (the model, requirements, projects, canvas names and what lies on
// each canvas), never layout (a card's place, size, collapse or filter, a canvas's look, frames, tab order). The change
// log can tell them apart: each event has its operation and the row's images. Pure; the adapters' read (step 3) applies
// the same rule (on Postgres as SQL), and the contract suite checks both.

import type { ChangeEvent } from "../types";

/** Canvas tables whose membership the file holds (D-S2 (b)); everything else of theirs is layout. */
export const MEMBERSHIP_TABLES = ["project", "canvas", "canvas_item", "project_canvas"] as const;

/**
 * The workspace's columns the file's head holds; an update of any other (archiving, the catalog switch, the requirement
 * counter) changes nothing in the file.
 */
export const WORKSPACE_FIELDS = ["name", "client_name", "description", "doc_language", "dv2_mode", "four_eyes", "infocube", "infodoc", "naming_conventions"] as const;

/**
 * Whether an event moves `changed_at`. `modelTables`: the tables the file is built from (the model's, requirements and
 * their links, a module's while it is on).
 */
export function changedAtCounts(event: Pick<ChangeEvent, "object_type" | "operation" | "before_image" | "after_image">, modelTables: ReadonlySet<string>): boolean {
  const t = event.object_type;
  if (modelTables.has(t)) return true;
  const membership = event.operation !== "update";
  switch (t) {
    case "project":
      return true; // its name and description are all it has, both in the file
    case "workspace":
      return WORKSPACE_FIELDS.some((f) => event.before_image?.[f] !== event.after_image?.[f]);
    case "canvas":
      return membership || event.before_image?.name !== event.after_image?.name;
    case "canvas_item":
      return membership; // an update is a place, a size, a collapse, a filter, a frame or a names exception
    case "project_canvas":
      return event.operation === "create" || event.operation === "delete"; // an update is the tab order
    default:
      return false;
  }
}

/** The newest `occurred_at` of the events that count, or null (the local adapter's read; Postgres's is its SQL twin). */
export function latestChange(events: readonly Pick<ChangeEvent, "object_type" | "operation" | "before_image" | "after_image" | "occurred_at">[], modelTables: ReadonlySet<string>): string | null {
  let latest: string | null = null;
  for (const e of events) if (changedAtCounts(e, modelTables) && (latest === null || e.occurred_at > latest)) latest = e.occurred_at;
  return latest;
}
