"use client";

// The drawer's Responsibility (slice 44, S44-01, S44-02; the prototype's `respHtml`): Owner and Data steward, each the
// effective text (or "Not set") and where it comes from: "set here", "inherited from {source}" (a link that opens the
// source in the drawer, "← Back" returns), "from {attribute}, the mapping's target", "from InfoMapper (the requirement's
// owner)". A writer gets "Set owner and steward", which opens the entry's dialog with the Owner field focused (R3 a);
// everyone else, an archived workspace and the details window read it. Built from the design system's components (D-89).

import type { CatalogLink } from "@/domain/catalog/details";
import { Button } from "@/ui/components/button";
import { DRAWER_NOTE_LINK } from "@/ui/components/drawer";
import { RESP_TEXTS, type ResponsibilityView, type RoleView } from "../domain/responsibility-view";

export function ResponsibilityBody({ view, onEdit, onOpen }: { view: ResponsibilityView; onEdit?: () => void; onOpen: (link: CatalogLink) => void }) {
  return (
    <div data-testid="box-responsibility" data-kind={view.kind}>
      <dl className="m-0 grid grid-cols-[max-content_minmax(0,1fr)] gap-x-3.5 gap-y-1 text-body">
        <Role label={RESP_TEXTS.owner} role="owner" value={view.owner} onOpen={onOpen} />
        <Role label={RESP_TEXTS.steward} role="steward" value={view.steward} onOpen={onOpen} />
      </dl>
      {view.writable && onEdit && (
        <Button variant="secondary" size="sm" data-testid="button-responsibility-edit" className="mt-2.5" onClick={onEdit}>
          {RESP_TEXTS.button}
        </Button>
      )}
    </div>
  );
}

function Role({ label, role, value: v, onOpen }: { label: string; role: "owner" | "steward"; value: RoleView; onOpen: (link: CatalogLink) => void }) {
  const source = v.source && (v.source.ref ? (
    <button type="button" data-testid="button-responsibility-source" data-kind={v.source.ref.kind} data-id={v.source.ref.id} className={DRAWER_NOTE_LINK} onClick={() => onOpen({ ref: v.source!.ref!, name: v.source!.name })}>
      {v.source.name}
    </button>
  ) : (
    <span>{v.source.name}</span>
  ));
  return (
    <>
      <dt className="text-im-ink-3">{label}</dt>
      <dd data-testid="text-responsibility" data-role={role} data-from={v.from ?? "none"} className="m-0 flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
        {v.text ? (
          <b data-testid="text-responsibility-name" className="font-medium text-im-ink [overflow-wrap:anywhere]">
            {v.text}
          </b>
        ) : (
          <span className="text-im-ink-3">{RESP_TEXTS.notSet}</span>
        )}
        {v.from && (
          <span data-testid="text-responsibility-from" className="inline-flex flex-wrap items-baseline text-xs text-im-ink-3">
            {v.from === "here" && RESP_TEXTS.setHere}
            {v.from === "model" && RESP_TEXTS.model}
            {v.from === "parent" && (
              <>
                {RESP_TEXTS.inheritedFrom}&nbsp;{source}
              </>
            )}
            {v.from === "target" && (
              <>
                {RESP_TEXTS.targetBefore}&nbsp;{source}
                {RESP_TEXTS.targetAfter}
              </>
            )}
          </span>
        )}
      </dd>
    </>
  );
}
