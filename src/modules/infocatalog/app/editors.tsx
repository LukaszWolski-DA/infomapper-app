"use client";

// The catalog editors on the screen (slice 44, S44-03; the prototype's `editorsDlg` and `editorsView`; R1 a):
// - `CatalogEditorsSection`: InfoCatalog's section in InfoMapper's "Organization settings…" (through the extension point
//   `ORGANIZATION_SETTINGS`): the sentence, the organization's members (never a guest) by name, a check box each; the
//   dialog's Save calls the section's save (`setCatalogEditors` through `runCommand`).
// - `CatalogEditorsButton`: InfoCatalog's header button "Catalog editors" ("editors" below 600 px), which opens the list
//   read only for everyone who reads the catalog; owners and admins also get "Change in organization settings", which
//   opens InfoMapper on a workspace of the organization with the dialog.
// Built from the design system's components (D-89): `Button`, `Check`, `Dialog`.

import { useEffect, useState } from "react";
import { catalogEditorsListAction, catalogEditorsSettingsAction, saveCatalogEditorsAction } from "@/app/catalog/actions";
import type { CatalogEditorsList, CatalogEditorsSettings } from "../domain/editors";
import { Button, buttonVariants } from "@/ui/components/button";
import { Check } from "@/ui/components/check";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/ui/components/dialog";
import { FIELD_LABEL } from "@/ui/components/field";
import { cn } from "@/ui/lib/utils";
import { EDITOR_TEXTS } from "../domain/editors";

/** A section's save, as the settings dialog calls it: saved (changed or not), or the refusal's words. */
export type SettingsSave = () => Promise<{ ok: true; changed: boolean } | { ok: false; message: string }>;

/** What a section of "Organization settings…" receives from InfoMapper's dialog. */
export interface SettingsSectionProps {
  readonly organizationId: string;
  readonly organizationName: string;
  /** The page's workspace: its log takes the change events. */
  readonly workspaceId: string | null;
  /** The section hands its save to the dialog (null while it cannot save). */
  readonly register: (save: SettingsSave | null) => void;
}

export function CatalogEditorsSection({ organizationId, organizationName, workspaceId, register }: SettingsSectionProps) {
  const [settings, setSettings] = useState<CatalogEditorsSettings | null>(null);
  const [failed, setFailed] = useState(false);
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    let live = true;
    void catalogEditorsSettingsAction(organizationId).then((r) => {
      if (!live) return;
      if (!r.ok) return setFailed(true);
      setSettings(r.settings);
      setTicked(new Set(r.settings.members.filter((m) => m.editor).map((m) => m.userId)));
    });
    return () => {
      live = false;
    };
  }, [organizationId]);

  useEffect(() => {
    if (!settings) return register(null);
    register(async () => {
      const r = await saveCatalogEditorsAction({ organizationId, workspaceId, editors: [...ticked], known: settings.known });
      if (r.ok) return { ok: true, changed: true };
      if (r.code === "invalid" && r.message === EDITOR_TEXTS.nothing) return { ok: true, changed: false };
      return { ok: false, message: r.message };
    });
  }, [settings, ticked, organizationId, workspaceId, register]);

  const toggle = (userId: string, on: boolean) =>
    setTicked((t) => {
      const next = new Set(t);
      if (on) next.add(userId);
      else next.delete(userId);
      return next;
    });

  return (
    <section data-testid="section-catalog-editors" data-loaded={settings ? "true" : undefined}>
      <h3 id="settings-catalog-editors" className={cn(FIELD_LABEL, "mb-1.5 text-body font-semibold text-im-ink")}>
        {EDITOR_TEXTS.section}
      </h3>
      <p className="m-0 mb-3 text-body text-im-ink-2">
        {EDITOR_TEXTS.sentence(organizationName)} {EDITOR_TEXTS.everyoneReads}
      </p>
      {failed && <p className="m-0 text-small text-im-warn">Something went wrong. Reopen the settings.</p>}
      {settings && (
        <div role="group" aria-labelledby="settings-catalog-editors" className="flex max-h-[45vh] flex-col overflow-y-auto">
          {settings.members.map((m) => (
            <Check
              key={m.userId}
              data-testid="check-catalog-editor"
              data-user={m.userId}
              checked={ticked.has(m.userId)}
              onChange={(e) => toggle(m.userId, e.currentTarget.checked)}
              label={<span className="min-w-0 [overflow-wrap:anywhere]">{m.name}</span>}
            />
          ))}
        </div>
      )}
    </section>
  );
}

/** InfoCatalog's header button and its read-only list. */
export function CatalogEditorsButton({ organizationId, organizationName }: { organizationId: string; organizationName: string }) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<CatalogEditorsList | null>(null);
  useEffect(() => {
    if (!open) return;
    let live = true;
    void catalogEditorsListAction(organizationId).then((r) => live && r.ok && setList(r.list));
    return () => {
      live = false;
    };
  }, [open, organizationId]);
  return (
    <>
      <button type="button" data-testid="button-catalog-editors" title={EDITOR_TEXTS.buttonTitle(organizationName)} className={cn(buttonVariants({ variant: "quiet", size: "bar" }), "flex-none")} onClick={() => {
          setList(null);
          setOpen(true);
        }}>
        <span className="max-[600px]:hidden">Catalog&nbsp;</span>
        {EDITOR_TEXTS.buttonShort}
      </button>
      {open && (
        <Dialog open onOpenChange={(o) => !o && setOpen(false)}>
          <DialogContent data-testid="dialog-catalog-editors" data-loaded={list ? "true" : undefined} className="gap-3 border-im-line bg-im-surface text-body text-im-ink sm:max-w-[520px]">
            <DialogTitle className="pr-8 text-section [overflow-wrap:anywhere]">{EDITOR_TEXTS.listTitle(organizationName)}</DialogTitle>
            <DialogDescription asChild>
              <p className="m-0 text-body text-im-ink-2">{EDITOR_TEXTS.sentence(organizationName)}</p>
            </DialogDescription>
            {list &&
              (list.editors.length ? (
                <ul data-testid="list-catalog-editors" className="m-0 flex list-disc flex-col gap-1 pl-5">
                  {list.editors.map((n) => (
                    <li key={n} className="[overflow-wrap:anywhere]">
                      {n}
                    </li>
                  ))}
                </ul>
              ) : (
                <p data-testid="text-catalog-editors-none" className="m-0 text-im-ink-3">
                  {EDITOR_TEXTS.none}
                </p>
              ))}
            <p className="m-0 text-small text-im-ink-3">{EDITOR_TEXTS.grantedBy}</p>
            <div className="mt-1 flex flex-wrap justify-end gap-2">
              <Button variant={list?.changeAt ? "secondary" : "primary"} data-testid="button-catalog-editors-close" onClick={() => setOpen(false)}>
                {EDITOR_TEXTS.close}
              </Button>
              {list?.changeAt && (
                <a href={`/w/${list.changeAt}?settings=organization`} data-testid="button-catalog-editors-change" className={cn(buttonVariants({ variant: "primary" }), "inline-flex items-center")}>
                  {EDITOR_TEXTS.change}
                </a>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
