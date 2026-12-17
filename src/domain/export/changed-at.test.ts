import { describe, expect, it } from "vitest";
import type { ChangeEvent } from "../types";
import { changedAtCounts, latestChange } from "./changed-at";

const MODEL = new Set(["entity", "attribute", "requirement", "cube_entity"]);
type E = Pick<ChangeEvent, "object_type" | "operation" | "before_image" | "after_image" | "occurred_at">;
const ev = (object_type: string, operation: ChangeEvent["operation"], before: object | null = null, after: object | null = null, occurred_at = "2026-12-17T10:00:00.000Z"): E => ({
  object_type,
  operation,
  before_image: before as ChangeEvent["before_image"],
  after_image: after as ChangeEvent["after_image"],
  occurred_at,
});

describe("changed_at (D-S1 as refined, acceptance §12)", () => {
  it("counts every change of the model's tables, deletes included", () => {
    for (const op of ["create", "update", "delete", "restore"] as const) expect(changedAtCounts(ev("entity", op), MODEL)).toBe(true);
    expect(changedAtCounts(ev("cube_entity", "update"), MODEL)).toBe(true);
  });

  it("counts projects always, and canvases, cards and project links as membership only", () => {
    expect(changedAtCounts(ev("project", "update", { name: "A" }, { name: "A", description: "x" }), MODEL)).toBe(true);
    expect(changedAtCounts(ev("canvas", "update", { name: "A", look: { grid: "dots" } }, { name: "A", look: { grid: "none" } }), MODEL)).toBe(false);
    expect(changedAtCounts(ev("canvas", "update", { name: "A" }, { name: "B" }), MODEL)).toBe(true);
    expect(changedAtCounts(ev("canvas", "delete"), MODEL)).toBe(true);
    expect(changedAtCounts(ev("canvas_item", "create"), MODEL)).toBe(true);
    expect(changedAtCounts(ev("canvas_item", "restore"), MODEL)).toBe(true);
    expect(changedAtCounts(ev("canvas_item", "update", { x: 1 }, { x: 2 }), MODEL)).toBe(false);
    expect(changedAtCounts(ev("project_canvas", "create"), MODEL)).toBe(true);
    expect(changedAtCounts(ev("project_canvas", "delete"), MODEL)).toBe(true);
    expect(changedAtCounts(ev("project_canvas", "update", { sort_order: 0 }, { sort_order: 1 }), MODEL)).toBe(false);
  });

  it("counts the workspace's row only when a field of the head changes", () => {
    expect(changedAtCounts(ev("workspace", "update", { name: "A", archived_at: null }, { name: "B", archived_at: null }), MODEL)).toBe(true);
    expect(changedAtCounts(ev("workspace", "update", { naming_conventions: null }, { naming_conventions: "x" }), MODEL)).toBe(true);
    expect(changedAtCounts(ev("workspace", "update", { name: "A", archived_at: null }, { name: "A", archived_at: "2026-12-17T00:00:00.000Z" }), MODEL)).toBe(false);
    expect(changedAtCounts(ev("workspace", "update", { name: "A", catalog_shown: false, requirement_key_next: 3 }, { name: "A", catalog_shown: true, requirement_key_next: 4 }), MODEL)).toBe(false);
  });

  it("never counts what the file does not hold", () => {
    for (const t of ["frame", "note", "label", "label_link", "document_definition", "catalog_entry", "workspace_member"]) expect(changedAtCounts(ev(t, "create"), MODEL)).toBe(false);
  });

  it("takes the newest counting entry", () => {
    expect(
      latestChange(
        [ev("entity", "create", null, null, "2026-12-01T00:00:00.000Z"), ev("canvas_item", "update", { x: 1 }, { x: 2 }, "2026-12-09T00:00:00.000Z"), ev("attribute", "delete", null, null, "2026-12-05T00:00:00.000Z")],
        MODEL,
      ),
    ).toBe("2026-12-05T00:00:00.000Z");
    expect(latestChange([], MODEL)).toBeNull();
  });
});
