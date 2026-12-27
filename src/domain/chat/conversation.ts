// A conversation of the chat «Ask the agent» (slice 70, step 3): the questions and answers the window shows, what the
// provider is sent, and the loop between them: ask, run the tools the agent wants, ask again, until it answers. It runs in
// the browser; the provider and the tools are given to it, so the rules here are tested without either. Pure.
//
// What the provider is sent only grows (D-T3): its hidden reasoning is valid only while everything before it stays as it was.
// So system text and tools are fixed, the date and the subject go into the newest message, and an answer that did not end
// well is left out from its own question on, or kept as the text the person saw.

import type { KeptTalk } from "./kept";
import { answerTree, linkedElements } from "./markdown";
import { deniedProblem } from "./problems";
import { addUsage, NO_USAGE, ProblemError, type ChatAgent, type ChatMessage, type ChatProvider, type Problem, type ProviderAnswer, type ToolCall, type ToolResult, type Usage } from "./provider";
import { stepText } from "./steps";
import { elementsOf, localDay, subjectBlock, type Subject, type SubjectElement } from "./subject";
import type { ToolReply } from "./tool-call";
import { CHAT_TEXTS } from "./words";

/** One question's limits (D-S7, D-T7). `reading`: tokens of what this question read, not of the conversation before it. */
export const LIMITS = { calls: 25, atOnce: 4, reading: 150_000 } as const;
/** From here on every question pays for a long conversation: the window advises a new one. */
export const LONG_CONVERSATION = 400_000;
/** What a tool answers once the question's limit is reached (Q4). */
export const LIMIT_ANSWER = "This question's reading limit is reached. Answer from what you have read, and say what you did not read.";
/** An answer's tokens before the provider has counted it. */
const tokensOf = (text: string) => Math.ceil(new TextEncoder().encode(text).length / 3);

export type TurnState = "running" | "done" | "stopped" | "too_long" | "broken";
/** A question with its answer as far as it came. */
export interface Turn {
  readonly id: number;
  readonly question: string;
  readonly subject: Subject;
  readonly text: string;
  /** The person's calendar day it was asked on. */
  readonly day: string;
  readonly steps: readonly string[];
  /** The steps that read; all that is kept of the steps of an old conversation. */
  readonly reads: number;
  readonly usage: Usage;
  readonly state: TurnState;
  /** What an earlier answer read of the model was still in front of the agent when this question was asked. */
  readonly earlier: boolean;
  /** The question's reading limit was reached. */
  readonly limited: boolean;
  /** With `broken`: why. */
  readonly problem: Problem | null;
}
export interface ConversationView {
  readonly turns: readonly Turn[];
  readonly running: boolean;
  /** The conversation has become long. */
  readonly long: boolean;
  /** Opened from those kept: the day of its last answer, and the last question it had then. */
  readonly opened: { readonly day: string; readonly after: number } | null;
}

export interface ConversationParts {
  readonly agent: ChatAgent;
  readonly workspace: string;
  readonly runTool: (call: ToolCall, signal: AbortSignal) => Promise<ToolReply>;
  readonly now?: () => Date;
}

/** A message with something a tool read: neither a refusal nor the notice of the limit. */
const readsModel = (m: ChatMessage): boolean => m.by === "tools" && m.results.some((r) => !r.refused && r.text !== LIMIT_ANSWER);

const EMPTY: ConversationView = { turns: [], running: false, long: false, opened: null };

export class Conversation {
  private view = EMPTY;
  private messages: ChatMessage[] = [];
  /** Where each question began in `messages`, to leave it out again. */
  private begins = new Map<number, number>();
  private nextId = 1;
  private abort: AbortController | null = null;
  private readonly listeners = new Set<() => void>();
  /** Every element an answer of a tool or a subject named, by id: a link may lead to these only. */
  readonly known = new Map<string, SubjectElement>();

  constructor(private readonly parts: ConversationParts) {}

  readonly subscribe = (heard: () => void): (() => void) => {
    this.listeners.add(heard);
    return () => this.listeners.delete(heard);
  };
  readonly current = (): ConversationView => this.view;

  private show(change: Partial<ConversationView>): void {
    this.view = { ...this.view, ...change };
    for (const l of this.listeners) l();
  }
  private change(id: number, change: Partial<Turn> | ((t: Turn) => Partial<Turn>)): void {
    this.show({ turns: this.view.turns.map((t) => (t.id === id ? { ...t, ...(typeof change === "function" ? change(t) : change) } : t)) });
  }

  /** Asks; nothing while an answer is on its way. */
  ask(question: string, subject: Subject, provider: ChatProvider): Promise<void> {
    if (this.view.running || !question.trim()) return Promise.resolve();
    const turn: Turn = { id: this.nextId++, question: question.trim(), subject, day: localDay(this.parts.now?.() ?? new Date()), text: "", steps: [], reads: 0, usage: NO_USAGE, state: "running", earlier: this.messages.some(readsModel), limited: false, problem: null };
    this.begins.set(turn.id, this.messages.length);
    this.show({ turns: [...this.view.turns, turn], running: true });
    return this.run(turn, provider);
  }

  /** «Try again»: the last question once more; what had arrived of its answer stays above. */
  again(provider: ChatProvider): Promise<void> {
    const last = this.takeBack();
    return last ? this.ask(last.question, last.subject, provider) : Promise.resolve();
  }

  /** «Edit the question»: the last question's words, taken out of the conversation. */
  edit(): string | null {
    return this.takeBack()?.question ?? null;
  }

  /** The last question, broken off, leaves what the provider is sent; its turn leaves the window when nothing had arrived. */
  private takeBack(): Turn | null {
    const last = this.view.turns.at(-1);
    if (this.view.running || last?.state !== "broken") return null;
    this.messages = this.messages.slice(0, this.begins.get(last.id));
    if (!last.text) this.show({ turns: this.view.turns.slice(0, -1) });
    return last;
  }

  stop(): void {
    this.abort?.abort();
  }

  /** «New»: an empty conversation. */
  clear(): void {
    this.stop();
    this.abort = null;
    this.messages = [];
    this.begins.clear();
    this.known.clear();
    this.show(EMPTY);
  }

  /** What the browser keeps of it: the questions something was answered to; null with none. */
  kept(): KeptTalk | null {
    const turns = this.view.turns.flatMap(({ question, subject, day, text, state, reads, usage, earlier, limited }) => (state !== "running" && text.trim() ? [{ question, subject, day, text, state, reads, usage, earlier, limited }] : []));
    if (!turns.length) return null;
    const elements = new Map(turns.flatMap((t) => linkedElements(answerTree(t.text, this.known))).map((e) => [e.id, e]));
    return { turns, elements: [...elements.values()] };
  }

  /** Goes on with a kept one in place of this. The provider is sent its questions and answers, and nothing that was read. */
  open({ turns, elements }: KeptTalk): void {
    this.clear();
    for (const e of [...turns.flatMap((t) => elementsOf(t.subject)), ...elements]) this.known.set(e.id.toLowerCase(), e);
    const shown = turns.map((t): Turn => {
      const id = this.nextId++;
      this.begins.set(id, this.messages.length);
      this.messages.push({ by: "person", texts: [subjectBlock(t.subject, this.parts.workspace, t.day), t.question] }, { by: "agent", text: t.text });
      return { ...t, id, steps: [], problem: null };
    });
    const last = shown.at(-1);
    this.show({ turns: shown, opened: last ? { day: last.day, after: last.id } : null });
  }

  private async run(turn: Turn, provider: ChatProvider): Promise<void> {
    const { id, subject } = turn;
    const abort = new AbortController();
    this.abort = abort;
    /** «New» or another person ended it: nothing of it is written any more. */
    const mine = () => this.abort === abort;
    const before = this.messages;
    const work: ChatMessage[] = [...before, { by: "person", texts: [subjectBlock(subject, this.parts.workspace, turn.day), turn.question] }];
    for (const e of elementsOf(subject)) this.known.set(e.id.toLowerCase(), e);

    const reading = new Reading();
    let counted = NO_USAGE; // of the requests that ended
    let now = NO_USAGE; // of the request on its way
    let text = ""; // of all requests
    let piece = ""; // of the request on its way
    let mayRead = true;

    const end = (state: TurnState, messages: ChatMessage[], problem: Problem | null = null) => {
      if (!mine()) return;
      this.messages = messages;
      this.abort = null;
      this.change(id, { state, problem });
      this.show({ running: false, long: now.read >= LONG_CONVERSATION || (this.view.long && state !== "done") });
    };
    /** What stays of an answer that did not end well: the text the person has seen, or nothing of the question. */
    const partly = (): ChatMessage[] => (piece.trim() ? [...work, { by: "agent", text: piece }] : text.trim() ? [...before, work[before.length]!, { by: "agent", text }] : before);

    try {
      for (;;) {
        piece = "";
        now = NO_USAGE;
        const answer: ProviderAnswer = await provider.ask({ ...this.parts.agent, messages: work, mayRead, signal: abort.signal }, (event) => {
          if (abort.signal.aborted) return;
          if (event.t === "usage") now = event.usage;
          else {
            piece += event.text;
            text += event.text;
          }
          this.change(id, { text, usage: addUsage(counted, now) });
        });
        abort.signal.throwIfAborted();
        counted = addUsage(counted, now);
        reading.request(now.read);

        if (answer.end === "tools" && mayRead && answer.calls.length) {
          const results = await this.read(id, answer.calls, reading, abort.signal);
          work.push({ by: "agent", raw: answer.raw }, { by: "tools", results });
          // told once that the limit is reached, and it asked again: the next request forbids reading
          mayRead = reading.refusals < 2;
          if (piece.trim()) text += "\n\n";
          continue;
        }
        if (answer.end === "declined") return end("broken", before, { kind: "declined" });
        if (answer.end === "no_room") return end("broken", partly(), { kind: "no_room" });
        if (answer.end === "too_long" && text.trim()) return end("too_long", partly());
        if (!text.trim()) return end("broken", before, { kind: "empty" });
        return end("done", answer.end === "done" && piece.trim() ? [...work, { by: "agent", raw: answer.raw }] : partly());
      }
    } catch (e) {
      if (abort.signal.aborted) return end("stopped", partly());
      abort.abort();
      end("broken", partly(), e instanceof ProblemError ? e.problem : { kind: "other", says: e instanceof Error ? e.name : "an error" });
    }
  }

  /** Runs the tools of one request, at most `LIMITS.atOnce` side by side; a call beyond the question's limit is not run. */
  private async read(id: number, calls: readonly ToolCall[], reading: Reading, signal: AbortSignal): Promise<ToolResult[]> {
    const results: ToolResult[] = [];
    let next = 0;
    let refused = false;
    // in the agent's order, whichever read ends first
    const before = this.view.turns.find((t) => t.id === id)?.steps ?? [];
    const words: string[] = [];
    const step = (i: number, says: string) => {
      words[i] = says;
      const steps = [...before, ...words.filter(() => true)];
      this.change(id, { steps, reads: steps.filter((s) => s !== CHAT_TEXTS.steps.limit).length });
    };
    const worker = async () => {
      for (let i = next++; i < calls.length; i = next++) {
        const call = calls[i]!;
        if (!reading.take()) {
          if (!refused) {
            refused = true;
            reading.refusals++;
            if (reading.refusals === 1) step(i, CHAT_TEXTS.steps.limit);
            this.change(id, { limited: true });
          }
          results[i] = { id: call.id, text: LIMIT_ANSWER, refused: false };
          continue;
        }
        const reply = await this.parts.runTool(call, signal);
        signal.throwIfAborted();
        if ("denied" in reply) throw new ProblemError(deniedProblem(reply.denied));
        if (reply.ok) for (const [elementId, kind, name] of reply.elements ?? []) this.known.set(elementId.toLowerCase(), { id: elementId, kind, name });
        const text = reply.ok ? reply.text : reply.message;
        reading.answer(text);
        step(i, reply.ok ? stepText(call, this.known) : CHAT_TEXTS.steps.nothing);
        results[i] = { id: call.id, text, refused: !reply.ok };
      }
    };
    await Promise.all(Array.from({ length: Math.min(LIMITS.atOnce, calls.length) }, worker));
    return results;
  }
}

/** How much one question has read: the calls, and the growth of what each request reads since its first. */
class Reading {
  /** Requests whose calls met the limit. */
  refusals = 0;
  private calls = 0;
  private first: number | null = null;
  private grown = 0;
  /** Answers the provider has not counted yet. */
  private waiting = 0;

  request(read: number): void {
    this.first ??= read;
    this.grown = Math.max(this.grown, read - this.first);
    this.waiting = 0;
  }
  answer(text: string): void {
    this.waiting += tokensOf(text);
  }
  /** One more call, or false at the limit. */
  take(): boolean {
    if (this.calls >= LIMITS.calls || this.grown + this.waiting >= LIMITS.reading) return false;
    this.calls++;
    return true;
  }
}
