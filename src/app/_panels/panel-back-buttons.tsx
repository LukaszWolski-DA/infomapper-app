"use client";

// The details panel's ‹ and › (slice 49, AC-5): at the right end of the panel's kind line, after "Show on canvas".
// They read what the inspector's history offers (`usePanelBack`, `panel-back.tsx`) from a context, so `Kind` draws them
// in every panel without knowing the history; outside the details panel (a home's list) there is no context and no
// buttons.

import { createContext, useContext } from "react";
import { IconButton } from "@/ui/components/icon-button";

export interface PanelBackMove {
  /** Greyed when there is nowhere to go. */
  enabled: boolean;
  /** "Back to {name}", with " (on {canvas})" when it is on another canvas. */
  title: string;
  go: () => void;
}

export interface PanelBackValue {
  back: PanelBackMove;
  forward: PanelBackMove;
}

export const PanelBackCtx = createContext<PanelBackValue | null>(null);

const Arrow = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-current stroke-[1.6]" aria-hidden>
    <path d={d} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export function PanelBackButtons() {
  const v = useContext(PanelBackCtx);
  if (!v) return null;
  return (
    <div className="-my-1 flex flex-none items-center" data-testid="group-panel-back">
      <IconButton size="xs" label={v.back.title} title={v.back.title} disabled={!v.back.enabled} onClick={v.back.go} data-testid="button-panel-back">
        <Arrow d="M10 3.5 5.5 8l4.5 4.5" />
      </IconButton>
      <IconButton size="xs" label={v.forward.title} title={v.forward.title} disabled={!v.forward.enabled} onClick={v.forward.go} data-testid="button-panel-forward">
        <Arrow d="M6 3.5 10.5 8 6 12.5" />
      </IconButton>
    </div>
  );
}
