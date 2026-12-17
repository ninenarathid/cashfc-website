/* Server only: it holds the service key. Never import it from a "use client" file. */
import { createClient as createPlain, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import { createClient as createSession } from "@/lib/supabase/server";

const bare = { auth: { persistSession: false, autoRefreshToken: false } };

/** The service role, for the two writes only the server may make (v356). */
export function serviceDb(): SupabaseClient | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return key && SUPABASE_URL ? createPlain(SUPABASE_URL, key, bare) : null;
}

/** Anon, without anybody's cookies: what any visitor may read, and cacheable as such. */
export function publicDb(): SupabaseClient | null {
  return SUPABASE_URL && SUPABASE_ANON_KEY ? createPlain(SUPABASE_URL, SUPABASE_ANON_KEY, bare) : null;
}

/**
 * Who is asking, from their session cookie, with their verified character.
 * getUser rather than getSession: the cookie is the browser's to forge, the
 * answer from Supabase Auth is not.
 */
export async function asker(): Promise<{
  db: SupabaseClient; id: string; characterId: number | null; verified: boolean;
} | null> {
  const db = await createSession();
  if (!db) return null;
  const { data } = await db.auth.getUser();
  if (!data.user) return null;
  const { data: p } = await db.from("profiles")
    .select("character_id, character_verified_at").eq("id", data.user.id).maybeSingle();
  return {
    db, id: data.user.id,
    characterId: (p?.character_id as number | null) ?? null,
    verified: !!p?.character_verified_at,
  };
}

export interface TwitchLinkRow { twitch_id: string; login: string; display_name: string }

/**
 * The member's own Twitch link: the row, null for none, or "missing" when the
 * table could not be read — before v356 has run, which must not read as
 * "not linked yet" and draw a button whose other end cannot save anything.
 */
export async function myLink(db: SupabaseClient, userId: string): Promise<TwitchLinkRow | null | "missing"> {
  const { data, error } = await db.from("twitch_links")
    .select("twitch_id, login, display_name").eq("user_id", userId).maybeSingle();
  if (error) return "missing";
  return (data as TwitchLinkRow | null) ?? null;
}
