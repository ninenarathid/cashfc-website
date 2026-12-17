import { liveStreams, twitchConfigured } from "@/lib/twitch";
import { publicDb } from "@/lib/twitch-db";
import { liveViews, partyIds, seatKey, type StreamClaim } from "@/lib/party-stream";

export const dynamic = "force-dynamic";

/**
 * Which views the asked-about parties have on air.
 *
 * Public on purpose (his word: everyone who can open the page may watch), and
 * cached at the edge for a minute by its address: a board full of people
 * looking at the same static costs one question to Twitch a minute, not one
 * each. The page sorts the ids so the same set is the same address.
 */
const CACHE = { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=60" };

export async function GET(req: Request) {
  const ids = partyIds(new URL(req.url).searchParams.get("p"));
  if (!twitchConfigured()) return Response.json({ on: false, parties: {} }, { headers: CACHE });
  const db = publicDb();
  if (!ids.length || !db) return Response.json({ on: true, parties: {} }, { headers: CACHE });

  // Before v356 has run the table is missing: an empty answer, not an error.
  const { data: claims } = await db.from("party_streams")
    .select("party_id, character_id, login, broadcast_at").in("party_id", ids);
  if (!claims?.length) return Response.json({ on: true, parties: {} }, { headers: CACHE });

  const { data: seats } = await db.from("party_members")
    .select("party_id, character_id")
    .in("party_id", [...new Set(claims.map((c) => c.party_id as number))])
    .in("character_id", [...new Set(claims.map((c) => c.character_id as number))])
    .not("confirmed_at", "is", null);
  const seated = new Set((seats ?? []).map((s) => seatKey(s.party_id, s.character_id)));

  const streams = await liveStreams(claims.map((c) => c.login as string));
  if (!streams) {
    // Twitch did not answer: say so briefly, so the next minute asks again.
    return Response.json({ on: true, parties: {} },
      { headers: { "Cache-Control": "public, s-maxage=15" } });
  }
  return Response.json(
    { on: true, parties: liveViews(claims as StreamClaim[], streams, seated) },
    { headers: CACHE });
}
