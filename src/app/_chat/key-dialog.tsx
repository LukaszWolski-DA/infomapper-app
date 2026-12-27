"use client";

// «Provider and key» (slice 70, step 2): the provider, the person's key, whether this device remembers it, the model, and
// the consent. The key's field has no `name` and is drawn only once the page runs, so no form can put a key into an
// address; it is no password field, whose value a browser offers to save, and nothing checks its spelling elsewhere.

import { useState } from "react";
import { accessTokensHref } from "@/app/_lib/paths";
import { CHAT_MODELS, chatModel, looksLikeKey } from "@/domain/chat/models";
import { Button } from "@/ui/components/button";
import { CHECK_LABEL } from "@/ui/components/check";
import { Dialog, DialogContent, DialogTitle } from "@/ui/components/dialog";
import { Field } from "@/ui/components/field";
import { Input } from "@/ui/components/input";
import { Segmented } from "@/ui/components/segmented";
import { Select } from "@/ui/components/select";
import { rememberedModel } from "@/ui/chat-model";
import { HelpTerm } from "@/ui/help-term";
import { cn } from "@/ui/lib/utils";
import type { ConnectedKey } from "./chat-key";
import { CHAT_TEXTS } from "@/domain/chat/words";

const T = CHAT_TEXTS.key;
const LINK = "inline-flex min-h-target items-center text-im-logical underline-offset-2 outline-none hover:underline focus-visible:underline";
/** Beside a text of several lines, the box stays at its first. */
const LONG = "items-start [&>input]:mt-1 [&>input]:flex-none";

export function KeyDialog({ workspaceId, person, now, onConnect, onRemove, onClose }: { workspaceId: string; person: string; now: ConnectedKey | null; onConnect: (key: ConnectedKey) => void; onRemove: () => void; onClose: () => void }) {
  const [key, setKey] = useState(now?.key ?? "");
  const [remembered, setRemembered] = useState(now?.remembered ?? false);
  const [model, setModel] = useState(chatModel(now?.model ?? rememberedModel(person)).id);
  const [consent, setConsent] = useState(now !== null);
  const [empty, setEmpty] = useState(false);
  const typed = key.trim();

  const submit = () => {
    if (!typed) return setEmpty(true);
    onConnect({ key: typed, model, remembered });
  };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[94vh] grid-cols-[minmax(0,1fr)] gap-4 overflow-y-auto border-im-line bg-im-surface text-[13px] text-im-ink sm:max-w-[520px]" data-testid="dialog-chat-key" aria-describedby={undefined}>
        <div className="flex items-center gap-0.5 pr-8">
          <DialogTitle className="text-title">{T.title}</DialogTitle>
          <HelpTerm term="providerKey" label={T.title} inPlace />
        </div>
        <Field label={T.provider}>
          {({ labelId }) => (
            <Segmented
              value="anthropic"
              options={[["anthropic", T.anthropic], ["openai", T.openai]] as const}
              disabledValues={["openai"]}
              onChange={() => undefined}
              labelledBy={labelId}
              className="flex-wrap"
              testId="seg-chat-provider"
            />
          )}
        </Field>
        <Field label={T.label} error={empty && !typed ? T.empty : undefined} hint={typed && !looksLikeKey(typed) ? T.unlike : undefined}>
          {({ id, hintId }) => (
            <Input
              id={id}
              aria-describedby={hintId}
              aria-invalid={empty && !typed ? true : undefined}
              value={key}
              onChange={(e) => setKey(e.currentTarget.value)}
              onKeyDown={(e) => e.key === "Enter" && consent && submit()}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              className="font-mono [-webkit-text-security:disc]"
              data-testid="input-chat-key"
            />
          )}
        </Field>
        <label className={cn(CHECK_LABEL, LONG)}>
          <input type="checkbox" checked={remembered} onChange={(e) => setRemembered(e.currentTarget.checked)} data-testid="check-chat-remember" />
          <span>
            {T.remember}
            <span className="block text-small text-im-ink-3">{T.remembered}</span>
          </span>
        </label>
        <Field label={T.model} hint={chatModel(model).note}>
          {({ id, labelId, hintId }) => (
            <Select id={id} aria-labelledby={labelId} aria-describedby={hintId} value={model} onValueChange={setModel} options={CHAT_MODELS.map((m) => ({ value: m.id, label: m.name }))} data-testid="select-chat-model" />
          )}
        </Field>
        <div className="rounded-md bg-im-panel px-3 py-2.5">
          <b className="font-semibold">{T.safer}</b>
          <ul className="m-0 mt-1 list-disc pl-[18px] text-im-ink-2">
            {T.advice.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
        <label className={cn(CHECK_LABEL, LONG)}>
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.currentTarget.checked)} data-testid="check-chat-consent" />
          <span>{T.consent}</span>
        </label>
        <p className="m-0 text-im-ink-3">
          {T.already}{" "}
          <a href={accessTokensHref(workspaceId)} target="_blank" rel="noopener" className={LINK} data-testid="link-chat-own-tool">
            {CHAT_TEXTS.noKey.tool}
          </a>
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          {now && (
            <Button variant="danger" className="mr-auto" onClick={onRemove} data-testid="button-chat-key-remove">
              {T.remove}
            </Button>
          )}
          <Button onClick={onClose} data-testid="button-chat-key-cancel">
            {T.cancel}
          </Button>
          <Button variant="primary" disabled={!consent} onClick={submit} data-testid="button-chat-key-save">
            {now ? T.save : T.connect}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
