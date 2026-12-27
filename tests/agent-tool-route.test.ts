// Slice 70 (S70-04's route): every check of `POST /w/{workspaceId}/agent-tool`, in its order, over the local adapter on a
// temporary copy of the demo; the same answers as the shared read tools give, the log's line without a token, and the
// Settings box that shows it. Only the session's cookie is stood in for (`getSession`).

import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const signedIn = vi.hoisted(() => ({ now: null as unknown }));
vi.mock("@/app/_lib/session", () => ({ getSession: async () => signedIn.now }));

import { agentBoxView, switchAgentRead } from "@/app/_lib/agent-tokens";
import type { Session } from "@/app/_lib/session";
import { POST } from "@/app/w/[workspaceId]/agent-tool/route";
import { STORE_SCHEMA } from "@/compose";
import { runAgentTool } from "@/compose/agent-read";
import { EXAMPLE_IDS, getDataStore } from "@/data";
import { AGENT_READ_ENV } from "@/data/agent-read";
import { agentCallsFile } from "@/data/local/agent-access";
import { SEED_IDS, SEED_USERS } from "@/data/local/seed";
import { CHAT_MAX_BYTES } from "@/domain/agent/answer";
import { CHAT_TEXT } from "@/domain/agent/chat-text";
import { AGENT_TOOL_NAMES, CHAT_TOOL_NAMES } from "@/domain/agent/tools";
import { demoDb } from "./lib/model-export";

const WS = SEED_IDS.wsRetailDwh;
const OTHER = SEED_IDS.wsBankX;
const demo = JSON.stringify(demoDb());
const dirs: string[] = [];
let file = "";

const sessionOf = (who: keyof typeof SEED_USERS, unlocked: string[] = [SEED_IDS.orgInfoMate, EXAMPLE_IDS.organization]): Session => ({ user: { ...SEED_USERS[who], created_at: "", last_seen_at: null }, unlocked: new Set(unlocked) });
const LUKASZ = sessionOf("lukasz");
const logged = async () => (existsSync(agentCallsFile(file)) ? (await readFile(agentCallsFile(file), "utf8")).trim().split("\n").map((l) => JSON.parse(l) as Record<string, unknown>) : []);

beforeEach(async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "im-agent-tool-"));
  dirs.push(dir);
  file = path.join(dir, "db.json");
  await writeFile(file, demo);
  vi.stubEnv("INFOMAPPER_DEV_DB", file);
  vi.stubEnv(AGENT_READ_ENV, "on");
  signedIn.now = LUKASZ;
});
afterAll(async () => {
  vi.unstubAllEnvs();
  for (const d of dirs) await rm(d, { recursive: true, force: true });
});

const HOST = "infomapper.test";
type Call = { workspace?: string; tool?: string; input?: Record<string, unknown>; person?: string; headers?: Record<string, string>; body?: string };
/** One call as the window's page sends it, but for what the test changes; an empty header is left out. */
async function call({ workspace = WS, tool = "get_model_overview", input, person = SEED_IDS.userLukasz, headers = {}, body }: Call = {}) {
  const all = { host: HOST, origin: `https://${HOST}`, "sec-fetch-site": "same-origin", "content-type": "application/json", ...headers };
  const request = new Request(`https://${HOST}/w/${workspace}/agent-tool`, { method: "POST", headers: Object.fromEntries(Object.entries(all).filter(([, v]) => v)), body: body ?? JSON.stringify({ person, tool, ...(input ? { input } : {}) }) });
  const response = await POST(request, { params: Promise.resolve({ workspaceId: workspace }) });
  const text = await response.text();
  return { status: response.status, body: (text ? JSON.parse(text) : null) as { ok?: boolean; text?: string; elements?: [string, string, string][]; message?: string; denied?: string } | null };
}
const on = async () => expect(await switchAgentRead(LUKASZ, WS, true)).toMatchObject({ ok: true });

describe("who may ask", () => {
  it("does not exist while the server lets no agent read", async () => {
    await on();
    expect((await call()).status).toBe(200);
    vi.stubEnv(AGENT_READ_ENV, undefined);
    expect(await call()).toEqual({ status: 404, body: null });
  });

  it("takes a request of its own origin only", async () => {
    await on();
    const refused = { status: 403, body: { denied: "foreign" } };
    for (const headers of <Record<string, string>[]>[{ origin: "" }, { origin: "https://elsewhere.test" }, { origin: "null" }, { origin: `https://sub.${HOST}` }, { "sec-fetch-site": "cross-site" }, { "sec-fetch-site": "same-site" }]) expect(await call({ headers }), JSON.stringify(headers)).toEqual(refused);
    // behind Vercel's proxy, and a browser that does not say how the sites relate
    expect((await call({ headers: { host: "inner", "x-forwarded-host": HOST } })).status).toBe(200);
    expect((await call({ headers: { "sec-fetch-site": "" } })).status).toBe(200);
  });

  it("asks for a session, and for the person the window was opened for", async () => {
    await on();
    signedIn.now = null;
    expect(await call()).toEqual({ status: 401, body: { denied: "signed_out" } });
    // Anna signed in meanwhile in the same browser; she is a member too, but the window is Łukasz's
    signedIn.now = sessionOf("anna");
    expect(await call()).toEqual({ status: 401, body: { denied: "other_person" } });
    expect((await call({ person: SEED_IDS.userAnna })).status).toBe(200);
  });

  it("asks for a member, an unlocked organization and the switch, at every call", async () => {
    expect(await call()).toEqual({ status: 403, body: { denied: "off" } });
    await on();
    expect((await call()).status).toBe(200);
    signedIn.now = sessionOf("lukasz", []);
    expect(await call()).toEqual({ status: 403, body: { denied: "locked" } });
    signedIn.now = LUKASZ;
    const db = JSON.parse(await readFile(file, "utf8")) as { workspace_member: { workspace_id: string; user_id: string }[] };
    db.workspace_member = db.workspace_member.filter((m) => !(m.workspace_id === WS && m.user_id === SEED_IDS.userLukasz));
    await writeFile(file, JSON.stringify(db));
    expect(await call()).toEqual({ status: 404, body: { denied: "missing" } });
    expect(await call({ workspace: "01a1d000-0000-7000-8000-000000000001" })).toEqual({ status: 404, body: { denied: "missing" } });
  });

  it("stops at once when the switch is turned off", async () => {
    await on();
    expect((await call()).status).toBe(200);
    expect(await switchAgentRead(LUKASZ, WS, false)).toMatchObject({ ok: true });
    expect(await call()).toEqual({ status: 403, body: { denied: "off" } });
  });

  it("reads the help's example without a switch", async () => {
    expect((await call({ workspace: EXAMPLE_IDS.workspace })).body).toMatchObject({ ok: true });
  });

  it("refuses what is no call: another type, no JSON, too much, a field it does not know", async () => {
    await on();
    const refused = { status: 400, body: { denied: "invalid" } };
    expect(await call({ headers: { "content-type": "text/plain" } })).toEqual(refused);
    expect(await call({ body: "{" })).toEqual(refused);
    expect(await call({ input: { query: "x".repeat(300_000) }, tool: "find_elements" })).toEqual(refused);
    expect(await call({ body: JSON.stringify({ person: SEED_IDS.userLukasz, tool: "get_model_overview", key: "x" }) })).toEqual(refused);
    // nothing refused above was read or logged
    expect(await logged()).toEqual([]);
  });
});

describe("what it answers", () => {
  it("answers as the shared tools do, with the workspace filled in", async () => {
    await on();
    const store = getDataStore(STORE_SCHEMA);
    const reader = { store, workspaces: [(await store.workspaces.get(WS))!] };
    for (const [tool, input] of [["get_model_overview", {}], ["find_elements", { query: "customer", limit: 5 }], ["get_model_checks", { severity: "high" }]] as const) {
      const direct = await runAgentTool(tool, { ...input, workspace_id: WS }, reader);
      const answer = await call({ tool, input });
      expect(answer, tool).toEqual({ status: 200, body: direct.ok ? { ok: true, text: direct.text, elements: expect.any(Array) } : { ok: false, message: direct.error.message } });
      // beside the text: the elements its ids name, for the window's links
      for (const [id, kind, name] of answer.body!.elements!) expect([answer.body!.text!.includes(id), kind.length > 0, name.length > 0]).toEqual([true, true, true]);
    }
  });

  it("names a row with its card and a requirement with its key", async () => {
    await on();
    const names = async (query: string) => (await call({ tool: "find_elements", input: { query } })).body!.elements!.map(([, kind, name]) => `${kind}: ${name}`);
    expect(await names("email")).toEqual(expect.arrayContaining(["attribute: Customer.email", "source_column: customers.email_addr"]));
    expect((await names("REQ-101")).some((n) => /^requirement: REQ-101 ./.test(n))).toBe(true);
  });

  it("has seven tools: no list of workspaces", async () => {
    await on();
    expect(CHAT_TOOL_NAMES).toHaveLength(7);
    expect(AGENT_TOOL_NAMES.filter((n) => !(CHAT_TOOL_NAMES as readonly string[]).includes(n))).toEqual(["list_workspaces"]);
    const { status, body } = await call({ tool: "list_workspaces" });
    expect([status, body!.ok]).toEqual([200, false]);
    expect(body!.message).not.toMatch(/list_workspaces/);
  });

  it("reads no other workspace, whatever the input says", async () => {
    await on();
    expect(await switchAgentRead(LUKASZ, OTHER, true)).toMatchObject({ ok: false });
    for (const workspace_id of [OTHER, WS, EXAMPLE_IDS.workspace]) expect((await call({ input: { workspace_id } })).body).toEqual({ ok: false, message: "This window reads one workspace only. Call the tool without workspace_id." });
    expect(await logged()).toEqual([]);
  });

  it("gives the chat's core of the rules, and says when an answer would be too large", async () => {
    await on();
    expect(JSON.parse((await call({ tool: "get_modeling_guide" })).body!.text!)).toMatchObject({ topic: "core", guide: CHAT_TEXT.core });
    const whole = await call({ tool: "get_model_export", workspace: EXAMPLE_IDS.workspace });
    expect(whole.body).toMatchObject({ ok: false, message: expect.stringMatching(new RegExp(`the most is ${CHAT_MAX_BYTES / 1024}\\.`)) });
  });
});

describe("the log", () => {
  it("has a line per call: no token, and never what was asked; the box says it came from the chat", async () => {
    await on();
    await call({ tool: "find_elements", input: { query: "a-secret-question" } });
    await call({ tool: "get_modeling_guide", input: { topic: "review" } });
    const calls = await logged();
    // the rules are no read of the workspace, as over /mcp
    expect(calls.map((c) => [c.tool, c.access_token_id, c.user_id, c.workspace_id])).toEqual([
      ["find_elements", null, SEED_IDS.userLukasz, WS],
      ["get_modeling_guide", null, SEED_IDS.userLukasz, null],
    ]);
    expect(JSON.stringify(calls)).not.toContain("a-secret-question");
    const store = getDataStore(STORE_SCHEMA);
    const box = await agentBoxView({ workspace: (await store.workspaces.get(WS))!, member: await store.workspaces.getMember(WS, SEED_IDS.userLukasz) }, []);
    expect(box!.reads).toEqual([expect.objectContaining({ who: SEED_USERS.lukasz.display_name, tool: "find_elements", chat: true })]);
  });
});
