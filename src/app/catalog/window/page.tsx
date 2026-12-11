// The details window for a second screen (slice 41, S41-05; acceptance § 8): `/catalog/window?org=…&item=…&ch=…`, outside
// AppShell, under the catalog's page rules: without a session the sign-in; without a readable catalog, for an
// organization or an item the person may not read, or without a main tab's channel, "not found". The item is read as the
// drawer reads it (`catalogItemView`); the next ones with `catalogItemAction`.

import { notFound, redirect } from "next/navigation";
import { CatalogWindow, catalogReadableFor } from "@/compose/catalog-pages";
import { catalogItemView, isChannelId } from "@/compose/catalog";
import { getSession } from "../../_lib/session";
import { TimingRecord } from "../../_lib/timing";
import { catalogItemAction } from "../actions";

type Params = Record<string, string | string[] | undefined>;

export default async function DetailsWindow({ searchParams }: { searchParams: Promise<Params> }) {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  const params = await searchParams;
  const { org, item: ref, ch } = params;
  if (typeof org !== "string" || typeof ref !== "string" || !isChannelId(ch)) notFound();
  const readable = await catalogReadableFor(session.user.id, session.unlocked, org);
  if (!readable.length) notFound();
  const item = await catalogItemView(session.user.id, session.unlocked, readable, org, ref);
  if (!item) notFound();
  return (
    <>
      <CatalogWindow organizationId={org} item={item} channel={ch} openItem={catalogItemAction} />
      <TimingRecord />
    </>
  );
}
