"use client";

// A button that copies, and says for a moment whether it could (slice 70, step 4).

import { useEffect, useRef, useState } from "react";
import { CHAT_TEXTS } from "@/domain/chat/words";
import { Button } from "@/ui/components/button";

const SAID_MS = 1500;

export function CopyButton({ text, label = CHAT_TEXTS.copy.button, disabled, testId }: { text: () => string; label?: string; disabled?: boolean; testId: string }) {
  const [said, setSaid] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const say = (words: string) => {
    setSaid(words);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaid(null), SAID_MS);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text());
      say(CHAT_TEXTS.copy.copied);
    } catch {
      say(CHAT_TEXTS.copy.refused);
    }
  };
  return (
    <Button variant="quiet" size="sm" disabled={disabled} onClick={() => void copy()} data-testid={testId}>
      <span aria-live="polite">{said ?? label}</span>
    </Button>
  );
}
