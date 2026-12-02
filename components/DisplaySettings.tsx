"use client";

import * as Radix from "@radix-ui/react-popover";
import LangToggle from "@/components/LangToggle";
import { SiteThemeToggle, useSiteThemeShown } from "@/components/SiteTheme";
import { useLang } from "@/lib/i18n";

/**
 * Language and light/dark, behind one button in the header.
 *
 * Both used to sit in the bar as two segmented pairs, and between them they
 * took the room of two tabs: on a laptop the last tab was cut to "ตล", and in
 * English two tabs fell off the end altogether (the owner, 2026-12-02: "ช่วยจัด
 * หน้า header ให้มันดูดีกว่านี้หน่อย"). They are settings somebody changes once,
 * not places to go, so they can wait one press away while the tabs keep the
 * whole row.
 *
 * A globe on the button because language is the one of the two a person may
 * be lost without: somebody who reads no Thai looks for a globe, and finds
 * the theme beside it. A popover rather than a menu, because the contents are
 * two pairs of buttons that stay open while you try them.
 */
export default function DisplaySettings() {
  const { t } = useLang();
  const themeShown = useSiteThemeShown();
  return (
    <Radix.Root>
      <Radix.Trigger asChild>
        <button type="button" data-nav-settings aria-label={t("nav.display")} title={t("nav.display")}
                className="grid size-9 place-items-center rounded-lg text-muted transition-colors hover:bg-card hover:text-ink data-[state=open]:bg-card data-[state=open]:text-accent">
          <svg viewBox="0 0 24 24" aria-hidden width="18" height="18" fill="none"
               stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M3.5 9h17M3.5 15h17" />
            <path d="M12 3c-2.4 2.5-3.6 5.5-3.6 9s1.2 6.5 3.6 9c2.4-2.5 3.6-5.5 3.6-9S14.4 5.5 12 3Z" />
          </svg>
        </button>
      </Radix.Trigger>
      <Radix.Portal>
        <Radix.Content align="end" sideOffset={8} collisionPadding={10} aria-label={t("nav.display")}
                       className="pop-in z-50 w-64 space-y-3.5 rounded-xl border border-line bg-surface p-3.5 shadow-2xl shadow-black/50">
          <div className="space-y-1.5">
            <div className="text-meta text-muted">{t("nav.language")}</div>
            <LangToggle wide />
          </div>
          {themeShown && (
            <div className="space-y-1.5">
              <div className="text-meta text-muted">{t("nav.theme")}</div>
              <SiteThemeToggle wide />
            </div>
          )}
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}
