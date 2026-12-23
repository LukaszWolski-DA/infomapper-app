// The agent's access on Postgres (slice 65, step 3a): the same reads as the local adapter's, `last_used_at` and the call
// log (`agent_call`, which only this adapter has). Nothing here runs while `INFOMAPPER_AGENT_READ` is unset. Server only.

import type { AccessToken, AccessTokenWorkspace, AgentCall, TokenRead } from "@/domain/agent/access";
import { assertAgentReadOn } from "../agent-read";
import type { AgentAccessRepository } from "../ports";
import type { StoreSchema } from "../rows";
import { readTransaction } from "./pool";
import type { Pool } from "pg";
import { readTable } from "./tables";

export function postgresAgentAccess(pool: Pool, schema: StoreSchema): AgentAccessRepository {
  const tokens = async (where: string, param: string): Promise<TokenRead[]> => {
    assertAgentReadOn();
    return readTransaction(pool, async (db) => {
      const rows = (await readTable(db, schema, "access_token", { where, params: [param] })) as unknown as AccessToken[];
      if (!rows.length) return [];
      const links = (await readTable(db, schema, "access_token_workspace", { where: "access_token_id = any($1::uuid[])", params: [rows.map((t) => t.id)] })) as unknown as AccessTokenWorkspace[];
      return rows.map((token) => ({ token, workspaceIds: links.filter((l) => l.access_token_id === token.id).map((l) => l.workspace_id) }));
    });
  };
  return {
    tokenByHash: async (tokenHash) => (await tokens("token_hash = $1", tokenHash))[0] ?? null,
    tokensOfUser: (userId) => tokens("user_id = $1", userId),
    tokensOfWorkspace: (workspaceId) => tokens("id in (select access_token_id from access_token_workspace where workspace_id = $1)", workspaceId),
    switchOf: async (workspaceId) => {
      assertAgentReadOn();
      return ((await readTable(pool, schema, "agent_read_workspace", { where: "workspace_id = $1 and deleted_at is null", params: [workspaceId] }))[0] as never) ?? null;
    },
    used: async (tokenId, at) => {
      assertAgentReadOn();
      await pool.query("update access_token set last_used_at = $2 where id = $1 and (last_used_at is null or last_used_at < $2)", [tokenId, at]);
    },
    logCall: async (c) => {
      assertAgentReadOn();
      await pool.query("insert into agent_call (id, access_token_id, user_id, tool, workspace_id, occurred_at) values ($1, $2, $3, $4, $5, $6)", [c.id, c.access_token_id, c.user_id, c.tool, c.workspace_id, c.occurred_at]);
    },
    lastCalls: async (workspaceId, limit) => {
      assertAgentReadOn();
      const { rows } = await pool.query("select id, access_token_id, user_id, tool, workspace_id, occurred_at from agent_call where workspace_id = $1 order by occurred_at desc, id desc limit $2", [workspaceId, limit]);
      return rows as AgentCall[];
    },
  };
}
