"use client";

// The window of «Ask the agent» (slice 70, step 2): who may ask and with which key; the conversation itself comes with step 3.
//
// This page alone may reach the AI provider (`src/domain/csp.ts`), and a document keeps the policy it was loaded with. So
// nothing here leads to another page in the same document: no Next.js link, no router, no server action; a link opens a tab
// of its own. `tests/chat-page.test.ts` reads the imports.

import { useEffect, useState, type ReactNode } from "react";
import { accessTokensHref, workspaceHref } from "@/app/_lib/paths";
import type { AskStart } from "@/domain/chat/start";
import { Button } from "@/ui/components/button";
import { CHAT_PERSON_ATTRIBUTE } from "@/ui/chat-window";
import { channelName, signalOf } from "@/ui/window-signal";
import { useChatKey } from "./chat-key";
import { KeyDialog } from "./key-dialog";
import { CHAT_TEXTS } from "./texts";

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
  const { state, signedOut, notKept, connect, remove } = useChatKey(start.person);
  const [asking, setAsking] = useState(false);
  if (signedOut) return <SignedOut />;
  if (!start.on) return <Off start={start} />;
  const connected = typeof state === "object" ? state : null;
  return (
    <Frame
      state={connected ? "ready" : state === "reading" ? "reading" : "no-key"}
      workspace={start.workspace.name}
      person={start.person}
      tools={
        connected && (
          <Button variant="quiet" size="sm" onClick={() => setAsking(true)} data-testid="button-chat-settings">
            {CHAT_TEXTS.settings}
          </Button>
        )
      }
    >
      {connected ? (
        <Message title={CHAT_TEXTS.ready.title} text={[CHAT_TEXTS.ready.text, CHAT_TEXTS.ready.notYet]} note={notKept ? CHAT_TEXTS.noStorage : undefined} />
      ) : (
        state === "none" && (
          <Message title={CHAT_TEXTS.noKey.title} text={[CHAT_TEXTS.noKey.lead, CHAT_TEXTS.noKey.own]} note={CHAT_TEXTS.noKey.tools}>
            <Button variant="primary" onClick={() => setAsking(true)} data-testid="button-chat-connect">
              {CHAT_TEXTS.noKey.connect}
            </Button>
            <Button asChild>
              <a href={accessTokensHref(start.workspace.id)} target="_blank" rel="noopener" data-testid="button-chat-own-tool">
                {CHAT_TEXTS.noKey.tool}
              </a>
            </Button>
          </Message>
        )
      )}
      {asking && (
        <KeyDialog
          workspaceId={start.workspace.id}
          now={connected}
          onClose={() => setAsking(false)}
          onConnect={(key) => {
            setAsking(false);
            void connect(key);
          }}
          onRemove={() => {
            setAsking(false);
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
    <div className="flex min-h-dvh flex-col bg-im-surface text-body" data-testid="page-agent" data-state={state} {...(person ? { [CHAT_PERSON_ATTRIBUTE]: person } : {})}>
      <header className="flex h-12 flex-none items-center gap-2 border-b border-im-line px-3">
        <h1 className="m-0 text-sm font-semibold">{CHAT_TEXTS.agent}</h1>
        {workspace && (
          <span className="min-w-0 truncate text-small text-im-ink-3" title={workspace} data-testid="text-chat-workspace">
            {workspace}
          </span>
        )}
        <span className="flex-1" />
        {tools}
      </header>
      <main className="flex min-h-0 flex-1 flex-col">{children}</main>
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
