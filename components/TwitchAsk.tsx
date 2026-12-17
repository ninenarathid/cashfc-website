"use client";

/*
 * "You're live — is it this party?", wherever the streamer is on the site.
 *
 * The owner, 2026-12-17: the question used to wait inside the party's room,
 * where a streamer who had gone to look at the gallery would never see it, so
 * it follows them. It names the room (or offers the two or three it could be)
 * and one tap puts the stream on it. "No" is kept for that broadcast only: the
 * next one asks again.
 *
 * Asked only by a member with a Twitch link, read from their own row in the
 * browser first, so nobody else's page spends a request on it. Not in Cash
 * Town, whose screen is the game's, and not over the room it is asking about,
 * which asks for itself (PartyLive's MeCard).
 *
 * z-[55]: over the tab bar (50), under ConfirmDialog (60) and every window.
 * Bottom right on a computer, because Cash Town's dock has the bottom left
 * (TownDock); on a phone above both the tab bar and that dock.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useLang } from "@/lib/i18n";
import { toast } from "@/components/ui/Toast";
import { askOnAirAgain, setAskWaiting } from "@/components/party/onAir";
import { useIsPhone } from "@/components/ui/Modal";
import type { TwitchMe } from "@/components/TwitchLink";

const NO_KEY = (startedAt: string) => `tw_ask_no:${startedAt}`;
/** Seen open once this visit: from the next page on it waits folded (Codex's UI review). */
const SEEN_KEY = (startedAt: string) => `tw_ask_seen:${startedAt}`;

export default function TwitchAsk() {
  const pathname = usePathname();
  const inTown = pathname === "/town" || pathname.startsWith("/town/");
  return inTown ? null : <Asking />;
}

function Asking() {
  const { t } = useLang();
  const openRoom = useSearchParams().get("p");
  const pathname = usePathname();
  const [linked, setLinked] = useState(false);
  const [me, setMe] = useState<TwitchMe | null>(null);
  const [said, setSaid] = useState<Set<string>>(() => new Set());
  const [busy, setBusy] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const last = useRef(0);

  // Whether there is anybody to ask: their own row, which only they can read.
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    let gone = false;
    void (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user || gone) return;
      const { data, error } = await supabase.from("twitch_links")
        .select("user_id").eq("user_id", session.user.id).maybeSingle();
      if (!gone && !error && data) setLinked(true);
    })();
    return () => { gone = true; };
  }, []);

  const load = useCallback(async () => {
    last.current = Date.now();
    try {
      const r = await fetch("/api/twitch/me?ask=1", { cache: "no-store" });
      if (r.ok) setMe(await r.json() as TwitchMe);
    } catch { /* the next round asks again */ }
  }, []);

  // A minute while there is a question to ask, two otherwise: a member who
  // links Twitch and is not streaming should cost the site almost nothing.
  const waiting = !!(me?.live?.ffxiv && !me.claim?.current);
  const off = me?.on === false;
  useEffect(() => {
    if (!linked || off) return;
    const every = waiting ? 60_000 : 120_000;
    const due = () => {
      if (document.visibilityState === "visible" && Date.now() - last.current >= every) void load();
    };
    due();
    const tick = window.setInterval(due, 15_000);
    document.addEventListener("visibilitychange", due);
    return () => {
      window.clearInterval(tick);
      document.removeEventListener("visibilitychange", due);
    };
  }, [linked, off, waiting, load]);

  // Read once in the browser: which broadcasts this member has said "no" to.
  const startedAt = me?.live?.startedAt ?? "";
  useEffect(() => {
    if (!startedAt) return;
    try {
      if (localStorage.getItem(NO_KEY(startedAt))) setSaid((s) => new Set(s).add(startedAt));
    } catch { /* private mode: it asks again, which is all that is lost */ }
  }, [startedAt]);

  const ask = me?.ask ?? [];
  /*
   * Folded: a small LIVE pill in the corner instead of the card. The card is
   * a question, and on a page with its own controls along the bottom — the
   * members' filters — a question left open covers them. Open the first
   * time it is seen; folded on every page after that, and whenever the
   * member folds it, for the rest of this broadcast and this visit.
   */
  const [fold, setFold] = useState(false);
  const phone = useIsPhone();
  const showing = linked && waiting && ask.length > 0 && !said.has(startedAt);
  // On a phone the Party finder board itself, with no room open, is where the
  // red dot leads: the question opens there.
  const onBoard = pathname === "/party" && !openRoom;
  useEffect(() => {
    if (!showing || !startedAt) return;
    if (phone && onBoard) { setFold(false); return; }
    try {
      if (sessionStorage.getItem(SEEN_KEY(startedAt))) setFold(true);
      else sessionStorage.setItem(SEEN_KEY(startedAt), "1");
    } catch { /* private mode: it stays open, as it was */ }
  }, [showing, startedAt, pathname, phone, onBoard]);
  // Folded on a phone: nothing over the page, the tab's red dot instead.
  const dotOnly = showing && fold && phone;
  useEffect(() => { setAskWaiting(dotOnly); }, [dotOnly]);
  useEffect(() => () => setAskWaiting(false), []);

  if (!showing) return null;
  // The room it would name is open: it asks there, in its own words.
  if (pathname === "/party" && openRoom && ask.some((p) => String(p.id) === openRoom)) return null;

  const no = () => {
    try { localStorage.setItem(NO_KEY(startedAt), "1"); } catch { /* see above */ }
    setSaid((s) => new Set(s).add(startedAt));
  };

  const yes = async (party: { id: number; name: string }) => {
    setBusy(party.id); setErr(null);
    try {
      const r = await fetch("/api/twitch/claim", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ party: party.id, startedAt }),
      });
      const body = await r.json().catch(() => ({})) as { ok?: boolean; error?: string };
      if (r.ok && body.ok) {
        toast({ text: t("live.ask.done", { name: party.name }), href: `/party?p=${party.id}`, tone: "good" });
        askOnAirAgain();
      } else if (body.error !== "changed") {
        setErr(t(body.error === "offline" ? "live.err.offline"
          : body.error === "game" ? "live.err.game"
          : body.error === "not seated" ? "live.err.seat" : "live.err.other"));
      }
      // Asked again either way: on air now, or a new broadcast to ask about.
      await load();
    } catch {
      setErr(t("live.err.other"));
    } finally {
      setBusy(null);
    }
  };

  if (fold && phone) return null;
  if (fold) {
    return (
      <button type="button" onClick={() => setFold(false)} aria-expanded={false}
              className="fixed bottom-[calc(8.5rem+env(safe-area-inset-bottom))] right-3 z-[55] flex min-h-11 items-center gap-2 rounded-full border border-[#9146FF]/55 bg-card py-1 pl-2 pr-3.5 shadow-[0_10px_30px_rgba(0,0,0,.45)] transition duration-200 ease-out hover:border-[#9146FF] starting:translate-y-2 starting:opacity-0 motion-reduce:transition-none sm:bottom-5 sm:right-5">
        <span className="inline-flex shrink-0 items-center gap-1 rounded bg-chili px-1.5 py-px font-data text-label font-bold text-white">
          <span aria-hidden className="size-1.5 rounded-full bg-white motion-safe:animate-pulse" />
          LIVE
        </span>
        <span className="text-ui font-semibold text-ink">
          {t(ask.length === 1 ? "live.ask.thisOne" : "live.ask.which")}
        </span>
      </button>
    );
  }

  const one = ask.length === 1 ? ask[0] : null;
  const staticTag = (
    <span className="shrink-0 rounded border border-line px-1.5 font-data text-label text-muted">Static</span>
  );

  return (
    <section aria-label={t("live.ask.onAir")}
             className="lit-top fixed inset-x-3 bottom-[calc(8.5rem+env(safe-area-inset-bottom))] z-[55] mx-auto max-w-md overflow-hidden rounded-2xl border border-[#9146FF]/55 bg-card p-3.5 shadow-[0_14px_40px_rgba(0,0,0,.5)] transition duration-200 ease-out starting:translate-y-3 starting:opacity-0 motion-reduce:transition-none sm:inset-x-auto sm:bottom-5 sm:right-5 sm:mx-0 sm:w-[23rem]">
      <span aria-hidden className="pointer-events-none absolute inset-0 bg-[#9146FF]/[0.07]" />
      <button type="button" aria-label={t("live.ask.fold")} title={t("live.ask.fold")}
              onClick={() => {
                setFold(true);
                if (phone) toast({ text: t("live.ask.foldedPhone") });
              }}
              aria-expanded
              className="absolute right-1.5 top-1.5 z-10 grid size-11 place-items-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-ink sm:size-9">
        <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 6.5 8 10.5 12 6.5" />
        </svg>
      </button>
      <div className="relative">
        <p className="flex items-center gap-2 pr-9">
          <span className="inline-flex shrink-0 items-center gap-1 rounded bg-chili px-1.5 py-px font-data text-label font-bold text-white">
            <span aria-hidden className="size-1.5 rounded-full bg-white motion-safe:animate-pulse" />
            LIVE
          </span>
          <span className="min-w-0 text-read text-ink">{t("live.ask.onAir")}</span>
        </p>
        <p className="mt-0.5 break-all font-data text-meta text-muted">twitch.tv/{me?.login}</p>

        <p className="mt-3 text-read font-semibold text-ink">
          {t(one ? "live.ask.thisOne" : "live.ask.which")}
        </p>

        {one ? (
          <>
            <p className="mt-1.5 flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2">
              <span className="min-w-0 flex-1 text-read text-ink">{one.name}</span>
              {one.isStatic && staticTag}
            </p>
            <div className="mt-3 flex gap-2">
              <button type="button" disabled={busy !== null} onClick={no}
                      className="min-h-11 rounded-lg border border-line px-4 text-read text-ink/85 hover:border-accent disabled:opacity-60">
                {t("live.ask.no")}
              </button>
              <button type="button" disabled={busy !== null} onClick={() => void yes(one)}
                      className="min-h-11 flex-1 rounded-lg bg-chili px-4 text-read font-semibold text-white disabled:opacity-60">
                {t("live.ask.yes")}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="mt-1.5 flex flex-col gap-1.5">
              {ask.map((p) => (
                <button key={p.id} type="button" disabled={busy !== null} onClick={() => void yes(p)}
                        className="flex min-h-11 items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 text-left transition-colors hover:border-chili/70 disabled:opacity-60">
                  <span className="min-w-0 flex-1 text-read text-ink">{p.name}</span>
                  {p.isStatic && staticTag}
                  <span className="shrink-0 rounded-md bg-chili px-2.5 py-1 text-ui font-semibold text-white">
                    {t("live.ask.goLive")}
                  </span>
                </button>
              ))}
            </div>
            <button type="button" disabled={busy !== null} onClick={no}
                    className="mt-1.5 min-h-11 w-full rounded-lg text-read text-muted hover:text-ink disabled:opacity-60">
              {t("live.ask.none")}
            </button>
          </>
        )}
        {err && <p role="alert" className="mt-2 text-ui text-chili">{err}</p>}
      </div>
    </section>
  );
}
