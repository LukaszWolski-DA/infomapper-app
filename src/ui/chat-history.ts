// The conversations the chat «Ask the agent» keeps on the person's device (slice 70, Q3): per person and workspace, each an
// entry of its own, so two windows never write over each other's. Every write looks and writes in one transaction.

import { beyondLimit, keptOf, newestFirst, type KeptConversation } from "@/domain/chat/kept";
import { uuidv7 } from "@/domain/ids";
import { CONVERSATIONS, inStore, OF } from "./chat-db";

/** The person's conversations about a workspace, the newest first; null when this browser keeps nothing. */
export async function listConversations(person: string, workspace: string): Promise<KeptConversation[] | null> {
  const read = await inStore(CONVERSATIONS, "readonly", true, (store) => {
    const request = store.index(OF).getAll([person, workspace]) as IDBRequest<unknown[]>;
    return () => request.result;
  });
  if (!read) return null;
  return read === "empty" ? [] : newestFirst(read.value.flatMap((raw) => keptOf(raw, person, workspace) ?? []));
}

/** Where a conversation was written; `gone`: it was deleted meanwhile and stays so; null: this browser keeps nothing. */
export type KeptAt = { readonly id: string; readonly rev: number } | "gone" | null;

/**
 * Writes a conversation. `rev`: what this window wrote last, 0 for a new one. When another window went on with the same one
 * meanwhile, both stay: this one is written as a new entry. The oldest beyond the limit go.
 */
export async function keepConversation(entry: KeptConversation, rev: number): Promise<KeptAt> {
  const done = await inStore(CONVERSATIONS, "readwrite", false, (store) => {
    let at: KeptAt = "gone";
    const found = store.get(entry.id) as IDBRequest<KeptConversation | undefined>;
    found.onsuccess = () => {
      const now = found.result;
      if (!now && rev > 0) return;
      at = now && now.rev !== rev ? { id: uuidv7(), rev: 1 } : { id: entry.id, rev: rev + 1 };
      const { id } = at;
      store.put({ ...entry, ...at });
      const all = store.index(OF).getAll([entry.person, entry.workspace]) as IDBRequest<unknown[]>;
      all.onsuccess = () => {
        for (const old of beyondLimit(all.result.flatMap((raw) => keptOf(raw, entry.person, entry.workspace) ?? []), id)) store.delete(old);
      };
    };
    return () => at;
  });
  return done && done !== "empty" ? done.value : null;
}

export async function forgetConversation(id: string): Promise<void> {
  await inStore(CONVERSATIONS, "readwrite", true, (store) => {
    store.delete(id);
    return () => undefined;
  });
}

/** «Delete all»: the person's about this workspace; the other workspaces' stay. */
export async function forgetConversations(person: string, workspace: string): Promise<void> {
  await inStore(CONVERSATIONS, "readwrite", true, (store) => {
    const keys = store.index(OF).getAllKeys([person, workspace]);
    keys.onsuccess = () => keys.result.forEach((key) => store.delete(key));
    return () => undefined;
  });
}
