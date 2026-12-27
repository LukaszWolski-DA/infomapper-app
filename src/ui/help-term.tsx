"use client";

// The "?" next to a term (slice 48, step 4a; AC-1; prototype 13b's `.hq` and `.hpop`): a 24 px icon button after a panel's
// label (D-89's target; the prototype's 16 px circle drawn inside it) whose pop-over lists each linked topic's title, its
// one-sentence definition and "See example →", which opens that topic's help page. Esc or a click elsewhere closes it;
// while it is open Esc reaches nothing else (the canvas keeps its selection). It writes nothing. The label's key and text
// go through the registry (`HELP_TERMS`): a label that no longer reads as registered draws no "?".

import { Popover } from "radix-ui";
import { useEffect, useState } from "react";
import { termTopics, type HelpTermKey } from "@/domain/help/terms";
import { HELP_CHAPTERS } from "@/domain/help/topics";
import { MENU_CONTENT } from "@/ui/components/menu";
import { iconButtonVariants } from "@/ui/components/icon-button";
import { openHelp } from "@/ui/help-store";
import { cn } from "@/ui/lib/utils";

export const HELP_TERM_TEXTS = {
  see: "See example →",
  title: (titles: readonly string[]) => `What is ${titles.join(" / ")}? Example and help page`,
  label: (titles: readonly string[]) => `Help: ${titles.join(", ")}`,
  infocube: "InfoCube",
  elsewhere: (chapter: string) => `The whole topic is in the help of InfoMapper's main window, under “${chapter}”.`,
} as const;

const question = (large?: boolean) => (
  <svg viewBox="0 0 16 16" aria-hidden className={cn(large ? "size-4" : "size-3.5", "fill-none stroke-current stroke-[1.4] [stroke-linecap:round]")}>
    <circle cx="8" cy="8" r="6.2" />
    <path d="M6.3 6.2a1.8 1.8 0 113 1.4c-.7.5-1.3.9-1.3 1.8M8 11.3v.2" />
  </svg>
);

/**
 * The "?" for the label `label` registered under `term`; nothing while the label does not read as registered. `large`
 * (slice 49, AC-7: the Baselines tab's): a 16 px icon in the same 24 px target. `inPlace` (slice 70, the chat's window,
 * which has no help page and which nothing may lead out of): the pop-over says where the topic is instead of opening it.
 */
export function HelpTerm({ term, label, className, large, inPlace }: { term: HelpTermKey; label: string; className?: string; large?: boolean; inPlace?: boolean }) {
  const topics = termTopics(term, label);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    // Esc closes the pop-over and nothing else: it never reaches the canvas or the panel (window, capture phase)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      e.preventDefault();
      setOpen(false);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open]);
  if (!topics.length) return null;
  const titles = topics.map((t) => t.title);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        type="button"
        aria-label={HELP_TERM_TEXTS.label(titles)}
        title={inPlace ? HELP_TERM_TEXTS.label(titles) : HELP_TERM_TEXTS.title(titles)}
        data-testid="button-help-term"
        data-term={term}
        className={cn(iconButtonVariants({ size: "xs" }), "-my-1 align-middle text-im-ink-3 enabled:hover:bg-im-logical-soft enabled:hover:text-im-logical data-[state=open]:bg-im-logical-soft data-[state=open]:text-im-logical", className)}
      >
        {question(large)}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          collisionPadding={8}
          aria-label="Help"
          data-testid="popover-help-term"
          data-term={term}
          className={cn("z-50 w-[300px] py-1 text-[12.5px]", MENU_CONTENT)}
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          {topics.map((t, i) => (
            <div key={t.id} className={cn("px-2.5 py-2", i > 0 && "border-t border-im-line")} data-testid="help-term-topic" data-topic={t.id}>
              <b className="font-semibold">{t.title}</b>
              {t.cube && <span className="ml-1.5 rounded-sm bg-im-map-soft px-1.5 text-[12px] font-semibold text-im-map">{HELP_TERM_TEXTS.infocube}</span>}
              <p className="mb-1.5 mt-1 leading-[1.45] text-im-ink-2">{t.short}</p>
              {inPlace ? (
                <p className="m-0 leading-[1.45] text-im-ink-3">{HELP_TERM_TEXTS.elsewhere(HELP_CHAPTERS[t.chapter])}</p>
              ) : (
                <button
                  type="button"
                  className="inline-flex min-h-target items-center text-im-logical underline-offset-2 outline-none hover:underline focus-visible:underline"
                  data-testid="button-help-term-see"
                  onClick={() => {
                    setOpen(false);
                    openHelp(t.id);
                  }}
                >
                  {HELP_TERM_TEXTS.see}
                </button>
              )}
            </div>
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
