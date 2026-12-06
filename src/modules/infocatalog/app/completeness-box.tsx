// The drawer's completeness (slice 45, S45-01; the prototype's `pf-comp`, `compMeter` and `compHtml`): the header's meter
// "{met}/{total}" first among the marks (orange while something is missing, green when complete, its title naming what is
// missing), and the section's line "{met} of {total} filled" over one row per check: ✓ met, ○ missing with where it is
// filled. Read only, for every reader, in the details window too. Built from the design system's chip (D-89).

import { chipVariants } from "@/ui/components/chip";
import { cn } from "@/ui/lib/utils";
import { meterTitle, type Completeness } from "../domain/completeness";

/** The bar: its filled part in the current colour over a faint track. */
function Meter({ c, wide = false }: { c: Completeness; wide?: boolean }) {
  return (
    <span aria-hidden className={cn("relative inline-block overflow-hidden rounded-[2px] bg-current/20", wide ? "h-1.5 w-[120px]" : "h-1 w-9")}>
      <span className="absolute inset-y-0 left-0 rounded-[2px] bg-current" style={{ width: `${Math.round((c.met / c.total) * 100)}%` }} />
    </span>
  );
}

/** The header's mark. */
export function CompletenessChip({ c }: { c: Completeness }) {
  const full = c.met === c.total;
  return (
    <span data-testid="chip-drawer-completeness" data-met={c.met} data-total={c.total} title={meterTitle(c)} className={cn(chipVariants({ tone: full ? "ok" : "pii" }), "gap-1.5")}>
      <Meter c={c} />
      {c.met}/{c.total}
    </span>
  );
}

/** The section's body. */
export function CompletenessBody({ c }: { c: Completeness }) {
  return (
    <div data-testid="box-completeness">
      <div className="mb-1.5 flex items-center gap-2.5 text-im-ink-2">
        <span className="text-im-map">
          <Meter c={c} wide />
        </span>
        <span data-testid="text-completeness-filled">
          <b className="font-semibold">
            {c.met} of {c.total}
          </b>{" "}
          filled
        </span>
      </div>
      <ul className="m-0 grid list-none gap-0.5 p-0">
        {c.checks.map((x) => (
          <li key={x.key} data-testid="row-completeness-check" data-check={x.key} data-met={x.met} className="flex flex-wrap items-baseline gap-x-2 py-0.5 text-body">
            <span aria-hidden className={cn("w-3.5 flex-none text-center", x.met ? "text-im-map" : "text-im-warn")}>
              {x.met ? "✓" : "○"}
            </span>
            <span data-testid="text-completeness-label" className={cn("min-w-0 [overflow-wrap:anywhere]", x.met ? "text-im-ink-2" : "text-im-ink")}>
              <span className="sr-only">{x.met ? "Filled: " : "Missing: "}</span>
              {x.label}
            </span>
            {!x.met && (
              <span data-testid="text-completeness-fix" className="ml-auto text-xs text-im-ink-3 max-[600px]:ml-[22px] max-[600px]:basis-full">
                {x.fix}
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
