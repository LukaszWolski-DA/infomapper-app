"use client";

// Slice 54 (D-T5): a name that opens its help topic at once (the portfolio's modules and sources), not through a "?"'s
// popover: the same `openHelp` that «See example →» calls. Text that reads as a link in the colour around it, a 24 px
// target whose line keeps its height (the negative margin), the focus ring of the app's links.

import type { ReactNode } from "react";
import { cn } from "@/ui/lib/utils";
import { openHelp } from "@/ui/help-store";

export function HelpLink({ topic, title, className, children, testId }: { topic: string; title: string; className?: string; children: ReactNode; testId?: string }) {
  return (
    <button
      type="button"
      onClick={() => openHelp(topic)}
      title={title}
      data-testid={testId ?? `link-help-${topic}`}
      data-topic={topic}
      className={cn(
        "-my-1 inline-flex min-h-target items-center self-start text-left underline decoration-current/35 underline-offset-[3px] outline-none hover:decoration-current focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-im-logical",
        className,
      )}
    >
      {children}
    </button>
  );
}
