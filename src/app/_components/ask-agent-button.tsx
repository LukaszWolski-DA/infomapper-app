"use client";

import { useToast } from "@/ui/components/toast";
import { toolButtonVariants } from "@/ui/components/tool-button";
import { CHAT_WINDOW_TEXTS, openChatWindow } from "@/ui/chat-window";
import { cn } from "@/ui/lib/utils";

/** «Ask the agent» (slice 70, D-S6): the workspace's chat in its own window; beside «Help», its word hidden up to 1,500 px as Help's. */
export function AskAgentButton({ workspaceId, personId }: { workspaceId: string; personId: string }) {
  const toast = useToast();
  return (
    <button
      type="button"
      onClick={() => openChatWindow(workspaceId, personId, (text) => toast(text, "refusal"))}
      data-testid="button-ask-agent"
      title={CHAT_WINDOW_TEXTS.tooltip}
      aria-label={CHAT_WINDOW_TEXTS.button}
      className={cn(toolButtonVariants(), "flex-none gap-1.5 px-1.5")}
    >
      <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-current stroke-[1.4] [stroke-linecap:round] [stroke-linejoin:round]" aria-hidden>
        <path d="M3.5 2.8h9a1.3 1.3 0 011.3 1.3v5.6a1.3 1.3 0 01-1.3 1.3H7.8L4.9 13.6V11H3.5a1.3 1.3 0 01-1.3-1.3V4.1a1.3 1.3 0 011.3-1.3z" />
        <path d="M5.2 5.7h5.6M5.2 8.1h3.6" />
      </svg>
      <span className="max-[1501px]:hidden">{CHAT_WINDOW_TEXTS.button}</span>
    </button>
  );
}
