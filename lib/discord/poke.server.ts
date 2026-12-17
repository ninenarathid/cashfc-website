/* Server only: it carries the board's shared secret. */

/**
 * Ask the Discord board to redraw now, rather than at its next five-minute tick.
 *
 * For the two moments the database does not poke it about: a stream claimed
 * for a party, and a stream seen to have ended (the owner, 2026-12-17: the
 * board shows who is live). Both are worth seconds, not minutes — somebody in
 * the channel is deciding whether to go and watch.
 *
 * To the production address only, the one the database's own trigger calls:
 * a preview deployment poking the real board would draw it from a branch, and
 * the secret goes nowhere but the site's own route. Never throws; a poke that
 * fails leaves the tick to catch up.
 */
const BOARD = "https://cashfc-website.vercel.app/api/discord/board";

export async function pokeBoard(): Promise<void> {
  const secret = process.env.DISCORD_SYNC_SECRET;
  if (!secret || process.env.VERCEL_ENV !== "production") return;
  try {
    await fetch(BOARD, {
      method: "POST",
      headers: { "x-sync-secret": secret },
      signal: AbortSignal.timeout(25_000),
    });
  } catch {
    // The tick will draw it.
  }
}
