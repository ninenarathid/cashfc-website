import { liveStreams, twitchConfigured } from "@/lib/twitch";
import { asker, myLink } from "@/lib/twitch-db";
import { isFfxiv, partiesToAsk, sameBroadcast, type SeatedParty } from "@/lib/party-stream";
import { partyContent } from "@/lib/party-seeds";

export const dynamic = "force-dynamic";

const PRIVATE = { "Cache-Control": "private, no-store" };

/**
 * The asker's own Twitch, for the line in a room they sit in: linked or not,
 * on air in FFXIV or not, and whether this broadcast is already said to be
 * this party. Theirs alone, so never cached.
 *
 * With ?ask=1, from the question that follows a streamer around the site (his
 * word, 2026-12-17: they should see it wherever they are): also which of their
 * parties it could be, named, while they are on air in FFXIV and have not yet
 * said which.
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

  const params = new URL(req.url).searchParams;
  const party = Number(params.get("party")) || null;
  const [streams, claim] = await Promise.all([
    liveStreams([link.twitch_id]),
    me.db.from("party_streams").select("party_id, broadcast_at").eq("user_id", me.id).maybeSingle(),
  ]);
  const s = streams?.[0];
  const live = s && s.type === "live"
    ? { startedAt: s.started_at, ffxiv: isFfxiv(s), viewers: s.viewer_count, title: s.title.slice(0, 140) }
    : null;
  const c = claim.data as { party_id: number; broadcast_at: string } | null;
  // This broadcast, and a room they still sit in that is still up: a claim on a
  // party they have left, or one that has closed, must not keep the question
  // about the party they are actually playing from being asked.
  const current = !!(c && live && sameBroadcast(c.broadcast_at, live.startedAt))
    && await stillThere(me.db, c!.party_id, me.characterId);

  let ask: { id: number; name: string; isStatic: boolean }[] | undefined;
  if (params.get("ask") === "1" && live?.ffxiv && !current && me.verified && me.characterId) {
    ask = await askAbout(me.db, me.characterId);
  }

  return Response.json({
    on: true, signedIn: true, verified: me.verified, linked: true,
    // Twitch's spelling today where it has just said, the saved one otherwise.
    login: s?.user_login?.toLowerCase() ?? link.login, display: link.display_name, live,
    claim: c ? { party: c.party_id, here: c.party_id === party, current } : null,
    ...(ask ? { ask } : {}),
  }, { headers: PRIVATE });
}

/** Whether the party is up and the character still has a confirmed seat in it. */
async function stillThere(
  db: NonNullable<Awaited<ReturnType<typeof asker>>>["db"], party: number, characterId: number | null,
): Promise<boolean> {
  if (!characterId) return false;
  const [{ data: post }, { data: seat }] = await Promise.all([
    db.from("party_posts").select("id").eq("id", party)
      .is("deleted_at", null).is("ended_at", null).maybeSingle(),
    db.from("party_members").select("id").eq("party_id", party).eq("character_id", characterId)
      .not("confirmed_at", "is", null).limit(1).maybeSingle(),
  ]);
  return !!post && !!seat;
}

/** The parties this character has a confirmed seat in that it could be, by the duty's name. */
async function askAbout(
  db: NonNullable<Awaited<ReturnType<typeof asker>>>["db"], characterId: number,
): Promise<{ id: number; name: string; isStatic: boolean }[]> {
  // Only seats in parties still up, newest first: a long-standing member has
  // hundreds of seats in evenings long gone, and they must not fill the window
  // before tonight's is reached.
  const { data: seats } = await db.from("party_members")
    .select("party_id, party_posts!inner(id)").eq("character_id", characterId)
    .not("confirmed_at", "is", null)
    .is("party_posts.deleted_at", null).is("party_posts.ended_at", null)
    .order("party_id", { ascending: false }).limit(200);
  const ids = [...new Set((seats ?? []).map((r) => r.party_id as number))];
  if (!ids.length) return [];
  const cols = "id, content_key, starts_at, is_static, ended_at, deleted_at";
  const read = (c: string) => db.from("party_posts").select(c)
    .in("id", ids).is("deleted_at", null).is("ended_at", null);
  // will_stream is v357's: without it, every party is simply not promised.
  let { data: posts, error } = await read(`${cols}, will_stream`);
  if (error) ({ data: posts } = await read(cols));
  const picked = partiesToAsk((posts ?? []) as unknown as (SeatedParty & { content_key: string })[]);
  if (!picked.length) return [];
  const byKey = new Map(partyContent().map((d) => [d.key, d]));
  return picked.map((p) => {
    const d = byKey.get(p.content_key);
    const title = d?.duty ?? d?.name ?? p.content_key;
    // FRU or M12S beside the name helps; a patch number ("7.1") does not.
    const badge = d?.badge && d.badge !== title && !/^\d/.test(d.badge) ? d.badge : null;
    return { id: p.id, name: badge ? `${title} (${badge})` : title, isStatic: !!p.is_static };
  });
}
