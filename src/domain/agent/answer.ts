// What a tool answers (slice 65, A6): its value and that value as JSON, at most `AGENT_MAX_BYTES` of it, or a refusal the
// agent can act on. A larger answer is refused whole, never cut, with how to ask for less. Pure.

import type { NamedElement } from "../chat/tool-call";

/** About 200 KB of JSON, in UTF-8 bytes. */
export const AGENT_MAX_BYTES = 200 * 1024;
/** Slice 70: an answer in the chat, whose question may read only so much. */
export const CHAT_MAX_BYTES = 60 * 1024;

export type AgentErrorCode = "invalid" | "not_found" | "too_large";
export interface AgentError {
  readonly code: AgentErrorCode;
  readonly message: string;
}
export type AgentAnswer<T = unknown> = { readonly ok: true; readonly value: T; readonly text: string; readonly named?: readonly NamedElement[] } | { readonly ok: false; readonly error: AgentError };

export const refuse = (code: AgentErrorCode, message: string): { ok: false; error: AgentError } => ({ ok: false, error: { code, message } });

const kilobytes = (bytes: number) => Math.ceil(bytes / 1024).toLocaleString("en");

/** The value with its JSON, or the refusal with `hint`: how this tool is asked for less. */
export function sized<T>(value: T, hint: string, max = AGENT_MAX_BYTES): AgentAnswer<T> {
  const text = JSON.stringify(value);
  const bytes = new TextEncoder().encode(text).length;
  if (bytes > max) return refuse("too_large", `This answer has ${kilobytes(bytes)} kilobytes; the most is ${kilobytes(max)}. ${hint}`);
  return { ok: true, value, text };
}
