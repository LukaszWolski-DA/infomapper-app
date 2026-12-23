// The agent's access tables in the local data file (slice 65, step 3a), mirroring
// supabase/migrations/20261223120000_agent_read.sql: absent until their first row, as a module's (AD-33), so the file's
// format stays. The call log is no table here: an append-only file beside the data file (`<name>.agent-calls.jsonl`), one
// line of JSON per call, so a call never rewrites the data file.

import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import type { AccessToken, AccessTokenWorkspace, AgentAccessTable, AgentCall, AgentReadWorkspace, TokenRead } from "@/domain/agent/access";
import type { AgentAccessRepository } from "../ports";
import { assertAgentReadOn } from "../agent-read";
import { assertNotProduction } from "./file";
import { model, rowsOf, type AnyRow, type DevDb, type TableRules } from "./schema";

/** The tables in the file (the AD-31 schema check reads this interface). */
export interface AgentAccessDb {
  agent_read_workspace: AgentReadWorkspace[];
  access_token: AccessToken[];
  access_token_workspace: AccessTokenWorkspace[];
}

const time = (v: unknown) => Date.parse(String(v));

export const AGENT_ACCESS_RULES: Readonly<Record<AgentAccessTable, TableRules>> = {
  agent_read_workspace: { key: ["id"], foreignKeys: model, unique: [{ columns: ["workspace_id"], live: true }] },
  access_token: {
    key: ["id"],
    foreignKeys: { user_id: "app_user" },
    unique: [{ columns: ["token_hash"] }],
    checks: [
      { name: "access_token_name_ck", test: (r: AnyRow) => typeof r.name === "string" && r.name === r.name.trim() && r.name.length >= 1 && r.name.length <= 80 },
      { name: "access_token_hash_ck", test: (r: AnyRow) => /^[0-9a-f]{64}$/.test(String(r.token_hash)) },
      { name: "access_token_expiry_ck", test: (r: AnyRow) => time(r.expires_at) > time(r.created_at) },
    ],
  },
  access_token_workspace: { key: ["access_token_id", "workspace_id"], foreignKeys: { access_token_id: "access_token", workspace_id: "workspace" } },
};

/** The reads, by the file's rows. */
export function localAgentReads(load: () => Promise<Readonly<DevDb>>): Pick<AgentAccessRepository, "tokenByHash" | "tokensOfUser" | "switchOf"> {
  const tokens = async (keep: (t: AccessToken) => boolean): Promise<TokenRead[]> => {
    assertAgentReadOn();
    const db = await load();
    const links = rowsOf(db, "access_token_workspace") as unknown as AccessTokenWorkspace[];
    return (rowsOf(db, "access_token") as unknown as AccessToken[]).filter(keep).map((token) => ({ token, workspaceIds: links.filter((l) => l.access_token_id === token.id).map((l) => l.workspace_id) }));
  };
  return {
    tokenByHash: async (tokenHash) => (await tokens((t) => t.token_hash === tokenHash))[0] ?? null,
    tokensOfUser: (userId) => tokens((t) => t.user_id === userId),
    switchOf: async (workspaceId) => {
      assertAgentReadOn();
      return (rowsOf(await load(), "agent_read_workspace") as unknown as AgentReadWorkspace[]).find((r) => r.workspace_id === workspaceId && r.deleted_at === null) ?? null;
    },
  };
}

/** The call log beside the data file. */
export const agentCallsFile = (file: string): string => path.join(path.dirname(file), `${path.basename(file, ".json")}.agent-calls.jsonl`);

export async function appendAgentCall(file: string, call: AgentCall): Promise<void> {
  assertAgentReadOn();
  assertNotProduction();
  const { id, access_token_id, user_id, tool, workspace_id, occurred_at } = call;
  await mkdir(path.dirname(file), { recursive: true });
  await appendFile(agentCallsFile(file), `${JSON.stringify({ id, access_token_id, user_id, tool, workspace_id, occurred_at })}\n`, "utf8");
}
