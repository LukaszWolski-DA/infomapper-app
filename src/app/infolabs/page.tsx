// "What InfoLabs does today, and what comes next" (slice 54, S54-02, D-P5): the portfolio's page, opened by "See
// everything InfoLabs does →" on the start page. For everyone signed in, under the platform's bar «InfoLabs apps» (D-P4),
// whose apps button leads to the start page; the help page over it for the modules' names. It reads nothing but the
// session: its content is the data file (`src/domain/portfolio/portfolio.ts`).

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { helpPlaces, isPostgresMode } from "@/data";
import { PORTFOLIO_TEXTS } from "@/domain/portfolio/portfolio";
import { HelpPage } from "../_components/help-page";
import { PlatformBar } from "../_components/platform-bar";
import { PortfolioPage } from "../_components/portfolio";
import { getSession } from "../_lib/session";

export const metadata: Metadata = { title: "InfoLabs · What InfoLabs does" };

export default async function InfoLabs() {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  const { user } = session;
  return (
    <div className="flex min-h-dvh flex-col bg-im-surface">
      <PlatformBar title={PORTFOLIO_TEXTS.appsTitle} user={{ id: user.id, name: user.display_name, email: user.email, online: isPostgresMode() }} />
      <PortfolioPage />
      <HelpPage places={helpPlaces()} example={false} />
    </div>
  );
}
