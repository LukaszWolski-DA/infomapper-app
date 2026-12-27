"use client";

// The window's conversation and its subject (slice 70, step 3): the conversation lives as long as the window and survives
// the key's removal; the subject follows the main window of this workspace that the person used last (D-T10).

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Conversation } from "@/domain/chat/conversation";
import type { ChatAgent } from "@/domain/chat/provider";
import { NO_SUBJECT, withView, type SubjectState } from "@/domain/chat/subject";
import { agentChannel, MainWindows } from "@/ui/agent-channel";
import { readTool } from "./read-tool";

export function useConversation(person: string, workspace: { id: string; name: string }, agent: ChatAgent) {
  const [conversation] = useState(() => new Conversation({ agent, workspace: workspace.name, runTool: readTool(workspace.id, person) }));
  const view = useSyncExternalStore(conversation.subscribe, conversation.current, conversation.current);
  return { conversation, view };
}

export function useSubject(person: string, workspaceId: string) {
  const [subject, setSubject] = useState<SubjectState>(NO_SUBJECT);
  useEffect(() => {
    const windows = new MainWindows(workspaceId);
    const channel = agentChannel(person, (message) => {
      const view = windows.hear(message);
      if (view) setSubject((now) => withView(now, view));
    });
    channel.tell({ t: "ask", workspace: workspaceId });
    return channel.close;
  }, [person, workspaceId]);
  return [subject, useCallback((change: (now: SubjectState) => SubjectState) => setSubject(change), [])] as const;
}
