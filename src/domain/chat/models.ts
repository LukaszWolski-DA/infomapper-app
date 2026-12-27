// The models a person may choose in the chat «Ask the agent» (slice 70), of the one provider it speaks to now: the
// provider's id, the name shown, and what to know before choosing it. Another model is one more entry.

export interface ChatModel {
  readonly id: string;
  readonly name: string;
  readonly note?: string;
}

export const CHAT_MODELS: readonly ChatModel[] = [
  { id: "claude-haiku-5-5", name: "Claude Haiku 5.5" },
  { id: "claude-sonnet-5-6", name: "Claude Sonnet 5.6" },
  { id: "claude-opus-5-6", name: "Claude Opus 5.6", note: "Works only if your Anthropic account keeps data for 30 days." },
];
export const DEFAULT_CHAT_MODEL = "claude-sonnet-5-6";

/** The model of an id, or the default one: a remembered id may be gone from the list. */
export const chatModel = (id: string | null | undefined): ChatModel => CHAT_MODELS.find((m) => m.id === id) ?? CHAT_MODELS.find((m) => m.id === DEFAULT_CHAT_MODEL)!;

/** Whether a key begins as the provider's keys do; a hint in the dialog, never a refusal. */
export const looksLikeKey = (key: string): boolean => /^sk-ant-/.test(key);
