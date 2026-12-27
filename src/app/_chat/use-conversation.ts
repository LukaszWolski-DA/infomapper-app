"use client";

// The window's conversation and its subject (slice 70): the conversation lives as long as the window and survives the key's
// removal, and this browser keeps it (`keeper.ts`); the subject follows the main window of this workspace that the person used
// last (D-T10).

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Conversation } from "@/domain/chat/conversation";
import type { ChatAgent } from "@/domain/chat/provider";
import { NO_SUBJECT, withView, type SubjectState } from "@/domain/chat/subject";
import { Keeper } from "./keeper";
import { MainLink } from "./main-link";
import { readTool } from "./read-tool";

export function useConversation(person: string, workspace: { id: string; name: string }, agent: ChatAgent) {
  const [{ conversation, keeper }] = useState(() => {
    const conversation = new Conversation({ agent, workspace: workspace.name, runTool: readTool(workspace.id, person) });
    return { conversation, keeper: new Keeper(conversation, person, workspace.id) };
  });
  const view = useSyncExternalStore(conversation.subscribe, conversation.current, conversation.current);
  const notKept = useSyncExternalStore(keeper.subscribe, keeper.current, keeper.current);
  useEffect(() => keeper.start(), [keeper]);
  return { conversation, keeper, view, notKept };
}

export function useSubject(person: string, workspaceId: string) {
  const [subject, setSubject] = useState<SubjectState>(NO_SUBJECT);
  const [link] = useState(() => new MainLink(person, workspaceId));
  useEffect(() => link.open((view) => setSubject((now) => withView(now, view))), [link]);
  return { subject, setSubject: useCallback((change: (now: SubjectState) => SubjectState) => setSubject(change), []), link };
}
