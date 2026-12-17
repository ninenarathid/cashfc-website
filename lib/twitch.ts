/* Server only: it reads TWITCH_CLIENT_SECRET. Never import it from a "use client" file. */
import type { TwitchStream } from "@/lib/party-stream";

/**
 * The few Twitch calls the site makes, server side only.
 *
 * Written out rather than pulled from a library, like lib/discord/api.ts: an
 * app token, Get Streams, and the sign-in that proves a channel is somebody's.
 * Every call returns rather than throws — Twitch being slow is a party page
 * without its streams for a minute, never a party page that fails.
 */

const ID = "https://id.twitch.tv/oauth2";
const API = "https://api.twitch.tv/helix";

const clientId = () => process.env.TWITCH_CLIENT_ID ?? "";
const clientSecret = () => process.env.TWITCH_CLIENT_SECRET ?? "";

/** Whether the owner has made the Twitch app and put its keys in. */
export const twitchConfigured = () => !!clientId() && !!clientSecret();

let app: { token: string; until: number } | null = null;

/** The app's own token (client credentials), kept until shortly before it runs out. */
async function appToken(fresh = false): Promise<string | null> {
  if (!fresh && app && app.until > Date.now()) return app.token;
  try {
    const r = await fetch(`${ID}/token`, {
      method: "POST",
      body: new URLSearchParams({
        client_id: clientId(), client_secret: clientSecret(), grant_type: "client_credentials",
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) return null;
    const j = await r.json() as { access_token?: string; expires_in?: number };
    if (!j.access_token) return null;
    app = { token: j.access_token, until: Date.now() + Math.max(60, (j.expires_in ?? 3600) - 300) * 1000 };
    return app.token;
  } catch {
    return null;
  }
}

/**
 * Which of these channels are live now. A hundred logins a call is Twitch's
 * limit; the pages never ask about that many, so more are simply dropped.
 */
export async function liveStreams(ids: readonly string[]): Promise<TwitchStream[] | null> {
  const uniq = [...new Set(ids)].filter((id) => /^[0-9]{1,20}$/.test(id));
  if (!uniq.length) return [];
  if (!twitchConfigured()) return null;
  // A hundred is Twitch's most for one call; forty parties of an alliance each
  // can be more than that. Ten calls at most, side by side.
  const chunks: string[][] = [];
  for (let i = 0; i < uniq.length && chunks.length < 10; i += 100) chunks.push(uniq.slice(i, i + 100));
  const parts = await Promise.all(chunks.map(streamsOf));
  return parts.some((p) => p === null) ? null : parts.flat() as TwitchStream[];
}

/** One call to Get Streams, for up to a hundred account ids. */
async function streamsOf(ids: string[]): Promise<TwitchStream[] | null> {
  const q = new URLSearchParams({ type: "live", first: "100" });
  for (const id of ids) q.append("user_id", id);
  for (const fresh of [false, true]) {
    const token = await appToken(fresh);
    if (!token) return null;
    try {
      const r = await fetch(`${API}/streams?${q}`, {
        headers: { "Client-Id": clientId(), Authorization: `Bearer ${token}` },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      });
      // A token Twitch has dropped early: once more with a new one.
      if (r.status === 401 && !fresh) continue;
      if (!r.ok) return null;
      const j = await r.json() as { data?: TwitchStream[] };
      return j.data ?? [];
    } catch {
      return null;
    }
  }
  return null;
}

/** Twitch's sign-in page, asking for nothing but who they are. */
export function authorizeUrl(redirectUri: string, state: string): string {
  const q = new URLSearchParams({
    response_type: "code",
    client_id: clientId(),
    redirect_uri: redirectUri,
    scope: "",
    state,
    // Always the account picker: on a shared computer the Twitch account
    // already signed in may not be the member's, and linking it silently
    // would put somebody else's channel on their name.
    force_verify: "true",
  });
  return `${ID}/authorize?${q}`;
}

/**
 * The channel behind a sign-in, and then the sign-in thrown away.
 *
 * The user token is used for exactly one question — who is this — and
 * revoked straight after: the site never acts as anybody on Twitch, so it has
 * no reason to hold anything that could.
 */
export async function channelFromCode(code: string, redirectUri: string): Promise<
  { id: string; login: string; display: string } | null
> {
  try {
    const t = await fetch(`${ID}/token`, {
      method: "POST",
      body: new URLSearchParams({
        client_id: clientId(), client_secret: clientSecret(), code,
        grant_type: "authorization_code", redirect_uri: redirectUri,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!t.ok) return null;
    const { access_token: token } = await t.json() as { access_token?: string };
    if (!token) return null;
    let who: { id: string; login: string; display: string } | null = null;
    try {
      const u = await fetch(`${API}/users`, {
        headers: { "Client-Id": clientId(), Authorization: `Bearer ${token}` },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      });
      if (u.ok) {
        const j = await u.json() as { data?: { id: string; login: string; display_name: string }[] };
        const d = j.data?.[0];
        if (d) who = { id: d.id, login: d.login.toLowerCase(), display: d.display_name || d.login };
      }
    } finally {
      await fetch(`${ID}/revoke`, {
        method: "POST",
        body: new URLSearchParams({ client_id: clientId(), token }),
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      }).catch(() => {});
    }
    return who;
  } catch {
    return null;
  }
}
