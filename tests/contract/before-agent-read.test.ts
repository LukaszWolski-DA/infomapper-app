// Slice 65, step 3a (Łukasz's first addition): with `INFOMAPPER_AGENT_READ` unset, today's code runs on a database that
// has not had `20261223120000_agent_read.sql`. In a database of its own on the contract server (CI's container), migrated
// with every file but that one, the suite runs:
// - every read of every port the pages use, for every workspace and person (`readEverything`), against the local adapter's;
// - an ordinary write with its undo step, read back;
// - loading, a backup and a restore of an organization (`pg:seed`, `pg:backup`, `pg:restore`).
// A statement that names a missing table fails in Postgres, so each of these passing shows it names none. The last test
// turns the variable on and sees exactly that failure: the database really is without the tables.
// It does not run the pages or the server actions themselves.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { STORE_SCHEMA } from "@/compose/tables";
import { AGENT_READ_ENV, AGENT_READ_OFF } from "@/data/agent-read";
import type { DevDb } from "@/data/local/schema";
import { SEED_IDS } from "@/data/local/seed";
import { createLocalDataStore } from "@/data/local/store";
import type { DataStore } from "@/data/ports";
import { pgClientConfig } from "@/data/postgres/config";
import { readOrganization, replaceOrganization } from "@/data/postgres/load";
import { getPool } from "@/data/postgres/pool";
import { createPostgresDataStore } from "@/data/postgres/store";
import { buildWriteSet, type Write } from "@/domain/changes";
import { setAgentRead } from "@/domain/commands/agent-access";
import { contractClock, contractRows, ownDatabase, preparePostgres, readEverything, spreadAll } from "./shared";

const CONTRACT_DB = process.env.INFOMAPPER_CONTRACT_DB;
// slice 70's migration changes one of slice 65's tables, so it is left out with it
const MIGRATIONS = ["20261223120000_agent_read.sql", "20261226120000_agent_chat_calls.sql"];
const NEW_TABLES = ["agent_read_workspace", "access_token", "access_token_workspace", "agent_call"];
const WS = SEED_IDS.wsRetailDwh;

describe.skipIf(!CONTRACT_DB)("a database without slice 65's migration, the variable unset", () => {
  const db = spreadAll(contractRows()) as DevDb;
  let dir = "";
  let url = "";
  let store: DataStore;
  let local: DataStore;

  beforeAll(async () => {
    vi.stubEnv(AGENT_READ_ENV, undefined);
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "im-contract-before65-"));
    fs.writeFileSync(path.join(dir, "db.json"), JSON.stringify(db));
    local = createLocalDataStore(path.join(dir, "db.json"), STORE_SCHEMA);
    url = await ownDatabase(CONTRACT_DB!, "before_agent");
    // the loader itself (`pg:seed`) works without the tables
    await preparePostgres(url, db, (f) => !MIGRATIONS.includes(f));
    process.env.INFOMAPPER_DATABASE_URL = url;
    store = createPostgresDataStore(STORE_SCHEMA);
  }, 120_000);
  afterAll(async () => {
    vi.unstubAllEnvs();
    await getPool().end();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("has none of the new tables", async () => {
    const { rows } = await getPool().query("select table_name from information_schema.tables where table_schema = 'public' and table_name = any($1)", [NEW_TABLES]);
    expect(rows).toEqual([]);
  });

  it("answers every read as the local adapter does", async () => {
    const [pg, file] = [await readEverything(store, db), await readEverything(local, db)];
    expect(Object.keys(pg).length).toBeGreaterThan(200);
    for (const key of Object.keys(file)) expect(pg[key], key).toEqual(file[key]);
  }, 120_000);

  it("takes an ordinary write with its undo step", async () => {
    const ctx = contractClock("01a1e000")(SEED_IDS.userLukasz);
    const entity = (await store.model.load(WS)).entities[0]!;
    const row = { ...entity, alias: "Before slice 65", version: entity.version + 1, updated_at: ctx.now, updated_by: ctx.actorId };
    const writeSet = buildWriteSet(ctx, WS, [{ kind: "update", table: "entity", before: entity, row } as Write]);
    expect(await store.apply(writeSet, { history: { userId: ctx.actorId, kind: "record", label: "Edit entity" } })).toEqual({ ok: true });
    expect((await store.model.load(WS)).entities.find((e) => e.id === entity.id)!.alias).toBe("Before slice 65");
    expect(await store.undoHistory.state(WS, ctx.actorId)).toMatchObject({ canUndo: true });
  });

  it("refuses the agents' reads and writes before the database is asked", async () => {
    await expect(store.agentAccess.switchOf(WS)).rejects.toThrow(AGENT_READ_OFF);
    const on = setAgentRead(contractClock("01a1e001")(SEED_IDS.userLukasz), { workspace: (await store.workspaces.get(WS))!, member: await store.workspaces.getMember(WS, SEED_IDS.userLukasz) }, null, { on: true });
    if (!on.ok) throw new Error(on.error.message);
    expect(await store.apply(on.writeSet)).toMatchObject({ ok: false, error: { message: AGENT_READ_OFF } });
  });

  it("is backed up and restored", async () => {
    const client = new Client(pgClientConfig(url));
    await client.connect();
    try {
      const org = SEED_IDS.orgInfoMate;
      const backup = await readOrganization(client, STORE_SCHEMA, org);
      const { counts } = await replaceOrganization(client, STORE_SCHEMA, org, backup);
      expect(counts.find((c) => c.table === "entity")!.stored).toBe(backup.entity!.length);
    } finally {
      await client.end();
    }
  }, 60_000);

  it("fails with the variable on, so the tables were really missing above", async () => {
    vi.stubEnv(AGENT_READ_ENV, "on");
    try {
      await expect(store.agentAccess.switchOf(WS)).rejects.toThrow(/agent_read_workspace.* does not exist/);
    } finally {
      vi.stubEnv(AGENT_READ_ENV, undefined);
    }
  });
});
