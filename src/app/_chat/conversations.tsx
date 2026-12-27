"use client";

// «Conversations» (slice 70, Q3): those this browser keeps about the workspace, to open, go on with or delete.

import { useCallback, useEffect, useState } from "react";
import { HISTORY, type KeptConversation } from "@/domain/chat/kept";
import { CHAT_TEXTS } from "@/domain/chat/words";
import { Button } from "@/ui/components/button";
import { Dialog, DialogContent, DialogTitle } from "@/ui/components/dialog";
import { forgetConversation, forgetConversations, listConversations } from "@/ui/chat-history";
import { minuteText } from "@/ui/local-time";
import type { Keeper } from "./keeper";

const T = CHAT_TEXTS.history;

export function Conversations({ keeper, person, workspace, onOpen, onClose }: { keeper: Keeper; person: string; workspace: { id: string; name: string }; onOpen: (kept: KeptConversation) => void; onClose: () => void }) {
  /** `reading`, then the list; null: this browser keeps nothing. */
  const [list, setList] = useState<readonly KeptConversation[] | null | "reading">("reading");
  const [sure, setSure] = useState(false);
  const read = useCallback(async () => {
    await keeper.settled();
    return listConversations(person, workspace.id);
  }, [keeper, person, workspace.id]);
  useEffect(() => {
    let gone = false;
    void read().then((found) => !gone && setList(found));
    return () => {
      gone = true;
    };
  }, [read]);

  const forget = async (k: KeptConversation) => {
    // the one in the window goes with it, or its next answer would write it again
    if (keeper.isOpen(k.id)) keeper.fresh();
    await forgetConversation(k.id);
    setList(await read());
  };
  const forgetAll = async () => {
    setSure(false);
    if (Array.isArray(list) && list.some((k) => keeper.isOpen(k.id))) keeper.fresh();
    await forgetConversations(person, workspace.id);
    setList(await read());
  };
  const kept = Array.isArray(list) ? (list as readonly KeptConversation[]) : [];
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="inset-y-0 top-0 left-0 flex h-dvh w-[min(320px,90%)] max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 border-r border-im-line bg-im-surface p-0 text-[13px] text-im-ink sm:max-w-none"
        data-testid="panel-chat-conversations"
        aria-describedby={undefined}
      >
        <div className="flex h-12 flex-none items-center gap-2 border-b border-im-line px-3">
          <DialogTitle className="flex-1 text-body font-semibold">{T.title}</DialogTitle>
          <Button variant="quiet" size="sm" onClick={onClose} data-testid="button-chat-conversations-close">
            {T.close}
          </Button>
        </div>
        <ul className="m-0 min-h-0 flex-1 list-none overflow-y-auto p-2" data-testid="list-chat-conversations" data-state={list === "reading" ? "reading" : "read"}>
          {kept.map((k) => (
            <li key={k.id} className="flex items-center rounded-lg hover:bg-im-hover" data-testid="row-chat-conversation" data-id={k.id}>
              <button
                type="button"
                aria-current={keeper.isOpen(k.id) || undefined}
                onClick={() => onOpen(k)}
                className="min-w-0 flex-1 px-2.5 py-2 text-left outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-im-logical aria-[current]:font-medium"
                data-testid="button-chat-conversation"
              >
                <span className="line-clamp-2 [overflow-wrap:anywhere]">{k.title}</span>
                <small className="block text-small font-normal text-im-ink-3">{minuteText(k.at)}</small>
              </button>
              <Button variant="quiet" size="sm" className="text-im-warn" aria-label={T.deleteOne(k.title)} onClick={() => void forget(k)} data-testid="button-chat-conversation-delete">
                {T.delete}
              </Button>
            </li>
          ))}
          {list !== "reading" && !kept.length && <li className="px-2.5 py-2 text-small text-im-ink-3">{list === null ? T.noStorage : T.none}</li>}
        </ul>
        <div className="grid flex-none gap-2 border-t border-im-line p-3">
          <p className="m-0 text-small text-im-ink-3">{T.where}</p>
          <p className="m-0 text-small text-im-ink-3">{T.limit(HISTORY.conversations, HISTORY.megabytes)}</p>
          {sure ? (
            <div className="grid gap-2" role="alertdialog" aria-label={T.deleteAll}>
              <p className="m-0 [overflow-wrap:anywhere]">{T.sure(workspace.name)}</p>
              <div className="flex justify-end gap-2">
                <Button size="sm" autoFocus onClick={() => setSure(false)} data-testid="button-chat-delete-all-cancel">
                  {CHAT_TEXTS.key.cancel}
                </Button>
                <Button variant="danger" size="sm" onClick={() => void forgetAll()} data-testid="button-chat-delete-all-sure">
                  {T.deleteAll}
                </Button>
              </div>
            </div>
          ) : (
            <Button variant="danger" size="sm" disabled={!kept.length} onClick={() => setSure(true)} data-testid="button-chat-delete-all">
              {T.deleteAll}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
