// The chat's database on the person's device (slice 70, D-T11): IndexedDB with two stores, the remembered keys
// (`chat-store.ts`) and the conversations (`chat-history.ts`). Nothing here is ever sent anywhere. A browser that keeps nothing
// (a private window, storage turned off) answers null, never an error: the chat works without it.

const NAME = "infomapper-chat";
const VERSION = 1;
export const KEYS = "keys";
export const CONVERSATIONS = "conversations";
/** The conversations' index: a person's of one workspace. */
export const OF = "of";

/** The database; null when the browser keeps none; `empty`, with `existing`, when it was never made. */
function open(existing: boolean): Promise<IDBDatabase | "empty" | null> {
  return new Promise((resolve) => {
    let request: IDBOpenDBRequest;
    let never = false;
    try {
      request = indexedDB.open(NAME, VERSION);
    } catch {
      return resolve(null);
    }
    request.onupgradeneeded = () => {
      // only looking: a browser where nobody used the chat gets no database
      if (existing) {
        never = true;
        return request.transaction!.abort();
      }
      request.result.createObjectStore(KEYS, { keyPath: "person" });
      request.result.createObjectStore(CONVERSATIONS, { keyPath: "id" }).createIndex(OF, ["person", "workspace"]);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = (e) => {
      e.preventDefault();
      resolve(never ? "empty" : null);
    };
    request.onblocked = () => resolve(null);
  });
}

/** One transaction over a store: `work` starts it and answers how to read its result once all of it is written. */
export async function inStore<T>(name: string, mode: IDBTransactionMode, existing: boolean, work: (store: IDBObjectStore) => () => T): Promise<{ readonly value: T } | "empty" | null> {
  const db = await open(existing);
  if (!db || db === "empty") return db;
  try {
    return await new Promise((resolve) => {
      const tx = db.transaction(name, mode);
      const result = work(tx.objectStore(name));
      tx.oncomplete = () => resolve({ value: result() });
      tx.onerror = () => resolve(null);
      tx.onabort = () => resolve(null);
    });
  } catch {
    return null;
  } finally {
    db.close();
  }
}
