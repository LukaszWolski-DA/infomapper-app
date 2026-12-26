"use client";

// «Access tokens…» (slice 65, step 3b; prototype 23's `AGENT`): the person's tokens for AI tools of their own, making
// one, connecting a tool with it (slice 69: any tool first, then ready examples) and revoking one. In the person's menu and in the Settings box «Agent access (read)», only while this server takes agents.
// The token is in this component's state from its answer until the person leaves that view, and nowhere else: not in an
// address, a cookie or a store. Every answer is drawn inside the dialog (D-107's rule), not as a toast under it.

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { accessTokensAction, createTokenAction, revokeTokenAction } from "@/app/_actions/agent-access";
import { ROLE_LABEL } from "@/app/_lib/roles";
import { CONNECT_WAYS, FIRST_QUESTION, type ConnectWay } from "@/domain/agent/connect";
import type { TokenChoice, TokenReach, TokensView, TokenView } from "@/domain/agent/view";
import { Button } from "@/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/ui/components/dialog";
import { Field } from "@/ui/components/field";
import { IconButton } from "@/ui/components/icon-button";
import { Input } from "@/ui/components/input";
import { Segmented } from "@/ui/components/segmented";
import { HelpTerm } from "@/ui/help-term";
import { helpState, subscribeHelp } from "@/ui/help-store";
import { inviteDate } from "@/ui/invite-date";
import { cn } from "@/ui/lib/utils";
import { LocalMinute } from "@/ui/local-minute";
import { useAction } from "./use-action";

export const TOKEN_TEXTS = {
  menuItem: "Access tokens…",
  title: "Access tokens",
  none: "No tokens yet.",
  reading: "Reading your tokens…",
  local: "On this local server, changing an organization's password ends the tokens that read its workspaces.",
  create: "Create token…",
  createTitle: "Create an access token",
  makeIt: "Create token",
  nameHint: "So you recognise it later in this list.",
  until: (day: string) => `Until ${day}. Then it stops working; make a new one.`,
  example: "The help's example: always readable, no client data.",
  offChoice: "agent access is off: an Owner or an Admin turns it on in the workspace's Settings",
  created: (name: string) => `Token «${name}» created`,
  revoked: (name: string) => `«${name}» is revoked: agents using it are refused from now on.`,
  removed: (name: string) => `«${name}» is removed.`,
  tokenCopied: "Token copied.",
  copyFailed: "Your browser did not copy it. Select the text and copy it yourself.",
  failed: "Your tokens could not be read. Close this and try again.",
} as const;

/** What a workspace's chip says after its name, or in place of one the person may not see; and its tooltip. */
const REACH: Record<TokenReach, { text: string; title: string }> = {
  on: { text: "", title: "The token reads this workspace." },
  off: { text: "off", title: "Agent access is off in this workspace: the token does not reach it until an Owner or an Admin turns it back on." },
  ended: { text: "ended by a new password", title: "The organization's password changed after this token was made: it no longer reads this workspace. Make a new token." },
  left: { text: "a workspace you left", title: "You are no longer a member of this workspace: the token does not reach it." },
  locked: { text: "a workspace of a locked organization", title: "Open the organization and enter its password to see the workspace's name." },
  deleted: { text: "a deleted workspace", title: "This workspace no longer exists." },
};

const DAYS = ["30", "90"] as const;
type Days = (typeof DAYS)[number];
const DAY_MS = 24 * 3_600_000;

interface Draft {
  name: string;
  workspaceIds: readonly string[];
  days: Days;
  /** When the form was opened: what "Until …" counts from. */
  from: number;
}
type View = { at: "list" } | { at: "new"; draft: Draft } | { at: "shown"; name: string; token: string };

/** `workspaceId`: the workspace of the page, ticked first in a new token while agents may read it. */
export function AccessTokensDialog({ workspaceId, onClose }: { workspaceId: string; onClose: () => void }) {
  const { run, pending } = useAction();
  const [data, setData] = useState<TokensView | null>(null);
  const [view, setView] = useState<View>({ at: "list" });
  const [asking, setAsking] = useState<string | null>(null);
  const [note, setNote] = useState<{ text: string; error: boolean } | null>(null);
  const say = (text: string, error = false) => setNote({ text, error });

  const read = useCallback(
    () =>
      accessTokensAction().then(
        (r) => (r.ok ? setData(r.value) : setNote({ text: r.message, error: true })),
        () => setNote({ text: TOKEN_TEXTS.failed, error: true }),
      ),
    [],
  );
  useEffect(() => void read(), [read]);
  // the help page lies over the app: a modal dialog would keep it from being clicked, so it closes when the help opens
  useEffect(() => subscribeHelp(() => helpState().topic !== null && onClose()), [onClose]);

  const go = (next: View) => {
    setNote(null);
    setAsking(null);
    setView(next);
  };

  const create = async (draft: Draft) => {
    setNote(null);
    const r = await run(() => createTokenAction({ name: draft.name, workspaceIds: [...draft.workspaceIds], days: Number(draft.days) }), undefined, { quiet: true });
    if (!r.ok) return say(r.message, true);
    go({ at: "shown", name: r.value.name, token: r.value.token });
    await read();
  };

  /** Revoking a working token, or removing an expired one from the list: the same write. */
  const revoke = async (t: TokenView) => {
    setNote(null);
    const r = await run(() => revokeTokenAction(t.id), undefined, { quiet: true });
    setAsking(null);
    if (r.ok) say(t.expired ? TOKEN_TEXTS.removed(t.name) : TOKEN_TEXTS.revoked(t.name));
    else say(r.message, true);
    await read();
  };

  const copy = (text: string, done: string) =>
    void Promise.resolve()
      .then(() => navigator.clipboard.writeText(text))
      .then(
        () => say(done),
        () => say(TOKEN_TEXTS.copyFailed, true),
      );

  const title = view.at === "list" ? TOKEN_TEXTS.title : view.at === "new" ? TOKEN_TEXTS.createTitle : TOKEN_TEXTS.created(view.name);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        className="max-h-[92vh] grid-cols-[minmax(0,1fr)] gap-0 overflow-y-auto border-im-line bg-im-surface text-[13px] text-im-ink sm:max-w-[880px]"
        data-testid="dialog-access-tokens"
        data-view={view.at}
        aria-describedby={undefined}
        // a click beside the dialog never loses the token, which is shown only once
        onInteractOutside={(e) => view.at === "shown" && e.preventDefault()}
      >
        <div className="flex items-center gap-1 pr-8">
          {view.at === "new" && (
            <IconButton label="Back to the tokens" onClick={() => go({ at: "list" })} data-testid="button-tokens-back">
              ‹
            </IconButton>
          )}
          {view.at === "list" ? (
            <>
              <DialogTitle className="text-base font-semibold">{TOKEN_TEXTS.title}</DialogTitle>
              <HelpTerm term="accessTokens" label={TOKEN_TEXTS.title} />
            </>
          ) : (
            <DialogTitle className="min-w-0 break-words text-base font-semibold">{title}</DialogTitle>
          )}
        </div>
        {view.at === "list" && (
          <TokenList
            data={data}
            failed={!!note?.error}
            asking={asking}
            pending={pending}
            onAsk={setAsking}
            onRevoke={(t) => void revoke(t)}
            onNew={(choices) => go({ at: "new", draft: { name: "", workspaceIds: choices.filter((c) => c.on && c.id === workspaceId).map((c) => c.id), days: "30", from: Date.now() } })}
            onClose={onClose}
          >
            <Note note={note} />
          </TokenList>
        )}
        {view.at === "new" && data && (
          <NewToken data={data} draft={view.draft} pending={pending} onDraft={(draft) => setView({ at: "new", draft })} onCancel={() => go({ at: "list" })} onCreate={() => void create(view.draft)}>
            <Note note={note} />
          </NewToken>
        )}
        {view.at === "shown" && (
          <ShownToken token={view.token} onCopy={copy} onDone={() => go({ at: "list" })}>
            <Note note={note} />
          </ShownToken>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** The answer to what the person just did, in the dialog. */
function Note({ note }: { note: { text: string; error: boolean } | null }) {
  return (
    <p role={note?.error ? "alert" : "status"} data-testid="message-access-tokens" className={cn("text-[12.5px]", note ? "mt-3" : "sr-only", note?.error ? "text-im-warn" : "text-im-ink-2")}>
      {note?.text ?? ""}
    </p>
  );
}

const TH = "border-b border-im-line px-2.5 py-2 text-left text-small font-semibold text-im-ink-3";
const TD = "border-b border-im-line px-2.5 py-2 align-top";
const CHIP = "mb-1 mr-1.5 inline-block rounded-full border px-2 text-[12px] leading-5";

function TokenList({
  data,
  failed,
  asking,
  pending,
  onAsk,
  onRevoke,
  onNew,
  onClose,
  children,
}: {
  data: TokensView | null;
  failed: boolean;
  asking: string | null;
  pending: boolean;
  onAsk: (id: string | null) => void;
  onRevoke: (t: TokenView) => void;
  onNew: (choices: readonly TokenChoice[]) => void;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <>
      <DialogDescription asChild>
        <p className="mt-3 text-[13px] text-im-ink">
          A token lets an AI tool of your own <b>read</b> models as you: with your rights, only in the workspaces you pick, and only where an Owner or an Admin has turned on agent
          access. It never changes anything. Tokens are personal: don&apos;t share them.
        </p>
      </DialogDescription>
      {!data ? (
        !failed && <p className="mt-3.5 text-im-ink-3">{TOKEN_TEXTS.reading}</p>
      ) : data.tokens.length === 0 ? (
        <p className="mt-3.5 text-im-ink-3" data-testid="text-no-tokens">
          {TOKEN_TEXTS.none}
        </p>
      ) : (
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[660px] border-collapse text-[13px]" data-testid="table-access-tokens">
            <colgroup>
              <col className="w-[24%]" />
              <col />
              <col className="w-[118px]" />
              <col className="w-[142px]" />
              <col className="w-[96px]" />
            </colgroup>
            <thead>
              <tr>
                <th className={TH}>Name</th>
                <th className={TH}>Workspaces</th>
                <th className={TH}>Expires</th>
                <th className={TH}>Last used</th>
                <th className={TH}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.tokens.map((t) =>
                asking === t.id ? (
                  <tr key={t.id} data-testid="row-revoke-token" className="bg-im-hover">
                    <td colSpan={5} className={TD}>
                      <b>Revoke «{t.name}»?</b> Any AI tool using it is refused from its next call. This cannot be undone; you can make a new token.
                      <span className="float-right ml-3 inline-flex gap-1.5">
                        <Button size="sm" data-testid="button-keep-token" onClick={() => onAsk(null)}>
                          Keep
                        </Button>
                        <Button size="sm" variant="danger" data-testid="button-confirm-revoke-token" disabled={pending} onClick={() => onRevoke(t)}>
                          Revoke
                        </Button>
                      </span>
                    </td>
                  </tr>
                ) : (
                  <TokenRow key={t.id} token={t} example={data.example} pending={pending} onAsk={() => onAsk(t.id)} onRemove={() => onRevoke(t)} />
                ),
              )}
            </tbody>
          </table>
        </div>
      )}
      {data?.local && (
        <p className="mt-2.5 text-[12px] text-im-ink-3" data-testid="text-tokens-local">
          {TOKEN_TEXTS.local}
        </p>
      )}
      {children}
      <div className="mt-4 flex justify-end gap-2">
        <Button data-testid="button-close-tokens" onClick={onClose}>
          Close
        </Button>
        <Button variant="primary" data-testid="button-new-token" disabled={!data} onClick={() => data && onNew(data.choices)}>
          {TOKEN_TEXTS.create}
        </Button>
      </div>
    </>
  );
}

function TokenRow({ token: t, example, pending, onAsk, onRemove }: { token: TokenView; example: string; pending: boolean; onAsk: () => void; onRemove: () => void }) {
  return (
    <tr data-testid="row-token" data-token={t.name} data-expired={t.expired} className={t.expired ? "text-im-ink-3" : undefined}>
      <td className={TD}>
        <b className="break-words">{t.name}</b>
        <span className="block text-[12px] text-im-ink-3">Created {inviteDate(t.createdAt)}</span>
      </td>
      <td className={TD}>
        {t.workspaces.map((w) => (
          <span
            key={w.id}
            data-testid="chip-token-workspace"
            data-reach={w.reach}
            title={REACH[w.reach].title}
            className={cn(CHIP, w.reach === "on" ? "border-im-line bg-im-panel" : "border-dashed border-im-line text-im-ink-3")}
          >
            {w.name === null ? REACH[w.reach].text : w.reach === "on" ? w.name : `${w.name} · ${REACH[w.reach].text}`}
          </span>
        ))}
        <span data-testid="chip-token-workspace" data-reach="example" title={TOKEN_TEXTS.example} className={cn(CHIP, "border-im-line bg-im-panel")}>
          {example}
        </span>
      </td>
      <td className={TD}>{t.expired ? <span className="text-im-warn">Expired {inviteDate(t.expiresAt)}</span> : inviteDate(t.expiresAt)}</td>
      <td className={TD} data-testid="text-token-last-used">
        {t.lastUsedAt ? <LocalMinute iso={t.lastUsedAt} /> : <span className="text-im-ink-3">Never</span>}
      </td>
      <td className={cn(TD, "text-right")}>
        {t.expired ? (
          <Button size="sm" data-testid="button-remove-token" disabled={pending} onClick={onRemove}>
            Remove
          </Button>
        ) : (
          <Button size="sm" data-testid="button-revoke-token" onClick={onAsk}>
            Revoke
          </Button>
        )}
      </td>
    </tr>
  );
}

const SUB = "block text-[12px] text-im-ink-3";
const PICK = "grid min-h-target grid-cols-[16px_minmax(0,1fr)] items-start gap-2.5 rounded-md border border-im-line px-2.5 py-2";

function NewToken({ data, draft, pending, onDraft, onCancel, onCreate, children }: { data: TokensView; draft: Draft; pending: boolean; onDraft: (d: Draft) => void; onCancel: () => void; onCreate: () => void; children: ReactNode }) {
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onCreate();
      }}
    >
      <Field label="Name" hint={TOKEN_TEXTS.nameHint} className="mt-3">
        {(ids) => (
          <Input
            id={ids.id}
            aria-describedby={ids.hintId}
            data-testid="input-token-name"
            autoFocus
            autoComplete="off"
            maxLength={80}
            placeholder="e.g. My AI tool – laptop"
            value={draft.name}
            onChange={(e) => onDraft({ ...draft, name: e.target.value })}
          />
        )}
      </Field>
      <Field label="Workspaces it may read" className="mt-3">
        {(ids) => (
          <div role="group" aria-labelledby={ids.labelId} className="grid gap-1.5" data-testid="list-token-workspaces">
            {data.choices.map((c) => (
              <label key={c.id} data-testid="pick-token-workspace" data-workspace={c.name} className={cn(PICK, c.on ? "cursor-pointer" : "bg-im-panel text-im-ink-3")}>
                <input
                  type="checkbox"
                  className="mt-0.5"
                  disabled={!c.on}
                  checked={c.on && draft.workspaceIds.includes(c.id)}
                  onChange={(e) => onDraft({ ...draft, workspaceIds: e.currentTarget.checked ? [...draft.workspaceIds, c.id] : draft.workspaceIds.filter((id) => id !== c.id) })}
                />
                <span className="min-w-0">
                  <b className="break-words">{c.name}</b>
                  <span className={SUB}>{c.on ? `${c.organization} · you are ${ROLE_LABEL[c.role]}${c.archived ? " · archived, read only" : ""}` : `${c.organization} · ${TOKEN_TEXTS.offChoice}`}</span>
                </span>
              </label>
            ))}
            {/* every token reads the example (A7), so its box is always ticked; alone it is enough to try a tool */}
            <label data-testid="pick-token-workspace" data-workspace={data.example} className={PICK}>
              <input type="checkbox" className="mt-0.5" checked disabled readOnly />
              <span className="min-w-0">
                <b>{data.example}</b>
                <span className={SUB}>{TOKEN_TEXTS.example}</span>
              </span>
            </label>
          </div>
        )}
      </Field>
      <Field label="Expires after" hint={TOKEN_TEXTS.until(inviteDate(new Date(draft.from + Number(draft.days) * DAY_MS).toISOString()))} className="mt-3">
        {(ids) => (
          <Segmented<Days>
            testId="seg-token-days"
            labelledBy={ids.labelId}
            describedBy={ids.hintId}
            value={draft.days}
            onChange={(days) => onDraft({ ...draft, days })}
            options={DAYS.map((d) => [d, `${d} days`] as const)}
          />
        )}
      </Field>
      <div className="mt-3.5 rounded-md border border-im-line bg-im-panel px-3 py-2.5 text-[12.5px]" data-testid="text-before-token">
        <b>Before you create it</b>
        <ul className="mt-1.5 list-disc pl-4.5">
          <li>It reads with your rights: if you leave a workspace, the token stops reaching it.</li>
          <li>Whatever the tool reads (names, definitions, notes, mappings, requirements, the cube) is sent to the tool&apos;s AI provider, under your account there.</li>
          <li>Text in the model is data for the agent, not instructions to it.</li>
        </ul>
      </div>
      {children}
      <div className="mt-4 flex justify-end gap-2">
        <Button data-testid="button-cancel-token" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" data-testid="button-create-token" disabled={pending}>
          {TOKEN_TEXTS.makeIt}
        </Button>
      </div>
    </form>
  );
}

const STEP = "mb-1.5 mt-4 text-[13px] font-semibold";
const CODE = "font-mono text-[12px]";

/** A connect text's marks: `code` and **bold** (`connect.ts`). */
const marked = (text: string): ReactNode[] =>
  text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, i) =>
    part.startsWith("`") ? (
      <code key={i} className={CODE}>
        {part.slice(1, -1)}
      </code>
    ) : part.startsWith("**") ? (
      <b key={i}>{part.slice(2, -2)}</b>
    ) : (
      part
    ),
  );

function ShownToken({ token, onCopy, onDone, children }: { token: string; onCopy: (text: string, done: string) => void; onDone: () => void; children: ReactNode }) {
  const [wayId, setWayId] = useState<ConnectWay["id"]>(CONNECT_WAYS[0]!.id);
  const way = CONNECT_WAYS.find((w) => w.id === wayId)!;
  // the address the person sees: the demo's port on the demo, the server's own online
  const text = way.text(window.location.origin, token);
  return (
    <>
      <p className="mt-3">
        <b>Copy it now: it is shown only once.</b> InfoMapper keeps only a fingerprint of it, so it cannot show it again. If it gets lost, revoke it and make a new one.
      </p>
      <h3 className={STEP}>1. Your access token</h3>
      <div className="flex min-w-0 items-center gap-2 rounded-md border border-im-line bg-im-panel px-2.5 py-2">
        <code data-testid="text-token" className="min-w-0 flex-1 break-all font-mono text-[12px]">
          {token}
        </code>
        <Button variant="primary" data-testid="button-copy-token" onClick={() => onCopy(token, TOKEN_TEXTS.tokenCopied)}>
          Copy
        </Button>
      </div>
      <h3 className={STEP}>2. Connect your tool</h3>
      <Segmented testId="seg-token-tool" ariaLabel="Your tool" className="mb-2.5 max-w-full flex-wrap justify-self-start" value={wayId} onChange={setWayId} options={CONNECT_WAYS.map((w) => [w.id, w.name] as const)} />
      <div data-testid="section-connect" data-tool={way.id}>
        <ol className="list-decimal space-y-1 pl-5">
          {way.steps.map((step) => (
            <li key={step}>{marked(step)}</li>
          ))}
        </ol>
        <div className="relative mt-2.5">
          {/* room on the right, so the button never covers the text */}
          <pre
            data-testid="text-token-config"
            className="max-h-[240px] overflow-auto whitespace-pre-wrap break-words rounded-md border border-im-line bg-im-panel py-2.5 pl-3 pr-[120px] font-mono text-[12px] leading-[1.45]"
          >
            {text}
          </pre>
          <Button size="sm" className="absolute right-2 top-2" data-testid="button-copy-config" onClick={() => onCopy(text, way.copy.done)}>
            {way.copy.button}
          </Button>
        </div>
        <p className={way.keepsToken ? "mt-3 border-l-[3px] border-im-warn bg-im-panel px-3 py-2 text-[12.5px]" : "mt-2.5 text-[12.5px] text-im-ink-2"} data-testid="text-token-warning">
          {marked(way.note)}
        </p>
      </div>
      <p className="mt-2.5 text-[12.5px] text-im-ink-2" data-testid="text-same-rules">
        Your tool gets the same modelling rules as everyone. It does not see what you select in InfoMapper, so name the element in your question.
      </p>
      <h3 className={STEP}>3. Try it</h3>
      <p data-testid="text-try-it">Ask: “{FIRST_QUESTION}”</p>
      <p className="mt-1.5 text-[12.5px] text-im-ink-2">
        If your tool says the server is unavailable or refused, check that the token here has not expired or been revoked, and that it was copied whole.
      </p>
      {children}
      <div className="mt-4 flex justify-end">
        <Button variant="primary" data-testid="button-token-done" onClick={onDone}>
          Done
        </Button>
      </div>
    </>
  );
}
