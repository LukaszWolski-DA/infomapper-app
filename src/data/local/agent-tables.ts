// The agent's access tables in the local data file (slice 65, step 3a), mirroring
// supabase/migrations/20261223120000_agent_read.sql: absent until their first row, as a module's (AD-33), so the file's
// format stays. Rules only: the composition root takes them, and with it the browser's bundle, so nothing here may import
// Node's modules (`tests/table-registry.test.ts`); the reads and the call log are `./agent-access.ts`.

import type { AccessToken, AccessTokenWorkspace, AgentAccessTable, AgentReadWorkspace } from "@/domain/agent/access";
import { model, type AnyRow, type TableRules } from "./schema";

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
