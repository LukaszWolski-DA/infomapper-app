// Slice 65, step 3a: the agents' switches and tokens on both adapters. One scenario, the same clock and ids: the same
// answers, the same rows read back, the same change events. On Postgres also the call log, which is a table there only
// (`INFOMAPPER_CONTRACT_DB`; CI's container), the constraints, and what a copy of an organization does with them.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { STORE_SCHEMA } from "@/compose/tables";
import { AGENT_READ_ENV } from "@/data/agent-read";
import { agentCallsFile } from "@/data/local/agent-access";
import type { DevDb } from "@/data/local/schema";
import { SEED_IDS } from "@/data/local/seed";
import { createLocalDataStore } from "@/data/local/store";
import type { DataStore } from "@/data/ports";
import { pgClientConfig } from "@/data/postgres/config";
import { readOrganization, replaceOrganization } from "@/data/postgres/load";
import { getPool } from "@/data/postgres/pool";
import { createPostgresDataStore } from "@/data/postgres/store";
import type { AgentCall } from "@/domain/agent/access";
import type { CommandContext, CommandResult, WriteSet } from "@/domain/changes";
import { createAccessToken, revokeAccessToken, setAgentRead } from "@/domain/commands/agent-access";
import type { WorkspaceAccess } from "@/domain/permissions";
import { contractClock, contractRows, ownDatabase, preparePostgres, spreadAll } from "./shared";

const CONTRACT_DB = process.env.INFOMAPPER_CONTRACT_DB;
const [WS, OTHER, LUKASZ] = [SEED_IDS.wsRetailDwh, SEED_IDS.wsBankX, SEED_IDS.userLukasz];
const HASH = (n: number) => String(n).repeat(64);
const db = spreadAll(contractRows());

const ok = <T>(r: CommandResult<T>): { value: T; writeSet: WriteSet } => {
  if (!r.ok) throw new Error(r.error.message);
  return r;
};
const accessOf = async (store: DataStore, id: string): Promise<WorkspaceAccess> => ({ workspace: (await store.workspaces.get(id))!, member: await store.workspaces.getMember(id, LUKASZ) });
const CALL = (token: string | null, at: string): AgentCall => ({ id: "01a1d000-0000-7000-8000-0000000000aa", access_token_id: token, user_id: LUKASZ, tool: "list_workspaces", workspace_id: null, occurred_at: at });

async function scenario(store: DataStore, ctxOf: (actorId: string) => CommandContext) {
  const seen: Record<string, unknown> = {};
  const apply = async (name: string, writeSet: WriteSet) => (seen[name] = await store.apply(writeSet).then((r) => (r.ok ? "ok" : r.error.code)));
  const a = store.agentAccess;

  seen["switch: off by default"] = await a.switchOf(WS);
  await apply("switch: on", ok(setAgentRead(ctxOf(LUKASZ), await accessOf(store, WS), null, { on: true })).writeSet);
  seen["switch: read"] = await a.switchOf(WS);
  // a second live row for the workspace, as two people at once would write
  await apply("switch: on twice", ok(setAgentRead(ctxOf(LUKASZ), await accessOf(store, WS), null, { on: true })).writeSet);
  await apply("switch: off", ok(setAgentRead(ctxOf(LUKASZ), await accessOf(store, WS), await a.switchOf(WS), { on: false })).writeSet);
  seen["switch: read off"] = await a.switchOf(WS);
  await apply("switch: on again", ok(setAgentRead(ctxOf(LUKASZ), await accessOf(store, WS), null, { on: true })).writeSet);

  const make = async (n: number, workspaceIds: string[], days?: number, name = `Token ${n}`) =>
    ok(createAccessToken(ctxOf(LUKASZ), await Promise.all(workspaceIds.map((id) => accessOf(store, id))), (await a.tokensOfUser(LUKASZ)).map((t) => t.token), { name, workspaceIds, tokenHash: HASH(n), ...(days ? { days } : {}) }));
  const first = await make(1, [WS, OTHER]);
  await apply("token: made", first.writeSet);
  await apply("token: a second", (await make(2, [WS], 90)).writeSet);
  await apply("token: the same hash", (await make(1, [WS], undefined, "Another name")).writeSet);
  // step 3b: for the help's example alone, no workspace and no change event
  await apply("token: for the example alone", (await make(3, [])).writeSet);
  const sorted = async (hash: string) => {
    const r = await a.tokenByHash(hash);
    return r && { ...r, workspaceIds: [...r.workspaceIds].sort() };
  };
  seen["token: by hash"] = await sorted(HASH(1));
  seen["token: unknown hash"] = await a.tokenByHash(HASH(9));
  seen["token: of the person"] = (await a.tokensOfUser(LUKASZ)).map((t) => t.token.name);
  seen["token: of a workspace"] = [(await a.tokensOfWorkspace(WS)).map((t) => t.token.name).sort(), (await a.tokensOfWorkspace(OTHER)).map((t) => t.token.name)];
  seen["token: of another"] = await a.tokensOfUser(SEED_IDS.userAnna);

  const tokenId = first.value.tokenId;
  const read = (await a.tokenByHash(HASH(1)))!;
  await a.used(tokenId, "2026-12-23T10:00:00.000Z");
  await a.used(tokenId, "2026-12-23T09:00:00.000Z");
  seen["token: last used, never back"] = (await a.tokenByHash(HASH(1)))!.token.last_used_at;
  // the token was used since it was read: the write is stale, and right again on fresh rows
  await apply("token: revoked on old rows", ok(revokeAccessToken(ctxOf(LUKASZ), read)).writeSet);
  await apply("token: revoked", ok(revokeAccessToken(ctxOf(LUKASZ), await a.tokenByHash(HASH(1)))).writeSet);
  seen["token: after"] = await sorted(HASH(1));
  await a.logCall(CALL(tokenId, "2026-12-23T10:00:00.000Z"));
  // step 3b: a workspace's newest calls, never another's and never one that named no workspace
  for (const [i, workspace] of [WS, OTHER, WS, WS].entries())
    await a.logCall({ ...CALL(tokenId, `2026-12-23T10:0${i + 1}:00.000Z`), id: `01a1d000-0000-7000-8000-0000000000b${i}`, workspace_id: workspace });
  seen["calls: the last two"] = await a.lastCalls(WS, 2);
  // slice 70: a call of the chat, which has no token
  await a.logCall({ ...CALL(null, "2026-12-23T10:09:00.000Z"), id: "01a1d000-0000-7000-8000-0000000000c0", tool: "get_element", workspace_id: WS });
  seen["calls: the chat's"] = await a.lastCalls(WS, 1);
  seen["calls: all of the other"] = await a.lastCalls(OTHER, 5);

  for (const ws of [WS, OTHER])
    seen[`events ${ws}`] = (await store.changeEvents.list(ws))
      .filter((e) => ["agent_read_workspace", "access_token", "access_token_workspace"].includes(e.object_type))
      .map((e) => [e.object_type, e.operation, e.before_image, e.after_image]);
  return seen;
}

let dir = "";
let file = "";
let local: Record<string, unknown>;
beforeAll(async () => {
  vi.stubEnv(AGENT_READ_ENV, "on");
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "im-contract-agent-"));
  file = path.join(dir, "db.json");
  fs.writeFileSync(file, JSON.stringify(db));
  local = await scenario(createLocalDataStore(file, STORE_SCHEMA), contractClock("01a1d000"));
}, 60_000);
afterAll(() => {
  vi.unstubAllEnvs();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe("the agents' access on the local adapter (slice 65)", () => {
  it("writes, reads and refuses as the rules say", () => {
    expect(local).toMatchObject({
      "switch: off by default": null,
      "switch: on": "ok",
      "switch: read": { workspace_id: WS, deleted_at: null },
      "switch: on twice": "conflict",
      "switch: off": "ok",
      "switch: read off": null,
      "switch: on again": "ok",
      "token: made": "ok",
      "token: a second": "ok",
      "token: the same hash": "conflict",
      "token: by hash": { token: { name: "Token 1", revoked_at: null, last_used_at: null }, workspaceIds: [WS, OTHER].sort() },
      "token: unknown hash": null,
      "token: for the example alone": "ok",
      "token: of the person": ["Token 1", "Token 2", "Token 3"],
      "token: of a workspace": [["Token 1", "Token 2"], ["Token 1"]],
      "token: of another": [],
      "token: last used, never back": "2026-12-23T10:00:00.000Z",
      "token: revoked on old rows": "stale_version",
      "token: revoked": "ok",
    });
    expect((local["token: after"] as { token: { revoked_at: string | null } }).token.revoked_at).not.toBeNull();
    expect(JSON.stringify(Object.entries(local).filter(([k]) => k.startsWith("events")))).not.toContain(HASH(1));
    expect(fs.readFileSync(agentCallsFile(file), "utf8").trim().split("\n")).toHaveLength(6);
    expect(local["calls: the chat's"]).toEqual([{ id: "01a1d000-0000-7000-8000-0000000000c0", access_token_id: null, user_id: LUKASZ, tool: "get_element", workspace_id: WS, occurred_at: "2026-12-23T10:09:00.000Z" }]);
    expect((local["calls: the last two"] as AgentCall[]).map((c) => c.occurred_at)).toEqual(["2026-12-23T10:04:00.000Z", "2026-12-23T10:03:00.000Z"]);
    expect(local["calls: all of the other"]).toHaveLength(1);
  });
});

describe.skipIf(!CONTRACT_DB)("the agents' access on Postgres (slice 65)", () => {
  let url = "";
  const withClient = async <T>(work: (client: Client) => Promise<T>): Promise<T> => {
    const client = new Client(pgClientConfig(url));
    await client.connect();
    try {
      return await work(client);
    } finally {
      await client.end();
    }
  };
  let pg: Record<string, unknown>;
  beforeAll(async () => {
    url = await ownDatabase(CONTRACT_DB!, "agent");
    await preparePostgres(url, db as DevDb);
    process.env.INFOMAPPER_DATABASE_URL = url;
    pg = await scenario(createPostgresDataStore(STORE_SCHEMA), contractClock("01a1d000"));
  }, 120_000);
  afterAll(() => getPool().end());

  it("gives the local adapter's answers, rows and change events", () => {
    expect(Object.keys(pg)).toEqual(Object.keys(local));
    for (const key of Object.keys(local)) expect(pg[key], key).toEqual(local[key]);
  });

  it("logs a call as a row of who, tool, workspace and time", async () => {
    const { rows } = await withClient((c) => c.query("select * from agent_call order by occurred_at"));
    expect(rows).toHaveLength(6);
    expect(rows[0]).toMatchObject({ tool: "list_workspaces", user_id: LUKASZ, workspace_id: null });
  });

  it("has Row Level Security on every new table", async () => {
    const { rows } = await withClient((c) => c.query("select relname, relrowsecurity from pg_class where relname = any($1) order by 1", [["access_token", "access_token_workspace", "agent_call", "agent_read_workspace"]]));
    expect(rows.map((r) => [r.relname, r.relrowsecurity])).toEqual([["access_token", true], ["access_token_workspace", true], ["agent_call", true], ["agent_read_workspace", true]]);
  });

  it("leaves switches and tokens out of a backup; a restore closes the organization's workspaces to agents", async () => {
    const org = SEED_IDS.orgInfoMate;
    await withClient(async (c) => {
      const backup = await readOrganization(c, STORE_SCHEMA, org);
      for (const t of ["agent_read_workspace", "access_token", "access_token_workspace", "agent_call"]) expect(backup).not.toHaveProperty(t);
      expect(JSON.stringify(backup)).not.toContain(HASH(1));
      const { removed } = await replaceOrganization(c, STORE_SCHEMA, org, backup);
      expect(removed).toMatchObject({ agent_read_workspace: 2, access_token_workspace: 3 });
    });
    const a = createPostgresDataStore(STORE_SCHEMA).agentAccess;
    expect(await a.switchOf(WS)).toBeNull();
    expect((await a.tokenByHash(HASH(2)))!.workspaceIds).toEqual([]);
  }, 60_000);
});
