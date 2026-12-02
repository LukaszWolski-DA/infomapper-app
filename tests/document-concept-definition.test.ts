// Slice 43 (S43-03, K1 a, K2 a): a concept's definition in a document. The Model overview's concept list and the data
// dictionary's concept headings print it as plain text paragraphs (as an entity's definition), in the HTML and in
// Markdown; a concept without one prints nothing. Model readiness's first check, "Concepts without a definition", in three
// languages. The read rule for recipes saved before it: ticked where "Entities without a definition" is, until the
// section's options are next saved; a recipe without the entity check stays without it.

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { addConceptDefinitionsDemoData } from "@/compose/seed";
import { makeCtx, ids, access } from "@/domain/__fixtures__/domain";
import { sectionKinds } from "@/domain/document/sections";
import type { DocNode } from "@/domain/document/content";
import { SEED_IDS } from "@/data/local/seed";
import type { DevDb } from "@/data/local/schema";
import { createDocument, updateDocument } from "@/modules/infodocumenter/domain/commands";
import { documentMarkdown } from "@/modules/infodocumenter/domain/markdown";
import { INFODOC_SECTION_KINDS, READINESS_CHECKS, READINESS_DEFAULTS, readinessOptions } from "@/modules/infodocumenter/domain/sections";
import { upgradeDocument } from "@/modules/infodocumenter/domain/style";
import { PRESETS } from "@/modules/infodocumenter/domain/presets";
import type { DocumentDefinition } from "@/modules/infodocumenter/domain/types";
import { DocumentHtml } from "@/modules/infodocumenter/ui/document-html";
import { GENERATED, demoDb, documentOf, treeOf } from "./lib/markdown-documents";

const P1 = "Everyone we sell to: people and organisations with an account, their contact data and their addresses.";
const P2 = "A prospect without an order is a Customer too.";

const withDefinition = () => {
  const db = demoDb();
  addConceptDefinitionsDemoData(db, "2026-12-02T08:00:00.000Z");
  return db;
};
const flat = (nodes: readonly DocNode[]): DocNode[] => nodes.flatMap((x) => (x.kind === "group" ? flat(x.nodes) : [x]));
const words = (runs: readonly { text: string }[] | undefined) => (runs ?? []).map((r) => r.text).join("");
const section = (db: DevDb, sections: Parameters<typeof documentOf>[0], o: Parameters<typeof documentOf>[1] = {}) => {
  const def = documentOf(sections, o);
  const tree = treeOf(def, db);
  return { tree, nodes: tree.sections[0]!.nodes, markdown: documentMarkdown({ tree, name: def.name, generated: GENERATED }), html: renderToStaticMarkup(createElement(DocumentHtml, { tree })) };
};

describe("the Model overview's concepts (S43-03, K1 a)", () => {
  it("prints Customer's definition as plain paragraphs under its line, nothing under a concept without one", () => {
    const { nodes, markdown, html } = section(withDefinition(), [{ type: "overview", options: { stats: false } }]);
    const list = flat(nodes).find((n): n is Extract<DocNode, { kind: "list" }> => n.kind === "list" && !!n.plain)!;
    const customer = list.items.find((i) => words(i.runs).includes("Customer"))!;
    expect(customer.text!.map(words)).toEqual([P1, P2]);
    expect(list.items.filter((i) => i !== customer).every((i) => i.text === undefined)).toBe(true);
    // the HTML: under the line, the bold not printed (plain text, K1 a)
    expect(html).toContain(`<div class="dcondef"><p>${P1}</p><p>${P2}</p></div>`);
    expect(html.match(/class="dcondef"/g)).toHaveLength(1);
    // Markdown: continuation paragraphs under the concept's item
    expect(markdown).toMatch(new RegExp(`- \\*\\*Customer\\*\\*: [^\\n]+\\n\\n  ${P1.replace(/[.:]/g, "\\$&")}\\n\\n  ${P2.replace(/[.]/g, "\\$&")}`));
  });

  it("keeps a line break inside a paragraph", () => {
    const db = withDefinition();
    const c = db.concept.find((x) => x.workspace_id === SEED_IDS.wsRetailDwh && x.name === "Customer")!;
    c.description_text = "First line\nsecond line";
    const { html, markdown } = section(db, [{ type: "overview", options: { stats: false } }]);
    expect(html).toContain('<div class="dcondef"><p>First line<br/>second line</p></div>');
    expect(markdown).toContain("\n\n  First line\\\n  second line");
  });
});

describe("the data dictionary's concept headings (S43-03, K1 a)", () => {
  it("prints the definition right after the concept's heading, before its entities; nothing without one", () => {
    const { nodes, markdown } = section(withDefinition(), [{ type: "dict" }]);
    const at = nodes.findIndex((n) => n.kind === "heading" && n.level === 2 && n.text === "Customer");
    expect(nodes.slice(at + 1, at + 3).map((n) => (n.kind === "paragraph" ? words(n.runs) : n.kind))).toEqual([P1, P2]);
    expect(nodes[at + 3]!.kind).toBe("group");
    const sales = nodes.findIndex((n) => n.kind === "heading" && n.level === 2 && n.text === "Sales");
    expect(nodes[sales + 1]!.kind).toBe("group");
    expect(markdown).toContain(`### Customer\n\n${P1}\n\n${P2}\n\n`);
  });

  it("prints nothing when the dictionary is not grouped by concept", () => {
    const { nodes } = section(withDefinition(), [{ type: "dict", options: { byConcept: false } }]);
    expect(flat(nodes).some((n) => n.kind === "paragraph" && words(n.runs) === P1)).toBe(false);
  });
});

describe("Model readiness's concept check (S43-03)", () => {
  const ready = (db: DevDb, options: Record<string, unknown> = {}, o: Parameters<typeof documentOf>[1] = {}) => section(db, [{ type: "ready", options }], o).nodes;
  const checks = (nodes: readonly DocNode[]) => flat(nodes).find((n): n is Extract<DocNode, { kind: "table" }> => n.kind === "table")!;

  it("is the first check, in three languages", () => {
    expect(READINESS_CHECKS[0]).toBe("conceptDefinitions");
    for (const [language, label] of [["en", "Concepts without a definition"], ["pl", "Koncepty bez definicji"], ["de", "Konzepte ohne Definition"]] as const) {
      expect(words(checks(ready(demoDb(), {}, { language })).rows[0]!.cells[0])).toBe(label);
    }
  });

  it("lists the concepts with entities in scope and no words in their definition, by the list and the maximum", () => {
    const db = demoDb();
    const all = ready(db, { max: 5 });
    const open = flat(all).find((n): n is Extract<DocNode, { kind: "list" }> => n.kind === "list" && flat(all).some((h) => h.kind === "heading" && h.text.startsWith("Concepts without a definition")))!;
    expect(open.items.map((i) => words(i.runs))).toEqual(["Customer", "Sales", "Product", "Reference data"]);
    // Customer's definition takes it off; a definition of spaces does not
    const defined = withDefinition();
    defined.concept.find((c) => c.workspace_id === SEED_IDS.wsRetailDwh && c.name === "Sales")!.description_text = "  \n ";
    const after = ready(defined);
    expect(words(checks(after).rows[0]!.cells[1])).toBe("3");
    // the scope: only Reference data's entities, which has none
    const ref = db.concept.find((c) => c.workspace_id === SEED_IDS.wsRetailDwh && c.name === "Reference data")!;
    const scoped = section(db, [{ type: "ready" }]);
    expect(words(checks(scoped.nodes).rows[0]!.cells[1])).toBe("4");
    const one = treeOf({ ...documentOf([{ type: "ready" }]), scope: { projects: [], concepts: [ref.id], logical: true, dimensional: true, mappings: "all" } }, db);
    expect(words(checks(one.sections[0]!.nodes).rows[0]!.cells[1])).toBe("1");
    // off: not in the table
    const off = ready(db, { checks: READINESS_CHECKS.filter((c) => c !== "conceptDefinitions") });
    expect(words(checks(off).rows[0]!.cells[0])).toBe("Entities without a definition");
  });
});

describe("the read rule for recipes saved before the check (K2 a)", () => {
  const OLD = READINESS_CHECKS.filter((c) => c !== "conceptDefinitions");
  const KINDS = sectionKinds(INFODOC_SECTION_KINDS);
  const stored = (checks: readonly string[]): DocumentDefinition => {
    const r = createDocument(makeCtx(ids.actor), access("owner", { infodoc: true }), { workspaceId: ids.ws, preset: "blank" }, KINDS);
    if (!r.ok) throw new Error(r.error.message);
    const d = r.value.document;
    // a ready section as slice 42 saved it: no marker
    return { ...d, sections: [{ id: "00000000-0000-7000-8000-0000000000a1", type: "ready", on: true, heading: null, newPage: true, options: { checks: [...checks], list: true, max: 10 } }] };
  };
  const read = (d: DocumentDefinition) => (upgradeDocument(d as unknown as Record<string, unknown>) ?? d) as unknown as DocumentDefinition;

  it("reads the new check ticked where the entity check is, with the marker; never rewrites a recipe without the entity check's tick", () => {
    const old = stored(OLD);
    expect(read(old).sections[0]!.options).toEqual({ checks: ["conceptDefinitions", ...OLD], list: true, max: 10, checksVersion: 2 });
    expect(old.sections[0]!.options).not.toHaveProperty("checksVersion"); // the stored row is untouched
    const without = stored(["attributeDefinitions", "notFed"]);
    expect(read(without).sections[0]!.options).toEqual({ checks: ["attributeDefinitions", "notFed"], list: true, max: 10, checksVersion: 2 });
    // idempotent: an upgraded row needs nothing more
    expect(upgradeDocument(read(old) as unknown as Record<string, unknown>)).toBeNull();
  });

  it("stores the person's untick with the next save; it then stays unticked", () => {
    const d = read(stored(OLD));
    const r = updateDocument(makeCtx(ids.actor), access("owner", { infodoc: true }), d, { workspaceId: ids.ws, documentId: d.id, expectedVersion: d.version, section: { id: d.sections[0]!.id, options: { checks: OLD } } }, KINDS);
    if (!r.ok) throw new Error(r.error.message);
    const saved = r.value.document;
    expect(saved.sections[0]!.options).toEqual({ checks: OLD, list: true, max: 10, checksVersion: 2 });
    expect(read(saved).sections[0]!.options.checks).toEqual(OLD);
    expect(upgradeDocument(saved as unknown as Record<string, unknown>)).toBeNull();
  });

  // the sign-off preset is made from a baseline (slice 36)
  const BASELINES = [{ id: "01a0f9e9-2035-7b1a-8c35-5e1f0a7e3501", name: "Stage 1 sign-off", created_at: "2026-09-15T08:12:00.000Z" }];

  it("ticks it in new sections, new documents and every preset", () => {
    expect(READINESS_DEFAULTS.checks[0]).toBe("conceptDefinitions");
    expect(readinessOptions.parse({ checks: ["entityDefinitions"], list: true, max: 5 }).checksVersion).toBe(2);
    for (const preset of PRESETS.filter((p) => p.sections.some((s) => "type" in s && s.type === "ready"))) {
      const r = createDocument(makeCtx(ids.actor), access("owner", { infodoc: true }), { workspaceId: ids.ws, preset: preset.code }, KINDS, [], BASELINES);
      if (!r.ok) throw new Error(r.error.message);
      const options = r.value.document.sections.find((s) => s.type === "ready")!.options;
      expect(options.checks).toContain("conceptDefinitions");
      expect(options.checksVersion).toBe(2);
    }
  });
});
