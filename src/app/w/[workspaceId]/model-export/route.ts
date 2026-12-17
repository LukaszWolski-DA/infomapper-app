// The model export as a file (slice 61, AC-1, AC-3 to AC-5; D-T3, D-T5): `GET /w/{ws}/model-export?state=&format=&date=`.
// The same access as the workspace's pages (`workspaceAccess`, as the thumbnail route): no session 401, not a member or
// no such workspace 404, its organization not unlocked in this session 403. Every member, every role (E2), an archived
// workspace too (a read), and the help's example (its router answers the reads; everyone is its Reader). `state` is
// `live` (the default) or a live baseline's id; `format` is `yaml` (the default), `json` or `schema` (the format's JSON
// Schema, the same for every workspace); `date` is the browser's day for the file name (`yyyy-mm-dd`). The file is made
// on the server from one read (`readModelExport`) and streamed, so Vercel's 4.5 MB response limit does not apply.
// A request that is not one: 400; a baseline that is gone or another workspace's: 404.

import { readModelExport, modelExportSchemaText, modelExportText } from "@/compose/model-export";
import { getSession } from "@/app/_lib/session";
import { workspaceAccess } from "@/app/_lib/shell";
import { withTiming } from "@/app/_lib/timing";
import { composedStore } from "@/app/_lib/documents";
import { textStream } from "@/ui/text-stream";
import { modelExportName } from "@/domain/export/file-name";
import { isUuid } from "@/domain/ids";

const HEADERS = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const TYPES = { yaml: "application/yaml; charset=utf-8", json: "application/json; charset=utf-8", schema: "application/schema+json; charset=utf-8" } as const;

export async function GET(request: Request, ctx: RouteContext<"/w/[workspaceId]/model-export">): Promise<Response> {
  // with INFOMAPPER_TIMING=1 one log line of numbers per export (no id, word or name)
  return withTiming(
    () => exportModel(request, ctx),
    (summary, response) => console.log(`timing ${JSON.stringify({ route: "model-export", status: response.status, ...summary })}`),
  );
}

async function exportModel(request: Request, ctx: RouteContext<"/w/[workspaceId]/model-export">): Promise<Response> {
  const { workspaceId } = await ctx.params;
  const session = await getSession();
  if (!session) return new Response(null, { status: 401, headers: HEADERS });
  const access = await workspaceAccess(session.user, workspaceId, session.unlocked);
  if (access === "missing") return new Response(null, { status: 404, headers: HEADERS });
  if ("locked" in access) return new Response(null, { status: 403, headers: HEADERS });

  const params = new URL(request.url).searchParams;
  const format = params.get("format") ?? "yaml";
  const state = params.get("state") ?? "live";
  const date = params.get("date");
  if (!(format in TYPES) || (state !== "live" && !isUuid(state)) || (date !== null && !/^\d{4}-\d{2}-\d{2}$/.test(date))) return new Response(null, { status: 400, headers: HEADERS });

  if (format === "schema") return file(modelExportSchemaText(), TYPES.schema, "infomapper-model-v1.schema.json");
  const read = await readModelExport(composedStore(), access.workspace, state);
  if (!read) return new Response(null, { status: 404, headers: HEADERS });
  const ext = format as "yaml" | "json";
  // D-S7: a baseline's file carries its date; the live model's the browser's day (the file's own time as a fallback)
  const day = date ?? (read.baseline?.created_at ?? (read.file.state as { changed_at: string }).changed_at).slice(0, 10);
  return file(modelExportText(read.file, ext), TYPES[ext], modelExportName(access.workspace.name, read.baseline?.name ?? null, day, ext));
}

function file(text: string, type: string, name: string): Response {
  return new Response(textStream(text), { headers: { ...HEADERS, "Content-Type": type, "Content-Disposition": `attachment; filename="${name}"` } });
}
