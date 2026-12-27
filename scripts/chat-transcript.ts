// npx tsx scripts/chat-transcript.ts (slice 70, step 3): writes `docs/prd/slice-70-transcript.md`, word for word what the chat
// «Ask the agent» sends to the provider for two questions of one conversation on the help's example, the second about a canvas. The app's own conversation, provider module
// and read tools run here; only the provider's answers are made up (`fetch` is the script's own). No request leaves the
// machine, no key is written.

import { writeFileSync } from "node:fs";
import { canvasElements, type AgentCard } from "../src/app/_panels/agent-elements";
import { indexModel } from "../src/app/_panels/model-index";
import { anthropicProvider } from "../src/app/_chat/anthropic";
import { STORE_SCHEMA } from "../src/compose";
import { CHAT_AGENT, runAgentTool } from "../src/compose/agent-read";
import { EXAMPLE_IDS, exampleId } from "../src/data/example/ids";
import { exampleStore } from "../src/data/example/store";
import { CHAT_MAX_BYTES } from "../src/domain/agent/answer";
import { Conversation } from "../src/domain/chat/conversation";
import { mainView, NO_SUBJECT, subjectOf, withView } from "../src/domain/chat/subject";
import type { ToolReply } from "../src/domain/chat/tool-call";
import { buildRequirementIndex } from "../src/domain/model/requirement-index";
import type { ModuleView } from "../src/ui/modules";
import { streamOf, type StubAnswer } from "../e2e/slice-70/sse";

const FILE = "docs/prd/slice-70-transcript.md";
const SHOWN = 1_500;
const QUESTION = "Where does this come from, and what does it feed?";
const ABOUT_CANVAS = "Check these together: are keys, relationships and mappings consistent?";
const CANVAS = EXAMPLE_IDS.canvas("linking");
const PRICE = exampleId("attribute:rental.price");

type Sent = { url: string; headers: [string, string][]; body: Record<string, unknown> & { system: { text: string }[]; tools: unknown[]; messages: { role: string; content: Record<string, unknown>[] }[] } };

async function main() {
  const store = exampleStore(STORE_SCHEMA);
  const workspace = (await store.workspaces.get(EXAMPLE_IDS.workspace))!;
  const replies: StubAnswer[] = [
    { blocks: [{ thinking: true }, { tool: "get_element", input: { element_id: PRICE } }, { tool: "get_lineage", input: { element_id: PRICE } }] },
    { blocks: [{ text: `**From the model:** [Rental.price](im:${PRICE}) is filled from the booking system.` }], cached: 9_000 },
    { blocks: [{ text: "**From the model:** I find nothing that contradicts itself here." }], cached: 12_000 },
  ];
  const sent: Sent[] = [];
  const send = (async (url: unknown, init?: RequestInit) => {
    const headers = [...new Headers(init!.headers)].map(([k, v]): [string, string] => [k, v.includes("made-up") ? "(the person's key)" : v]);
    sent.push({ url: String(url), headers, body: JSON.parse(String(init!.body)) as Sent["body"] });
    return new Response(streamOf(replies.shift()!, sent.length).join(""), { headers: { "content-type": "text/event-stream" } });
  }) as typeof fetch;

  const conversation = new Conversation({
    agent: CHAT_AGENT,
    workspace: workspace.name,
    now: () => new Date(2026, 11, 27),
    runTool: async ({ name, input }): Promise<ToolReply> => {
      const answer = await runAgentTool(name, { ...input, workspace_id: workspace.id }, { store, workspaces: [workspace], chat: true, maxBytes: CHAT_MAX_BYTES });
      return answer.ok ? { ok: true, text: answer.text, elements: answer.named } : { ok: false, message: answer.error.message };
    },
  });
  await conversation.ask(QUESTION, { about: "selection", elements: [{ kind: "attribute", id: PRICE, name: "Rental.price" }], more: 0 }, anthropicProvider({ key: "sk-ant-made-up", model: "claude-sonnet-5-6" }, send));
  const [turn] = conversation.current().turns;
  if (turn?.state !== "done" || sent.length !== 2) throw new Error(`The question ended as ${turn?.state}, ${sent.length} requests`);

  // the second question: nothing is selected, so it is about the open canvas, read as the canvas's page reads it
  const { model, requirements, requirementLinks, canvases, canvasItems, modules: rows } = (await store.snapshot(workspace.id, ["cube_entity"]))!;
  const placed = canvasItems.filter((i) => i.canvas_id === CANVAS && i.deleted_at === null);
  const cards = placed.flatMap((i): AgentCard[] => {
    const targetId = i.entity_id ?? i.source_table_id;
    return targetId ? [{ id: i.id, kind: i.entity_id ? "ent" : "src", targetId }] : [];
  });
  const modules = { data: { infocube: { cubeEntities: rows.cube_entity } } } as unknown as ModuleView;
  const elements = canvasElements({ ix: indexModel(model), rx: buildRequirementIndex(requirements, requirementLinks, model) }, cards, (id) => placed.some((i) => i.requirement_id === id), modules);
  const canvas = canvases.find((c) => c.id === CANVAS)!;
  await conversation.ask(ABOUT_CANVAS, subjectOf(withView(NO_SUBJECT, mainView({ id: canvas.id, name: canvas.name }, null, [], elements))), anthropicProvider({ key: "sk-ant-made-up", model: "claude-sonnet-5-6" }, send));
  if ((sent.length as number) !== 3 || conversation.current().turns[1]?.state !== "done") throw new Error("The second question did not end");

  const [first, second, third] = sent as [Sent, Sent, Sent];
  const fixed = (s: Sent) => JSON.stringify([s.body.system, s.body.tools]);
  if (fixed(first) !== fixed(second) || fixed(first) !== fixed(third)) throw new Error("system and tools changed");
  const { system, tools, messages, ...rest } = first.body;
  const block = (lang: string, text: string) => `\`\`\`\`${lang}\n${text}\n\`\`\`\``;
  const json = (v: unknown) => block("json", JSON.stringify(v, null, 2));
  // each answer of a tool is long: its beginning, and how much there was
  const shortened = second.body.messages.slice(messages.length).map((m) => ({ ...m, content: m.content.map((c) => (typeof c.content === "string" && c.content.length > SHOWN ? { ...c, content: `${c.content.slice(0, SHOWN)} … (shortened here: ${c.content.length} characters in all)` } : c)) }));

  writeFileSync(
    FILE,
    `# What a question sends to the provider

Made by \`npx tsx scripts/chat-transcript.ts\` (slice 70, steps 3 and 3b), linked from [the record](slice-70-acceptance.md). The app's own
code ran on the help's example, with **Rental.price** selected and the question “${QUESTION}”. The provider's answers
are made up by the script; no request left the machine. The key is shown as «(the person's key)». Nothing else is left out
or changed, except that a tool's long answer is shortened where it says so.

The question took two requests, both to \`POST ${first.url}\`: the first with the question, the second with what the two
tools answered. A second question, about a canvas, follows in part 4.

## 1. The first request

### Headers the app and the provider's library set

The script ran outside a browser: in one, the last lines name it and \`user-agent\` is the browser's own.

${first.headers.map(([k, v]) => `- \`${k}: ${v}\``).join("\n")}

### Everything but the system text, the tools and the messages

${json(rest)}

### The system text

${JSON.stringify(system).length} characters as JSON, in one block with \`cache_control: {"type":"ephemeral"}\`. It is the same for every question,
person and workspace.

${block("markdown", system[0]!.text)}

### The tools

${json(tools)}

### The messages: the subject, then the question

${json(messages)}

## 2. The second request

The same headers, system text and tools, byte for byte, and the first message again (its cache mark moves on with the
conversation). Added after it: the provider's own answer, handed back as it came, and what the two tools answered.

${json(shortened)}

## 3. What the person then sees

- The steps: ${turn.steps.map((s) => `«${s}»`).join(", ")}, «Rules used: InfoMapper»
- The answer as it came: \`${turn.text}\`. The element's link is drawn with InfoMapper's own name for that id.

## 4. A second question, about a canvas

Nothing is selected now, and the canvas **${canvas.name}** is open: the question “${ABOUT_CANVAS}” carries its
${elements.length} cards. The same headers, system text and tools, and every message before it, unchanged but for the cache mark. Added after them:
the first answer as it came, the subject and the question.

${json(third.body.messages.slice(second.body.messages.length))}
`,
  );
  console.log(`${FILE}: 3 requests, the system text ${system[0]!.text.length} characters, the tools ${JSON.stringify(tools).length}`);
}
void main();
