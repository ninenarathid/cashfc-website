import { liveStreams, twitchConfigured } from "@/lib/twitch";
import { publicDb, serviceDb } from "@/lib/twitch-db";
import { endedClaims, liveViews, seatKey, type StreamClaim } from "@/lib/party-stream";

export const dynamic = "force-dynamic";

/**
 * Every party with somebody on air, and their views.
 *
 * Public on purpose (his word: everyone who can open the page may watch), and
 * one address for the whole site: the red dot on the Party finder tab asks it
 * from every page and the board from its own, so they share one cached copy at
 * the edge and in the browser. The site was over Vercel's CDN allowance once
 * (hosting note, 2026-09), so a minute's copy is what everybody gets; only the
 * streamer who has just said "this one" asks past it (?fresh=).
 *
 * Asked of the claims rather than of the board's parties: they are the only
 * parties that could be on air, there is one row a streaming member at most,
 * and a broadcast older than two days is past what Twitch lets one run.
 *
 * And it is where a stream is seen to have stopped (v357): a claim whose
 * broadcast Twitch no longer has on air is cleared, and clearing it writes
 * "ended" into that room's chat. Nothing tells the site the moment a stream
 * stops; the next time anybody on the site asks — the tab's dot asks from
 * every page — is the moment it finds out, within a minute or two.
 */
const CACHE = { "Cache-Control": "public, max-age=50, s-maxage=60, stale-while-revalidate=60" };
const NOTHING = { on: true, parties: {} };

export async function GET() {
  if (!twitchConfigured()) return Response.json({ on: false, parties: {} }, { headers: CACHE });
  const db = publicDb();
  if (!db) return Response.json(NOTHING, { headers: CACHE });

  // Every claim there is: one a streaming member at most, so a few dozen.
  const { data: rows, error: unread } = await db.from("party_streams")
    .select("user_id, party_id, character_id, twitch_id, broadcast_at, claimed_at")
    .order("broadcast_at", { ascending: false }).limit(500);
  if (unread) {
    // Only a missing table (before v356) is "off": the pages stop asking for
    // the rest of their life on that. Anything else — a timeout, a hiccup —
    // is nothing on air for a few seconds, and the next minute asks again.
    const missing = unread.code === "42P01" || unread.code === "PGRST205";
    return missing
      ? Response.json({ on: false, parties: {} }, { headers: CACHE })
      : Response.json(NOTHING, { headers: { "Cache-Control": "public, max-age=10, s-maxage=15" } });
  }
  if (!rows?.length) return Response.json(NOTHING, { headers: CACHE });
  type Row = StreamClaim & { user_id: string; claimed_at: string };
  // Twitch ends a broadcast at 48 hours: a claim about one that started
  // before that is over, whether or not anybody was here to see it stop.
  const since = Date.now() - 2 * 86_400_000;
  const all = (rows as Row[]).filter((c) => Date.parse(c.broadcast_at) >= since);
  const stale = (rows as Row[]).filter((c) => !(Date.parse(c.broadcast_at) >= since));
  // Exactly as read, as below; and before Twitch is asked, which they do not
  // need and which may not answer.
  const clear = (over: readonly Row[]) => {
    const admin = over.length ? serviceDb() : null;
    return admin ? Promise.all(over.map((c) => admin.from("party_streams").delete()
      .eq("user_id", c.user_id).eq("party_id", c.party_id)
      .eq("broadcast_at", c.broadcast_at).eq("claimed_at", c.claimed_at))) : null;
  };
  await clear(stale);
  // Every claimed channel, the closed rooms' too: one of them stopping is
  // still the end of that room's stream.
  const streams = all.length ? await liveStreams([...new Set(all.map((c) => c.twitch_id))]) : [];
  if (!streams) {
    // Twitch did not answer: say so briefly, so the next minute asks again.
    return Response.json(NOTHING,
      { headers: { "Cache-Control": "public, max-age=10, s-maxage=15" } });
  }
  // Only the row exactly as it was read. A claim made again while Twitch was
  // being asked — another room, or the same broadcast said again — has a new
  // claimed_at, and is not the one this run saw end.
  const over = endedClaims(all, streams);
  await clear(over);
  const gone = new Set(over.map((c) => c.user_id));

  // Only parties still up: one taken down or closed is not a room to watch.
  const { data: open } = await db.from("party_posts").select("id, content_key")
    .in("id", [...new Set(rows.map((c) => c.party_id as number))])
    .is("deleted_at", null).is("ended_at", null);
  const up = new Set((open ?? []).map((p) => p.id as number));
  const claims = all.filter((c) => up.has(c.party_id) && !gone.has(c.user_id));
  if (!claims.length) return Response.json(NOTHING, { headers: CACHE });

  const { data: seats } = await db.from("party_members")
    .select("party_id, character_id, name, job")
    .in("party_id", [...new Set(claims.map((c) => c.party_id as number))])
    .in("character_id", [...new Set(claims.map((c) => c.character_id as number))])
    .not("confirmed_at", "is", null);
  const seated = new Set((seats ?? []).map((s) => seatKey(s.party_id, s.character_id)));

  const parties = liveViews(claims, streams, seated);

  // Which fight each room is, and who is in the picture, for the pages that
  // are not the room: the guide for that fight shows its streams by name.
  const fight = new Map((open ?? []).map((p) => [p.id as number, p.content_key as string]));
  const rooms: Record<string, string> = {};
  const who: Record<string, { name: string; job: string | null }> = {};
  for (const id of Object.keys(parties)) rooms[id] = fight.get(Number(id)) ?? "";
  for (const s of seats ?? []) {
    if (parties[s.party_id]?.some((v) => v.characterId === s.character_id)) {
      who[s.character_id] = { name: String(s.name ?? ""), job: (s.job as string | null) ?? null };
    }
  }
  return Response.json({ on: true, parties, rooms, who }, { headers: CACHE });
}
