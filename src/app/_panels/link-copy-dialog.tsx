"use client";

// «Link {entity}.{attribute} as a copy of…» (slice 67, D-113): an existing foreign key of the logical model becomes a copy
// of the primary key it stands for. First the keys of related entities, then the other logical primary keys (the first 20
// and «Show all», D-35); the search goes over all of them by the picker's rule. Under the list stands what the link
// changes, from what to what, before the click. Nothing is chosen in advance. Its answers stay inside it (D-107): a
// refusal is drawn under the list, with the fresh page's difference; only a link that took closes it.

import { useId, useMemo, useState } from "react";
import { linkAsCopyAction } from "@/app/_actions/model";
import { useAction } from "@/app/_components/use-action";
import { STALE_VERSION_MESSAGE } from "@/domain/errors";
import type { Uuid } from "@/domain/ids";
import { linkChanges, linkChoices, LINK_TEXTS, linkUnrelated, type LinkKey } from "@/domain/model/copy-link";
import { copiesBelow, pathsOf } from "@/domain/model/copies";
import { formatAttributeType } from "@/domain/model/type-check";
import type { Attribute } from "@/domain/types";
import { Button } from "@/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/ui/components/dialog";
import { Input } from "@/ui/components/input";
import { cn } from "@/ui/lib/utils";
import { pickNorm } from "@/ui/pick";
import { attributeLabel, type ModelIndex } from "./model-index";

/** «Other primary keys» shown before «Show all». */
const OTHERS_SHOWN = 20;

export function LinkCopyDialog({ attribute: a, ix, workspaceId, onClose }: { attribute: Attribute; ix: ModelIndex; workspaceId: string; onClose: () => void }) {
  const { saveRows } = useAction();
  const ids = useId();
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(false);
  const [chosen, setChosen] = useState<Uuid | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const model = ix.model;
  const choices = useMemo(() => linkChoices(a, model), [a, model]);

  const label = attributeLabel(ix, a.id);
  const pathOf = (k: LinkKey) => `${k.entity.name}.${k.key.name}`;
  const q = pickNorm(query);
  const matching = (list: readonly LinkKey[]) => (q ? list.filter((k) => pickNorm(pathOf(k)).includes(q)) : list);
  const related = matching(choices.related), others = matching(choices.others);
  const any = choices.related.length + choices.others.length > 0;
  const othersShown = all ? others : others.slice(0, OTHERS_SHOWN);
  // read again from the page's model on every render: after a refusal it is the fresh page's key, or none
  const choice = [...choices.related, ...choices.others].find((k) => k.key.id === chosen) ?? null;
  const changes = choice ? linkChanges(a, choice.key) : [];
  const below = copiesBelow(model.attributes, a.id);

  async function link() {
    if (!choice) return;
    const { key } = choice;
    setBusy(true);
    setError(null);
    // the copies below change with it, and the key must not: they wait in the save chain. The key's version is the one shown
    // here (D-T3), never a newer one: what the dialog said is what happens, or the link is refused.
    const result = await saveRows(
      [{ id: a.id, shown: a.version }, { id: key.id }, ...below.map((c) => ({ id: c.id }))],
      (versionOf) => linkAsCopyAction(workspaceId, { attributeId: a.id, expectedVersion: versionOf(a.id), originalId: key.id, originalVersion: key.version }),
      LINK_TEXTS.linked(label, pathOf(choice)),
      { undoable: true, quiet: true },
    );
    setBusy(false);
    if (result.ok) onClose();
    else setError(result.message || STALE_VERSION_MESSAGE);
  }

  const line = (k: LinkKey) => (
    <label key={k.key.id} className={cn("flex min-h-target cursor-pointer items-center gap-2 rounded-md px-2 py-1", k.key.id === chosen ? "bg-im-logical-soft" : "hover:bg-im-hover")} data-testid="item-link-key" data-key={pathOf(k)}>
      <input
        type="radio"
        name={`${ids}-key`}
        className="size-4 flex-none accent-im-logical"
        checked={k.key.id === chosen}
        disabled={busy}
        onChange={() => {
          setChosen(k.key.id);
          setError(null);
        }}
      />
      <span className="min-w-0 flex-1 truncate font-mono text-xs" title={pathOf(k)}>
        {pathOf(k)}
      </span>
      <span className="flex-none font-mono text-xs text-im-ink-3">{formatAttributeType(k.key)}</span>
    </label>
  );
  const heading = (id: string, text: string) => (
    <h3 id={id} className="mb-1 mt-2 px-2 text-xs font-semibold text-im-ink-2 first:mt-0">
      {text}
    </h3>
  );

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="max-w-[560px] gap-0 border-im-line bg-im-surface text-[13px] text-im-ink" data-testid="dialog-link-copy">
        <DialogTitle className="text-base font-semibold [overflow-wrap:anywhere]">{LINK_TEXTS.title(label)}</DialogTitle>
        <DialogDescription className="mt-1.5 text-[12.5px] text-im-ink-3">{LINK_TEXTS.intro}</DialogDescription>
        {any ? (
          <>
            <Input type="search" className="mt-3" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={LINK_TEXTS.search} aria-label={LINK_TEXTS.search} data-testid="input-link-search" />
            <div className="mt-2 max-h-[40vh] overflow-y-auto rounded-md border border-im-line p-1.5" data-testid="list-link-keys">
              {q && !related.length && !others.length ? (
                <p className="px-2 py-1 text-im-ink-3" data-testid="text-link-nomatch">
                  {LINK_TEXTS.noMatch}
                </p>
              ) : (
                <>
                  {(related.length > 0 || !q) && (
                    <div role="radiogroup" aria-labelledby={`${ids}-r`} data-testid="link-related">
                      {heading(`${ids}-r`, LINK_TEXTS.related)}
                      {related.length ? related.map(line) : <p className="px-2 py-1 text-im-ink-3">{LINK_TEXTS.noneRelated}</p>}
                    </div>
                  )}
                  {others.length > 0 && (
                    <div role="radiogroup" aria-labelledby={`${ids}-o`} className="mt-2" data-testid="link-others">
                      {heading(`${ids}-o`, LINK_TEXTS.others)}
                      {othersShown.map(line)}
                      {others.length > OTHERS_SHOWN && !all && (
                        <Button size="sm" className="ml-2 mt-1" onClick={() => setAll(true)} data-testid="button-link-all">
                          {`Show all ${others.length}`}
                        </Button>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        ) : (
          <p className="mt-3 text-im-ink-3" data-testid="text-link-none">
            {LINK_TEXTS.none}
          </p>
        )}
        {any && (
          <div className="mt-3 flex flex-col gap-1 [overflow-wrap:anywhere]" data-testid="link-preview" aria-live="polite">
            {!choice ? (
              <p className="text-im-ink-3">{LINK_TEXTS.choose}</p>
            ) : changes.length ? (
              <>
                {changes.map((c) => (
                  <p key={c} className="font-semibold" data-testid="link-change">
                    {c}
                  </p>
                ))}
                {below.length > 0 && <p data-testid="link-copies">{LINK_TEXTS.copies(pathsOf(below, model.entities).map((c) => c.label))}</p>}
              </>
            ) : (
              <p data-testid="link-same">{LINK_TEXTS.same}</p>
            )}
            {choice && linkUnrelated(a, choice.key, model) && (
              <p className="text-im-warn" data-testid="link-unrelated">
                {LINK_TEXTS.unrelated(ix.entity.get(a.entity_id)?.name ?? "", choice.entity.name)}
              </p>
            )}
          </div>
        )}
        {error && (
          <p className="mt-2 text-im-warn" role="alert" data-testid="link-error">
            {error}
          </p>
        )}
        <DialogFooter className="mt-4">
          <Button onClick={onClose} disabled={busy} data-testid="button-link-cancel">
            {LINK_TEXTS.cancel}
          </Button>
          <Button variant="primary" disabled={!choice || busy} onClick={() => void link()} data-testid="button-link-confirm">
            {LINK_TEXTS.link}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
