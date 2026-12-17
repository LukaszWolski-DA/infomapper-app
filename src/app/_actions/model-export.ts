"use server";
// The model export dialog's counts (slice 61, AC-2, D-T6): what the file of the chosen state holds, counted from the same
// read and the same writer as the download (`readModelExport`), so the counts always match the file. A read: every
// member, an archived workspace too, the help's example (its router), a locked organization refused as the pages are.

import { STORE_SCHEMA } from "@/compose";
import { modelExportCounts, readModelExport, type ModelExportCounts } from "@/compose/model-export";
import { getDataStore } from "@/data";
import { BASELINE_GONE_MESSAGE } from "@/domain/baseline/names";
import { isUuid } from "@/domain/ids";
import { loadAccess } from "@/app/_lib/model-command";
import type { ActionResult } from "@/app/_lib/run-command";
import { getSession } from "@/app/_lib/session";
import { lockedRefusal } from "@/app/_lib/unlock";

export async function modelExportCountsAction(input: { workspaceId: string; state: string }): Promise<ActionResult<ModelExportCounts>> {
  const session = await getSession();
  if (!session) return { ok: false, code: "unauthenticated", message: "Your session has ended. Sign in again." };
  const store = getDataStore(STORE_SCHEMA);
  const access = await loadAccess(store, input?.workspaceId, session.user.id);
  if (!access?.member) return { ok: false, code: "not_found", message: "This workspace does not exist." };
  const locked = await lockedRefusal(store, session.unlocked, access.workspace.organization_id);
  if (locked) return locked;
  if (input.state !== "live" && !isUuid(input.state)) return { ok: false, code: "invalid", message: "The input is not valid." };
  const read = await readModelExport(store, access.workspace, input.state);
  if (!read) return { ok: false, code: "not_found", message: BASELINE_GONE_MESSAGE };
  return { ok: true, value: modelExportCounts(read.file) };
}
