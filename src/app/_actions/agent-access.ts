"use server";

// The two screens of the agents' access (slice 65, step 3b): «Access tokens…» and the switch in a workspace's Settings.
// Each checks the session and hands on to `../_lib/agent-tokens.ts`; while `INFOMAPPER_AGENT_READ` is not on every one is
// refused. A new token travels in `createTokenAction`'s answer only, once; nothing here logs it.

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { TokensView } from "@/domain/agent/view";
import type { MadeToken } from "@/domain/commands/agent-access";
import { makeToken, revokeToken, switchAgentRead, tokensView } from "../_lib/agent-tokens";
import type { ActionResult } from "../_lib/run-command";
import { getSession, type Session } from "../_lib/session";

const createSchema = z.object({ name: z.string().max(1_000), workspaceIds: z.array(z.string()).max(1_000), days: z.number() });

async function signedIn<T>(work: (session: Session) => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  const session = await getSession();
  if (!session) return { ok: false, code: "unauthenticated", message: "Your session has ended. Sign in again." };
  try {
    return await work(session);
  } catch (e) {
    // what kind of error it was, never its row or a token
    console.error("Agent access failed:", e instanceof Error ? e.name : "unknown error");
    return { ok: false, code: "unexpected", message: "Something went wrong. Nothing was saved." };
  }
}

const invalid = { ok: false as const, code: "invalid" as const, message: "That request is not valid." };

/** The person's tokens and the workspaces they may pick, read when the dialog opens and after each change. */
export async function accessTokensAction(): Promise<ActionResult<TokensView>> {
  return signedIn((session) => tokensView(session));
}

export async function createTokenAction(input: { name: string; workspaceIds: string[]; days: number }): Promise<ActionResult<MadeToken & { token: string }>> {
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return invalid;
  const result = await signedIn((session) => makeToken(session, parsed.data));
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

/** Revokes the person's own token; «Remove» of an expired one is the same write. */
export async function revokeTokenAction(tokenId: string): Promise<ActionResult<{ tokenId: string }>> {
  if (typeof tokenId !== "string") return invalid;
  const result = await signedIn((session) => revokeToken(session, tokenId));
  if (result.ok) revalidatePath("/", "layout");
  return result;
}

/** The workspace's switch. A refusal brings the fresh page too: someone else may have switched it meanwhile. */
export async function switchAgentReadAction(workspaceId: string, on: boolean): Promise<ActionResult<{ on: boolean }>> {
  if (typeof workspaceId !== "string" || typeof on !== "boolean") return invalid;
  const result = await signedIn((session) => switchAgentRead(session, workspaceId, on));
  if (result.ok || result.code !== "locked") revalidatePath("/", "layout");
  return result;
}
