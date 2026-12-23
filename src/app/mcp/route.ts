// The agents' endpoint (slice 65, step 3a; A3, A12): `/mcp`, MCP over Streamable HTTP, read only. The proxy lets it
// through without a session cookie; the only way in is an access token in the `Authorization` header (`agentSession`).
// Without `INFOMAPPER_AGENT_READ=on` it answers 404 and reads nothing. A browser page of another site is refused by its
// `Origin` (the MCP specification's rule against DNS rebinding); an agent's client sends none.

import { agentSession } from "@/app/_lib/agent-session";
import { serveAgent } from "@/app/_lib/agent-mcp";
import { isAgentReadOn } from "@/data/agent-read";

const HEADERS = { "Cache-Control": "private, no-store" };

function foreignOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (origin === null) return false;
  const host = URL.canParse(origin) ? new URL(origin).host : null;
  return host === null || (host !== request.headers.get("host") && host !== request.headers.get("x-forwarded-host"));
}

async function serve(request: Request): Promise<Response> {
  if (!isAgentReadOn()) return new Response(null, { status: 404, headers: HEADERS });
  if (foreignOrigin(request)) return new Response(null, { status: 403, headers: HEADERS });
  const session = await agentSession(request);
  if (!session) return new Response(null, { status: 401, headers: { ...HEADERS, "WWW-Authenticate": 'Bearer realm="InfoMapper"' } });
  const response = await serveAgent(request, session);
  response.headers.set("Cache-Control", HEADERS["Cache-Control"]);
  return response;
}

export { serve as DELETE, serve as GET, serve as POST };
