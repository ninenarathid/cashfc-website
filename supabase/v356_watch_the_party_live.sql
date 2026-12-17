-- v356 — watch the party live
--
-- Run this once in the Supabase SQL editor, after v355. Running it again is safe.
--
-- The owner, 2026-12-17: somebody in a static streams on Twitch as usual, and
-- everybody else watches it from the party's own page — the tank's view or the
-- healer's, whichever they like. Two things the database has to hold for that:
--
--   twitch_links   which Twitch channel is whose. Written only by the server,
--                  and only after Twitch's own sign-in has said the channel is
--                  theirs: a name typed into a box would let anybody put
--                  somebody else's stream, or a stranger's, on a party.
--                  The member reads and removes their own row; nobody else
--                  reads it at all.
--
--   party_streams  a member's word that the broadcast they are on right now is
--                  this party. Public, because watching is public (his word:
--                  everyone who can open the page may watch). Written only
--                  through party_stream_claim, which only the server may call,
--                  after it has asked Twitch that the member is live in FFXIV
--                  this minute — so the row's broadcast_at is Twitch's, never
--                  a browser's. One row a member: a broadcast is one room, and
--                  saying "this one" about a second room moves it there. The
--                  page shows a row only while Twitch says the same broadcast
--                  is still on, so a stream that ended needs no clean-up here.
--
-- Removed by the member, by the party's lead (it is their listing) or an
-- admin. Nothing here stores a Twitch password or token: the server reads the
-- channel's id and name and throws the sign-in away.

create table if not exists public.twitch_links (
  user_id      uuid primary key references public.profiles(id) on delete cascade,
  twitch_id    text not null unique check (twitch_id ~ '^[0-9]{1,20}$'),
  login        text not null check (login ~ '^[a-z0-9_]{1,25}$'),
  display_name text not null check (char_length(display_name) between 1 and 50),
  linked_at    timestamptz not null default now()
);

alter table public.twitch_links enable row level security;

drop policy if exists twitch_links_read on public.twitch_links;
create policy twitch_links_read on public.twitch_links
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists twitch_links_drop on public.twitch_links;
create policy twitch_links_drop on public.twitch_links
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- v85's trio. Nobody in a browser may insert or update here at all (no grant),
-- but a later grant must not be able to open the table to an unnamed account.
drop policy if exists twitch_links_named_write on public.twitch_links;
create policy twitch_links_named_write on public.twitch_links
  as restrictive for insert to authenticated
  with check ((select public.verified_character()) or (select public.is_admin()));

drop policy if exists twitch_links_named_edit on public.twitch_links;
create policy twitch_links_named_edit on public.twitch_links
  as restrictive for update to authenticated
  using ((select public.verified_character()) or (select public.is_admin()))
  with check ((select public.verified_character()) or (select public.is_admin()));

drop policy if exists twitch_links_named_drop on public.twitch_links;
create policy twitch_links_named_drop on public.twitch_links
  as restrictive for delete to authenticated
  using ((select public.verified_character()) or (select public.is_admin()));

revoke all on public.twitch_links from anon, authenticated;
grant select, delete on public.twitch_links to authenticated;


create table if not exists public.party_streams (
  -- One a member: the key is the account, and claiming another room moves it.
  user_id      uuid primary key references public.twitch_links(user_id) on delete cascade,
  party_id     bigint not null references public.party_posts(id) on delete cascade,
  character_id bigint not null,
  -- The channel by Twitch's account id, copied from the link when claimed.
  -- Not the login: a login can be renamed and later taken by somebody else,
  -- and the id is the thing the member proved through Twitch's sign-in.
  twitch_id    text not null check (twitch_id ~ '^[0-9]{1,20}$'),
  -- Twitch's started_at for the broadcast that was said to be this party. A
  -- new broadcast has a new one, and the page asks again.
  broadcast_at timestamptz not null,
  claimed_at   timestamptz not null default now(),
  unique (party_id, character_id)
);

create index if not exists party_streams_party on public.party_streams (party_id);

alter table public.party_streams enable row level security;

drop policy if exists party_streams_read on public.party_streams;
create policy party_streams_read on public.party_streams
  for select to anon, authenticated
  using (true);

-- Their own, the lead's listing, or an admin.
drop policy if exists party_streams_drop on public.party_streams;
create policy party_streams_drop on public.party_streams
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    or exists (select 1 from public.party_posts p
                where p.id = party_id and p.owner = (select auth.uid()))
    or (select public.is_admin())
  );

drop policy if exists party_streams_named_write on public.party_streams;
create policy party_streams_named_write on public.party_streams
  as restrictive for insert to authenticated
  with check ((select public.verified_character()) or (select public.is_admin()));

drop policy if exists party_streams_named_edit on public.party_streams;
create policy party_streams_named_edit on public.party_streams
  as restrictive for update to authenticated
  using ((select public.verified_character()) or (select public.is_admin()))
  with check ((select public.verified_character()) or (select public.is_admin()));

drop policy if exists party_streams_named_drop on public.party_streams;
create policy party_streams_named_drop on public.party_streams
  as restrictive for delete to authenticated
  using ((select public.verified_character()) or (select public.is_admin()));

revoke all on public.party_streams from anon, authenticated;
grant select on public.party_streams to anon, authenticated;
grant delete on public.party_streams to authenticated;


-- The only way in. The server calls it with the service key once it has the
-- member's session and Twitch's word that they are live in FFXIV; p_broadcast
-- is the started_at Twitch gave it. The seat is checked here rather than
-- trusted from the server, so a slip in the route cannot seat a stream.
create or replace function public.party_stream_claim(
  p_user uuid, p_party bigint, p_broadcast timestamptz)
returns text
language plpgsql
security definer
set search_path = public
as $fn$
declare
  link public.twitch_links;
  mine bigint;
begin
  if p_user is null or p_party is null or p_broadcast is null then
    raise exception 'party_stream_claim needs a member, a party and a broadcast';
  end if;
  -- Twitch's clock, give or take; a broadcast is never days long or in the future.
  if p_broadcast > now() + interval '10 minutes'
     or p_broadcast < now() - interval '2 days' then
    return 'stale';
  end if;

  select * into link from public.twitch_links where user_id = p_user;
  if link.user_id is null then return 'unlinked'; end if;

  select f.character_id into mine
    from public.profiles f
   where f.id = p_user and f.character_verified_at is not null;
  if mine is null then return 'unverified'; end if;

  if not exists (select 1 from public.party_posts p
                  where p.id = p_party and p.deleted_at is null and p.ended_at is null) then
    return 'gone';
  end if;
  if not exists (select 1 from public.party_members m
                  where m.party_id = p_party and m.character_id = mine
                    and m.confirmed_at is not null) then
    return 'not seated';
  end if;

  -- Somebody else's claim on the same chair (an old character of a merged
  -- account, say) gives way: the seat is this member's now.
  delete from public.party_streams s
   where s.party_id = p_party and s.character_id = mine and s.user_id <> p_user;

  insert into public.party_streams (user_id, party_id, character_id, twitch_id, broadcast_at)
  values (p_user, p_party, mine, link.twitch_id, p_broadcast)
  on conflict (user_id) do update
     set party_id = excluded.party_id,
         character_id = excluded.character_id,
         twitch_id = excluded.twitch_id,
         broadcast_at = excluded.broadcast_at,
         claimed_at = now();
  return 'live';
end
$fn$;

revoke execute on function public.party_stream_claim(uuid, bigint, timestamptz)
  from public, anon, authenticated;
grant execute on function public.party_stream_claim(uuid, bigint, timestamptz)
  to service_role;

notify pgrst, 'reload schema';

-- What it should say afterwards
--
--   select tablename, rowsecurity from pg_tables
--    where schemaname = 'public' and tablename in ('twitch_links', 'party_streams')
--    order by tablename;
--   -> party_streams | t
--      twitch_links  | t
--
--   select grantee, privilege_type from information_schema.role_table_grants
--    where table_schema = 'public' and table_name = 'twitch_links'
--      and grantee in ('anon', 'authenticated') order by grantee, privilege_type;
--   -> authenticated | DELETE
--      authenticated | SELECT
--
--   select has_function_privilege('authenticated',
--     'public.party_stream_claim(uuid, bigint, timestamptz)', 'execute');
--   -> f
