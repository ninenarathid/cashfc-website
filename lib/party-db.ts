import type { SupabaseClient } from "@supabase/supabase-js";
import { makeFull, MAX_UPLOAD_BYTES } from "@/lib/gallery";
import { knownRoulettes } from "@/lib/roulettes";
import type {
  Floater, Flex, GroupPhoto, LengthUnit, Loot, MapPlan, Party, PartyBlock, PartyComment, StreamLine,
  Progress, Reaction, SeatRule, Shape, SlotTaken, Spot,
} from "@/lib/party";
import { askedAbout, endsAt } from "@/lib/party";
import type { PartyPoll, PollVoter } from "@/lib/party-poll";
import type { CoverChoice } from "@/lib/party-cover";
import { isCoverPath, newCoverPath, rankCovers } from "@/lib/party-cover";

/**
 * The party finder, read from and written to the database.
 *
 * Kept apart from lib/party.ts, which is the model and knows nothing about
 * where a party is stored — the seat arithmetic and the resolver are the same
 * whether the data came from a table or from a test.
 *
 * Three tables. The listing carries its own small structured facts as jsonb
 * because nothing filters on them in SQL; the people are rows because they are
 * asked about one at a time; the comments are rows for the same reason. See
 * v39 for the argument in full.
 */

export const PARTY_BUCKET = "party";

/* ── shapes as the tables hold them ───────────────────────────────────────── */

interface PostRow {
  id: number;
  owner: string;
  owner_character_id: number | null;
  content_key: string;
  note: string | null;
  shape: string;
  starts_at: string;
  length_minutes: number;
  length_unit: string;
  /** How many goes, where the length is a count of them. See v44. */
  runs: number | null;
  one_of_each_job: boolean;
  closed: string[] | null;
  rules: Record<string, SeatRule> | null;
  progress: Progress | null;
  loot: Loot | null;
  spot: Spot | null;
  maps: MapPlan | null;
  roulettes: string[] | null;
  body: PartyBlock[] | null;
  created_at: string;
  updated_at: string | null;
  ended_at: string | null;
  /** v73. Absent where that migration has not been run. */
  outcome?: string | null;
  /** v76. Absent likewise. */
  is_static?: boolean | null;
  /** v332. Absent likewise. */
  cover?: string | null;
  will_stream?: boolean | null;
}

interface MemberRow {
  id: number;
  party_id: number;
  seat: string | null;
  character_id: number | null;
  name: string;
  avatar: string | null;
  job: string | null;
  flex: Flex | null;
  /** Every job they offered, where they offered more than one. */
  jobs: string[] | null;
  /** 'owner' if the lead put them here, 'self' if they asked to join. */
  asked_by: string | null;
  confirmed_at: string | null;
}

interface ReactionRow {
  comment_id: number;
  character_id: number | null;
  name: string;
  emoji: string;
}

interface CommentRow {
  id: number;
  party_id: number;
  author_character_id: number | null;
  author_name: string;
  author_avatar: string | null;
  body: string | null;
  images: string[] | null;
  created_at: string;
  deleted_at: string | null;
  edited_at: string | null;
  mentions: number[] | null;
  reply_to: number | null;
  mentions_all: boolean | null;
}

const POST_COLS =
  "id, owner, owner_character_id, content_key, note, shape, starts_at,"
  + " length_minutes, length_unit, runs, one_of_each_job, closed, rules, progress,"
  + " loot, spot, maps, roulettes, body, created_at, updated_at, ended_at";

/**
 * The listing's columns, with v73's where the database has them.
 *
 * Asked for with the outcome first and without it if that fails, and the
 * answer remembered for the rest of the page's life: a board whose parties all
 * vanished because a migration had not been run yet is a worse trade than a
 * board that cannot say which evenings went well. The same ladder the notices
 * climb.
 */
let knowsOutcome = true;
let knowsStatic = true;
/**
 * Whether v332's picture column is there. Asked first, on top of the rest,
 * and dropped for the page's life the first time the database has never
 * heard of it: a board ahead of its migration draws every party with its
 * duty's banner, which is what it did before.
 */
let knowsCover = true;
/** Whether v356's will_stream is there: the same ladder, one rung higher. */
let knowsStream = true;
/** Whether v357's party_stream_log is there; not asked again for the page's life once it is not. */
let knowsStreamLog = true;
async function readPosts<R>(
  run: (cols: string) => PromiseLike<{ data: R | null; error: { message: string } | null }>,
): Promise<{ data: R | null; error: { message: string } | null }> {
  if (knowsStream && knowsCover && knowsOutcome && knowsStatic) {
    const r = await run(`${POST_COLS}, outcome, is_static, cover, will_stream`);
    if (!r.error || !/will_stream/.test(r.error.message)) return r;
    knowsStream = false;
  }
  if (knowsCover && knowsOutcome && knowsStatic) {
    const r = await run(`${POST_COLS}, outcome, is_static, cover`);
    if (!r.error || !/cover/.test(r.error.message)) return r;
    knowsCover = false;
  }
  if (knowsOutcome && knowsStatic) {
    const r = await run(`${POST_COLS}, outcome, is_static`);
    if (!r.error || !/outcome|is_static/.test(r.error.message)) return r;
    knowsStatic = false;
  }
  if (knowsOutcome) {
    const r = await run(`${POST_COLS}, outcome`);
    if (!r.error || !/outcome/.test(r.error.message)) return r;
    knowsOutcome = false;
  }
  return run(POST_COLS);
}

const MEMBER_COLS =
  "id, party_id, seat, character_id, name, avatar, job, jobs, flex, asked_by,"
  + " confirmed_at";

/**
 * Whether the database has the questions' tables (v136).
 *
 * Found out by asking once and remembered for the page's life, the same way
 * the outcome is: a board ahead of its migration draws its parties without
 * questions, and does not ask again on every reload. Signed out is not "no":
 * the tables are for members, so a reader with no session is refused them,
 * and that is an empty list rather than a missing table.
 */
let knowsPolls = true;

/** A table PostgREST has never heard of, as opposed to one it will not show. */
const noSuchTable = (e: { code?: string; message: string } | null): boolean =>
  !!e && (e.code === "PGRST205" || e.code === "42P01"
    || /could not find the table|does not exist/i.test(e.message));

/**
 * The questions under these parties, with their choices and who picked what.
 *
 * Three small queries rather than one embedded select. The answers hang off
 * both the question and the choice, which is two roads between the same
 * tables — PostgREST would have to be told which one is meant, by the name of
 * a constraint, and a board that stops loading the day somebody renames a
 * constraint is a poor trade for one round trip on the parties that have a
 * question at all. Most have none, and those cost the first query and stop.
 *
 * Undefined where the database has no such tables yet; see knowsPolls.
 */
async function loadPolls(
  supabase: SupabaseClient, partyIds: number[],
): Promise<Map<number, PartyPoll[]> | undefined> {
  if (!knowsPolls) return undefined;
  const { data: asked, error } = await supabase.from("party_polls")
    .select("id, party_id, question, multi, closed_at, created_at")
    .in("party_id", partyIds)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
  if (error) {
    if (noSuchTable(error)) { knowsPolls = false; return undefined; }
    // Anything else is this load's bad luck, not a board without the feature.
    return new Map();
  }
  const rows = (asked ?? []) as unknown as {
    id: number; party_id: number; question: string; multi: boolean;
    closed_at: string | null; created_at: string;
  }[];
  const out = new Map<number, PartyPoll[]>();
  if (!rows.length) return out;

  const ids = rows.map((r) => r.id);
  const [{ data: options }, { data: votes }] = await Promise.all([
    supabase.from("party_poll_options")
      .select("id, poll_id, label, sort")
      .in("poll_id", ids)
      .order("sort", { ascending: true })
      .order("id", { ascending: true }),
    supabase.from("party_poll_votes")
      .select("poll_id, option_id, profile_id, character_id, name, created_at")
      .in("poll_id", ids)
      // First to answer, first in the line under a choice.
      .order("created_at", { ascending: true }),
  ]);

  const byChoice = new Map<number, PollVoter[]>();
  for (const v of (votes ?? []) as unknown as {
    option_id: number; profile_id: string; character_id: number | null; name: string | null;
  }[]) {
    const at = byChoice.get(v.option_id) ?? [];
    at.push({ profileId: v.profile_id, characterId: v.character_id, name: v.name });
    byChoice.set(v.option_id, at);
  }
  const choicesOf = new Map<number, PartyPoll["choices"]>();
  for (const o of (options ?? []) as unknown as {
    id: number; poll_id: number; label: string;
  }[]) {
    const at = choicesOf.get(o.poll_id) ?? [];
    at.push({ id: String(o.id), label: o.label, by: byChoice.get(o.id) ?? [] });
    choicesOf.set(o.poll_id, at);
  }
  for (const r of rows) {
    const at = out.get(r.party_id) ?? [];
    at.push({
      id: String(r.id), question: r.question, multi: !!r.multi,
      closedAt: r.closed_at, createdAt: r.created_at,
      choices: choicesOf.get(r.id) ?? [],
    });
    out.set(r.party_id, at);
  }
  return out;
}

/* ── reading ──────────────────────────────────────────────────────────────── */

/**
 * Every party still to come, with its people and its conversation.
 *
 * Three queries rather than one join. A join would return the listing once per
 * member and once per comment — a party of eight with four replies arriving
 * thirty-two times, its write-up and every one of its screenshots repeated in
 * each copy. Fetching the children by party id and stitching them here costs
 * two extra round trips and moves a great deal less.
 *
 * Finished parties are left behind. The board is for what is still to come, and
 * "started three hours ago and ran for two" is arithmetic the database can do
 * on the way out rather than the browser doing it on everything ever posted.
 *
 * `back` widens that window, which is what the Ended filter asks for. Kept as
 * an argument rather than always fetching a month, because the common load is
 * every load and a board that drags a month of finished parties across the wire
 * to show tonight's four is a board that feels slow to everybody in order to
 * serve the one person who went looking.
 */
export async function loadParties(
  supabase: SupabaseClient, opts?: { back?: number; statics?: boolean },
): Promise<Party[]> {
  const since = new Date(Date.now() - (opts?.back ?? 12) * 3600_000).toISOString();
  /*
   * Statics are asked for on their own. Their start is the first session and
   * says nothing about whether they are still looking, so they are not held to
   * the board's window of "still to come" — every open one, however long ago
   * it started. The ordinary load leaves them out, which is what keeps one
   * listing from appearing in both places.
   */
  if (opts?.statics && !knowsStatic) return [];
  const { data: posts, error } = await readPosts((cols) => {
    const q = supabase.from("party_posts")
      .select(cols)
      .is("deleted_at", null);
    return opts?.statics
      ? q.eq("is_static", true).is("ended_at", null)
        .order("created_at", { ascending: false }).limit(100)
      : q.gte("starts_at", since)
    // Soonest first while the window is the usual one. Reversed for a wide
    // window so that the two hundred rows kept are the recent ones: asking for
    // a month and getting the oldest two hundred of it would hand back exactly
    // the parties nobody was looking for.
    .order("starts_at", { ascending: !opts?.back })
    .limit(200);
  });
  if (error || !posts?.length) return [];

  const rows = (posts as unknown as PostRow[])
    .filter((p) => !!opts?.statics === !!p.is_static);
  if (!rows.length) return [];
  const ids = rows.map((p) => p.id);
  const [{ data: members }, { data: comments }, pollOf] = await Promise.all([
    supabase.from("party_members")
      .select(MEMBER_COLS)
      .in("party_id", ids)
      // So a tie falls the same way every load. See inOrder.
      .order("id", { ascending: true }),
    /*
     * Including the deleted ones, which are tombstones rather than holes.
     *
     * The body is already gone by the time anybody can read one — a trigger
     * blanks it when deleted_at is set — so what comes back is who said
     * something, when, and that it is no longer there.
     */
    supabase.from("party_comments")
      .select("id, party_id, author_character_id, author_name, author_avatar,"
              + " body, images, created_at, deleted_at, edited_at,"
              + " mentions, reply_to, mentions_all")
      .in("party_id", ids)
      .order("created_at", { ascending: true }),
    // Beside the other two rather than after them, so a board with no
    // questions on it waits no longer for having looked.
    loadPolls(supabase, ids),
  ]);

  const seatsOf = new Map<number, Record<string, SlotTaken>>();
  const floatOf = new Map<number, Floater[]>();
  const askOf = new Map<number, Floater[]>();
  const inviteOf = new Map<number, Floater[]>();
  for (const m of (members ?? []) as unknown as MemberRow[]) {
    const who = {
      characterId: m.character_id, name: m.name, avatar: m.avatar,
      job: m.job, confirmedAt: m.confirmed_at,
      // Kept so a seat can be answered from either end. See SlotTaken.by.
      seatRowId: m.id,
      by: (m.asked_by === "self" ? "self" : "owner") as "self" | "owner",
      ...(m.jobs?.length ? { jobs: m.jobs } : {}),
      ...(m.flex ? { flex: m.flex } : {}),
    };
    /*
     * Asked, and not yet answered — which is not being in the party.
     *
     * Its own list rather than a flag on a seat, so that everything which
     * draws the party draws the party: the grid, the headcount and what it is
     * short of read the seats and the floaters, and none of them has to
     * remember that one of the rows in there is only a question. See
     * Party.requests.
     *
     * The seat it names is moved into the flex, which is where a request keeps
     * it — v59 does the same to the rows written before that was true, and
     * this handles either shape so the board reads correctly the moment the
     * code lands rather than the moment the migration runs.
     *
     * A lead taking a seat in their own party is never one of these: they
     * arrive answered, because there is nobody for them to be asking.
     */
    if (who.by === "self" && !m.confirmed_at) {
      const at = askOf.get(m.party_id) ?? [];
      at.push({
        ...who,
        flex: m.flex ?? (m.seat ? { seats: [m.seat] } : {}),
      } as Floater);
      askOf.set(m.party_id, at);
      continue;
    }
    /*
     * Asked by the lead, and not answered — which is also not being in the
     * party, and for the same reason the line above says it.
     *
     * This one had been left in, and it is the more expensive of the two to
     * leave in: a lead asks several people about one seat on purpose, so the
     * count runs away fastest exactly where the board is trying hardest to be
     * read. Its seat moves into the flex the same way, which is where v47 said
     * an invitation keeps it.
     */
    if (!m.confirmed_at) {
      const at = inviteOf.get(m.party_id) ?? [];
      at.push({
        ...who,
        flex: m.flex ?? (m.seat ? { seats: [m.seat] } : {}),
      } as Floater);
      inviteOf.set(m.party_id, at);
      continue;
    }
    if (m.seat) {
      const at = seatsOf.get(m.party_id) ?? {};
      at[m.seat] = who as SlotTaken;
      seatsOf.set(m.party_id, at);
    } else {
      // A member with no seat is floating, and the resolver works out where
      // they land from the seats free at the moment the party is drawn.
      const at = floatOf.get(m.party_id) ?? [];
      at.push({ ...who, flex: m.flex ?? {} } as Floater);
      floatOf.set(m.party_id, at);
    }
  }

  /*
   * First here, first listed.
   *
   * These lists had no order at all: they were whatever the rows happened to
   * come back as, which is stable enough in practice to look deliberate and is
   * promised by nobody. A Frontline party of twelve draws them in threes of
   * four, and which four somebody goes in with was therefore decided by the
   * query planner.
   *
   * By when they actually joined, which for a party with no seats is the only
   * fair order there is and the one nobody can argue with — the lead is first
   * because they were, and the eleventh person to press the button is in the
   * third group. Somebody who wants to swap says so in the conversation
   * underneath, which is what it is for.
   *
   * Not by the row id. Somebody the lead asked on Monday who answered on
   * Wednesday has an older row than somebody who joined on Tuesday, and they
   * joined second. The row id is the tie-break, for the same second and for
   * the form's own draft rows, which have no time on them yet.
   */
  const inOrder = (a: Floater, b: Floater) => (
    a.confirmedAt && b.confirmedAt && a.confirmedAt !== b.confirmedAt
      ? (a.confirmedAt < b.confirmedAt ? -1 : 1)
      : (a.seatRowId ?? 0) - (b.seatRowId ?? 0)
  );
  for (const lot of [floatOf, askOf, inviteOf]) {
    for (const list of lot.values()) list.sort(inOrder);
  }

  /*
   * The reactions, in a fourth query rather than a join.
   *
   * Same argument as the other three: joining them onto the comments would
   * return every comment once per reaction, with its pictures repeated in each
   * copy. Asked for by comment id, which is why it waits until the comments
   * have come back.
   */
  /*
   * The group photos, in their own query for the same reason as the rest.
   *
   * A board without v75 has no such table, and the answer to that is a party
   * with no photos rather than a board with no parties — so an error here is
   * read as none.
   */
  // Asked now and read after the pictures, so it costs no extra wait.
  const logAsk = knowsStreamLog
    ? supabase.from("party_stream_log")
      .select("id, party_id, character_id, name, kind, at, broadcast_at")
      .in("party_id", ids)
      .order("id", { ascending: true })
    : null;
  const photoOf = new Map<number, GroupPhoto[]>();
  {
    const { data: shots, error: noShots } = await supabase.from("party_photos")
      .select("id, party_id, url, created_at")
      .in("party_id", ids)
      .order("created_at", { ascending: true });
    if (!noShots) {
      for (const r of (shots ?? []) as unknown as
        { id: number; party_id: number; url: string; created_at: string }[]) {
        const at = photoOf.get(r.party_id) ?? [];
        at.push({ id: String(r.id), url: r.url, at: r.created_at });
        photoOf.set(r.party_id, at);
      }
    }
  }

  const logOf = new Map<number, StreamLine[]>();
  if (logAsk) {
    const { data: lines, error: noLog } = await logAsk;
    if (noLog) {
      if (/party_stream_log/.test(noLog.message)) knowsStreamLog = false;
    } else {
      for (const r of (lines ?? []) as unknown as {
        id: number; party_id: number; character_id: number; name: string;
        kind: string; at: string; broadcast_at: string;
      }[]) {
        if (r.kind !== "on" && r.kind !== "off") continue;
        const on = logOf.get(r.party_id) ?? [];
        on.push({ id: r.id, characterId: r.character_id, name: r.name ?? "", kind: r.kind,
                  at: r.at, broadcastAt: r.broadcast_at });
        logOf.set(r.party_id, on);
      }
    }
  }

  const talk = (comments ?? []) as unknown as CommentRow[];
  const reactOf = new Map<number, Reaction[]>();
  if (talk.length) {
    const { data: reacts } = await supabase.from("party_comment_reactions")
      .select("comment_id, character_id, name, emoji")
      .in("comment_id", talk.map((c) => c.id));
    for (const r of (reacts ?? []) as unknown as ReactionRow[]) {
      const on = reactOf.get(r.comment_id) ?? [];
      const already = on.find((x) => x.emoji === r.emoji);
      const who = { characterId: r.character_id, name: r.name };
      if (already) already.by.push(who);
      else on.push({ emoji: r.emoji, by: [who] });
      reactOf.set(r.comment_id, on);
    }
  }

  const talkOf = new Map<number, PartyComment[]>();
  for (const c of talk) {
    const at = talkOf.get(c.party_id) ?? [];
    at.push({
      id: String(c.id),
      author: {
        characterId: c.author_character_id, name: c.author_name,
        avatar: c.author_avatar,
      },
      text: c.body ?? "",
      ...(c.images?.length ? { images: c.images } : {}),
      ...(reactOf.has(c.id) ? { reactions: reactOf.get(c.id) } : {}),
      at: c.created_at,
      deletedAt: c.deleted_at,
      editedAt: c.edited_at,
      ...(c.mentions?.length ? { mentions: c.mentions } : {}),
      ...(c.mentions_all ? { mentionsAll: true } : {}),
      replyTo: c.reply_to == null ? null : String(c.reply_to),
    });
    talkOf.set(c.party_id, at);
  }

  return rows.map((p) => partyOf(p, {
    seats: seatsOf.get(p.id) ?? {},
    floating: floatOf.get(p.id) ?? [],
    requests: askOf.get(p.id) ?? [],
    invites: inviteOf.get(p.id) ?? [],
    comments: talkOf.get(p.id) ?? [],
    photos: photoOf.get(p.id) ?? [],
    polls: pollOf ? (pollOf.get(p.id) ?? []) : undefined,
    ...(logOf.has(p.id) ? { streamLog: logOf.get(p.id) } : {}),
  }));
}

/**
 * The shut seats, minus any the party has asked somebody to sit in.
 *
 * Two things a lead can say about one chair that contradict each other:
 * "we are not looking for anybody here" and "would you take D4?". The listing
 * said both about The Epic of Alexander -- D3 and D4 shut, four invitations out
 * to them -- and the board believed the first, so an eight man fight advertised
 * itself as 4/6 with two free seats while the people who could fill them were
 * being asked about the other two.
 *
 * The invitation wins, because it is the more recent and the more specific
 * thing the lead did: shutting a seat is a standing statement about a chair and
 * asking somebody is an act aimed at that chair. Shut it again by withdrawing
 * the invitation, which is the same sentence said once.
 */
const stillShut = (shut: string[] | null, asked: Floater[] | undefined) => {
  const open = new Set(
    (asked ?? []).map((f) => askedAbout(f)).filter((s): s is string => !!s));
  return (shut ?? []).filter((id) => !open.has(id));
};

/** Everybody attached to one listing, however they are attached. */
interface Roster {
  seats: Record<string, SlotTaken>;
  floating: Floater[];
  requests: Floater[];
  invites: Floater[];
  comments: PartyComment[];
  photos?: GroupPhoto[];
  /** Undefined where the database has no questions yet. See knowsPolls. */
  polls?: PartyPoll[];
  streamLog?: StreamLine[];
}

/** A listing with nobody in it yet. See recentSetups. */
const NOBODY: Roster = {
  seats: {}, floating: [], requests: [], invites: [], comments: [],
};

/**
 * One row, as the party it describes.
 *
 * Lifted out of loadParties so that the one other thing that reads these rows
 * -- the list of settings a lead has used before -- cannot disagree with it
 * about what a column means. There was one mapping and there is still one; it
 * is now handed its people rather than looking them up.
 */
function partyOf(p: PostRow, who: Roster): Party {
  return ({
    id: String(p.id),
    contentKey: p.content_key,
    note: p.note ?? undefined,
    shape: p.shape as Shape,
    startsAt: p.starts_at,
    lengthMinutes: p.length_minutes,
    lengthUnit: (p.length_unit === "hours" ? "hours"
      : p.length_unit === "runs" ? "runs"
        : p.length_unit === "maps" ? "maps" : "food") as LengthUnit,
    ...(p.runs ? { runs: p.runs } : {}),
    ownerCharacterId: p.owner_character_id ?? -1,
    owner: p.owner,
    seats: who.seats,
    floating: who.floating,
    requests: who.requests,
    invites: who.invites,
    closed: stillShut(p.closed, who.invites),
    rules: p.rules ?? {},
    oneOfEachJob: p.one_of_each_job,
    progress: p.progress ?? undefined,
    loot: p.loot ?? undefined,
    spot: p.spot ?? undefined,
    maps: p.maps ?? undefined,
    // Only the ones the game still has, so a retired roulette cannot linger
    // on a listing written before it went.
    ...(p.roulettes?.length ? { roulettes: knownRoulettes(p.roulettes) } : {}),
    body: p.body ?? [],
    comments: who.comments,
    photos: who.photos ?? [],
    ...(who.polls ? { polls: who.polls } : {}),
    createdAt: p.created_at,
    updatedAt: p.updated_at ?? undefined,
    endedAt: p.ended_at,
    outcome: (p.outcome === "success" || p.outcome === "fail" || p.outcome === "test")
      ? p.outcome : null,
    isStatic: !!p.is_static,
    ...(isCoverPath(p.cover) ? { cover: p.cover } : {}),
    ...(p.will_stream ? { willStream: true } : {}),
    ...(who.streamLog?.length ? { streamLog: who.streamLog } : {}),
  });
}

/**
 * One setting a lead has used before, ready to be used again.
 *
 * Some parties are a standing arrangement: the same fight, the same four hours,
 * the same loot rule, the same write-up, every night at eight. Putting one up
 * meant filling in the same nine answers again, and the one that is actually
 * different — tonight's time — is the quickest of them.
 *
 * So the settings come back and the time does not. See PartyCreate's `again`.
 */
export interface Setup {
  /** Two listings whose forms would look identical are one of these. */
  key: string;
  /** The settings, with nobody in it. */
  party: Party;
  /** When it was last set up, which is also when its week restarted. */
  lastAt: string;
  /** How many there have been this week. A habit says so by its count. */
  times: number;
}

/**
 * The write-up, as something two of them can be compared by.
 *
 * Every block carries an id generated when it was typed, so the same write-up
 * posted on Monday and again on Tuesday differs in every block — which would
 * have made two identical parties two different setups, and made this list
 * useless to exactly the person it is for. The id is for React, not for the
 * reader, so it is not part of what the write-up says.
 *
 * An empty text block is the same as no block: the editor starts with one and
 * leaves it behind when nobody types in it.
 */
const saidIn = (body: PartyBlock[] | undefined) =>
  (body ?? [])
    .map((b) => ({ kind: b.kind, text: b.text?.trim() ?? "",
                   url: b.url ?? "", caption: b.caption?.trim() ?? "" }))
    .filter((b) => b.text || b.url);

/**
 * What the form would hold, and nothing about who was in it or when.
 *
 * The signature for telling two setups apart, and the list of what is actually
 * carried over. Everything here is an answer the lead typed; the roster, the
 * start time and the conversation are what the evening did with it.
 *
 * Key order is stable because these come back from jsonb, which Postgres stores
 * normalised — two identical settings stringify identically.
 */
const settingOf = (x: Party): string => JSON.stringify([
  x.contentKey, x.shape, (x.note ?? "").trim(),
  x.lengthUnit, x.lengthMinutes, x.runs ?? 0,
  x.oneOfEachJob ?? false, [...(x.closed ?? [])].sort(), x.rules ?? {},
  x.progress ?? null, x.loot ?? null, x.spot ?? null, x.maps ?? null,
  x.roulettes ?? null, saidIn(x.body),
]);

/** How long a setting is offered back, and how long using it again buys. */
const KEEP_DAYS = 7;

/**
 * The settings this lead has put up in the last week, most recent first.
 *
 * Deduplicated, because somebody who runs the same thing every night has seven
 * of them and a list of seven identical cards is a list nobody reads. The count
 * is kept instead, which says the thing the seven cards were saying.
 *
 * A week, counted from when each was last used. Using one again does not add a
 * card — it is the same setting — but it does restart the week, which is the
 * behaviour that matters: a standing arrangement stays offered for as long as
 * it is standing, and one that was tried twice in March goes quietly.
 *
 * From created_at rather than starts_at, because the question is when the lead
 * last set this up and not when the evening it was for happens to fall. A party
 * posted three weeks ahead would otherwise sit here for a month, and a whole
 * month is not what "last week" means to the person reading it.
 */
export async function recentSetups(
  supabase: SupabaseClient, userId: string, limit = 6,
): Promise<Setup[]> {
  const since = new Date(Date.now() - KEEP_DAYS * 24 * 3600_000).toISOString();
  const { data } = await readPosts((cols) => supabase.from("party_posts")
    .select(cols)
    .eq("owner", userId)
    .is("deleted_at", null)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(50));

  const out: Setup[] = [];
  const at = new Map<string, Setup>();
  for (const row of ((data ?? []) as unknown as PostRow[])) {
    const party = partyOf(row, NOBODY);
    const key = settingOf(party);
    const seen = at.get(key);
    if (seen) { seen.times += 1; continue; }
    // The newest of a kind is the one kept: it is the one whose write-up and
    // loot rule are current, and the older ones only say it has happened before.
    const one: Setup = { key, party, lastAt: row.created_at, times: 1 };
    at.set(key, one);
    out.push(one);
  }
  return out.slice(0, limit);
}

/* ── writing ──────────────────────────────────────────────────────────────── */

/**
 * Put a party on the board.
 *
 * The listing goes in first because everybody else needs its id. If the members
 * fail after that the party exists with only its owner in it, which is a party
 * somebody can fix by clicking a seat — the other order would leave orphaned
 * member rows pointing at nothing.
 */
export async function createParty(
  supabase: SupabaseClient, userId: string, p: Party,
): Promise<{ id: string } | { error: string }> {
  const { data, error } = await supabase.from("party_posts").insert({
    owner: userId,
    owner_character_id: p.ownerCharacterId > 0 ? p.ownerCharacterId : null,
    // Only where the database knows the word (v76), so a board ahead of its
    // migration can still put up an ordinary party.
    ...(knowsStatic ? { is_static: !!p.isStatic } : {}),
    content_key: p.contentKey,
    note: p.note ?? null,
    shape: p.shape,
    starts_at: p.startsAt,
    length_minutes: p.lengthMinutes,
    length_unit: p.lengthUnit,
    runs: p.lengthUnit === "runs" ? (p.runs ?? null) : null,
    one_of_each_job: !!p.oneOfEachJob,
    closed: p.closed ?? [],
    rules: p.rules ?? {},
    progress: p.progress ?? null,
    loot: p.loot ?? null,
    spot: p.spot ?? null,
    maps: p.maps ?? null,
    roulettes: p.roulettes?.length ? p.roulettes : null,
    body: p.body ?? [],
    // Only where the database has the column (v332). See knowsCover.
    ...(knowsCover ? { cover: isCoverPath(p.cover) ? p.cover : null } : {}),
    ...(knowsStream ? { will_stream: !!p.willStream } : {}),
  }).select("id").single();
  if (error || !data) return { error: error?.message ?? "no row" };

  const partyId = (data as { id: number }).id;
  const rows = [
    ...Object.entries(p.seats).map(([seat, v]) => ({
      party_id: partyId, seat,
      character_id: v.characterId, name: v.name, avatar: v.avatar,
      job: v.job ?? null, flex: v.flex ?? null,
      asked_by: v.by ?? "owner",
      confirmed_at: v.confirmedAt, invited_by: userId,
    })),
    ...(p.floating ?? []).map((f) => ({
      party_id: partyId, seat: null,
      character_id: f.characterId, name: f.name, avatar: f.avatar,
      job: f.job ?? null, flex: f.flex ?? null,
      asked_by: f.by ?? "owner",
      confirmed_at: f.confirmedAt, invited_by: userId,
    })),
  ];
  /*
   * Nobody twice, checked here rather than left to the constraint.
   *
   * party_members_once is on (party_id, character_id), and this is one insert:
   * a single duplicate takes the whole statement down, so a draft with the
   * lead both seated and flexing produced a party with nobody in it at all —
   * including the four people who were not duplicated. The listing is already
   * written by then, which is how the board ended up with a four-seat party
   * its own lead could not be found in.
   *
   * The seat wins, because it is the more specific of the two answers and it
   * is the one the grid is drawn from. Outsiders are left alone: they have no
   * id, the constraint does not apply to them, and two people called nothing
   * in particular are still two people.
   */
  const seen = new Set<number>();
  const once = rows.filter((r) => {
    if (r.character_id == null) return true;
    if (seen.has(r.character_id)) return false;
    seen.add(r.character_id);
    return true;
  });
  if (once.length) {
    const put = await supabase.from("party_members").insert(once);
    if (put.error) return { error: put.error.message };
  }
  return { id: String(partyId) };
}

/** Say something under a party. */
export async function addComment(
  supabase: SupabaseClient, userId: string, partyId: string,
  c: { characterId: number | null; name: string; avatar: string | null;
       text: string; images: string[];
       /** Characters named with an @. Decides who is told, and how. */
       mentions?: number[];
       /** Or the room, which is everybody in the party and nobody else. */
       mentionsAll?: boolean;
       /** The message this answers, where it answers one. */
       replyTo?: string | null },
): Promise<{ id: string } | { error: string }> {
  const { data, error } = await supabase.from("party_comments").insert({
    party_id: Number(partyId),
    author: userId,
    author_character_id: c.characterId,
    author_name: c.name,
    author_avatar: c.avatar,
    body: c.text,
    images: c.images,
    // Empty rather than an empty array: a column that is null for "nobody" is
    // one the trigger can test with coalesce and be done.
    mentions: c.mentions?.length ? c.mentions : null,
    mentions_all: !!c.mentionsAll,
    reply_to: c.replyTo ? Number(c.replyTo) : null,
  }).select("id").single();
  if (error || !data) return { error: error?.message ?? "no row" };
  return { id: String((data as { id: number }).id) };
}

/* ── asking to join ───────────────────────────────────────────────────────── */

/**
 * Ask for a seat.
 *
 * Written unconfirmed, which is what makes it a request rather than a fact: the
 * board goes on advertising the seat until the lead says yes, because a party
 * that counts unanswered requests as filled turns away the people it is looking
 * for. A trigger tells the lead; nothing here has to remember to.
 *
 * `seat` is null for a flex join — "I can play any of these, put me where you
 * need me". The resolver works out where that lands every time the party is
 * drawn, so there is nothing to decide here.
 *
 * And naming one seat does not hold it, which is v47's rule for invitations
 * arriving where it always belonged. One seat holds one row, so a request
 * written into the chair meant the first person to ask about D4 was the only
 * person who could: everybody after them collided with the constraint and was
 * told they were already in the party. The seat goes into the flex instead —
 * "I could take D4", which is what it always meant — and party_let_in claims
 * the chair at the moment the lead says yes.
 *
 * `own` is the exception and stays a real seat, because it is not a request.
 * The lead is not asking anybody, the row arrives answered, and there is
 * nothing between writing it and holding the chair.
 */
export async function askToJoin(
  supabase: SupabaseClient, userId: string, partyId: string,
  who: { characterId: number | null; name: string; avatar: string | null;
         job?: string | null; jobs?: string[]; flex?: Flex;
         seat?: string | null;
         /**
          * The lead taking a seat in their own party.
          *
          * Same row, already answered. Everybody else is asking, and what they
          * are asking is for the lead to say yes — which is not a question the
          * lead can be on both ends of. Left as a request it would put them in
          * their own waiting list to approve themselves.
          */
         own?: boolean },
): Promise<{ id: string } | { error: string }> {
  const wants = who.seat ?? null;
  const { data, error } = await supabase.from("party_members").insert({
    party_id: Number(partyId),
    seat: who.own ? wants : null,
    character_id: who.characterId,
    name: who.name,
    avatar: who.avatar,
    // One job named is a job settled; several is an offer, and `job` stays
    // empty until somebody picks from it.
    job: who.job ?? (who.jobs?.length === 1 ? who.jobs[0] : null),
    jobs: who.jobs && who.jobs.length > 1 ? who.jobs : null,
    // The seat asked for, carried rather than held. askedAbout reads it back
    // out of exactly this shape.
    flex: who.own ? (who.flex ?? null)
      : wants ? { seats: [wants] }
        : (who.flex ?? null),
    asked_by: who.own ? "owner" : "self",
    confirmed_at: who.own ? new Date().toISOString() : null,
    invited_by: userId,
  }).select("id").single();
  if (error || !data) return { error: error?.message ?? "no row" };
  return { id: String((data as { id: number }).id) };
}

/**
 * The listing, changed.
 *
 * The party's own details and nothing else: who is in it is not edited through
 * this form. A save that rewrote the roster would have to delete and recreate
 * every row to do it, and the thing those rows carry is whether somebody said
 * yes — which is not the lead's to retype. People join, leave and are let in
 * through the seat controls, which is where those decisions already live.
 *
 * updated_at is the database's, not ours: a trigger sets it on every update, so
 * a client with a wrong clock cannot claim a party was edited tomorrow.
 */
/**
 * A static's next session: its start, moved by its lead (lib/static-next.ts).
 * Only the start, so nothing else the lead had set can be written back stale.
 */
export async function setNextSession(
  supabase: SupabaseClient, partyId: string, startsAt: string,
): Promise<{ error?: string }> {
  const { data, error } = await supabase.from("party_posts")
    .update({ starts_at: startsAt }).eq("id", Number(partyId)).select("id");
  if (error) return { error: error.message };
  // Zero rows is the policy saying no: not theirs to move.
  if (!data?.length) return { error: "not yours" };
  return {};
}

/**
 * Whether the stored start is still this one: read just before telling the
 * room, so a lead and an admin moving it moments apart do not leave the newest
 * message saying a time the listing no longer has. (Two saves in the same
 * second can still cross; the listing, and the room's line drawn from it,
 * stay right either way.) A read that fails says nothing either way: the save
 * itself went through, so the room is told.
 */
export async function nextSessionIs(supabase: SupabaseClient, partyId: string, startsAt: string): Promise<boolean> {
  const { data, error } = await supabase.from("party_posts").select("starts_at").eq("id", Number(partyId)).maybeSingle();
  if (error) return true;
  return !!data && Date.parse(String(data.starts_at)) === Date.parse(startsAt);
}

export async function updateParty(
  supabase: SupabaseClient, partyId: string, p: Party,
): Promise<{ error?: string }> {
  const { error } = await supabase.from("party_posts").update({
    ...(knowsStatic ? { is_static: !!p.isStatic } : {}),
    content_key: p.contentKey,
    note: p.note ?? null,
    shape: p.shape,
    starts_at: p.startsAt,
    length_minutes: p.lengthMinutes,
    length_unit: p.lengthUnit,
    runs: p.lengthUnit === "runs" ? (p.runs ?? null) : null,
    one_of_each_job: !!p.oneOfEachJob,
    closed: p.closed ?? [],
    rules: p.rules ?? {},
    progress: p.progress ?? null,
    loot: p.loot ?? null,
    spot: p.spot ?? null,
    maps: p.maps ?? null,
    roulettes: p.roulettes?.length ? p.roulettes : null,
    body: p.body ?? [],
    ...(knowsCover ? { cover: isCoverPath(p.cover) ? p.cover : null } : {}),
    ...(knowsStream ? { will_stream: !!p.willStream } : {}),
  }).eq("id", Number(partyId));
  return error ? { error: error.message } : {};
}

/**
 * Over, when the lead says it is over.
 *
 * A stamp rather than a state, so "ended" and "ends at" are the same question
 * with one answer. Early or late both work: a farm party that finished three
 * runs ahead of the estimate and a prog night that ran two hours past it are
 * the same correction, and the estimate was never more than a guess.
 *
 * Nothing is destroyed. The party happened — or was called off, which is also
 * something that happened — and it keeps its conversation and its roster
 * either way. What stops is the board offering it as somewhere to go.
 *
 * Plain column, no function: unlike retiring, this does not hide the row from
 * the policy that has to read it back, so there is nothing here for the two
 * policies to disagree about.
 */
export async function finishParty(
  supabase: SupabaseClient, partyId: string, on = true,
): Promise<{ error?: string }> {
  // Reopening takes the verdict off with the end: a party that is running
  // again has not yet gone any particular way.
  const { error } = await supabase.from("party_posts")
    .update(on ? { ended_at: new Date().toISOString() }
               : { ended_at: null, outcome: null })
    .eq("id", Number(partyId));
  return error ? { error: error.message } : {};
}

/**
 * Close it, and say how it went.
 *
 * Success from the lead or an admin, test from an admin only — the database
 * refuses a lead's test (v73), so a button drawn by mistake still cannot put
 * the word on. Fail is never written from here; see party_fail_expired.
 *
 * The end is stamped only where it has not been already: a party whose time
 * ran out and was marked a fail keeps the moment it actually finished, and
 * saying afterwards that it went well does not move that.
 *
 * The verdict is written first and the photos after it. A photo that fails to
 * go up is worth saying, but it should not cost the lead the success they came
 * to record; the photos can be added again from the party.
 */
export async function closeParty(
  supabase: SupabaseClient, userId: string, party: Party,
  outcome: "success" | "test", photos: File[] = [],
): Promise<{ error?: string }> {
  const { error } = await supabase.from("party_posts")
    .update({
      outcome,
      // Stamped only on a party that has not finished by either route: not
      // one the lead already ended, and not one whose time simply ran out.
      ...(party.endedAt || new Date(endsAt(party)).getTime() <= Date.now()
        ? {} : { ended_at: new Date().toISOString() }),
    })
    .eq("id", Number(party.id));
  if (error) return { error: error.message };
  if (outcome !== "success" || !photos.length) return {};
  return addGroupPhotos(supabase, userId, party.id, photos);
}

/** The group photo bucket. See v75. */
export const GROUP_BUCKET = "party-photos";

/**
 * Group photos, added to a party's own folder and to its list.
 *
 * The file goes up as it is. Everything else on this board is re-encoded to
 * WebP when that saves a quarter of its weight, which is right for a
 * screenshot somebody glances at in a thread and wrong for a photo kept for
 * later: the original is the one worth having, and re-encoding it is a
 * generation of quality nobody can get back.
 *
 * One at a time, in the order they were chosen, so the list reads in that
 * order. The file first and the row after it — a row pointing at a file that
 * never arrived would be a broken picture in the archive, and a file with no
 * row is only a file.
 */
export async function addGroupPhotos(
  supabase: SupabaseClient, userId: string, partyId: string, files: File[],
): Promise<{ error?: string }> {
  for (const file of files) {
    if (!file.type.startsWith("image/")) return { error: "not-image" };
    if (file.size > MAX_UPLOAD_BYTES) return { error: "too-big" };
    const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "png";
    const path = `${partyId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const up = await supabase.storage.from(GROUP_BUCKET)
      .upload(path, file, { cacheControl: "31536000", upsert: false, contentType: file.type });
    if (up.error) return { error: up.error.message };
    const url = supabase.storage.from(GROUP_BUCKET).getPublicUrl(path).data.publicUrl;
    const { error } = await supabase.from("party_photos").insert({
      party_id: Number(partyId), url, path, uploaded_by: userId,
    });
    if (error) return { error: error.message };
  }
  return {};
}

/**
 * Taking one down.
 *
 * A tombstone rather than a delete, which is the opposite of what a dropped
 * seat gets and for the opposite reason: a seat is not a record of anything
 * once it is empty, and a party is — it has a conversation attached to it, and
 * people who were in it. Everything that reads the board filters on this
 * column already, so a retired party leaves the board and keeps its history.
 *
 * Through a function rather than by writing the column, which is v55's doing
 * and worth a line here. Setting deleted_at over the table was refused: the
 * read policy is `deleted_at is null`, so the update handed back a row the
 * same statement was no longer allowed to see, and the owner could change
 * every other column on their own listing except this one. The function asks
 * the ownership question plainly instead.
 *
 * Who may is still the owner or an admin, because somebody has to be able to
 * take down a listing whose author has gone quiet. False means it was already
 * gone, which is a second press rather than a failure, and reads the same way
 * to the caller as having just retired it.
 */
export async function deleteParty(
  supabase: SupabaseClient, partyId: string,
): Promise<{ error?: string }> {
  const { error } = await supabase.rpc("party_retire", {
    p_party: Number(partyId),
  });
  return error ? { error: error.message } : {};
}

/**
 * Let somebody in.
 *
 * Not one column any more, which is what v59 changed. A request names its seat
 * in the flex and does not hold it, so saying yes has two halves — the answer
 * and the chair — and they have to be one statement or two people let in at
 * once could be handed the same seat. The database does both and decides the
 * race; whoever it cannot seat is in the party as a floater, which is where
 * somebody who asked for "anywhere" was always going to land.
 *
 * Which seat they got is not reported back. There is only one person pressing
 * this — the lead, on their own party, one request at a time — so the answer
 * is whatever the board shows a moment later, and the board is reloaded either
 * way.
 */
export async function confirmSeat(
  supabase: SupabaseClient, seatRowId: number,
): Promise<{ error?: string }> {
  const { error } = await supabase.rpc("party_let_in", { p_member: seatRowId });
  return error ? { error: error.message } : {};
}

/**
 * What happened when somebody said yes. See v47, and v61 for "full".
 *
 * Since v352 a party that filled up while they were deciding takes them in as
 * a reserve, so "full" only comes from a database that has not run it yet. It
 * still has to be said out loud there, because the button they pressed
 * promised otherwise.
 */
export type Accepted = "seat" | "flex" | "gone" | "full";

/**
 * Say yes to an invitation, and take the suggested seat if it is still there.
 *
 * Through the database rather than as two statements from here, because two
 * people accepting the same seat in the same second is the whole problem this
 * is meant to solve: the unique index decides, and whoever loses is put in the
 * party without a seat instead of having their acceptance fail.
 */
export async function acceptInvite(
  supabase: SupabaseClient, seatRowId: number,
): Promise<{ got: Accepted } | { error: string }> {
  const { data, error } = await supabase.rpc("party_accept", { p_member: seatRowId });
  if (error) return { error: error.message };
  return { got: (data as Accepted) ?? "flex" };
}

/**
 * Say yes to an invitation, into the seat they picked.
 *
 * Two statements because the database's own function answers the invitation
 * and claims whatever seat the row names — so the row is told which seat first,
 * and then answered. The chair is still claimed by party_accept in one
 * statement, which is what keeps two people answering at once from both
 * getting it.
 *
 * The job rides along on the first write. It is optional everywhere it is
 * asked for, so null is a normal answer and not a missing one.
 */
export async function acceptInto(
  supabase: SupabaseClient, seatRowId: number, seat: string,
  job: string | null,
): Promise<{ got: Accepted } | { error: string }> {
  const { error: first } = await supabase.from("party_members")
    .update({ flex: { seats: [seat] }, ...(job ? { job } : {}) })
    .eq("id", seatRowId);
  if (first) return { error: first.message };
  return acceptInvite(supabase, seatRowId);
}

/**
 * Stand up, and stay in the party.
 *
 * The other half of taking a seat, and it had nowhere to be done from: the
 * only way out of a chair was out of the evening. Somebody who has said yes
 * and would rather leave the seat open while the party sorts itself out is
 * exactly who the bench is for.
 *
 * The offer they are standing up into is theirs to say. "Anywhere" is the
 * common one and stays the default, but somebody who can play the two DPS
 * seats and nothing else is making a different and more useful offer, and
 * writing "anywhere" over it would have the resolver put them in the healer
 * seat it was trying to fill.
 */
export async function leaveSeat(
  supabase: SupabaseClient, seatRowId: number, flex: Flex = { all: true },
): Promise<{ error?: string }> {
  const { error } = await supabase.from("party_members")
    .update({ seat: null, flex })
    .eq("id", seatRowId);
  return error ? { error: error.message } : {};
}

/**
 * Take a free seat, once already in.
 *
 * The other half: you say yes first and choose where you are standing
 * afterwards, which is the order people decide in. Returns "taken" when
 * somebody got there first, which is a thing to say rather than an error.
 */
export async function takeSeat(
  supabase: SupabaseClient, seatRowId: number, seat: string,
  job: string | null = null,
): Promise<{ got: "seat" | "taken" | "gone" } | { error: string }> {
  // Written before the claim, because the claim clears the flex and this is
  // the same row: two writes in the other order would fight each other.
  if (job) {
    const { error: first } = await supabase.from("party_members")
      .update({ job }).eq("id", seatRowId);
    if (first) return { error: first.message };
  }
  const { data, error } = await supabase.rpc("party_take_seat", {
    p_member: seatRowId, p_seat: seat,
  });
  if (error) return { error: error.message };
  return { got: (data as "seat" | "taken" | "gone") ?? "taken" };
}

/**
 * Change the job somebody is bringing to the seat they already have.
 *
 * Only the job. The seat is settled and so is whether they said yes; this is
 * the one fact about a locked seat that is still the sitter's to change on the
 * night. The same write takeSeat makes before its claim, without the claim.
 */
export async function setSeatJob(
  supabase: SupabaseClient, seatRowId: number, job: string | null,
): Promise<{ error?: string }> {
  const { error } = await supabase.from("party_members")
    .update({ job }).eq("id", seatRowId);
  return error ? { error: error.message } : {};
}

/**
 * What happened when the lead moved somebody. See v95.
 *
 * "changed" is the board being out of date rather than anything going wrong:
 * the seat is not as the lead last saw it — somebody sat down in it, or the
 * person they meant to swap with has moved since — and nobody has been
 * touched. The answer is to look again, which the reload does.
 */
export type Moved = "moved" | "swapped" | "same" | "changed" | "gone";

/**
 * The lead moving somebody in their own party.
 *
 * Into a free seat, into a taken one — which swaps the two — or to Flex when
 * `seat` is null. Nobody is asked: the seats are the lead's to arrange, the
 * same as they are in the game. The person moved is told, by a trigger on the
 * seat itself rather than by this, so they hear about it whichever way their
 * chair changed.
 *
 * One statement in the database, because a swap is three writes and half of
 * one is two people in the wrong chairs. `holder` is who the lead saw in the
 * seat, and the database refuses to swap with anybody else. The jobs go with
 * the two people only where their new seats can play them — which is the
 * page's to say, since which job heals is a fact kept beside the icons.
 */
export async function moveMember(
  supabase: SupabaseClient, seatRowId: number, seat: string | null,
  o: { holder: number | null; keepJob: boolean; keepTheirJob: boolean },
): Promise<{ got: Moved } | { error: string }> {
  const { data, error } = await supabase.rpc("party_move", {
    p_member: seatRowId,
    p_seat: seat,
    p_with: o.holder,
    p_keep_job: o.keepJob,
    p_keep_their_job: o.keepTheirJob,
  });
  if (error) return { error: error.message };
  return { got: (data as Moved) ?? "changed" };
}

/**
 * Take a seat back: turned down, withdrawn, or somebody leaving.
 *
 * A real delete rather than a tombstone, for the reason v39 gives: a seat is
 * not a record of anything once it is empty, and a hidden row would have to be
 * filtered out of every count on the board.
 */
export async function dropSeat(
  supabase: SupabaseClient, seatRowId: number,
): Promise<{ error?: string }> {
  const { error } = await supabase.from("party_members").delete().eq("id", seatRowId);
  return error ? { error: error.message } : {};
}

/**
 * The lead taking somebody out of their own party.
 *
 * The same delete as dropSeat, asked to say what it did. A delete the policies
 * do not allow is not an error: it touches no rows and comes back clean, and a
 * button that looked as if it had worked is the one thing this must not be.
 * `gone` is no row deleted, which is also what a second press, or somebody who
 * left a moment ago, looks like: either way the board is worth reading again.
 *
 * Whoever was taken out is told by a trigger on the row (v352), so they hear
 * about it from whichever button did it.
 */
export async function kickMember(
  supabase: SupabaseClient, seatRowId: number,
): Promise<{ error: string } | { got: "out" | "gone" }> {
  const { data, error } = await supabase.from("party_members")
    .delete().eq("id", seatRowId).select("id");
  if (error) return { error: error.message };
  return { got: data?.length ? "out" : "gone" };
}

/**
 * People the lead has just added to their own party.
 *
 * Invitations, not memberships: asked_by says the lead asked, and nothing is
 * confirmed — being added to a party is not the same as having agreed to come,
 * and the seat grid already draws the difference. Somebody from off this site
 * is the exception and arrives answered, because there is no account behind
 * them to do the answering.
 *
 * Only people who are not in it yet. The form shows everybody, and everybody
 * already there is locked in it: the rows carry whether somebody said yes,
 * which is theirs and not the lead's to retype. Anyone the form hands back
 * without a row id is somebody who was added just now.
 *
 * One insert, deduplicated first, for the reason createParty learned the hard
 * way: party_members_once is on (party_id, character_id) and a single
 * collision takes the whole statement with it.
 */
export async function inviteMembers(
  supabase: SupabaseClient, userId: string, partyId: string,
  who: { seat: string | null; characterId: number | null; name: string;
         avatar: string | null; job?: string | null; jobs?: string[];
         flex?: Flex | null; confirmedAt?: string | null }[],
): Promise<{ error?: string; added: number }> {
  if (!who.length) return { added: 0 };
  const seen = new Set<number>();
  const once = who.filter((w) => {
    if (w.characterId == null) return true;
    if (seen.has(w.characterId)) return false;
    seen.add(w.characterId);
    return true;
  });
  const { error } = await supabase.from("party_members").insert(
    once.map((w) => ({
      party_id: Number(partyId),
      seat: w.seat,
      character_id: w.characterId,
      name: w.name,
      avatar: w.avatar,
      job: w.job ?? (w.jobs?.length === 1 ? w.jobs[0] : null),
      jobs: w.jobs && w.jobs.length > 1 ? w.jobs : null,
      flex: w.flex ?? null,
      asked_by: "owner",
      confirmed_at: w.confirmedAt ?? null,
      invited_by: userId,
    })));
  return error ? { error: error.message, added: 0 } : { added: once.length };
}

/**
 * The lead's own place, changed from the listing form.
 *
 * One row and only one: the caller's. The form has never written the roster
 * and still does not — who else is in a party is settled by those people
 * saying yes, and a save that rewrote the list would be the lead retyping
 * other people's answers. But their own place is theirs, and the form is
 * where they were looking for it.
 *
 * Three things can have happened, and they are three different calls rather
 * than one upsert: joining is a new row, leaving destroys one, and moving
 * keeps the row — which matters, because the row is where "they said yes"
 * lives and a move that dropped and re-added it would quietly reset that.
 *
 * Taking a seat goes through party_take_seat even here, so the lead editing
 * their listing races for a seat on the same terms as somebody pressing join
 * on the party page. The index decides; `taken` is the answer when it decides
 * against them, which is a thing to say rather than an error.
 */
export async function setOwnSeat(
  supabase: SupabaseClient, userId: string, partyId: string,
  me: { characterId: number; name: string; avatar: string | null },
  was: { rowId?: number; seat: string | null; flex: Flex | null } | null,
  want: { seat: string | null; flex: Flex | null } | null,
): Promise<{ error?: string; taken?: string }> {
  if (!was && !want) return {};

  if (!was) {
    const r = await askToJoin(supabase, userId, partyId, {
      characterId: me.characterId, name: me.name, avatar: me.avatar,
      seat: want!.seat, flex: want!.flex ?? undefined, own: true,
    });
    return "error" in r ? { error: r.error } : {};
  }

  // Nothing to delete where there is no row: a draft the database never saw.
  if (was.rowId == null) return {};
  if (!want) return dropSeat(supabase, was.rowId);

  const same = was.seat === want.seat
    && JSON.stringify(was.flex ?? null) === JSON.stringify(want.flex ?? null);
  if (same) return {};

  if (want.seat) {
    const r = await takeSeat(supabase, was.rowId, want.seat);
    if ("error" in r) return { error: r.error };
    return r.got === "taken" ? { taken: want.seat } : {};
  }

  // Out of the seat and back to flexible, which party_take_seat has no way to
  // say — it only ever puts somebody into one.
  const { error } = await supabase.from("party_members")
    .update({ seat: null, flex: want.flex ?? { all: true } })
    .eq("id", was.rowId);
  return error ? { error: error.message } : {};
}

/**
 * Change what a message says.
 *
 * The stamp goes on from here rather than from a trigger, because a delete
 * also updates the row and is not an edit — and a line that claimed to have
 * been edited the moment it was deleted would be the tombstone lying about
 * what happened to it.
 */
export async function editComment(
  supabase: SupabaseClient, commentId: string, text: string,
): Promise<{ error?: string }> {
  const { error } = await supabase.from("party_comments")
    .update({ body: text, edited_at: new Date().toISOString() })
    .eq("id", Number(commentId));
  return error ? { error: error.message } : {};
}

/**
 * Take one back.
 *
 * Only the stamp is sent. What the row keeps is the database's decision, not
 * this function's: a trigger blanks the body and the pictures, so the promise
 * that a deleted message is gone does not depend on which client made the
 * call.
 */
export async function dropComment(
  supabase: SupabaseClient, commentId: string,
): Promise<{ error?: string }> {
  const { error } = await supabase.from("party_comments")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", Number(commentId));
  return error ? { error: error.message } : {};
}

/**
 * Put a reaction on a reply, or take it off again.
 *
 * One call for both, because from the reader's side it is one button: the
 * second press on the same emoji is how you undo the first. Which it does is
 * decided by what is already there rather than by the caller, so two windows
 * open on the same party cannot disagree about what the button means.
 */
export async function toggleReaction(
  supabase: SupabaseClient, userId: string, commentId: string, emoji: string,
  who: { characterId: number | null; name: string },
  mine: boolean,
): Promise<{ error?: string }> {
  if (mine) {
    const { error } = await supabase.from("party_comment_reactions")
      .delete()
      .eq("comment_id", Number(commentId))
      .eq("profile_id", userId)
      .eq("emoji", emoji);
    return error ? { error: error.message } : {};
  }
  const { error } = await supabase.from("party_comment_reactions").insert({
    comment_id: Number(commentId),
    profile_id: userId,
    character_id: who.characterId,
    name: who.name,
    emoji,
  });
  // Pressing it twice quickly races itself against the unique index. The row
  // it collided with is the row the reader wanted, so this is not a failure to
  // report — it is the second press finding the first already done.
  if (error && !/duplicate key/i.test(error.message)) return { error: error.message };
  return {};
}

/* ── questions ────────────────────────────────────────────────────────────── */

/*
 * Every one of these is a function in the database rather than a row written
 * from here (v136). A question and its choices have to arrive together, "one
 * answer only" is a rule about another table's row, and the name under an
 * answer is the database's to read off the caller's own profile — none of
 * which a table policy can say. So the page sends what was pressed and the
 * database decides whether it counts.
 */

/** The lead asking the party something. Its people are told by the database. */
export async function askPoll(
  supabase: SupabaseClient, partyId: string,
  q: { question: string; choices: string[]; multi: boolean },
): Promise<{ id: string } | { error: string }> {
  const { data, error } = await supabase.rpc("party_poll_create", {
    p_party: Number(partyId),
    p_question: q.question,
    p_options: q.choices,
    p_multi: q.multi,
  });
  if (error || data == null) return { error: error?.message ?? "no row" };
  return { id: String(data) };
}

/**
 * My answer, whole: exactly these choices, replacing whatever I had said.
 *
 * One call for answering, changing my mind and taking it back (an empty list),
 * because on the card it is one press — and so two windows open on the same
 * question cannot leave me holding an answer neither of them shows.
 */
export async function answerPoll(
  supabase: SupabaseClient, pollId: string, picks: string[],
): Promise<{ error?: string }> {
  const { error } = await supabase.rpc("party_poll_vote", {
    p_poll: Number(pollId), p_options: picks.map(Number),
  });
  return error ? { error: error.message } : {};
}

/** One more choice on a question that is still open. The lead's. */
export async function addPollChoice(
  supabase: SupabaseClient, pollId: string, label: string,
): Promise<{ error?: string }> {
  const { error } = await supabase.rpc("party_poll_add_option", {
    p_poll: Number(pollId), p_label: label,
  });
  return error ? { error: error.message } : {};
}

/** Stop taking answers, or start again. The answers stay either way. */
export async function closePoll(
  supabase: SupabaseClient, pollId: string, closed = true,
): Promise<{ error?: string }> {
  const { error } = await supabase.rpc("party_poll_close", {
    p_poll: Number(pollId), p_closed: closed,
  });
  return error ? { error: error.message } : {};
}

/** Take a question down, with its answers. Not a tombstone: see v136. */
export async function dropPoll(
  supabase: SupabaseClient, pollId: string,
): Promise<{ error?: string }> {
  const { error } = await supabase.rpc("party_poll_drop", { p_poll: Number(pollId) });
  return error ? { error: error.message } : {};
}

/* ── pictures ─────────────────────────────────────────────────────────────── */

/**
 * One screenshot, stored and turned into a URL.
 *
 * The same arrangement the feedback attachments use, down to the re-encode: a
 * game screenshot is a large PNG of mostly flat colour and WebP takes it apart.
 * The path starts with the uploader's id because the storage policy insists on
 * it, and carries the time and some randomness because everybody's screenshot
 * is called the same thing.
 */
export async function uploadPartyImage(
  supabase: SupabaseClient, userId: string, file: File,
): Promise<{ url: string } | { error: string }> {
  if (!file.type.startsWith("image/")) return { error: "not-image" };
  if (file.size > MAX_UPLOAD_BYTES) return { error: "too-big" };

  let body: Blob = file;
  let ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "png";
  let type: string | undefined;
  try {
    const lighter = await makeFull(file);
    if (lighter) { body = lighter; ext = "webp"; type = "image/webp"; }
  } catch { /* the original will do */ }

  const at = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const up = await supabase.storage.from(PARTY_BUCKET)
    .upload(at, body, { cacheControl: "31536000", upsert: false, contentType: type });
  if (up.error) return { error: up.error.message };

  return { url: supabase.storage.from(PARTY_BUCKET).getPublicUrl(at).data.publicUrl };
}

/* ── a party's own picture (v332) ─────────────────────────────────────────── */

/**
 * A cropped cover, stored.
 *
 * Already cut to the banner's shape and encoded in the browser (see
 * CoverCrop), so it goes up as it is: re-encoding it again would only lose
 * some of what the crop kept. Its own name shape, `cover-…`, which is the only
 * one the column accepts.
 */
export async function uploadPartyCover(
  supabase: SupabaseClient, userId: string, blob: Blob,
): Promise<{ path: string } | { error: string }> {
  const ext = blob.type === "image/webp" ? "webp"
    : blob.type === "image/png" ? "png"
      : blob.type === "image/jpeg" ? "jpg" : null;
  if (!ext) return { error: "not-image" };
  if (blob.size > MAX_UPLOAD_BYTES) return { error: "too-big" };
  const path = newCoverPath(userId, ext);
  const up = await supabase.storage.from(PARTY_BUCKET)
    .upload(path, blob, { cacheControl: "31536000", upsert: false, contentType: blob.type });
  if (up.error) return { error: up.error.message };
  return { path };
}

/**
 * The pictures other parties of this fight have worn, the most used first.
 *
 * Every party that carries one, not deleted, read the way the board reads
 * parties (members only), and counted in the browser: at the board's size a
 * fight has had dozens of parties at most, and a function to count them would
 * be a second place for "used" to mean something. Empty before v332 has run.
 */
export async function loadCoverChoices(
  supabase: SupabaseClient, keys: readonly string[], key: string,
): Promise<CoverChoice[]> {
  if (!knowsCover || !keys.length) return [];
  const { data, error } = await supabase.from("party_posts")
    .select("cover, content_key, created_at")
    .in("content_key", keys.slice(0, 20))
    .not("cover", "is", null)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) {
    if (/cover/.test(error.message)) knowsCover = false;
    return [];
  }
  return rankCovers((data ?? []) as { cover: string | null; content_key: string; created_at: string }[], key);
}

/**
 * Whether the database has v332's column, as far as this page knows.
 *
 * True until a read says otherwise, which the board's first load does; the
 * cover controls are drawn only while it holds, so nobody uploads a picture
 * the database would then not take.
 */
export const coversReady = (): boolean => knowsCover;
/** Whether a party can say it will be streamed: v356 has run. */
export const streamReady = (): boolean => knowsStream;

/**
 * Change only the picture of a party already up.
 *
 * Its own small write rather than the whole form's: the picture is the one
 * thing a lead changes on a whim, and resaving every field for it would also
 * ask "save these changes?" about nine things nobody touched. The update fires
 * the same trigger as any other (v57), so the Discord board is drawn again
 * with the new picture's address.
 */
export async function setPartyCover(
  supabase: SupabaseClient, partyId: string, path: string | null,
): Promise<{ error?: string }> {
  if (path !== null && !isCoverPath(path)) return { error: "not-image" };
  const { error } = await supabase.from("party_posts")
    .update({ cover: path })
    .eq("id", Number(partyId));
  return error ? { error: error.message } : {};
}
