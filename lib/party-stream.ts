/**
 * Watching a party live: the pieces that are only arithmetic.
 *
 * Twitch says who is live and since when; the database says who said their
 * broadcast is which party (v356). What the page shows is the overlap, and
 * every rule about that overlap lives here so it can be tested without either.
 */

/** What Twitch's Get Streams hands back for one channel, as far as we read it. */
export interface TwitchStream {
  /** The account's id, which never changes. What a claim is matched on. */
  user_id: string;
  user_login: string;
  user_name: string;
  game_name: string;
  title: string;
  viewer_count: number;
  started_at: string;
  thumbnail_url: string;
  type: string;
}

/** A member's word that their broadcast is this party (a party_streams row). */
export interface StreamClaim {
  party_id: number;
  character_id: number;
  /** Twitch's account id (see v356): a login can change hands, this cannot. */
  twitch_id: string;
  broadcast_at: string;
}

/** One view a party has on air: what the board and the room are handed. */
export interface LiveView {
  characterId: number;
  login: string;
  /** The channel's own spelling of its name, for the bar under the player. */
  channel: string;
  title: string;
  viewers: number;
  /** A still of the stream, refreshed by Twitch every few minutes. */
  thumb: string;
}

/**
 * Whether it is FFXIV on air.
 *
 * By name rather than by id: the name is what Twitch shows everybody and has
 * not changed since the game was relaunched; a stream in Just Chatting while
 * the static waits for the healer is not the party, and asking about it would
 * be asking the wrong question.
 */
export function isFfxiv(s: Pick<TwitchStream, "game_name">): boolean {
  return /^final fantasy xiv/i.test(s.game_name.trim());
}

/**
 * Whether a claim is about the broadcast that is on now.
 *
 * Twitch keeps one started_at for a whole broadcast, so equal means the same
 * one. Two minutes either way for the round trip through the database's clock.
 * A new broadcast — tonight's, after Tuesday's — has a new started_at, and the
 * member is asked again: saying "this is the static" once must not keep
 * putting every later stream on it.
 */
export function sameBroadcast(claimAt: string, startedAt: string): boolean {
  const a = Date.parse(claimAt), b = Date.parse(startedAt);
  return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= 2 * 60_000;
}

/** Twitch's thumbnail template at a size, with a stamp so a minute-old copy is not kept forever. */
export function thumbAt(template: string, w: number, h: number, now = Date.now()): string {
  if (!/^https:\/\/static-cdn\.jtvnw\.net\//.test(template)) return "";
  const url = template.replace("{width}", String(w)).replace("{height}", String(h));
  return `${url}?t=${Math.floor(now / 120_000)}`;
}

/**
 * The views each party has on air.
 *
 * A claim counts while all three hold: the stream is live and in FFXIV, it is
 * the broadcast the claim was made about, and the claimant still has a
 * confirmed seat in that party (somebody who left keeps no camera in the room;
 * the database keeps the row, which is overwritten the next time they claim).
 */
export function liveViews(
  claims: readonly StreamClaim[],
  streams: readonly TwitchStream[],
  seated: ReadonlySet<string>,
  now = Date.now(),
): Record<number, LiveView[]> {
  const byId = new Map(streams.map((s) => [s.user_id, s]));
  const out: Record<number, LiveView[]> = {};
  for (const c of claims) {
    const s = byId.get(c.twitch_id);
    if (!s || s.type !== "live" || !isFfxiv(s)) continue;
    if (!sameBroadcast(c.broadcast_at, s.started_at)) continue;
    if (!seated.has(seatKey(c.party_id, c.character_id))) continue;
    (out[c.party_id] ??= []).push({
      characterId: c.character_id,
      login: s.user_login.toLowerCase(),
      channel: s.user_name || s.user_login,
      title: s.title.slice(0, 140),
      viewers: Math.max(0, Math.floor(s.viewer_count || 0)),
      thumb: thumbAt(s.thumbnail_url, 320, 180, now),
    });
  }
  return out;
}

export const seatKey = (party: number, character: number) => `${party}:${character}`;

/**
 * The claims whose broadcast is over: Twitch no longer has it on air, or what
 * it has on air from that channel is a later broadcast. Deleting one is what
 * writes "ended" into the room's chat (v357), so it has to be sure.
 *
 * Not in its first minutes: a claim is only made once Twitch has just said the
 * stream is live, and an answer cached a moment longer than the claim would
 * otherwise end a stream the instant it was announced. In another game is still
 * on air: the static waiting for its healer in Just Chatting has not stopped.
 */
export function endedClaims<C extends StreamClaim & { claimed_at: string }>(
  claims: readonly C[],
  streams: readonly TwitchStream[],
  now = Date.now(),
  settle = 3 * 60_000,
): C[] {
  const byId = new Map(streams.map((s) => [s.user_id, s]));
  return claims.filter((c) => {
    if (!(now - Date.parse(c.claimed_at) >= settle)) return false;
    const s = byId.get(c.twitch_id);
    return !s || s.type !== "live" || !sameBroadcast(c.broadcast_at, s.started_at);
  });
}

/** A party the streamer has a confirmed seat in, as the asking route reads it. */
export interface SeatedParty {
  id: number;
  starts_at: string;
  is_static: boolean | null;
  ended_at: string | null;
  deleted_at: string | null;
  /** The lead said it will be streamed (v357): the likeliest answer, so asked about first. */
  will_stream?: boolean | null;
}

const HOUR = 3_600_000;

/**
 * Which of a streamer's parties the site asks "is it this one?" about.
 *
 * The owner, 2026-12-17: the question reaches them wherever they are on the
 * site, so it has to guess well which rooms it could be. A static is any
 * evening until it is closed. An ordinary party is the one about to start or
 * under way: from an hour before its start to twelve hours after, which covers
 * a raid night that ran long and leaves out last week's. Statics after the
 * evening's parties; within each, one whose lead said it will be streamed
 * first, then the nearest start. Three at most, because a question with eight
 * answers is a form.
 */
export function partiesToAsk<P extends SeatedParty>(rows: readonly P[], now = Date.now()): P[] {
  const gap = (p: P) => Math.abs(Date.parse(p.starts_at) - now);
  return rows
    .filter((p) => !p.ended_at && !p.deleted_at)
    .filter((p) => {
      if (p.is_static) return true;
      const start = Date.parse(p.starts_at);
      return start <= now + HOUR && start >= now - 12 * HOUR;
    })
    .sort((a, b) => Number(!!a.is_static) - Number(!!b.is_static)
      || Number(!!b.will_stream) - Number(!!a.will_stream)
      || gap(a) - gap(b))
    .slice(0, 3);
}

/**
 * Where to send somebody back to after Twitch, from a value the browser gave.
 *
 * A path on this site and nothing else: "//evil.example" and "/\\evil" are
 * both a different site to a browser, and the round trip through Twitch is
 * exactly where an open redirect would be used.
 */
export function safeNext(raw: string | null | undefined, fallback = "/profile"): string {
  const v = (raw ?? "").trim();
  if (!v.startsWith("/") || v.startsWith("//") || v.includes("\\") || v.length > 200) return fallback;
  if (/[\u0000-\u001f]/.test(v)) return fallback;
  return v;
}

/** The cookie that carries the round trip through Twitch's sign-in (path /api/twitch only). */
export const STATE_COOKIE = "tw_link";

/** A Twitch login as v356 accepts it. */
export const isLogin = (s: string) => /^[a-z0-9_]{1,25}$/.test(s);

/** The channel's page, which a phone hands to the Twitch app. */
export const channelUrl = (login: string) => `https://www.twitch.tv/${encodeURIComponent(login)}`;

/**
 * The embedded player's address.
 *
 * `parent` is this page's own host: Twitch refuses to play anywhere it is not
 * told about, and asking the page rather than a list keeps the preview
 * deployments and a future domain working without a code change.
 */
export function playerUrl(login: string, host: string, muted: boolean): string {
  const q = new URLSearchParams({
    channel: login, parent: host, autoplay: "true", muted: String(muted),
  });
  return `https://player.twitch.tv/?${q}`;
}
