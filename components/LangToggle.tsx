"use client";

import { LANGS, useLang } from "@/lib/i18n";

/**
 * Switching the whole site, at any time.
 *
 * Two languages, so a segmented pair beats a dropdown: both options are visible,
 * and changing language is one click rather than open-then-choose. Signed-in
 * members have their choice saved to their profile by the provider.
 *
 * `wide` is the version that fills a panel (the header's language-and-theme
 * card, the phone's menu sheet): each half says its whole name, "ภาษาไทย" and
 * "English", because somebody who cannot read the page is exactly who is
 * looking for this, and "English" is more of a signpost than "EN".
 */
export default function LangToggle({ wide = false }: { wide?: boolean }) {
  const { lang, setLang } = useLang();
  return (
    // No outer border: the track is a tint, and only the chosen half is lit.
    <div className={wide ? "flex w-full rounded-lg bg-card/70 p-0.5" : "flex overflow-hidden rounded-lg bg-card/60"}
         role="group" aria-label="Language">
      {LANGS.map((l) => (
        <button key={l.key} type="button" onClick={() => setLang(l.key)}
                aria-pressed={lang === l.key}
                title={wide ? undefined : l.label}
                className={`${wide
                  ? "inline-flex min-h-11 flex-1 items-center justify-center rounded-md px-3 text-ui sm:min-h-9"
                  : "px-2.5 py-1.5 font-data text-meta"} transition-colors ${
                  lang === l.key
                    ? "bg-accent/15 text-accent"
                    : "text-muted hover:bg-card hover:text-ink"}`}>
          {wide ? l.label : l.short}
        </button>
      ))}
    </div>
  );
}
