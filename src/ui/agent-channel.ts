// What the windows of one person tell each other about the chat «Ask the agent» (slice 70): a `BroadcastChannel` per person,
// since removing the key and signing out concern the chat windows of every workspace. A message never holds a key or
// anything of a model; whatever else arrives is dropped.

export const agentChannelName = (personId: string): string => `infomapper-agent:${personId}`;

const KINDS = ["key-stored", "key-removed", "signed-out"] as const;
/** `key-stored`: a key is remembered on this device now, read it there; `key-removed`: forget it; `signed-out`: the same, and stop. */
export type AgentMessage = { readonly t: (typeof KINDS)[number] };

/** The message as it arrived, or null: one known kind and nothing else. */
export function agentMessageOf(data: unknown): AgentMessage | null {
  if (!data || typeof data !== "object" || Array.isArray(data) || Object.keys(data).length !== 1) return null;
  const t = KINDS.find((k) => k === (data as { t?: unknown }).t);
  return t ? { t } : null;
}

/** Tells the person's other windows; a browser without channels has none to tell. */
export function tellAgentWindows(personId: string, message: AgentMessage): void {
  if (typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel(agentChannelName(personId));
  channel.postMessage(message);
  channel.close();
}

/** Listens until the answer is called. */
export function onAgentMessage(personId: string, heard: (message: AgentMessage) => void): () => void {
  if (typeof BroadcastChannel === "undefined") return () => undefined;
  const channel = new BroadcastChannel(agentChannelName(personId));
  channel.onmessage = (e: MessageEvent<unknown>) => {
    const message = agentMessageOf(e.data);
    if (message) heard(message);
  };
  return () => channel.close();
}
