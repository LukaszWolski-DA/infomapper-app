// "Organization settings…" (slice 44, S44-03, step 1's Q6; AD-33's extension points): the sections a module adds to
// InfoMapper's organization settings dialog, which InfoMapper's organization menu offers to the organization's owners and
// admins while some section is shown. InfoMapper never names a module: it reads this list (the shell, `shownSettings`)
// and draws the sections the client part gives (`organization-settings-ui.tsx`, by the same keys).
//
// The first section is InfoCatalog's "Catalog editors", shown while the organization holds the InfoCatalog licence. A
// later section adds its entry here and its component there; the dialog's Save saves every section shown.

import type { OrganizationLicence, OrganizationRole } from "@/domain/types";

/** One section: its key (the client part's), its heading, and when the organization shows it. */
export interface OrganizationSettingsSource {
  readonly key: string;
  readonly title: string;
  readonly shown: (licences: readonly OrganizationLicence[]) => boolean;
}

const licensed = (module: string) => (licences: readonly OrganizationLicence[]) => licences.some((l) => l.deleted_at === null && l.module === module);

export const ORGANIZATION_SETTINGS: readonly OrganizationSettingsSource[] = [{ key: "catalog-editors", title: "Catalog editors", shown: licensed("infocatalog") }];

/** Who may open the settings: the organization's owners and admins (`organization_member.role`). */
const CHANGES_SETTINGS: readonly OrganizationRole[] = ["owner", "admin"];

/** The sections a person sees in the organization's settings; none: no menu item (not an owner or admin, or no section). */
export function shownSettings(role: OrganizationRole | null, licences: readonly OrganizationLicence[]): string[] {
  if (!role || !CHANGES_SETTINGS.includes(role)) return [];
  return ORGANIZATION_SETTINGS.filter((s) => s.shown(licences)).map((s) => s.key);
}

/** The menu item and the dialog's words. */
export const ORGANIZATION_SETTINGS_TEXTS = {
  menu: "Organization settings…",
  title: (organization: string) => `Organization settings: ${organization}`,
  save: "Save",
  cancel: "Cancel",
  saved: (organization: string) => `Saved the organization settings of ${organization}.`,
  nothing: "Nothing to change.",
} as const;

/** The address parameter that opens the dialog on a workspace page (InfoCatalog's "Change in organization settings"). */
export const SETTINGS_PARAM = "settings";
export const SETTINGS_VALUE = "organization";
