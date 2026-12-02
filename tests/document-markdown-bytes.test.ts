// Slice 41 (S41-03, S41-06; acceptance § 6): InfoDocumenter's Markdown byte for byte. The SHA-256 of the Markdown of
// `scripts/document-texts.ts`'s six documents (the demo's three, every section, every section in Polish with the column
// layout, every section in German with cards) and of a data dictionary with Source-to-target of "Performance test" (the
// large model), taken on `dev`'s code before the shared Markdown pieces moved into `src/domain/markdown/`. A later
// intended change of InfoDocumenter's Markdown updates these hashes in the same pull request, with its reason.
// Slice 43: the three "every section" documents hold Model readiness, which gained its first check "Concepts without a
// definition" (a table row and the list of the demo's concepts in scope, none of which has a definition in this demo);
// without that check they hash as before (checked when the hashes changed). The demo's three documents and Performance
// test's dictionary hold no readiness section and no concept definition: unchanged.

import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { DOCUMENT_SECTION_TYPES, DOCUMENT_TABLES, documentStateFor } from "@/compose/documents";
import { buildSeed } from "@/data/local/seed";
import { addLargeWorkspace, LARGE_IDS } from "@/data/local/seed-large";
import { workspaceSnapshotOf, type StoredRows } from "@/domain/model/workspace-model";
import type { ModuleTable } from "@/domain/types";
import { buildDocument } from "@/modules/infodocumenter/domain/document";
import { documentMarkdown } from "@/modules/infodocumenter/domain/markdown";
import { DICTIONARY_COLUMNS, DICTIONARY_ENTITY_FIELDS, S2T_COLUMNS } from "@/modules/infodocumenter/domain/sections";
import { DATE, GENERATED, demoDb, demoDocuments, documentOf, everySection, treeOf } from "./lib/markdown-documents";

const sha = (text: string) => createHash("sha256").update(text, "utf8").digest("hex");

/** The documents and their Markdown, as `scripts/document-texts.ts` writes them, and the large model's dictionary. */
function texts(): Record<string, string> {
  const db = demoDb();
  const documents = [
    ...demoDocuments(db).map((d) => ({ key: `demo-${d.name}`, definition: d })),
    { key: "every-section", definition: everySection(db) },
    { key: "every-section-pl-column", definition: everySection(db, { language: "pl", layout: "column", longTexts: "column" }) },
    { key: "every-section-de-cards", definition: everySection(db, { language: "de", layout: "cards", requirements: "table", trace: "matrix" }) },
  ];
  const out: Record<string, string> = {};
  for (const { key, definition } of documents) out[key.replace(/[^\w-]+/g, "_")] = documentMarkdown({ tree: treeOf(definition, db), name: definition.name, generated: GENERATED });

  const large = buildSeed(new Date("2026-11-21T08:00:00Z"));
  addLargeWorkspace(large, "2026-11-21T08:00:00.000Z");
  const rows = large as unknown as Record<string, unknown[]>;
  const snapshot = workspaceSnapshotOf<ModuleTable>(large as unknown as StoredRows, LARGE_IDS.workspace, Object.fromEntries(DOCUMENT_TABLES.map((t) => [t, rows[t] ?? []])) as never)!;
  const definition = {
    ...documentOf([
      { type: "dict", options: { layout: "below", columns: [...DICTIONARY_COLUMNS], entity: [...DICTIONARY_ENTITY_FIELDS] } },
      { type: "s2t", options: { columns: [...S2T_COLUMNS], unmapped: true } },
    ]),
    name: "Performance test data dictionary",
  };
  const tree = buildDocument({ definition, state: documentStateFor(snapshot), types: DOCUMENT_SECTION_TYPES, date: DATE });
  out["performance-test-dictionary"] = documentMarkdown({ tree, name: definition.name, generated: GENERATED });
  return out;
}

const EXPECTED: Readonly<Record<string, string>> = {
  "demo-Anna_s_working_dictionary": "e92725e7ad1e4435837e1b87c153c916c0e4ad975f210b227d46670664bc63c0",
  "demo-Order_management_S2T_for_the_ETL_team": "af3b908ee1757f0d4b2175b8af9611a788da86eb687073f1b329d34c79b5fa80",
  "demo-Retail_Co_data_dictionary": "4c74053e531020848a5b11856ca658499a049e0ff5eeaa83ab38878edfb7ed23",
  "every-section": "95c4cf958c7cf691e7802655073afdf7bfc4eccaf000548c2f1228d703580746",
  "every-section-de-cards": "aa2545bcff67e8fc511cf98c3b32f2dfb20084dbf45e2c463b980cb2d279130e",
  "every-section-pl-column": "e965b1a9ae88a91a414e17ea160b0a30e12cff28a45ed9abad5048bdc8d1b1df",
  "performance-test-dictionary": "4494c8fc0e7d87101d12ed21a4c74bd5b158d04844adb9f06bd475753fc1471e",
};

describe("InfoDocumenter's Markdown, byte for byte", () => {
  it("gives the same text as before the shared pieces moved", () => {
    const all = texts();
    // the large model's document is a real one: every entity of "Performance test" in it
    expect(all["performance-test-dictionary"]!.length).toBeGreaterThan(100_000);
    const hashes = Object.fromEntries(Object.entries(all).map(([k, v]) => [k, sha(v)]));
    expect(hashes).toEqual(EXPECTED);
  }, 120_000);
});
