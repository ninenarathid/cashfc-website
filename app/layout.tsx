import { Suspense, ViewTransition } from "react";
import type { Metadata } from "next";
import { Mitr, Noto_Sans_Thai_Looped, Bai_Jamjuree } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import Nav from "@/components/Nav";
import CommandPalette from "@/components/CommandPalette";
import ToastHost from "@/components/ui/Toast";
import TwitchAsk from "@/components/TwitchAsk";
import RareDevTools from "@/components/RareDevTools";
import PopotoWarmup from "@/components/ui/PopotoWarmup";
import TownDock from "@/components/town/TownDock";
import CasinoAnnouncementHost from "@/components/casino/CasinoAnnouncementHost";
import { TooltipProvider } from "@/components/ui/Tooltip";
import roster from "@/data/members.json";
import type { BoardData } from "@/lib/types";
import { LangProvider } from "@/lib/i18n";
import { AvatarProvider } from "@/lib/avatars";
import { AdminProvider } from "@/lib/admin";
import { everyone } from "@/lib/people";
import SessionGuard from "@/components/SessionGuard";
import { SiteThemeProvider } from "@/components/SiteTheme";
import { SITE_THEME_STORAGE_KEY } from "@/lib/site-theme";

const initializeTheme = `try {
  if (localStorage.getItem(${JSON.stringify(SITE_THEME_STORAGE_KEY)}) === "light") {
    document.documentElement.dataset.siteTheme = "light";
  }
} catch {}`;

// This is a Free Company hangout, not a spreadsheet, so all three faces lean warm
// and all three carry a full Thai set — the FC is Thai and the site is in English,
// and mixing a Thai fallback into a Latin face makes the two halves of a sentence
// look like different websites.
//
// Mitr's rounded terminals do the friendliness in the headings; Noto Sans Thai
// Looped sets the body in looped Thai letterforms, which read as conversational to
// Thai readers where the plain loopless style reads as officialese; Bai Jamjuree
// keeps numbers and small caps labels distinct without the angular military look
// the board had before.
const display = Mitr({
  subsets: ["thai", "latin"],
  weight: ["500", "600"],
  variable: "--font-display-face",
  display: "swap",
});
const body = Noto_Sans_Thai_Looped({
  subsets: ["thai", "latin"],
  weight: ["400", "600", "700"],
  variable: "--font-body-face",
  display: "swap",
});
const data = Bai_Jamjuree({
  subsets: ["thai", "latin"],
  weight: ["500", "600"],
  variable: "--font-data-face",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Cafe And SHabu — Member Board",
  description:
    "Free Company member board: see who raids, collects and crafts at a glance. Updated daily.",
  // Reachable by link, not by search. This is a board about real people —
  // names, faces, birthdays, what they play and when they were last online —
  // put together for the FC, and a member did not agree to be a search result
  // when they let the pipeline read their Lodestone page.
  //
  // Set once here and inherited by every page: no page sets its own `robots`,
  // and Next merges the field down from the root layout.
  //
  // follow stays true on purpose. The pages are already out there and Google
  // has to fetch each one to learn it should be dropped; letting the crawler
  // walk the links is how the noindex reaches five hundred member pages
  // without waiting for it to rediscover each on its own. See app/robots.ts
  // for why this is not done with a Disallow instead.
  robots: {
    index: false,
    follow: true,
    noarchive: true,
    googleBot: { index: false, follow: true, noimageindex: true },
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Names and ids, and nothing else. The import is resolved on the server, so
  // what crosses to the browser is this array rather than the 800 KB file it
  // came out of — about 12 KB, which is what a search over five hundred people
  // costs and is worth paying on every page for.
  const index = everyone(roster as unknown as BoardData)
    .map((m) => ({ id: m.id, name: m.name, guest: m.guest }));

  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${display.variable} ${body.variable} ${data.variable} font-body antialiased`}
      >
        <Script id="site-theme" strategy="beforeInteractive">{initializeTheme}</Script>
        <LangProvider>
          <SiteThemeProvider>
          <SessionGuard>
          {/* One small query for the faces members chose, shared by the board,
              their pages, and every byline and tag in the gallery. */}
          <AdminProvider>
          <AvatarProvider>
          {/* Radix shares tooltip timing across everything inside it: the first
              waits, and moving straight to the next shows it at once. */}
          <TooltipProvider>
          <CasinoAnnouncementHost />
          <CommandPalette members={index} />
          {/* Outside the page's own column, because it is pinned to the window
              rather than to anything on the page. */}
          <ToastHost />
          {/* A streamer's "is it this party?", on whichever page they are on.
              In Suspense because it reads the address (which room is open). */}
          <Suspense fallback={null}><TwitchAsk /></Suspense>
          {/* Local-only: the testRarePotato() console command. Renders nothing
              on the deployed site. */}
          <RareDevTools />
          {/* Every popoto pose, fetched while nothing else is happening, so the
              one a button turns into is already there when it does. */}
          <PopotoWarmup />
          {/* Still in Cash Town while looking at another page: the dock, for a
              tab that is in town; the way in, for a member who may go; nothing
              for anybody else. */}
          <TownDock />
          {/* Extra room at the foot, where the town's dock (and on a phone the
              tab bar under it) is fixed over the bottom of the page and would
              otherwise sit on the footer. */}
          <div className="site-shell mx-auto max-w-5xl px-4 pb-40 sm:pb-24 main-site:sm:px-6">
            <Nav />
            {/*
              The page itself, as something that can be transitioned rather than
              swapped.

              React 19.3 turns this on: the router already changes routes inside
              a transition, and wrapping the content tells React to hand that
              change to the browser's View Transition API instead of replacing
              the DOM outright. On its own it is a cross-fade; the direction
              comes from the type each nav tab tags the transition with, which
              the rules in globals.css answer.

              Nothing here depends on it working. A browser without the API, or a
              reader who has asked for less movement, gets the instant swap this
              always did.
            */}
            <ViewTransition name="page">
              {children}
            </ViewTransition>
          <footer className="mt-9 border-t border-line pt-4 text-ui leading-relaxed text-muted main-site:mt-14 main-site:pt-5">
            Data from{" "}
            <a className="text-accent no-underline" href="https://na.finalfantasyxiv.com/lodestone/" target="_blank" rel="noopener noreferrer">The Lodestone</a>{" "}
            (© SQUARE ENIX),{" "}
            <a className="text-accent no-underline" href="https://www.fflogs.com/" target="_blank" rel="noopener noreferrer">FF Logs</a>{" "}
            and{" "}
            <a className="text-accent no-underline" href="https://ffxivcollect.com/" target="_blank" rel="noopener noreferrer">FFXIV Collect</a>{" "}
            (non-commercial) · members with a private profile show as
            &ldquo;No data&rdquo; · refreshed every four hours by GitHub Actions
            </footer>
          </div>
          </TooltipProvider>
          </AvatarProvider>
          </AdminProvider>
          </SessionGuard>
          </SiteThemeProvider>
        </LangProvider>
      </body>
    </html>
  );
}
