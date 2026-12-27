// Anthropic's answers as its API streams them (slice 70, D-T12), for the tests and the transcript only: nothing in `src/`
// knows this file. Shared by the e2e stub, the unit tests and `scripts/chat-transcript.ts`.

export type StubBlock = { thinking: true } | { text: string } | { tool: string; input: Record<string, unknown> };
export interface StubAnswer {
  readonly blocks: readonly StubBlock[];
  /** `tool_use` with a tool among the blocks, else `end_turn`. */
  readonly stop?: string;
  readonly input?: number;
  readonly cached?: number;
  readonly output?: number;
}

const event = (type: string, data: Record<string, unknown>) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;

/** The stream's events one by one; `id` keeps the tools' ids apart between requests. */
export function streamOf({ blocks, stop, input = 900, cached = 0, output = 120 }: StubAnswer, id = 1): string[] {
  const events = [event("message_start", { message: { id: `msg_stub_${id}`, type: "message", role: "assistant", model: "stub", content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: input, cache_creation_input_tokens: 0, cache_read_input_tokens: cached, output_tokens: 1 } } })];
  blocks.forEach((b, index) => {
    const delta = (d: Record<string, unknown>) => events.push(event("content_block_delta", { index, delta: d }));
    if ("thinking" in b) {
      events.push(event("content_block_start", { index, content_block: { type: "thinking", thinking: "", signature: "" } }));
      delta({ type: "signature_delta", signature: `stub-signature-${id}-${index}` });
    } else if ("text" in b) {
      events.push(event("content_block_start", { index, content_block: { type: "text", text: "" } }));
      for (const piece of b.text.match(/[\s\S]{1,40}/g) ?? []) delta({ type: "text_delta", text: piece });
    } else {
      events.push(event("content_block_start", { index, content_block: { type: "tool_use", id: `toolu_stub_${id}_${index}`, name: b.tool, input: {} } }));
      delta({ type: "input_json_delta", partial_json: JSON.stringify(b.input) });
    }
    events.push(event("content_block_stop", { index }));
  });
  events.push(event("message_delta", { delta: { stop_reason: stop ?? (blocks.some((b) => "tool" in b) ? "tool_use" : "end_turn"), stop_sequence: null }, usage: { output_tokens: output } }));
  events.push(event("message_stop", {}));
  return events;
}

export const errorBody = (type: string, message: string, code?: string) => ({ type: "error", error: { type, message, ...(code ? { details: { error_code: code } } : {}) }, request_id: "req_stub" });
export const errorEvent = (type: string, message: string) => `event: error\ndata: ${JSON.stringify(errorBody(type, message))}\n\n`;
