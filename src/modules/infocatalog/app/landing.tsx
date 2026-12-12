// The landing zone (slice 39, S39-01, the prototype's `landing()`): after sign-in for a person who reads an
// organization's InfoCatalog; since slice 54 (D-P1 (b)) the start page of everyone signed in through "All apps", the
// InfoCatalog tile greyed for a person who does not read a catalog (D-P2), and the InfoLabs portfolio under the tiles. A greeting, the lead line and the two tiles, InfoMapper's and InfoCatalog's, each with its
// three bullets, a count line and its button. Plain data from the page (`src/compose/catalog-pages.tsx`); the texts are
// the PRD's (InfoCatalog's third bullet as agreed on 27 November 2026).

import Link from "next/link";
import type { ReactNode } from "react";
import { HelpPage } from "@/app/_components/help-page";
import { PortfolioSections } from "@/app/_components/portfolio";
import { PlatformBar, type PlatformUser } from "@/app/_components/platform-bar";
import type { HelpPlace } from "@/data/example/places";
import { HelpTerm } from "@/ui/help-term";
import { Button, buttonVariants } from "@/ui/components/button";
import { cn } from "@/ui/lib/utils";
import { Greeting } from "./greeting";
import { CATALOG_TILE, catalogCount, LANDING_LEAD, LANDING_TITLE, MAPPER_TILE, mapperCount } from "./landing-words";

export interface LandingProps {
  user: PlatformUser;
  firstName: string;
  mapper: { workspaces: number; last: string | null };
  /** The catalog the person reads, or (slice 54, D-P2) why its tile is greyed: a guest, or no licence. */
  catalog: { organization: string; organizationId: string; items: number; workspaces: number } | { unavailable: "licence" | "guest"; organization: string };
  /** Slice 48 (step 4b): each help topic's place in the example, for the help page the tile's "?" opens. */
  helpPlaces: Readonly<Record<string, HelpPlace>>;
}

export function CatalogLanding({ user, firstName, mapper, catalog, helpPlaces }: LandingProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-im-surface">
      <PlatformBar title={LANDING_TITLE} user={user} />
      <main data-testid="page-landing" className="mx-auto w-full max-w-[1120px] px-4 pb-12 pt-9">
        <Greeting firstName={firstName} />
        <p data-testid="text-landing-lead" className="m-0 mb-7 max-w-[62ch] text-im-ink-2">
          {LANDING_LEAD}
        </p>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-[18px]">
          <Tile
            testId="tile-infomapper"
            icon={<MapperIcon />}
            iconClass="bg-im-logical-soft text-im-logical"
            name={MAPPER_TILE.name}
            tag={MAPPER_TILE.tag}
            text={MAPPER_TILE.text}
            bullets={MAPPER_TILE.bullets}
            count={mapperCount(mapper.workspaces, mapper.last)}
            href="/?to=workspace"
            button={MAPPER_TILE.button}
            buttonTestId="button-open-infomapper"
          />
          <Tile
            testId="tile-infocatalog"
            icon={<CatalogIcon />}
            iconClass="bg-im-map-soft text-im-map"
            name={CATALOG_TILE.name}
            isNew
            tag={CATALOG_TILE.tag}
            text={CATALOG_TILE.text(catalog.organization)}
            bullets={CATALOG_TILE.bullets}
            count={"unavailable" in catalog ? CATALOG_TILE.unavailable[catalog.unavailable](catalog.organization) : catalogCount(catalog.items, catalog.workspaces, catalog.organization)}
            href={"unavailable" in catalog ? null : `/catalog?org=${catalog.organizationId}`}
            button={CATALOG_TILE.button}
            buttonTestId="button-open-infocatalog"
            help="infoCatalog"
          />
        </div>
        <PortfolioSections />
      </main>
      <HelpPage places={helpPlaces} example={false} />
    </div>
  );
}

function Tile(p: {
  testId: string;
  icon: ReactNode;
  iconClass: string;
  name: string;
  isNew?: boolean;
  tag: string;
  text: string;
  bullets: readonly string[];
  count: string;
  /** Slice 54 (D-P2): null greys the tile (its text, bullets, icon and tag at half strength) and disables its button. */
  href: string | null;
  button: string;
  buttonTestId: string;
  /** Slice 48 (step 4b): the help's "?" after the tile's name. */
  help?: "infoCatalog";
}) {
  return (
    <section data-testid={p.testId} data-off={p.href === null || undefined} className="group/tile flex flex-col gap-3 rounded-lg border border-im-line bg-im-surface p-[22px]">
      <div className="flex items-center gap-3">
        <i className={cn("grid size-10 flex-none place-items-center rounded-[9px] group-data-[off]/tile:opacity-50", p.iconClass)}>{p.icon}</i>
        <div>
          <h2 className="m-0 text-[17px] font-semibold">
            {p.name}
            {p.isNew && <span className="ml-1.5 rounded-sm bg-im-map-soft px-1.5 py-0.5 align-middle text-[12px] font-semibold uppercase tracking-[.04em] text-im-map">New</span>}
            {p.help && <HelpTerm term={p.help} label={p.name} className="ml-1" />}
          </h2>
          <div className="text-xs text-im-ink-3 group-data-[off]/tile:opacity-50">{p.tag}</div>
        </div>
      </div>
      <p className="m-0 text-im-ink-2 group-data-[off]/tile:opacity-50">{p.text}</p>
      <ul className="m-0 grid gap-[3px] pl-[18px] text-im-ink-2 group-data-[off]/tile:opacity-50">
        {p.bullets.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2.5 pt-1.5">
        <span data-testid={`${p.testId}-count`} className="text-xs text-im-ink-3">
          {p.count}
        </span>
        {p.href === null ? (
          <Button variant="secondary" disabled data-testid={p.buttonTestId} title={p.count} className="px-3.5">
            {p.button}
          </Button>
        ) : (
          <Link href={p.href} data-testid={p.buttonTestId} className={cn(buttonVariants({ variant: "primary" }), "inline-flex items-center px-3.5 hover:brightness-108")}>
            {p.button}
          </Link>
        )}
      </div>
    </section>
  );
}

const MapperIcon = () => (
  <svg viewBox="0 0 24 24" className="size-[22px] fill-none stroke-current stroke-[1.6] [stroke-linecap:round] [stroke-linejoin:round]" aria-hidden>
    <rect x="3" y="4" width="7" height="6" rx="1.5" />
    <rect x="14" y="14" width="7" height="6" rx="1.5" />
    <path d="M10 7h3a2 2 0 012 2v5" />
  </svg>
);

const CatalogIcon = () => (
  <svg viewBox="0 0 24 24" className="size-[22px] fill-none stroke-current stroke-[1.6] [stroke-linecap:round] [stroke-linejoin:round]" aria-hidden>
    <circle cx="10.5" cy="10.5" r="5.5" />
    <path d="M15 15l5 5M8 10.5h5M10.5 8v5" />
  </svg>
);
