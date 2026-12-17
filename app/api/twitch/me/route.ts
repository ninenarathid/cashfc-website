import { liveStreams, twitchConfigured } from "@/lib/twitch";
import { asker, myLink } from "@/lib/twitch-db";
import { isFfxiv, sameBroadcast } from "@/lib/party-stream";

export const dynamic = "force-dynamic";

const PRIVATE = { "Cache-Control": "private, no-store" };

/**
 * The asker's own Twitch, for the line in a room they sit in: linked or not,
 * on air in FFXIV or not, and whether this broadcast is already said to be
 * this party. Theirs alone, so never cached.
 */
export async function GET(req: Request) {
  if (!twitchConfigured()) return Response.json({ on: false }, { headers: PRIVATE });
  const me = await asker();
  if (!me) return Response.json({ on: true, signedIn: false }, { headers: PRIVATE });
  const link = await myLink(me.db, me.id);
  // Before v356 has run there is nothing to link to: say "off", draw nothing.
  if (link === "missing") return Response.json({ on: false }, { headers: PRIVATE });
  if (!link) {
    return Response.json({ on: true, signedIn: true, verified: me.verified, linked: false },
      { headers: PRIVATE });
  }

  const party = Number(new URL(req.url).searchParams.get("party")) || null;
  const [streams, claim] = await Promise.all([
    liveStreams([link.twitch_id]),
    me.db.from("party_streams").select("party_id, broadcast_at").eq("user_id", me.id).maybeSingle(),
  ]);
  const s = streams?.[0];
  const live = s && s.type === "live"
    ? { startedAt: s.started_at, ffxiv: isFfxiv(s), viewers: s.viewer_count, title: s.title.slice(0, 140) }
    : null;
  const c = claim.data as { party_id: number; broadcast_at: string } | null;
  const current = !!(c && live && sameBroadcast(c.broadcast_at, live.startedAt));
  return Response.json({
    on: true, signedIn: true, verified: me.verified, linked: true,
    // Twitch's spelling today where it has just said, the saved one otherwise.
    login: s?.user_login?.toLowerCase() ?? link.login, display: link.display_name, live,
    claim: c ? { party: c.party_id, here: c.party_id === party, current } : null,
  }, { headers: PRIVATE });
}
