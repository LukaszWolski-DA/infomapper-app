"use client";

// The conversation in the chat's window (slice 70, step 3): the questions with their answers, what the next one is about, and
// the field. It knows no key: it asks through what the window gives it.

import { Fragment, memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { workspaceHref } from "@/app/_lib/paths";
import type { Conversation, ConversationView, Turn } from "@/domain/chat/conversation";
import { answerMarkdown } from "@/domain/chat/copy";
import { answerTree, hasCard, linkedElements } from "@/domain/chat/markdown";
import { subjectText, type SubjectElement, type SubjectState } from "@/domain/chat/subject";
import type { KnownElements } from "@/domain/chat/steps";
import { CHAT_TEXTS } from "@/domain/chat/words";
import { Button } from "@/ui/components/button";
import { DISCLOSURE_HEADER } from "@/ui/components/disclosure";
import { Textarea } from "@/ui/components/input";
import { cn } from "@/ui/lib/utils";
import { Answer } from "./answer";
import { CopyButton } from "./copy-button";
import type { MainLink } from "./main-link";
import { ProblemBox, type NextStep } from "./problem-box";
import { SubjectBar } from "./subject-bar";

const T = CHAT_TEXTS;
const count = (n: number) => n.toLocaleString("en-US");
/** This near the end, in px, the log follows an answer as it grows. */
const NEAR_END = 60;

export interface TalkProps {
  readonly conversation: Conversation;
  readonly view: ConversationView;
  readonly link: MainLink;
  readonly workspaceId: string;
  /** Without a key the conversation can be read; this connects one. */
  readonly connect?: () => void;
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

export function Talk({ conversation, view, link, workspaceId, connect, draft, setDraft, subject, setSubject, send, step, changed, note }: TalkProps) {
  const { turns, running, long, opened } = view;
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
  const mayAsk = !connect;
  useEffect(() => field.current?.focus(), [mayAsk]);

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
          turns.map((t) => (
            <Fragment key={t.id}>
              <TurnView turn={t} known={conversation.known} link={link} workspaceId={workspaceId} last={t === last} changed={t === last && changed} step={step} ask={mayAsk ? ask : undefined} />
              {opened?.after === t.id && (
                <p className="m-0 border-t border-im-line pt-2 text-small text-im-ink-3" data-testid="text-chat-opened">
                  {T.history.opened(opened.day)}
                </p>
              )}
            </Fragment>
          ))
        )}
        {turns.length > 0 && note && (
          <p className="m-0 text-small text-im-ink-3" role="status" data-testid="text-chat-not-kept">
            {note}
          </p>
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
      {connect && (
        <div className="flex flex-wrap items-center gap-2 border-t border-im-line p-3">
          <p className="m-0 min-w-0 flex-1 basis-60 text-im-ink-2">{T.noKey.own}</p>
          <Button variant="primary" onClick={connect} data-testid="button-chat-connect">
            {T.noKey.connect}
          </Button>
        </div>
      )}
      {mayAsk && <SubjectBar state={subject} onChange={setSubject} />}
      {mayAsk && (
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
      )}
    </>
  );
}

interface TurnProps {
  readonly turn: Turn;
  readonly known: KnownElements;
  readonly link: MainLink;
  readonly workspaceId: string;
  readonly last: boolean;
  readonly changed: boolean;
  readonly step: (step: NextStep) => void;
  readonly ask?: (question: string) => void;
}

const TurnView = memo(
  function TurnView({ turn, known, link, workspaceId, last, changed, step, ask }: TurnProps) {
    const { state, text, usage, problem, subject } = turn;
    const running = state === "running";
    const select = useCallback((element: SubjectElement) => link.select(turn.id, element), [link, turn.id]);
    const tokens = usage.read + usage.written;
    const about = subjectText(subject);
    // what the answer links and a canvas can show
    const marks = useMemo(() => (running ? [] : linkedElements(answerTree(text, known)).filter(hasCard)), [running, text, known]);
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
        {(running || state === "done" || turn.steps.length > 0 || turn.reads > 0) && <Steps turn={turn} />}
        {text && <Answer text={text} known={known} writing={running} onElement={select} />}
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
        {!running && (tokens > 0 || text) && (
          <div className="-ml-2.5 flex flex-wrap items-center text-small text-im-ink-3">
            {marks.length > 0 && (
              <Button variant="quiet" size="sm" onClick={() => link.mark(turn.id, marks)} data-testid="button-chat-show">
                {T.link.show}
              </Button>
            )}
            {text && <CopyButton text={() => answerMarkdown(text, known)} testId="button-chat-copy" />}
            {/* not under the list itself: a kept conversation tells it by the question too */}
            {last && state === "done" && ask && turn.question !== T.ask.changeListAsks && (
              <Button variant="quiet" size="sm" onClick={() => ask(T.ask.changeListAsks)} data-testid="button-chat-change-list">
                {T.ask.changeList}
              </Button>
            )}
            {tokens > 0 && <Tokens total={tokens} repeated={usage.repeated} />}
          </div>
        )}
        <SaidLine turn={turn.id} link={link} workspaceId={workspaceId} />
      </section>
    );
  },
  // `step` and `ask` are new on every key press in the field; an older turn never uses them, `link` and `known` never change
  (a, b) => a.turn === b.turn && a.last === b.last && a.changed === b.changed && !b.last,
);

/** What came of a click on an element or of «Show on canvas», under its answer. */
function SaidLine({ turn, link, workspaceId }: { turn: number; link: MainLink; workspaceId: string }) {
  const now = () => {
    const said = link.current();
    return said?.turn === turn ? said : null;
  };
  const said = useSyncExternalStore(link.subscribe, now, now);
  const L = T.link;
  return (
    <div role="status" className="flex flex-wrap items-center gap-2 text-small text-im-ink-2 empty:hidden" data-testid={said ? "text-chat-said" : undefined}>
      {said && <span className="[overflow-wrap:anywhere]">{said.t === "marks" ? L.marks(said.here, said.of) : said.t === "gone" ? L.gone(said.name) : said.t === "none" ? L.none : L.noCanvas}</span>}
      {said?.t === "none" && (
        <Button asChild size="sm">
          <a href={workspaceHref(workspaceId)} target="_blank" rel="noopener" data-testid="link-chat-open-app">
            {L.open}
          </a>
        </Button>
      )}
    </div>
  );
}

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
function Steps({ turn: { state, steps, reads, earlier } }: { turn: Turn }) {
  const [open, setOpen] = useState(false);
  const running = state === "running";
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
