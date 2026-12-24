// The project home's model checks (slice 20, PRD items 1–2, B1, F; Łukasz's step 2 decisions): the entities on the
// project's canvases are the scope (Q1); each line opens the project's canvas that shows most of the entities it names
// (slice 47, D-98: ties to the earlier one in the project's order), else the project's first canvas, at the line's object
// (`?entity=`, `?row=`, `?rel=`, `?map=`, `?ext=`), which the canvas shows by its one show function. The page renders 20 lines per group; "Show all" reads the
// rest through `projectChecksAction`, which computes the same here. Server only.

import { bestCanvas } from "@/domain/canvas/show";
import { moduleHomeData } from "@/compose";
import type { Uuid } from "@/domain/ids";
import { lineOf, modelChecks, projectScope, type CheckFix, type CheckGroup, type CheckInput, type CheckRef, type ModelChecks } from "@/domain/model/checks";
import type { ModelLookup } from "@/domain/model/requirements";
import { buildRequirementIndex } from "@/domain/model/requirement-index";
import { unfinished, type UnfinishedKind } from "@/domain/model/unfinished";
import type { CanvasItem, Workspace, WorkspaceModel } from "@/domain/types";
import { canvasHref } from "./paths";

/** How many lines of a group the home renders before "Show all" (D-35). */
export const HOME_LINES = 20;

export interface HomeCheckLine {
  name: string;
  detail: string;
  href: string;
  /** "{t}:{id}" of what it opens, for tests. */
  open: string;
  /** Slice 63: its button («Rename to …», «Mark as business key»), drawn for those who may edit. */
  fix?: CheckFix;
}

export interface HomeCheckGroup {
  id: string;
  title: string;
  hint: string;
  high: boolean;
  module?: string;
  count: number;
  lines: HomeCheckLine[];
}

export interface HomeChecks {
  count: number;
  high: boolean;
  topics: string[];
  allWell: string[];
  groups: HomeCheckGroup[];
}

/** One kind of "Not finished yet" (slice 66): no severity; since slice 67 a button on the primary keys that may be empty. */
export interface HomeUnfinishedKind {
  id: string;
  title: string;
  module?: string;
  count: number;
  lines: HomeCheckLine[];
  /** Slice 67: every line's row with the version shown («Turn off for all»); only for those who may edit. */
  turnOff?: { id: Uuid; version: number }[];
}

export interface HomeUnfinished {
  count: number;
  kinds: HomeUnfinishedKind[];
}

/** Where the home's lines open: the project's canvases in their order, the cards on them, the person's hidden tabs. */
export interface HomeWhere {
  workspaceId: Uuid;
  projectId: Uuid;
  canvasIds: readonly Uuid[];
  items: readonly CanvasItem[];
  hidden?: readonly Uuid[];
}

/** The address part of what a line opens. */
export function arrivalQuery(r: CheckRef): string {
  if (r.t === "entity") return `entity=${r.id}`;
  if (r.t === "attribute") return `row=${r.id}`;
  if (r.t === "relationship") return `rel=${r.id}`;
  if (r.t === "map") return `map=${r.id}`;
  return `ext=${encodeURIComponent(`${r.kind}:${r.id}`)}`;
}

const openOf = (r: CheckRef) => (r.t === "ext" ? `ext:${r.kind}:${r.id}` : `${r.t}:${r.id}`);

/** The address a line opens: its object on the canvas chosen for the entities it names. */
function opener(where: HomeWhere): (item: { go: CheckRef; entities: readonly Uuid[] }) => { open: string; href: string } {
  // slice 47 (D-98): the project's canvas that shows most of the line's entities, ties to the earlier one in the
  // project's order (was: the first showing its first entity); none shows any: the project's first canvas
  const canvasesOf: Record<Uuid, Uuid[]> = {};
  const inProject = new Set(where.canvasIds);
  for (const i of where.items) if (i.deleted_at === null && i.entity_id && inProject.has(i.canvas_id)) (canvasesOf[i.entity_id] ??= []).push(i.canvas_id);
  // slice 64 (H3): a canvas hidden from the person's tabs is chosen last
  const hidden = new Set(where.hidden ?? []);
  const ranked = where.canvasIds.map((id, rank) => (hidden.has(id) ? { id, rank, hidden: true } : { id, rank }));
  const canvasOf = (entities: readonly Uuid[]): Uuid => bestCanvas(entities, canvasesOf, ranked, null) ?? where.canvasIds[0]!;
  return (item) => ({ open: openOf(item.go), href: `${canvasHref(where.workspaceId, where.projectId, canvasOf(item.entities))}?${arrivalQuery(item.go)}` });
}

/** The home's checks, every group's first `limit` lines with their words and addresses (`Infinity`: all). */
export function homeChecks(checks: ModelChecks, where: HomeWhere, limit = HOME_LINES, only?: string): HomeChecks {
  const opens = opener(where);
  const group = (g: CheckGroup): HomeCheckGroup => ({
    id: g.id,
    title: g.title,
    hint: g.hint,
    high: g.high,
    ...(g.module ? { module: g.module } : {}),
    count: g.items.length,
    lines: g.items.slice(0, limit).map((item) => {
      const line = lineOf(item);
      return {
        name: line.name,
        detail: line.detail,
        ...opens(item),
        ...(line.fix ? { fix: line.fix } : {}),
      };
    }),
  });
  return { count: checks.count, high: checks.high, topics: checks.topics, allWell: checks.allWell, groups: checks.groups.filter((g) => !only || g.id === only).map(group) };
}

/** The home's "Not finished yet" (slice 66, D-T4), every kind's first `limit` lines, as `homeChecks`. */
export function homeUnfinished(kinds: readonly UnfinishedKind[], where: HomeWhere, limit = HOME_LINES, only?: string, editable = false): HomeUnfinished {
  const opens = opener(where);
  const rowsOf = (k: UnfinishedKind) => k.items.flatMap((i) => (i.fix ? [i.fix] : []));
  return {
    count: kinds.reduce((n, k) => n + k.items.length, 0),
    kinds: kinds.filter((k) => !only || k.id === only).map((k) => ({
      id: k.id,
      title: k.title,
      ...(k.module ? { module: k.module } : {}),
      count: k.items.length,
      lines: k.items.slice(0, limit).map((item) => ({ ...item.text(), ...opens(item) })),
      ...(editable && rowsOf(k).length ? { turnOff: rowsOf(k) } : {}),
    })),
  };
}

/** The module's rows and the requirement index's lookup, when the page has them already. */
type HomeRead = { data: Awaited<ReturnType<typeof moduleHomeData>>; lookup: ModelLookup };

/** What a project's checks and its "Not finished yet" are read from. */
async function projectInput(workspace: Pick<Workspace, "id" | "infocube">, model: WorkspaceModel, items: readonly CanvasItem[], canvasIds: readonly Uuid[], home?: HomeRead): Promise<{ data: HomeRead["data"]; input: CheckInput }> {
  const data = home?.data ?? (await moduleHomeData(workspace, model));
  const lookup = home?.lookup ?? buildRequirementIndex([], [], model, data.feeds).lookup;
  return { data, input: { model, lookup, scope: projectScope(items, canvasIds) } };
}

/** What a project's scope still lacks (slice 66): on the home only, never on a canvas page. */
export async function projectUnfinished(workspace: Pick<Workspace, "id" | "infocube">, model: WorkspaceModel, items: readonly CanvasItem[], canvasIds: readonly Uuid[], home?: HomeRead): Promise<UnfinishedKind[]> {
  const { data, input } = await projectInput(workspace, model, items, canvasIds, home);
  return unfinished(input, data.unfinished(input));
}

/**
 * The checks of a project's scope. `home`: the page's one read of the module's rows (`moduleHomeData`) and its requirement
 * index's lookup, so nothing is read or built twice; without them (the read action) both are made here.
 */
export async function projectModelChecks(
  workspace: Pick<Workspace, "id" | "infocube">,
  model: WorkspaceModel,
  items: readonly CanvasItem[],
  canvasIds: readonly Uuid[],
  home?: HomeRead,
): Promise<ModelChecks> {
  const { data, input } = await projectInput(workspace, model, items, canvasIds, home);
  return modelChecks(input, data.checks(input));
}

/** Slice 63: how many names break the workspace's naming rules over the whole model (the conventions box's sentence). */
export async function namingBrokenCount(workspace: Pick<Workspace, "id" | "infocube">, model: WorkspaceModel, lookup: ModelLookup): Promise<number> {
  const data = await moduleHomeData(workspace, model);
  const input = { model, lookup, scope: null };
  return modelChecks(input, data.checks(input)).groups.find((g) => g.id === "names")?.items.length ?? 0;
}
