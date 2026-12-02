/**
 * The flea market's reads on the server (v353), and the slip sweep.
 *
 * Read with the anon key and no cookies: the listings are public, a shared
 * link has to open for a crawler with no session, and a page that never reads
 * the session can be cached for everybody.
 */
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabaseConfigured } from "@/lib/supabase/config";
import { LISTING_COLUMNS, type Listing, type Trader } from "@/lib/bazaar";

const anon = () => supabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;

/** What the board shows: open listings, and the last month's closed ones beneath. */
export async function boardListings(): Promise<{ listings: Listing[]; traders: Record<string, Trader> } | null> {
  const db = anon();
  if (!db) return null;
  const since = new Date(Date.now() - 14 * 86400e3).toISOString();
  const { data, error } = await db.from("bazaar_listings").select(LISTING_COLUMNS)
    .or(`status.eq.open,updated_at.gt.${since}`)
    .order("created_at", { ascending: false }).limit(200);
  // A database without v353 has no such table: the board says it is not open yet.
  if (error || !data) return null;
  const listings = data as unknown as Listing[];
  return { listings, traders: await traders(listings.map((l) => l.seller)) };
}

export async function oneListing(id: number): Promise<{ listing: Listing; trader: Trader | null } | null> {
  const db = anon();
  if (!db || !Number.isSafeInteger(id) || id <= 0) return null;
  const { data } = await db.from("bazaar_listings").select(LISTING_COLUMNS).eq("id", id).maybeSingle();
  if (!data) return null;
  const listing = data as unknown as Listing;
  const t = await traders([listing.seller]);
  return { listing, trader: t[listing.seller] ?? null };
}

async function traders(ids: string[]): Promise<Record<string, Trader>> {
  const db = anon();
  const unique = [...new Set(ids)].slice(0, 60);
  if (!db || !unique.length) return {};
  const { data } = await db.rpc("bazaar_people", { p_ids: unique });
  return Object.fromEntries(((data ?? []) as Trader[]).map((t) => [t.user_id, t]));
}

/* ── slips ninety days after their deal closed ───────────────────────────── */

let lastSweep = 0;

/**
 * Deletes the slips that are due, with the service key: files go through the
 * Storage API, not SQL. Called after the board is drawn, at most once an hour
 * per server, and it believes nothing a visitor said: the database picks the
 * slips. With no service key here it does nothing.
 */
export async function sweepSlips(): Promise<void> {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key || !SUPABASE_URL || Date.now() - lastSweep < 3600e3) return;
  lastSweep = Date.now();
  try {
    const db = createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await db.rpc("bazaar_slips_due", { p_limit: 100 });
    if (error || !data?.length) return;
    const due = data as { id: number; slip_path: string }[];
    const { error: rmError } = await db.storage.from("bazaar-slips").remove(due.map((d) => d.slip_path));
    if (rmError) { console.warn("bazaar: slips not removed —", rmError.message); return; }
    await db.rpc("bazaar_slips_gone", { p_ids: [...new Set(due.map((d) => d.id))] });
  } catch (e) {
    console.warn("bazaar: slip sweep failed —", e instanceof Error ? e.message : e);
  }
}
