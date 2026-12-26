// What the chat «Ask the agent» keeps on the person's device (slice 70, D-T11): IndexedDB, under the person's id, in two
// stores: a remembered key, and the conversations (written from step 4 on). The app reads the signed-in person's entries
// only. Nothing here is ever sent anywhere. A browser that keeps nothing (a private window, storage turned off) answers
// null or false, never an error: the chat works without it.

const NAME = "infomapper-chat";
const VERSION = 1;
const KEYS = "keys";
const CONVERSATIONS = "conversations";

/** A remembered key with the model chosen beside it. */
export interface StoredKey {
  readonly person: string;
  readonly provider: "anthropic";
  readonly key: string;
  readonly model: string;
}

/** The database; null when the browser keeps none, or, with `existing`, when it was never made. */
function open(existing: boolean): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(NAME, VERSION);
    } catch {
      return resolve(null);
    }
    request.onupgradeneeded = () => {
      // only looking: a browser where nobody used the chat gets no database
      if (existing) return request.transaction!.abort();
      request.result.createObjectStore(KEYS, { keyPath: "person" });
      request.result.createObjectStore(CONVERSATIONS, { keyPath: "id" }).createIndex("of", ["person", "workspace"]);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = (e) => {
      e.preventDefault();
      resolve(null);
    };
    request.onblocked = () => resolve(null);
  });
}

/** One transaction over the keys; null when it did not happen. */
async function overKeys<T>(mode: IDBTransactionMode, existing: boolean, work: (keys: IDBObjectStore) => IDBRequest<T>): Promise<{ value: T } | null> {
  const db = await open(existing);
  if (!db) return null;
  try {
    return await new Promise((resolve) => {
      const tx = db.transaction(KEYS, mode);
      const request = work(tx.objectStore(KEYS));
      tx.oncomplete = () => resolve({ value: request.result });
      tx.onerror = () => resolve(null);
      tx.onabort = () => resolve(null);
    });
  } catch {
    return null;
  } finally {
    db.close();
  }
}

/** The person's remembered key, or null. */
export async function readKey(person: string): Promise<StoredKey | null> {
  const found = (await overKeys<StoredKey | undefined>("readonly", true, (keys) => keys.get(person)))?.value;
  return found?.person === person && typeof found.key === "string" ? found : null;
}

/** Remembers a key; false when this browser keeps nothing. */
export const rememberKey = async (entry: StoredKey): Promise<boolean> => (await overKeys("readwrite", false, (keys) => keys.put(entry))) !== null;

/** Forgets the person's key. The conversations stay (D-S5). */
export async function forgetKey(person: string): Promise<void> {
  await overKeys("readwrite", true, (keys) => keys.delete(person));
}
