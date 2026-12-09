"use client";

// The help page (slice 48, step 3a; S48-03; prototype 13b's `HELP.page`): over the whole app, never a route, so the page
// behind keeps its selection, view and undo. A bar ("← Back to work", Help, the chapter and topic, ✕); on the left the
// chapters A–L with their topics, the active ones and those still to come (greyed, with the help slice that brings them,
// not clickable); then the article by the topic's kind (a guide, a term, a module); at the left's foot the example's box
// with "Open the example". Its state is `help-store.ts` (Esc, the browser's Back). A term shows its canvas of the example
// under "In the example" (`help-figure.tsx`, step 3b); a guide and a module have none, as in the prototype. The app behind is `inert` while the help shows, so Tab stays in it.

import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { HELP_CHAPTERS, HELP_SOON, HELP_TOPICS, helpTopic, type HelpChapter, type HelpTopic } from "@/domain/help/topics";
import type { HelpPlace } from "@/data/example/places";
import { Button } from "@/ui/components/button";
import { IconButton } from "@/ui/components/icon-button";
import { MENU_ITEM } from "@/ui/components/menu";
import { useToast } from "@/ui/components/toast";
import { closeHelp, helpState, openHelp, subscribeHelp } from "@/ui/help-store";
import { EXAMPLE_WINDOW_TEXTS, openExampleWindow } from "@/ui/example-window";
import { cn } from "@/ui/lib/utils";
import { HelpFigure } from "./help-figure";

/** The page's words (prototype 13b). */
export const HELP_TEXTS = {
  help: "Help",
  back: "← Back to work",
  close: "Close help",
  module: "Module or feature",
  infocube: "InfoCube",
  sections: {
    guide: ["Why it matters", "How to use it"],
    term: ["The problem", "How to do it in InfoMapper"],
    module: ["What it is for", "How to use it"],
  },
  inExample: "In the example",
  mistakes: "Common mistakes",
  openIn: "Open in example",
  openNote: (where: string) => `in a new window ${where}. The example is the same for everyone and read-only; your work here stays as it is.`,
  exampleBox: "The example opens in its own window: one model, the same for everyone, read-only.",
  comesWith: (slice: string) => `Comes with ${slice}`,
} as const;

const CHAPTERS = Object.keys(HELP_CHAPTERS) as HelpChapter[];
const useHelp = () => useSyncExternalStore(subscribeHelp, helpState, helpState);

/** The chapter and its name as the navigation and the bar write it: "A. Getting started". */
const chapterName = (c: HelpChapter) => `${c}. ${HELP_CHAPTERS[c]}`;

/**
 * The help over the page. `places`: each topic's place in the example (the server's, `helpPlaces`); `example`: this
 * window is the example's (there "Open in example" loads its place here, and the example's box is not offered).
 */
export function HelpPage({ places, example }: { places: Readonly<Record<string, HelpPlace>>; example: boolean }) {
  const { topic } = useHelp();
  if (topic === null || typeof document === "undefined") return null;
  return createPortal(<HelpOverlay topic={helpTopic(topic)} places={places} example={example} />, document.body);
}

function HelpOverlay({ topic, places, example }: { topic: HelpTopic; places: Readonly<Record<string, HelpPlace>>; example: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const article = useRef<HTMLElement>(null);
  const toast = useToast();

  // the page behind: inert while the help shows, its focus given back when the help closes
  useEffect(() => {
    const overlay = root.current;
    const focused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const behind = [...document.body.children].filter((el): el is HTMLElement => el instanceof HTMLElement && el !== overlay && !el.inert);
    for (const el of behind) el.inert = true;
    return () => {
      for (const el of behind) el.inert = false;
      focused?.focus({ preventScroll: true });
    };
  }, []);
  // each topic from its top, the article focused (as the prototype)
  useEffect(() => {
    article.current?.scrollTo({ top: 0 });
    article.current?.focus({ preventScroll: true });
  }, [topic.id]);

  const open = (place: HelpPlace) => {
    // in the example window its own place loads here, replacing the help's entry; elsewhere the example's window
    if (example) window.location.replace(place.href);
    else openExampleWindow(place.href, toast);
  };
  const place = places[topic.id];
  const [problem, how] = HELP_TEXTS.sections[topic.kind];
  const kicker = `${chapterName(topic.chapter)}${topic.kind === "module" ? ` · ${HELP_TEXTS.module}` : topic.kind === "term" && topic.cube && topic.chapter !== "G" ? ` · ${HELP_TEXTS.infocube}` : ""}`;

  return (
    <div ref={root} role="dialog" aria-modal="true" aria-label={HELP_TEXTS.help} data-testid="help-page" data-topic={topic.id} className="fixed inset-0 z-40 flex flex-col bg-im-surface text-im-ink">
      <div className="flex flex-none items-center gap-3 border-b border-im-line bg-im-panel px-4 py-2.5" data-testid="help-bar">
        <Button size="sm" onClick={closeHelp} data-testid="button-help-back">
          {HELP_TEXTS.back}
        </Button>
        <b className="text-body font-semibold">{HELP_TEXTS.help}</b>
        <span className="min-w-0 truncate text-small text-im-ink-3" data-testid="help-where">
          {chapterName(topic.chapter)} · {topic.title}
        </span>
        <span className="flex-1" />
        <IconButton label={HELP_TEXTS.close} onClick={closeHelp} data-testid="button-help-close">
          ✕
        </IconButton>
      </div>
      <div className="flex min-h-0 flex-1">
        <nav className="w-[260px] flex-none overflow-auto border-r border-im-line bg-im-panel px-2.5 py-4 max-[761px]:hidden" aria-label="Help topics" data-testid="help-nav">
          {CHAPTERS.map((c) => (
            <div key={c} data-testid="help-chapter" data-chapter={c}>
              <div className="mx-2 mb-1 mt-3 text-label uppercase tracking-wide text-im-ink-3">{chapterName(c)}</div>
              {HELP_TOPICS.filter((t) => t.chapter === c).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-current={t.id === topic.id ? "page" : undefined}
                  onClick={() => openHelp(t.id)}
                  data-testid="help-topic"
                  data-topic={t.id}
                  className={cn(MENU_ITEM, "w-full", t.id === topic.id && "bg-im-logical-soft font-semibold text-im-logical hover:bg-im-logical-soft")}
                >
                  <span className="min-w-0 flex-1">{t.title}</span>
                  {t.cube && <span className="flex-none rounded-sm bg-im-map-soft px-1.5 text-[10px] font-semibold text-im-map">{HELP_TEXTS.infocube}</span>}
                </button>
              ))}
              {HELP_SOON[c]?.titles.map((title) => (
                <button key={title} type="button" disabled title={HELP_TEXTS.comesWith(HELP_SOON[c]!.slice)} data-testid="help-soon" className={cn(MENU_ITEM, "w-full text-im-ink-3")}>
                  <span className="min-w-0 flex-1">{title}</span>
                  <span className="flex-none rounded-sm bg-im-hover px-1.5 text-[10px]">{HELP_SOON[c]!.slice}</span>
                </button>
              ))}
            </div>
          ))}
          {!example && places.a_orgs && (
            <div className="mx-2 mt-5 flex flex-col items-start gap-2 rounded-md border border-dashed border-im-line p-2.5 text-small text-im-ink-2" data-testid="help-example-box">
              {HELP_TEXTS.exampleBox}
              <Button size="sm" onClick={() => open({ href: places.a_orgs!.href, where: "" })} data-testid="button-help-open-example">
                {EXAMPLE_WINDOW_TEXTS.openExample}
              </Button>
            </div>
          )}
        </nav>
        <article ref={article} tabIndex={-1} className="min-w-0 flex-1 overflow-auto px-10 pb-16 pt-7 text-[14px] leading-relaxed outline-none max-[761px]:px-4" data-testid="help-article">
          {/* fix/help-article-centred (Łukasz, 9 December 2026): the text keeps the prototype's 920 px (with the padding)
              and stands in the middle of the room beside the topics; the article scrolls across the whole room */}
          <div className="mx-auto max-w-[840px]" data-testid="help-article-body">
            <div className="text-small text-im-ink-3" data-testid="help-kicker">{kicker}</div>
            <h1 className="mb-1.5 mt-0.5 text-[26px] font-semibold leading-tight">{topic.title}</h1>
            <p className="m-0 text-[15.5px] text-im-ink-2" data-testid="help-short">{topic.short}</p>
            <Section title={problem} testId="help-problem">
              <p className="m-0">{topic.problem}</p>
            </Section>
            <Section title={how} testId="help-how">
              <ol className="m-0 list-decimal pl-5">
                {topic.how.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </Section>
            <Section title={HELP_TEXTS.inExample} testId="help-example">
              <p className="m-0">{topic.example}</p>
              {topic.kind === "term" && <HelpFigure topicId={topic.id} />}
            </Section>
            {place && (
              <div className="mt-3 flex flex-col items-start gap-1.5" data-testid="help-open">
                <Button variant="primary" onClick={() => open(place)} data-testid="button-help-open-in-example">
                  {HELP_TEXTS.openIn}
                </Button>
                <p className="m-0 text-small text-im-ink-3" data-testid="help-open-note">
                  Opens <b>Example – Bike rental</b> {HELP_TEXTS.openNote(place.where)}
                </p>
              </div>
            )}
            {topic.mistakes?.length ? (
              <Section title={HELP_TEXTS.mistakes} testId="help-mistakes">
                <ul className="m-0 list-disc pl-5">
                  {topic.mistakes.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </Section>
            ) : null}
          </div>
        </article>
      </div>
    </div>
  );
}

function Section({ title, testId, children }: { title: string; testId: string; children: React.ReactNode }) {
  return (
    <section data-testid={testId}>
      <h2 className="mb-1.5 mt-6 text-[16px] font-semibold">{title}</h2>
      {children}
    </section>
  );
}
