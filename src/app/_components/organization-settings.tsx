"use client";

// "Organization settings: {organization}" (slice 44, S44-03): InfoMapper's dialog for the organization's owners and admins,
// opened from the organization menu (or by `?settings=organization` on a workspace page: InfoCatalog's "Change in
// organization settings"). It draws the sections the composition root gives (`ORGANIZATION_SETTINGS_SECTIONS`, by the keys
// the shell shows) and never names a module. Save saves every section; a refusal shows in the dialog, which stays open.

import { useMemo, useState } from "react";
import { ORGANIZATION_SETTINGS_TEXTS } from "@/compose/organization-settings";
import { ORGANIZATION_SETTINGS_SECTIONS, type SettingsSave } from "@/compose/organization-settings-ui";
import { Button } from "@/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/ui/components/dialog";
import { useToast } from "@/ui/components/toast";

export function OrganizationSettingsDialog({
  organization,
  workspaceId,
  sections,
  onClose,
}: {
  organization: { id: string; name: string };
  workspaceId: string;
  sections: readonly string[];
  onClose: () => void;
}) {
  const toast = useToast();
  const [saves, setSaves] = useState<Readonly<Record<string, SettingsSave | null>>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // each section hands its save over once it can save (one stable function per section)
  const registers = useMemo(
    () => Object.fromEntries(sections.map((key) => [key, (save: SettingsSave | null) => setSaves((s) => ({ ...s, [key]: save }))])) as Record<string, (save: SettingsSave | null) => void>,
    [sections],
  );
  const ready = Object.values(saves).filter(Boolean).length;

  const save = async () => {
    setSaving(true);
    setError(null);
    let changed = false;
    for (const key of sections) {
      const s = saves[key];
      if (!s) continue;
      const r = await s();
      if (!r.ok) {
        setSaving(false);
        setError(r.message);
        return;
      }
      changed ||= r.changed;
    }
    setSaving(false);
    if (!changed) {
      setError(ORGANIZATION_SETTINGS_TEXTS.nothing);
      return;
    }
    toast(ORGANIZATION_SETTINGS_TEXTS.saved(organization.name));
    onClose();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent data-testid="dialog-organization-settings" className="max-h-[92vh] gap-3 overflow-y-auto border-im-line bg-im-surface text-body text-im-ink sm:max-w-[560px]">
        <DialogTitle className="pr-8 text-section [overflow-wrap:anywhere]">{ORGANIZATION_SETTINGS_TEXTS.title(organization.name)}</DialogTitle>
        <DialogDescription className="sr-only">{ORGANIZATION_SETTINGS_TEXTS.title(organization.name)}</DialogDescription>
        {sections.map((key) => {
          const Section = ORGANIZATION_SETTINGS_SECTIONS[key];
          return Section ? <Section key={key} organizationId={organization.id} organizationName={organization.name} workspaceId={workspaceId} register={registers[key]!} /> : null;
        })}
        {error && (
          <p data-testid="text-organization-settings-error" role="alert" className="m-0 rounded-md bg-im-warn-soft px-2.5 py-1.5 text-small text-im-warn [overflow-wrap:anywhere]">
            {error}
          </p>
        )}
        <div className="mt-1 flex justify-end gap-2">
          <Button variant="secondary" data-testid="button-organization-settings-cancel" onClick={onClose}>
            {ORGANIZATION_SETTINGS_TEXTS.cancel}
          </Button>
          <Button variant="primary" data-testid="button-organization-settings-save" disabled={saving || ready === 0} aria-busy={saving || undefined} onClick={() => void save()}>
            {ORGANIZATION_SETTINGS_TEXTS.save}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
