import { after } from "next/server";
import { twitchConfigured } from "@/lib/twitch";
import { publicDb } from "@/lib/twitch-db";
import { readOnAir } from "@/lib/party-onair.server";
import { pokeBoard } from "@/lib/discord/poke.server";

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
 * What is on air is worked out in lib/party-onair.server, which the Discord
 * board reads too. When this read is the one that sees a stream end, the board
 * is told at once, so its LIVE comes down with the room's "ended" line.
 */
const CACHE = { "Cache-Control": "public, max-age=50, s-maxage=60, stale-while-revalidate=60" };
const NOTHING = { on: true, parties: {} };

export async function GET() {
  if (!twitchConfigured()) return Response.json({ on: false, parties: {} }, { headers: CACHE });
  const db = publicDb();
  if (!db) return Response.json(NOTHING, { headers: CACHE });

  const read = await readOnAir(db);
  if (read.state === "off") return Response.json({ on: false, parties: {} }, { headers: CACHE });
  if (read.state === "unsure") {
    // Twitch or the database did not answer: say so briefly, so the next
    // minute asks again.
    return Response.json(NOTHING, { headers: { "Cache-Control": "public, max-age=10, s-maxage=15" } });
  }
  if (read.cleared) after(pokeBoard);
  if (!Object.keys(read.parties).length) return Response.json(NOTHING, { headers: CACHE });
  const { parties, rooms, who } = read;
  return Response.json({ on: true, parties, rooms, who }, { headers: CACHE });
}
