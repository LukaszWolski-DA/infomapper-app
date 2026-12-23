// The agent's access on the local adapter (slice 65, step 3a): the reads of its tables (`./agent-tables.ts`) and the call
// log, which is no table here but an append-only file beside the data file (`<name>.agent-calls.jsonl`), one line of JSON
// per call, so a call never rewrites the data file. Server only.

import { appendFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { AccessToken, AccessTokenWorkspace, AgentCall, AgentReadWorkspace, TokenRead } from "@/domain/agent/access";
import { assertAgentReadOn } from "../agent-read";
import type { AgentAccessRepository } from "../ports";
import { assertNotProduction } from "./file";
import { rowsOf, type DevDb } from "./schema";

/** The reads, by the file's rows. */
export function localAgentReads(load: () => Promise<Readonly<DevDb>>): Pick<AgentAccessRepository, "tokenByHash" | "tokensOfUser" | "tokensOfWorkspace" | "switchOf"> {
  const tokens = async (keep: (t: AccessToken) => boolean): Promise<TokenRead[]> => {
    assertAgentReadOn();
    const db = await load();
    const links = rowsOf(db, "access_token_workspace") as unknown as AccessTokenWorkspace[];
    return (rowsOf(db, "access_token") as unknown as AccessToken[]).filter(keep).map((token) => ({ token, workspaceIds: links.filter((l) => l.access_token_id === token.id).map((l) => l.workspace_id) }));
  };
  return {
    tokenByHash: async (tokenHash) => (await tokens((t) => t.token_hash === tokenHash))[0] ?? null,
    tokensOfUser: (userId) => tokens((t) => t.user_id === userId),
    tokensOfWorkspace: async (workspaceId) => (await tokens(() => true)).filter((t) => t.workspaceIds.includes(workspaceId)),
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

/** The newest calls of a workspace, from the end of the file; a line that is no call (a write cut short) is left out. */
export async function lastAgentCalls(file: string, workspaceId: string, limit: number): Promise<AgentCall[]> {
  assertAgentReadOn();
  assertNotProduction();
  const text = await readFile(agentCallsFile(file), "utf8").catch((e: NodeJS.ErrnoException) => {
    if (e.code === "ENOENT") return "";
    throw e;
  });
  const calls: AgentCall[] = [];
  const lines = text.split("\n");
  for (let i = lines.length - 1; i >= 0 && calls.length < limit; i--) {
    if (!lines[i]!.includes(workspaceId)) continue;
    try {
      const call = JSON.parse(lines[i]!) as AgentCall;
      if (call.workspace_id === workspaceId) calls.push(call);
    } catch {
      // not a whole line
    }
  }
  return calls;
}
