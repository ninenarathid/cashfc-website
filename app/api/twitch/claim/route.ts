import { after } from "next/server";
import { liveStreams, twitchConfigured } from "@/lib/twitch";
import { asker, myLink, serviceDb } from "@/lib/twitch-db";
import { isFfxiv, sameBroadcast } from "@/lib/party-stream";
import { pokeBoard } from "@/lib/discord/poke.server";

export const dynamic = "force-dynamic";

/**
 * "Yes, my stream is this party."
 *
 * Only here, never from the browser straight to the database: the broadcast
 * it is about has to be Twitch's word, asked this second, and v356 lets only
 * the service role make the claim. The seat itself is checked again inside
 * party_stream_claim, so this route deciding wrongly cannot seat a stream.
 */
export async function POST(req: Request) {
  // A form on another site cannot carry the session cookie here (it is Lax),
  // and a script cannot send this header from somewhere else.
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== new URL(req.url).host) {
    return Response.json({ error: "origin" }, { status: 403 });
  }
  if (!twitchConfigured()) return Response.json({ error: "off" }, { status: 503 });

  const body = await req.json().catch(() => null) as { party?: unknown; startedAt?: unknown } | null;
  const party = Number(body?.party);
  if (!Number.isSafeInteger(party) || party <= 0) return Response.json({ error: "party" }, { status: 400 });
  // The broadcast the member was shown and said yes to. A restart since then
  // is a new broadcast, and a new question: the yes was not about it.
  const asked = typeof body?.startedAt === "string" ? body.startedAt : "";
  if (!asked) return Response.json({ error: "party" }, { status: 400 });

  const me = await asker();
  if (!me) return Response.json({ error: "signin" }, { status: 401 });
  if (!me.verified) return Response.json({ error: "unverified" }, { status: 403 });
  const link = await myLink(me.db, me.id);
  if (link === "missing") return Response.json({ error: "off" }, { status: 503 });
  if (!link) return Response.json({ error: "unlinked" }, { status: 409 });

  const streams = await liveStreams([link.twitch_id]);
  if (!streams) return Response.json({ error: "twitch" }, { status: 502 });
  const s = streams[0];
  if (!s || s.type !== "live") return Response.json({ error: "offline" }, { status: 409 });
  if (!isFfxiv(s)) return Response.json({ error: "game" }, { status: 409 });
  if (!sameBroadcast(asked, s.started_at)) return Response.json({ error: "changed" }, { status: 409 });

  const db = serviceDb();
  if (!db) return Response.json({ error: "server" }, { status: 500 });
  const { data, error } = await db.rpc("party_stream_claim", {
    p_user: me.id, p_party: party, p_broadcast: s.started_at,
  });
  if (error) return Response.json({ error: "db" }, { status: 500 });
  // The Discord board shows who is live (2026-12-17): redrawn now rather than
  // at its next tick, so the channel hears of it while the pull is still on.
  if (data === "live") after(pokeBoard);
  return data === "live"
    ? Response.json({ ok: true })
    : Response.json({ error: String(data) }, { status: 409 });
}
