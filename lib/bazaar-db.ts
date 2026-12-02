"use client";

/**
 * The flea market's reads and writes from the browser (v353).
 *
 * Every write is one of the database's functions: a step taken out of turn is
 * refused there, not here. What comes back as an error carries a code
 * ("bazaar:not_now") that lib/bazaar's errorText puts into words.
 */
import { createClient } from "@/lib/supabase/client";
import {
  LISTING_COLUMNS, type Category, type Deal, type Delivery, type Listing, type Trader,
} from "@/lib/bazaar";

export interface Me {
  uid: string;
  verified: boolean;
  judge: boolean;
  name: string | null;
  character: number | null;
}

export interface Payout { promptpay: string; account_name: string; changed_at: string }

export interface DealEvent { id: number; actor: string | null; what: string; detail: string | null; at: string }
export interface DealMessage { id: number; author: string | null; author_name: string; body: string; at: string }
export interface Rating { rater: string; good: boolean; note: string }

type Result<T> = { data: T; error: null } | { data: null; error: { message: string } };

const db = () => {
  const c = createClient();
  if (!c) throw new Error("no database");
  return c;
};

const wrap = async <T>(p: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<Result<T>> => {
  try {
    const { data, error } = await p;
    return error ? { data: null, error } : { data: data as T, error: null };
  } catch (e) {
    return { data: null, error: { message: e instanceof Error ? e.message : String(e) } };
  }
};

/** Who is looking: signed in, a proved character, a judge (admin or Staff). */
export async function whoAmI(): Promise<Me | null> {
  const c = createClient();
  if (!c) return null;
  const { data } = await c.auth.getUser();
  const uid = data.user?.id;
  if (!uid) return null;
  const first = await c.from("profiles")
    .select("character_id, character_verified_at, character_name, is_admin, is_staff").eq("id", uid).maybeSingle();
  const row = (first.error
    ? (await c.from("profiles").select("character_id, character_verified_at, character_name, is_admin").eq("id", uid).maybeSingle()).data
    : first.data) as { character_id: number | null; character_verified_at: string | null; character_name: string | null; is_admin: boolean; is_staff?: boolean } | null;
  return {
    uid,
    verified: !!row?.character_id && !!row?.character_verified_at,
    judge: !!row?.is_admin || !!row?.is_staff,
    name: row?.character_name ?? null,
    character: row?.character_id ?? null,
  };
}

/* ── reading ─────────────────────────────────────────────────────────────── */

export const loadListing = (id: number) =>
  wrap<Listing | null>(db().from("bazaar_listings").select(LISTING_COLUMNS).eq("id", id).maybeSingle());

export const loadMyListings = (uid: string) =>
  wrap<Listing[]>(db().from("bazaar_listings").select(LISTING_COLUMNS).eq("seller", uid)
    .order("created_at", { ascending: false }).limit(60));

export const loadListingsByIds = (ids: number[]) =>
  wrap<Listing[]>(db().from("bazaar_listings").select(LISTING_COLUMNS).in("id", ids.length ? ids : [-1]));

/** My deals, both sides, newest first. */
export const loadMyDeals = (uid: string) =>
  wrap<Deal[]>(db().from("bazaar_deals").select("*").or(`buyer.eq.${uid},seller.eq.${uid}`)
    .order("updated_at", { ascending: false }).limit(100));

export const loadDealsForListing = (listing: number) =>
  wrap<Deal[]>(db().from("bazaar_deals").select("*").eq("listing_id", listing).order("asked_at", { ascending: false }));

export const loadDeal = (id: number) =>
  wrap<Deal | null>(db().from("bazaar_deals").select("*").eq("id", id).maybeSingle());

export const loadEvents = (deal: number) =>
  wrap<DealEvent[]>(db().from("bazaar_events").select("id, actor, what, detail, at").eq("deal_id", deal).order("id"));

export const loadMessages = (deal: number) =>
  wrap<DealMessage[]>(db().from("bazaar_messages").select("id, author, author_name, body, at").eq("deal_id", deal).order("id"));

export const loadMyRatings = (deal: number) =>
  wrap<Rating[]>(db().from("bazaar_ratings").select("rater, good, note").eq("deal_id", deal));

export const loadPayout = (uid: string) =>
  wrap<Payout | null>(db().from("bazaar_payouts").select("promptpay, account_name, changed_at").eq("user_id", uid).maybeSingle());

export async function loadTraders(ids: string[]): Promise<Map<string, Trader>> {
  const out = new Map<string, Trader>();
  const unique = [...new Set(ids)].slice(0, 60);
  if (!unique.length) return out;
  const r = await wrap<Trader[]>(db().rpc("bazaar_people", { p_ids: unique }));
  for (const t of r.data ?? []) out.set(t.user_id, t);
  return out;
}

/** The judges' desk: disputes, hidden listings, bans. RLS gives a judge every row. */
export const loadDisputes = () =>
  wrap<Deal[]>(db().from("bazaar_deals").select("*").eq("status", "disputed").order("updated_at"));
export const loadQuietDeals = () =>
  wrap<Deal[]>(db().from("bazaar_deals").select("*").in("status", ["paid", "confirmed"])
    .lt("updated_at", new Date(Date.now() - 2 * 86400e3).toISOString()).order("updated_at").limit(50));
export const loadHidden = () =>
  wrap<Listing[]>(db().from("bazaar_listings").select(LISTING_COLUMNS).eq("status", "hidden").order("updated_at", { ascending: false }).limit(60));
export const loadReported = () =>
  wrap<Listing[]>(db().from("bazaar_listings").select(LISTING_COLUMNS).gt("reports", 0).eq("status", "open").order("reports", { ascending: false }).limit(60));
export const loadBans = () =>
  wrap<{ user_id: string; reason: string; banned_at: string }[]>(db().from("bazaar_bans").select("user_id, reason, banned_at").order("banned_at", { ascending: false }));

/** A slip is private: a link that lasts an hour, for the two sides and the judges. */
export async function slipUrl(path: string): Promise<string | null> {
  const { data } = await db().storage.from("bazaar-slips").createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}

/* ── files ───────────────────────────────────────────────────────────────── */

export async function upload(bucket: "bazaar" | "bazaar-slips", path: string, blob: Blob): Promise<Result<string>> {
  const { error } = await db().storage.from(bucket).upload(path, blob, {
    contentType: blob.type, upsert: false, cacheControl: "31536000",
  });
  return error ? { data: null, error } : { data: path, error: null };
}

/** A picture taken off a listing: its own folder only, and errors don't matter. */
export async function removePhotos(paths: string[]) {
  if (paths.length) await db().storage.from("bazaar").remove(paths).catch(() => {});
}

/* ── writing: the database's functions ───────────────────────────────────── */

export const savePayout = (promptpay: string, name: string) =>
  wrap<null>(db().rpc("bazaar_payout_save", { p_promptpay: promptpay, p_name: name }));

export interface ListingInput {
  id: number | null;
  title: string;
  category: Category;
  price: number;
  qty: number;
  details: string;
  delivery: Delivery[];
  eventAt: string | null;
  faceValue: number | null;
  photos: string[];
  og: string | null;
  masked: boolean;
}

export const saveListing = (l: ListingInput) =>
  wrap<number>(db().rpc("bazaar_listing_save", {
    p_id: l.id, p_title: l.title, p_category: l.category, p_price: l.price, p_qty: l.qty,
    p_details: l.details, p_delivery: l.delivery, p_event_at: l.eventAt, p_face_value: l.faceValue,
    p_photos: l.photos, p_og: l.og, p_masked: l.masked,
  }));

export const closeListing = (id: number) => wrap<null>(db().rpc("bazaar_listing_close", { p_id: id }));
export const report = (id: number, reason: string) => wrap<null>(db().rpc("bazaar_report", { p_listing: id, p_reason: reason }));
export const ask = (listing: number, qty: number, note: string) =>
  wrap<number>(db().rpc("bazaar_ask", { p_listing: listing, p_qty: qty, p_note: note }));
export type Step = "accept" | "decline" | "cancel" | "confirm" | "sent" | "received" | "dispute";
export const step = (deal: number, s: Step, text: string | null = null) =>
  wrap<string>(db().rpc("bazaar_step", { p_deal: deal, p_step: s, p_text: text }));
export const sendSlip = (deal: number, path: string, ref: string | null) =>
  wrap<"ok" | "dup" | "lapsed">(db().rpc("bazaar_slip", { p_deal: deal, p_path: path, p_ref: ref }));
export const say = (deal: number, body: string) => wrap<number>(db().rpc("bazaar_say", { p_deal: deal, p_body: body }));
export const rate = (deal: number, good: boolean, note: string) =>
  wrap<null>(db().rpc("bazaar_rate", { p_deal: deal, p_good: good, p_note: note }));
export const settle = (deal: number, outcome: "done" | "refund" | "resume", note: string) =>
  wrap<null>(db().rpc("bazaar_settle", { p_deal: deal, p_outcome: outcome, p_note: note }));
export const hide = (listing: number, on: boolean, reason: string) =>
  wrap<null>(db().rpc("bazaar_hide", { p_listing: listing, p_hide: on, p_reason: reason }));
export const ban = (user: string, on: boolean, reason: string) =>
  wrap<null>(db().rpc("bazaar_ban", { p_user: user, p_ban: on, p_reason: reason }));
