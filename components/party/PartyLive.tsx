"use client";

/*
 * Watching a party on Twitch (v356).
 *
 * A member who streams the fight links their channel once and says, with one
 * tap, "this broadcast is this party". Everybody who opens the party can then
 * watch from it: on a computer the player plays here, with the other views
 * beside it; on a phone a tap hands the stream to the Twitch app, because a
 * player in a page that small is a worse player than the one they already have.
 *
 * Only Twitch's own iframe. Their embed script would put a third party's code
 * in this page, next to members' sessions; the iframe keeps it in its own
 * origin, and the one thing the script would add — muting without reloading —
 * is worth less than that.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import type { createClient } from "@/lib/supabase/client";
import JobIcon from "@/components/JobIcon";
import { useLang } from "@/lib/i18n";
import {
  ROLE_COLOR, fmtTime, resolveParty, slotsOf, type Party, type SlotRole, type StreamLine, type Wing,
} from "@/lib/party";
import { channelUrl, playerUrl, type LiveView } from "@/lib/party-stream";
import { TWITCH_BUTTON, connectHref, useTwitchBack, type TwitchMe } from "@/components/TwitchLink";

/* ── Small pieces ───────────────────────────────────────────────────────── */

/**
 * "Will be live": the lead said so (v357) and nobody is on air yet. Outlined
 * where LivePill is filled, so the two never read as the same thing.
 */
export function PlannedPill() {
  const { t } = useLang();
  return (
    <span title={t("live.plannedTip")}
          className="inline-flex items-center gap-1 rounded border border-chili/60 px-1.5 py-px font-data text-ui font-semibold text-ink">
      <span aria-hidden className="size-1.5 rounded-full bg-chili" />
      {t("live.planned")}
    </span>
  );
}

export function LivePill({ n, className = "" }: { n?: number; className?: string }) {
  const { t } = useLang();
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-md bg-chili px-1.5 py-[1px] font-data text-meta font-bold uppercase tracking-[0.1em] text-white ${className}`}>
      <span aria-hidden className="size-1.5 rounded-full bg-white" />
      {t("live.badge")}{n && n > 1 ? ` ${n}` : ""}
    </span>
  );
}

/**
 * A member going on air in the room, or coming off, as a line in its chat
 * (v357). Across the thread like the clock's notice, because nobody said it.
 * "Watch" only while that stream is actually on the screen to be watched:
 * a computer puts it in the room's player, a phone opens the Twitch app.
 */
export function StreamNote({ line, view, phone, onWatch }: {
  line: StreamLine;
  /** The stream, while it is on air in this room. */
  view: LiveView | null;
  phone: boolean;
  onWatch: (characterId: number) => void;
}) {
  const { t } = useLang();
  const on = line.kind === "on";
  const name = line.name || t("live.someone");
  const ran = Math.max(1, Math.round((Date.parse(line.at) - Date.parse(line.broadcastAt)) / 60_000));
  // Past Twitch's 48 hours the end was only noticed late (nobody on the site
  // to see it): how long it ran is not known, so it is not said.
  const known = ran <= 48 * 60;
  const len = ran >= 60
    ? t("live.lenHM", { h: Math.floor(ran / 60), m: ran % 60 })
    : t("live.lenM", { m: ran });
  const watch = on && view ? (phone ? (
    <a href={channelUrl(view.login)} target="_blank" rel="noopener noreferrer"
       className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-chili px-3.5 font-data text-ui font-semibold text-white hover:bg-chili/85">
      {t("live.chatWatch")}
    </a>
  ) : (
    <button type="button" onClick={() => onWatch(line.characterId)}
            className="min-h-9 shrink-0 rounded-full bg-chili px-3 font-data text-ui font-semibold text-white hover:bg-chili/85">
      {t("live.chatWatch")}
    </button>
  )) : null;
  return (
    <span className="flex w-full items-center gap-2">
      <span aria-hidden className={`h-px flex-1 ${on ? "bg-chili/30" : "bg-line"}`} />
      <span className={`flex min-w-0 max-w-[min(34rem,100%)] items-center gap-2 rounded-2xl border py-1 pl-3 ${
        watch ? "pr-1" : "pr-3"} ${on ? "border-chili/45 bg-chili/[0.08]" : "border-line bg-surface"}`}>
        <span aria-hidden className={`relative flex size-2 shrink-0 ${on && view ? "" : "opacity-70"}`}>
          {on && view && <span className="absolute inset-0 animate-ping rounded-full bg-chili/70 motion-reduce:animate-none" />}
          <span className={`relative size-2 rounded-full ${on ? "bg-chili" : "bg-muted"}`} />
        </span>
        <span className={`min-w-0 font-data text-read ${on ? "text-ink" : "text-muted"}`}>
          {on ? t("live.chatOn", { name }) : known ? t("live.chatOff", { name, len }) : t("live.chatOffBare", { name })}
          <span className="text-muted"> · {fmtTime(line.at)}</span>
        </span>
        {watch}
      </span>
      <span aria-hidden className={`h-px flex-1 ${on ? "bg-chili/30" : "bg-line"}`} />
    </span>
  );
}

/** Where somebody sits, for the label on their view. */
interface SeatOf {
  label: string;
  role: SlotRole | null;
  wing?: Wing;
  job?: string | null;
  name: string;
}

function seatsByCharacter(party: Party, flex: string): Map<number, SeatOf> {
  const defs = new Map(slotsOf(party.shape).map((s) => [s.id, s]));
  const out = new Map<number, SeatOf>();
  for (const [id, who] of Object.entries(resolveParty(party).seats)) {
    if (who.characterId == null) continue;
    const d = defs.get(id);
    out.set(who.characterId, {
      label: d?.label ?? flex,
      role: d && !d.free ? d.role : null,
      wing: d?.wing,
      job: who.job,
      name: who.name,
    });
  }
  // Somebody the arrangement did not place still has a camera worth naming.
  for (const f of party.floating ?? []) {
    if (f.characterId != null && !out.has(f.characterId)) {
      out.set(f.characterId, { label: flex, role: null, job: f.job, name: f.name });
    }
  }
  return out;
}

const seatText = (s: SeatOf | undefined) =>
  s ? `${s.wing ? `${s.wing}-` : ""}${s.label}` : "";

/** This page's own host, which Twitch has to be told. Known only in a browser. */
function useHost(): string | null {
  const [host, setHost] = useState<string | null>(null);
  useEffect(() => setHost(window.location.hostname), []);
  return host;
}

/* ── The player ─────────────────────────────────────────────────────────── */

/**
 * One playing view.
 *
 * Nothing of ours over the video: Twitch's player keeps its controls along the
 * bottom edge, and covering them is covering the player. Who it is, the sound
 * and the way out to Twitch sit in a bar under it.
 *
 * At least 300px tall, which is Twitch's floor for an embed (400x300): beside
 * the conversation at 1180px the column is only just over 500px wide.
 */
function Player({ view, seat, host, muted, sound }: {
  view: LiveView; seat?: SeatOf; host: string; muted: boolean;
  /** On the several-screens wall, where only one view may be heard. */
  sound?: { on: boolean; toggle: () => void };
}) {
  const { t } = useLang();
  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-card">
      <iframe key={`${view.login}:${muted}`}
              src={playerUrl(view.login, host, muted)}
              title={`Twitch · ${view.channel}`}
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
              className="block aspect-video min-h-[300px] w-full border-0 bg-black" />
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 px-2.5 py-2">
        <LivePill />
        {seat?.job && <JobIcon job={seat.job} size={20} />}
        <span className="min-w-0 truncate text-read text-ink">{seat?.name ?? view.channel}</span>
        <span className="font-data text-meta text-muted">
          {[seatText(seat), t("live.viewers", { n: view.viewers })].filter(Boolean).join(" · ")}
        </span>
        <span className="ml-auto flex items-center gap-1.5">
          {sound && (
            <button type="button" onClick={sound.toggle} aria-pressed={sound.on}
                    className={`min-h-9 rounded-lg border px-2.5 text-ui transition-colors ${
                      sound.on ? "border-accent/70 bg-accent/15 text-ink" : "border-line text-ink/85 hover:border-accent"}`}>
              {sound.on ? t("live.mute") : t("live.unmute")}
            </button>
          )}
          <a href={channelUrl(view.login)} target="_blank" rel="noopener noreferrer"
             className="inline-flex min-h-9 items-center rounded-lg border border-line px-2.5 text-ui text-ink/85 hover:border-accent">
            {t("live.openTwitch")}
          </a>
        </span>
      </div>
    </div>
  );
}

/* ── Picking a view ─────────────────────────────────────────────────────── */

/** The stream's still, or the party's colour where Twitch has none yet. */
function Still({ view, className = "" }: { view: LiveView; className?: string }) {
  return view.thumb
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={view.thumb} alt="" loading="lazy" decoding="async"
           className={`absolute inset-0 size-full object-cover ${className}`} />
    : <span aria-hidden className={`absolute inset-0 bg-gradient-to-br from-[#9146FF]/40 to-black ${className}`} />;
}

/** A view to switch to, for a party with two or three: still, job, name. */
function PovCard({ view, seat, on, onPick }: {
  view: LiveView; seat?: SeatOf; on: boolean; onPick: () => void;
}) {
  const { t } = useLang();
  return (
    <button type="button" onClick={onPick} aria-pressed={on}
            className={`flex min-h-[3.6rem] min-w-0 flex-1 basis-56 items-center gap-2 rounded-lg border p-1.5 text-left transition-colors ${
              on ? "border-chili/80 bg-chili/10" : "border-line hover:border-accent/60"}`}>
      <span className="relative h-[54px] w-24 shrink-0 overflow-hidden rounded-md bg-black">
        <Still view={view} />
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex min-w-0 items-center gap-1.5">
          {seat?.job && <JobIcon job={seat.job} size={20} />}
          <span className="truncate text-read text-ink">{seat?.name ?? view.channel}</span>
        </span>
        <span className="font-data text-meta text-muted">
          {[seatText(seat), on ? t("live.watching") : t("live.tapToSwitch")].filter(Boolean).join(" · ")}
        </span>
      </span>
    </button>
  );
}

/**
 * A view in a grid, for a party with many: the still with the seat on it and
 * the name under. On a phone it is a link to the stream, which the Twitch app
 * picks up; elsewhere it is a button that plays it here.
 */
function Tile({ view, seat, on, check, onPick, href }: {
  view: LiveView; seat?: SeatOf; on?: boolean; check?: boolean;
  onPick?: () => void; href?: string;
}) {
  const inner = (
    <>
      <span className="relative block aspect-video w-full overflow-hidden rounded-md bg-black">
        <Still view={view} />
        {seat && (
          <span className="absolute bottom-1 left-1 inline-flex items-center gap-1 rounded bg-black/70 px-1 py-[1px] font-data text-meta text-white">
            {seat.role && <span aria-hidden className="size-1.5 rounded-full" style={{ background: ROLE_COLOR[seat.role] }} />}
            {seatText(seat)}
          </span>
        )}
        {check !== undefined && (
          <span aria-hidden className={`absolute right-1 top-1 grid size-5 place-items-center rounded border text-[12px] font-bold ${
            check ? "border-chili bg-chili text-white" : "border-white/60 bg-black/50 text-transparent"}`}>
            ✓
          </span>
        )}
      </span>
      <span className="flex min-w-0 items-center gap-1 px-0.5 pb-0.5">
        {seat?.job && <JobIcon job={seat.job} size={18} />}
        <span className="min-w-0 truncate text-ui text-ink">{seat?.name ?? view.channel}</span>
      </span>
    </>
  );
  const box = `flex min-w-0 flex-col gap-1 rounded-lg border p-1 text-left transition-colors ${
    on ? "border-chili bg-chili/10" : "border-line hover:border-accent/60 active:border-accent"}`;
  return href
    ? <a href={href} target="_blank" rel="noopener noreferrer" className={box}>{inner}</a>
    : <button type="button" onClick={onPick} aria-pressed={on} className={box}>{inner}</button>;
}

function Chip({ on, onClick, children, dot }: {
  on: boolean; onClick: () => void; children: React.ReactNode; dot?: string;
}) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
            className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-ui transition-colors max-sm:min-h-11 max-sm:px-2.5 ${
              on ? "border-accent bg-accent/15 text-accent" : "border-line text-muted hover:border-accent/60"}`}>
      {dot && <span aria-hidden className="size-2 rounded-full" style={{ background: dot }} />}
      {children}
    </button>
  );
}

/**
 * The roles, and in an alliance the three parties, to narrow a long list.
 *
 * Only past four views: two cameras need no sorting, and a row of chips over
 * them is a row of chips to read before the thing you came for.
 */
function useFilters(views: readonly LiveView[], seats: Map<number, SeatOf>) {
  const [role, setRole] = useState<SlotRole | null>(null);
  const wings = useMemo(
    () => [...new Set(views.map((v) => seats.get(v.characterId)?.wing).filter((w): w is Wing => !!w))].sort(),
    [views, seats]);
  const [wing, setWing] = useState<Wing | null>(null);
  const shownWing = wing && wings.includes(wing) ? wing : (wings.length > 1 ? wings[0] : null);
  const inWing = views.filter((v) => !shownWing || seats.get(v.characterId)?.wing === shownWing);
  const roles = (["tank", "healer", "dps"] as SlotRole[])
    .map((r) => [r, inWing.filter((v) => seats.get(v.characterId)?.role === r).length] as const)
    .filter(([, n]) => n > 0);
  const shownRole = role && roles.some(([r]) => r === role) ? role : null;
  const shown = inWing.filter((v) => !shownRole || seats.get(v.characterId)?.role === shownRole);
  const active = views.length > 4;
  return {
    shown: active ? shown : views,
    bar: !active ? null : (
      <Filters wings={wings} wing={shownWing} setWing={setWing} views={views} seats={seats}
               roles={roles} role={shownRole} setRole={setRole} />
    ),
  };
}

function Filters({ wings, wing, setWing, views, seats, roles, role, setRole }: {
  wings: Wing[]; wing: Wing | null; setWing: (w: Wing) => void;
  views: readonly LiveView[]; seats: Map<number, SeatOf>;
  roles: (readonly [SlotRole, number])[]; role: SlotRole | null; setRole: (r: SlotRole | null) => void;
}) {
  const { t } = useLang();
  return (
    <div className="flex flex-col gap-1.5">
      {wings.length > 1 && (
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {wings.map((w) => (
            <Chip key={w} on={w === wing} onClick={() => setWing(w)}>
              {t("pf.partyWing", { wing: w })} · {views.filter((v) => seats.get(v.characterId)?.wing === w).length}
            </Chip>
          ))}
        </div>
      )}
      {roles.length > 1 && (
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          <Chip on={!role} onClick={() => setRole(null)}>{t("live.all")}</Chip>
          {roles.map(([r, n]) => (
            <Chip key={r} on={role === r} onClick={() => setRole(r)} dot={ROLE_COLOR[r]}>
              {t(`live.role.${r}`, { n })}
            </Chip>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── The member's own line ──────────────────────────────────────────────── */

const NOT_ME = "tw_not_streaming";
const notThis = (party: string, startedAt: string) => `tw_no:${party}:${startedAt}`;

/**
 * The seated member's own line, above everything else in the room: the one
 * thing on this page only they can do.
 *
 * Asked of the server once a minute while the room is open, so the question
 * arrives when they go live rather than the next time they open the party.
 */
function MeCard({ party, supabase, userId, onChanged }: {
  party: Party; supabase: ReturnType<typeof createClient>; userId: string | null; onChanged: () => void;
}) {
  const { t } = useLang();
  const [me, setMe] = useState<TwitchMe | null>(null);
  const back = useTwitchBack();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/twitch/me?party=${encodeURIComponent(party.id)}`, { cache: "no-store" });
      if (r.ok) setMe(await r.json() as TwitchMe);
    } catch { /* the line just stays as it was */ }
  }, [party.id]);

  useEffect(() => {
    // Read what this browser was told before, once it is a browser.
    const seen = new Set<string>();
    try { if (localStorage.getItem(NOT_ME)) seen.add(NOT_ME); } catch { /* private mode */ }
    setHidden(seen);
    void load();
    const tick = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 60_000);
    return () => window.clearInterval(tick);
  }, [load]);

  const hide = (k: string, keep: "local" | "session") => {
    try { (keep === "local" ? localStorage : sessionStorage).setItem(k, "1"); } catch { /* still hidden for now */ }
    setHidden((h) => new Set(h).add(k));
  };

  /* Back from Twitch: said once, whatever the line below turns out to be. */
  const said = back && (
    <p role="status" className={`rounded-xl border px-3 py-2 text-ui ${
      back.ok ? "border-jade/40 bg-jade/5 text-jade" : "border-chili/40 bg-chili/5 text-chili"}`}>
      {t(back.key as "live.back.linked")}
    </p>
  );
  if (!me?.on || !me.signedIn || !me.verified) return said || null;
  const box = "flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border p-3";

  if (!me.linked) {
    if (hidden.has(NOT_ME)) return said || null;
    const next = `/party?p=${encodeURIComponent(party.id)}`;
    return (
      <>
      {said}
      <div className={`${box} border-line bg-card`}>
        <span className="min-w-0 flex-1 basis-60 text-read leading-relaxed text-ink/90">{t("live.ask.link")}</span>
        <span className="flex gap-2">
          <button type="button" onClick={() => hide(NOT_ME, "local")}
                  className="min-h-11 rounded-lg border border-line px-3 text-read text-ink/80 hover:border-accent">
            {t("live.ask.notMe")}
          </button>
          <a href={connectHref(next)}
             className={`inline-flex min-h-11 items-center rounded-lg border px-4 text-read font-semibold ${TWITCH_BUTTON}`}>
            {t("live.link")}
          </a>
        </span>
      </div>
      </>
    );
  }

  const live = me.live;
  if (!live?.ffxiv) return said || null;
  const mineHere = !!(me.claim?.here && me.claim.current);

  if (mineHere) {
    const stop = async () => {
      if (!supabase || !userId) return;
      setBusy(true); setErr(null);
      const { error } = await supabase.from("party_streams").delete().eq("user_id", userId);
      setBusy(false);
      if (error) { setErr(t("live.err.other")); return; }
      hide(notThis(party.id, live.startedAt), "session");
      await load(); onChanged();
    };
    return (
      <>
      {said}
      <div className={`${box} border-chili/40 bg-chili/[0.06]`}>
        <span className="flex min-w-0 flex-1 basis-60 items-center gap-2">
          <LivePill />
          <span className="text-read text-ink">{t("live.mine", { n: live.viewers })}</span>
        </span>
        <button type="button" disabled={busy} onClick={stop}
                className="min-h-11 rounded-lg border border-line px-4 text-read text-ink/85 hover:border-accent disabled:opacity-60">
          {t("live.stop")}
        </button>
        {err && <span role="alert" className="basis-full text-ui text-chili">{err}</span>}
      </div>
      </>
    );
  }

  if (hidden.has(notThis(party.id, live.startedAt))) return said || null;
  const yes = async () => {
    setBusy(true); setErr(null);
    try {
      const r = await fetch("/api/twitch/claim", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ party: Number(party.id), startedAt: live.startedAt }),
      });
      const body = await r.json().catch(() => ({})) as { ok?: boolean; error?: string };
      if (!r.ok || !body.ok) {
        setErr(t(body.error === "offline" ? "live.err.offline"
          : body.error === "game" ? "live.err.game"
          : body.error === "not seated" ? "live.err.seat" : "live.err.other"));
        // The broadcast moved on under the question: ask about the new one.
        if (body.error === "changed") { setErr(null); void load(); return; }
        if (body.error === "offline" || body.error === "game") void load();
        return;
      }
      await load(); onChanged();
    } catch {
      setErr(t("live.err.other"));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
    {said}
    <div className={`${box} border-[#9146FF]/50 bg-[#9146FF]/10`}>
      <span className="flex min-w-0 flex-1 basis-60 flex-col gap-0.5">
        <span className="text-read text-ink">{t("live.ask.onAir")}</span>
        <span className="break-all font-data text-meta text-muted">{t("live.ask.this", { login: me.login ?? "" })}</span>
      </span>
      <span className="flex gap-2">
        <button type="button" disabled={busy} onClick={() => hide(notThis(party.id, live.startedAt), "session")}
                className="min-h-11 rounded-lg border border-line px-4 text-read text-ink/85 hover:border-accent disabled:opacity-60">
          {t("live.ask.no")}
        </button>
        <button type="button" disabled={busy} onClick={yes}
                className="min-h-11 rounded-lg bg-chili px-4 text-read font-semibold text-white disabled:opacity-60">
          {t("live.ask.yes")}
        </button>
      </span>
      {err && <span role="alert" className="basis-full text-ui text-chili">{err}</span>}
    </div>
    </>
  );
}

/* ── The room's live section ────────────────────────────────────────────── */

/**
 * Everything live in an open party: the member's own line, then the views.
 *
 * `wall` is the several-screens layout, which needs the room's whole width —
 * the room closes the conversation when it opens and offers it back after.
 */
export default function PartyLive({
  party, views, seated, phone, supabase, userId, wall, onWall, onChanged, onWatching, focus,
}: {
  party: Party;
  views: readonly LiveView[];
  /** Whether the person looking has a confirmed place in this party. */
  seated: boolean;
  phone: boolean;
  supabase: ReturnType<typeof createClient>;
  userId: string | null;
  wall: boolean;
  onWall: (open: boolean) => void;
  onChanged: () => void;
  /** Whose views are on the screen, for the seat grid's marks (PartySeats' SeatLive). */
  onWatching: (ids: number[]) => void;
  /** Put this member's view on the screen: "Watch" on a line in the chat. A new n each time. */
  focus?: { id: number; n: number } | null;
}) {
  const { t } = useLang();
  const host = useHost();
  const seats = useMemo(() => seatsByCharacter(party, t("live.flex")), [party, t]);
  const people = seats.size;
  const { shown, bar } = useFilters(views, seats);

  /* Which view plays, and whether it was picked (picked ones start with sound). */
  const [watching, setWatching] = useState<{ id: number; picked: boolean } | null>(null);
  const main = views.find((v) => v.characterId === watching?.id) ?? views[0];
  /* The wall: up to four, one of them heard. */
  const [picked, setPicked] = useState<number[]>([]);
  const [sound, setSound] = useState<number | null>(null);
  const wallViews = useMemo(() => {
    const ids = picked.filter((id) => views.some((v) => v.characterId === id));
    const fill = ids.length ? ids : views.slice(0, 4).map((v) => v.characterId);
    return views.filter((v) => fill.includes(v.characterId));
  }, [picked, views]);

  const openWall = () => {
    setPicked([...new Set([main?.characterId, ...views.map((v) => v.characterId)])]
      .filter((x): x is number => x != null).slice(0, 4));
    setSound(null);
    onWall(true);
  };
  // From the chat's "Watch": that view in the player, with its sound, and on
  // the wall too when the wall is up.
  useEffect(() => {
    if (!focus) return;
    setWatching({ id: focus.id, picked: true });
    setPicked((p) => (p.includes(focus.id) ? p : [...p.slice(-3), focus.id]));
    setSound(focus.id);
  }, [focus]);

  const toggle = (id: number) => setPicked((p) => {
    // Only views still on air count against the four: one that ended keeps no seat on the wall.
    const onAir = p.filter((x) => views.some((v) => v.characterId === x));
    const now = onAir.length ? onAir : wallViews.map((v) => v.characterId);
    if (now.includes(id)) return now.length > 1 ? now.filter((x) => x !== id) : now;
    return now.length >= 4 ? [...now.slice(1), id] : [...now, id];
  });

  /* Told to the seat grid: on a phone nothing plays here, so nothing is "watching". */
  const playing = phone || !host ? "" : wall && views.length > 1
    ? wallViews.map((v) => v.characterId).join(",")
    : String(main?.characterId ?? "");
  useEffect(() => {
    onWatching(playing ? playing.split(",").map(Number) : []);
  }, [playing, onWatching]);

  const me = seated && supabase && userId
    ? <MeCard party={party} supabase={supabase} userId={userId} onChanged={onChanged} />
    : null;
  // Nobody on air yet. If the lead said it will be streamed (v357), say so
  // here, where the stream will appear: the room is where to come back to.
  if (!views.length) {
    if (!party.willStream) return me;
    return (
      <>
        <p className="flex items-center gap-2 rounded-xl border border-chili/35 bg-chili/[0.06] px-3 py-2.5 text-read text-ink">
          <span aria-hidden className="size-2 shrink-0 rounded-full bg-chili" />
          {t("live.plannedRoom")}
        </p>
        {me}
      </>
    );
  }

  if (phone) {
    return (
      <>
        {me}
        <div className="flex flex-col gap-2 rounded-xl border border-chili/40 bg-chili/[0.06] p-2.5">
          <span className="flex items-center gap-2">
            <LivePill />
            <span className="text-read text-ink">{t("live.onCount", { n: views.length })}</span>
          </span>
          {bar}
          <div className="grid grid-cols-2 gap-1.5">
            {shown.map((v) => (
              <Tile key={v.characterId} view={v} seat={seats.get(v.characterId)} href={channelUrl(v.login)} />
            ))}
          </div>
          <span className="text-center font-data text-meta text-muted">{t("live.tapForTwitch")}</span>
        </div>
      </>
    );
  }

  if (!host || !main) return me;

  if (wall && views.length > 1) {
    return (
      <>
        {me}
        <div className="@container flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <LivePill />
            <span className="text-read text-ink">{t("live.wallHead", { n: wallViews.length, total: views.length })}</span>
            <span className="font-data text-meta text-muted">{t("live.wallHint")}</span>
            <button type="button" onClick={() => onWall(false)}
                    className="ml-auto min-h-9 rounded-lg border border-line px-3 text-ui text-ink/90 hover:border-accent">
              {t("live.oneScreen")}
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2 @3xl:grid-cols-2">
            {wallViews.map((v) => (
              <Player key={v.characterId} view={v} seat={seats.get(v.characterId)} host={host}
                      muted={sound !== v.characterId}
                      sound={{
                        on: sound === v.characterId,
                        toggle: () => setSound((s) => (s === v.characterId ? null : v.characterId)),
                      }} />
            ))}
          </div>
          {bar}
          <div className="grid grid-cols-4 gap-1.5 @3xl:grid-cols-8">
            {shown.map((v) => {
              const on = wallViews.some((w) => w.characterId === v.characterId);
              return (
                <Tile key={v.characterId} view={v} seat={seats.get(v.characterId)} on={on} check={on}
                      onPick={() => toggle(v.characterId)} />
              );
            })}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      {me}
      <div className="@container flex flex-col gap-2">
        <Player view={main} seat={seats.get(main.characterId)} host={host}
                muted={!(watching?.picked && watching.id === main.characterId)} />
        {views.length > 1 && (
          <>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-read text-ink">{t("live.views")}</span>
              <span className="font-data text-meta text-muted">
                {t("live.onOf", { n: views.length, total: Math.max(people, views.length) })}
              </span>
              <button type="button" onClick={openWall}
                      className="ml-auto min-h-9 rounded-lg border border-line px-3 text-ui text-ink/90 hover:border-accent">
                {t("live.wall")}
              </button>
            </div>
            {bar}
            {views.length <= 3 ? (
              <div className="flex flex-wrap gap-2">
                {views.map((v) => (
                  <PovCard key={v.characterId} view={v} seat={seats.get(v.characterId)}
                           on={v.characterId === main.characterId}
                           onPick={() => setWatching({ id: v.characterId, picked: true })} />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-1.5 @xl:grid-cols-4">
                {shown.map((v) => (
                  <Tile key={v.characterId} view={v} seat={seats.get(v.characterId)}
                        on={v.characterId === main.characterId}
                        onPick={() => setWatching({ id: v.characterId, picked: true })} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
