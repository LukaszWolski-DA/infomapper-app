// The project home's “Model consistency” (slice 7b, item 25; prototype `consistencyHtml`): between the stats and the
// canvases, with a count badge; each group with its severity, count and hint; each line a link that opens its object on
// the canvas `modelConsistency` chose (F15: `?map=`, `?row=`, `?system=`, and `?req=` as the Requirements list). A
// server component: the page computes it on every load, so it is live after any action.

import Link from "next/link";
import { Chip } from "@/ui/components/chip";
import { CheckFold } from "./check-fold";
import { CONSISTENCY_TEXT, type Consistency, type ConsistencyLine } from "@/domain/source-changes/consistency";

const lineClass = "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-im-hover";
/** Slice 49 (S49-04, LF-27): a group's count, a chip at the line's end. */
const Count = ({ n }: { n: number }) => (
  <Chip className="h-[20px] flex-none px-1.5 tabular-nums" data-testid="consistency-count">
    {n}
  </Chip>
);
const titleClass = "min-w-0 flex-1 truncate font-semibold";

const Line = ({ line, href }: { line: ConsistencyLine; href: string }) => (
  <Link href={href} className={lineClass} data-testid="consistency-line" data-open={`${line.open.t}:${line.open.id}`}>
    <span className="min-w-0 flex-1 truncate font-mono text-xs">{line.name}</span>
    <span className="whitespace-nowrap text-small text-im-ink-3">{line.meta}</span>
  </Link>
);

const Tag = ({ high }: { high: boolean }) => (
  <span className={`rounded px-1.5 text-small font-medium ${high ? "bg-im-warn text-im-surface" : "bg-im-hover text-im-ink-2"}`}>{high ? "High" : "Normal"}</span>
);

export function ProjectConsistency({ consistency: c, href, projectId }: { consistency: Consistency; href: (canvasId: string, query: string) => string; projectId: string }) {
  const ok = c.count === 0 && c.requirements.length === 0;
  const lineHref = (l: ConsistencyLine) => href(l.canvasId, `${l.open.t}=${l.open.id}`);
  return (
    <section className="mt-6" data-testid="section-consistency">
      <h3 className="mb-2.5 flex items-center gap-2 text-[13px] font-semibold text-im-ink">
        {CONSISTENCY_TEXT.title}
        {!ok && (
          <span className="rounded-full bg-im-warn px-1.5 text-small font-semibold text-im-surface" data-testid="consistency-badge">
            {c.count}
          </span>
        )}
      </h3>
      {ok && (
        <p className="text-im-ink-3" data-testid="text-consistency-ok">
          {CONSISTENCY_TEXT.allWell}
        </p>
      )}
      {c.groups.map((g) => (
        <CheckFold
          key={g.id}
          projectId={projectId}
          id={`consistency:${g.id}`}
          high={g.severity === "high"}
          data-testid="consistency-group"
          data-group={g.id}
          data-severity={g.severity}
          header={
            <>
              <Tag high={g.severity === "high"} />
              <b className={titleClass} data-testid="consistency-title">
                {g.title}
              </b>
              <Count n={g.lines.length} />
            </>
          }
        >
          {g.hint && (
            <p className="mb-1.5 mt-0.5 text-xs text-im-ink-3" data-testid="consistency-hint">
              {g.hint}
            </p>
          )}
          <div className="flex flex-col gap-0.5">
            {g.lines.map((l) => (
              <Line key={l.open.id} line={l} href={lineHref(l)} />
            ))}
          </div>
        </CheckFold>
      ))}
      {c.requirements.length > 0 && (
        <CheckFold
          projectId={projectId}
          id="consistency:requirements"
          high={false}
          data-testid="consistency-group"
          data-group="requirements"
          header={
            <>
              <span className="rounded bg-im-req-soft px-1.5 text-small font-medium text-im-req-ink">Requirements</span>
              <b className={titleClass} data-testid="consistency-title">
                {CONSISTENCY_TEXT.requirements}
              </b>
              <Count n={c.requirements.length} />
            </>
          }
        >
          <div className="flex flex-col gap-0.5">
            {c.requirements.map((r) => (
              <Link key={r.id} href={href(r.bestCanvasId ?? "", `req=${r.id}`)} className={lineClass} data-testid="consistency-line" data-open={`req:${r.id}`}>
                <span className="font-mono text-small text-im-req">{r.key}</span>
                <span className="min-w-0 flex-1 truncate">{r.name}</span>
                <span className="whitespace-nowrap text-small text-im-ink-3">
                  {r.covered}/{r.total} covered
                </span>
              </Link>
            ))}
          </div>
        </CheckFold>
      )}
      {c.systems.length > 0 && (
        <CheckFold
          projectId={projectId}
          id="consistency:systems"
          high={false}
          data-testid="consistency-group"
          data-group="systems"
          header={
            <>
              <b className={titleClass} data-testid="consistency-title">
                {CONSISTENCY_TEXT.systems}
              </b>
              <Count n={c.systems.length} />
            </>
          }
        >
          <div className="flex flex-col gap-0.5">
            {c.systems.map((l) => (
              <Line key={l.open.id} line={l} href={lineHref(l)} />
            ))}
          </div>
        </CheckFold>
      )}
    </section>
  );
}
