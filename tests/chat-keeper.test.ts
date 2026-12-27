// S70-05 (slice 70, step 4): when the window's conversation is written, one entry of its own, and what happens when it cannot be.

import { describe, expect, it } from "vitest";
import { Keeper } from "@/app/_chat/keeper";
import { Conversation } from "@/domain/chat/conversation";
import type { KeptConversation } from "@/domain/chat/kept";
import type { ChatProvider } from "@/domain/chat/provider";
import type { KeptAt } from "@/ui/chat-history";

const says = (text: string): ChatProvider => ({
  ask: async (_, heard) => {
    if (text) heard({ t: "text", text });
    return { end: "done", raw: [], calls: [] };
  },
});
function made(answer: (entry: KeptConversation, rev: number) => KeptAt = (e, rev) => ({ id: e.id, rev: rev + 1 })) {
  const conversation = new Conversation({ agent: { system: "", tools: [] }, workspace: "W", runTool: async () => ({ ok: true, text: "" }) });
  const written: { id: string; rev: number; turns: number }[] = [];
  const keeper = new Keeper(conversation, "p", "w", async (entry, rev) => {
    written.push({ id: entry.id, rev, turns: entry.turns.length });
    return answer(entry, rev);
  });
  keeper.start();
  const ask = async (text: string) => {
    await conversation.ask("q", { about: "model" }, says(text));
    await keeper.settled();
  };
  return { conversation, keeper, written, ask };
}

describe("keeping the conversation", () => {
  it("writes it after each answer, under one id until «New»; nothing for a question without an answer", async () => {
    const { keeper, written, ask, conversation } = made();
    await ask("");
    expect(written).toEqual([]);
    await ask("One.");
    await ask("Two.");
    expect(written.map((w) => [w.rev, w.turns])).toEqual([[0, 1], [1, 2]]);
    expect(written[0]!.id).toBe(written[1]!.id);
    expect(keeper.isOpen(written[0]!.id)).toBe(true);
    keeper.fresh();
    expect(conversation.current().turns).toEqual([]);
    await ask("Three.");
    expect(written[2]).toMatchObject({ rev: 0, turns: 1 });
    expect(written[2]!.id).not.toBe(written[0]!.id);
  });

  it("goes on under the new id when another window wrote the same one", async () => {
    const { written, ask } = made((e, rev) => (rev === 1 ? { id: "branch", rev: 1 } : { id: e.id, rev: rev + 1 }));
    await ask("One.");
    await ask("Two.");
    await ask("Three.");
    expect(written[2]).toMatchObject({ id: "branch", rev: 1 });
  });

  it("deleted in another window: said, and never written again", async () => {
    const { keeper, written, ask } = made((e, rev) => (rev ? "gone" : { id: e.id, rev: 1 }));
    await ask("One.");
    expect(keeper.current()).toBeNull();
    await ask("Two.");
    expect(keeper.current()).toBe("gone");
    await ask("Three.");
    expect(written).toHaveLength(2);
    keeper.fresh();
    expect(keeper.current()).toBeNull();
  });

  it("a browser that keeps nothing: said, and the conversation goes on", async () => {
    const { keeper, ask, conversation } = made(() => null);
    await ask("One.");
    expect(keeper.current()).toBe("no_storage");
    expect(conversation.current().turns).toHaveLength(1);
  });
});
