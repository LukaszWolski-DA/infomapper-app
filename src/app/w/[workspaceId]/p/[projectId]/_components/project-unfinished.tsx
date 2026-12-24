"use client";

// The project home's "Not finished yet" (slice 66, AC-2): after Model checks, one line with its count, shut at first;
// opened, its sentence and its kinds, each shut at first too with its title and count; a kind opened shows 20 lines, the
// rest on "Show all {n}" (D-35). What is open is kept for the browser session (`CheckFold`). A line opens its object as a check line does. It has no severity and nothing here is a model check: no "!" on a card, no part in the
// home's or the status bar's count. Every role sees the same lines; with nothing to list it says so. Slice 67: "Primary keys
// that may be empty" has "Turn off for all {n}" for those who may edit (the page gives them the rows), one undo step.

import Link from "next/link";
import { projectUnfinishedAction } from "@/app/_actions/checks";
import { turnOffCanBeEmptyAction } from "@/app/_actions/model";
import { useAction } from "@/app/_components/use-action";
import type { HomeUnfinished, HomeUnfinishedKind } from "@/app/_lib/project-checks";
import { CHECK_TEXTS } from "@/domain/model/checks";
import { UNFINISHED_TEXTS } from "@/domain/model/unfinished";
import { buttonVariants } from "@/ui/components/button";
import { Chip } from "@/ui/components/chip";
import { HelpTerm } from "@/ui/help-term";
import { cn } from "@/ui/lib/utils";
import { LINES_LIMIT, useAllLines } from "./all-lines";
import { CheckFold } from "./check-fold";

const Count = ({ n }: { n: number }) => (
  <Chip className="h-[20px] flex-none px-1.5 tabular-nums" data-testid="unfinished-count">
    {n}
  </Chip>
);

/** “Turn off for all {n}” (slice 67): every line of the kind, also those not shown, each with the version shown. */
function TurnOff({ rows, workspaceId }: { rows: NonNullable<HomeUnfinishedKind["turnOff"]>; workspaceId: string }) {
  const { saveRows, pending } = useAction();
  const press = () =>
    void saveRows(
      rows.map((r) => ({ id: r.id, shown: r.version })),
      (versionOf) => turnOffCanBeEmptyAction(workspaceId, { rows: rows.map((r) => ({ attributeId: r.id, expectedVersion: versionOf(r.id) })) }),
      (v) => UNFINISHED_TEXTS.turnedOff(v.count),
      { undoable: true },
    );
  return (
    <button type="button" className={cn(buttonVariants({ size: "sm" }), "mb-1.5 mt-0.5")} onClick={press} disabled={pending} title={UNFINISHED_TEXTS.turnOffTitle} data-testid="button-turn-off-empty">
      {UNFINISHED_TEXTS.turnOff(rows.length)}
    </button>
  );
}

function Kind({ kind, workspaceId, projectId }: { kind: HomeUnfinishedKind; workspaceId: string; projectId: string }) {
  const { lines, shown, toggle } = useAllLines(kind.lines, () => projectUnfinishedAction(workspaceId, projectId, kind.id));
  return (
    <CheckFold
      projectId={projectId}
      id={`unfinished:${kind.id}`}
      high={false}
      data-testid="unfinished-kind"
      data-kind={kind.id}
      header={
        <>
          {kind.module && <span className="rounded bg-im-hover px-1.5 text-small font-medium text-im-ink-2">{kind.module}</span>}
          <b className="min-w-0 flex-1 truncate font-semibold" data-testid="unfinished-title">
            {kind.title}
          </b>
          <Count n={kind.count} />
        </>
      }
    >
      {kind.turnOff && <TurnOff rows={kind.turnOff} workspaceId={workspaceId} />}
      <div className="flex flex-col gap-0.5">
        {lines.map((l, i) => (
          <Link key={`${l.open}:${i}`} href={l.href} className="flex min-h-target w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-im-hover" data-testid="unfinished-line" data-open={l.open}>
            <span className="min-w-[33%] flex-1 truncate font-mono text-xs">{l.name}</span>
            <span className="min-w-0 truncate text-small text-im-ink-3">{l.detail}</span>
          </Link>
        ))}
      </div>
      {kind.count > LINES_LIMIT && (
        <button type="button" className={cn(buttonVariants({ size: "xs" }), "mt-1 text-xs")} onClick={toggle} data-testid="button-unfinished-all">
          {shown ? CHECK_TEXTS.showFirst : CHECK_TEXTS.showAll(kind.count)}
        </button>
      )}
    </CheckFold>
  );
}

export function ProjectUnfinished({ lacking, workspaceId, projectId }: { lacking: HomeUnfinished; workspaceId: string; projectId: string }) {
  if (lacking.count === 0)
    return (
      <section className="mt-6" data-testid="section-unfinished">
        <h3 className="mb-2.5 flex items-center gap-0.5 text-[13px] font-semibold text-im-ink">
          {UNFINISHED_TEXTS.title}
          <HelpTerm term="unfinished" label={UNFINISHED_TEXTS.title} />
        </h3>
        <p className="text-im-ink-3" data-testid="text-unfinished-none">
          {UNFINISHED_TEXTS.empty}
        </p>
      </section>
    );
  return (
    <section className="mt-6" data-testid="section-unfinished" aria-label={UNFINISHED_TEXTS.title}>
      <CheckFold
        projectId={projectId}
        id="unfinished"
        high={false}
        data-testid="unfinished-fold"
        aside={<HelpTerm term="unfinished" label={UNFINISHED_TEXTS.title} />}
        header={
          <>
            <b className="min-w-0 flex-1 truncate font-semibold">{UNFINISHED_TEXTS.title}</b>
            <Count n={lacking.count} />
          </>
        }
      >
        <p className="mb-2 mt-0.5 text-xs text-im-ink-3" data-testid="unfinished-intro">
          {UNFINISHED_TEXTS.intro}
        </p>
        {lacking.kinds.map((k) => (
          <Kind key={k.id} kind={k} workspaceId={workspaceId} projectId={projectId} />
        ))}
      </CheckFold>
    </section>
  );
}
