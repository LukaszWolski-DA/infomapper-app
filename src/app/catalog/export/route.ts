// InfoCatalog's export as a file (slice 41, S41-03, S41-04; step 4's answers, deviation 1): `GET /catalog/export` with the
// catalog's address and `what`, `format`, `generated` and `offset`. The session and the rights as the catalog's server
// actions (`getSession`, `catalogReadableFor`, the port's read inside `catalogExportResponse`); the answer is streamed, so
// Vercel's 4.5 MB response limit does not apply ("The response body size limit is 4.5 MB, except for streamed
// responses.", Vercel Functions Limits). Without a session the proxy answers 401 (AD-32's rule for a fetched resource).
// A request that is not one: 400; what the person may not read or what does not exist: 404.

import { catalogExportResponse, catalogReadableFor, exportRequestOf } from "@/compose/catalog";
import { getSession } from "../../_lib/session";
import { withTiming } from "../../_lib/timing";

export async function GET(request: Request): Promise<Response> {
  // with INFOMAPPER_TIMING=1 one log line of numbers per export (no id, word or name)
  return withTiming(
    () => exportFile(request),
    (summary, response) => console.log(`timing ${JSON.stringify({ route: "catalog-export", status: response.status, ...summary })}`),
  );
}

async function exportFile(request: Request): Promise<Response> {
  const session = await getSession();
  if (!session) return new Response(null, { status: 401 });
  const asked = exportRequestOf(new URL(request.url).searchParams);
  if (!asked) return new Response(null, { status: 400 });
  const readable = await catalogReadableFor(session.user.id, session.unlocked, asked.state.org);
  return catalogExportResponse(session.user.id, session.unlocked, readable, asked);
}
