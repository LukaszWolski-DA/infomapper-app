// InfoCatalog's pages from the composition root (slice 39, S39-01): the landing zone at `/` and the catalog's page at
// `/catalog`, rendered by `src/app` through here, as InfoDocumenter's are (`documents-pages.tsx`). What the person reads
// comes from the catalog index (`store.catalog`, the rights inside it), never from a filter of its own.

import { helpPlaces, getDataStore, isExampleOrganization } from "@/data";
import type { Uuid } from "@/domain/ids";
import type { CatalogOrganization } from "@/domain/permissions";
import type { Workspace } from "@/domain/types";
import type { ReactNode } from "react";
import { CatalogLanding, type LandingProps } from "@/modules/infocatalog/app/landing";
import { CatalogPage, type CatalogPageProps } from "@/modules/infocatalog/app/catalog-page";
import { WindowPage, type WindowPageProps } from "@/modules/infocatalog/app/window-page";
import { CATALOG_TABLES, catalogItemCount } from "./catalog";
export { catalogReadableFor } from "./catalog";
import { STORE_SCHEMA } from "./tables";

type PlatformUser = LandingProps["user"];

/** The catalog an address opens: the organization asked for when the person reads it, else the default one. */
export function catalogOrganization(readable: readonly CatalogOrganization[], asked: string | null | undefined, lastWorkspace: Workspace | undefined): CatalogOrganization | null {
  if (asked) return readable.find((o) => o.id === asked) ?? null;
  // S39-01: the last used workspace's organization when it holds the licence, else the first licensed one
  return readable.find((o) => o.id === lastWorkspace?.organization_id) ?? readable[0] ?? null;
}

export interface LandingInput {
  user: PlatformUser & { id: Uuid };
  unlocked: ReadonlySet<Uuid>;
  readable: readonly CatalogOrganization[];
  /** The workspaces the person has a role in, in unlocked organizations (InfoMapper's tile). */
  workspaces: readonly Workspace[];
  last: Workspace | undefined;
  /** Rendered last, after the page's reads (slice 39, step 7b: the app's `<TimingRecord />`, AD-37). */
  timing?: ReactNode;
}

/**
 * The start page (slice 39; slice 54, D-P1 (b): everyone's through "All apps"). A person who reads a catalog sees its tile
 * as before; anyone else sees it greyed (D-P2), naming the organization of the last used workspace (else the first): a
 * guest of a licensed organization, or an organization without the licence. Nothing of a catalog is read then.
 */
export async function LandingPage({ user, unlocked, readable, workspaces, last, timing }: LandingInput) {
  const organization = catalogOrganization(readable, null, last);
  const store = getDataStore(STORE_SCHEMA);
  let catalog: LandingProps["catalog"];
  if (organization) {
    const read = organization.workspaces.length ? await store.catalog.read(user.id, unlocked, { organizationId: organization.id, workspaceId: null }, CATALOG_TABLES) : null;
    catalog = { organization: organization.name, organizationId: organization.id, items: catalogItemCount(read), workspaces: organization.workspaces.length };
  } else {
    const orgId = (last ?? workspaces[0])?.organization_id;
    const [org, member, licences] = orgId ? await Promise.all([store.organizations.get(orgId), store.organizations.getMember(orgId, user.id), store.organizations.listLicences(orgId)]) : [null, null, []];
    const licensed = licences.some((l) => l.module === "infocatalog" && l.deleted_at === null);
    catalog = { unavailable: licensed && !member ? "guest" : "licence", organization: org?.name ?? "" };
  }
  return (
    <>
      <CatalogLanding
        user={user}
        firstName={user.name.trim().split(/\s+/)[0] ?? user.name}
        mapper={{ workspaces: workspaces.length, last: last?.name ?? workspaces[0]?.name ?? null }}
        catalog={catalog}
        helpPlaces={helpPlaces()}
      />
      {timing}
    </>
  );
}

export function CatalogHome(props: Omit<CatalogPageProps, "organization" | "helpPlaces"> & { organization: CatalogOrganization }) {
  // slice 58 (D-T3): the help page on the catalog's page, for the drawer's "?"
  return <CatalogPage {...props} organization={props.organization} helpPlaces={helpPlaces()} />;
}

/** Slice 41 (S41-05): the details window's page (`/catalog/window`). */
export function CatalogWindow(props: Omit<WindowPageProps, "helpPlaces" | "example">) {
  // slice 58 (D-T3): the help page in the details window too, the example's when it shows the example's catalog
  return <WindowPage {...props} helpPlaces={helpPlaces()} example={isExampleOrganization(props.organizationId)} />;
}
