"use client";

// Signing out in the browser (slice 70, D-S5): the server ends the session, but the chat's remembered key is on this device,
// where the server cannot delete it. So every «Sign out» goes through here: the key first, then the person's open chat
// windows, then the server. The conversations stay.

import { tellAgentWindows } from "@/ui/agent-channel";
import { forgetKey } from "@/ui/chat-store";
import { signOut } from "../_actions/session";

/** A browser whose storage does not answer never keeps a person signed in. */
const STORAGE_WAIT_MS = 1_500;

export async function signOutHere(personId: string): Promise<void> {
  await Promise.race([forgetKey(personId).catch(() => undefined), new Promise((done) => setTimeout(done, STORAGE_WAIT_MS))]);
  tellAgentWindows(personId, { t: "signed-out" });
  await signOut();
}
