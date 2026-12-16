"use client";

// An item's details in the drawer (slice 39, S39-04, S39-05; the prototype's `drawDet` in layout B, without lineage,
// impact, Markdown, "Open in a window" and the catalog's own content): the header (kind, name, path, workspace, marks,
// "From InfoMapper · read only"), "Open in InfoMapper" or, without a role, who to ask; the texts; the characteristics;
// the items one step away, each opening in the same drawer ("← Back" returns); the context (the canvases that show it,
// the documents that include it as the reader sees them). Read only. Slice 40 (S40-01, S40-02): Lineage and Impact
// after the characteristics, their nodes opening in the same drawer. Slice 41 (S41-01, correction 6): "Open as a table"
// beside Lineage's note, and each "+{n} more" a button that opens the lineage table from the item, but Impact's
// Canvases' and Documents', which stay a text (the table has no column for them). S41-05: the same content in the details
// window (`variant: "window"`: no close button, no keyboard hint, two columns from 900 px), an icon button that opens it,
// and every link into InfoMapper handed to `onNavigate` when given (the window asks the main tab to open it). Step 7
// (note 3): the keys' "Previous item" and "Next item" as buttons in the drawer's header.

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { canvasHref, documentHref, workspaceHref } from "@/app/_lib/paths";
import type { CatalogCanvas } from "@/domain/catalog/canvases";
import type { CatalogFact, CatalogLink } from "@/domain/catalog/details";
import { buttonVariants } from "@/ui/components/button";
import { chipVariants } from "@/ui/components/chip";
import { DRAWER_HEADING, DRAWER_INLINE_LINK, DRAWER_LINK, LINEAGE_ARROW, LINEAGE_DQ, LINEAGE_LAYER, LINEAGE_LAYER_NAME, LINEAGE_MORE, lineageNodeVariants } from "@/ui/components/drawer";
import { IconButton } from "@/ui/components/icon-button";
import { keepCatalogReturn } from "@/ui/catalog-return";
import { LocalMinute } from "@/ui/local-minute";
import { HelpTerm } from "@/ui/help-term";
import type { HelpTermKey } from "@/domain/help/terms";
import { cn } from "@/ui/lib/utils";
import { noRoleText, OFF_CANVAS, type CatalogItemView } from "../domain/item";
import { IMPACT_NOTE, LINEAGE_NOTE, NO_IMPACT, NO_LINEAGE, type LineageChip, type LineageLayer } from "../domain/lineage-view";
import { opensTable } from "../domain/lineage-table";
import { FOLLOW_TEXTS } from "../domain/table-follow";
import { WINDOW_TEXTS } from "../domain/window";
import { BOX_TEXTS } from "../domain/entry-view";
import { CatalogBoxBody, EntryDialog, type EntryActions } from "./entry-box";
import { RESP_TEXTS } from "../domain/responsibility-view";
import { ResponsibilityBody } from "./responsibility-box";
import { COMPLETENESS_TEXTS } from "../domain/completeness";
import { CompletenessBody, CompletenessChip } from "./completeness-box";

export const OPEN_AS_TABLE = "Open as a table";

export const FROM_INFOMAPPER = "From InfoMapper · read only";

/** Where "Open in InfoMapper" goes: a workspace home's tab, the first canvas that shows the item, or the home's notice. */
export function openHref(item: CatalogItemView): string {
  if (item.homeTab) return workspaceHref(item.workspaceId, item.homeTab);
  const first = item.canvases[0];
  if (first) return canvasLinkOf(item.workspaceId, first);
  return `/w/${item.workspaceId}?${new URLSearchParams({ gone: OFF_CANVAS, item: `${item.kind}:${item.id}` }).toString()}`;
}

const canvasLinkOf = (workspaceId: string, c: CatalogCanvas) => `${canvasHref(workspaceId, c.projectId, c.canvasId)}?${new URLSearchParams({ ...c.query, from: "catalog" }).toString()}`;

export interface ItemDrawerProps {
  item: CatalogItemView;
  /** The catalog's address now: where "← Back to InfoCatalog" returns. */
  catalogPath: () => string;
  canGoBack: boolean;
  busy: boolean;
  onBack: () => void;
  onClose: () => void;
  onOpen: (link: CatalogLink) => void;
  /** Slice 41: opens the lineage table from this item, with the layer whose "+{n} more" was clicked; absent: no table. */
  onTable?: (layer?: string) => void;
  /** Slice 41 (S41-03): the item as Markdown; absent: no button. */
  onMarkdown?: () => void;
  markdownBusy?: boolean;
  /** Slice 41 (S41-05): the drawer's or the details window's look. */
  variant?: "drawer" | "window";
  /** S41-05: opens the details window (the drawer's icon button); absent: no button. */
  onPopOut?: () => void;
  /** S41-05: a link into InfoMapper (Open in InfoMapper, a canvas, a document) handed over instead of followed. */
  onNavigate?: (href: string, workspaceId: string) => void;
  /** Slice 41, step 7 (note 3): "Previous item" and "Next item", the keys' buttons (the search's results or the table's column); absent: none. */
  onStep?: (step: 1 | -1) => void;
  canPrevious?: boolean;
  canNext?: boolean;
  /** Slice 42 (S42-02): the entry's save and the organization's tags; absent (the details window): the box read only. */
  entry?: { actions: EntryActions; org: string; onSaved: () => void };
  /** Slice 42 (S42-05): a tag chip searches for "#{tag}"; absent: the chips are marks. */
  onTag?: (tag: string) => void;
}

/** The details window's icon (the prototype's `POP_IC`): a box with an arrow out of it. */
function PopOutIcon() {
  return (
    <svg viewBox="0 0 16 16" className="fill-none stroke-current stroke-[1.5]" aria-hidden>
      <path d="M9 2.5h4.5V7" />
      <path d="M13.5 2.5L7.5 8.5" />
      <path d="M11.5 10v3.5h-9v-9H6" />
    </svg>
  );
}

export function ItemDrawer({ item, catalogPath, canGoBack, busy, onBack, onClose, onOpen, onTable, onMarkdown, markdownBusy, variant = "drawer", onPopOut, onNavigate, onStep, canPrevious, canNext, entry, onTag }: ItemDrawerProps) {
  // slice 44 (R3 a): the entry's dialog, opened at its top or with the Owner (a requirement's: the steward) field focused
  const [editing, setEditing] = useState<{ ref: string; people: boolean } | null>(null);
  /** A link into InfoMapper: the way back kept, then followed, or handed to `onNavigate` (the details window). */
  const go = (href: string) => (e: React.MouseEvent) => {
    if (onNavigate) {
      e.preventDefault();
      onNavigate(href, item.workspaceId);
      return;
    }
    keepCatalogReturn(window.sessionStorage, { path: catalogPath(), workspaceId: item.workspaceId });
  };
  const inWindow = variant === "window";
  const { details } = item;
  return (
    <div data-testid="details-catalog-item" data-item={item.ref} data-kind={item.kind} aria-busy={busy || undefined} className={cn(busy && "opacity-60")}>
      <div className="-mr-2 mb-2.5 flex items-center gap-1.5">
        <span className="flex-1 text-xs text-im-ink-3">{inWindow ? "" : "↑ ↓ next item · Esc closes"}</span>
        {onStep && (
          <>
            <IconButton label={FOLLOW_TEXTS.previous} title={`${FOLLOW_TEXTS.previous} (↑ or k)`} data-testid="button-drawer-previous" disabled={!canPrevious} onClick={() => onStep(-1)}>
              <svg viewBox="0 0 16 16" className="fill-none stroke-current stroke-[1.6]" aria-hidden>
                <path d="M4 10l4-4 4 4" />
              </svg>
            </IconButton>
            <IconButton label={FOLLOW_TEXTS.next} title={`${FOLLOW_TEXTS.next} (↓ or j)`} data-testid="button-drawer-next" disabled={!canNext} onClick={() => onStep(1)}>
              <svg viewBox="0 0 16 16" className="fill-none stroke-current stroke-[1.6]" aria-hidden>
                <path d="M4 6l4 4 4-4" />
              </svg>
            </IconButton>
          </>
        )}
        {onMarkdown && (
          <button type="button" data-testid="button-drawer-markdown" disabled={markdownBusy} aria-busy={markdownBusy || undefined} className={buttonVariants({ variant: "quiet", size: "sm" })} onClick={onMarkdown}>
            Markdown
          </button>
        )}
        {canGoBack && (
          <button type="button" data-testid="button-drawer-back" className={buttonVariants({ variant: "quiet", size: "sm" })} onClick={onBack}>
            ← Back
          </button>
        )}
        {onPopOut && (
          <IconButton label="Open in a window" title={WINDOW_TEXTS.button} data-testid="button-drawer-window" onClick={onPopOut}>
            <PopOutIcon />
          </IconButton>
        )}
        {!inWindow && (
          <IconButton label="Close the details" title="Close (Esc)" data-testid="button-drawer-close" onClick={onClose}>
            <svg viewBox="0 0 16 16" className="fill-none stroke-current stroke-[1.6]" aria-hidden>
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </IconButton>
        )}
      </div>
      <span data-testid="text-drawer-kind" className="text-[12px] font-semibold uppercase tracking-[.05em] text-im-ink-3">
        {item.kindLabel}
      </span>
      <h2 data-testid="text-drawer-name" className="m-0 mb-0.5 mt-1.5 text-[18px] font-semibold leading-snug [overflow-wrap:anywhere] [text-wrap:balance]">
        {item.name}
      </h2>
      {item.path && (
        <div data-testid="text-drawer-path" className="text-[12.5px] text-im-ink-2 [overflow-wrap:anywhere]">
          {item.path}
        </div>
      )}
      <div className="mt-0.5 text-xs text-im-ink-3">
        <span data-testid="text-drawer-workspace">
          {item.workspace.name}
          {item.workspace.archived ? " (archived)" : ""}
        </span>{" "}
        · <span data-testid="text-drawer-source">{FROM_INFOMAPPER}</span>
      </div>
      {(item.marks.length > 0 || item.completeness) && (
        <div data-testid="text-drawer-marks" className="mt-2 flex flex-wrap gap-1">
          {/* slice 45 (S45-01): the meter first among the marks */}
          {item.completeness && <CompletenessChip c={item.completeness} />}
          {item.marks.map((m) => (
            <span key={m.text} className={chipVariants({ tone: m.tone === "pii" ? "pii" : "neutral" })}>
              {m.text}
            </span>
          ))}
        </div>
      )}
      <div className="mt-3.5">
        {item.workspace.hasRole ? (
          <Link href={openHref(item)} data-testid="button-open-in-infomapper" onClick={go(openHref(item))} className={cn(buttonVariants({ variant: "primary" }), "inline-flex items-center px-3.5")}>
            Open in InfoMapper
          </Link>
        ) : (
          <p data-testid="text-drawer-no-role" className="m-0 rounded-md bg-im-panel px-3 py-2 text-[12.5px] text-im-ink-2">
            {noRoleText(item.workspace.name, item.owners)}
          </p>
        )}
      </div>

      {/* S41-05: the details window lays its sections in two columns from 900 px (the prototype's `.pf-wgrid`) */}
      <div data-testid="grid-drawer-sections" className={inWindow ? "min-[900px]:columns-2 min-[900px]:gap-x-10 [&>section]:break-inside-avoid" : "contents"}>
        {details.texts.map((t) => (
          <Section key={t.title} title={t.title} testId="section-drawer-text">
            <p className={cn("m-0 whitespace-pre-wrap text-im-ink-2 [overflow-wrap:anywhere]", t.mono && "font-mono text-[12.5px]")}>{t.text}</p>
          </Section>
        ))}

        {details.facts.length > 0 && (
          <Section title="Characteristics" note="from InfoMapper" testId="section-drawer-facts">
            <dl className="m-0 grid grid-cols-[max-content_minmax(0,1fr)] gap-x-3.5 gap-y-1 text-body">
              {details.facts.map((f) => (
                <Fact key={f.label} fact={f} onOpen={onOpen} />
              ))}
            </dl>
          </Section>
        )}

        {item.lineage && (
          <Section
            title="Lineage"
            help="lineage"
            note={LINEAGE_NOTE}
            testId="section-drawer-lineage"
            action={
              onTable && (
                <button type="button" data-testid="button-lineage-table" className={cn(buttonVariants({ variant: "quiet", size: "sm" }), "flex-none px-2")} onClick={() => onTable()}>
                  {OPEN_AS_TABLE}
                </button>
              )
            }
          >
            {item.lineage.layers.length ? (
              <div className="flex flex-col gap-0.5">
                {item.lineage.layers.map((l, i) => (
                  <div key={l.key} className="contents">
                    {i > 0 && (
                      <div aria-hidden className={LINEAGE_ARROW}>
                        ↓
                      </div>
                    )}
                    <Layer layer={l} item={item} onOpen={onOpen} go={go} onTable={onTable} />
                  </div>
                ))}
              </div>
            ) : (
              <p data-testid="text-lineage-empty" className="m-0 text-im-ink-3">
                {NO_LINEAGE}
              </p>
            )}
          </Section>
        )}

        {item.impact && (
          <Section title="Impact" note={IMPACT_NOTE} testId="section-drawer-impact">
            {item.impact.layers.length ? (
              <>
                <p data-testid="text-impact-summary" className="m-0 mb-2 text-im-ink-2">
                  <Summary objects={item.impact.total} layers={item.impact.layers.length} />
                </p>
                <div className="flex flex-col gap-1.5">
                  {item.impact.layers.map((l) => (
                    <Layer key={l.key} layer={l} item={item} onOpen={onOpen} go={go} onTable={onTable} />
                  ))}
                </div>
              </>
            ) : (
              <p data-testid="text-impact-empty" className="m-0 text-im-ink-3">
                {NO_IMPACT}
              </p>
            )}
          </Section>
        )}

        {details.groups.map((g) => (
          <Section key={g.title} title={g.title} testId="section-drawer-group">
            <div className="flex flex-col gap-1">
              {g.links.map((l) => (
                <button key={`${l.ref.kind}:${l.ref.id}`} type="button" data-testid="button-drawer-link" data-kind={l.ref.kind} data-id={l.ref.id} className={DRAWER_LINK} onClick={() => onOpen(l)}>
                  <span className="min-w-0 [overflow-wrap:anywhere]">{l.name}</span>
                  {l.note && <span className="flex-none text-xs text-im-ink-3">{l.note}</span>}
                </button>
              ))}
            </div>
            {g.more > 0 && <p className="m-0 mt-1.5 text-xs text-im-ink-3">and {g.more.toLocaleString("en")} more</p>}
          </Section>
        ))}

        {(item.canvases.length > 0 || item.documents.length > 0) && (
          <Section title="Context" testId="section-drawer-context">
            {item.canvases.length > 0 && (
              <>
                <h5 className="m-0 mb-1 text-xs font-medium text-im-ink-2">Canvases that show it</h5>
                <ul className="m-0 flex list-none flex-col gap-1 p-0">
                  {item.canvases.map((c) => (
                    <li key={`${c.projectId}:${c.canvasId}`}>
                      {item.workspace.hasRole ? (
                        <Link href={canvasLinkOf(item.workspaceId, c)} data-testid="link-drawer-canvas" onClick={go(canvasLinkOf(item.workspaceId, c))} className={DRAWER_LINK}>
                          <CanvasName c={c} />
                        </Link>
                      ) : (
                        <span data-testid="link-drawer-canvas" className="flex min-h-target items-center justify-between gap-2 px-[9px] text-body">
                          <CanvasName c={c} />
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {item.documents.length > 0 && (
              <>
                <h5 className="m-0 mb-1 mt-3 text-xs font-medium text-im-ink-2">Documents that include it</h5>
                <ul className="m-0 flex list-none flex-col gap-1 p-0">
                  {item.documents.map((d) => (
                    <li key={d.id}>
                      <Link href={documentHref(item.workspaceId, d.id)} data-testid="link-drawer-document" onClick={go(documentHref(item.workspaceId, d.id))} className={DRAWER_LINK}>
                        <span className="min-w-0 [overflow-wrap:anywhere]">{d.name}</span>
                        <span className="flex-none text-xs text-im-ink-3">{d.shared ? "Shared" : "Private, yours"}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Section>
        )}

        {/* slice 42 (S42-02): the catalog's own content, after Context */}
        <Section title={BOX_TEXTS.title} note={BOX_TEXTS.note} testId="section-drawer-catalog">
          <CatalogBoxBody key={item.ref} box={item.catalog} onEdit={entry ? () => setEditing({ ref: item.ref, people: false }) : undefined} onTag={onTag} />
        </Section>

        {/* slice 44 (S44-01, S44-02): who answers for it, after the Catalog box */}
        {item.responsibility && (
          <Section title={RESP_TEXTS.title} help="responsibility" note={item.responsibility.kind === "mapping" ? RESP_TEXTS.mappingNote : RESP_TEXTS.note} testId="section-drawer-responsibility">
            <ResponsibilityBody key={item.ref} view={item.responsibility} onEdit={entry && item.catalog.kind === "entry" ? () => setEditing({ ref: item.ref, people: true }) : undefined} onOpen={onOpen} />
          </Section>
        )}

        {/* slice 45 (S45-01): what is filled, last, after Responsibility */}
        {item.completeness && (
          <Section title={COMPLETENESS_TEXTS.title} help="completeness" note={COMPLETENESS_TEXTS.note} testId="section-drawer-completeness">
            <CompletenessBody c={item.completeness} />
          </Section>
        )}
      </div>
      {entry && editing?.ref === item.ref && item.catalog.kind === "entry" && (
        <EntryDialog
          name={item.name}
          org={entry.org}
          itemRef={item.ref}
          box={item.catalog}
          responsibility={item.responsibility}
          focusPeople={editing.people}
          actions={entry.actions}
          onClose={() => setEditing(null)}
          onSaved={entry.onSaved}
        />
      )}
    </div>
  );
}

/** `impactSummary`'s sentence with its numbers bold (the prototype's `.pf-impsum`). */
function Summary({ objects, layers }: { objects: number; layers: number }) {
  return (
    <>
      If it changes, <b>{objects.toLocaleString("en")}</b> {objects === 1 ? "object" : "objects"} in <b>{layers.toLocaleString("en")}</b> {layers === 1 ? "layer" : "layers"} may be affected.
    </>
  );
}

/** One layer of Lineage or Impact: its name and count, its first nodes, "+{n} more". */
function Layer({ layer, item, onOpen, go, onTable }: { layer: LineageLayer; item: CatalogItemView; onOpen: (link: CatalogLink) => void; go: Go; onTable?: (layer?: string) => void }) {
  return (
    <div data-testid="row-lineage-layer" data-layer={layer.key} className={LINEAGE_LAYER}>
      <div className={LINEAGE_LAYER_NAME}>
        {layer.title} <b data-testid="text-lineage-count">{layer.count.toLocaleString("en")}</b>
      </div>
      <div className="flex min-w-0 flex-wrap gap-1">
        {layer.chips.map((c) => (
          <Node key={c.key} chip={c} item={item} onOpen={onOpen} go={go} />
        ))}
        {layer.more > 0 &&
          (onTable && opensTable(layer.key) ? (
            <button type="button" data-testid="text-lineage-more" title={OPEN_AS_TABLE} className={cn(lineageNodeVariants({ look: "context", opens: true }), "text-[12px]")} onClick={() => onTable(layer.key)}>
              +{layer.more.toLocaleString("en")} more
            </button>
          ) : (
            <span data-testid="text-lineage-more" className={LINEAGE_MORE}>
              +{layer.more.toLocaleString("en")} more
            </span>
          ))}
      </div>
    </div>
  );
}

/** A node: a button that opens its item in the drawer, a link to a canvas (with a role) or a document, else a mark. */
type Go = (href: string) => (e: React.MouseEvent) => void;

function Node({ chip, item, onOpen, go }: { chip: LineageChip; item: CatalogItemView; onOpen: (link: CatalogLink) => void; go: Go }) {
  const body = (
    <>
      {chip.dq && <span className={LINEAGE_DQ}>DQ rule</span>}
      <span className="min-w-0">{chip.label}</span>
    </>
  );
  const common = { "data-testid": "node-lineage", "data-key": chip.key, "data-current": chip.current ? "true" : undefined };
  if (chip.ref) {
    const ref = chip.ref;
    return (
      <button type="button" {...common} data-kind={ref.kind} data-id={ref.id} aria-current={chip.current || undefined} className={lineageNodeVariants({ look: chip.look, current: !!chip.current, opens: true })} onClick={() => onOpen({ ref, name: chip.label })}>
        {body}
      </button>
    );
  }
  if (chip.canvas && item.workspace.hasRole)
    return (
      <Link href={canvasLinkOf(item.workspaceId, chip.canvas)} {...common} onClick={go(canvasLinkOf(item.workspaceId, chip.canvas))} className={lineageNodeVariants({ look: chip.look, opens: true })}>
        {body}
      </Link>
    );
  if (chip.document)
    return (
      <Link href={documentHref(item.workspaceId, chip.document.id)} {...common} onClick={go(documentHref(item.workspaceId, chip.document.id))} className={lineageNodeVariants({ look: chip.look, opens: true })}>
        {body}
      </Link>
    );
  return (
    <span {...common} className={lineageNodeVariants({ look: chip.look })}>
      {body}
    </span>
  );
}

function CanvasName({ c }: { c: CatalogCanvas }) {
  return (
    <>
      <span className="min-w-0 [overflow-wrap:anywhere]">
        <span className="text-im-ink-3">{c.projectName} › </span>
        {c.canvasName}
      </span>
      {!c.whole && <span className="flex-none text-xs text-im-ink-3">in part</span>}
    </>
  );
}

/**
 * A drawer's section under its heading. Slice 58 (D-T3): `help`, a "?" after the heading's text (Lineage, Responsibility,
 * Completeness), drawn while the title reads as registered (`HelpTerm`).
 */
function Section({ title, help, note, testId, action, children }: { title: string; help?: HelpTermKey; note?: string; testId?: string; action?: ReactNode; children: ReactNode }) {
  const term = help && <HelpTerm term={help} label={title} className="mx-0.5 normal-case tracking-normal" />;
  return (
    <section data-testid={testId} className="mt-[18px]">
      {action ? (
        // slice 41: the section's action beside its heading, not in it (the heading keeps its text)
        <div className="mb-1.5 flex items-center gap-2">
          <h4 className={cn(DRAWER_HEADING, "mb-0 min-w-0 flex-1")}>
            {title}
            {term}
            {note && <span className="font-medium normal-case tracking-normal">{note}</span>}
          </h4>
          {action}
        </div>
      ) : (
        <h4 className={DRAWER_HEADING}>
          {title}
          {term}
          {note && <span className="font-medium normal-case tracking-normal">{note}</span>}
        </h4>
      )}
      {children}
    </section>
  );
}

function Fact({ fact, onOpen }: { fact: CatalogFact; onOpen: (link: CatalogLink) => void }) {
  return (
    <>
      <dt className="text-im-ink-3">{fact.label}</dt>
      <dd data-testid="text-drawer-fact" data-label={fact.label} className={cn("m-0 [overflow-wrap:anywhere]", fact.mono && "font-mono text-[12.5px]")}>
        {fact.links?.length ? (
          <span className="inline-flex flex-wrap gap-1">
            {fact.links.map((l) => (
              <button key={`${l.ref.kind}:${l.ref.id}`} type="button" data-testid="button-drawer-link" data-kind={l.ref.kind} data-id={l.ref.id} className={DRAWER_INLINE_LINK} onClick={() => onOpen(l)}>
                {l.name}
              </button>
            ))}
          </span>
        ) : (
          fact.text
        )}
        {fact.time && (
          <>
            {fact.text ? ", " : ""}
            <LocalMinute iso={fact.time} />
          </>
        )}
        {fact.note && <span className="text-im-ink-3"> {fact.note}</span>}
      </dd>
    </>
  );
}
