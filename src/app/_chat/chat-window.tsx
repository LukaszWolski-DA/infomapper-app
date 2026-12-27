"use client";

// The window of «Ask the agent» (slice 70): who may ask and with which key, and the conversation's life. The conversation and the
// question being written live above the key, so changing or removing it loses neither.
//
// This page alone may reach the AI provider (`src/domain/csp.ts`), and a document keeps the policy it was loaded with. So
// nothing here leads to another page in the same document: no Next.js link, no router, no server action; a link opens a tab
// of its own. `tests/chat-page.test.ts` reads the imports.

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { accessTokensHref, workspaceHref } from "@/app/_lib/paths";
import type { ChatAgent } from "@/domain/chat/provider";
import { conversationMarkdown } from "@/domain/chat/copy";
import type { AskStart } from "@/domain/chat/start";
import { subjectOf } from "@/domain/chat/subject";
import { CHAT_TEXTS } from "@/domain/chat/words";
import { Button } from "@/ui/components/button";
import { CHAT_PERSON_ATTRIBUTE } from "@/ui/chat-window";
import { HelpTerm } from "@/ui/help-term";
import { channelName, signalOf } from "@/ui/window-signal";
import { anthropicProvider } from "./anthropic";
import { useChatKey } from "./chat-key";
import { Conversations } from "./conversations";
import { CopyButton } from "./copy-button";
import { KeyDialog } from "./key-dialog";
import type { NextStep } from "./problem-box";
import { Talk } from "./talk";
import { useConversation, useSubject } from "./use-conversation";

const reload = () => window.location.reload();

export function ChatWindow({ start }: { start: AskStart }) {
  // a document loaded for another address has that page's policy: load this one in full
  useEffect(() => {
    const loaded = performance.getEntriesByType("navigation")[0]?.name;
    if (loaded && new URL(loaded).pathname !== window.location.pathname) reload();
  }, []);
  if (start.at === "open") return <OpenWindow key={start.person} start={start} />;
  return start.at === "locked" ? (
    <Frame state="locked">
      <Message title={CHAT_TEXTS.locked.title(start.organization)} text={[CHAT_TEXTS.locked.text]}>
        <TryAgain />
      </Message>
    </Frame>
  ) : (
    <SignedOut />
  );
}

type Open = Extract<AskStart, { at: "open" }>;

function OpenWindow({ start }: { start: Open }) {
  return start.on && start.agent ? <Asking start={start} agent={start.agent} /> : <Off start={start} />;
}

function Asking({ start, agent }: { start: Open; agent: ChatAgent }) {
  const { person, workspace } = start;
  const { state, signedOut, notKept, connect, remove, letGo } = useChatKey(person);
  const { conversation, keeper, view, notKept: talkNotKept } = useConversation(person, workspace, agent);
  const { subject, setSubject, link } = useSubject(person, workspace.id);
  const [draft, setDraft] = useState("");
  const [setting, setSetting] = useState(false);
  const [history, setHistory] = useState(false);
  /** Someone else is signed in now: nothing of this person is shown any more. */
  const [other, setOther] = useState(false);
  const connected = typeof state === "object" ? state : null;
  /** The key and the model of the last question. */
  const [asked, setAsked] = useState(connected);

  // without its key an answer goes no further; signed out, nothing stays
  useEffect(() => {
    if (state === "none") conversation.stop();
    if (signedOut) conversation.clear();
  }, [conversation, state, signedOut]);
  // Escape ends the marks from here too; an open dialog keeps it for itself
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !e.defaultPrevented && link.unmark();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [link]);
  const isOther = other || view.turns.at(-1)?.problem?.kind === "other_person";

  const answerWith = useCallback(
    (how: "ask" | "again", question = "") => {
      if (!connected) return;
      setAsked(connected);
      const provider = anthropicProvider(connected);
      void (how === "again" ? conversation.again(provider) : conversation.ask(question, subjectOf(subject), provider)).then(() => {
        if (conversation.current().turns.at(-1)?.problem?.kind !== "other_person") return;
        setOther(true);
        setDraft("");
        letGo();
        conversation.clear();
      });
    },
    [connected, conversation, subject, letGo],
  );

  if (isOther)
    return (
      <Frame state="other-person">
        <Message title={CHAT_TEXTS.otherPerson.title} text={[CHAT_TEXTS.otherPerson.text]}>
          <Button variant="primary" onClick={() => window.close()} data-testid="button-chat-close">
            {CHAT_TEXTS.otherPerson.close}
          </Button>
        </Message>
      </Frame>
    );
  if (signedOut) return <SignedOut />;

  /** A question that broke off goes back to the field, before what is written there already. */
  const takeBack = () => {
    const question = conversation.edit();
    if (question) setDraft((now) => (now.trim() ? `${question}\n${now}` : question));
  };
  const step = (next: NextStep) => {
    if (next === "again") return answerWith("again");
    if (next === "settings") return setSetting(true);
    if (next === "console") return;
    takeBack();
    if (next === "fresh") {
      link.unmark();
      keeper.fresh();
    }
  };
  const none = !view.turns.length;
  return (
    <Frame
      state={connected ? "ready" : state === "reading" ? "reading" : "no-key"}
      workspace={workspace.name}
      person={person}
      tools={
        state !== "reading" && (
          <>
            <Button variant="quiet" size="sm" onClick={() => setHistory(true)} data-testid="button-chat-conversations">
              {CHAT_TEXTS.history.title}
            </Button>
            {(connected || !none) && (
              <>
                <CopyButton label={CHAT_TEXTS.copyAll} disabled={!view.turns.some((t) => t.state !== "running")} text={() => conversationMarkdown(conversation.current().turns, conversation.known)} testId="button-chat-copy-all" />
                <Button variant="quiet" size="sm" disabled={none} onClick={() => step("fresh")} data-testid="button-chat-new">
                  {CHAT_TEXTS.ask.fresh}
                </Button>
              </>
            )}
            {connected && (
              <Button variant="quiet" size="sm" onClick={() => setSetting(true)} data-testid="button-chat-settings">
                {CHAT_TEXTS.settings}
              </Button>
            )}
          </>
        )
      }
    >
      {connected || (state === "none" && !none) ? (
        <Talk
          conversation={conversation}
          link={link}
          workspaceId={workspace.id}
          connect={connected ? undefined : () => setSetting(true)}
          view={view}
          draft={draft}
          setDraft={setDraft}
          subject={subject}
          setSubject={setSubject}
          send={(question) => {
            // a suggested question leaves what is being written alone
            if (question === draft) setDraft("");
            answerWith("ask", question);
          }}
          step={step}
          changed={asked !== connected}
          note={talkNotKept === "gone" ? CHAT_TEXTS.history.gone : talkNotKept ? CHAT_TEXTS.history.noStorage : notKept ? CHAT_TEXTS.noStorage : undefined}
        />
      ) : (
        state === "none" && (
          <Message title={CHAT_TEXTS.noKey.title} text={[CHAT_TEXTS.noKey.lead, CHAT_TEXTS.noKey.own]} note={CHAT_TEXTS.noKey.tools}>
            <Button variant="primary" onClick={() => setSetting(true)} data-testid="button-chat-connect">
              {CHAT_TEXTS.noKey.connect}
            </Button>
            <Button asChild>
              <a href={accessTokensHref(workspace.id)} target="_blank" rel="noopener" data-testid="button-chat-own-tool">
                {CHAT_TEXTS.noKey.tool}
              </a>
            </Button>
          </Message>
        )
      )}
      {history && (
        <Conversations
          keeper={keeper}
          person={person}
          workspace={workspace}
          onOpen={(kept) => {
            setHistory(false);
            link.unmark();
            keeper.open(kept);
          }}
          onClose={() => setHistory(false)}
        />
      )}
      {setting && (
        <KeyDialog
          workspaceId={workspace.id}
          person={person}
          now={connected}
          onClose={() => setSetting(false)}
          onConnect={(key) => {
            setSetting(false);
            void connect(key);
          }}
          onRemove={() => {
            setSetting(false);
            void remove();
          }}
        />
      )}
    </Frame>
  );
}

function Off({ start }: { start: Open }) {
  // turned on in another window of this browser: this one reads its page again (no key is lost, it had none)
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel(channelName(start.workspace.id));
    channel.onmessage = (e: MessageEvent<unknown>) => signalOf(e.data) && reload();
    return () => channel.close();
  }, [start.workspace.id]);
  const T = CHAT_TEXTS.off;
  return (
    <Frame state="off" workspace={start.workspace.name}>
      <Message title={T.title} text={[start.archived ? T.archived : start.manages ? T.yours : T.text]}>
        {start.manages && !start.archived && (
          <Button asChild variant="primary">
            <a href={workspaceHref(start.workspace.id, "settings")} target="_blank" rel="noopener" data-testid="button-chat-open-settings">
              {T.open}
            </a>
          </Button>
        )}
      </Message>
    </Frame>
  );
}

const SignedOut = () => (
  <Frame state="signed-out">
    <Message title={CHAT_TEXTS.signedOut.title} text={[CHAT_TEXTS.signedOut.text]}>
      <TryAgain />
    </Message>
  </Frame>
);

const TryAgain = () => (
  <Button variant="primary" onClick={reload} data-testid="button-chat-try-again">
    {CHAT_TEXTS.tryAgain}
  </Button>
);

/** The window: its bar with the workspace and the buttons, and what it shows; `state` for the tests, `person` while they may ask. */
function Frame({ state, workspace, person, tools, children }: { state: string; workspace?: string; person?: string; tools?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex h-dvh flex-col bg-im-surface text-body" data-testid="page-agent" data-state={state} {...(person ? { [CHAT_PERSON_ATTRIBUTE]: person } : {})}>
      <header className="flex min-h-12 flex-none flex-wrap items-center gap-x-2 border-b border-im-line px-3 py-2">
        <div className="-mr-1 flex items-center gap-0.5">
          <h1 className="m-0 text-sm font-semibold">{CHAT_TEXTS.agent}</h1>
          <HelpTerm term="askAgent" label={CHAT_TEXTS.agent} inPlace />
        </div>
        {workspace && (
          <span className="min-w-0 flex-1 basis-16 truncate text-small text-im-ink-3" title={workspace} data-testid="text-chat-workspace">
            {workspace}
          </span>
        )}
        {!workspace && <span className="flex-1" />}
        <div className="-mr-2 flex flex-wrap items-center">{tools}</div>
      </header>
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</main>
    </div>
  );
}

/** A state of the window with nothing to read yet: what it is, what to do. */
function Message({ title, text, note, children }: { title: string; text: readonly string[]; note?: string; children?: ReactNode }) {
  return (
    <div className="m-auto grid max-w-[46ch] justify-items-center gap-3 px-4 py-8 text-center">
      <h2 className="m-0 text-title font-semibold">{title}</h2>
      {text.map((t) => (
        <p key={t} className="m-0 text-im-ink-2">
          {t}
        </p>
      ))}
      {children && <div className="flex flex-wrap justify-center gap-2">{children}</div>}
      {note && <p className="m-0 text-small text-im-ink-3">{note}</p>}
    </div>
  );
}
