import { liveStreams, twitchConfigured } from "@/lib/twitch";
import { publicDb } from "@/lib/twitch-db";
import { liveViews, seatKey, type StreamClaim } from "@/lib/party-stream";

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
 */
const CACHE = { "Cache-Control": "public, max-age=50, s-maxage=60, stale-while-revalidate=60" };
const NOTHING = { on: true, parties: {} };

export async function GET() {
  if (!twitchConfigured()) return Response.json({ on: false, parties: {} }, { headers: CACHE });
  const db = publicDb();
  if (!db) return Response.json(NOTHING, { headers: CACHE });

  const since = new Date(Date.now() - 2 * 86_400_000).toISOString();
  const { data: rows, error: unread } = await db.from("party_streams")
    .select("party_id, character_id, twitch_id, broadcast_at")
    .gte("broadcast_at", since).limit(500);
  // Before v356 has run the table is missing: the same as no Twitch app at all.
  if (unread) return Response.json({ on: false, parties: {} }, { headers: CACHE });
  if (!rows?.length) return Response.json(NOTHING, { headers: CACHE });

  // Only parties still up: one taken down or closed is not a room to watch.
  const { data: open } = await db.from("party_posts").select("id, content_key")
    .in("id", [...new Set(rows.map((c) => c.party_id as number))])
    .is("deleted_at", null).is("ended_at", null);
  const up = new Set((open ?? []).map((p) => p.id as number));
  const claims = rows.filter((c) => up.has(c.party_id as number));
  if (!claims.length) return Response.json(NOTHING, { headers: CACHE });

  const { data: seats } = await db.from("party_members")
    .select("party_id, character_id, name, job")
    .in("party_id", [...new Set(claims.map((c) => c.party_id as number))])
    .in("character_id", [...new Set(claims.map((c) => c.character_id as number))])
    .not("confirmed_at", "is", null);
  const seated = new Set((seats ?? []).map((s) => seatKey(s.party_id, s.character_id)));

  const streams = await liveStreams(claims.map((c) => c.twitch_id as string));
  if (!streams) {
    // Twitch did not answer: say so briefly, so the next minute asks again.
    return Response.json(NOTHING,
      { headers: { "Cache-Control": "public, max-age=10, s-maxage=15" } });
  }
  const parties = liveViews(claims as StreamClaim[], streams, seated);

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
