-- v354 — a word under a listing
--
-- Run this once in the Supabase SQL editor, after v353. Running it again is
-- safe.
--
-- The owner asked on 2026-12-02 for a chat on a listing's page "like the
-- party finder's": somebody looking at a plush or a ticket asks "is the box
-- still sealed?" where everybody can read the answer, before anybody asks to
-- buy. Until now the only talk was the private chat inside a deal, which
-- exists only once a buyer has asked to buy.
--
-- The page uses the party finder's own conversation (bubbles, replies,
-- pictures, reactions, @names), so these two tables have the party's shape.
-- What is different is who may write and how:
--
--   · Every write is a function, never a table grant, as everywhere in the
--     market. The name and face on a message are the database's, read from
--     the writer's profile: on a page where money changes hands, a message
--     that claims to be the seller ("pay this account instead") must not be
--     something a browser can sign. The party's tables trust the page for
--     the name; these do not.
--   · Writing needs what trading needs (bazaar_me: signed in, a proved
--     character, not barred from the market). The judges (admins and Staff)
--     may write without a character, as in a deal's chat.
--   · Reading is whoever may see the listing: everybody for an open or
--     closed one, its seller and the judges for a hidden one. The policies
--     ask bazaar_listings, so the two can never disagree.
--   · Talk is open while the listing is; once it is closed or hidden the
--     conversation stays readable and takes no more messages, edits or
--     reactions. The writer may take a message back at any time; a judge may
--     take back anybody's. A message taken back keeps its row with the words
--     and pictures blanked, so an answer below it still makes sense.
--   · Pictures are files in the writer's own folder of the `bazaar` bucket
--     (v353's policies already allow that), named c-…; the row keeps the
--     path, never an address, so a message can't show a picture from
--     another site.
--   · Caps: 1000 characters, four pictures, twenty names, thirty messages an
--     hour per member.
--
-- The bell (kind bazaar_comment, body = the listing's id, one unread per
-- listing at most, like bazaar_talk): the seller hears of every message
-- from somebody else; when the seller writes, everybody who has written on
-- that listing hears of the answer; the writer of a message somebody
-- replies to hears of the reply; anybody named with an @ is told.
--
-- Live: a write sends an empty hint on the private channel
-- bazaar-talk:<listing id>, the way v272 tells the party board, and the page
-- reloads the conversation. Signed-in readers may listen; nobody may send.

/* ── the conversation ────────────────────────────────────────────────────── */

create table if not exists public.bazaar_comments (
  id                  bigint generated always as identity primary key,
  listing_id          bigint not null references public.bazaar_listings (id) on delete cascade,
  author              uuid references public.profiles (id) on delete set null,
  author_character_id bigint,
  author_name         text not null check (char_length(author_name) <= 80),
  author_avatar       text check (char_length(author_avatar) <= 500),
  body                text not null default '' check (char_length(body) <= 1000),
  images              text[] not null default '{}' check (cardinality(images) <= 4),
  mentions            bigint[] check (cardinality(mentions) <= 20),
  reply_to            bigint references public.bazaar_comments (id) on delete set null,
  created_at          timestamptz not null default now(),
  edited_at           timestamptz,
  deleted_at          timestamptz
);
create index if not exists bazaar_comments_listing on public.bazaar_comments (listing_id, id);
create index if not exists bazaar_comments_author on public.bazaar_comments (author, created_at desc);
create index if not exists bazaar_comments_reply on public.bazaar_comments (reply_to) where reply_to is not null;

alter table public.bazaar_comments enable row level security;
-- Whoever may see the listing (its own policy decides) may read what is said under it.
drop policy if exists bazaar_comments_read on public.bazaar_comments;
create policy bazaar_comments_read on public.bazaar_comments
  for select to anon, authenticated
  using (exists (select 1 from public.bazaar_listings l where l.id = listing_id));
revoke all on public.bazaar_comments from anon, authenticated;
grant select on public.bazaar_comments to anon, authenticated;

create table if not exists public.bazaar_comment_reactions (
  comment_id   bigint not null references public.bazaar_comments (id) on delete cascade,
  profile_id   uuid not null references public.profiles (id) on delete cascade,
  character_id bigint,
  name         text not null check (char_length(name) <= 80),
  emoji        text not null check (char_length(emoji) between 1 and 40),
  created_at   timestamptz not null default now(),
  primary key (comment_id, profile_id, emoji)
);
create index if not exists bazaar_comment_reactions_profile on public.bazaar_comment_reactions (profile_id);

alter table public.bazaar_comment_reactions enable row level security;
drop policy if exists bazaar_comment_reactions_read on public.bazaar_comment_reactions;
create policy bazaar_comment_reactions_read on public.bazaar_comment_reactions
  for select to anon, authenticated
  using (exists (select 1 from public.bazaar_comments c where c.id = comment_id));
revoke all on public.bazaar_comment_reactions from anon, authenticated;
grant select on public.bazaar_comment_reactions to anon, authenticated;

-- v85's rule on every table members write to, though nobody holds a write
-- grant on these: a grant added later cannot open them to an unproved account.
drop policy if exists bazaar_comments_named_write on public.bazaar_comments;
create policy bazaar_comments_named_write on public.bazaar_comments
  as restrictive for insert to authenticated
  with check ((select public.verified_character()) or (select public.is_admin()));
drop policy if exists bazaar_comments_named_edit on public.bazaar_comments;
create policy bazaar_comments_named_edit on public.bazaar_comments
  as restrictive for update to authenticated
  using ((select public.verified_character()) or (select public.is_admin()))
  with check ((select public.verified_character()) or (select public.is_admin()));
drop policy if exists bazaar_comments_named_drop on public.bazaar_comments;
create policy bazaar_comments_named_drop on public.bazaar_comments
  as restrictive for delete to authenticated
  using ((select public.verified_character()) or (select public.is_admin()));

drop policy if exists bazaar_comment_reactions_named_write on public.bazaar_comment_reactions;
create policy bazaar_comment_reactions_named_write on public.bazaar_comment_reactions
  as restrictive for insert to authenticated
  with check ((select public.verified_character()) or (select public.is_admin()));
drop policy if exists bazaar_comment_reactions_named_edit on public.bazaar_comment_reactions;
create policy bazaar_comment_reactions_named_edit on public.bazaar_comment_reactions
  as restrictive for update to authenticated
  using ((select public.verified_character()) or (select public.is_admin()))
  with check ((select public.verified_character()) or (select public.is_admin()));
drop policy if exists bazaar_comment_reactions_named_drop on public.bazaar_comment_reactions;
create policy bazaar_comment_reactions_named_drop on public.bazaar_comment_reactions
  as restrictive for delete to authenticated
  using ((select public.verified_character()) or (select public.is_admin()));

/* ── the bell: one unread per listing for this kind too ──────────────────── */

-- v353's, with bazaar_comment beside bazaar_talk in the rule that a second
-- message waits behind an unread first. The same signature, so every caller
-- of v353's keeps working.
create or replace function public.bazaar_tell(p_to uuid, p_kind text, p_id bigint)
returns void
language plpgsql security definer set search_path = public
as $fn$
begin
  if p_to is null or p_to = auth.uid() then return; end if;
  if p_kind in ('bazaar_talk', 'bazaar_comment') and exists (
    select 1 from public.notifications n
     where n.recipient = p_to and n.kind = p_kind
       and n.body = p_id::text and n.read_at is null) then
    return;
  end if;
  insert into public.notifications (recipient, kind, actor, actor_name, body)
  values (p_to, p_kind, auth.uid(), public.actor_name(), p_id::text);
end;
$fn$;

/* ── writing ─────────────────────────────────────────────────────────────── */

-- Who is writing, as the database knows them: a member who may trade, or a
-- judge. Raises the market's own codes, which the page puts into words.
create or replace function public.bazaar_talker()
returns uuid
language plpgsql stable security definer set search_path = public
as $fn$
begin
  if auth.uid() is null then raise exception 'bazaar:signin'; end if;
  if public.bazaar_judge() then return auth.uid(); end if;
  return public.bazaar_me();
end;
$fn$;

-- The listing a message is about, if it still takes messages.
create or replace function public.bazaar_talk_open(p_listing bigint)
returns public.bazaar_listings
language plpgsql stable security definer set search_path = public
as $fn$
declare
  l public.bazaar_listings;
begin
  select * into l from public.bazaar_listings where id = p_listing;
  if not found or (l.status = 'hidden' and l.seller <> auth.uid() and not public.bazaar_judge()) then
    raise exception 'bazaar:not_found';
  end if;
  if l.status <> 'open' then raise exception 'bazaar:talk_closed'; end if;
  return l;
end;
$fn$;

create or replace function public.bazaar_comment_add(
  p_listing bigint, p_body text, p_images text[], p_reply_to bigint, p_mentions bigint[])
returns bigint
language plpgsql security definer set search_path = public
as $fn$
declare
  me uuid := public.bazaar_talker();
  l public.bazaar_listings := public.bazaar_talk_open(p_listing);
  v_body text := btrim(coalesce(p_body, ''));
  v_images text[] := coalesce(p_images, '{}');
  v_mentions bigint[];
  v_reply bigint;
  v_reply_author uuid;
  pr record;
  new_id bigint;
  who uuid;
begin
  if cardinality(v_images) > 4 then raise exception 'bazaar:pictures'; end if;
  -- A null element would pass the pattern test (NULL is not "not matching")
  -- and break every reader's page, so it is refused as a bad picture.
  if exists (select 1 from unnest(v_images) p
              where p is null or p !~ ('^' || me::text || '/c-[a-z0-9-]{8,80}\.(webp|jpg)$')) then
    raise exception 'bazaar:pictures';
  end if;
  if char_length(v_body) > 1000 or (v_body = '' and cardinality(v_images) = 0) then
    raise exception 'bazaar:message';
  end if;
  select array_agg(distinct m) into v_mentions from unnest(coalesce(p_mentions, '{}')) m where m > 0;
  if cardinality(v_mentions) > 20 then raise exception 'bazaar:message'; end if;

  if p_reply_to is not null then
    select c.id, c.author into v_reply, v_reply_author
      from public.bazaar_comments c where c.id = p_reply_to and c.listing_id = p_listing;
    if v_reply is null then raise exception 'bazaar:not_found'; end if;
  end if;

  -- One writer at a time per member, so two messages sent at once cannot
  -- both count 29 and both go in.
  perform pg_advisory_xact_lock(hashtext('bazaar_comment:' || me::text));
  if (select count(*) from public.bazaar_comments c
       where c.author = me and c.created_at > now() - interval '1 hour') >= 30 then
    raise exception 'bazaar:slow_down';
  end if;

  select p.character_id, p.avatar_url into pr from public.profiles p where p.id = me;
  insert into public.bazaar_comments
    (listing_id, author, author_character_id, author_name, author_avatar, body, images, mentions, reply_to)
  values (p_listing, me, pr.character_id, left(coalesce(public.actor_name(), 'Member'), 80),
          left(pr.avatar_url, 500), v_body, v_images, v_mentions, v_reply)
  returning id into new_id;

  -- Who hears of it. bazaar_tell skips the writer and anybody who already has
  -- an unread one for this listing.
  if me <> l.seller then
    perform public.bazaar_tell(l.seller, 'bazaar_comment', p_listing);
  else
    for who in
      select distinct c.author from public.bazaar_comments c
       where c.listing_id = p_listing and c.author is not null and c.author <> me
         and c.deleted_at is null
       limit 50
    loop
      perform public.bazaar_tell(who, 'bazaar_comment', p_listing);
    end loop;
  end if;
  if v_reply_author is not null then
    perform public.bazaar_tell(v_reply_author, 'bazaar_comment', p_listing);
  end if;
  for who in
    select p.id from public.profiles p
     where p.character_id = any(coalesce(v_mentions, '{}')) and p.character_verified_at is not null
     limit 20
  loop
    perform public.bazaar_tell(who, 'bazaar_comment', p_listing);
  end loop;
  return new_id;
end;
$fn$;

create or replace function public.bazaar_comment_edit(p_id bigint, p_body text)
returns void
language plpgsql security definer set search_path = public
as $fn$
declare
  me uuid := public.bazaar_talker();
  c public.bazaar_comments;
  v_body text := btrim(coalesce(p_body, ''));
begin
  select * into c from public.bazaar_comments where id = p_id;
  if not found or c.author is distinct from me then raise exception 'bazaar:not_yours'; end if;
  if c.deleted_at is not null then raise exception 'bazaar:not_now'; end if;
  perform public.bazaar_talk_open(c.listing_id);
  if char_length(v_body) > 1000 or (v_body = '' and cardinality(c.images) = 0) then
    raise exception 'bazaar:message';
  end if;
  update public.bazaar_comments set body = v_body, edited_at = now() where id = p_id;
end;
$fn$;

-- Taken back by its writer, or by a judge, open listing or not. The row
-- stays as a tombstone with nothing of what it said.
create or replace function public.bazaar_comment_drop(p_id bigint)
returns void
language plpgsql security definer set search_path = public
as $fn$
declare
  me uuid := auth.uid();
  c public.bazaar_comments;
begin
  if me is null then raise exception 'bazaar:signin'; end if;
  select * into c from public.bazaar_comments where id = p_id;
  -- coalesce: a message whose writer's account is gone has no author, and
  -- "null = me" must not let anybody at all take it back.
  if not found or not (coalesce(c.author = me, false) or public.bazaar_judge()) then
    raise exception 'bazaar:not_yours';
  end if;
  update public.bazaar_comments
     set body = '', images = '{}', mentions = null, deleted_at = coalesce(deleted_at, now())
   where id = p_id;
  delete from public.bazaar_comment_reactions where comment_id = p_id;
end;
$fn$;

-- One button for both ways: p_on puts the reaction on, false takes it off.
create or replace function public.bazaar_comment_react(p_id bigint, p_emoji text, p_on boolean)
returns void
language plpgsql security definer set search_path = public
as $fn$
declare
  me uuid := public.bazaar_talker();
  c public.bazaar_comments;
begin
  if p_emoji is null or char_length(p_emoji) not between 1 and 40 or p_emoji ~ '\s' then
    raise exception 'bazaar:message';
  end if;
  select * into c from public.bazaar_comments where id = p_id;
  if not found then raise exception 'bazaar:not_found'; end if;
  if c.deleted_at is not null then raise exception 'bazaar:not_now'; end if;
  perform public.bazaar_talk_open(c.listing_id);
  if coalesce(p_on, false) then
    if (select count(*) from public.bazaar_comment_reactions r where r.comment_id = p_id and r.profile_id = me) >= 12 then
      raise exception 'bazaar:slow_down';
    end if;
    insert into public.bazaar_comment_reactions (comment_id, profile_id, character_id, name, emoji)
    select p_id, me, p.character_id, left(coalesce(public.actor_name(), 'Member'), 80), p_emoji
      from public.profiles p where p.id = me
    on conflict do nothing;
  else
    delete from public.bazaar_comment_reactions
     where comment_id = p_id and profile_id = me and emoji = p_emoji;
  end if;
end;
$fn$;

revoke execute on function public.bazaar_talker() from public, anon, authenticated;
revoke execute on function public.bazaar_talk_open(bigint) from public, anon, authenticated;
revoke execute on function public.bazaar_comment_add(bigint, text, text[], bigint, bigint[]) from public, anon;
revoke execute on function public.bazaar_comment_edit(bigint, text) from public, anon;
revoke execute on function public.bazaar_comment_drop(bigint) from public, anon;
revoke execute on function public.bazaar_comment_react(bigint, text, boolean) from public, anon;
grant execute on function public.bazaar_comment_add(bigint, text, text[], bigint, bigint[]) to authenticated;
grant execute on function public.bazaar_comment_edit(bigint, text) to authenticated;
grant execute on function public.bazaar_comment_drop(bigint) to authenticated;
grant execute on function public.bazaar_comment_react(bigint, text, boolean) to authenticated;
revoke execute on function public.bazaar_tell(uuid, text, bigint) from public, anon, authenticated;

/* ── live: a hint on the listing's own channel ───────────────────────────── */

-- v272's way: an empty broadcast from the database, sent as a row is written,
-- that a page may hear and not send. A courtesy: if it fails, the write goes on.
create or replace function public.bazaar_talk_hint()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  v_listing bigint;
begin
  begin
    if tg_table_name = 'bazaar_comments' then
      v_listing := coalesce(new.listing_id, old.listing_id);
    else
      select c.listing_id into v_listing from public.bazaar_comments c
       where c.id = coalesce(new.comment_id, old.comment_id);
    end if;
    if v_listing is not null and to_regprocedure('realtime.send(jsonb,text,text,boolean)') is not null then
      perform realtime.send('{}'::jsonb, 'changed', 'bazaar-talk:' || v_listing::text, true);
    end if;
  exception when others then
    null;
  end;
  return null;
end $fn$;
revoke all on function public.bazaar_talk_hint() from public, anon, authenticated;

drop trigger if exists bazaar_talk_hint on public.bazaar_comments;
create trigger bazaar_talk_hint after insert or update on public.bazaar_comments
  for each row execute function public.bazaar_talk_hint();
drop trigger if exists bazaar_talk_hint on public.bazaar_comment_reactions;
create trigger bazaar_talk_hint after insert or delete on public.bazaar_comment_reactions
  for each row execute function public.bazaar_talk_hint();

-- A policy of its own beside v272's hints_read, so that one is left exactly
-- as it is live: signed-in readers may hear a listing's hint; there is no
-- insert policy, so no page may send one.
do $rt$
begin
  if to_regclass('realtime.messages') is not null then
    execute 'drop policy if exists bazaar_talk_hints_read on realtime.messages';
    execute $p$create policy bazaar_talk_hints_read on realtime.messages for select to authenticated
      using (realtime.messages.extension = 'broadcast' and realtime.topic() like 'bazaar-talk:%')$p$;
  end if;
end;
$rt$;

notify pgrst, 'reload schema';

-- ─── What it should say afterwards ───────────────────────────────────────
--
--   select tablename, rowsecurity from pg_tables
--    where tablename in ('bazaar_comments', 'bazaar_comment_reactions') order by tablename;
--   -- bazaar_comment_reactions true; bazaar_comments true
--
--   select grantee, table_name, privilege_type from information_schema.role_table_grants
--    where table_name in ('bazaar_comments', 'bazaar_comment_reactions')
--      and grantee in ('anon', 'authenticated') order by table_name, grantee;
--   -- four rows, SELECT only: anon and authenticated on each table
--
--   select policyname from pg_policies where tablename = 'messages' and policyname = 'bazaar_talk_hints_read';
--   -- bazaar_talk_hints_read
