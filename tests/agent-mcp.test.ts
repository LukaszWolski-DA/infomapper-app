// Slice 65, step 3a: an agent over `/mcp`, end to end without a server: the SDK's own client speaks MCP to the route's
// handlers, over the local adapter on a temporary copy of the demo (never `.data/`). The token's life (made, used, expired,
// revoked, ended by a password), the three checks at every call, the call log, the proxy's exception, and the variable off.

import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { NextRequest } from "next/server";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { agentSession } from "@/app/_lib/agent-session";
import { makeToken, revokeToken, switchAgentRead } from "@/app/_lib/agent-tokens";
import type { Session } from "@/app/_lib/session";
import { DELETE, GET, POST } from "@/app/mcp/route";
import { STORE_SCHEMA } from "@/compose";
import { AGENT_INPUTS, runAgentTool } from "@/compose/agent-read";
import { EXAMPLE_IDS, getDataStore } from "@/data";
import { AGENT_READ_ENV, AGENT_READ_OFF } from "@/data/agent-read";
import { agentCallsFile } from "@/data/local/agent-access";
import { DEV_DB_FORMAT, findViolation } from "@/data/local/schema";
import { SEED_IDS, SEED_USERS } from "@/data/local/seed";
import { AGENT_TOOL_NAMES, AGENT_TOOL_TEXTS } from "@/domain/agent/tools";
import { proxy } from "@/proxy";
import { demoDb } from "./lib/model-export";

const WS = SEED_IDS.wsRetailDwh;
const ARCHIVED = SEED_IDS.wsBankX;
const URL_MCP = "http://localhost:3000/mcp";
const demo = JSON.stringify(demoDb());
const dirs: string[] = [];
let file = "";

const sessionOf = (who: keyof typeof SEED_USERS, unlocked: string[] = [SEED_IDS.orgInfoMate]): Session => ({ user: { ...SEED_USERS[who], created_at: "", last_seen_at: null }, unlocked: new Set(unlocked) });
const LUKASZ = sessionOf("lukasz");
const ANNA = sessionOf("anna");

const readFileDb = async () => JSON.parse(await readFile(file, "utf8")) as Record<string, Record<string, unknown>[]>;
/** A change of the stored rows as another process would make it. */
async function change(edit: (db: Record<string, Record<string, unknown>[]>) => void) {
  const db = await readFileDb();
  edit(db);
  await writeFile(file, JSON.stringify(db));
}
const logged = async () => (existsSync(agentCallsFile(file)) ? (await readFile(agentCallsFile(file), "utf8")).trim().split("\n").map((l) => JSON.parse(l) as Record<string, unknown>) : []);

beforeEach(async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "im-agent-mcp-"));
  dirs.push(dir);
  file = path.join(dir, "db.json");
  await writeFile(file, demo);
  vi.stubEnv("INFOMAPPER_DEV_DB", file);
  vi.stubEnv(AGENT_READ_ENV, "on");
});
afterAll(async () => {
  vi.unstubAllEnvs();
  for (const d of dirs) await rm(d, { recursive: true, force: true });
});

async function tokenFor(session = LUKASZ, workspaceIds: string[] = [WS], on = true) {
  if (on) expect(await switchAgentRead(LUKASZ, WS, true)).toMatchObject({ ok: true });
  const made = await makeToken(session, { name: "Claude Desktop", workspaceIds });
  if (!made.ok) throw new Error(made.message);
  return made.value;
}

/** The route, as a server would call it. */
const route = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
  const request = new Request(input, init);
  return ({ GET, POST, DELETE } as Record<string, (r: Request) => Promise<Response>>)[request.method]!(request);
};
async function connected(token: string): Promise<Client> {
  const client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(URL_MCP), { requestInit: { headers: { Authorization: `Bearer ${token}` } }, fetch: route }));
  return client;
}
type Result = { isError?: boolean; content: { type: string; text: string }[] };
const ask = async (client: Client, name: string, args: Record<string, unknown> = {}) => (await client.callTool({ name, arguments: args })) as unknown as Result;
const post = (headers: Record<string, string> = {}) => POST(new Request(URL_MCP, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", ...headers }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }) }));
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const workspacesOf = async (token: string, now?: string) => (await agentSession(new Request(URL_MCP, { headers: bearer(token) }), now))?.reader.workspaces.map((w) => w.id) ?? null;

describe("an agent over MCP", () => {
  it("lists the seven tools, read only, with the tool layer's texts", async () => {
    const client = await connected((await tokenFor()).token);
    expect(client.getServerVersion()).toMatchObject({ name: "infomapper" });
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual([...AGENT_TOOL_NAMES].sort());
    for (const t of tools) {
      expect(t.description).toBe(AGENT_TOOL_TEXTS[t.name as keyof typeof AGENT_TOOL_TEXTS].description);
      expect(t.annotations).toMatchObject({ readOnlyHint: true, destructiveHint: false });
      expect(Object.keys((t.inputSchema.properties as object | undefined) ?? {}).sort()).toEqual(Object.keys(AGENT_INPUTS[t.name as keyof typeof AGENT_INPUTS].shape).sort());
    }
    await client.close();
  });

  it("answers what the tool layer answers, to the byte, for the token's workspace and the example", async () => {
    const { token } = await tokenFor();
    const client = await connected(token);
    const { reader } = (await agentSession(new Request(URL_MCP, { headers: bearer(token) })))!;
    expect(reader.workspaces.map((w) => w.id)).toEqual([WS, EXAMPLE_IDS.workspace]);
    for (const [name, args] of [
      ["list_workspaces", {}],
      ["get_model_overview", { workspace_id: WS }],
      ["find_elements", { workspace_id: WS, query: "customer" }],
      ["get_model_checks", { workspace_id: WS }],
      ["get_model_overview", { workspace_id: EXAMPLE_IDS.workspace }],
    ] as const) {
      const direct = await runAgentTool(name, args, reader);
      expect(await ask(client, name, args), name).toEqual({ content: [{ type: "text", text: direct.ok ? direct.text : "" }] });
    }
    await client.close();
  });

  it("refuses a workspace the token was not made for, wrong input and an unknown tool", async () => {
    const client = await connected((await tokenFor()).token);
    const other = await ask(client, "get_model_overview", { workspace_id: ARCHIVED });
    expect(other.isError).toBe(true);
    expect((await ask(client, "find_elements", { workspace_id: WS })).isError).toBe(true);
    expect((await ask(client, "get_model_overview", { workspace_id: WS, role: "owner" })).isError).toBe(true);
    await expect(client.callTool({ name: "delete_model", arguments: {} })).rejects.toThrow();
    await client.close();
  });
});

describe("the call log", () => {
  it("has a line per call: who, tool, workspace, time, and never what was asked", async () => {
    const made = await tokenFor();
    const client = await connected(made.token);
    await ask(client, "list_workspaces");
    await ask(client, "find_elements", { workspace_id: WS, query: "a-secret-question" });
    await ask(client, "get_model_overview", { workspace_id: ARCHIVED });
    await client.close();
    const calls = await logged();
    expect(calls.map((c) => [c.tool, c.workspace_id])).toEqual([["list_workspaces", null], ["find_elements", WS], ["get_model_overview", null]]);
    for (const c of calls) {
      expect(Object.keys(c)).toEqual(["id", "access_token_id", "user_id", "tool", "workspace_id", "occurred_at"]);
      expect(c).toMatchObject({ access_token_id: made.tokenId, user_id: SEED_IDS.userLukasz });
    }
    const text = await readFile(agentCallsFile(file), "utf8");
    expect(text).not.toContain("a-secret-question");
    expect(text).not.toContain(made.token);
    // the log is a file of its own, never a table of the data file
    expect(await readFileDb()).not.toHaveProperty("agent_call");
  });
});

describe("the token at every call", () => {
  it("is asked for: 401 without one, with an altered one, an expired one and a revoked one", async () => {
    const { token, tokenId, expiresAt } = await tokenFor();
    expect((await post(bearer(token))).status).toBe(200);
    for (const headers of [{}, bearer("nothing"), bearer(`${token.slice(0, -1)}${token.endsWith("A") ? "E" : "A"}`), { Authorization: `Basic ${token}` }]) {
      const refused = await post(headers as Record<string, string>);
      expect([refused.status, refused.headers.get("www-authenticate")]).toEqual([401, 'Bearer realm="InfoMapper"']);
    }
    expect(await workspacesOf(token, new Date(Date.parse(expiresAt) - 1).toISOString())).toContain(WS);
    expect(await workspacesOf(token, expiresAt)).toBeNull();
    expect(await revokeToken(LUKASZ, tokenId)).toMatchObject({ ok: true });
    expect((await post(bearer(token))).status).toBe(401);
  });

  it("reads a workspace only while its switch is on; the example always", async () => {
    const { token } = await tokenFor(LUKASZ, [WS], false);
    expect(await workspacesOf(token)).toEqual([EXAMPLE_IDS.workspace]);
    expect(await switchAgentRead(LUKASZ, WS, true)).toMatchObject({ ok: true });
    expect(await workspacesOf(token)).toEqual([WS, EXAMPLE_IDS.workspace]);
    expect(await switchAgentRead(LUKASZ, WS, false)).toMatchObject({ ok: true });
    expect(await workspacesOf(token)).toEqual([EXAMPLE_IDS.workspace]);
  });

  it("reads a workspace only while the person is a member, and one that is not deleted", async () => {
    const { token } = await tokenFor(ANNA);
    expect(await workspacesOf(token)).toContain(WS);
    await change((db) => (db.workspace_member = db.workspace_member!.filter((m) => !(m.workspace_id === WS && m.user_id === SEED_IDS.userAnna))));
    expect(await workspacesOf(token)).toEqual([EXAMPLE_IDS.workspace]);
  });

  it("ends with a change of its organization's password; a token made after it works", async () => {
    const { token } = await tokenFor();
    await change((db) => (db.organization_access!.find((a) => a.organization_id === SEED_IDS.orgInfoMate)!.changed_at = new Date().toISOString()));
    expect(await workspacesOf(token)).toBeNull();
    expect((await post(bearer(token))).status).toBe(401);
    await new Promise((r) => setTimeout(r, 5));
    expect(await workspacesOf((await tokenFor(LUKASZ, [WS], false)).token)).toContain(WS);
  });

  it("notes its last use, once in a while, without a change event", async () => {
    const { token } = await tokenFor();
    const events = (await readFileDb()).change_event!.length;
    await workspacesOf(token);
    const first = (await readFileDb()).access_token![0]!.last_used_at;
    expect(first).not.toBeNull();
    await workspacesOf(token);
    const after = await readFileDb();
    expect(after.access_token![0]!.last_used_at).toBe(first);
    expect(after.change_event).toHaveLength(events);
  });
});

describe("making and revoking a token on the server", () => {
  it("gives the token once and stores only its hash; the file's format stays and its rules hold", async () => {
    const { token, tokenId } = await tokenFor();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const text = await readFile(file, "utf8");
    expect(text).not.toContain(token);
    const db = JSON.parse(text);
    expect(db.format).toBe(DEV_DB_FORMAT);
    expect(DEV_DB_FORMAT).toBe(20);
    expect(findViolation(db, undefined, STORE_SCHEMA)).toBeNull();
    const row = db.access_token.find((t: { id: string }) => t.id === tokenId);
    expect(JSON.stringify(db.change_event)).not.toContain(row.token_hash);
  });

  it("revokes always: an archived workspace and a locked organization do not stand in the way", async () => {
    const { token, tokenId } = await tokenFor();
    await change((db) => Object.assign(db.workspace!.find((w) => w.id === WS)!, { archived_at: "2026-12-23T10:00:00.000Z", archived_by: SEED_IDS.userLukasz }));
    // an archived workspace is still read, as its people do
    expect(await workspacesOf(token)).toContain(WS);
    expect(await revokeToken(sessionOf("anna"), tokenId)).toMatchObject({ ok: false, code: "not_found" });
    expect(await revokeToken(sessionOf("lukasz", []), tokenId)).toMatchObject({ ok: true });
    expect(await workspacesOf(token)).toBeNull();
    // the archive refuses the switch, as every other setting
    expect(await switchAgentRead(LUKASZ, WS, false)).toMatchObject({ ok: false, code: "archived" });
  });

  it("refuses a locked organization, a workspace of others, a reader's switch, and the example", async () => {
    expect(await makeToken(sessionOf("lukasz", []), { name: "T", workspaceIds: [WS] })).toMatchObject({ ok: false, code: "locked" });
    expect(await makeToken(sessionOf("marek", [SEED_IDS.orgRetailCo, SEED_IDS.orgInfoMate]), { name: "T", workspaceIds: [ARCHIVED] })).toMatchObject({ ok: false, code: "forbidden" });
    expect(await switchAgentRead(ANNA, WS, true)).toMatchObject({ ok: false, code: "forbidden" });
    expect(await makeToken(LUKASZ, { name: "T", workspaceIds: [EXAMPLE_IDS.workspace] })).toMatchObject({ ok: false, message: "Choose at least one workspace." });
  });
});

describe("the endpoint's door", () => {
  it("lets /mcp alone through the proxy without a cookie", async () => {
    const status = async (p: string) => (await proxy(new NextRequest(`http://localhost:3000${p}`, { method: "POST" }))).status;
    expect(await status("/mcp")).toBe(200);
    for (const p of ["/mcp/x", "/mcpx", "/x/mcp", "/"]) expect(await status(p), p).toBe(307);
  });

  it("refuses a browser page of another site, and takes the app's own", async () => {
    const { token } = await tokenFor();
    expect((await post({ ...bearer(token), Origin: "https://evil.example" })).status).toBe(403);
    expect((await post({ ...bearer(token), Origin: "null" })).status).toBe(403);
    expect((await post({ ...bearer(token), Origin: "http://localhost:3000", Host: "localhost:3000" })).status).toBe(200);
  });

  it("does not exist without the variable: 404, nothing read, nothing written, the server functions refused", async () => {
    const { token, tokenId } = await tokenFor();
    for (const value of ["", "1", "off"]) {
      vi.stubEnv(AGENT_READ_ENV, value);
      const before = await readFile(file, "utf8");
      const lines = (await logged()).length;
      for (const handler of [GET, POST, DELETE]) expect((await handler(new Request(URL_MCP, { method: "POST", headers: bearer(token) }))).status).toBe(404);
      const off = { ok: false, message: AGENT_READ_OFF };
      expect(await makeToken(LUKASZ, { name: "T", workspaceIds: [WS] })).toMatchObject(off);
      expect(await revokeToken(LUKASZ, tokenId)).toMatchObject(off);
      expect(await switchAgentRead(LUKASZ, WS, false)).toMatchObject(off);
      await expect(getDataStore(STORE_SCHEMA).agentAccess.tokenByHash("0".repeat(64))).rejects.toThrow(AGENT_READ_OFF);
      await expect(getDataStore(STORE_SCHEMA).agentAccess.used(tokenId, new Date().toISOString())).rejects.toThrow(AGENT_READ_OFF);
      expect(await readFile(file, "utf8")).toBe(before);
      expect((await logged()).length).toBe(lines);
    }
  });
});
