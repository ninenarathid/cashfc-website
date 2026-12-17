import { cookies } from "next/headers";
import { authorizeUrl, twitchConfigured } from "@/lib/twitch";
import { asker } from "@/lib/twitch-db";
import { STATE_COOKIE, safeNext } from "@/lib/party-stream";

export const dynamic = "force-dynamic";

/**
 * "Link Twitch": off to Twitch's own sign-in, and back to where it was pressed.
 *
 * The state is random, kept in a short-lived cookie only this path can read,
 * and tied to the account that pressed the button — the callback refuses a
 * state that comes back to somebody else's session, which is what stops a
 * link made on one account landing on another.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const next = safeNext(url.searchParams.get("next"));
  const back = (word: string) => Response.redirect(new URL(`${next}${next.includes("?") ? "&" : "?"}twitch=${word}`, url.origin), 303);
  if (!twitchConfigured()) return back("off");

  const me = await asker();
  if (!me) return back("signin");
  // Nobody without a proved character writes anything here (v85, v356).
  if (!me.verified) return back("unverified");

  const state = crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");
  (await cookies()).set(STATE_COOKIE, JSON.stringify({ state, user: me.id, next }), {
    httpOnly: true, secure: url.protocol === "https:", sameSite: "lax",
    path: "/api/twitch", maxAge: 600,
  });
  return Response.redirect(authorizeUrl(`${url.origin}/api/twitch/callback`, state), 303);
}
