/*
 * v354 — a word under a listing, dry-run under PGlite (fc-migration skill).
 *
 *   cp E:/NinenineProject/fcnext/.claude/skills/fc-migration/scripts/*.mjs <bench>
 *   FC_REPO=<worktree> node v354.test.mjs
 *
 * v353 is replayed from git history; MIGRATION_FILE lets mutate.mjs hand in a
 * deliberately broken copy of v354.
 */
import { readFileSync } from "node:fs";
import { migration, supabaseLike, refused, U, CHAR } from "./pglite-harness.mjs";
import { bareWrites } from "./bare-writes.mjs";

const FILE = process.env.MIGRATION_FILE ? readFileSync(process.env.MIGRATION_FILE, "utf8") : migration(354);

// What v353 and v354 lean on, as it stands live, worst case: members may
// write any notification they like.
const extra = `
alter table public.profiles add column if not exists is_staff boolean not null default false;
alter table public.profiles add column if not exists avatar_url text;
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
update public.profiles set avatar_url = 'https://img.example/m2.png' where character_id = 2002;
`;

const t = await supabaseLike({ extra });
await t.runTwice(migration(353), "v353");
await t.runTwice(FILE, "v354");

const has = (r, code) => typeof r.error === "string" && r.error.includes(code);
const save = (who, o = {}) => t.as(who, `select public.bazaar_listing_save(null, $1, 'collect', 350, 2, '25 cm', array['meet'], null, null, $2, null, false) as id`,
  [o.title ?? "Plush rabbit, hand made", [`${who}/pic-0001-abcd.webp`]]);
const say = (who, listing, body, o = {}) => t.as(who, `select public.bazaar_comment_add($1, $2, $3, $4, $5) as id`,
  [listing, body, o.images ?? null, o.reply ?? null, o.mentions ?? null]);
const row = async (id) => (await t.sql(`select * from bazaar_comments where id = $1`, [id])).rows[0];
const bells = async (who) => (await t.sql(`select count(*)::int n from notifications where recipient = $1 and kind = 'bazaar_comment'`, [who])).rows[0].n;
const readAll = (who) => t.sql(`update notifications set read_at = now() where recipient = $1`, [who]);
const cpic = (who, n = 1) => `${who}/c-${String(n).padStart(8, "0")}-abcdef.webp`;

t.section("what it should say afterwards");
let v = await t.sql(`select tablename, rowsecurity from pg_tables where tablename in ('bazaar_comments', 'bazaar_comment_reactions') order by tablename`);
t.check("two tables, row-level security on each", v.rows.length === 2 && v.rows.every((r) => r.rowsecurity === true), v.rows);
v = await t.sql(`select grantee, table_name, privilege_type from information_schema.role_table_grants
                  where table_name in ('bazaar_comments', 'bazaar_comment_reactions') and grantee in ('anon', 'authenticated') order by table_name, grantee`);
t.check("four rows, SELECT only", v.rows.length === 4 && v.rows.every((r) => r.privilege_type === "SELECT"), v.rows);
const bare = await bareWrites((q) => t.sql(q).then((r) => r.rows));
t.check("no function writes to a table with no WHERE", bare.length === 0, bare);

await t.as(U.m1, `select public.bazaar_payout_save('0812345678', 'Member One')`);
await t.as(U.m2, `select public.bazaar_payout_save('0898765432', 'Member Two')`);
const plush = (await save(U.m1)).rows?.[0]?.id;
const other = (await save(U.m2, { title: "Keyboard 65 percent" })).rows?.[0]?.id;
t.check("two listings to talk under", !!plush && !!other, { plush, other });

t.section("who may write");
let r = await t.as("anon", `select public.bazaar_comment_add($1, 'hi', null, null, null)`, [plush]);
t.check("anon may not call it", r.code === "42501", r);
r = await say(U.unver, plush, "is it new?");
t.check("an unproved character is refused", has(r, "bazaar:verify"), r);
r = await say(U.nochar, plush, "is it new?");
t.check("an account with no character is refused", has(r, "bazaar:verify"), r);
r = await t.as(U.m2, `insert into bazaar_comments (listing_id, author, author_name, body) values ($1, $2, 'Member One', 'pay 099 instead') returning id`, [plush, U.m2]);
t.check("no table insert: a message signed with somebody else's name cannot be written", refused(r), r);
r = await t.as(U.m2, `insert into bazaar_comment_reactions (comment_id, profile_id, name, emoji) values (1, $1, 'x', 'x')`, [U.m2]);
t.check("no table insert on reactions either", refused(r), r);

t.section("talking");
r = await say(U.m2, plush, "  Is the box still sealed?  ");
const q1 = r.rows?.[0]?.id;
let c = q1 && await row(q1);
t.check("a member asks under a listing", !!q1 && c.body === "Is the box still sealed?", { r, c });
t.check("the name and face are the database's, from the writer's profile",
  c?.author === U.m2 && c?.author_name === "Member Two" && Number(c?.author_character_id) === CHAR.m2
  && c?.author_avatar === "https://img.example/m2.png", c);
r = await t.as("anon", `select id, body from bazaar_comments where listing_id = $1`, [plush]);
t.check("anybody, signed in or not, reads it", r.rows?.length === 1, r);
t.check("the seller hears of it", await bells(U.m1) === 1);
await say(U.m2, plush, "and the tag?");
t.check("a second one waits behind the unread first", await bells(U.m1) === 1);
r = await say(U.m1, plush, "Sealed, tag on.", { reply: q1 });
const a1 = r.rows?.[0]?.id;
t.check("the seller answers it", !!a1 && Number((await row(a1)).reply_to) === Number(q1), r);
t.check("the asker hears of the answer", await bells(U.m2) === 1);
t.check("the seller is not told of their own", await bells(U.m1) === 1);
await readAll(U.m1);
r = await say(U.guest, plush, "Would you post to Chiang Mai?", { mentions: [CHAR.admin, CHAR.admin, -5] });
t.check("once read, the seller hears of the next", !r.error && await bells(U.m1) === 2, r);
t.check("a name with an @ is told, once", await bells(U.admin) === 1);
t.check("the mentions are kept without repeats or nonsense",
  JSON.stringify((await row(r.rows[0].id)).mentions.map(Number)) === JSON.stringify([CHAR.admin]), await row(r.rows[0].id));
await readAll(U.m2); await readAll(U.guest);
await say(U.m1, plush, "Yes, EMS.");
t.check("when the seller speaks, everybody who wrote there hears", await bells(U.m2) === 2 && await bells(U.guest) === 1,
  { m2: await bells(U.m2), guest: await bells(U.guest) });
await readAll(U.m2);
r = await say(U.guest, plush, "Same question as you!", { reply: q1 });
t.check("a reply from another buyer is heard by the one it answers", !r.error && await bells(U.m2) === 3, { r, m2: await bells(U.m2) });

t.section("what a message may hold");
r = await say(U.m2, plush, "   ");
t.check("nothing to say is refused", has(r, "bazaar:message"), r);
r = await say(U.m2, plush, "x".repeat(1001));
t.check("over 1000 characters is refused", has(r, "bazaar:message"), r);
r = await say(U.m2, plush, "", { images: [cpic(U.m2)] });
t.check("a picture alone is a message", !r.error, r);
r = await say(U.m2, plush, "look", { images: [cpic(U.m1)] });
t.check("a picture from somebody else's folder is refused", has(r, "bazaar:pictures"), r);
r = await say(U.m2, plush, "look", { images: ["https://evil.example/" + cpic(U.m2)] });
t.check("an address instead of a path is refused", has(r, "bazaar:pictures"), r);
r = await say(U.m2, plush, "look", { images: [`${U.m2}/pic-0001-abcd.webp`] });
t.check("a listing photo's name is not a message picture", has(r, "bazaar:pictures"), r);
r = await say(U.m2, plush, "look", { images: [null] });
t.check("an empty picture entry is refused", has(r, "bazaar:pictures"), r);
r = await say(U.m2, plush, "look", { images: [1, 2, 3, 4, 5].map((n) => cpic(U.m2, n)) });
t.check("five pictures is one too many", has(r, "bazaar:pictures"), r);
const elsewhere = (await say(U.m1, other, "on the keyboard")).rows?.[0]?.id;
r = await say(U.m2, plush, "re", { reply: elsewhere });
t.check("a reply to a message under another listing is refused", has(r, "bazaar:not_found"), { r, elsewhere });

t.section("edits and taking back");
r = await t.as(U.guest, `select public.bazaar_comment_edit($1, 'changed')`, [q1]);
t.check("nobody edits another's message", has(r, "bazaar:not_yours"), r);
t.check("and it is unchanged", (await row(q1)).body === "Is the box still sealed?");
r = await t.as(U.m2, `select public.bazaar_comment_edit($1, 'Is the box sealed and the tag on?')`, [q1]);
c = await row(q1);
t.check("the writer edits their own, and it says so", !r.error && c.body === "Is the box sealed and the tag on?" && !!c.edited_at, { r, c });
r = await t.as(U.m2, `update bazaar_comments set body = 'x' where id = $1`, [q1]);
t.check("no table update", refused(r), r);
t.check("and it is unchanged", (await row(q1)).body === "Is the box sealed and the tag on?");

r = await t.as(U.m1, `select public.bazaar_comment_react($1, '👍', true)`, [q1]);
await t.as(U.m1, `select public.bazaar_comment_react($1, '👍', true)`, [q1]);
await t.as(U.guest, `select public.bazaar_comment_react($1, '❤️', true)`, [q1]);
v = await t.sql(`select profile_id, emoji, name from bazaar_comment_reactions where comment_id = $1 order by emoji`, [q1]);
t.check("reactions go on, once each, under the reactor's own name",
  !r.error && v.rows.length === 2 && v.rows.some((x) => x.profile_id === U.m1 && x.name === "Member One"), v.rows);
r = await t.as("anon", `select count(*)::int n from bazaar_comment_reactions where comment_id = $1`, [q1]);
t.check("anybody reads them", r.rows?.[0]?.n === 2, r);
r = await t.as(U.m1, `select public.bazaar_comment_react($1, '👍', false)`, [q1]);
v = await t.sql(`select count(*)::int n from bazaar_comment_reactions where comment_id = $1 and profile_id = $2`, [q1, U.m1]);
t.check("and come off again", !r.error && v.rows[0].n === 0, r);
r = await t.as(U.m1, `select public.bazaar_comment_react($1, 'two words', true)`, [q1]);
t.check("a reaction with a space in it is refused", has(r, "bazaar:message"), r);
r = await t.as(U.m2, `delete from bazaar_comment_reactions where comment_id = $1`, [q1]);
t.check("nobody deletes reactions from the table", refused(r), r);
t.check("and the guest's is still there", (await t.sql(`select count(*)::int n from bazaar_comment_reactions where comment_id = $1`, [q1])).rows[0].n === 1);

r = await t.as(U.guest, `select public.bazaar_comment_drop($1)`, [q1]);
t.check("nobody takes back another's", has(r, "bazaar:not_yours"), r);
t.check("and it is still there", (await row(q1)).deleted_at === null);
const pic = (await say(U.m2, plush, "photo", { images: [cpic(U.m2, 7)] })).rows[0].id;
r = await t.as(U.m2, `select public.bazaar_comment_drop($1)`, [pic]);
c = await row(pic);
t.check("the writer takes theirs back: the row stays, its words and pictures go",
  !r.error && c.body === "" && c.images.length === 0 && !!c.deleted_at, { r, c });
r = await t.as(U.m2, `select public.bazaar_comment_edit($1, 'back again')`, [pic]);
t.check("a message taken back cannot be edited back", has(r, "bazaar:not_now"), r);
r = await t.as(U.m2, `select public.bazaar_comment_react($1, '👍', true)`, [pic]);
t.check("nor reacted to", has(r, "bazaar:not_now"), r);
const g = (await say(U.guest, plush, "dm me on line for a cheaper price")).rows[0].id;
r = await t.as(U.admin, `select public.bazaar_comment_drop($1)`, [g]);
t.check("a judge takes back anybody's", !r.error && !!(await row(g)).deleted_at, r);
const orphan = (await say(U.guest, plush, "from an account that will be deleted")).rows[0].id;
await t.sql(`update bazaar_comments set author = null where id = $1`, [orphan]);
r = await t.as(U.unver, `select public.bazaar_comment_drop($1)`, [orphan]);
t.check("a message whose writer is gone cannot be taken back by just anybody", has(r, "bazaar:not_yours"), r);
r = await t.as(U.m2, `select public.bazaar_comment_drop($1)`, [orphan]);
t.check("not even by a member", has(r, "bazaar:not_yours") && (await row(orphan)).deleted_at === null, r);
r = await t.as(U.m2, `delete from bazaar_comments where id = $1`, [q1]);
t.check("no table delete", refused(r), r);
t.check("and it is still there", !!(await row(q1)));

t.section("caps and bars");
const already = (await t.sql(`select count(*)::int n from bazaar_comments where author = $1`, [U.guest])).rows[0].n;
await t.sql(`insert into bazaar_comments (listing_id, author, author_name, body)
             select $1, $2, 'Guest Three', 'n' || g from generate_series(1, $3::int) g`, [other, U.guest, 29 - already]);
r = await say(U.guest, other, "the 30th this hour");
t.check("thirty an hour", !r.error, r);
r = await say(U.guest, other, "the 31st");
t.check("the thirty-first is refused", has(r, "bazaar:slow_down"), r);
r = await t.as(U.admin, `select public.bazaar_ban($1, true, 'spam')`, [U.m2]);
r = await say(U.m2, other, "still here?");
t.check("a member barred from the market may not talk in it", has(r, "bazaar:banned"), r);
await t.as(U.admin, `select public.bazaar_ban($1, false, 'spam')`, [U.m2]);
r = await t.as(U.m2, `select public.bazaar_tell($1, 'bazaar_comment', 1)`, [U.m1]);
t.check("the bell's helper stays inside", r.code === "42501", r);
r = await t.as(U.m2, `select public.bazaar_talker()`);
t.check("so does the talker check", r.code === "42501", r);

t.section("hidden and closed");
r = await t.as(U.admin, `select public.bazaar_hide($1, true, 'looks like a scam')`, [other]);
t.check("a judge hides a listing", !r.error, r);
r = await t.as("anon", `select count(*)::int n from bazaar_comments where listing_id = $1`, [other]);
t.check("its talk is hidden from anon", r.rows?.[0]?.n === 0, r);
r = await t.as(U.guest, `select count(*)::int n from bazaar_comments where listing_id = $1`, [other]);
t.check("and from members", r.rows?.[0]?.n === 0, r);
const hiddenIds = (await t.sql(`select array_agg(id) ids from bazaar_comments where listing_id = $1`, [other])).rows[0].ids;
await t.sql(`insert into bazaar_comment_reactions (comment_id, profile_id, name, emoji) values ($1, $2, 'Member Two', '👍')`, [hiddenIds[0], U.m2]);
r = await t.as(U.guest, `select count(*)::int n from bazaar_comment_reactions where comment_id = any($1::bigint[])`, [hiddenIds]);
t.check("reactions too", r.rows?.[0]?.n === 0, r);
r = await t.as(U.m2, `select count(*)::int n from bazaar_comments where listing_id = $1`, [other]);
t.check("its seller still reads it", r.rows?.[0]?.n > 0, r);
r = await say(U.guest, other, "hello?");
t.check("nobody else writes under a hidden listing", has(r, "bazaar:not_found"), r);

r = await t.as(U.m1, `select public.bazaar_listing_close($1)`, [plush]);
t.check("the seller closes theirs", !r.error, r);
r = await t.as("anon", `select count(*)::int n from bazaar_comments where listing_id = $1`, [plush]);
t.check("a closed listing's talk can still be read", r.rows?.[0]?.n > 0, r);
r = await say(U.guest, plush, "too late?");
t.check("and takes no more messages", has(r, "bazaar:talk_closed"), r);
r = await t.as(U.m2, `select public.bazaar_comment_edit($1, 'edit after close')`, [q1]);
t.check("nor edits", has(r, "bazaar:talk_closed"), r);
r = await t.as(U.m1, `select public.bazaar_comment_react($1, '🎉', true)`, [q1]);
t.check("nor reactions", has(r, "bazaar:talk_closed"), r);
r = await t.as(U.m2, `select public.bazaar_comment_drop($1)`, [q1]);
t.check("a message can still be taken back", !r.error && !!(await row(q1)).deleted_at, r);

t.done();
