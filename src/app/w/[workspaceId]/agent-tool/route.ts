// One read of the chat «Ask the agent» (slice 70, step 2; acceptance Q2 and Q4 of slice 69): `POST /w/{workspaceId}/agent-tool`.
// The chat's window asks the provider from the browser and runs the tools here, with the person's own session. The same
// read tools as `/mcp` and the same log, without a token. Everything is asked again at every call, in this order:
//
// - agents may read on this server (`INFOMAPPER_AGENT_READ=on`), else 404, as if the address did not exist;
// - the request comes from a page of this origin, else 403;
// - someone is signed in, and it is the person the window was opened for, else 401 (never the sign-in page);
// - the person is a member of the workspace, or it is the help's example, else 404; its organization is unlocked, else 403;
// - agent access is on in the workspace (not asked for the example), else 403.
//
// The workspace is the address's: the window's tools ask for none, and an input that names one is refused.

import { STORE_SCHEMA } from "@/compose";
import { runAgentTool } from "@/compose/agent-read";
import { ownOrigin } from "@/app/_lib/foreign-origin";
import { getSession } from "@/app/_lib/session";
import { workspaceAccess } from "@/app/_lib/shell";
import { withTiming } from "@/app/_lib/timing";
import { getDataStore, isExampleWorkspace } from "@/data";
import { isAgentReadOn } from "@/data/agent-read";
import { CHAT_MAX_BYTES } from "@/domain/agent/answer";
import { CHAT_TOOL_NAMES, type AgentToolName } from "@/domain/agent/tools";
import { TOOL_REQUEST_MAX_BYTES, toolRequestSchema, type ToolDenial, type ToolReply } from "@/domain/chat/tool-call";
import { uuidv7 } from "@/domain/ids";

const HEADERS = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const reply = (status: number, body: ToolReply) => Response.json(body, { status, headers: HEADERS });
const deny = (status: number, denied: ToolDenial) => reply(status, { denied });

export async function POST(request: Request, ctx: RouteContext<"/w/[workspaceId]/agent-tool">): Promise<Response> {
  // with INFOMAPPER_TIMING=1 one log line of numbers per call (no id, word or name)
  return withTiming(
    () => answer(request, ctx),
    (summary, response) => console.log(`timing ${JSON.stringify({ route: "agent-tool", status: response.status, ...summary })}`),
  );
}

async function answer(request: Request, ctx: RouteContext<"/w/[workspaceId]/agent-tool">): Promise<Response> {
  if (!isAgentReadOn()) return new Response(null, { status: 404, headers: HEADERS });
  if (!ownOrigin(request)) return deny(403, "foreign");
  const session = await getSession();
  if (!session) return deny(401, "signed_out");
  const body = toolRequestSchema.safeParse(await jsonOf(request));
  if (!body.success) return deny(400, "invalid");
  const { person, tool, input } = body.data;
  if (person !== session.user.id) return deny(401, "other_person");

  const { workspaceId } = await ctx.params;
  const access = await workspaceAccess(session.user, workspaceId, session.unlocked);
  if (access === "missing") return deny(404, "missing");
  if ("locked" in access) return deny(403, "locked");
  const { workspace } = access;
  const store = getDataStore(STORE_SCHEMA);
  if (!isExampleWorkspace(workspace.id) && !(await store.agentAccess.switchOf(workspace.id))) return deny(403, "off");

  if (!isChatTool(tool)) return reply(200, { ok: false, message: `There is no tool of this name here. The tools: ${CHAT_TOOL_NAMES.join(", ")}.` });
  if ("workspace_id" in input) return reply(200, { ok: false, message: "This window reads one workspace only. Call the tool without workspace_id." });
  const guide = tool === "get_modeling_guide";
  try {
    // logged first, so no answer leaves without its line; the rules are no read of a workspace, as over /mcp
    await store.agentAccess.logCall({ id: uuidv7(), access_token_id: null, user_id: session.user.id, tool, workspace_id: guide ? null : workspace.id, occurred_at: new Date().toISOString() });
    const made = await runAgentTool(tool, guide ? input : { ...input, workspace_id: workspace.id }, { store, workspaces: [workspace], chat: true, maxBytes: CHAT_MAX_BYTES });
    return reply(200, made.ok ? { ok: true, text: made.text, elements: made.named } : { ok: false, message: made.error.message });
  } catch (e) {
    // what kind of error it was, never a row or what was asked
    console.error("The chat's call failed:", tool, e instanceof Error ? e.name : "unknown error");
    return deny(500, "failed");
  }
}

const isChatTool = (name: string): name is AgentToolName => (CHAT_TOOL_NAMES as readonly string[]).includes(name);

/** The request's JSON, or null: another type, too large, or no JSON. */
async function jsonOf(request: Request): Promise<unknown> {
  if (!/^application\/json\b/i.test(request.headers.get("content-type") ?? "")) return null;
  if (Number(request.headers.get("content-length") ?? 0) > TOOL_REQUEST_MAX_BYTES) return null;
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength > TOOL_REQUEST_MAX_BYTES) return null;
  try {
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}
