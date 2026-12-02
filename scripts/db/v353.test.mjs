/*
 * v353 — the baht flea market, dry-run under PGlite (fc-migration skill).
 *
 *   cp E:/NinenineProject/fcnext/.claude/skills/fc-migration/scripts/*.mjs <bench>
 *   node v353.test.mjs           (from the bench, with FC_REPO pointing at the worktree)
 *
 * MIGRATION_FILE lets mutate.mjs hand in a deliberately broken copy.
 */
import { readFileSync } from "node:fs";
import { migration, supabaseLike, refused, U } from "./pglite-harness.mjs";
import { bareWrites } from "./bare-writes.mjs";

// The file is gone from supabase/ since it ran (2026-12-02): migration(353) reads it back from git history.
const FILE = process.env.MIGRATION_FILE ? readFileSync(process.env.MIGRATION_FILE, "utf8") : migration(353);

// What v353 leans on, as it stands live (v279's staff, the bell, actor_name),
// worst case: members may write any notification they like.
const extra = `
alter table public.profiles add column if not exists is_staff boolean not null default false;
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select p.is_staff from public.profiles p where p.id = (select auth.uid())), false) $$;
revoke execute on function public.is_staff() from public, anon;
grant execute on function public.is_staff() to authenticated;
create or replace function public.actor_name() returns text
language sql stable security definer set search_path = public as $$
  select coalesce(character_name, display_name, discord_username) from public.profiles where id = auth.uid() $$;
create table public.notifications (
  id bigint generated always as identity primary key,
  recipient uuid not null, kind text not null, actor uuid, actor_name text,
  post_id bigint, party_id bigint, body text,
  created_at timestamptz not null default now(), read_at timestamptz);
alter table public.notifications enable row level security;
create policy n_any on public.notifications for insert to authenticated with check (true);
create policy n_mine on public.notifications for select to authenticated using (recipient = auth.uid());
`;

const t = await supabaseLike({ extra });
await t.runTwice(FILE, "v353");

const has = (r, code) => typeof r.error === "string" && r.error.includes(code);
const pic = (who, n = 1) => `${who}/pic-${String(n).padStart(4, "0")}-abcd.webp`;
const later = "now() + interval '20 days'";
const save = (who, o = {}) => t.as(who, `select public.bazaar_listing_save($1, $2, $3, $4, $5, $6, $7, ${o.event ?? "null"}, $8, $9, $10, $11) as id`, [
  o.id ?? null, o.title ?? "Plush rabbit, hand made", o.category ?? "collect", o.price ?? 350, o.qty ?? 2,
  o.details ?? "25 cm", o.delivery ?? ["meet", "post"], o.face ?? null, o.photos ?? [pic(who)], o.og ?? null, o.masked ?? false]);
const step = (who, deal, s, text = null) => t.as(who, `select public.bazaar_step($1, $2, $3) as s`, [deal, s, text]);
const deal = async (id) => (await t.sql(`select * from bazaar_deals where id = $1`, [id])).rows[0];
const listing = async (id) => (await t.sql(`select * from bazaar_listings where id = $1`, [id])).rows[0];
const bells = async (who, kind) => (await t.sql(`select count(*)::int n from notifications where recipient = $1 and kind = $2`, [who, kind])).rows[0].n;

t.section("what it should say afterwards");
let v = await t.sql(`select tablename, rowsecurity from pg_tables where tablename like 'bazaar%' order by tablename`);
t.check("eight tables, row-level security on each",
  v.rows.length === 8 && v.rows.every((r) => r.rowsecurity === true), v.rows);
v = await t.sql(`select grantee, table_name, privilege_type from information_schema.role_table_grants
                  where table_name like 'bazaar%' and grantee in ('anon', 'authenticated') order by table_name, grantee`);
t.check("SELECT only, anon on listings alone",
  v.rows.every((r) => r.privilege_type === "SELECT")
  && v.rows.filter((r) => r.grantee === "anon").map((r) => r.table_name).join() === "bazaar_listings"
  && v.rows.filter((r) => r.grantee === "authenticated").length === 8, v.rows);
v = await t.sql(`select id, public, file_size_limit from storage.buckets where id like 'bazaar%' order by id`);
t.check("two buckets: pictures public, slips private, 5 MB",
  v.rows.map((b) => `${b.id} ${b.public} ${b.file_size_limit}`).join(", ") === "bazaar true 5242880, bazaar-slips false 5242880", v.rows);

const bare = await bareWrites((q) => t.sql(q).then((r) => r.rows));
t.check("no function writes to a table with no WHERE", bare.length === 0, bare);

t.section("the PromptPay");
let r = await t.as("anon", `select public.bazaar_payout_save('0812345678', 'Mira S')`);
t.check("anon may not call it", r.code === "42501", r);
r = await t.as(U.unver, `select public.bazaar_payout_save('0812345678', 'Unver')`);
t.check("an unproved character is refused", has(r, "bazaar:verify"), r);
r = await t.as(U.nochar, `select public.bazaar_payout_save('0812345678', 'Nobody')`);
t.check("an account with no character is refused", has(r, "bazaar:verify"), r);
r = await t.as(U.m1, `select public.bazaar_payout_save('081-234-5678', 'Mira S')`);
t.check("a member saves theirs (dashes taken out)", !r.error, r);
r = await t.as(U.m1, `select public.bazaar_payout_save('12345', 'Mira S')`);
t.check("a number of the wrong length is refused", has(r, "bazaar:promptpay"), r);
r = await t.as(U.m2, `select count(*)::int n from bazaar_payouts`);
t.check("nobody reads another member's PromptPay", r.rows?.[0]?.n === 0, r);
r = await t.as(U.m1, `select promptpay from bazaar_payouts`);
t.check("its owner reads it, digits only", r.rows?.[0]?.promptpay === "0812345678", r);
r = await t.as(U.m1, `insert into bazaar_payouts (user_id, promptpay, account_name) values ($1, '0999999999', 'x')`, [U.m2]);
t.check("no writing the table straight", refused(r), r);

t.section("listing");
r = await save(U.m2);
t.check("no listing before a PromptPay is saved", has(r, "bazaar:payout_first"), r);
await t.as(U.m2, `select public.bazaar_payout_save('0898765432', 'Member Two')`);
await t.as(U.guest, `select public.bazaar_payout_save('1234567890123', 'Guest Three')`);
r = await save(U.m1, { photos: [pic(U.m2)] });
t.check("a picture from somebody else's folder is refused", has(r, "bazaar:photos"), r);
r = await save(U.m1, { photos: ["../etc/passwd"] });
t.check("a path that is not a picture is refused", has(r, "bazaar:photos"), r);
r = await save(U.m1, { title: "ขาย Gil 10M ราคาถูก" });
t.check("game goods in the title are refused", has(r, "bazaar:game_goods"), r);
r = await save(U.m1, { details: "แถม popoto 5 ลูก" });
t.check("and in the details", has(r, "bazaar:game_goods"), r);
r = await save(U.m1, { category: "ticket" });
t.check("a ticket needs its event date", has(r, "bazaar:event_date"), r);
r = await save(U.m1, { category: "ticket", event: later });
t.check("and the QR covered", has(r, "bazaar:mask"), r);
r = await save(U.m1, { category: "ticket", event: later, masked: true });
t.check("and its face value", has(r, "bazaar:face_value"), r);
r = await save(U.m1, { category: "ticket", event: later, masked: true, title: "Moonlight Fest zone B2", price: 2500, qty: 2, face: 2800 });
t.check("a ticket listing goes up", !r.error && r.rows?.[0]?.id > 0, r);
const ticket = r.rows?.[0]?.id;
r = await save(U.m1);
const plush = r.rows?.[0]?.id;
t.check("a second listing goes up", !r.error && plush > 0, r);
let L = await listing(ticket);
t.check("ends at the event, seller and character copied in",
  L.seller_name === "Member One" && Number(L.seller_character) === 2001 && L.face_value === 2800, L);
r = await t.as(U.m1, `insert into bazaar_listings (seller, seller_character, seller_name, title, category, price, qty, delivery, photos, ends_at)
                      values ($1, 2001, 'x', 'xxxx', 'other', 1, 1, '{meet}', $2, now() + interval '1 day')`, [U.m1, [pic(U.m1)]]);
t.check("no inserting into the table straight", refused(r), r);
r = await t.as(U.m1, `update bazaar_listings set price = 1 where id = $1`, [ticket]);
t.check("no updating it straight", refused(r) && (await listing(ticket)).price === 2500, r);
r = await save(U.m2, { id: ticket });
t.check("nobody edits somebody else's listing", has(r, "bazaar:not_yours"), r);
r = await t.as("anon", `select id, title from bazaar_listings order by id`);
t.check("anon reads what is up (a shared link opens)", r.rows?.length === 2, r);
for (let i = 1; i <= 9; i++) await save(U.m2, { title: `Thing number ${i}` });
r = await save(U.m2, { title: "Thing number 10" });
t.check("ten open listings at the most", !r.error, r);
r = await save(U.m2, { title: "Thing number 11" });
t.check("the eleventh open one is refused", has(r, "bazaar:too_many_open"), r);

t.section("asking to buy");
r = await t.as(U.m1, `select public.bazaar_ask($1, 1, '') as id`, [ticket]);
t.check("nobody buys their own", has(r, "bazaar:own_listing"), r);
r = await t.as(U.unver, `select public.bazaar_ask($1, 1, '') as id`, [ticket]);
t.check("an unproved character cannot ask", has(r, "bazaar:verify"), r);
r = await t.as("anon", `select public.bazaar_ask($1, 1, '') as id`, [ticket]);
t.check("anon cannot ask", r.code === "42501", r);
r = await t.as(U.m2, `select public.bazaar_ask($1, 3, '') as id`, [ticket]);
t.check("more than there are is refused", has(r, "bazaar:qty"), r);
r = await t.as(U.m2, `select public.bazaar_ask($1, 2, 'สนใจครับ') as id`, [ticket]);
const d1 = r.rows?.[0]?.id;
t.check("a member asks for two", !r.error && d1 > 0, r);
r = await t.as(U.m2, `select public.bazaar_ask($1, 1, '') as id`, [ticket]);
t.check("one live deal per listing per buyer", has(r, "bazaar:already_asked"), r);
t.check("the seller is told", (await bells(U.m1, "bazaar_ask")) === 1);
r = await t.as(U.guest, `select count(*)::int n from bazaar_deals`);
t.check("somebody else cannot see the deal", r.rows?.[0]?.n === 0, r);
r = await t.as(U.m2, `select pay_to from bazaar_deals where id = $1`, [d1]);
t.check("the buyer sees it, no PromptPay before accept", r.rows?.length === 1 && r.rows[0].pay_to === null, r);

t.section("accepting, paying, sending, receiving");
r = await step(U.m2, d1, "accept");
t.check("the buyer cannot accept", has(r, "bazaar:not_now"), r);
r = await step(U.guest, d1, "accept");
t.check("a stranger cannot", has(r, "bazaar:not_yours"), r);
r = await step(U.m1, d1, "accept");
let D = await deal(d1);
t.check("the seller accepts: PromptPay copied, held for six hours",
  r.rows?.[0]?.s === "accepted" && D.pay_to === "0812345678" && D.pay_name === "Mira S"
  && new Date(D.hold_until) - Date.now() > 5.9 * 3600e3, { r, D });
t.check("the two tickets are held", (await listing(ticket)).held === 2);
t.check("the buyer is told", (await bells(U.m2, "bazaar_accept")) === 1);
await t.as(U.m1, `select public.bazaar_payout_save('0800000000', 'Somebody Else')`);
D = await deal(d1);
t.check("a PromptPay changed after accept does not change the deal", D.pay_to === "0812345678", D);
r = await t.as(U.guest, `select public.bazaar_ask($1, 1, '') as id`, [ticket]);
t.check("nothing left for a third person", has(r, "bazaar:qty"), r);
r = await t.as(U.m2, `select public.bazaar_slip($1, $2, 'ABC123XYZ') as dup`, [d1, `${U.m1}/slip-0001.webp`]);
t.check("a slip from somebody else's folder is refused", has(r, "bazaar:slip"), r);
const slip1 = `${U.m2}/slip-0001-aaaa.webp`;
r = await t.as(U.m2, `select public.bazaar_slip($1, $2, 'ABC123XYZ') as dup`, [d1, slip1]);
t.check("the buyer sends the slip", !r.error && r.rows?.[0]?.dup === "ok" && (await deal(d1)).status === "paid", r);
t.check("the seller is told", (await bells(U.m1, "bazaar_paid")) === 1);
r = await step(U.m2, d1, "confirm");
t.check("the buyer cannot confirm the money", has(r, "bazaar:not_now"), r);
r = await step(U.m1, d1, "cancel");
t.check("nobody cancels after a slip (it is a dispute)", has(r, "bazaar:not_now"), r);
r = await step(U.m1, d1, "confirm");
t.check("the seller confirms the money", r.rows?.[0]?.s === "confirmed", r);
r = await step(U.m1, d1, "sent", "EMS EE123456789TH");
t.check("and sends", r.rows?.[0]?.s === "sent" && (await deal(d1)).sent_note === "EMS EE123456789TH", r);
r = await step(U.m1, d1, "received");
t.check("only the buyer says received", has(r, "bazaar:not_now"), r);
r = await step(U.m2, d1, "received");
L = await listing(ticket);
t.check("the buyer says received: done, held → sold",
  r.rows?.[0]?.s === "done" && L.held === 0 && L.sold === 2, { r, L });
r = await t.as(U.m2, `select what from bazaar_events where deal_id = $1 order by id`, [d1]);
t.check("every step is in the log",
  r.rows?.map((e) => e.what).join() === "asked,accept,slip,confirm,sent,received", r);
r = await t.as(U.m2, `update bazaar_events set what = 'x' where deal_id = $1`, [d1]);
t.check("nobody edits the log", refused(r), r);

t.section("ratings and what anybody reads about a trader");
r = await t.as(U.m2, `select public.bazaar_rate($1, true, 'ส่งไว')`, [d1]);
t.check("the buyer rates", !r.error, r);
r = await t.as(U.m2, `select public.bazaar_rate($1, true, 'again')`, [d1]);
t.check("once a deal", has(r, "bazaar:rated"), r);
r = await t.as(U.guest, `select public.bazaar_rate($1, false, 'spite')`, [d1]);
t.check("a stranger cannot rate it", has(r, "bazaar:not_yours"), r);
r = await t.as("anon", `select * from public.bazaar_people($1)`, [[U.m1]]);
t.check("anon reads counts: 1 deal, 1 buyer, 1 good",
  r.rows?.[0]?.sold === 1 && r.rows[0].buyers === 1 && r.rows[0].good === 1 && r.rows[0].banned === false, r);

t.section("a reused slip, a hold that runs out, the clock");
await t.sql(`update bazaar_listings set qty = 5 where id = $1`, [ticket]);
r = await t.as(U.guest, `select public.bazaar_ask($1, 1, '') as id`, [ticket]);
const d2 = r.rows?.[0]?.id;
await step(U.m1, d2, "accept");
r = await t.as(U.guest, `select public.bazaar_slip($1, $2, 'ABC123XYZ') as dup`, [d2, `${U.guest}/slip-0002-bbbb.webp`]);
t.check("a reference seen in another deal is flagged", r.rows?.[0]?.dup === "dup" && (await deal(d2)).slip_dup === true, r);
r = await t.as(U.guest, `select public.bazaar_slip($1, $2, null) as dup`, [d2, `${U.guest}/slip-0004-dddd.webp`]);
let D2 = await deal(d2);
t.check("a slip sent again keeps the first one for the ninety-day sweep",
  r.rows?.[0]?.dup === "ok" && D2.slip_path.endsWith("slip-0004-dddd.webp") && D2.old_slips.length === 1, { r, D2 });
r = await t.as(U.admin, `select public.bazaar_ask($1, 1, '') as id`, [ticket]);
const d3 = r.rows?.[0]?.id;
await step(U.m1, d3, "accept");
await t.sql(`update bazaar_deals set hold_until = now() - interval '1 hour' where id = $1`, [d3]);
const heldBefore = (await listing(ticket)).held;
r = await t.as(U.admin, `select public.bazaar_slip($1, $2, null) as dup`, [d3, `${U.admin}/slip-0003-cccc.webp`]);
t.check("a slip after the hold ran out is refused, and the hold lets go",
  r.rows?.[0]?.dup === "lapsed" && (await deal(d3)).status === "lapsed" && (await listing(ticket)).held === heldBefore - 1, r);
r = await t.as(U.admin, `select public.bazaar_ask($1, 1, '') as id`, [plush]);
const d4 = r.rows?.[0]?.id;
await step(U.m1, d4, "accept");
await t.sql(`update bazaar_deals set hold_until = now() - interval '1 hour' where id = $1`, [d4]);
r = await t.as(U.guest, `select public.bazaar_ask($1, 1, '') as id`, [plush]);
const d6 = r.rows?.[0]?.id;
await t.sql(`update bazaar_deals set asked_at = now() - interval '4 days' where id = $1`, [d6]);
await step(U.m1, d6, "accept");
await t.sql(`select public.bazaar_lapse($1)`, [d6]);
t.check("a request the sweep picked as stale is not lapsed once the seller has accepted it",
  (await deal(d6)).status === "accepted", await deal(d6));
await step(U.guest, d6, "cancel");
r = await t.as(U.m1, `select public.bazaar_sweep()`);
t.check("nobody calls the sweep from a browser", r.code === "42501", r);
r = await t.sql(`select public.bazaar_sweep() as n`);
t.check("the sweep lets a lapsed hold go", r.rows[0].n >= 1 && (await deal(d4)).status === "lapsed" && (await listing(plush)).held === 0, r);
t.check("both sides are told", (await bells(U.admin, "bazaar_lapse")) >= 1 && (await bells(U.m1, "bazaar_lapse")) >= 1);
await step(U.m1, d2, "confirm");
await step(U.m1, d2, "sent");
await t.sql(`update bazaar_deals set sent_at = now() - interval '8 days' where id = $1`, [d2]);
await t.sql(`select public.bazaar_sweep()`);
t.check("a sent ticket is not closed by the clock before two days after its event", (await deal(d2)).status === "sent");
await t.sql(`update bazaar_listings set event_at = now() - interval '3 days' where id = $1`, [ticket]);
const soldBefore = (await listing(ticket)).sold;
await t.sql(`select public.bazaar_sweep()`);
t.check("after that the clock closes it, held → sold",
  (await deal(d2)).status === "done" && (await listing(ticket)).sold === soldBefore + 1);

t.section("a dispute and its judges");
r = await step(U.m2, d1, "dispute", "บัตรปลอม เข้างานไม่ได้");
t.check("the buyer disputes a finished deal inside its window", r.rows?.[0]?.s === "disputed", r);
t.check("the seller and the judges are told", (await bells(U.m1, "bazaar_dispute")) === 1 && (await bells(U.admin, "bazaar_dispute")) === 1);
r = await t.as(U.m2, `select public.bazaar_settle($1, 'refund', 'x')`, [d1]);
t.check("a member cannot settle", has(r, "bazaar:judges_only"), r);
await t.sql(`update profiles set is_staff = true where id = $1`, [U.nochar]);
const soldPre = (await listing(ticket)).sold;
r = await t.as(U.nochar, `select count(*)::int n from bazaar_deals`);
t.check("Staff read every deal", r.rows?.[0]?.n >= 4, r);
r = await t.as(U.nochar, `select public.bazaar_settle($1, 'refund', 'ผู้ขายคืนเงินแล้ว')`, [d1]);
L = await listing(ticket);
t.check("Staff settle: undone, the two tickets back", !r.error && (await deal(d1)).status === "cancelled" && L.sold === soldPre - 2, { r, L });
r = await t.as(U.nochar, `select public.bazaar_say($1, 'Staff here, looking at it')`, [d1]);
t.check("Staff talk in a deal without a character of their own", !r.error, r);
await t.sql(`update profiles set is_staff = false where id = $1`, [U.nochar]);

t.section("the chat");
r = await t.as(U.guest, `select public.bazaar_say($1, 'hello')`, [d2]);
t.check("the buyer talks", !r.error, r);
await t.as(U.guest, `select public.bazaar_say($1, 'again')`, [d2]);
t.check("told once until read", (await t.sql(`select count(*)::int n from notifications where recipient = $1 and kind = 'bazaar_talk' and body = $2`, [U.m1, String(d2)])).rows[0].n === 1);
r = await t.as(U.m2, `select public.bazaar_say($1, 'butting in')`, [d2]);
t.check("a stranger cannot talk in it", has(r, "bazaar:not_yours"), r);
r = await t.as(U.m2, `select count(*)::int n from bazaar_messages where deal_id = $1`, [d2]);
t.check("or read it", r.rows?.[0]?.n === 0, r);
r = await t.as(U.admin, `select public.bazaar_say($1, 'แอดมินดูให้แล้ว')`, [d2]);
t.check("a judge can", !r.error, r);

t.section("reports, bans");
await t.as(U.m2, `select public.bazaar_report($1, 'spam')`, [plush]);
await t.as(U.m2, `select public.bazaar_report($1, 'spam')`, [plush]);
await t.as(U.guest, `select public.bazaar_report($1, 'spam')`, [plush]);
t.check("two different people: still up", (await listing(plush)).status === "open");
await t.as(U.admin, `select public.bazaar_report($1, 'spam')`, [plush]);
t.check("the third person hides it", (await listing(plush)).status === "hidden");
r = await t.as("anon", `select count(*)::int n from bazaar_listings where id = $1`, [plush]);
t.check("anon no longer sees it", r.rows?.[0]?.n === 0, r);
r = await t.as(U.m1, `select count(*)::int n from bazaar_listings where id = $1`, [plush]);
t.check("its seller still does", r.rows?.[0]?.n === 1, r);
r = await t.as(U.m2, `select public.bazaar_ban($1, true, 'scam')`, [U.guest]);
t.check("a member cannot ban", has(r, "bazaar:judges_only"), r);
r = await t.as(U.admin, `select public.bazaar_ban($1, true, 'scam')`, [U.guest]);
t.check("an admin bans", !r.error, r);
r = await t.as(U.guest, `select public.bazaar_ask($1, 1, '') as id`, [ticket]);
t.check("the banned cannot trade", has(r, "bazaar:banned"), r);
r = await t.as(U.guest, `insert into storage.objects (bucket_id, name) values ('bazaar', $1)`, [pic(U.guest, 9)]);
t.check("or upload a picture", refused(r), r);
r = await t.as("anon", `select banned from public.bazaar_people($1)`, [[U.guest]]);
t.check("and it shows", r.rows?.[0]?.banned === true, r);

t.section("the buckets");
r = await t.as(U.m1, `insert into storage.objects (bucket_id, name) values ('bazaar', $1)`, [pic(U.m1, 7)]);
t.check("a member uploads a picture into their own folder", !r.error, r);
r = await t.as(U.m1, `insert into storage.objects (bucket_id, name) values ('bazaar', $1)`, [pic(U.m2, 7)]);
t.check("not into somebody else's", refused(r), r);
r = await t.as(U.unver, `insert into storage.objects (bucket_id, name) values ('bazaar', $1)`, [pic(U.unver, 7)]);
t.check("an unproved character cannot upload", refused(r), r);
r = await t.as(U.m2, `select count(*)::int n from storage.objects where bucket_id = 'bazaar'`);
t.check("nobody lists the pictures", r.rows?.[0]?.n === 0, r);
await t.sql(`insert into storage.objects (bucket_id, name) values ('bazaar-slips', $1)`, [slip1]);
r = await t.as(U.m1, `select count(*)::int n from storage.objects where bucket_id = 'bazaar-slips' and name = $1`, [slip1]);
t.check("the deal's seller reads its slip", r.rows?.[0]?.n === 1, r);
r = await t.as(U.guest, `select count(*)::int n from storage.objects where bucket_id = 'bazaar-slips'`);
t.check("nobody else does", r.rows?.[0]?.n === 0, r);
r = await t.as(U.m2, `delete from storage.objects where bucket_id = 'bazaar-slips' and name = $1`, [slip1]);
t.check("not even its buyer deletes it", refused(r), r);

t.section("slips ninety days on");
await t.sql(`update bazaar_deals set closed_at = now() - interval '91 days' where id = $1`, [d1]);
r = await t.as(U.admin, `select * from public.bazaar_slips_due(50)`);
t.check("no browser asks which slips are due", r.code === "42501", r);
r = await t.as("service", `select * from public.bazaar_slips_due(50)`);
t.check("the service key does", r.rows?.length === 1 && r.rows[0].slip_path === slip1, r);
r = await t.as("service", `select public.bazaar_slips_gone($1) as n`, [[d1, d2]]);
t.check("and marks only that one gone", r.rows?.[0]?.n === 1 && (await deal(d1)).slip_path === null
  && (await deal(d2)).slip_path !== null, r);

await t.sql(`update bazaar_deals set closed_at = now() - interval '91 days' where id = $1`, [d2]);
r = await t.as("service", `select * from public.bazaar_slips_due(50) where id = $1`, [d2]);
t.check("a deal's replaced slip is due with it", r.rows?.length === 2, r);
r = await t.as("service", `select public.bazaar_slips_gone($1) as n`, [[d2]]);
D2 = await deal(d2);
t.check("and both are marked gone", r.rows?.[0]?.n === 1 && D2.slip_path === null && D2.old_slips.length === 0, D2);

t.section("closing");
r = await t.as(U.m2, `select public.bazaar_ask($1, 1, '') as id`, [ticket]);
const d5 = r.rows?.[0]?.id;
r = await t.as(U.m2, `select public.bazaar_listing_close($1)`, [ticket]);
t.check("nobody closes somebody else's listing", has(r, "bazaar:not_yours"), r);
r = await t.as(U.m1, `select public.bazaar_listing_close($1)`, [ticket]);
t.check("the seller closes it; an unanswered request goes with it",
  !r.error && (await listing(ticket)).status === "closed" && (await deal(d5)).status === "declined", r);

await t.sql(`insert into bazaar_deals (listing_id, seller, buyer, buyer_character, buyer_name, qty, unit_price, total)
             values ($1, $2, $3, 2001, 'x', 1, 2500, 2500)`, [ticket, U.m1, U.admin]);
const late = (await t.sql(`select max(id)::int id from bazaar_deals where listing_id = $1 and buyer = $2`, [ticket, U.admin])).rows[0].id;
r = await step(U.m1, late, "accept");
t.check("a request that reached a closed listing cannot be accepted", has(r, "bazaar:not_open"), r);

t.done();
