-- v353 — a flea market for things outside the game, paid in baht
--
-- Run this once in the Supabase SQL editor, after v352. Running it again is
-- safe.
--
-- The owner asked on 2026-12-02 for the market to take real money, with the
-- cheating designed out, as easy to use as it can be; the first case is a
-- member selling concert tickets. His rulings that day:
--   · only things outside the game are sold for baht. FFXIV gil, items and
--     carries are Square Enix's real-money trading; popoto, HQ, rare popoto and
--     Casino Coin never meet baht, or the casino (which takes popoto and pays
--     gold and gil) would be gambling for money. Nothing here touches them.
--   · buyer and seller pay each other by PromptPay; the site never holds money.
--     It keeps the record, the slip, the ratings, and admins settle disputes.
--   · anybody with a verified character may sell and buy.
--   · six hours to send a slip once the seller accepts; no ceiling on a
--     ticket's price, its face value shown beside it; a new seller's first
--     listing goes up at once; admins and Staff settle disputes; slips are
--     deleted ninety days after a deal closes.
--
-- Every write goes through a function here, never a table grant: a deal is a
-- sequence of steps (asked → accepted → paid → confirmed → sent → done) and
-- only the person whose turn it is may take the next one. The browser holds
-- the anon key, so a step decided in a component would be a step anybody
-- could skip from the console.
--
-- Where the cheating is designed out (the owner's page has the full list):
--   · the seller's PromptPay number and account name are copied into the deal
--     when the seller accepts, and the deal keeps that copy: a different
--     account offered in chat is never the one the page shows.
--   · a listing's quantity is held for one buyer at accept, so the same ticket
--     cannot be sold twice here.
--   · the slip's QR reference is kept and a second deal with the same one is
--     flagged to its seller.
--   · every step is written to bazaar_events with who and when, and nobody can
--     edit that log.
--   · words for game goods are refused in a listing (bazaar_game_words).
--   · caps: ten open listings, twenty new ones a day, three unpaid requests or
--     holds at once, one live deal per listing per buyer, sixty messages an
--     hour; three reports from different members hide a listing for a judge.
--
-- Storage: `bazaar` is public (the pictures are the listing, and the first
-- one is what LINE and Discord show for a shared link); `bazaar-slips` is
-- private: the buyer who uploaded it, the deal's seller and the judges read
-- it, nobody lists it, nobody but the service key deletes it.
--
-- pg_cron runs bazaar_sweep() every ten minutes (holds that ran out, deals
-- nobody closed, listings past their date). The slips themselves are removed
-- by the site's /api/market/sweep with the service key, since files are
-- deleted through the Storage API and not from SQL.

/* ── who judges ──────────────────────────────────────────────────────────── */

-- Admins and Staff (v279). A function of its own because is_staff() is not
-- granted to anon, and policies read by anon must still be able to ask.
create or replace function public.bazaar_judge()
returns boolean
language sql stable security definer set search_path = public
as $fn$
  select coalesce((select p.is_admin or coalesce(p.is_staff, false)
                     from public.profiles p where p.id = (select auth.uid())), false);
$fn$;

/* ── who may trade ───────────────────────────────────────────────────────── */

create table if not exists public.bazaar_bans (
  user_id    uuid primary key references public.profiles (id) on delete cascade,
  reason     text not null check (char_length(reason) between 1 and 300),
  banned_by  uuid references public.profiles (id) on delete set null,
  banned_at  timestamptz not null default now()
);
alter table public.bazaar_bans enable row level security;
drop policy if exists bazaar_bans_read on public.bazaar_bans;
create policy bazaar_bans_read on public.bazaar_bans
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.bazaar_judge()));
revoke all on public.bazaar_bans from anon, authenticated;
grant select on public.bazaar_bans to authenticated;

-- The bar for every step: signed in, a proved character, not banned.
create or replace function public.bazaar_me()
returns uuid
language plpgsql stable security definer set search_path = public
as $fn$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'bazaar:signin'; end if;
  if not public.verified_character() then raise exception 'bazaar:verify'; end if;
  if exists (select 1 from public.bazaar_bans b where b.user_id = me) then
    raise exception 'bazaar:banned';
  end if;
  return me;
end;
$fn$;

-- Game goods are not sold for baht. Lower-cased text in; Thai has no word
-- breaks, so its words match anywhere.
create or replace function public.bazaar_game_words(p text)
returns boolean
language sql immutable
as $fn$
  select coalesce(lower(p), '') ~ '(\mgil\M|กิล|popoto|โปโปโต|\mhq popoto|casino ?coin|คาสิโนคอยน์|\mrmt\M|\mcarry\M|แครี่|แคร์รี่|พาลงดัน|รับจ้างลงดัน|ขายไอดี|ขายตัวละคร|mog ?station|mogstation)';
$fn$;

/* ── where the money goes ────────────────────────────────────────────────── */

-- One PromptPay per member: a phone number (10 digits), a national or tax id
-- (13) or an e-wallet (15). Read by its owner only. A buyer sees the copy in
-- their accepted deal, never this row.
create table if not exists public.bazaar_payouts (
  user_id      uuid primary key references public.profiles (id) on delete cascade,
  promptpay    text not null check (promptpay ~ '^([0-9]{10}|[0-9]{13}|[0-9]{15})$'),
  account_name text not null check (char_length(btrim(account_name)) between 2 and 80),
  changed_at   timestamptz not null default now()
);
alter table public.bazaar_payouts enable row level security;
drop policy if exists bazaar_payouts_own on public.bazaar_payouts;
create policy bazaar_payouts_own on public.bazaar_payouts
  for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.bazaar_payouts from anon, authenticated;
grant select on public.bazaar_payouts to authenticated;

/* ── listings ────────────────────────────────────────────────────────────── */

create table if not exists public.bazaar_listings (
  id               bigint generated always as identity primary key,
  seller           uuid not null references public.profiles (id) on delete cascade,
  -- Who the seller was when they listed it, so a character changed later does
  -- not rename a listing (and the FC badge reads the same character).
  seller_character bigint not null,
  seller_name      text not null,
  title            text not null check (char_length(btrim(title)) between 3 and 90),
  category         text not null check (category in ('ticket', 'collect', 'service', 'other')),
  price            integer not null check (price between 1 and 1000000),
  qty              integer not null check (qty between 1 and 99),
  -- Held for accepted deals, and gone to finished ones. What is left is
  -- qty - held - sold; the functions below keep both.
  held             integer not null default 0 check (held >= 0),
  sold             integer not null default 0 check (sold >= 0),
  details          text not null default '' check (char_length(details) <= 2000),
  delivery         text[] not null check (cardinality(delivery) between 1 and 3
                     and delivery <@ array['meet', 'post', 'online']),
  event_at         timestamptz,
  face_value       integer check (face_value between 1 and 1000000),
  photos           text[] not null check (cardinality(photos) between 1 and 6),
  -- The 1200x630 picture for a shared link: the cover, laid on itself.
  og               text,
  status           text not null default 'open' check (status in ('open', 'closed', 'hidden')),
  hidden_reason    text check (char_length(hidden_reason) <= 300),
  reports          integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  ends_at          timestamptz not null,
  constraint bazaar_listings_ticket_date check (category <> 'ticket' or event_at is not null),
  constraint bazaar_listings_counts check (held + sold <= qty)
);
create index if not exists bazaar_listings_open on public.bazaar_listings (created_at desc) where status = 'open';
create index if not exists bazaar_listings_seller on public.bazaar_listings (seller);
create index if not exists bazaar_listings_ends on public.bazaar_listings (ends_at) where status = 'open';

alter table public.bazaar_listings enable row level security;
-- Everybody reads what is up, so a shared link opens for anybody. A hidden
-- listing is its seller's and the judges' only.
drop policy if exists bazaar_listings_read on public.bazaar_listings;
create policy bazaar_listings_read on public.bazaar_listings
  for select to anon, authenticated
  using (status <> 'hidden' or seller = (select auth.uid()) or (select public.bazaar_judge()));
revoke all on public.bazaar_listings from anon, authenticated;
grant select on public.bazaar_listings to anon, authenticated;

/* ── deals ───────────────────────────────────────────────────────────────── */

create table if not exists public.bazaar_deals (
  id              bigint generated always as identity primary key,
  listing_id      bigint not null references public.bazaar_listings (id) on delete cascade,
  seller          uuid not null references public.profiles (id) on delete cascade,
  buyer           uuid not null references public.profiles (id) on delete cascade,
  buyer_character bigint not null,
  buyer_name      text not null,
  qty             integer not null check (qty between 1 and 99),
  unit_price      integer not null check (unit_price between 1 and 1000000),
  total           integer not null check (total between 1 and 99000000),
  note            text not null default '' check (char_length(note) <= 300),
  status          text not null default 'asked' check (status in (
                    'asked', 'accepted', 'paid', 'confirmed', 'sent', 'done',
                    'declined', 'cancelled', 'lapsed', 'disputed')),
  -- Copied from the seller's payout at accept and never changed afterwards.
  pay_to          text,
  pay_name        text,
  hold_until      timestamptz,
  slip_path       text,
  -- Slips sent before the one in slip_path (a wrong picture replaced): kept
  -- as long as it is and deleted with it.
  old_slips       text[] not null default '{}',
  slip_ref        text,
  slip_dup        boolean not null default false,
  slip_gone_at    timestamptz,
  sent_note       text check (char_length(sent_note) <= 200),
  dispute_reason  text check (char_length(dispute_reason) <= 500),
  disputed_by     uuid references public.profiles (id) on delete set null,
  disputed_from   text,
  settled_note    text check (char_length(settled_note) <= 500),
  settled_by      uuid references public.profiles (id) on delete set null,
  asked_at        timestamptz not null default now(),
  accepted_at     timestamptz,
  paid_at         timestamptz,
  confirmed_at    timestamptz,
  sent_at         timestamptz,
  done_at         timestamptz,
  closed_at       timestamptz,
  updated_at      timestamptz not null default now(),
  constraint bazaar_deals_two_people check (buyer <> seller)
);
-- One live deal per listing per buyer.
alter table public.bazaar_deals add column if not exists old_slips text[] not null default '{}';
create unique index if not exists bazaar_deals_one_live on public.bazaar_deals (listing_id, buyer)
  where status in ('asked', 'accepted', 'paid', 'confirmed', 'sent', 'disputed');
create index if not exists bazaar_deals_listing on public.bazaar_deals (listing_id);
create index if not exists bazaar_deals_buyer on public.bazaar_deals (buyer, updated_at desc);
create index if not exists bazaar_deals_seller on public.bazaar_deals (seller, updated_at desc);
create index if not exists bazaar_deals_holds on public.bazaar_deals (hold_until) where status = 'accepted';
create index if not exists bazaar_deals_asked on public.bazaar_deals (asked_at) where status = 'asked';
create index if not exists bazaar_deals_sent on public.bazaar_deals (sent_at) where status = 'sent';
create index if not exists bazaar_deals_slip_ref on public.bazaar_deals (slip_ref) where slip_ref is not null;
create index if not exists bazaar_deals_slips_kept on public.bazaar_deals (closed_at) where slip_path is not null;
create index if not exists bazaar_deals_disputed on public.bazaar_deals (updated_at) where status = 'disputed';

alter table public.bazaar_deals enable row level security;
drop policy if exists bazaar_deals_read on public.bazaar_deals;
create policy bazaar_deals_read on public.bazaar_deals
  for select to authenticated
  using (buyer = (select auth.uid()) or seller = (select auth.uid()) or (select public.bazaar_judge()));
revoke all on public.bazaar_deals from anon, authenticated;
grant select on public.bazaar_deals to authenticated;

-- What happened, in order. Written by the functions only; nobody edits it.
create table if not exists public.bazaar_events (
  id       bigint generated always as identity primary key,
  deal_id  bigint not null references public.bazaar_deals (id) on delete cascade,
  actor    uuid references public.profiles (id) on delete set null,
  what     text not null,
  detail   text check (char_length(detail) <= 500),
  at       timestamptz not null default now()
);
create index if not exists bazaar_events_deal on public.bazaar_events (deal_id, id);
alter table public.bazaar_events enable row level security;
drop policy if exists bazaar_events_read on public.bazaar_events;
create policy bazaar_events_read on public.bazaar_events
  for select to authenticated
  using (exists (select 1 from public.bazaar_deals d where d.id = deal_id
                  and (d.buyer = (select auth.uid()) or d.seller = (select auth.uid())))
         or (select public.bazaar_judge()));
revoke all on public.bazaar_events from anon, authenticated;
grant select on public.bazaar_events to authenticated;

-- The deal's own chat. No public comments anywhere: talk is between the two
-- people in a deal, and a judge can read it.
create table if not exists public.bazaar_messages (
  id          bigint generated always as identity primary key,
  deal_id     bigint not null references public.bazaar_deals (id) on delete cascade,
  author      uuid references public.profiles (id) on delete set null,
  author_name text not null,
  body        text not null check (char_length(btrim(body)) between 1 and 500),
  at          timestamptz not null default now()
);
create index if not exists bazaar_messages_deal on public.bazaar_messages (deal_id, id);
create index if not exists bazaar_messages_author on public.bazaar_messages (author, at desc);
alter table public.bazaar_messages enable row level security;
drop policy if exists bazaar_messages_read on public.bazaar_messages;
create policy bazaar_messages_read on public.bazaar_messages
  for select to authenticated
  using (exists (select 1 from public.bazaar_deals d where d.id = deal_id
                  and (d.buyer = (select auth.uid()) or d.seller = (select auth.uid())))
         or (select public.bazaar_judge()));
revoke all on public.bazaar_messages from anon, authenticated;
grant select on public.bazaar_messages to authenticated;

create table if not exists public.bazaar_ratings (
  deal_id  bigint not null references public.bazaar_deals (id) on delete cascade,
  rater    uuid not null references public.profiles (id) on delete cascade,
  ratee    uuid not null references public.profiles (id) on delete cascade,
  good     boolean not null,
  note     text not null default '' check (char_length(note) <= 200),
  at       timestamptz not null default now(),
  primary key (deal_id, rater)
);
create index if not exists bazaar_ratings_ratee on public.bazaar_ratings (ratee);
alter table public.bazaar_ratings enable row level security;
drop policy if exists bazaar_ratings_read on public.bazaar_ratings;
create policy bazaar_ratings_read on public.bazaar_ratings
  for select to authenticated
  using (rater = (select auth.uid()) or ratee = (select auth.uid()) or (select public.bazaar_judge()));
revoke all on public.bazaar_ratings from anon, authenticated;
grant select on public.bazaar_ratings to authenticated;

create table if not exists public.bazaar_reports (
  listing_id bigint not null references public.bazaar_listings (id) on delete cascade,
  reporter   uuid not null references public.profiles (id) on delete cascade,
  reason     text not null check (char_length(btrim(reason)) between 1 and 300),
  at         timestamptz not null default now(),
  primary key (listing_id, reporter)
);
create index if not exists bazaar_reports_reporter on public.bazaar_reports (reporter);
alter table public.bazaar_reports enable row level security;
drop policy if exists bazaar_reports_read on public.bazaar_reports;
create policy bazaar_reports_read on public.bazaar_reports
  for select to authenticated
  using (reporter = (select auth.uid()) or (select public.bazaar_judge()));
revoke all on public.bazaar_reports from anon, authenticated;
grant select on public.bazaar_reports to authenticated;

/* ── telling people ──────────────────────────────────────────────────────── */

-- The bell (notifications), with the deal's id as the body so the row links
-- to /market/deal/<id>. A chat line is told once until it is read.
create or replace function public.bazaar_tell(p_to uuid, p_kind text, p_id bigint)
returns void
language plpgsql security definer set search_path = public
as $fn$
begin
  if p_to is null or p_to = auth.uid() then return; end if;
  if p_kind = 'bazaar_talk' and exists (
    select 1 from public.notifications n
     where n.recipient = p_to and n.kind = 'bazaar_talk'
       and n.body = p_id::text and n.read_at is null) then
    return;
  end if;
  insert into public.notifications (recipient, kind, actor, actor_name, body)
  values (p_to, p_kind, auth.uid(), public.actor_name(), p_id::text);
end;
$fn$;

create or replace function public.bazaar_tell_judges(p_kind text, p_id bigint)
returns void
language plpgsql security definer set search_path = public
as $fn$
declare
  j uuid;
begin
  for j in select p.id from public.profiles p
            where p.is_admin or coalesce(p.is_staff, false) loop
    perform public.bazaar_tell(j, p_kind, p_id);
  end loop;
end;
$fn$;

create or replace function public.bazaar_log(p_deal bigint, p_what text, p_detail text default null)
returns void
language sql security definer set search_path = public
as $fn$
  insert into public.bazaar_events (deal_id, actor, what, detail)
  values (p_deal, auth.uid(), p_what, left(p_detail, 500));
$fn$;

/* ── the seller's PromptPay ──────────────────────────────────────────────── */

create or replace function public.bazaar_payout_save(p_promptpay text, p_name text)
returns void
language plpgsql security definer set search_path = public
as $fn$
declare
  me uuid := public.bazaar_me();
  num text := regexp_replace(coalesce(p_promptpay, ''), '[^0-9]', '', 'g');
  nm text := btrim(coalesce(p_name, ''));
begin
  if num !~ '^([0-9]{10}|[0-9]{13}|[0-9]{15})$' then raise exception 'bazaar:promptpay'; end if;
  if char_length(nm) not between 2 and 80 then raise exception 'bazaar:account_name'; end if;
  insert into public.bazaar_payouts (user_id, promptpay, account_name)
  values (me, num, nm)
  on conflict (user_id) do update
    set promptpay = excluded.promptpay,
        account_name = excluded.account_name,
        changed_at = case
          when bazaar_payouts.promptpay = excluded.promptpay
           and bazaar_payouts.account_name = excluded.account_name
          then bazaar_payouts.changed_at else now() end;
end;
$fn$;

/* ── listing something ───────────────────────────────────────────────────── */

-- p_id null makes a new listing; a number edits the seller's own open one.
-- p_masked: the seller ticked that a ticket's QR and barcode are covered.
create or replace function public.bazaar_listing_save(
  p_id bigint, p_title text, p_category text, p_price integer, p_qty integer,
  p_details text, p_delivery text[], p_event_at timestamptz, p_face_value integer,
  p_photos text[], p_og text, p_masked boolean)
returns bigint
language plpgsql security definer set search_path = public
as $fn$
declare
  me uuid := public.bazaar_me();
  prof record;
  l record;
  pic text;
  shape text := '^' || me::text || '/[a-z0-9-]{8,80}\.(webp|jpg)$';
  new_id bigint;
  ends timestamptz;
begin
  if not exists (select 1 from public.bazaar_payouts where user_id = me) then
    raise exception 'bazaar:payout_first';
  end if;
  if p_category not in ('ticket', 'collect', 'service', 'other') then raise exception 'bazaar:category'; end if;
  if char_length(btrim(coalesce(p_title, ''))) not between 3 and 90 then raise exception 'bazaar:title'; end if;
  if char_length(coalesce(p_details, '')) > 2000 then raise exception 'bazaar:details'; end if;
  if public.bazaar_game_words(p_title) or public.bazaar_game_words(p_details) then
    raise exception 'bazaar:game_goods';
  end if;
  if p_price is null or p_price not between 1 and 1000000 then raise exception 'bazaar:price'; end if;
  if p_qty is null or p_qty not between 1 and 99 then raise exception 'bazaar:qty'; end if;
  if p_delivery is null or cardinality(p_delivery) not between 1 and 3
     or not p_delivery <@ array['meet', 'post', 'online'] then raise exception 'bazaar:delivery'; end if;
  if p_face_value is not null and p_face_value not between 1 and 1000000 then raise exception 'bazaar:face_value'; end if;
  if p_photos is null or cardinality(p_photos) not between 1 and 6 then raise exception 'bazaar:photos'; end if;
  foreach pic in array p_photos loop
    if pic is null or pic !~ shape then raise exception 'bazaar:photos'; end if;
  end loop;
  if p_og is not null and p_og !~ shape then raise exception 'bazaar:photos'; end if;
  if p_category = 'ticket' then
    if p_event_at is null or p_event_at <= now() then raise exception 'bazaar:event_date'; end if;
    if p_event_at > now() + interval '400 days' then raise exception 'bazaar:event_date'; end if;
    if not coalesce(p_masked, false) then raise exception 'bazaar:mask'; end if;
    if p_face_value is null then raise exception 'bazaar:face_value'; end if;
    ends := p_event_at;
  else
    ends := now() + interval '30 days';
  end if;

  if p_id is null then
    -- Two tabs posting at once must not both find room under the caps.
    perform pg_advisory_xact_lock(hashtext('bazaar:seller:' || me::text));
    if (select count(*) from public.bazaar_listings
         where seller = me and status = 'open' and ends_at > now()) >= 10 then
      raise exception 'bazaar:too_many_open';
    end if;
    if (select count(*) from public.bazaar_listings
         where seller = me and created_at > now() - interval '1 day') >= 20 then
      raise exception 'bazaar:too_many_today';
    end if;
    select character_id, coalesce(character_name, display_name, 'Member') as name
      into prof from public.profiles where id = me;
    insert into public.bazaar_listings (
      seller, seller_character, seller_name, title, category, price, qty, details,
      delivery, event_at, face_value, photos, og, ends_at)
    values (me, prof.character_id, prof.name, btrim(p_title), p_category, p_price, p_qty,
            coalesce(p_details, ''), p_delivery,
            case when p_category = 'ticket' then p_event_at end,
            p_face_value, p_photos, p_og, ends)
    returning id into new_id;
    return new_id;
  end if;

  select * into l from public.bazaar_listings where id = p_id for update;
  if not found or l.seller <> me then raise exception 'bazaar:not_yours'; end if;
  if l.status <> 'open' then raise exception 'bazaar:not_open'; end if;
  if p_qty < l.held + l.sold then raise exception 'bazaar:qty_below_taken'; end if;
  update public.bazaar_listings
     set title = btrim(p_title), category = p_category, price = p_price, qty = p_qty,
         details = coalesce(p_details, ''), delivery = p_delivery,
         event_at = case when p_category = 'ticket' then p_event_at end,
         face_value = p_face_value, photos = p_photos, og = p_og,
         ends_at = ends, updated_at = now()
   where id = p_id;
  return p_id;
end;
$fn$;

-- The seller takes it down, or a judge does. Deals already going carry on.
create or replace function public.bazaar_listing_close(p_id bigint)
returns void
language plpgsql security definer set search_path = public
as $fn$
declare
  me uuid := auth.uid();
  l record;
begin
  if me is null then raise exception 'bazaar:signin'; end if;
  select * into l from public.bazaar_listings where id = p_id for update;
  if not found then raise exception 'bazaar:no_listing'; end if;
  if l.seller <> me and not public.bazaar_judge() then raise exception 'bazaar:not_yours'; end if;
  update public.bazaar_listings set status = 'closed', updated_at = now()
   where id = p_id and status = 'open';
  -- Requests nobody answered go with it.
  update public.bazaar_deals set status = 'declined', closed_at = now(), updated_at = now()
   where listing_id = p_id and status = 'asked';
end;
$fn$;

create or replace function public.bazaar_report(p_listing bigint, p_reason text)
returns void
language plpgsql security definer set search_path = public
as $fn$
declare
  me uuid := public.bazaar_me();
  l record;
  n integer;
begin
  if char_length(btrim(coalesce(p_reason, ''))) not between 1 and 300 then raise exception 'bazaar:reason'; end if;
  select * into l from public.bazaar_listings where id = p_listing for update;
  if not found or l.status = 'hidden' then raise exception 'bazaar:no_listing'; end if;
  if l.seller = me then raise exception 'bazaar:own_listing'; end if;
  insert into public.bazaar_reports (listing_id, reporter, reason)
  values (p_listing, me, btrim(p_reason))
  on conflict (listing_id, reporter) do nothing;
  if not found then return; end if;
  select count(*) into n from public.bazaar_reports where listing_id = p_listing;
  update public.bazaar_listings set reports = n where id = p_listing;
  if n >= 3 and l.status = 'open' then
    update public.bazaar_listings
       set status = 'hidden', hidden_reason = 'reports', updated_at = now()
     where id = p_listing;
    perform public.bazaar_tell_judges('bazaar_report', p_listing);
  end if;
end;
$fn$;

/* ── a deal, step by step ────────────────────────────────────────────────── */

create or replace function public.bazaar_ask(p_listing bigint, p_qty integer, p_note text)
returns bigint
language plpgsql security definer set search_path = public
as $fn$
declare
  me uuid := public.bazaar_me();
  l record;
  prof record;
  q integer := coalesce(p_qty, 1);
  new_id bigint;
begin
  if char_length(coalesce(p_note, '')) > 300 then raise exception 'bazaar:note'; end if;
  -- One buyer's requests are counted one at a time (the cap of three), and
  -- the listing is read under a share lock, so a close in between is seen.
  perform pg_advisory_xact_lock(hashtext('bazaar:buyer:' || me::text));
  select * into l from public.bazaar_listings where id = p_listing for share;
  if not found or l.status <> 'open' or l.ends_at <= now() then raise exception 'bazaar:not_open'; end if;
  if l.seller = me then raise exception 'bazaar:own_listing'; end if;
  if exists (select 1 from public.bazaar_bans b where b.user_id = l.seller) then raise exception 'bazaar:not_open'; end if;
  if q not between 1 and 99 or q > l.qty - l.held - l.sold then raise exception 'bazaar:qty'; end if;
  if (select count(*) from public.bazaar_deals d
       where d.buyer = me and (d.status = 'asked' or d.status = 'accepted')) >= 3 then
    raise exception 'bazaar:too_many_unpaid';
  end if;
  if exists (select 1 from public.bazaar_deals d
              where d.listing_id = p_listing and d.buyer = me
                and d.status in ('asked', 'accepted', 'paid', 'confirmed', 'sent', 'disputed')) then
    raise exception 'bazaar:already_asked';
  end if;
  select character_id, coalesce(character_name, display_name, 'Member') as name
    into prof from public.profiles where id = me;
  insert into public.bazaar_deals (listing_id, seller, buyer, buyer_character, buyer_name,
                                   qty, unit_price, total, note)
  values (p_listing, l.seller, me, prof.character_id, prof.name, q, l.price, q * l.price,
          btrim(coalesce(p_note, '')))
  returning id into new_id;
  perform public.bazaar_log(new_id, 'asked', q::text);
  perform public.bazaar_tell(l.seller, 'bazaar_ask', new_id);
  return new_id;
end;
$fn$;

-- A hold that ran out (or a request nobody answered): the quantity goes back.
create or replace function public.bazaar_lapse(p_deal bigint)
returns void
language plpgsql security definer set search_path = public
as $fn$
declare
  d record;
begin
  select * into d from public.bazaar_deals where id = p_deal for update;
  -- Checked again under the lock: the sweep picked this deal a moment ago,
  -- and a seller who accepted since has given it a fresh six hours.
  if not found
     or not ((d.status = 'accepted' and d.hold_until + interval '15 minutes' < now())
             or (d.status = 'asked' and d.asked_at < now() - interval '3 days')) then
    return;
  end if;
  if d.status = 'accepted' then
    update public.bazaar_listings set held = greatest(held - d.qty, 0), updated_at = now()
     where id = d.listing_id;
  end if;
  update public.bazaar_deals set status = 'lapsed', closed_at = now(), updated_at = now()
   where id = p_deal;
  insert into public.bazaar_events (deal_id, actor, what) values (p_deal, null, 'lapsed');
  insert into public.notifications (recipient, kind, body)
  select r, 'bazaar_lapse', p_deal::text
    from unnest(case when d.status = 'accepted' then array[d.buyer, d.seller] else array[d.buyer] end) r;
end;
$fn$;

-- Every step but the slip. Whose turn it is decides who may take it.
create or replace function public.bazaar_step(p_deal bigint, p_step text, p_text text default null)
returns text
language plpgsql security definer set search_path = public
as $fn$
declare
  me uuid := public.bazaar_me();
  d record;
  l record;
  pay record;
  is_buyer boolean;
  is_seller boolean;
  said text := nullif(btrim(coalesce(p_text, '')), '');
  until timestamptz;
begin
  select * into d from public.bazaar_deals where id = p_deal for update;
  if not found then raise exception 'bazaar:no_deal'; end if;
  is_buyer := d.buyer = me;
  is_seller := d.seller = me;
  if not (is_buyer or is_seller) then raise exception 'bazaar:not_yours'; end if;
  select * into l from public.bazaar_listings where id = d.listing_id for update;

  -- A hold past its time (and a quarter of an hour's grace for a transfer
  -- already on its way) has gone, whatever the sweep has got round to. Said
  -- by the answer, not by an exception, which would roll the lapse back.
  if d.status = 'accepted' and d.hold_until + interval '15 minutes' < now() then
    perform public.bazaar_lapse(p_deal);
    return 'lapsed';
  end if;

  if p_step = 'accept' then
    if not is_seller or d.status <> 'asked' then raise exception 'bazaar:not_now'; end if;
    if l.status <> 'open' or l.ends_at <= now() then raise exception 'bazaar:not_open'; end if;
    if d.qty > l.qty - l.held - l.sold then raise exception 'bazaar:qty'; end if;
    select * into pay from public.bazaar_payouts where user_id = me;
    if not found then raise exception 'bazaar:payout_first'; end if;
    update public.bazaar_listings set held = held + d.qty, updated_at = now() where id = l.id;
    update public.bazaar_deals
       set status = 'accepted', pay_to = pay.promptpay, pay_name = pay.account_name,
           hold_until = now() + interval '6 hours', accepted_at = now(), updated_at = now()
     where id = p_deal;
    perform public.bazaar_tell(d.buyer, 'bazaar_accept', p_deal);

  elsif p_step = 'decline' then
    if not is_seller or d.status <> 'asked' then raise exception 'bazaar:not_now'; end if;
    update public.bazaar_deals set status = 'declined', closed_at = now(), updated_at = now()
     where id = p_deal;
    perform public.bazaar_tell(d.buyer, 'bazaar_decline', p_deal);

  elsif p_step = 'cancel' then
    -- Before any money: the buyer while asking or holding, the seller once
    -- they have accepted (a request is declined, not cancelled). After a slip
    -- it is a dispute.
    if not ((is_buyer and d.status in ('asked', 'accepted')) or (is_seller and d.status = 'accepted')) then
      raise exception 'bazaar:not_now';
    end if;
    if d.status = 'accepted' then
      update public.bazaar_listings set held = greatest(held - d.qty, 0), updated_at = now() where id = l.id;
    end if;
    update public.bazaar_deals set status = 'cancelled', closed_at = now(), updated_at = now()
     where id = p_deal;
    perform public.bazaar_tell(case when is_buyer then d.seller else d.buyer end, 'bazaar_cancel', p_deal);

  elsif p_step = 'confirm' then
    if not is_seller or d.status <> 'paid' then raise exception 'bazaar:not_now'; end if;
    update public.bazaar_deals set status = 'confirmed', confirmed_at = now(), updated_at = now()
     where id = p_deal;
    perform public.bazaar_tell(d.buyer, 'bazaar_confirm', p_deal);

  elsif p_step = 'sent' then
    if not is_seller or d.status <> 'confirmed' then raise exception 'bazaar:not_now'; end if;
    if char_length(coalesce(said, '')) > 200 then raise exception 'bazaar:note'; end if;
    update public.bazaar_deals set status = 'sent', sent_at = now(), sent_note = said, updated_at = now()
     where id = p_deal;
    perform public.bazaar_tell(d.buyer, 'bazaar_sent', p_deal);

  elsif p_step = 'received' then
    if not is_buyer or d.status not in ('confirmed', 'sent') then raise exception 'bazaar:not_now'; end if;
    update public.bazaar_listings
       set held = greatest(held - d.qty, 0), sold = sold + d.qty, updated_at = now()
     where id = l.id;
    update public.bazaar_deals set status = 'done', done_at = now(), closed_at = now(), updated_at = now()
     where id = p_deal;
    perform public.bazaar_tell(d.seller, 'bazaar_done', p_deal);

  elsif p_step = 'dispute' then
    if char_length(coalesce(said, '')) not between 5 and 500 then raise exception 'bazaar:reason'; end if;
    -- A finished deal stays open to a dispute for three days, and a ticket's
    -- until two days after the event: a fake is found at the gate.
    until := greatest(d.done_at + interval '3 days', l.event_at + interval '48 hours');
    if not (d.status in ('accepted', 'paid', 'confirmed', 'sent')
            or (d.status = 'done' and now() < until)) then
      raise exception 'bazaar:not_now';
    end if;
    update public.bazaar_deals
       set disputed_from = d.status, status = 'disputed', dispute_reason = said,
           disputed_by = me, closed_at = null, updated_at = now()
     where id = p_deal;
    perform public.bazaar_tell(case when is_buyer then d.seller else d.buyer end, 'bazaar_dispute', p_deal);
    perform public.bazaar_tell_judges('bazaar_dispute', p_deal);

  else
    raise exception 'bazaar:bad_step';
  end if;

  perform public.bazaar_log(p_deal, p_step, said);
  return (select status from public.bazaar_deals where id = p_deal);
end;
$fn$;

-- The buyer's slip: 'ok', 'dup' (the reference was seen before) or 'lapsed'
-- (the hold ran out first). Sent again while the seller has not confirmed, to
-- put the right picture in. The QR reference is optional (the page reads it when
-- the phone can); a second deal with the same one is flagged, never refused,
-- so a bank that reuses references does not stop anybody.
drop function if exists public.bazaar_slip(bigint, text, text);
create or replace function public.bazaar_slip(p_deal bigint, p_path text, p_ref text)
returns text
language plpgsql security definer set search_path = public
as $fn$
declare
  me uuid := public.bazaar_me();
  d record;
  ref text := nullif(btrim(coalesce(p_ref, '')), '');
  dup boolean := false;
begin
  select * into d from public.bazaar_deals where id = p_deal for update;
  if not found or d.buyer <> me then raise exception 'bazaar:not_yours'; end if;
  if d.status = 'accepted' and d.hold_until + interval '15 minutes' < now() then
    perform public.bazaar_lapse(p_deal);
    return 'lapsed';
  end if;
  if d.status not in ('accepted', 'paid') then raise exception 'bazaar:not_now'; end if;
  if p_path is null or p_path !~ ('^' || me::text || '/[a-z0-9-]{8,80}\.(webp|jpg|png)$') then
    raise exception 'bazaar:slip';
  end if;
  if ref is not null and ref !~ '^[A-Za-z0-9]{6,64}$' then ref := null; end if;
  if ref is not null then
    -- Two deals sending the same reference at once: the second waits and sees the first.
    perform pg_advisory_xact_lock(hashtext('bazaar:slip:' || ref));
    dup := exists (select 1 from public.bazaar_deals x where x.slip_ref = ref and x.id <> p_deal);
  end if;
  update public.bazaar_deals
     set old_slips = case when slip_path is not null and slip_path <> p_path
                          then old_slips || slip_path else old_slips end,
         slip_path = p_path, slip_ref = ref, slip_dup = dup, status = 'paid',
         paid_at = coalesce(paid_at, now()), updated_at = now()
   where id = p_deal;
  perform public.bazaar_log(p_deal, case when d.status = 'paid' then 'slip_again' else 'slip' end,
                            case when dup then 'reference seen before' end);
  if d.status = 'accepted' then perform public.bazaar_tell(d.seller, 'bazaar_paid', p_deal); end if;
  return case when dup then 'dup' else 'ok' end;
end;
$fn$;

create or replace function public.bazaar_say(p_deal bigint, p_body text)
returns bigint
language plpgsql security definer set search_path = public
as $fn$
declare
  judge boolean := public.bazaar_judge();
  me uuid := case when judge then auth.uid() else public.bazaar_me() end;
  d record;
  v_body text := btrim(coalesce(p_body, ''));
  new_id bigint;
begin
  select * into d from public.bazaar_deals where id = p_deal;
  if not found or not (d.buyer = me or d.seller = me or judge) then raise exception 'bazaar:not_yours'; end if;
  if char_length(v_body) not between 1 and 500 then raise exception 'bazaar:message'; end if;
  if (select count(*) from public.bazaar_messages m
       where m.author = me and m.at > now() - interval '1 hour') >= 60 then
    raise exception 'bazaar:slow_down';
  end if;
  insert into public.bazaar_messages (deal_id, author, author_name, body)
  values (p_deal, me, coalesce(public.actor_name(), 'Member'), v_body)
  returning id into new_id;
  update public.bazaar_deals set updated_at = now() where id = p_deal;
  if d.buyer <> me then perform public.bazaar_tell(d.buyer, 'bazaar_talk', p_deal); end if;
  if d.seller <> me then perform public.bazaar_tell(d.seller, 'bazaar_talk', p_deal); end if;
  return new_id;
end;
$fn$;

create or replace function public.bazaar_rate(p_deal bigint, p_good boolean, p_note text)
returns void
language plpgsql security definer set search_path = public
as $fn$
declare
  me uuid := public.bazaar_me();
  d record;
begin
  if p_good is null then raise exception 'bazaar:rating'; end if;
  if char_length(coalesce(p_note, '')) > 200 then raise exception 'bazaar:note'; end if;
  select * into d from public.bazaar_deals where id = p_deal;
  if not found or not (d.buyer = me or d.seller = me) then raise exception 'bazaar:not_yours'; end if;
  if d.status <> 'done' then raise exception 'bazaar:not_now'; end if;
  insert into public.bazaar_ratings (deal_id, rater, ratee, good, note)
  values (p_deal, me, case when d.buyer = me then d.seller else d.buyer end, p_good,
          btrim(coalesce(p_note, '')))
  on conflict (deal_id, rater) do nothing;
  if not found then raise exception 'bazaar:rated'; end if;
end;
$fn$;

/* ── the judges ──────────────────────────────────────────────────────────── */

-- p_outcome: 'done' (the deal stands), 'refund' (it is undone; the note says
-- what the seller gave back), 'resume' (the dispute is dropped).
create or replace function public.bazaar_settle(p_deal bigint, p_outcome text, p_note text)
returns void
language plpgsql security definer set search_path = public
as $fn$
declare
  me uuid := auth.uid();
  d record;
  v_note text := btrim(coalesce(p_note, ''));
begin
  if me is null or not public.bazaar_judge() then raise exception 'bazaar:judges_only'; end if;
  if char_length(v_note) not between 1 and 500 then raise exception 'bazaar:note'; end if;
  select * into d from public.bazaar_deals where id = p_deal for update;
  if not found or d.status <> 'disputed' then raise exception 'bazaar:not_now'; end if;
  if p_outcome = 'done' then
    if d.disputed_from <> 'done' then
      update public.bazaar_listings set held = greatest(held - d.qty, 0), sold = sold + d.qty, updated_at = now()
       where id = d.listing_id;
    end if;
    update public.bazaar_deals
       set status = 'done', done_at = coalesce(done_at, now()), closed_at = now(),
           settled_note = v_note, settled_by = me, updated_at = now()
     where id = p_deal;
  elsif p_outcome = 'refund' then
    if d.disputed_from = 'done' then
      update public.bazaar_listings set sold = greatest(sold - d.qty, 0), updated_at = now() where id = d.listing_id;
    else
      update public.bazaar_listings set held = greatest(held - d.qty, 0), updated_at = now() where id = d.listing_id;
    end if;
    update public.bazaar_deals
       set status = 'cancelled', closed_at = now(), settled_note = v_note, settled_by = me, updated_at = now()
     where id = p_deal;
  elsif p_outcome = 'resume' then
    update public.bazaar_deals
       set status = d.disputed_from,
           closed_at = case when d.disputed_from = 'done' then now() end,
           hold_until = case when d.disputed_from = 'accepted' then now() + interval '6 hours' else hold_until end,
           settled_note = v_note, settled_by = me, updated_at = now()
     where id = p_deal;
  else
    raise exception 'bazaar:bad_step';
  end if;
  perform public.bazaar_log(p_deal, 'settled_' || p_outcome, v_note);
  perform public.bazaar_tell(d.buyer, 'bazaar_settle', p_deal);
  perform public.bazaar_tell(d.seller, 'bazaar_settle', p_deal);
end;
$fn$;

create or replace function public.bazaar_hide(p_listing bigint, p_hide boolean, p_reason text)
returns void
language plpgsql security definer set search_path = public
as $fn$
begin
  if auth.uid() is null or not public.bazaar_judge() then raise exception 'bazaar:judges_only'; end if;
  if p_hide then
    update public.bazaar_listings
       set status = 'hidden', hidden_reason = left(coalesce(nullif(btrim(p_reason), ''), 'judge'), 300),
           updated_at = now()
     where id = p_listing and status <> 'hidden';
  else
    update public.bazaar_listings
       set status = case when ends_at > now() then 'open' else 'closed' end,
           hidden_reason = null, updated_at = now()
     where id = p_listing and status = 'hidden';
  end if;
end;
$fn$;

-- Out of the market: their open listings are hidden and their unanswered
-- requests declined. Deals already paid stay, for a judge to see through.
create or replace function public.bazaar_ban(p_user uuid, p_ban boolean, p_reason text)
returns void
language plpgsql security definer set search_path = public
as $fn$
declare
  me uuid := auth.uid();
begin
  if me is null or not public.bazaar_judge() then raise exception 'bazaar:judges_only'; end if;
  if p_ban then
    if char_length(btrim(coalesce(p_reason, ''))) not between 1 and 300 then raise exception 'bazaar:reason'; end if;
    insert into public.bazaar_bans (user_id, reason, banned_by) values (p_user, btrim(p_reason), me)
    on conflict (user_id) do update set reason = excluded.reason, banned_by = me, banned_at = now();
    update public.bazaar_listings
       set status = 'hidden', hidden_reason = 'banned', updated_at = now()
     where seller = p_user and status = 'open';
    update public.bazaar_deals set status = 'declined', closed_at = now(), updated_at = now()
     where (seller = p_user or buyer = p_user) and status = 'asked';
  else
    delete from public.bazaar_bans where user_id = p_user;
  end if;
end;
$fn$;

/* ── what anybody may read about a trader: counts, never who ─────────────── */

create or replace function public.bazaar_people(p_ids uuid[])
returns table (user_id uuid, sold integer, buyers integer, bought integer,
               good integer, bad integer, verified_days integer, disputes integer, banned boolean)
language sql stable security definer set search_path = public
as $fn$
  select u,
         (select count(*)::int from public.bazaar_deals d where d.seller = u and d.status = 'done'),
         (select count(distinct d.buyer)::int from public.bazaar_deals d where d.seller = u and d.status = 'done'),
         (select count(*)::int from public.bazaar_deals d where d.buyer = u and d.status = 'done'),
         (select count(*)::int from public.bazaar_ratings r where r.ratee = u and r.good),
         (select count(*)::int from public.bazaar_ratings r where r.ratee = u and not r.good),
         (select greatest(0, extract(day from now() - p.character_verified_at))::int
            from public.profiles p where p.id = u),
         (select count(*)::int from public.bazaar_deals d
           where (d.seller = u or d.buyer = u) and d.status = 'disputed'),
         exists (select 1 from public.bazaar_bans b where b.user_id = u)
    from unnest(p_ids[1:60]) u;
$fn$;

/* ── the clock ───────────────────────────────────────────────────────────── */

create or replace function public.bazaar_sweep()
returns integer
language plpgsql security definer set search_path = public
as $fn$
declare
  n integer := 0;
  i bigint;
  lid bigint;
  q integer;
begin
  -- Holds that ran out, and requests nobody answered in three days.
  for i in select id from public.bazaar_deals
            where (status = 'accepted' and hold_until + interval '15 minutes' < now())
               or (status = 'asked' and asked_at < now() - interval '3 days')
            order by id limit 200 loop
    perform public.bazaar_lapse(i);
    n := n + 1;
  end loop;
  -- Sent and never said received: done a week on, or two days after a
  -- ticket's event, whichever is later.
  for i in select d.id from public.bazaar_deals d
             join public.bazaar_listings l on l.id = d.listing_id
            where d.status = 'sent'
              and now() > greatest(d.sent_at + interval '7 days', l.event_at + interval '48 hours')
            order by d.id limit 200 loop
    -- Still 'sent' when it is written: a dispute raised a moment ago wins.
    update public.bazaar_deals set status = 'done', done_at = now(), closed_at = now(), updated_at = now()
     where id = i and status = 'sent'
    returning listing_id, qty into lid, q;
    if found then
      update public.bazaar_listings
         set held = greatest(held - q, 0), sold = sold + q, updated_at = now()
       where id = lid;
      insert into public.bazaar_events (deal_id, actor, what) values (i, null, 'done_by_clock');
      n := n + 1;
    end if;
  end loop;
  update public.bazaar_listings set status = 'closed', updated_at = now()
   where status = 'open' and ends_at <= now();
  return n;
end;
$fn$;

-- The slips due to go, the replaced ones with them: for the site's sweep,
-- with the service key only. One row a file.
create or replace function public.bazaar_slips_due(p_limit integer default 50)
returns table (id bigint, slip_path text)
language sql stable security definer set search_path = public
as $fn$
  select due.id, f.path
    from (select d.id, d.slip_path, d.old_slips from public.bazaar_deals d
           where (d.slip_path is not null or cardinality(d.old_slips) > 0)
             and d.status in ('done', 'cancelled', 'lapsed', 'declined')
             and d.closed_at < now() - interval '90 days'
           order by d.closed_at
           limit least(greatest(coalesce(p_limit, 50), 1), 200)) due
    cross join lateral unnest(array_remove(due.old_slips || due.slip_path, null)) as f(path);
$fn$;

create or replace function public.bazaar_slips_gone(p_ids bigint[])
returns integer
language plpgsql security definer set search_path = public
as $fn$
declare
  n integer;
begin
  update public.bazaar_deals
     set slip_path = null, old_slips = '{}', slip_gone_at = now()
   where id = any (p_ids)
     and (slip_path is not null or cardinality(old_slips) > 0)
     and status in ('done', 'cancelled', 'lapsed', 'declined')
     and closed_at < now() - interval '90 days';
  get diagnostics n = row_count;
  return n;
end;
$fn$;

/* ── who may call what ───────────────────────────────────────────────────── */

revoke execute on function public.bazaar_judge() from public;
grant execute on function public.bazaar_judge() to anon, authenticated;
revoke execute on function public.bazaar_people(uuid[]) from public;
grant execute on function public.bazaar_people(uuid[]) to anon, authenticated;
revoke execute on function public.bazaar_game_words(text) from public;
grant execute on function public.bazaar_game_words(text) to anon, authenticated;

revoke execute on function public.bazaar_payout_save(text, text) from public, anon;
revoke execute on function public.bazaar_listing_save(bigint, text, text, integer, integer, text, text[], timestamptz, integer, text[], text, boolean) from public, anon;
revoke execute on function public.bazaar_listing_close(bigint) from public, anon;
revoke execute on function public.bazaar_report(bigint, text) from public, anon;
revoke execute on function public.bazaar_ask(bigint, integer, text) from public, anon;
revoke execute on function public.bazaar_step(bigint, text, text) from public, anon;
revoke execute on function public.bazaar_slip(bigint, text, text) from public, anon;
revoke execute on function public.bazaar_say(bigint, text) from public, anon;
revoke execute on function public.bazaar_rate(bigint, boolean, text) from public, anon;
revoke execute on function public.bazaar_settle(bigint, text, text) from public, anon;
revoke execute on function public.bazaar_hide(bigint, boolean, text) from public, anon;
revoke execute on function public.bazaar_ban(uuid, boolean, text) from public, anon;
grant execute on function public.bazaar_payout_save(text, text) to authenticated;
grant execute on function public.bazaar_listing_save(bigint, text, text, integer, integer, text, text[], timestamptz, integer, text[], text, boolean) to authenticated;
grant execute on function public.bazaar_listing_close(bigint) to authenticated;
grant execute on function public.bazaar_report(bigint, text) to authenticated;
grant execute on function public.bazaar_ask(bigint, integer, text) to authenticated;
grant execute on function public.bazaar_step(bigint, text, text) to authenticated;
grant execute on function public.bazaar_slip(bigint, text, text) to authenticated;
grant execute on function public.bazaar_say(bigint, text) to authenticated;
grant execute on function public.bazaar_rate(bigint, boolean, text) to authenticated;
grant execute on function public.bazaar_settle(bigint, text, text) to authenticated;
grant execute on function public.bazaar_hide(bigint, boolean, text) to authenticated;
grant execute on function public.bazaar_ban(uuid, boolean, text) to authenticated;

-- Inside only: called by the functions above, never from a browser.
revoke execute on function public.bazaar_me() from public, anon, authenticated;
revoke execute on function public.bazaar_tell(uuid, text, bigint) from public, anon, authenticated;
revoke execute on function public.bazaar_tell_judges(text, bigint) from public, anon, authenticated;
revoke execute on function public.bazaar_log(bigint, text, text) from public, anon, authenticated;
revoke execute on function public.bazaar_lapse(bigint) from public, anon, authenticated;
revoke execute on function public.bazaar_sweep() from public, anon, authenticated;
revoke execute on function public.bazaar_slips_due(integer) from public, anon, authenticated;
revoke execute on function public.bazaar_slips_gone(bigint[]) from public, anon, authenticated;
grant execute on function public.bazaar_slips_due(integer) to service_role;
grant execute on function public.bazaar_slips_gone(bigint[]) to service_role;

/* ── the buckets ─────────────────────────────────────────────────────────── */

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bazaar', 'bazaar', true, 5242880, array['image/webp', 'image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bazaar-slips', 'bazaar-slips', false, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Pictures: into your own folder, if you may trade. Public by address; no
-- select policy, so nobody lists the bucket. You may delete your own.
drop policy if exists bazaar_files_add on storage.objects;
create policy bazaar_files_add on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'bazaar'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.verified_character())
    and not exists (select 1 from public.bazaar_bans b where b.user_id = (select auth.uid()))
  );
drop policy if exists bazaar_files_drop on storage.objects;
create policy bazaar_files_drop on storage.objects
  for delete to authenticated
  using (bucket_id = 'bazaar' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Slips: the buyer puts one in their own folder; the buyer, the deal's seller
-- and the judges read it. Nobody deletes one but the service key.
drop policy if exists bazaar_slips_add on storage.objects;
create policy bazaar_slips_add on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'bazaar-slips'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.verified_character())
  );
drop policy if exists bazaar_slips_read on storage.objects;
create policy bazaar_slips_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'bazaar-slips'
    and ((storage.foldername(name))[1] = (select auth.uid())::text
         or exists (select 1 from public.bazaar_deals d
                     where d.slip_path = objects.name and d.seller = (select auth.uid()))
         or (select public.bazaar_judge()))
  );

/* ── every ten minutes ───────────────────────────────────────────────────── */

do $cron$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('bazaar-sweep', '*/10 * * * *', 'select public.bazaar_sweep()');
  end if;
end;
$cron$;

notify pgrst, 'reload schema';

-- ─── What it should say afterwards ───────────────────────────────────────
--
--   select tablename, rowsecurity from pg_tables
--    where tablename like 'bazaar%' order by tablename;
--   -- eight rows, all true: bazaar_bans, bazaar_deals, bazaar_events,
--   -- bazaar_listings, bazaar_messages, bazaar_payouts, bazaar_ratings, bazaar_reports
--
--   select grantee, table_name, privilege_type from information_schema.role_table_grants
--    where table_name like 'bazaar%' and grantee in ('anon', 'authenticated')
--    order by table_name, grantee;
--   -- SELECT only: anon on bazaar_listings; authenticated on all eight
--
--   select id, public, file_size_limit from storage.buckets where id like 'bazaar%' order by id;
--   -- bazaar true 5242880; bazaar-slips false 5242880
--
--   select jobname, schedule from cron.job where jobname = 'bazaar-sweep';
--   -- bazaar-sweep */10 * * * *
