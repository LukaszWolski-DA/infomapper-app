// The InfoLabs portfolio (slice 54, D-104 as proposed; prototype 18's `portfolio()` and `about()`): under the start page's
// tiles "How InfoLabs fits together" (the flow and the platform band) and "What comes next" (the cards with the legend),
// and the page `/infolabs`, "What InfoLabs does today, and what comes next" (five columns, Today and Next, and "Next
// across InfoLabs"). Everything it shows comes from one data file, `src/domain/portfolio/portfolio.ts`; this file only
// lays it out. A module's name opens its help topic (`HelpLink`); the page that renders these mounts `HelpPage`.

import Link from "next/link";
import { Fragment } from "react";
import { nextSuffix, PORTFOLIO, PORTFOLIO_TEXTS, STATUS_WORDS, type FlowCard, type PortfolioColumn, type PortfolioStatus, type PortfolioTone } from "@/domain/portfolio/portfolio";
import { buttonVariants } from "@/ui/components/button";
import { StatusLegend, StatusMark } from "@/ui/components/status-mark";
import { HelpLink } from "@/ui/help-link";
import { cn } from "@/ui/lib/utils";
import { PORTFOLIO_HREF, START_PAGE_HREF } from "../_lib/paths";


const LABEL = "text-label font-semibold uppercase tracking-[.06em]";
const H2 = "m-0 text-[17px] font-semibold";

const CARD_TONE: Record<PortfolioTone, { card: string; label: string; title: string }> = {
  sources: { card: "border-transparent bg-im-physical-soft text-im-ink-2", label: "text-im-physical", title: "text-im-ink" },
  mapper: { card: "border-transparent bg-im-logical text-im-on-accent", label: "text-im-on-accent", title: "text-im-on-accent" },
  cube: { card: "border-transparent bg-im-logical-soft text-im-ink-2", label: "text-im-logical", title: "text-im-ink" },
  output: { card: "border-im-line bg-im-surface text-im-ink-2", label: "text-im-ink-3", title: "text-im-ink" },
  catalog: { card: "border-im-line bg-im-surface text-im-ink-2", label: "text-im-map", title: "text-im-ink" },
  platform: { card: "border-im-line bg-im-surface text-im-ink-2", label: "text-im-ink-3", title: "text-im-ink" },
};

const HEADER_TONE: Record<PortfolioTone, { header: string; tag: string }> = {
  platform: { header: "border-im-line bg-im-panel", tag: "text-im-ink-3" },
  mapper: { header: "border-im-logical bg-im-logical text-im-on-accent", tag: "text-im-on-accent" },
  cube: { header: "border-im-line bg-im-logical-soft", tag: "text-im-ink-3" },
  output: { header: "border-im-line bg-im-panel", tag: "text-im-ink-3" },
  catalog: { header: "border-im-line bg-im-map-soft", tag: "text-im-ink-3" },
  sources: { header: "border-im-line bg-im-panel", tag: "text-im-ink-3" },
};

const NEXT_CARD: Record<PortfolioStatus, { card: string; status: string }> = {
  live: { card: "border-solid border-im-line", status: "text-im-ink-3" },
  build: { card: "border-solid border-im-logical", status: "text-im-logical" },
  designed: { card: "border-solid border-im-logical", status: "text-im-logical" },
  idea: { card: "border-dashed border-im-line-control", status: "text-im-ink-3" },
};

/** Under the start page's tiles (S54-01). */
export function PortfolioSections() {
  const P = PORTFOLIO;
  const T = PORTFOLIO_TEXTS;
  return (
    <section data-testid="section-portfolio" aria-labelledby="portfolio-heading" className="mt-10 flex flex-col gap-[18px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="portfolio-heading" className={H2}>
          {T.fitsTogether}
        </h2>
        <Link href={PORTFOLIO_HREF} data-testid="button-see-everything" className={cn(buttonVariants({ variant: "secondary" }), "inline-flex items-center px-3")}>
          {T.seeEverything}
          <span aria-hidden>&nbsp;→</span>
        </Link>
      </div>

      <div data-testid="section-portfolio-flow" className="grid grid-cols-[minmax(0,1fr)_56px_minmax(0,1.3fr)_56px_minmax(0,1fr)_40px_minmax(0,1fr)] items-center max-[901px]:grid-cols-1">
        {P.flow.map((c, i) => (
          <Fragment key={c.key}>
            <FlowStep card={c} />
            <Arrow word={P.arrows[i] ?? ""} />
          </Fragment>
        ))}
        <div className="flex flex-col gap-3">
          {P.outputs.map((c) => (
            <FlowStep key={c.key} card={c} small />
          ))}
        </div>
      </div>

      <div data-testid="section-portfolio-platform" className="rounded-lg bg-im-panel px-[18px] py-4">
        <span className={cn(LABEL, "block text-im-ink-3")}>{P.platform.label}</span>
        <ul className="m-0 mt-2.5 flex list-none flex-wrap gap-2 p-0">
          {P.platform.chips.map((chip) => (
            <li key={chip} data-testid="chip-portfolio-platform" className="rounded-full border border-im-line bg-im-surface px-2.5 py-[3px] text-small text-im-ink-2">
              {chip}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={H2}>{T.comesNext}</h2>
        <StatusLegend label={T.legend} />
      </div>
      <ul data-testid="section-portfolio-next" className="-mt-1 m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3.5 p-0">
        {P.next.map((n) => (
          <li key={n.title} data-testid="card-portfolio-next" data-status={n.status} className={cn("flex flex-col gap-1 rounded-lg border-[1.5px] bg-im-surface p-4 text-body leading-[19px] text-im-ink-2", NEXT_CARD[n.status].card)}>
            <span className={cn("flex items-center gap-2 text-small font-semibold", NEXT_CARD[n.status].status)}>
              <StatusMark status={n.status} />
              {STATUS_WORDS[n.status]}
            </span>
            <b className="text-section font-semibold leading-[22px] text-im-ink">{n.title}</b>
            <span>{n.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function FlowStep({ card, small }: { card: FlowCard; small?: boolean }) {
  const tone = CARD_TONE[card.tone];
  return (
    <div
      data-testid="card-portfolio-flow"
      data-key={card.key}
      className={cn("flex flex-col gap-1 rounded-lg border p-4 text-body leading-[19px]", tone.card, small ? "" : "min-h-[150px] max-[901px]:min-h-0")}
    >
      <HelpLink topic={card.help} title={PORTFOLIO_TEXTS.helpTitle(card.label)} className={cn(LABEL, tone.label)}>
        {card.label}
      </HelpLink>
      <b className={cn("text-section font-semibold leading-[22px]", tone.title)}>{card.title}</b>
      <span>{card.text}</span>
    </div>
  );
}

function Arrow({ word }: { word: string }) {
  return (
    <div aria-hidden className="flex flex-col items-center gap-0.5 text-small text-im-ink-3 max-[901px]:flex-row-reverse max-[901px]:justify-center max-[901px]:gap-2 max-[901px]:py-1.5">
      <span>{word}</span>
      <svg viewBox="0 0 40 12" className="h-3 w-10 fill-none stroke-current stroke-[1.6] [stroke-linecap:round] [stroke-linejoin:round] max-[901px]:rotate-90">
        <path d="M1 6h34M30 1.5 36 6l-6 4.5" />
      </svg>
    </div>
  );
}

/** The page `/infolabs` (S54-02): its body under the platform's bar. */
export function PortfolioPage() {
  const P = PORTFOLIO;
  const T = PORTFOLIO_TEXTS;
  return (
    <main data-testid="page-infolabs" className="mx-auto w-full max-w-[1320px] px-4 pb-12 pt-6">
      <Link href={START_PAGE_HREF} data-testid="button-start-page" className={cn(buttonVariants({ variant: "secondary", size: "sm" }), "inline-flex items-center px-2.5")}>
        <span aria-hidden>←&nbsp;</span>
        {T.startPage}
      </Link>
      <h1 className="m-0 mb-1.5 mt-4 text-title font-semibold [text-wrap:balance]">{T.pageTitle}</h1>
      <p data-testid="text-portfolio-state" className="m-0 mb-4 max-w-[62ch] text-im-ink-2">
        {T.stateLine(P.asOf)}
      </p>
      <StatusLegend label={T.legend} />
      <div className="mt-[18px] grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] items-start gap-3.5">
        {P.columns.map((c) => (
          <Column key={c.key} column={c} />
        ))}
      </div>
      <section data-testid="section-portfolio-across" aria-labelledby="portfolio-across" className="mt-[18px] rounded-lg bg-im-panel px-[18px] py-4">
        <h2 id="portfolio-across" className={cn(LABEL, "m-0 text-im-ink-3")}>
          {T.across}
        </h2>
        <ul className="m-0 mt-2.5 grid list-none grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4 p-0">
          {P.across.map((a) => (
            <li key={a.title} data-testid="item-portfolio-across" className="flex flex-col gap-1 text-body leading-[19px] text-im-ink-2">
              <b className="flex items-center gap-2 text-[14px] font-semibold text-im-ink">
                <StatusMark status={a.status} />
                <span>
                  {a.title}
                  <span className="font-normal text-im-ink-3">{nextSuffix(a.status)}</span>
                </span>
              </b>
              <span>{a.text}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function Column({ column }: { column: PortfolioColumn }) {
  const tone = HEADER_TONE[column.tone];
  return (
    <section data-testid={`column-portfolio-${column.key}`} aria-label={column.name} className="overflow-hidden rounded-lg border border-im-line bg-im-surface">
      <header className={cn("flex flex-col border-b px-4 py-3.5", tone.header)}>
        <h2 className="m-0 text-[16px] font-semibold">
          <HelpLink topic={column.help} title={PORTFOLIO_TEXTS.helpTitle(column.name)}>
            {column.name}
          </HelpLink>
        </h2>
        <span className={cn("text-small", tone.tag)}>{column.tag}</span>
      </header>
      <div className="flex flex-col gap-2 px-4 py-3.5">
        <h3 className={cn(LABEL, "m-0 mt-1 text-im-ink-3")}>{PORTFOLIO_TEXTS.today}</h3>
        <ul data-testid="list-portfolio-today" className="m-0 flex list-none flex-col gap-2 p-0">
          {column.today.map((t) => (
            <Item key={t} status="live" text={t} />
          ))}
        </ul>
        <h3 className={cn(LABEL, "m-0 mt-1 text-im-ink-3")}>{PORTFOLIO_TEXTS.next}</h3>
        <ul data-testid="list-portfolio-next" className="m-0 flex list-none flex-col gap-2 p-0">
          {column.next.map((n) => (
            <Item key={n.text} status={n.status} text={n.text} suffix />
          ))}
        </ul>
      </div>
    </section>
  );
}

function Item({ status, text, suffix }: { status: PortfolioStatus; text: string; suffix?: boolean }) {
  return (
    <li data-status={status} className="flex items-start gap-[9px] text-body leading-[18px] text-im-ink">
      <StatusMark status={status} className="mt-1" />
      <span>
        {text}
        {suffix ? <span className="text-im-ink-3">{nextSuffix(status)}</span> : <span className="sr-only"> ({STATUS_WORDS[status]})</span>}
      </span>
    </li>
  );
}
