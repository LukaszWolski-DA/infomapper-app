// The chat «Ask the agent» about one workspace's model (slice 70): `/w/{workspaceId}/ask`, a window of its own outside
// AppShell. The one page that may reach the AI provider; it comes without a session too and then says so, reading nothing
// (`src/proxy.ts`). Not found while this server lets no agent read, or for a person who is no member of the workspace.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChatWindow } from "@/app/_chat/chat-window";
import { askStart } from "@/app/_lib/ask-start";
import { TimingRecord } from "@/app/_lib/timing";
import { chatTitle } from "@/ui/chat-window";

type Props = { params: Promise<{ workspaceId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const start = await askStart((await params).workspaceId);
  return { title: chatTitle(start?.at === "open" ? start.workspace.name : null) };
}

export default async function AskPage({ params }: Props) {
  const start = await askStart((await params).workspaceId);
  if (!start) notFound();
  return (
    <>
      <ChatWindow start={start} />
      <TimingRecord />
    </>
  );
}
