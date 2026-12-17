-- v357 — a party says it will be live
--
-- Run this once in the Supabase SQL editor, after v356. Running it again is safe.
--
-- The owner, 2026-12-17: whoever puts a party up can tick "this party will be
-- streamed", so everybody else sees on the board, before anybody is on air,
-- that there will be a stream to watch when it starts ("ถ้าตี้นี้ถึงเวลาเล่นจะ
-- มี live ให้ดูนะ"). Once somebody in it is actually live (v356) the board's
-- red LIVE mark takes over.
--
-- One column on party_posts. It is a promise about a listing, written by
-- whoever may already edit the listing: the lead or an admin, through v39's
-- party_posts policies and v85's verified-character trio. Nothing new is
-- granted, as with v332's cover. The page asks for the column and does without
-- it until this has run (lib/party-db.ts, knowsStream), so the code can go
-- out first.

alter table public.party_posts
  add column if not exists will_stream boolean not null default false;

notify pgrst, 'reload schema';

-- What it should say afterwards
--
--   select column_name, data_type, column_default, is_nullable
--     from information_schema.columns
--    where table_schema = 'public' and table_name = 'party_posts'
--      and column_name = 'will_stream';
--   -> will_stream | boolean | false | NO
--
--   select count(*) filter (where will_stream) as streamed, count(*) as parties
--     from public.party_posts;
--   -> 0 | (every party there is)
