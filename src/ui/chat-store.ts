// The keys the chat «Ask the agent» remembers on the person's device (slice 70, D-T11), each under its person's id. The app
// reads the signed-in person's only. A browser that keeps nothing answers null or false, never an error.

import { inStore, KEYS } from "./chat-db";

/** A remembered key with the model chosen beside it. */
export interface StoredKey {
  readonly person: string;
  readonly provider: "anthropic";
  readonly key: string;
  readonly model: string;
}

/** The person's remembered key, or null. */
export async function readKey(person: string): Promise<StoredKey | null> {
  const read = await inStore(KEYS, "readonly", true, (keys) => {
    const request = keys.get(person) as IDBRequest<StoredKey | undefined>;
    return () => request.result;
  });
  const found = read && read !== "empty" ? read.value : undefined;
  return found?.person === person && typeof found.key === "string" ? found : null;
}

/** Remembers a key; false when this browser keeps nothing. */
export async function rememberKey(entry: StoredKey): Promise<boolean> {
  const done = await inStore(KEYS, "readwrite", false, (keys) => {
    keys.put(entry);
    return () => true;
  });
  return done !== null;
}

/** Forgets the person's key. The conversations stay (D-S5). */
export async function forgetKey(person: string): Promise<void> {
  await inStore(KEYS, "readwrite", true, (keys) => {
    keys.delete(person);
    return () => undefined;
  });
}
