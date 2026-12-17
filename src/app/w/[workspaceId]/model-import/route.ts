// The logical model's import (slice 62, D-T6, AC-2, AC-5).
// `GET /w/{ws}/model-import?file=template|instructions|schema&day=yyyy-mm-dd`: the three files made for this workspace
// (L5): the template, the instructions for an AI agent and the JSON Schema, from one read of the workspace. The same
// access as the workspace's pages (`workspaceAccess`); the dialog is offered to Owners, Admins and Modelers, the files
// hold nothing a member cannot read.
// `POST /w/{ws}/model-import`: the dialog's import, the text and the canvas as gzipped JSON (as the source import's
// upload, slice 30's L2: a file larger than a server action's 1 MB fits Vercel's 4.5 MB request), read and planned again
// on the server and written by `importModel` in one change group and one undo step. The answer is the action result the
// dialog shows: the outcome (the toast, the view), or the domain's message, inside the dialog.

import { gunzipSync } from "node:zlib";
import { getSession } from "@/app/_lib/session";
import { workspaceAccess } from "@/app/_lib/shell";
import { serverTimingHeader, withTiming } from "@/app/_lib/timing";
import { ldmFactsOf, runModelImport } from "@/app/_lib/model-import";
import { getDataStore } from "@/data";
import { ldmFileNames, ldmInstructions, ldmSchemaText, ldmTemplate } from "@/domain/ldm/files";
import { MAX_INFLATED_BYTES, MAX_UPLOAD_BYTES, UPLOAD_TYPE } from "@/ui/import-upload";

/** A large import's write takes seconds, as the source import's (S30-05). */
export const maxDuration = 300;

const HEADERS = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const FILES = {
  template: "application/yaml; charset=utf-8",
  instructions: "text/markdown; charset=utf-8",
  schema: "application/schema+json; charset=utf-8",
} as const;
const UNREADABLE = "The upload could not be read. Try again.";
const MODEL_TOO_LARGE = "The file is too large for one import (at most 10 MB of text).";

export async function GET(request: Request, ctx: RouteContext<"/w/[workspaceId]/model-import">): Promise<Response> {
  return withTiming(
    () => files(request, ctx),
    (summary, response) => console.log(`timing ${JSON.stringify({ route: "model-import-file", status: response.status, ...summary })}`),
  );
}

async function files(request: Request, ctx: RouteContext<"/w/[workspaceId]/model-import">): Promise<Response> {
  const { workspaceId } = await ctx.params;
  const session = await getSession();
  if (!session) return new Response(null, { status: 401, headers: HEADERS });
  const access = await workspaceAccess(session.user, workspaceId, session.unlocked);
  if (access === "missing") return new Response(null, { status: 404, headers: HEADERS });
  if ("locked" in access) return new Response(null, { status: 403, headers: HEADERS });
  const params = new URL(request.url).searchParams;
  const file = params.get("file") ?? "";
  const day = params.get("day") ?? new Date().toISOString().slice(0, 10);
  if (!(file in FILES) || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return new Response(null, { status: 400, headers: HEADERS });
  const facts = await ldmFactsOf(getDataStore(), access.workspace, day);
  const names = ldmFileNames(access.workspace.name);
  const [text, name] =
    file === "template" ? [ldmTemplate(facts), names.template] : file === "instructions" ? [ldmInstructions(facts), names.instructions] : [ldmSchemaText(facts), names.schema];
  return new Response(text, { headers: { ...HEADERS, "Content-Type": FILES[file as keyof typeof FILES], "Content-Disposition": `attachment; filename="${name}"` } });
}

export async function POST(request: Request, ctx: RouteContext<"/w/[workspaceId]/model-import">): Promise<Response> {
  let bytes = { gzipped: 0, inflated: 0 };
  return withTiming(
    () => receive(request, ctx, (b) => (bytes = b)),
    (summary, r) => {
      console.log(`timing ${JSON.stringify({ route: "model-import", ...summary, ...bytes })}`);
      r.headers.set("Server-Timing", serverTimingHeader(summary));
    },
  );
}

async function receive(request: Request, ctx: RouteContext<"/w/[workspaceId]/model-import">, sizes: (b: { gzipped: number; inflated: number }) => void): Promise<Response> {
  const { workspaceId } = await ctx.params;
  const refuse = (message: string, status: number) => Response.json({ ok: false, code: "invalid", message }, { status });
  if (request.headers.get("content-type") !== UPLOAD_TYPE) return refuse(UNREADABLE, 415);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_UPLOAD_BYTES) return refuse(MODEL_TOO_LARGE, 413);
  const body = Buffer.from(await request.arrayBuffer());
  if (body.byteLength > MAX_UPLOAD_BYTES) return refuse(MODEL_TOO_LARGE, 413);
  let text: string;
  try {
    text = gunzipSync(body, { maxOutputLength: MAX_INFLATED_BYTES }).toString("utf8");
    sizes({ gzipped: body.byteLength, inflated: Buffer.byteLength(text) });
  } catch (e) {
    if ((e as { code?: string }).code === "ERR_BUFFER_TOO_LARGE") return refuse(MODEL_TOO_LARGE, 413);
    return refuse(UNREADABLE, 400);
  }
  let input: unknown;
  try {
    input = JSON.parse(text);
  } catch {
    return refuse(UNREADABLE, 400);
  }
  return Response.json(await runModelImport(workspaceId, input));
}
