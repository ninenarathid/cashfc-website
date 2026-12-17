import { cookies } from "next/headers";
import { channelFromCode, twitchConfigured } from "@/lib/twitch";
import { asker, serviceDb } from "@/lib/twitch-db";
import { STATE_COOKIE, isLogin, safeNext } from "@/lib/party-stream";

export const dynamic = "force-dynamic";

/**
 * Back from Twitch: check it is the same round trip and the same account,
 * read which channel signed in, and write the link with the service key —
 * the only way into twitch_links (v356). Every outcome goes back to the page
 * the button was on, with one word for it to say.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const jar = await cookies();
  const raw = jar.get(STATE_COOKIE)?.value;
  jar.delete({ name: STATE_COOKIE, path: "/api/twitch" });

  let saved: { state?: string; user?: string; next?: string } = {};
  try { saved = raw ? JSON.parse(raw) : {}; } catch { saved = {}; }
  const next = safeNext(saved.next);
  const back = (word: string) => Response.redirect(new URL(`${next}${next.includes("?") ? "&" : "?"}twitch=${word}`, url.origin), 303);

  if (!twitchConfigured()) return back("off");
  // Pressed "cancel" on Twitch's page.
  if (url.searchParams.get("error")) return back("cancelled");
  const state = url.searchParams.get("state");
  const code = url.searchParams.get("code");
  if (!state || !code || !saved.state || state !== saved.state) return back("expired");

  const me = await asker();
  if (!me || me.id !== saved.user) return back("signin");
  if (!me.verified) return back("unverified");

  const who = await channelFromCode(code, `${url.origin}/api/twitch/callback`);
  if (!who || !isLogin(who.login) || !/^[0-9]{1,20}$/.test(who.id)) return back("failed");

  const db = serviceDb();
  if (!db) return back("failed");
  const { error } = await db.from("twitch_links").upsert({
    user_id: me.id, twitch_id: who.id, login: who.login,
    display_name: who.display.slice(0, 50), linked_at: new Date().toISOString(),
  }, { onConflict: "user_id" });
  // The channel is already somebody else's on this site.
  if (error?.code === "23505") return back("taken");
  if (error) return back("failed");
  // A new channel on the same account: an old claim was about the old one.
  await db.from("party_streams").delete().eq("user_id", me.id).neq("twitch_id", who.id);
  return back("linked");
}
