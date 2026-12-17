"use client";

/*
 * Linking a Twitch channel (v356), from the profile and from a party room.
 *
 * Not a way to sign in: the site only learns which channel is the member's,
 * through Twitch's own sign-in, and forgets the key straight after (see
 * api/twitch/callback). So it is a section of its own rather than a third
 * button beside Discord and Google, which would promise something it does not do.
 */

import { useCallback, useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";
import type { createClient } from "@/lib/supabase/client";

/** Twitch's own purple, the way Discord's blue is on the sign-in buttons. */
export const TWITCH_BUTTON =
  "border-[#9146FF]/70 bg-[#9146FF]/20 text-[#d4c2ff] hover:bg-[#9146FF]/30";

/** Where to start the round trip through Twitch, coming back to `next`. */
export const connectHref = (next: string) => `/api/twitch/connect?next=${encodeURIComponent(next)}`;

const BACK: Record<string, { ok: boolean; key: string }> = {
  linked: { ok: true, key: "live.back.linked" },
  taken: { ok: false, key: "live.back.taken" },
  unverified: { ok: false, key: "live.back.unverified" },
  cancelled: { ok: false, key: "live.back.cancelled" },
  expired: { ok: false, key: "live.back.failed" },
  signin: { ok: false, key: "live.back.failed" },
  failed: { ok: false, key: "live.back.failed" },
};

/**
 * What the round trip through Twitch came back with, said once.
 *
 * Read from `?twitch=` on the way in and then taken off the address, so a
 * reload or a shared link does not say "Twitch linked" to somebody else.
 */
export function useTwitchBack(): { ok: boolean; key: string } | null {
  const [said, setSaid] = useState<{ ok: boolean; key: string } | null>(null);
  useEffect(() => {
    const url = new URL(window.location.href);
    const word = url.searchParams.get("twitch");
    if (!word) return;
    setSaid(BACK[word] ?? null);
    url.searchParams.delete("twitch");
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  }, []);
  return said;
}

/** What /api/twitch/me says about the reader. */
export interface TwitchMe {
  on: boolean;
  signedIn?: boolean;
  verified?: boolean;
  linked?: boolean;
  login?: string;
  display?: string;
  live?: { startedAt: string; ffxiv: boolean; viewers: number; title: string } | null;
  claim?: { party: number; here: boolean; current: boolean } | null;
  /** With ?ask=1, while on air and not yet said which: the parties it could be, by name. */
  ask?: { id: number; name: string; isStatic: boolean }[];
}

/** The profile's section: link once, see which channel, take it back. */
export default function ProfileTwitch({ supabase, userId, verified }: {
  supabase: ReturnType<typeof createClient>;
  userId: string | null;
  verified: boolean;
}) {
  const { t } = useLang();
  const back = useTwitchBack();
  const [me, setMe] = useState<TwitchMe | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/twitch/me", { cache: "no-store" });
      if (r.ok) setMe(await r.json() as TwitchMe);
    } catch { /* nothing drawn until it answers */ }
  }, []);
  useEffect(() => { void load(); }, [load]);

  // Before the site has a Twitch app, and before the answer: nothing at all,
  // rather than a button that goes nowhere.
  if (!me?.on || !me.signedIn) return null;

  const unlink = async () => {
    if (!supabase || !userId) return;
    setBusy(true); setErr(false);
    // Their streams go with it: party_streams hangs off the link (on delete cascade).
    const { error } = await supabase.from("twitch_links").delete().eq("user_id", userId);
    setBusy(false);
    if (error) { setErr(true); return; }
    await load();
  };

  return (
    <section className="mt-3 rounded-xl border border-line bg-surface p-4">
      <div className="font-display font-semibold">{t("live.profile.title")}</div>
      <p className="mt-1 text-ui leading-relaxed text-muted">
        {me.linked ? t("live.profile.hintLinked") : t("live.profile.hint")}
      </p>
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        {me.linked ? (
          <>
            <a href={`https://www.twitch.tv/${encodeURIComponent(me.login ?? "")}`}
               target="_blank" rel="noopener noreferrer"
               className="inline-flex min-h-11 min-w-0 items-center gap-2 rounded-lg border border-jade/40 bg-jade/5 px-3.5 text-read text-jade">
              Twitch ✓ <span className="truncate font-data text-ink/90">{me.login}</span>
            </a>
            <button type="button" disabled={busy} onClick={unlink}
                    className="min-h-11 rounded-lg border border-line px-3.5 text-read text-muted transition-colors hover:border-chili hover:text-chili disabled:opacity-50">
              {busy ? t("common.loading") : t("live.profile.unlink")}
            </button>
          </>
        ) : verified && me.verified ? (
          <a href={connectHref("/profile")}
             className={`inline-flex min-h-11 items-center rounded-lg border px-4 text-read font-semibold ${TWITCH_BUTTON}`}>
            {t("live.link")}
          </a>
        ) : (
          <span className="text-ui text-muted">{t("live.profile.needChar")}</span>
        )}
      </div>
      {(back || err) && (
        <p role="status" className={`mt-2 text-ui leading-relaxed ${back?.ok && !err ? "text-jade" : "text-chili"}`}>
          {err ? t("live.err.other") : t(back!.key as "live.back.linked")}
        </p>
      )}
      <p className="mt-2.5 font-data text-meta leading-relaxed text-muted">{t("live.profile.privacy")}</p>
    </section>
  );
}
