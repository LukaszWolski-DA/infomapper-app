"use client";

// One read of the model for the chat's window (slice 70): `POST /w/{workspaceId}/agent-tool`, with the person's own session,
// naming whom the window was opened for. It never sees the key.

import type { ToolCall } from "@/domain/chat/provider";
import type { ToolReply, ToolRequest } from "@/domain/chat/tool-call";

export const readTool =
  (workspaceId: string, person: string) =>
  async ({ name, input }: ToolCall, signal: AbortSignal): Promise<ToolReply> => {
    try {
      const body: ToolRequest = { person, tool: name, input };
      const response = await fetch(`/w/${workspaceId}/agent-tool`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
      const reply: unknown = await response.json();
      if (reply && typeof reply === "object" && ("ok" in reply || "denied" in reply)) return reply as ToolReply;
    } catch (e) {
      if (signal.aborted) throw e;
      // no connection, or no answer of the app's own
    }
    return { denied: "failed" };
  };
