"use client";

// The person's key in the chat's window (slice 70, AC-3): in this window's memory, and on the device only when they asked
// for it. It leaves the window for the provider alone (`anthropic.ts`); no request to InfoMapper's server, address or log holds it.

import { useCallback, useEffect, useState } from "react";
import { onAgentMessage, tellAgentWindows } from "@/ui/agent-channel";
import { rememberedModel, rememberModel } from "@/ui/chat-model";
import { forgetKey, readKey, rememberKey } from "@/ui/chat-store";

export interface ConnectedKey {
  readonly key: string;
  readonly model: string;
  readonly remembered: boolean;
}
/** `reading`: the device is being asked for a remembered key. */
export type KeyState = "reading" | "none" | ConnectedKey;

export function useChatKey(person: string) {
  const [state, setState] = useState<KeyState>("reading");
  const [signedOut, setSignedOut] = useState(false);
  /** The browser kept nothing although it was asked to. */
  const [notKept, setNotKept] = useState(false);

  useEffect(() => {
    let gone = false;
    // a key typed in this window meanwhile stays
    const read = () =>
      void readKey(person).then((found) => {
        if (!gone) setState((now) => (typeof now === "object" ? now : found ? { key: found.key, model: rememberedModel(person) ?? found.model, remembered: true } : "none"));
      });
    read();
    const stop = onAgentMessage(person, ({ t }) => {
      if (t === "key-stored") return read();
      if (t !== "key-removed" && t !== "signed-out") return;
      setState("none");
      if (t === "signed-out") setSignedOut(true);
    });
    return () => {
      gone = true;
      stop();
    };
  }, [person]);

  const connect = useCallback(
    async ({ key, model, remembered }: ConnectedKey) => {
      rememberModel(person, model);
      const kept = remembered && (await rememberKey({ person, provider: "anthropic", key, model }));
      if (kept) tellAgentWindows(person, { t: "key-stored" });
      else await forgetKey(person);
      setNotKept(remembered && !kept);
      setState({ key, model, remembered: kept });
    },
    [person],
  );
  const remove = useCallback(async () => {
    setState("none");
    setNotKept(false);
    await forgetKey(person);
    tellAgentWindows(person, { t: "key-removed" });
  }, [person]);

  /** Someone else is signed in: this window lets go of the key; the device keeps the one its owner remembered. */
  const letGo = useCallback(() => setState("none"), []);

  return { state, signedOut, notKept, connect, remove, letGo };
}
