import { describe, expect, it } from "vitest";
import { access, archived, ids, makeCtx, NOW, T0 } from "../__fixtures__/domain";
import { lastUsedDue, tokenLive, tokenWorkspaces, type AccessToken, type TokenWorkspace } from "../agent/access";
import { createAccessToken, revokeAccessToken, setAgentRead, TOKEN_NAME_TAKEN, TOKEN_REVOKED_ALREADY } from "./agent-access";

const HASH = "ab".repeat(32);
const OTHER = "01900000-0000-7000-8000-000000000011";
const input = { name: " Claude Desktop ", workspaceIds: [ids.ws], tokenHash: HASH };
const made = (patch: object = {}, accesses = [access("reader")], own: AccessToken[] = []) => createAccessToken(makeCtx(), accesses, own, { ...input, ...patch });
const ok = <T extends { ok: boolean }>(r: T) => {
  if (!r.ok) throw new Error(JSON.stringify(r));
  return r as Extract<T, { ok: true }>;
};
const tokenOf = (patch: Partial<AccessToken> = {}): AccessToken => ({ id: OTHER, user_id: ids.actor, name: "T", token_hash: HASH, created_at: T0, expires_at: "2026-10-31T08:00:00.000Z", revoked_at: null, last_used_at: null, ...patch });

describe("the workspace's switch (slice 65)", () => {
  it("is turned on and off by owners and admins, each a write of its own table with its change event", () => {
    const on = ok(setAgentRead(makeCtx(), access("admin"), null, { on: true }));
    expect(on.writeSet.writes).toMatchObject([{ kind: "insert", table: "agent_read_workspace", row: { workspace_id: ids.ws, version: 1, deleted_at: null } }]);
    expect(on.writeSet.events).toHaveLength(1);
    const row = (on.writeSet.writes[0] as unknown as { row: never }).row;
    const off = ok(setAgentRead(makeCtx(), access("owner"), row, { on: false }));
    expect(off.writeSet.writes).toMatchObject([{ kind: "update", table: "agent_read_workspace", row: { deleted_at: NOW, version: 2 } }]);
    expect(setAgentRead(makeCtx(), access("owner"), row, { on: true })).toMatchObject({ ok: false, error: { code: "invalid" } });
  });

  it("is refused to everyone else", () => {
    for (const role of ["modeler", "reviewer", "reader", null] as const) expect(setAgentRead(makeCtx(), access(role), null, { on: true })).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });

  // step 3b (AD-52): stopping agents is never stopped by the archive; letting them in is
  it("is turned off in an archived workspace too, by the same roles, and never on there", () => {
    const row = (ok(setAgentRead(makeCtx(), access("owner"), null, { on: true })).writeSet.writes[0] as unknown as { row: never }).row;
    for (const role of ["owner", "admin"] as const) {
      expect(ok(setAgentRead(makeCtx(), access(role, archived), row, { on: false })).writeSet.writes).toMatchObject([{ kind: "update", row: { deleted_at: NOW } }]);
      expect(setAgentRead(makeCtx(), access(role, archived), null, { on: true })).toMatchObject({ ok: false, error: { code: "archived" } });
    }
    for (const role of ["modeler", "reviewer", "reader", null] as const) expect(setAgentRead(makeCtx(), access(role), row, { on: false })).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });
});

describe("making a token (slice 65)", () => {
  it("works 30 days, or 90, and no other number", () => {
    expect(ok(made()).value).toMatchObject({ name: "Claude Desktop", expiresAt: "2026-11-01T12:00:00.000Z" });
    expect(ok(made({ days: 90 })).value.expiresAt).toBe("2026-12-31T12:00:00.000Z");
    expect(made({ days: 365 })).toMatchObject({ ok: false, error: { message: "Choose 30 or 90 days." } });
  });

  it("is for workspaces the person is a member of, an archived one too, once each", () => {
    expect(ok(made({ workspaceIds: [ids.ws, ids.ws] }, [access("reader", archived)])).writeSet.writes).toHaveLength(2);
    expect(made({}, [access(null)])).toMatchObject({ ok: false, error: { code: "forbidden" } });
    expect(made({ workspaceIds: [OTHER] })).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(made({ name: " " })).toMatchObject({ ok: false, error: { message: "Give the token a name." } });
    expect(made({ tokenHash: "the token itself" })).toMatchObject({ ok: false });
  });

  // step 3b: every token reads the help's example, which is no row of this data
  it("is made without a workspace too, for the help's example alone, with no log to write into", () => {
    expect(ok(made({ workspaceIds: [] }, [])).writeSet).toMatchObject({ events: [], writes: [{ kind: "insert", table: "access_token" }] });
  });

  it("has a name no other working token of the person has, in any case", () => {
    const own = tokenOf({ name: "claude desktop" });
    expect(made({}, undefined, [own])).toMatchObject({ ok: false, error: { code: "conflict", message: TOKEN_NAME_TAKEN("Claude Desktop") } });
    for (const free of [tokenOf({ name: "Other" }), { ...own, revoked_at: T0 }, { ...own, expires_at: NOW }, { ...own, user_id: ids.someoneElse }]) expect(made({}, undefined, [free]).ok).toBe(true);
  });

  it("never writes the hash into the change log, and writes each workspace's log its own line", () => {
    const reader = access("reader", { id: OTHER });
    const other = { ...reader, member: { ...reader.member!, workspace_id: OTHER } };
    const { events } = ok(made({ workspaceIds: [ids.ws, OTHER] }, [access("reader"), other])).writeSet;
    expect(JSON.stringify(events)).not.toContain(HASH);
    expect(events.map((e) => [e.object_type, e.workspace_id])).toEqual([["access_token", ids.ws], ["access_token_workspace", ids.ws], ["access_token_workspace", OTHER]]);
  });
});

describe("revoking a token (slice 65)", () => {
  it("asks for no workspace: only that the token is the person's", () => {
    const r = ok(revokeAccessToken(makeCtx(), { token: tokenOf(), workspaceIds: [ids.ws] }));
    expect(r.writeSet.writes).toMatchObject([{ kind: "update", table: "access_token", row: { revoked_at: NOW } }]);
    expect(JSON.stringify(r.writeSet.events)).not.toContain(HASH);
    // a token whose workspaces' rows are gone is revoked too, with no log to write into
    expect(ok(revokeAccessToken(makeCtx(), { token: tokenOf(), workspaceIds: [] })).writeSet).toMatchObject({ events: [], writes: [{ table: "access_token" }] });
  });

  it("refuses another person's token as one that does not exist, and a second time", () => {
    expect(revokeAccessToken(makeCtx(), { token: tokenOf({ user_id: ids.someoneElse }), workspaceIds: [ids.ws] })).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(revokeAccessToken(makeCtx(), null)).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(revokeAccessToken(makeCtx(), { token: tokenOf({ revoked_at: T0 }), workspaceIds: [ids.ws] })).toMatchObject({ ok: false, error: { message: TOKEN_REVOKED_ALREADY } });
  });
});

describe("what a token reads now (slice 65)", () => {
  const w = (patch: Partial<TokenWorkspace> = {}): TokenWorkspace => ({ workspace: access("reader").workspace, member: true, on: true, passwordChangedAt: null, ...patch });

  it("works until it expires or is revoked", () => {
    expect(tokenLive(tokenOf(), NOW)).toBe(true);
    expect(tokenLive(tokenOf({ expires_at: NOW }), NOW)).toBe(false);
    expect(tokenLive(tokenOf({ revoked_at: T0 }), NOW)).toBe(false);
  });

  it("reads a workspace while the person is a member and its switch is on", () => {
    expect(tokenWorkspaces(tokenOf(), [w()])).toHaveLength(1);
    expect(tokenWorkspaces(tokenOf(), [w({ member: false }), w({ on: false })])).toEqual([]);
  });

  it("is ended by a password of the organization newer than the token, for that organization only", () => {
    expect(tokenWorkspaces(tokenOf(), [w({ passwordChangedAt: NOW })])).toBeNull();
    expect(tokenWorkspaces(tokenOf(), [w({ passwordChangedAt: NOW }), w()])).toHaveLength(1);
    expect(tokenWorkspaces(tokenOf({ created_at: NOW }), [w({ passwordChangedAt: T0 })])).toHaveLength(1);
  });

  it("writes its last use every five minutes at most", () => {
    expect(lastUsedDue(tokenOf(), NOW)).toBe(true);
    expect(lastUsedDue(tokenOf({ last_used_at: "2026-10-02T11:56:00.000Z" }), NOW)).toBe(false);
    expect(lastUsedDue(tokenOf({ last_used_at: "2026-10-02T11:55:00.000Z" }), NOW)).toBe(true);
  });
});
