// The one small interface between the chat «Ask the agent» and an AI provider (slice 70, D-T2): the conversation in, the
// answer in pieces out, its end, and a problem in the chat's own terms. No provider is named here; Anthropic's part is
// `src/app/_chat/anthropic.ts`. Pure.

/** A read tool as the provider is told about it. */
export interface ChatTool {
  readonly name: string;
  readonly description: string;
  /** JSON Schema. */
  readonly input: Readonly<Record<string, unknown>>;
}
/** What every request of a conversation begins with, unchanged from its first question to its last. */
export interface ChatAgent {
  readonly system: string;
  readonly tools: readonly ChatTool[];
}

export interface ToolCall {
  readonly id: string;
  readonly name: string;
  readonly input: Readonly<Record<string, unknown>>;
}
export interface ToolResult {
  readonly id: string;
  readonly text: string;
  /** The tool refused, with what to do instead. */
  readonly refused: boolean;
}

/** `raw`: the provider's own answer, handed back exactly as it came (its hidden reasoning is valid only so). */
export type ChatMessage =
  | { readonly by: "person"; readonly texts: readonly string[] }
  | { readonly by: "agent"; readonly raw: unknown }
  | { readonly by: "agent"; readonly text: string }
  | { readonly by: "tools"; readonly results: readonly ToolResult[] };

/** Tokens of one request: all it read, of that repeated from an earlier request at a lower price, and written. */
export interface Usage {
  readonly read: number;
  readonly repeated: number;
  readonly written: number;
}
export const NO_USAGE: Usage = { read: 0, repeated: 0, written: 0 };
export const addUsage = (a: Usage, b: Usage): Usage => ({ read: a.read + b.read, repeated: a.repeated + b.repeated, written: a.written + b.written });

export type ProviderEvent = { readonly t: "text"; readonly text: string } | { readonly t: "usage"; readonly usage: Usage };

/** Why an answer ended: complete, tools wanted, its own length, the model's room, declined by safety rules. */
export type AnswerEnd = "done" | "tools" | "too_long" | "no_room" | "declined";
export interface ProviderAnswer {
  readonly end: AnswerEnd;
  readonly raw: unknown;
  readonly calls: readonly ToolCall[];
}

export interface AskRequest extends ChatAgent {
  readonly messages: readonly ChatMessage[];
  /** False: the tools stay named, since changing them would break the conversation, but may not be called. */
  readonly mayRead: boolean;
  readonly signal: AbortSignal;
}
export interface ChatProvider {
  /** Rejects with a `ProblemError`; with anything else only when `signal` stopped it. */
  ask(request: AskRequest, heard: (event: ProviderEvent) => void): Promise<ProviderAnswer>;
}

/** What went wrong, as the window explains it. */
export type Problem =
  | { readonly kind: "resources" | "key" | "organization_key" | "not_allowed" | "retention" | "no_browsers" | "overloaded" | "connection" | "declined" | "no_room" | "empty" | "signed_out" | "other_person" | "locked" | "off" | "not_read" }
  | { readonly kind: "too_many"; readonly seconds?: number }
  | { readonly kind: "other"; readonly says: string };
export type ProblemKind = Problem["kind"];

export class ProblemError extends Error {
  constructor(readonly problem: Problem) {
    super(problem.kind);
    this.name = "ProblemError";
  }
}
