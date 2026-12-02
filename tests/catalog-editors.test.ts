// The catalog editors' write (slice 44, S44-03; step 1's Q5): who may change them, the licence, the members, the
// version the dialog opened with, the writes (a new row per grant, a soft delete per removal), the workspace whose log
// takes the change events, and that it is never an undo step.

import { describe, expect, it } from "vitest";
import { UNDO_TABLES } from "@/compose";
import { shownSettings } from "@/compose/organization-settings";
import type { CommandResult } from "@/domain/changes";
import { isUndoable } from "@/domain/commands/undo";
import { makeCtx, T0 } from "@/domain/__fixtures__/domain";
import { EDITOR_TEXTS, eventWorkspaceOf, liveEditors, setCatalogEditors, type EditorsInput, type EditorsState } from "@/modules/infocatalog/domain/editors";
import type { CatalogEditor } from "@/modules/infocatalog/domain/types";

const ORG = "01900000-0000-7000-8000-000000004400";
const WS = "01900000-0000-7000-8000-000000004410";
const LUKASZ = "01900000-0000-7000-8000-000000004401";
const ANNA = "01900000-0000-7000-8000-000000004402";
const PIOTR = "01900000-0000-7000-8000-000000004403";
const GONE = "01900000-0000-7000-8000-000000004404";

const row = (n: number, userId: string, over: Partial<CatalogEditor> = {}): CatalogEditor => ({
  id: `01900000-0000-7000-8000-00000000450${n}`,
  organization_id: ORG,
  user_id: userId,
  version: 1,
  created_at: T0,
  created_by: LUKASZ,
  updated_at: T0,
  updated_by: LUKASZ,
  deleted_at: null,
  ...over,
});

const state = (over: Partial<EditorsState> = {}): EditorsState => ({
  organization: { id: ORG, name: "InfoMate" },
  actorRole: "owner",
  licensed: true,
  members: new Set([LUKASZ, ANNA, PIOTR]),
  rows: [],
  eventWorkspaceId: WS,
  nameOf: (id) => (id === LUKASZ ? "Łukasz" : "Someone"),
  timeOf: (iso) => iso,
  ...over,
});
const known = (rows: readonly CatalogEditor[]) => rows.filter((r) => r.deleted_at === null).map((r) => ({ id: r.id, version: r.version }));
const input = (editors: string[], rows: readonly CatalogEditor[] = []): EditorsInput => ({ organizationId: ORG, editors, known: known(rows) });
const refusal = (r: CommandResult<unknown>) => (r.ok ? null : { code: r.error.code, message: r.error.message });

describe("who may change the catalog editors", () => {
  it("lets the organization's owners and admins, never a member or a non-member", () => {
    for (const actorRole of ["owner", "admin"] as const) expect(setCatalogEditors(makeCtx(), state({ actorRole }), input([PIOTR])).ok, actorRole).toBe(true);
    for (const actorRole of ["member", null] as const) {
      expect(refusal(setCatalogEditors(makeCtx(), state({ actorRole }), input([PIOTR])))).toEqual({ code: "forbidden", message: "Only the owners and admins of InfoMate change its settings." });
    }
  });

  it("needs the licence, a workspace for the change events, and the organization asked for", () => {
    expect(refusal(setCatalogEditors(makeCtx(), state({ licensed: false }), input([PIOTR])))).toEqual({ code: "forbidden", message: "InfoMate has no InfoCatalog licence." });
    expect(refusal(setCatalogEditors(makeCtx(), state({ eventWorkspaceId: null }), input([PIOTR])))).toEqual({ code: "invalid", message: EDITOR_TEXTS.noWorkspace });
    expect(refusal(setCatalogEditors(makeCtx(), state(), { ...input([PIOTR]), organizationId: WS }))?.code).toBe("not_found");
  });
});

describe("the writes", () => {
  it("grants with a new row each, filed in the workspace's log; the toast names the organization", () => {
    const ctx = makeCtx();
    const r = setCatalogEditors(ctx, state(), input([PIOTR, ANNA]));
    if (!r.ok) throw new Error(r.error.message);
    expect(r.writeSet.writes.map((w) => [w.kind, w.table, ((w as { row: CatalogEditor }).row).user_id])).toEqual([
      ["insert", "catalog_editor", PIOTR],
      ["insert", "catalog_editor", ANNA],
    ]);
    expect(r.writeSet.writes.every((w) => ((w as { row: CatalogEditor }).row).organization_id === ORG && ((w as { row: CatalogEditor }).row).created_by === ctx.actorId)).toBe(true);
    expect(r.writeSet.events.map((e) => [e.workspace_id, e.object_type, e.operation, e.user_id])).toEqual([
      [WS, "catalog_editor", "create", ctx.actorId],
      [WS, "catalog_editor", "create", ctx.actorId],
    ]);
    expect(r.value.toast).toBe("Saved the organization settings of InfoMate.");
  });

  it("takes the right away by a soft delete (who and when kept), and grants again with a new row", () => {
    const rows = [row(1, PIOTR), row(2, ANNA, { deleted_at: T0 })];
    const ctx = makeCtx();
    const r = setCatalogEditors(ctx, state({ rows }), input([ANNA], rows));
    if (!r.ok) throw new Error(r.error.message);
    const [taken, granted] = r.writeSet.writes;
    expect([taken!.kind, ((taken as { row: CatalogEditor }).row).id, ((taken as { row: CatalogEditor }).row).deleted_at, ((taken as { row: CatalogEditor }).row).updated_by]).toEqual(["update", rows[0]!.id, ctx.now, ctx.actorId]);
    expect([granted!.kind, ((granted as { row: CatalogEditor }).row).user_id]).toEqual(["insert", ANNA]);
    expect(r.writeSet.events.map((e) => e.operation)).toEqual(["delete", "create"]);
  });

  it("says nothing changed, and refuses a ticked person who is no longer a member", () => {
    const rows = [row(1, PIOTR)];
    expect(refusal(setCatalogEditors(makeCtx(), state({ rows }), input([PIOTR], rows)))).toEqual({ code: "invalid", message: "Nothing to change." });
    expect(refusal(setCatalogEditors(makeCtx(), state(), input([GONE])))).toEqual({ code: "invalid", message: "A person you ticked is no longer a member of InfoMate. Reopen to see who is." });
  });

  it("leaves a departed person's row as it is: it gives nothing, and the dialog never shows it", () => {
    const rows = [row(1, GONE), row(2, PIOTR)];
    expect(liveEditors(rows, state().members).map((r) => r.user_id)).toEqual([PIOTR]);
    const r = setCatalogEditors(makeCtx(), state({ rows }), input([], rows));
    if (!r.ok) throw new Error(r.error.message);
    expect(r.writeSet.writes.map((w) => ((w as { row: CatalogEditor }).row).user_id)).toEqual([PIOTR]);
  });

  it("refuses a list changed since the dialog opened, with who and when", () => {
    const rows = [row(1, PIOTR, { version: 2, updated_at: "2026-12-02T18:00:00.000Z" })];
    const stale = { organizationId: ORG, editors: [PIOTR, ANNA], known: [{ id: rows[0]!.id, version: 1 }] };
    expect(refusal(setCatalogEditors(makeCtx(), state({ rows }), stale))).toEqual({ code: "stale_version", message: "Łukasz changed the catalog editors at 2026-12-02T18:00:00.000Z. Reopen to see them." });
    // a row granted meanwhile, which the dialog did not know
    expect(refusal(setCatalogEditors(makeCtx(), state({ rows }), input([ANNA])))?.code).toBe("stale_version");
  });

  it("is never an undo step", () => {
    const r = setCatalogEditors(makeCtx(), state(), input([PIOTR]));
    if (!r.ok) throw new Error(r.error.message);
    expect(UNDO_TABLES.outside.has("catalog_editor")).toBe(true);
    expect(isUndoable(r.writeSet.events, UNDO_TABLES)).toBe(false);
  });
});

describe("the workspace whose log takes the change events", () => {
  const ws = (id: string, name: string, over: { organization_id?: string; archived_at?: string | null; deleted_at?: string | null } = {}) => ({ id, name, organization_id: ORG, archived_at: null, deleted_at: null, ...over });
  const A = "01900000-0000-7000-8000-000000004411";
  const B = "01900000-0000-7000-8000-000000004412";
  const OTHER = "01900000-0000-7000-8000-000000004413";

  it("is the page's when it is the person's, live and not archived; else their first such one by name", () => {
    const mine = [ws(A, "Retail"), ws(B, "Bank", { archived_at: T0 }), ws(WS, "Analytics"), ws(OTHER, "Elsewhere", { organization_id: WS })];
    expect(eventWorkspaceOf(A, ORG, mine)).toBe(A);
    expect(eventWorkspaceOf(B, ORG, mine)).toBe(WS);
    expect(eventWorkspaceOf(OTHER, ORG, mine)).toBe(WS);
    expect(eventWorkspaceOf(null, ORG, mine)).toBe(WS);
    expect(eventWorkspaceOf(A, ORG, [ws(B, "Bank", { archived_at: T0 })])).toBeNull();
  });
});

describe("who sees 'Organization settings…' (ORGANIZATION_SETTINGS)", () => {
  const licence = (module: "infocatalog" | "infocube", deleted: string | null = null) => ({ id: "l", organization_id: ORG, module, version: 1, created_at: T0, created_by: LUKASZ, updated_at: T0, updated_by: LUKASZ, deleted_at: deleted });

  it("shows InfoCatalog's section to owners and admins while the organization holds the licence", () => {
    for (const role of ["owner", "admin"] as const) expect(shownSettings(role, [licence("infocatalog")]), role).toEqual(["catalog-editors"]);
    for (const role of ["member", null] as const) expect(shownSettings(role, [licence("infocatalog")])).toEqual([]);
    expect(shownSettings("owner", [])).toEqual([]);
    expect(shownSettings("owner", [licence("infocube")])).toEqual([]);
    expect(shownSettings("owner", [licence("infocatalog", T0)])).toEqual([]);
  });
});
