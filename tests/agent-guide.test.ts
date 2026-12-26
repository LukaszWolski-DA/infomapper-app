// Slice 69 (D-T13): the modelling rules an agent reads. The code file is the Markdown's; every label, tool, field and example
// the rules name exists in the app, so the rules go with development; every model check the app has is in the review part.
//
// The marks in the Markdown: «label» is a text of the app as shown; `code` is a tool, a name or value of the
// export, a check's id, or an element of the help's bike rental example. A `code` with a space is a rule in SQL.

import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { AGENT_INPUTS, runAgentTool, type AgentReader } from "@/compose/agent-read";
import { documentStateFor } from "@/compose/documents";
import { modelExportFile, modelExportSchema } from "@/compose/model-export";
import { GUIDE_TOPICS } from "@/domain/agent/guide";
import { GUIDE_TEXT } from "@/domain/agent/guide-text";
import { AGENT_ANSWERS, AGENT_TOOL_NAMES } from "@/domain/agent/tools";
import { CLASSIFICATION_CODES } from "@/domain/model/classifications";
import { infoMapperGroups } from "@/domain/model/checks";
import { UNFINISHED_TEXTS } from "@/domain/model/unfinished";
import { exampleStates, EXAMPLE_WS, LIVE } from "./lib/model-export";
import { GUIDE_FILE, GUIDE_FOLDER, guideFileText, guidePart } from "../scripts/lib/guide-text";

const parts = GUIDE_TOPICS.map((t) => [t, guidePart(t)] as const);
const all = parts.map(([, text]) => text).join("\n");
const reader: AgentReader = { store: null as never, workspaces: [] };

/** The app's own source, without the help, the rules themselves, the example's rows and the tests. */
function appSource(dir = "src"): string {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((d) => {
      const p = path.posix.join(dir, d.name);
      if (d.isDirectory()) return ["src/domain/help", "src/domain/agent", "src/data/example"].includes(p) ? [] : [appSource(p)];
      return /\.tsx?$/.test(d.name) && !d.name.includes(".test.") ? [readFileSync(p, "utf8")] : [];
    })
    .join("\n");
}
/** The app's groups of model checks, empty ones too. */
const checkGroups = () => {
  const { live } = exampleStates();
  const state = documentStateFor(live);
  const input = { model: live.model, lookup: state.lookup, scope: null };
  return [...infoMapperGroups(input), ...state.modules.moduleChecks(input).flatMap((m) => m.groups)].map((g) => g.id);
};
const UNFINISHED_IDS = [...Object.keys(UNFINISHED_TEXTS).filter((k) => typeof UNFINISHED_TEXTS[k as keyof typeof UNFINISHED_TEXTS] === "object"), "semi"];

describe("the modelling rules (slice 69, AC-9)", () => {
  it("the code file is what guide:build makes of the Markdown, one file per part", () => {
    expect(readFileSync(GUIDE_FILE, "utf8").replace(/\r\n/g, "\n")).toBe(guideFileText());
    expect(readdirSync(GUIDE_FOLDER).sort()).toEqual(GUIDE_TOPICS.map((t) => `${t}.md`).sort());
    for (const [topic, text] of parts) expect(GUIDE_TEXT[topic], topic).toBe(text.trimEnd());
  });

  it("the core is short, and every part fits into one answer of any tool", () => {
    for (const [topic, text] of parts) expect(Buffer.byteLength(text), topic).toBeLessThan(topic === "core" ? 6_000 : 20_000);
  });

  it("each label it names is a text of the app", () => {
    const source = appSource();
    const labels = [...new Set([...all.matchAll(/«([^»]+)»/g)].map((m) => m[1]!))];
    expect(labels.length).toBeGreaterThan(15);
    const escaped = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // the whole text, or the text before a name the app puts in («Paste attribute “{name}”»)
    expect(labels.filter((l) => !new RegExp(`["'\`>]\\s*${escaped(l)}(\\s*["'\`<]| “\\$\\{)`).test(source))).toEqual([]);
  });

  it("each tool, field, value, check and example it names exists", () => {
    const known = new Set<string>([...AGENT_TOOL_NAMES, ...GUIDE_TOPICS, ...CLASSIFICATION_CODES, ...checkGroups(), ...UNFINISHED_IDS]);
    const add = (node: unknown): void => {
      if (Array.isArray(node)) return node.forEach(add);
      if (!node || typeof node !== "object") return;
      const n = node as Record<string, unknown>;
      if (n.properties) Object.keys(n.properties).forEach((k) => known.add(k));
      for (const v of [n.const, ...((n.enum as unknown[] | undefined) ?? [])]) if (typeof v === "string") known.add(v);
      Object.values(n).forEach(add);
    };
    add(modelExportSchema());
    for (const s of [...Object.values(AGENT_INPUTS), ...Object.values(AGENT_ANSWERS)]) add(z.toJSONSchema(s as z.ZodType, { io: "input" }));
    // the example's elements, as its export names them
    const paths = new Set<string>();
    const file = modelExportFile(exampleStates().live, LIVE) as Record<string, unknown>;
    type Named = { name: string; attributes?: Named[] };
    const cube = file.cube as Record<string, Named[]>;
    for (const e of [...(file.entities as Named[]), ...cube.facts!, ...cube.dimensions!]) {
      paths.add(e.name);
      for (const a of e.attributes ?? []) paths.add(`${e.name}.${a.name}`).add(a.name);
    }
    for (const m of file.mappings as { inputs?: { column: string }[] }[]) for (const i of m.inputs ?? []) paths.add(i.column);
    // the stereotypes are the workspace's dictionary
    for (const s of (file.dictionaries as { stereotypes: { code: string }[] }).stereotypes) known.add(s.code);

    // what is none of these: a requirement's key pattern, SQL's word, the unknown member's defaults, a text not to write
    const OTHER = new Set(["REQ-{n}", "CASE", "-1", "Unknown", "null"]);
    const named = [...new Set([...all.matchAll(/`([^`\n]+)`/g)].map((m) => m[1]!.replace(/^"(.*)"$/, "$1")))];
    const sql = (s: string) => / (>=|→|WHEN) /.test(s);
    expect(named.filter((n) => !known.has(n) && !paths.has(n) && !OTHER.has(n) && !sql(n))).toEqual([]);
  });

  it("the core names every tool, and the review part every check of the app", () => {
    for (const t of AGENT_TOOL_NAMES) expect(all, t).toContain(`\`${t}\``);
    for (const id of [...checkGroups(), ...UNFINISHED_IDS]) expect(guidePart("review"), id).toContain(`\`${id}\``);
  });

  it("is general: English, no product of one provider, no skill, no file to attach", () => {
    expect(all).not.toMatch(/\b(claude|anthropic|openai|chatgpt|skill|attach\w*)\b/i);
    expect(all).not.toMatch(/[ąćęłńóśźżäöüß]/i);
  });

  it("the tool gives a part and names the others; the core without a topic; no workspace is needed", async () => {
    const core = await runAgentTool("get_modeling_guide", {}, reader);
    expect(core).toMatchObject({ ok: true, value: { topic: "core", guide: GUIDE_TEXT.core } });
    for (const topic of GUIDE_TOPICS) {
      const answer = await runAgentTool("get_modeling_guide", { topic }, reader);
      if (!answer.ok) throw new Error(topic);
      expect(AGENT_ANSWERS.get_modeling_guide.parse(JSON.parse(answer.text))).toMatchObject({ topic, guide: GUIDE_TEXT[topic] });
      expect((answer.value as { other_topics: { topic: string }[] }).other_topics.map((t) => t.topic)).toEqual(GUIDE_TOPICS.filter((t) => t !== topic));
    }
    expect(await runAgentTool("get_modeling_guide", { topic: "poetry" }, reader)).toMatchObject({ ok: false, error: { code: "invalid" } });
    expect(await runAgentTool("get_modeling_guide", { workspace_id: EXAMPLE_WS }, reader)).toMatchObject({ ok: false });
  });
});
