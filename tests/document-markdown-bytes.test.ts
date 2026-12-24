// Slice 41 (S41-03, S41-06; acceptance § 6): InfoDocumenter's Markdown byte for byte. The SHA-256 of the Markdown of
// `scripts/document-texts.ts`'s six documents (the demo's three, every section, every section in Polish with the column
// layout, every section in German with cards) and of a data dictionary with Source-to-target of "Performance test" (the
// large model), taken on `dev`'s code before the shared Markdown pieces moved into `src/domain/markdown/`. A later
// intended change of InfoDocumenter's Markdown updates these hashes in the same pull request, with its reason.
// Slice 43: the three "every section" documents hold Model readiness, which gained its first check "Concepts without a
// definition" (a table row and the list of the demo's concepts in scope, none of which has a definition in this demo);
// without that check they hash as before (checked when the hashes changed). The demo's three documents and Performance
// test's dictionary hold no readiness section and no concept definition: unchanged.
// Slice 63: Model readiness lists every model check group, and the demo now has the group «Business keys in the source,
// not in the model» (Customer.customer_number, Sales Order.order_number; D-S4 a): the three "every section" documents
// change by that group's table row and its two lines; the other four hold no readiness section: unchanged.
// Slice 66: the demo's four copied keys on the many side may not be empty any more and its dimensions have business keys
// (D-S4 b, D-S9 c): "Nullable" and the diagrams' "BK" change in the six demo documents; the three "every section" ones also
// list the groups «Fact keys without a mapping» and «Dimensions without a business key». With the old seeds the demo's
// three documents hash as before (checked when the hashes changed); Performance test's dictionary: unchanged.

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
  "demo-Anna_s_working_dictionary": "ddc1ae42715a70867df2482ffbf573ffe4a2e423efb248d7714cf6bdb39c8fef",
  "demo-Order_management_S2T_for_the_ETL_team": "979b5c650ca1c54731b9b071c7e0a19c68c78f21b1bcbc4508f89c7f6f0a3d47",
  "demo-Retail_Co_data_dictionary": "489777b9fd5136c9c56c92f44ba9365fd9de03da7ef05260376c5afb3502a44d",
  "every-section": "699254c29ade9b3047e47d183d850a80ed60e237cb851c767c18330fb0273a04",
  "every-section-de-cards": "b3cc7fb5527c2d2214a16becce2e1a30e8ef326487924ee721fa6e24090bd5a1",
  "every-section-pl-column": "804a66e9ae1ef6c69ca9fb82a3d8a1173247cce1a0bb21cc7a56799223572a39",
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
