"use client";

// Anthropic behind the chat's one interface (slice 70, D-T2, D-T8): the official SDK in the browser, only its part for
// messages (about 44 KB compressed; the whole SDK has 104), loaded with the chat's window alone. The key goes from here to
// `https://api.anthropic.com` and nowhere else; the SDK writes no log.
//
// Two things keep a long question cheap: a fixed mark for the cache after tools and system text, and one that moves with the
// conversation, on its last two messages of ours, so a request finds what the one before it stored.

import { BaseAnthropic } from "@anthropic-ai/sdk/client";
import { APIConnectionError, APIError, APIUserAbortError } from "@anthropic-ai/sdk/core/error";
import { Messages, type ContentBlock, type ContentBlockParam, type MessageParam, type MessageStreamParams, type Usage as SdkUsage } from "@anthropic-ai/sdk/resources/messages/messages";
import { problemOf, passes, type Refusal } from "@/domain/chat/problems";
import { ProblemError, type AnswerEnd, type AskRequest, type ChatMessage, type ChatProvider, type Usage } from "@/domain/chat/provider";
import { PROVIDER_ORIGINS } from "@/domain/csp";

/** An answer's most tokens, its thinking included. */
const MAX_TOKENS = 32_000;
/** How long to wait before asking an overloaded provider again, in ms. */
const AGAIN = [1_000, 3_000];
const CACHED = { cache_control: { type: "ephemeral" } } as const;

const ENDS: Readonly<Record<string, AnswerEnd>> = { tool_use: "tools", max_tokens: "too_long", model_context_window_exceeded: "no_room", refusal: "declined" };

function contentOf(m: ChatMessage): ContentBlockParam[] {
  if (m.by === "person") return m.texts.map((text) => ({ type: "text", text }));
  if (m.by === "tools") return m.results.map((r) => ({ type: "tool_result", tool_use_id: r.id, content: r.text, ...(r.refused ? { is_error: true } : {}) }));
  return "raw" in m ? (m.raw as ContentBlockParam[]) : [{ type: "text", text: m.text }];
}

/** The request as Anthropic's API takes it. */
export function requestOf({ system, tools, messages, mayRead }: Omit<AskRequest, "signal">, model: string): MessageStreamParams {
  const ours = messages.flatMap((m, i) => (m.by === "agent" ? [] : [i])).slice(-2);
  return {
    model,
    max_tokens: MAX_TOKENS,
    thinking: { type: "adaptive" },
    output_config: { effort: "medium" },
    system: [{ type: "text", text: system, ...CACHED }],
    tools: tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.input as { type: "object" } })),
    ...(mayRead ? {} : { tool_choice: { type: "none" as const } }),
    messages: messages.map((m, i): MessageParam => {
      const content = contentOf(m);
      if (ours.includes(i)) content[content.length - 1] = { ...content.at(-1)!, ...CACHED } as ContentBlockParam;
      return { role: m.by === "agent" ? "assistant" : "user", content };
    }),
  };
}

const usageOf = (u: Pick<SdkUsage, "input_tokens" | "output_tokens" | "cache_creation_input_tokens" | "cache_read_input_tokens">): Usage => ({
  read: u.input_tokens + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0),
  repeated: u.cache_read_input_tokens ?? 0,
  written: u.output_tokens,
});

export function refusalOf(e: APIError): Refusal {
  const asked = Number.parseFloat(e.headers?.get("retry-after") ?? "");
  return { status: e.status ?? null, type: e.type, code: e.errorCode, message: e.apiMessage ?? "", wait: Number.isFinite(asked) ? asked : null };
}

const pause = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    signal.addEventListener("abort", done);
  });

export function anthropicProvider({ key, model }: { key: string; model: string }, send?: typeof fetch): ChatProvider {
  // the person's own key in their own browser: what the SDK warns of, a key of ours in everyone's page, is not the case
  const client = new BaseAnthropic({ apiKey: key, baseURL: PROVIDER_ORIGINS.anthropic, dangerouslyAllowBrowser: true, maxRetries: 0, logLevel: "off", ...(send ? { fetch: send } : {}) });
  const messages = new Messages(client);
  return {
    async ask(request, heard) {
      const { signal } = request;
      const body = requestOf(request, model);
      for (let attempt = 0; ; attempt++) {
        let begun = false;
        try {
          const stream = messages.stream(body, { signal });
          stream.on("streamEvent", (event, snapshot) => {
            begun = true;
            if (event.type === "message_start" || event.type === "message_delta") heard({ t: "usage", usage: usageOf(snapshot.usage) });
          });
          stream.on("text", (text) => heard({ t: "text", text }));
          const message = await stream.finalMessage();
          const end = ENDS[message.stop_reason ?? ""] ?? "done";
          return {
            end,
            raw: message.content,
            // a call in an answer cut off by its length may be half a call
            calls: end === "tools" ? message.content.flatMap((b: ContentBlock) => (b.type === "tool_use" ? [{ id: b.id, name: b.name, input: (b.input ?? {}) as Record<string, unknown> }] : [])) : [],
          };
        } catch (e) {
          if (signal.aborted || e instanceof APIUserAbortError) throw e;
          // no answer at all, or a stream that ended before its end
          if (e instanceof APIConnectionError || !(e instanceof APIError)) throw new ProblemError({ kind: "connection" });
          const refusal = refusalOf(e);
          const wait = AGAIN[attempt];
          if (begun || wait === undefined || !passes(refusal)) throw new ProblemError(problemOf(refusal));
          await pause(wait, signal);
          signal.throwIfAborted();
        }
      }
    },
  };
}
