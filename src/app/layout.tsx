import type { Metadata } from "next";
import { cookies } from "next/headers";
import localFont from "next/font/local";
import { ToastProvider } from "@/ui/components/toast";
import { NoBrowserMenu } from "@/ui/no-browser-menu";
import { PickHost } from "@/ui/pick-popover";
import { SaveHook } from "@/ui/save-hook";
import { parseTheme, themeAttribute, THEME_COOKIE } from "@/ui/theme";
import { ThemeSync } from "@/ui/theme-sync";
import { areTestHooksOn } from "@/data/local/measure-mode";
import { APP_TITLE } from "@/ui/titles";
import "./globals.css";
import "@/compose/styles";

// The prototype uses IBM Plex Sans and IBM Plex Mono. IBM's own files, hosted with the app (chore e2e reliability, P3 B:
// no build or start fetches fonts from the network); their source and licence are in fonts/ibm-plex/README.md.
const plexSans = localFont({
  variable: "--font-plex-sans",
  src: [
    { path: "./fonts/ibm-plex/IBMPlexSans-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/ibm-plex/IBMPlexSans-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/ibm-plex/IBMPlexSans-SemiBold.woff2", weight: "600", style: "normal" },
  ],
});

const plexMono = localFont({
  variable: "--font-plex-mono",
  src: [
    { path: "./fonts/ibm-plex/IBMPlexMono-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/ibm-plex/IBMPlexMono-Medium.woff2", weight: "500", style: "normal" },
  ],
});

export const metadata: Metadata = {
  title: APP_TITLE,
  description: "Data modeling for data warehouse work",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // slice 32 (D-85): the theme chosen in this browser, on <html> from the first paint; none for System
  const theme = themeAttribute(parseTheme((await cookies()).get(THEME_COOKIE)?.value));
  return (
    <html lang="en" data-theme={theme} className={`${plexSans.variable} ${plexMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-background font-sans text-[13px] text-im-ink">
        {/* slice 16 (item 7, D-71): no browser context menu in the app's own surfaces */}
        <NoBrowserMenu />
        {/* slice 32 (P3): a page restored from the back-forward cache, or another tab shown again, takes the cookie's theme */}
        <ThemeSync />
        <ToastProvider>{children}</ToastProvider>
        {/* slice 17 (D-72): the picker for a new entity's concept and for requirements to link */}
        <PickHost />
        {/* fix/write-after-reseed: the saves on their way, for the e2e fixtures (test hooks only) */}
        {areTestHooksOn() && <SaveHook />}
      </body>
    </html>
  );
}
