import "server-only";
// What the chat's window starts with (slice 70, step 2), once per request: the page and its title read the same.

import { cache } from "react";
import { STORE_SCHEMA } from "@/compose";
import { CHAT_AGENT } from "@/compose/agent-read";
import { getDataStore, isExampleWorkspace } from "@/data";
import { isAgentReadOn } from "@/data/agent-read";
import type { AskStart } from "@/domain/chat/start";
import { can, isArchived } from "@/domain/permissions";
import { getSession } from "./session";
import { workspaceAccess } from "./shell";

/** Null: this server lets no agent read, or the person is no member of the workspace. */
export const askStart = cache(async (workspaceId: string): Promise<AskStart | null> => {
  if (!isAgentReadOn()) return null;
  const session = await getSession();
  if (!session) return { at: "signed-out" };
  const access = await workspaceAccess(session.user, workspaceId, session.unlocked);
  if (access === "missing") return null;
  const store = getDataStore(STORE_SCHEMA);
  if ("locked" in access) return { at: "locked", organization: (await store.organizations.get(access.locked.organization_id))?.name ?? "" };
  const { workspace } = access;
  const example = isExampleWorkspace(workspace.id);
  const on = example || (await store.agentAccess.switchOf(workspace.id)) !== null;
  return {
    at: "open",
    person: session.user.id,
    workspace: { id: workspace.id, name: workspace.name },
    on,
    agent: on ? CHAT_AGENT : null,
    manages: can(access, "workspace.stop_agent_read"),
    archived: isArchived(workspace),
  };
});
