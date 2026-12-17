-- v357 — a party says it will be live, and its chat says when it is
--
-- Run this once in the Supabase SQL editor, after v356. Running it again is safe.
--
-- Two things the owner asked for on 2026-12-17, both about the streams v356
-- put in the party rooms.
--
-- 1. Whoever puts a party up can tick "this party will be streamed", so
--    everybody else sees on the board, before anybody is on air,
--    that there will be a stream to watch when it starts ("ถ้าตี้นี้ถึงเวลาเล่นจะ
--    มี live ให้ดูนะ"). Once somebody in it is actually live (v356) the board's
--    red LIVE mark takes over.
--
--    One column on party_posts. It is a promise about a listing, written by
--    whoever may already edit the listing: the lead or an admin, through v39's
--    party_posts policies and v85's verified-character trio. Nothing new is
--    granted, as with v332's cover. The page asks for the column and does
--    without it until this has run (lib/party-db.ts, knowsStream), so the code
--    can go out first.
--
-- 2. "ถ้ามีใครเปิด หรือ ปิด live ช่วยมีแจ้งเตือนในแชท party นั้นด้วย พร้อม ดูได้
--    ทันที โดยไม่ต้อง reload page": a line in the room's chat when one of its
--    members goes on air there and when they come off, and the stream on the
--    screen of everybody in the room without a reload.
--
--    A table of its own, party_stream_log, not a message in party_comments.
--    A member writes party_comments straight from the browser, so a "Mira is
--    live" there could be typed by anybody about anybody; this table is
--    written by the database alone, from party_streams, whose only way in is
--    the server's claim after Twitch has said the stream is live (v356). Its
--    rows are drawn into the chat by the page, in the reader's language.
--
--    on   a claim is made (or moved to this room, or made about a new broadcast)
--    off  the claim goes: the member or the lead took it down, the member
--         unlinked Twitch, or the site saw the broadcast had stopped (the
--         live route clears it, app/api/twitch/live)
--
--    And a write to it sends the party board's hint (v272's rt_hint), the
--    nudge every open board already listens for, so the line and the player
--    reach the room's readers within a second of the claim.

alter table public.party_posts
  add column if not exists will_stream boolean not null default false;


create table if not exists public.party_stream_log (
  id           bigint generated always as identity primary key,
  party_id     bigint not null references public.party_posts(id) on delete cascade,
  character_id bigint not null,
  -- The seat's name when it happened: they may have left the party since.
  name         text not null default '' check (char_length(name) <= 80),
  -- Twitch's started_at for the broadcast, so the page can say how long it ran.
  broadcast_at timestamptz not null,
  kind         text not null check (kind in ('on', 'off')),
  at           timestamptz not null default now()
);

create index if not exists party_stream_log_party on public.party_stream_log (party_id, at);

alter table public.party_stream_log enable row level security;

-- As readable as the streams themselves (v356): anybody who can open the room.
drop policy if exists party_stream_log_read on public.party_stream_log;
create policy party_stream_log_read on public.party_stream_log
  for select to anon, authenticated
  using (true);

-- v85's trio. Nobody in a browser writes here at all (no grant); a later grant
-- must not be able to open the table to an unnamed account either.
drop policy if exists party_stream_log_named_write on public.party_stream_log;
create policy party_stream_log_named_write on public.party_stream_log
  as restrictive for insert to authenticated
  with check ((select public.verified_character()) or (select public.is_admin()));

drop policy if exists party_stream_log_named_edit on public.party_stream_log;
create policy party_stream_log_named_edit on public.party_stream_log
  as restrictive for update to authenticated
  using ((select public.verified_character()) or (select public.is_admin()))
  with check ((select public.verified_character()) or (select public.is_admin()));

drop policy if exists party_stream_log_named_drop on public.party_stream_log;
create policy party_stream_log_named_drop on public.party_stream_log
  as restrictive for delete to authenticated
  using ((select public.verified_character()) or (select public.is_admin()));

revoke all on public.party_stream_log from anon, authenticated;
grant select on public.party_stream_log to anon, authenticated;

-- Written from party_streams, whoever changed it: the server's claim, or a
-- member or lead taking one down from the browser, which is why it runs as
-- its owner. A party being deleted outright takes its claims with it, and
-- writing a line about a room that is going would fail the delete on the
-- foreign key, so a room that is no longer there gets none.
create or replace function public.party_stream_said()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
declare
  moved boolean := tg_op = 'UPDATE' and (old.party_id <> new.party_id
    or old.character_id <> new.character_id or old.broadcast_at <> new.broadcast_at);
begin
  if (tg_op = 'DELETE' or moved)
     and exists (select 1 from public.party_posts p where p.id = old.party_id) then
    insert into public.party_stream_log (party_id, character_id, name, broadcast_at, kind)
    values (old.party_id, old.character_id,
            coalesce((select left(m.name, 80) from public.party_members m
                       where m.party_id = old.party_id and m.character_id = old.character_id
                       order by m.id limit 1), ''),
            old.broadcast_at, 'off');
  end if;
  if tg_op = 'INSERT' or moved then
    insert into public.party_stream_log (party_id, character_id, name, broadcast_at, kind)
    values (new.party_id, new.character_id,
            coalesce((select left(m.name, 80) from public.party_members m
                       where m.party_id = new.party_id and m.character_id = new.character_id
                       order by m.id limit 1), ''),
            new.broadcast_at, 'on');
  end if;
  return null;
end
$fn$;

revoke all on function public.party_stream_said() from public, anon, authenticated;

drop trigger if exists party_stream_said on public.party_streams;
create trigger party_stream_said
  after insert or update or delete on public.party_streams
  for each row execute function public.party_stream_said();

-- The board's nudge (v272): every open board reads itself again.
drop trigger if exists rt_hint on public.party_stream_log;
create trigger rt_hint
  after insert on public.party_stream_log
  for each statement execute function public.rt_hint();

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
--
--   select tablename, rowsecurity from pg_tables
--    where schemaname = 'public' and tablename = 'party_stream_log';
--   -> party_stream_log | true
--
--   select grantee, privilege_type from information_schema.role_table_grants
--    where table_schema = 'public' and table_name = 'party_stream_log'
--      and grantee in ('anon', 'authenticated') order by grantee, privilege_type;
--   -> anon SELECT, authenticated SELECT
--
--   select tgname from pg_trigger
--    where tgrelid in ('public.party_streams'::regclass, 'public.party_stream_log'::regclass)
--      and not tgisinternal order by tgname;
--   -> party_stream_said, rt_hint
