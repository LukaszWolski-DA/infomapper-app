"use client";

// Slice 49 (S49-04, LF-27; T6): a group of Model checks or Model consistency on the project home as one line (its arrow,
// severity, module, name and count), its hint and lines under it once opened. A High group is open at first, the others
// shut; a click opens or shuts it, and what is open is kept for this browser session (`sessionStorage`, per project),
// applied after hydration, so a group opened by hand shows shut for one frame on a reload. A group without a severity
// (consistency's requirements and systems) counts as Normal.
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/ui/lib/utils";

export const CHECKS_OPEN_KEY = (projectId: string) => `infomapper:checks-open:${projectId}`;

function readOpen(projectId: string): Record<string, boolean> {
  try {
    const v = JSON.parse(window.sessionStorage.getItem(CHECKS_OPEN_KEY(projectId)) ?? "{}") as unknown;
    return v && typeof v === "object" ? (v as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export function CheckFold({
  projectId,
  id,
  high,
  header,
  aside,
  className,
  children,
  ...data
}: {
  projectId: string;
  /** The group's key in the kept state ("checks:{id}", "consistency:{key}", "unfinished", "unfinished:{kind}"). */
  id: string;
  high: boolean;
  header: ReactNode;
  /** Beside the header, outside its button (slice 66: the help's "?"; a button inside a button would be invalid). */
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
} & { [key: `data-${string}`]: string | undefined }) {
  const [open, setOpen] = useState(high);
  useEffect(() => {
    const kept = readOpen(projectId)[id];
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the session's choice, read after hydration
    if (kept !== undefined) setOpen(kept);
  }, [projectId, id]);
  const toggle = () => {
    const next = !open;
    setOpen(next);
    try {
      window.sessionStorage.setItem(CHECKS_OPEN_KEY(projectId), JSON.stringify({ ...readOpen(projectId), [id]: next }));
    } catch {
      // not kept
    }
  };
  return (
    <div className={cn("mb-1.5 rounded-lg border border-im-line bg-im-surface", high && "border-l-[3px] border-l-im-warn", className)} {...data} data-open={open}>
      <div className={cn("flex items-center", aside && "pr-1.5")}>
      <button type="button" aria-expanded={open} onClick={toggle} className="flex min-h-target min-w-0 flex-1 items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-im-hover" data-testid="check-fold">
        <svg viewBox="0 0 16 16" aria-hidden className={cn("size-4 flex-none fill-none stroke-im-ink-2 stroke-[1.6] transition-transform duration-100", !open && "-rotate-90")}>
          <path d="M4.5 6.5l3.5 3.5 3.5-3.5" />
        </svg>
        {header}
      </button>
      {aside}
      </div>
      {/* a shut group keeps its lines in the page, hidden: the server's links stay, nothing is read again on opening */}
      <div className="px-2.5 pb-2" hidden={!open}>
        {children}
      </div>
    </div>
  );
}
