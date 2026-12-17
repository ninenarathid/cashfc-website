/* Server only: it clears claims with the service key. */
import type { SupabaseClient } from "@supabase/supabase-js";
import { liveStreams } from "@/lib/twitch";
import { serviceDb } from "@/lib/twitch-db";
import { endedClaims, liveViews, seatKey, type LiveView, type StreamClaim } from "@/lib/party-stream";

/**
 * Which parties have somebody on air, worked out once for everything that asks.
 *
 * The site's own answer (/api/twitch/live) and the Discord board (the owner,
 * 2026-12-17: "show which party has a live in Discord too") read the same
 * claims, ask Twitch the same question and keep to the same rules, so they can
 * never disagree about a room. Two copies of this would be how the board goes
 * on saying LIVE about a stream the site has already seen end.
 *
 * It is also where a stream is seen to have stopped (v357): a claim whose
 * broadcast Twitch no longer has on air is cleared, and clearing it writes
 * "ended" into that room's chat. Whoever asks first after it stops — the tab's
 * dot on any page, or the board's five-minute tick when nobody is on the site
 * — is the one that finds out.
 */
export type OnAirRead =
  /** No claims table yet (before v356): there is no live on this site. */
  | { state: "off" }
  /** A read or Twitch failed: say nothing for now and ask again soon. */
  | { state: "unsure" }
  | {
      state: "ok";
      /** Party id → its views, seated members on the same broadcast only. */
      parties: Record<number, LiveView[]>;
      /** Party id → which fight, for pages that are not the room. */
      rooms: Record<string, string>;
      /** Character id → their name and job in that party. */
      who: Record<string, { name: string; job: string | null }>;
      /** How many claims this read found over and cleared. */
      cleared: number;
    };

type Row = StreamClaim & { user_id: string; claimed_at: string };

export async function readOnAir(db: SupabaseClient, now = Date.now()): Promise<OnAirRead> {
  // Every claim there is: one a streaming member at most, so a few dozen.
  const { data: rows, error: unread } = await db.from("party_streams")
    .select("user_id, party_id, character_id, twitch_id, broadcast_at, claimed_at")
    .order("broadcast_at", { ascending: false }).limit(500);
  if (unread) {
    // Only a missing table (before v356) is "off": the pages stop asking for
    // the rest of their life on that. Anything else — a timeout, a hiccup —
    // is nothing on air for a few seconds, and the next minute asks again.
    return unread.code === "42P01" || unread.code === "PGRST205"
      ? { state: "off" } : { state: "unsure" };
  }
  const empty = { state: "ok" as const, parties: {}, rooms: {}, who: {}, cleared: 0 };
  if (!rows?.length) return empty;

  // Twitch ends a broadcast at 48 hours: a claim about one that started
  // before that is over, whether or not anybody was here to see it stop.
  const since = now - 2 * 86_400_000;
  const all = (rows as Row[]).filter((c) => Date.parse(c.broadcast_at) >= since);
  const stale = (rows as Row[]).filter((c) => !(Date.parse(c.broadcast_at) >= since));
  // Only the row exactly as it was read. A claim made again while Twitch was
  // being asked — another room, or the same broadcast said again — has a new
  // claimed_at, and is not the one this run saw end.
  const clear = (over: readonly Row[]) => {
    const admin = over.length ? serviceDb() : null;
    return admin ? Promise.all(over.map((c) => admin.from("party_streams").delete()
      .eq("user_id", c.user_id).eq("party_id", c.party_id)
      .eq("broadcast_at", c.broadcast_at).eq("claimed_at", c.claimed_at))) : null;
  };
  // Before Twitch is asked, which they do not need and which may not answer.
  await clear(stale);
  // Every claimed channel, the closed rooms' too: one of them stopping is
  // still the end of that room's stream.
  const streams = all.length ? await liveStreams([...new Set(all.map((c) => c.twitch_id))]) : [];
  if (!streams) return { state: "unsure" };
  const over = endedClaims(all, streams, now);
  await clear(over);
  const cleared = stale.length + over.length;
  const gone = new Set(over.map((c) => c.user_id));

  // Only parties still up: one taken down or closed is not a room to watch.
  const { data: open } = await db.from("party_posts").select("id, content_key")
    .in("id", [...new Set(rows.map((c) => c.party_id as number))])
    .is("deleted_at", null).is("ended_at", null);
  const up = new Set((open ?? []).map((p) => p.id as number));
  const claims = all.filter((c) => up.has(c.party_id) && !gone.has(c.user_id));
  if (!claims.length) return { ...empty, cleared };

  const { data: seats } = await db.from("party_members")
    .select("party_id, character_id, name, job")
    .in("party_id", [...new Set(claims.map((c) => c.party_id as number))])
    .in("character_id", [...new Set(claims.map((c) => c.character_id as number))])
    .not("confirmed_at", "is", null);
  const seated = new Set((seats ?? []).map((s) => seatKey(s.party_id, s.character_id)));

  const parties = liveViews(claims, streams, seated, now);

  const fight = new Map((open ?? []).map((p) => [p.id as number, p.content_key as string]));
  const rooms: Record<string, string> = {};
  const who: Record<string, { name: string; job: string | null }> = {};
  for (const id of Object.keys(parties)) rooms[id] = fight.get(Number(id)) ?? "";
  for (const s of seats ?? []) {
    if (parties[s.party_id]?.some((v) => v.characterId === s.character_id)) {
      who[s.character_id] = { name: String(s.name ?? ""), job: (s.job as string | null) ?? null };
    }
  }
  return { state: "ok", parties, rooms, who, cleared };
}
