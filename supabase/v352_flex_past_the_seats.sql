-- v352 — Flex may hold more people than the party has seats
--
-- Run this once in the Supabase SQL editor, after v351. Running it again is
-- safe.
--
-- The owner, 2026-12-01, about party 115: the lead wanted one tank out and
-- another in. The new one had been invited, and pressing "accept" answered
-- that the party was full. The old one could be moved to any chair, or to
-- Flex, and Flex counted as a place too, so moving them made no room. There
-- was no button to take them out, so the swap waited on the old one leaving.
--
-- Two changes here. The rest is in the page, which already had every
-- permission it needs (a lead may delete a row in their own party: v39, v73).
--
--   party_accept         no longer turns anybody away for the party being
--                        full. They take the chair they were asked about if
--                        it is free, and come in on Flex if it is not
--   notify_party_kicked  somebody the lead takes out of the party is told
--
-- This takes back one half of v61. An invitation still holds nothing: the
-- chair goes to whoever says yes first. What goes is "they have missed it" —
-- whoever says yes after that is in the party on Flex, and the lead decides
-- who plays. The page counts them apart, as reserves: 8/8 and one in reserve,
-- never 9/8.
--
-- The lead letting in a request (party_let_in) never counted heads, and is
-- untouched.

/* ── saying yes ──────────────────────────────────────────────────────────── */

/**
 * Saying yes to an invitation: the person invited, or an admin for them.
 *
 * v73's function without the headcount. Everything else is as it was: the seat
 * named in the flex is claimed where it is free, or where whoever is in it
 * offered to move (party_make_room, v62). The unique index decides when two
 * people answer at once, and whoever loses comes in without a chair.
 *
 * Returns 'seat', 'flex', or 'gone'. It no longer returns 'full', and a page
 * that still knows the word simply never hears it.
 */
create or replace function public.party_accept(p_member bigint)
returns text
language plpgsql
security definer
set search_path = public
as $fn$
declare
  m public.party_members;
  want text;
begin
  select * into m from public.party_members where id = p_member;
  if m.id is null then return 'gone'; end if;

  -- A security definer function sees past every policy, so the question the
  -- policies would have asked is asked plainly.
  if not exists (
    select 1 from public.profiles f
     where f.id = auth.uid()
       and f.character_id is not distinct from m.character_id
       and f.character_verified_at is not null
  ) and not public.is_admin() then
    raise exception 'that invitation is not yours';
  end if;

  -- Answering twice is a button that has not redrawn yet, not a thing to fail.
  if m.confirmed_at is not null then return 'seat'; end if;

  if not exists (select 1 from public.party_posts p where p.id = m.party_id) then
    return 'gone';
  end if;

  want := m.flex -> 'seats' ->> 0;

  if want is not null then
    begin
      if public.party_make_room(m.party_id, want, p_member) then
        update public.party_members
           set seat = want, flex = null, confirmed_at = now()
         where id = p_member;
        return 'seat';
      end if;
    exception when unique_violation then
      -- Somebody else sat down first, between the read and the write.
      null;
    end;
  end if;

  update public.party_members set confirmed_at = now() where id = p_member;
  return 'flex';
end;
$fn$;

revoke execute on function public.party_accept(bigint) from public, anon;
grant execute on function public.party_accept(bigint) to authenticated;

/* ── being taken out ─────────────────────────────────────────────────────── */

/**
 * The lead, or an admin, took you out of the party.
 *
 * On the row going rather than in a function the button calls, so it holds
 * whichever button did it. Only for somebody who was in the party: a request
 * turned down and an invitation withdrawn are rows deleted too, and neither
 * was anybody's place.
 *
 * Only a hand that is not theirs. Leaving is their own, and the lead hears
 * about that one (party_out, v48). A delete with nobody signed in behind it
 * is the Discord bot doing what that same member pressed. A party deleted
 * outright takes its rows with it, and by then there is no party to find.
 *
 * Whether the party has ended is not asked. Taking the last person out closes
 * it (v73), in a trigger that runs before this one, and they are still owed
 * the news.
 *
 * An unread "moved you to Flex, you are still in the party" goes as this
 * arrives. It is not true any more.
 */
create or replace function public.notify_party_kicked()
returns trigger
language plpgsql
security definer
set search_path = public
as $fn$
declare
  lead   uuid;
  target uuid;
begin
  if old.confirmed_at is null or auth.uid() is null then return null; end if;

  select x.owner into lead
    from public.party_posts x
   where x.id = old.party_id and x.deleted_at is null;
  if lead is null then return null; end if;
  if lead is distinct from auth.uid() and not public.is_admin() then
    return null;
  end if;

  select f.id into target
    from public.profiles f
   where f.character_id = old.character_id
     and f.character_verified_at is not null
   limit 1;
  -- Somebody not on this site, or their own place given up.
  if target is null or target = auth.uid() then return null; end if;

  delete from public.notifications n
   where n.recipient = target
     and n.kind = 'party_moved'
     and n.party_id = old.party_id
     and n.read_at is null;

  insert into public.notifications (recipient, kind, actor, actor_name, party_id)
  values (target, 'party_kicked', auth.uid(), public.actor_name(), old.party_id);
  return null;
end;
$fn$;

revoke execute on function public.notify_party_kicked() from public, anon, authenticated;

drop trigger if exists party_members_kicked on public.party_members;
create trigger party_members_kicked
  after delete on public.party_members
  for each row execute function public.notify_party_kicked();

notify pgrst, 'reload schema';

/* ── what it should say afterwards ───────────────────────────────────────
 *
 *   select position('''full''' in prosrc) as says_full
 *     from pg_proc where proname = 'party_accept';
 *   -- one row, says_full = 0
 *
 *   select tgname from pg_trigger where tgname = 'party_members_kicked';
 *   -- one row
 */
