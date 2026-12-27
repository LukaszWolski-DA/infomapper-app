"use client";

// A problem in plain words with its next step (slice 70, AC-8). The question stays above it.

import type { Problem, ProblemKind } from "@/domain/chat/provider";
import { CHAT_TEXTS } from "@/domain/chat/words";
import { Button } from "@/ui/components/button";

export type NextStep = "again" | "settings" | "console" | "edit" | "fresh";
const STEPS: Readonly<Partial<Record<ProblemKind, NextStep>>> = {
  resources: "console",
  key: "settings",
  organization_key: "settings",
  not_allowed: "settings",
  retention: "settings",
  no_browsers: "settings",
  declined: "edit",
  no_room: "fresh",
  off: undefined,
};
const CONSOLE = "https://platform.claude.com/settings/billing";

/** `changed`: the key or the model is another than the one the question was asked with. `onStep` absent: an older question's problem. */
export function ProblemBox({ problem, changed, onStep }: { problem: Problem; changed: boolean; onStep?: (step: NextStep) => void }) {
  // the window shows that instead of its conversation (`chat-window.tsx`)
  if (problem.kind === "other_person") return null;
  const [title, text, action] = CHAT_TEXTS.problems[problem.kind];
  const step = problem.kind in STEPS ? STEPS[problem.kind] : "again";
  const says = problem.kind === "other" ? text.replace("{says}", () => problem.says) : problem.kind === "too_many" && problem.seconds ? CHAT_TEXTS.waitSeconds(problem.seconds) : text;
  // the question can be asked again once its own step may have helped
  const again = step === "console" || problem.kind === "off" || (step === "settings" && changed);
  return (
    <div role="alert" className="grid gap-1.5 rounded-md border border-im-line bg-im-warn-soft p-3" data-testid="box-chat-problem" data-kind={problem.kind}>
      <b className="font-semibold">{title}</b>
      <span className="text-im-ink-2 [overflow-wrap:anywhere]">{says}</span>
      {onStep && (step || again) && (
        <div className="mt-1 flex flex-wrap gap-2">
          {step === "console" ? (
            <Button asChild size="sm">
              <a href={CONSOLE} target="_blank" rel="noopener noreferrer" data-testid="button-chat-problem">
                {action}
              </a>
            </Button>
          ) : (
            step && (
              <Button size="sm" onClick={() => onStep(step)} data-testid="button-chat-problem">
                {action}
              </Button>
            )
          )}
          {again && (
            <Button size="sm" onClick={() => onStep("again")} data-testid="button-chat-again">
              {CHAT_TEXTS.tryAgain}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
