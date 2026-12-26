// Slice 65 (Łukasz's condition on step 3a, AD-52): the rollback script gives the database back as it was before the slice.
// Two databases of its own on the contract server (CI's container): one never had the migration, the other had it, with a
// switch, a token and a logged call, and took it back. Their public schemas must be equal in every column, default,
// constraint, index and Row Level Security flag; `schema:check`'s comparison with the domain without the slice's four
// tables must be clean; no other table loses a row. (The code before the slice is not run here: "the domain before the
// slice" is today's without the four tables, the only ones it added.)
//
// Slice 70's migration lets a logged call be without a token. Its rollback runs first, takes only the chat's lines, and
// brings the column's rule back; slice 65's then runs as it did.

import fs from "node:fs";
import path from "node:path";
import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { pgClientConfig } from "@/data/postgres/config";
import type { DevDb } from "@/data/local/schema";
import { SEED_IDS } from "@/data/local/seed";
import { ROLLBACKS, rollbackFile, runRollback } from "../../scripts/lib/rollback";
import { compareSchemas, NOT_IN_DOMAIN_YET, tablesFromPg, type PgColumnRow } from "../schema/compare-schema";
import { domainTables, POSTGRES_ONLY_FILE } from "../schema/domain-tables";
import { contractRows, ownDatabase, preparePostgres, spreadAll } from "./shared";

const CONTRACT_DB = process.env.INFOMAPPER_CONTRACT_DB;
const NAME = "20261223120000_agent_read";
const CHAT = "20261226120000_agent_chat_calls";
const NEW_TABLES = ["access_token", "access_token_workspace", "agent_call", "agent_read_workspace"];
const MIGRATIONS = path.resolve(__dirname, "../../supabase/migrations");

describe("the rollback script (slice 65)", () => {
  it("is outside the migrations folder, belongs to a migration and is run by its full name only", () => {
    for (const f of fs.readdirSync(ROLLBACKS)) expect(fs.existsSync(path.join(MIGRATIONS, f)), f).toBe(true);
    expect(fs.readdirSync(MIGRATIONS).filter((f) => /rollback/i.test(f))).toEqual([]);
    expect(rollbackFile([CHAT])).toEqual({ file: path.join(ROLLBACKS, `${CHAT}.sql`) });
    expect(rollbackFile([NAME])).toEqual({ file: path.join(ROLLBACKS, `${NAME}.sql`) });
    for (const args of [[], ["agent_read"], [NAME, NAME], [`../migrations/${NAME}`]]) expect(rollbackFile(args)).toHaveProperty("refusal");
  });

  it("drops exactly the tables its migration creates, without cascade", () => {
    const statements = (folder: string) => fs.readFileSync(path.join(folder, `${NAME}.sql`), "utf8").replace(/^\s*--.*$/gm, "");
    const [sql, migration] = [statements(ROLLBACKS), statements(MIGRATIONS)];
    expect([...sql.matchAll(/\bdrop\s+([^;]+);/gi)].map((m) => m[1]).sort()).toEqual(NEW_TABLES.map((t) => `table ${t}`));
    expect([...migration.matchAll(/^create table (\w+)/gm)].map((m) => m[1]).sort()).toEqual(NEW_TABLES);
    expect(sql).not.toMatch(/\b(cascade|truncate|alter)\b/i);
  });
});

/** The public schema as Postgres describes it. */
async function schemaOf(client: Client) {
  const rows = async (sql: string) => (await client.query(sql)).rows as Record<string, unknown>[];
  return {
    columns: await rows("select table_name, column_name, data_type, is_nullable, column_default, ordinal_position from information_schema.columns where table_schema = 'public' order by 1, ordinal_position"),
    constraints: await rows("select conrelid::regclass::text as t, conname, pg_get_constraintdef(oid) as def from pg_constraint where connamespace = 'public'::regnamespace order by 1, 2"),
    indexes: await rows("select tablename, indexname, indexdef from pg_indexes where schemaname = 'public' order by 1, 2"),
    relations: await rows("select relname, relkind, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace order by 1, 2"),
    routines: await rows("select proname from pg_proc where pronamespace = 'public'::regnamespace order by 1"),
  };
}

describe.skipIf(!CONTRACT_DB)("after the rollback on Postgres (slice 65)", () => {
  const db = spreadAll(contractRows()) as DevDb;
  const clients: Client[] = [];
  let never: Client;
  let back: Client;
  const counts = async () => {
    const tables = (await back.query<{ t: string }>("select table_name as t from information_schema.tables where table_schema = 'public' order by 1")).rows.map((r) => r.t).filter((t) => !NEW_TABLES.includes(t));
    return Object.fromEntries(await tables.reduce(async (all, t) => [...(await all), [t, Number((await back.query(`select count(*) as n from "${t}"`)).rows[0].n)] as const], Promise.resolve([] as (readonly [string, number])[])));
  };
  let before: Record<string, number>;
  let afterChat: { nullable: string; calls: string[]; versions: string[] };

  beforeAll(async () => {
    const connect = async (suffix: string, migrations?: (f: string) => boolean) => {
      const url = await ownDatabase(CONTRACT_DB!, suffix);
      await preparePostgres(url, db, migrations);
      const client = new Client(pgClientConfig(url));
      await client.connect();
      clients.push(client);
      return client;
    };
    never = await connect("agent_never", (f) => ![`${NAME}.sql`, `${CHAT}.sql`].includes(f));
    back = await connect("agent_back");
    const [ws, user, at] = [SEED_IDS.wsRetailDwh, SEED_IDS.userLukasz, "2026-12-23T10:00:00.000Z"];
    const id = (n: number) => `01a1f000-0000-7000-8000-00000000000${n}`;
    await back.query("insert into agent_read_workspace (id, workspace_id, created_at, created_by, updated_at, updated_by) values ($1, $2, $3, $4, $3, $4)", [id(1), ws, at, user]);
    await back.query("insert into access_token (id, user_id, name, token_hash, created_at, expires_at) values ($1, $2, 'T', $3, $4, '2027-01-22T10:00:00.000Z')", [id(2), user, "ab".repeat(32), at]);
    await back.query("insert into access_token_workspace (access_token_id, workspace_id, created_at) values ($1, $2, $3)", [id(2), ws, at]);
    await back.query("insert into agent_call (id, access_token_id, user_id, tool, workspace_id, occurred_at) values ($1, $2, $3, 'list_workspaces', null, $4)", [id(3), id(2), user, at]);
    await back.query("insert into agent_call (id, access_token_id, user_id, tool, workspace_id, occurred_at) values ($1, null, $2, 'get_element', $3, $4)", [id(4), user, ws, at]);
    // the list pg:migrate keeps, as on infomapper-dev
    await back.query("create schema if not exists supabase_migrations");
    await back.query("create table if not exists supabase_migrations.schema_migrations (version text not null primary key, statements text[], name text)");
    await back.query("insert into supabase_migrations.schema_migrations (version, name) values ('20261218120000', 'canvas_tab_hidden'), ('20261223120000', 'agent_read'), ('20261226120000', 'agent_chat_calls') on conflict do nothing");
    before = await counts();
    expect(await schemaOf(back)).not.toEqual(await schemaOf(never));
    await runRollback(back, path.join(ROLLBACKS, `${CHAT}.sql`));
    afterChat = {
      nullable: (await back.query("select is_nullable from information_schema.columns where table_schema = 'public' and table_name = 'agent_call' and column_name = 'access_token_id'")).rows[0].is_nullable,
      calls: (await back.query("select id from agent_call")).rows.map((r) => r.id),
      versions: (await back.query("select version from supabase_migrations.schema_migrations order by 1")).rows.map((r) => r.version),
    };
    await runRollback(back, path.join(ROLLBACKS, `${NAME}.sql`));
  }, 120_000);
  afterAll(async () => {
    for (const c of clients) await c.end();
  });

  it("slice 70's takes the chat's lines, and only them, and the column needs a token again", () => {
    expect(afterChat).toEqual({ nullable: "NO", calls: ["01a1f000-0000-7000-8000-000000000003"], versions: ["20261218120000", "20261223120000"] });
  });

  it("has the schema of a database that never had the migration", async () => {
    const [a, b] = [await schemaOf(back), await schemaOf(never)];
    expect(a.columns.length).toBeGreaterThan(300);
    expect(a).toEqual(b);
  });

  it("passes schema:check against the domain before the slice", async () => {
    const domain = [...domainTables(), ...domainTables(POSTGRES_ONLY_FILE, "PostgresOnlyTables")].filter((t) => !NEW_TABLES.includes(t.table));
    const { rows } = await back.query<PgColumnRow>("select table_name, column_name, data_type, is_nullable from information_schema.columns where table_schema = 'public' order by table_name, ordinal_position");
    const { tables, unsupported } = tablesFromPg(rows);
    expect([...unsupported, ...compareSchemas(domain, tables, NOT_IN_DOMAIN_YET)]).toEqual([]);
    expect((await back.query("select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity")).rows).toEqual([]);
  }, 60_000);

  it("leaves every other table's rows, and takes only its own migration out of pg:migrate's list", async () => {
    expect(await counts()).toEqual(before);
    expect((await back.query("select version from supabase_migrations.schema_migrations order by 1")).rows).toEqual([{ version: "20261218120000" }]);
  });

  it("stops without a change when run twice, and the migration can be applied again", async () => {
    await expect(runRollback(back, path.join(ROLLBACKS, `${NAME}.sql`))).rejects.toThrow(/does not exist/);
    expect(await schemaOf(back)).toEqual(await schemaOf(never));
    await back.query(fs.readFileSync(path.join(MIGRATIONS, `${NAME}.sql`), "utf8"));
    expect((await back.query("select count(*)::int as n from access_token")).rows[0].n).toBe(0);
    await back.query(fs.readFileSync(path.join(MIGRATIONS, `${CHAT}.sql`), "utf8"));
    await back.query("insert into agent_call (id, user_id, tool, occurred_at) values ('01a1f000-0000-7000-8000-000000000005', $1, 'get_element', now())", [SEED_IDS.userLukasz]);
  });
});
