"use client";

// The conversation in the chat's window (slice 70, step 3): the questions with their answers, what the next one is about, and
// the field. It knows no key: it asks through what the window gives it.

import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Conversation, ConversationView, Turn } from "@/domain/chat/conversation";
import { subjectText, type SubjectState } from "@/domain/chat/subject";
import type { KnownElements } from "@/domain/chat/steps";
import { CHAT_TEXTS } from "@/domain/chat/words";
import { Button } from "@/ui/components/button";
import { DISCLOSURE_HEADER } from "@/ui/components/disclosure";
import { Textarea } from "@/ui/components/input";
import { cn } from "@/ui/lib/utils";
import { Answer } from "./answer";
import { ProblemBox, type NextStep } from "./problem-box";
import { SubjectBar } from "./subject-bar";

const T = CHAT_TEXTS;
const count = (n: number) => n.toLocaleString("en-US");
/** This near the end, in px, the log follows an answer as it grows. */
const NEAR_END = 60;

export interface TalkProps {
  readonly conversation: Conversation;
  readonly view: ConversationView;
  readonly draft: string;
  readonly setDraft: (text: string) => void;
  readonly subject: SubjectState;
  readonly setSubject: (change: (now: SubjectState) => SubjectState) => void;
  readonly send: (question: string) => void;
  readonly step: (step: NextStep) => void;
  /** The key or the model is another than the last question's. */
  readonly changed: boolean;
  readonly note?: string;
}

export function Talk({ conversation, view, draft, setDraft, subject, setSubject, send, step, changed, note }: TalkProps) {
  const { turns, running, long } = view;
  const log = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const follow = useRef(true);
  const last = turns.at(-1);
  // a new question shows itself; an answer is followed while the person reads at its end
  useLayoutEffect(() => {
    follow.current = true;
  }, [last?.id]);
  useLayoutEffect(() => {
    const el = log.current;
    if (el && follow.current) el.scrollTop = el.scrollHeight;
  }, [turns, long]);
  useEffect(() => field.current?.focus(), []);

  const ask = (question: string) => {
    if (running || !question.trim()) return;
    send(question);
    field.current?.focus();
  };
  return (
    <>
      <div
        ref={log}
        role="log"
        aria-label={T.agent}
        aria-busy={running}
        tabIndex={0}
        onScroll={(e) => {
          const el = e.currentTarget;
          follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_END;
        }}
        className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-3 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-im-logical"
        data-testid="log-chat"
      >
        {turns.length === 0 ? (
          <div className="m-auto grid max-w-[46ch] justify-items-center gap-3 py-6 text-center">
            <h2 className="m-0 text-title font-semibold">{T.ready.title}</h2>
            <p className="m-0 text-im-ink-2">{T.ready.text}</p>
            {note && <p className="m-0 text-small text-im-ink-3">{note}</p>}
          </div>
        ) : (
          turns.map((t) => <TurnView key={t.id} turn={t} known={conversation.known} last={t === last} changed={t === last && changed} step={step} ask={ask} />)
        )}
        {long && (
          <div className="flex flex-wrap items-center gap-2 rounded-md bg-im-panel p-3 text-im-ink-2" data-testid="box-chat-long">
            <span className="min-w-0 flex-1 basis-60">{T.ask.long}</span>
            <Button size="sm" onClick={() => step("fresh")}>
              {T.ask.fresh}
            </Button>
          </div>
        )}
      </div>
      <SubjectBar state={subject} onChange={setSubject} />
      <div className="grid gap-2 px-3 pt-2 pb-3">
        {!running && turns.length === 0 && (
          <div className="flex flex-wrap gap-1.5" data-testid="list-chat-ideas">
            {T.ask.ideas.map((idea) => (
              <Button key={idea} size="sm" className="h-auto min-h-7 max-w-full py-1 text-left whitespace-normal" onClick={() => ask(idea)}>
                {idea}
              </Button>
            ))}
          </div>
        )}
        <div className="flex items-end gap-2">
          <Textarea
            ref={field}
            value={draft}
            rows={2}
            aria-label={T.ask.field}
            placeholder={T.ask.field}
            className="max-h-40 min-h-control-md flex-1 resize-none [field-sizing:content]"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
              e.preventDefault();
              ask(draft);
            }}
            data-testid="input-chat-question"
          />
          {running ? (
            <Button key="stop" onClick={() => conversation.stop()} data-testid="button-chat-stop">
              {T.ask.stop}
            </Button>
          ) : (
            <Button key="send" variant="primary" disabled={!draft.trim()} onClick={() => ask(draft)} data-testid="button-chat-send">
              {T.ask.send}
            </Button>
          )}
        </div>
        <p className="m-0 text-small text-im-ink-3">{T.ask.note}</p>
      </div>
    </>
  );
}

interface TurnProps {
  readonly turn: Turn;
  readonly known: KnownElements;
  readonly last: boolean;
  readonly changed: boolean;
  readonly step: (step: NextStep) => void;
  readonly ask: (question: string) => void;
}

const TurnView = memo(
  function TurnView({ turn, known, last, changed, step, ask }: TurnProps) {
    const { state, text, usage, problem, subject } = turn;
    const running = state === "running";
    const tokens = usage.read + usage.written;
    const about = subjectText(subject);
    const ended = state === "stopped" ? T.answer.stopped : state === "too_long" ? T.answer.tooLong : state === "broken" && text ? T.answer.broken : null;
    return (
      <section className="grid grid-cols-[minmax(0,1fr)] gap-2.5" data-testid="turn-chat" data-state={state}>
        <div className="max-w-[85%] justify-self-end rounded-lg bg-im-logical-soft px-3 py-2">
          <p className="m-0 whitespace-pre-wrap [overflow-wrap:anywhere]" data-testid="text-chat-question">
            {turn.question}
          </p>
          <p className="m-0 mt-0.5 text-small text-im-ink-2 [overflow-wrap:anywhere]" data-testid="text-chat-about">
            {T.subject.about} {about.length > 160 ? `${about.slice(0, 160)}…` : about}
          </p>
        </div>
        {(running || state === "done" || turn.steps.length > 0) && <Steps turn={turn} />}
        {text && <Answer text={text} known={known} writing={running} />}
        {turn.limited && text && !running && (
          <p className="m-0 text-small text-im-ink-2" data-testid="text-chat-limited">
            {T.answer.limited}
          </p>
        )}
        {ended && (
          <p className="m-0 text-small text-im-ink-2" data-testid="text-chat-ended">
            {ended}
          </p>
        )}
        {problem && <ProblemBox problem={problem} changed={changed} onStep={last ? step : undefined} />}
        {!running && tokens > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-small text-im-ink-3">
            {last && state === "done" && (
              <Button variant="quiet" size="sm" onClick={() => ask(T.ask.changeListAsks)} data-testid="button-chat-change-list">
                {T.ask.changeList}
              </Button>
            )}
            <Tokens total={tokens} repeated={usage.repeated} />
          </div>
        )}
      </section>
    );
  },
  // `step` and `ask` are new on every key press in the field; an older turn never uses them
  (a, b) => a.turn === b.turn && a.last === b.last && a.changed === b.changed && !b.last,
);

/** The answer's tokens; those a request only repeated are in its tooltip and, for the keyboard and a screen reader, opened beside it. */
function Tokens({ total, repeated }: { total: number; repeated: number }) {
  const [open, setOpen] = useState(false);
  const text = T.answer.tokens(count(total));
  if (!repeated)
    return (
      <span className="ml-auto" data-testid="text-chat-tokens">
        {text}
      </span>
    );
  const says = T.answer.repeated(count(repeated));
  return (
    <>
      <Button variant="quiet" size="sm" className="ml-auto font-normal text-im-ink-3" title={says} aria-expanded={open} onClick={() => setOpen(!open)} data-testid="text-chat-tokens">
        {text}
      </Button>
      {open && (
        <span className="basis-full text-right" data-testid="text-chat-repeated">
          {says}
        </span>
      )}
    </>
  );
}

/** What the agent read, in words: while it reads, the newest step; then folded. */
function Steps({ turn: { state, steps, earlier } }: { turn: Turn }) {
  const [open, setOpen] = useState(false);
  const running = state === "running";
  const reads = steps.filter((s) => s !== T.steps.limit).length;
  return (
    <div className="text-small text-im-ink-3" data-testid="box-chat-steps">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={cn(DISCLOSURE_HEADER, "text-small")} data-testid="button-chat-steps">
        <span aria-hidden className={cn("inline-block w-3 flex-none transition-transform", open && "rotate-90")}>
          ›
        </span>
        <span className="min-w-0 truncate">{running ? `${T.steps.reading}…${steps.length ? ` ${steps.at(-1)}` : ""}` : T.steps.count(reads, earlier)}</span>
      </button>
      {open && (
        <ul className="m-0 grid list-disc gap-0.5 py-1 pl-9 text-im-ink-2 [overflow-wrap:anywhere]" data-testid="list-chat-steps">
          {steps.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
          <li>{T.steps.rulesUsed}</li>
        </ul>
      )}
    </div>
  );
}
