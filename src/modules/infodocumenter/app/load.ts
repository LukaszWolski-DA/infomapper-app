// What InfoDocumenter's pages read (slice 25, step 4): the documents the person sees, filtered on the server so another's
// private document never reaches the browser (F15), and one document with the rights the page offers. A document the
// person does not see, or one while InfoDocumenter is off, answers null (the page's 404), never "forbidden".

import "server-only";
import type { DataStore } from "@/data";
import type { Uuid } from "@/domain/ids";
import type { WorkspaceAccess } from "@/domain/permissions";
import type { AppUser, DocLanguage } from "@/domain/types";
import { isExampleWorkspace } from "@/data";
import { canSee, documentRights, openRefusal, READ_ONLY_RIGHTS } from "../domain/rights";
import type { DocumentDefinition } from "../domain/types";
import { documentOrder } from "../domain/document-list";

/** The `?gone=` the workspace home answers with its toast (`HOME_GONE` in `src/compose/home.tsx`, step 4b). */
export const GONE_DOCUMENT = "document";

export interface DocumentListRow {
  id: Uuid;
  name: string;
  audience: string | null;
  shared: boolean;
  /** Sections that are on, a skipped one included (D10). */
  sections: number;
  author: string;
  rights: ReturnType<typeof documentRights>;
  version: number;
  /** Slice 36: the baseline it is made from, by name; null for the live model; "" when that baseline is gone. */
  baseline: string | null;
  /** Slice 36 (B5.1 a): when it was made, for "created {time}" and the order of documents of the same name. */
  created_at: string;
  /** fix/documentation-row-settings: the document's own language (null: it follows the workspace's), paper and orientation. */
  language: DocLanguage | null;
  paper: "A4" | "A3";
  orientation: "portrait" | "landscape";
}


/** The documents the person sees, by name (the same name newest first, B5.1 a): shared ones and their own private ones. */
export async function visibleDocuments(store: DataStore, access: WorkspaceAccess): Promise<DocumentListRow[]> {
  if (!access.member || !access.workspace.infodoc) return [];
  const [rows, people, baselines] = await Promise.all([
    store.modules.list(access.workspace.id, "document_definition"),
    store.users.listForWorkspace(access.workspace.id),
    // slice 36: the meta line names a document's baseline (the rows only, never a content)
    store.baselines.list(access.workspace.id),
  ]);
  return rows
    .filter((d) => canSee(access, d))
    .sort(documentOrder)
    .map((d) => ({
      id: d.id,
      name: d.name,
      audience: d.audience,
      shared: d.shared,
      sections: d.sections.filter((s) => s.on).length,
      author: nameOf(people, d.author_id),
      // fix/help-1-content (B8): the help's example offers no document control
      rights: isExampleWorkspace(access.workspace.id) ? READ_ONLY_RIGHTS : documentRights(access, d),
      version: d.version,
      baseline: d.source_kind === "baseline" ? (baselines.find((b) => b.id === d.baseline_id)?.name ?? "") : null,
      created_at: d.created_at,
      language: d.style.language,
      paper: d.style.paper,
      orientation: d.style.orientation,
    }));
}

export const nameOf = (people: readonly AppUser[], id: Uuid): string => people.find((p) => p.id === id)?.display_name ?? "someone";

/** One document the person may open, or null. */
export async function openDocument(store: DataStore, access: WorkspaceAccess, documentId: string): Promise<DocumentDefinition | null> {
  const rows = await store.modules.list(access.workspace.id, "document_definition");
  const doc = rows.find((d) => d.id === documentId);
  return doc && !openRefusal(access, doc) ? doc : null;
}
