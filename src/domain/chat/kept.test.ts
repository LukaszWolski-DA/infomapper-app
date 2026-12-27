// S70-03, S70-05 (slice 70, step 4): what the browser keeps of a conversation, going on with it, its limits, and what is copied.

import { describe, expect, it } from "vitest";
import { Conversation } from "./conversation";
import { answerMarkdown, conversationMarkdown } from "./copy";
import { beyondLimit, HISTORY, keptConversation, keptOf, newestFirst, type KeptConversation } from "./kept";
import type { AskRequest, ChatProvider, ProviderAnswer } from "./provider";

const ID = "01a1d000-0000-7000-8000-00000000000a";
const OTHER = "01a1d000-0000-7000-8000-00000000000b";
const TOOL_ANSWER = '{"secret":"what a tool answered"}';

const sent: AskRequest[] = [];
/** Reads once, then answers with this. */
const provider = (text: string, reads = true): ChatProvider => {
  let first = reads;
  return {
    ask: async (request, heard): Promise<ProviderAnswer> => {
      sent.push({ ...request, messages: [...request.messages] });
      heard({ t: "usage", usage: { read: 100, repeated: 0, written: 5 } });
      if (first) {
        first = false;
        return { end: "tools", raw: [], calls: [{ id: "t", name: "get_element", input: { element_id: ID } }] };
      }
      heard({ t: "text", text });
      return { end: "done", raw: [{ hidden: "reasoning" }], calls: [] };
    },
  };
};
const conversation = () =>
  new Conversation({ agent: { system: "S", tools: [] }, workspace: "W", now: () => new Date(2026, 11, 27), runTool: async () => ({ ok: true, text: TOOL_ANSWER, elements: [[ID, "entity", "Rental"], [OTHER, "entity", "Never linked"]] }) });
const LINK = `It is [the thing](im:${ID}).`;

describe("a kept conversation", () => {
  it("has the questions, the answers and the linked elements, never what a tool answered", async () => {
    const c = conversation();
    expect(c.kept()).toBeNull();
    await c.ask("What is it?", { about: "model" }, provider(LINK));
    const kept = c.kept()!;
    expect(kept).toMatchObject({ turns: [{ question: "What is it?", day: "2026-12-27", text: LINK, state: "done", reads: 1 }], elements: [{ id: ID, kind: "entity", name: "Rental" }] });
    expect(JSON.stringify(kept)).not.toMatch(/secret|hidden|Never linked/);
  });

  it("goes on with its questions and answers as texts, and has read nothing before", async () => {
    const [c, again] = [conversation(), conversation()];
    await c.ask("What is it?", { about: "selection", elements: [{ kind: "entity", id: OTHER, name: "Bike" }], more: 0 }, provider(LINK));
    again.open(c.kept()!);
    expect(again.current()).toMatchObject({ running: false, opened: { day: "2026-12-27", after: 1 }, turns: [{ text: LINK, steps: [], reads: 1 }] });
    expect([...again.known.keys()].sort()).toEqual([ID, OTHER]);
    await again.ask("And now?", { about: "model" }, provider("Yes.", false));
    expect(again.current().turns.at(-1)!.earlier).toBe(false);
    expect(sent.at(-1)!.messages.slice(0, 2)).toEqual([{ by: "person", texts: [expect.stringContaining('"date":"2026-12-27"'), "What is it?"] }, { by: "agent", text: LINK }]);
    expect(sent.at(-1)!.messages).toHaveLength(3);
    // a conversation that did read knows so
    await c.ask("And now?", { about: "model" }, provider("Yes.", false));
    expect(c.current().turns.at(-1)!.earlier).toBe(true);
  });

  it("is read only for its person and workspace, the newest first", () => {
    const talk = { turns: [{ question: "a\n b" }] as unknown as KeptConversation["turns"], elements: [] };
    const k = (id: string, at: string) => keptConversation(talk, { id, person: "p", workspace: "w", at });
    expect(k("1", "2026").title).toBe("a b");
    expect(keptOf(k("1", "2026"), "p", "w")).not.toBeNull();
    for (const wrong of [null, "x", {}, { ...k("1", "2026"), v: 2 }, { ...k("1", "2026"), turns: [] }, { ...k("1", "2026"), person: "q" }, { ...k("1", "2026"), workspace: "x" }]) expect(keptOf(wrong, "p", "w")).toBeNull();
    expect(newestFirst([k("1", "2026-01"), k("2", "2026-03"), k("3", "2026-02")]).map((x) => x.id)).toEqual(["2", "3", "1"]);
  });

  it("stays within its limits: the oldest go, never the one just written", () => {
    const k = (n: number, characters = 1) => ({ id: `${n}`, at: String(1000 + n), characters }) as KeptConversation;
    const many = Array.from({ length: HISTORY.conversations + 2 }, (_, n) => k(n));
    expect(beyondLimit(many, "51").sort()).toEqual(["0", "1"]);
    expect(beyondLimit(many, "0").sort()).toEqual(["1", "2"]);
    expect(beyondLimit([k(1, HISTORY.characters), k(2, 10), k(3, 10)], "3")).toEqual(["1"]);
    expect(beyondLimit([k(1, HISTORY.characters * 2)], "1")).toEqual([]);
  });
});

describe("what is copied", () => {
  const known = new Map([[ID, { kind: "attribute", id: ID, name: "Rental.unit_price" }]]);

  it("is Markdown with every linked element's id behind its name", () => {
    const text = `**From the model:** see [x](im:${ID}).\n\n| Element | Change |\n|---|---|\n| [x](im:${ID}) | \`a\\|b\` |\n| new | **add** |\n\n1. one\n   - two\n2. three\n\n\`\`\`sql\nselect 1\n\`\`\``;
    expect(answerMarkdown(text, known)).toBe(
      `**From the model** see Rental.unit_price (id ${ID}).\n\n| Element | Change |\n| --- | --- |\n| Rental.unit_price (id ${ID}) | \`a\\|b\` |\n| new | **add** |\n\n1. one\n   - two\n2. three\n\n\`\`\`\nselect 1\n\`\`\``,
    );
  });

  it("writes no id this conversation does not have from InfoMapper", () => {
    expect(answerMarkdown(`[made up](im:${OTHER}), ${OTHER}, \`${OTHER}\` and ${ID}`, known)).toBe(`made up, (unchecked id), \`(unchecked id)\` and ${ID}`);
  });

  it("writes a break as <br> in a table's cell and as a line break elsewhere, and other HTML as text", async () => {
    const text = `One<br>two<BR />\nthree<br>\n\n| Element | Change |\n|---|---|\n| [x](im:${ID}) | a<br/>**b** |\n| c | <br onclick="x()"> |\n\n<br>\nend`;
    const copied = `One\\\ntwo\\\nthree\n\n| Element | Change |\n| --- | --- |\n| Rental.unit_price (id ${ID}) | a<br>**b** |\n| c | \\<br onclick="x()"> |\n\nend`;
    expect(answerMarkdown(text, known)).toBe(copied);
    const c = conversation();
    await c.ask("Why?", { about: "model" }, provider("| A |\n|---|\n| a<br>b |"));
    expect(conversationMarkdown(c.current().turns, c.known)).toBe("## Why?\n\nAbout: Whole model\n\n| A |\n| --- |\n| a<br>b |\n");
  });

  it("is the whole conversation with what each question was about", async () => {
    const c = conversation();
    await c.ask("What\nis it?", { about: "model" }, provider(LINK));
    expect(conversationMarkdown(c.current().turns, c.known)).toBe(`## What is it?\n\nAbout: Whole model\n\nIt is Rental (id ${ID}).\n`);
  });
});
