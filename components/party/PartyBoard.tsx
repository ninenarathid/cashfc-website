"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { PersonOption } from "@/lib/people";
import type {
  ContentDef, ContentSeed, LootRule, Party, PartyComment, PartyStatus,
  ProgressAt, SlotRole,
} from "@/lib/party";
import type { DutyArt } from "@/lib/duty";
import {
  KIND_COLOR, KIND_ICON, KIND_ORDER, ROLE_LABEL,
  LOOT_LABEL, PROGRESS_LABEL, catalogue, dayKey, endsAt, fmtDay,
  fmtTime, hasBody, lengthIsEstimate, lootText, mapsText,
  clashFor,
  heldSeat,
  isFight,
  needsByRole, partyStatus, placeOf, isEmpty, isFull, progressText, resolveParty, slotsOf, spotText,
  worldText,
  timeIsEstimate,
} from "@/lib/party";
import { createClient } from "@/lib/supabase/client";

import {
  acceptInto, addComment, askToJoin, createParty, deleteParty, dropComment,
  editComment, toggleReaction, uploadPartyImage,
  leaveSeat, loadParties, takeSeat, setSeatJob,
  finishParty,
  inviteMembers,
  kickMember,
  moveMember,
  setOwnSeat,
  updateParty, setNextSession, nextSessionIs,
  recentSetups,
  coversReady, streamReady,
  setPartyCover,
  type Setup,
} from "@/lib/party-db";
import { useLiveParties } from "@/lib/party-live";
import type { SuggestRow } from "@/lib/suggest";
import { mapLabel } from "@/lib/treasure";
import { useLang } from "@/lib/i18n";
import Link from "next/link";
import { freeAt, helpersIn } from "@/lib/suggest";
import {
  headSay, kindSay, lengthSay, lootLine, whenFull, whyEstimate,
} from "@/lib/party-i18n";
import PartySeats, { NeedLine, SeatLive, seatState } from "@/components/party/PartySeats";
import PartyLive, { LivePill, PlannedPill, StreamNote } from "@/components/party/PartyLive";
import StaticNext, { staticWhenKey } from "@/components/party/StaticNext";
import { askOnAirAgain, useOnAir } from "@/components/party/onAir";
import type { ThreadEvent } from "@/components/ui/Messages";
import type { LiveView } from "@/lib/party-stream";
import { OneEachMark, jobFits } from "@/components/party/JobRule";
import TagIcon from "@/components/TagIcon";
import PartyIcon from "@/components/party/PartyIcon";
import { fmtDateTime } from "@/lib/dates";
import WantList from "@/components/party/WantList";
import type { Want } from "@/lib/wants";
import { loadWants } from "@/lib/wants";
import ConfirmDialog from "@/components/ConfirmDialog";
import FoodIcon from "@/components/party/FoodIcon";
import { PartyBody } from "@/components/party/PartyBody";
import { ProgressChip } from "@/components/party/ProgressTrack";
import { LootChip } from "@/components/party/LootPlan";
import { SpotChip } from "@/components/party/WherePicker";
import MapShot from "@/components/party/MapShot";
import Messages from "@/components/ui/Messages";
import { useAvatarOverrides } from "@/lib/avatars";
import PartyCreate from "@/components/party/PartyCreate";
import PartyJoin, { pendingAsks } from "@/components/party/PartyJoin";
import Modal, {
  SHEET_WIDE, Sheet, useIsPhone, useRoomBeside,
} from "@/components/ui/Modal";
import { StatusPill, WhenLine, useNow } from "@/components/party/PartyClock";
import CloseParty, { GroupPhotos, StaticTag, SuccessTag } from "@/components/party/CloseParty";
import { useAdmin } from "@/lib/admin";
import ShareParty from "@/components/party/ShareParty";
import PfHelper from "@/components/party/PfHelper";
import PartyPolls from "@/components/party/PartyPolls";
import { openPolls, pollWaitsOn } from "@/lib/party-poll";
import { partyArt } from "@/lib/party-cover";
import CoverPicker from "@/components/party/CoverPicker";
import GuideLink from "@/components/guides/GuideLink";

/**
 * Who is running what, and when.
 *
 * The FC arranges everything in Discord, where a party posted on Tuesday is
 * eight messages up by Wednesday and the only way to know whether it still
 * needs a healer is to read the replies. This is the same information as a list
 * that can be filtered: what, when, and which seats are still open.
 *
 * Built on the member board's chrome on purpose — the chip row, the search box,
 * the panel of narrowing controls underneath. Not to save work: it is the same
 * question ("who, out of many, matches what I want?") and somebody who has used
 * one page should not have to learn a second set of controls to use the other.
 *
 * Who may look is not decided here. This draws a board for whoever is handed to
 * it, and PartyFinder is the one that says who that may be — so the view can be
 * rendered and looked at without an admin session, which is the only way it
 * could be checked at all while the page is shut.
 */

/**
 * The keys of the sections that are not days. No date can collide with them.
 *
 * Three, because standing in a party has three answers and the board was
 * giving one. A party that asked you and is waiting on your reply sat under
 * "parties you are in" beside the ones you are actually in — which tells
 * somebody they have decided something they have not, and buries the one
 * row on the page that cannot move without them.
 */
const INVITED = "\u0000invited";
const MINE = "\u0000mine";
const ASKED = "\u0000asked";
const ON_AIR = "\u0000onair";
const STATIC = "\u0000static";

type Sort = "soon" | "new" | "open";
type When = "" | "today" | "3d" | "week";

/**
 * On the board, or in the past.
 *
 * Two settings, not seven. The five states are worth telling apart on a row —
 * "starting soon" and "just ended" are different things to know at a glance —
 * and are not worth filtering by one at a time: nobody looks for the parties
 * that are between fifty and sixty minutes away. The question a reader actually
 * has is whether they are looking at tonight or at last week.
 *
 * "" means everything that has not finished, which is the board's job. Ended is
 * not deleted, and "how did Tuesday go" is answered by the other setting.
 */
type StatusPick = "" | "done";

const EMPTY = {
  role: "" as SlotRole | "", when: "" as When, openOnly: false,
  prog: "" as ProgressAt | "",
  loot: "" as LootRule | "",
  status: "" as StatusPick,
  /** Only parties that start in an hour the reader said they play. */
  free: false,
};


/**
 * One party, opened.
 *
 * A window rather than the row growing downwards. The row had to carry the
 * write-up, the seat grid, the join controls and the whole conversation, which
 * pushed every other party off the screen and made a link to one land on a page
 * that looked exactly like the page without it — the thing you followed the
 * link for was somewhere in the middle of a list, quietly expanded.
 *
 * Now the link arrives at the party. Which is what a link to a party should do,
 * and is the whole reason the address carries an id.
 */
/** No views on air: one shared empty list, so the room's memo has nothing new to see. */
const NO_VIEWS: readonly LiveView[] = [];

function PartyDetail(
  { party, def, now, people, me, userId, supabase, refresh, setErr, setParties,
    parties, onClose, onEdit, suggest = [], labels = [], content = [],
    live = NO_VIEWS, liveAgain }: {
    /** The catalogue, for which other fights' pictures this one may borrow. */
    content?: readonly ContentDef[];
    /** Its members' Twitch streams that are on air now (v356). See PartyLive. */
    live?: readonly LiveView[];
    /** Ask Twitch again now, after this browser claimed or dropped a stream. */
    liveAgain?: () => void;
    /** Everybody's records, for who in this party has already cleared it. */
    suggest?: SuggestRow[];
    /** The tier's labels, which is how the savage clears are indexed. */
    labels?: string[];
    party: Party;
    def: ContentDef | undefined;
    now: number;
    /** The roster, for reading names out of what people say to each other. */
    people: PersonOption[];
    me: PersonOption | null;
    userId: string | null;
    supabase: ReturnType<typeof createClient>;
    refresh: () => Promise<void>;
    setErr: (m: string | null) => void;
    setParties: React.Dispatch<React.SetStateAction<Party[]>>;
    /** Every party on the board, for "are you already busy then". */
    parties: readonly Party[];
    onClose: () => void;
    /** Given to whoever may change it. Absent for everybody else. */
    onEdit?: () => void;
  },
) {
  const { t } = useLang();
  const tint = def ? KIND_COLOR[def.kind] : "#8b93a1";
  /** Whether the "delete this party?" question is on screen. */
  const [dropping, setDropping] = useState(false);
  /** Whether the window for changing only the picture is open. */
  const [recover, setRecover] = useState(false);
  const [coverBusy, setCoverBusy] = useState(false);
  const [coverErr, setCoverErr] = useState<string | null>(null);
  /** Asked before the party is declared over. */
  const [ending, setEnding] = useState(false);
  /** True while a seat is being taken, so the grid cannot be pressed twice. */
  const [seating, setSeating] = useState(false);
  /** Theirs to fill, which changes what pressing an empty seat means. */
  const iAmOwner = !!userId && party.owner === userId;
  /*
   * Who in it has already cleared this fight, for the Helper tag on their
   * seat. Extremes, savage and ultimates — the fights the records cover.
   *
   * Everybody who has said yes, not only the seated. Somebody flexing between
   * MT, ST and D2 is drawn in whichever of the three is left, and is in the
   * party exactly as much as the person beside them — asking only the locked
   * seats left Metatron untagged in D2 on a TEA party while he was a helper
   * on the next one down, where he had picked his seat.
   */
  const helpers = useMemo(
    () => helpersIn(suggest,
      [...Object.values(party.seats), ...(party.floating ?? [])]
        .map((w) => w.characterId)
        .filter((x): x is number => x != null),
      def, labels),
    [suggest, party.seats, party.floating, def, labels]);
  /** Whether the test option is offered when closing. See CloseParty. */
  const { isAdmin } = useAdmin();
  /*
   * Theirs to arrange: the lead, or an admin standing in for one, moving the
   * people already in it — the last ten minutes of "you go MT, I'll take ST".
   *
   * Not once it is over or has been called either way, when there is no
   * evening left for the seats to be about. A static is the exception to the
   * clock rather than to this: its start is only its first session.
   */
  const canArrange = (iAmOwner || isAdmin) && !party.endedAt && !party.outcome
    && (!!party.isStatic || partyStatus(party, now) !== "done");
  /*
   * Already promised those hours to somebody else.
   *
   * The seats go quiet rather than refusing after the press: the notice under
   * the grid names the other party, and a control that explains itself only
   * once you have pressed it is a control that wasted the press.
   */
  // Asked of the board's clock: a party that begins while this one is open on
  // the screen stops being in the way at that moment (see clashFor).
  const busyThen = useMemo(
    () => (me ? clashFor(parties, me.id, party, party.id, now) : null),
    [parties, me, party, now]);
  /** Whether the in-game party finder helper is open over the party. */
  const [pf, setPf] = useState(false);
  /*
   * Whether the conversation is open beside the party.
   *
   * It used to be the last thing on this window, under the picture, the clock,
   * the seat grid and the write-up — which put the newest message, the thing
   * people open a party for twice an evening, off the bottom of the screen. A
   * panel of its own opens on it. See ui/Messages, `chat`.
   */
  const [chatting, setChatting] = useState(false);
  /** Whether this screen is wide enough for the two to stand side by side. */
  const roomBeside = useRoomBeside();
  /** And where they share the height instead. See Modal's `beside`. */
  const phone = useIsPhone();

  /*
   * Its members going on air and coming off, as lines in the chat (v357, his
   * word 2026-12-17: "แจ้งเตือนในแชท party นั้นด้วย พร้อม ดูได้ทันที"). The
   * last line about somebody carries "Watch" while their stream is on the
   * screen to be watched; pressing it puts that view in the player above and
   * brings the player into sight — out from under the chat where the two
   * cannot stand side by side.
   */
  const liveTop = useRef<HTMLSpanElement>(null);
  const [focus, setFocus] = useState<{ id: number; n: number } | null>(null);
  const watchFromChat = useCallback((id: number) => {
    setFocus((f) => ({ id, n: (f?.n ?? 0) + 1 }));
    if (!roomBeside) setChatting(false);
    requestAnimationFrame(() => liveTop.current?.scrollIntoView({
      block: "start",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    }));
  }, [roomBeside]);
  const streamEvents = useMemo<ThreadEvent[]>(() => {
    const log = party.streamLog ?? [];
    const lastOf = new Map<number, number>();
    log.forEach((l) => lastOf.set(l.characterId, l.id));
    return log.map((l) => ({
      key: `stream-${l.id}`,
      at: l.at,
      node: (
        <StreamNote line={l} phone={phone} onWatch={watchFromChat}
                    view={l.kind === "on" && lastOf.get(l.characterId) === l.id
                      ? live.find((v) => v.characterId === l.characterId) ?? null : null} />
      ),
    }));
  }, [party.streamLog, live, phone, watchFromChat]);
  /*
   * And open with the party, where there is room for it.
   *
   * The conversation is half of why anybody opens a party at eight o'clock, so
   * on a screen that can hold both it is not something to go and fetch — the
   * window arrives with the plan on the left and what people are saying about
   * it on the right. Where there is no room it stays behind its door: a panel
   * that covers the seat grid the moment you open the party is the old problem
   * with the sides swapped.
   *
   * Once, and only on the way in. Somebody who closes it has closed it, and the
   * media query settling a moment after the first render must not count as a
   * reason to open it over them.
   */
  const greeted = useRef(false);
  useEffect(() => {
    if (!roomBeside || greeted.current) return;
    greeted.current = true;
    setChatting(true);
  }, [roomBeside]);
  /*
   * On Twitch (v356).
   *
   * The several-screens wall wants the room's whole width, so it puts the
   * conversation away while it is open and offers it back after. Which views
   * are on the screen goes to the seat grid, for the marks on those seats.
   */
  const [wall, setWall] = useState(false);
  const [watchingIds, setWatchingIds] = useState<number[]>([]);
  const seatLive = useMemo(() => ({
    live: new Set(live.map((v) => v.characterId)), watching: new Set(watchingIds),
  }), [live, watchingIds]);
  const onWall = useCallback((open: boolean) => {
    setWall(open);
    if (open) setChatting(false);
    else if (roomBeside) setChatting(true);
  }, [roomBeside]);
  /** Whether the reader has said yes to a place in it: only they can put a stream on it. */
  const iSit = !!me && [...Object.values(party.seats), ...(party.floating ?? [])]
    .some((w) => w.characterId === me.id && !!w.confirmedAt);
  /** The conversation, and the last thing said in it, for the door into it. */
  const talk = party.comments ?? [];
  const last = talk.length ? talk[talk.length - 1] : null;

  /** Do it, say so if it failed, and read the board back either way. */
  const run = async (go: () => Promise<{ error?: string }>) => {
    if (!supabase) return;
    const r = await go();
    if (r.error) { setErr(r.error); return; }
    await refresh();
  };
  /*
   * Edited, as opposed to merely saved.
   *
   * The trigger stamps updated_at on the insert as well, so the two are within
   * a moment of each other on a party nobody has been back to. A minute is the
   * gap that means somebody returned.
   */
  const edited = !!party.updatedAt
    && new Date(party.updatedAt).getTime() - new Date(party.createdAt).getTime() > 60_000;
  /**
   * The lead's own picture, or the duty's banner.
   *
   * Not while somebody is streaming the fight: the fight itself is on the
   * screen just above, and a still of it under the live one is the same thing
   * twice, pushing the seats down by its height.
   */
  const art = live.length ? null : partyArt(party.cover, def);
  /** Whether the picture's own button is drawn. See below. Not while it is hidden for the stream. */
  const canCover = !!(onEdit && supabase && userId && def && coversReady()) && !live.length;
  return (
    /* Wide, because a party is not a column of fields: a still across the
       top, a seat grid eight cells across, a write-up with screenshots in it
       and the whole conversation underneath. At the form's width the grid
       wrapped and the pictures came out postage stamps. */
    <Modal open wide onOpenChange={(v) => { if (!v) onClose(); }}
           /* Out from under the conversation while it is open: "which seat am
              I in" and "what did they just say" are the same question at eight
              o'clock, and a panel over the seat grid makes you close it to
              answer half of it. */
           beside={chatting ? SHEET_WIDE : undefined}
           /* And the pair keeps one ✕, the panel's: see Modal's `hideClose`. */
           hideClose={chatting && roomBeside}
           title={def?.duty ?? def?.name ?? party.contentKey}
           subtitle={party.lengthUnit === "runs" || party.lengthUnit === "maps"
             // No end time, because that is the point of counting in runs.
             ? `${fmtDay(party.startsAt)} · ${fmtTime(party.startsAt)}`
             : `${fmtDay(party.startsAt)} · ${fmtTime(party.startsAt)} → ${fmtTime(endsAt(party))}`}>
      <div className="flex flex-col gap-3">
        <SeatLive.Provider value={seatLive}>
        {/* Its members' streams, and the seated reader's own line about theirs. */}
        <span ref={liveTop} aria-hidden className="-mt-3 block scroll-mt-2" />
        <PartyLive party={party} views={live} seated={iSit} phone={phone} focus={focus}
                   supabase={supabase} userId={userId} wall={wall} onWall={onWall}
                   onChanged={liveAgain ?? noop} onWatching={setWatchingIds} />
        {/*
          * The still from the fight, across the top.
          *
          * A window has no row above it to have shown this already, and the
          * picture is how people recognise which evening they have opened —
          * the same reason it is on the row and on the content picker.
          *
          * The lead's own picture in its place where they put one up (v332),
          * cropped to this same shape, so it sits exactly where the banner did.
          */}
        <div style={{
               backgroundImage: art ? `url(${art.url})` : undefined,
               backgroundPosition: art?.focus ?? "center",
               // Under the picture as well, so a cover that fails to load
               // leaves the kind's colour rather than a black hole.
               backgroundColor: `color-mix(in srgb, ${tint} 22%, var(--color-bg))`,
             }}
             /*
              * The picture's own shape where there is one.
              *
              * These are the game's own duty banners and they are drawn at
              * 1128x360 — a hundred and ten pixels of that is a band across
              * the middle, which on Bozja meant the sky and none of the
              * fortress. Given its own ratio nothing is cropped at any width,
              * and the art is composed the way somebody meant it to be seen.
              *
              * A party with no picture keeps the short strip: it is a tinted
              * block with an icon in the middle, and three hundred pixels of
              * that is three hundred pixels of nothing.
              */
             className={`relative flex items-end overflow-hidden rounded-xl bg-cover ${
               art
                 // A floor as well as a ratio. On a phone the ratio alone
                 // gives about a hundred and twenty pixels, and the clock,
                 // the status and the copy button wrap to two rows inside
                 // that — leaving the picture a strip too thin to make out.
                 // Below the floor it crops the sides instead, which these
                 // are composed to survive: the subject is in the middle.
                 // On a phone it grows with what is in it instead: the
                 // lead's row of buttons wraps to two or three lines there,
                 // and a fixed ratio cut the clock off the top (his word,
                 // 2026-12-17: fix the lead's buttons). Room at the top for
                 // the picture's own button, as below.
                 ? `aspect-[1128/360] min-h-[168px] max-sm:aspect-auto ${canCover ? "max-sm:pt-14" : ""}`
                 // Grown from the top where the picture's button sits in the
                 // corner: at 110px the lead's buttons wrap up into it on a
                 // phone. A banner with art has the room already.
                 : canCover ? "min-h-[110px] pt-14"
                 // Live: the stream is the picture, and this is only its row
                 // of clock and buttons, as short as they are.
                 : live.length ? "pt-2" : "h-[110px]"}`}>
          {/* Only as dark as the words need. It used to be 85% black at the
              bottom fading to 20% at the top, which is a scrim over the whole
              picture; the clock and the countdown sit along the bottom edge,
              so that is the only part that has to be dark. */}
          <span aria-hidden
                className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
          {!art && !live.length && def && (def.icon || KIND_ICON[def.kind]) && (
            /* Not on a phone, where it lands on the clock.
               The banner is a fixed 110px and the row along its bottom wraps
               to two lines at 400px wide, which puts the time and the
               countdown exactly where this is centred. It stands in for
               cover art nobody has drawn yet and says nothing the row does
               not, so it is the half that gives way. */
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-90 max-sm:hidden">
              <TagIcon tag={def.icon ?? KIND_ICON[def.kind]!} size={38} />
            </span>
          )}
          {/*
            * The picture's own button, for whoever may change the party.
            *
            * In the corner of the picture it changes rather than in the row
            * along the bottom, which on a phone is already two lines of clock,
            * status and the lead's buttons. Saved at once, without the edit
            * form: see setPartyCover.
            */}
          {canCover && (
            <button type="button" onClick={() => { setCoverErr(null); setRecover(true); }}
                    aria-label={t("pf.coverEdit")} title={t("pf.coverEdit")}
                    className="absolute right-2 top-2 z-[2] inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg border border-white/25 bg-black/55 px-2.5 text-read text-white/90 backdrop-blur-sm transition-colors hover:border-accent hover:text-accent sm:min-h-9 sm:min-w-9">
              <TagIcon tag="gpose" size={20} />
              <span className="max-sm:hidden">{t("pf.coverEdit")}</span>
            </button>
          )}
          <span className="relative z-[1] flex w-full flex-wrap items-center gap-2 p-3">
            <span className="font-data text-[23px] font-semibold tabular-nums text-white drop-shadow">
              {fmtTime(party.startsAt)}
            </span>
            {/* A static has no evening for the clock to describe — "not
                started" and then "ended" about its first session would both
                be wrong about the group — so it says what it is instead. */}
            {party.isStatic ? <StaticTag /> : <StatusPill status={partyStatus(party, now)} />}
            {party.outcome === "success" && <SuccessTag />}
            <WhenLine party={party} now={now}
                      className="font-data text-lead text-white/85 drop-shadow" />
            <span className="ml-auto flex flex-wrap items-center justify-end gap-1.5 max-sm:ml-0 max-sm:w-full">
              {/*
                * The lead's two, only for the lead.
                *
                * On the banner beside the share button rather than at the
                * bottom of the window: they are things you do to the listing,
                * and the listing's own controls belong together at the top of
                * it. Both ask before they happen — a party people have read
                * and made plans around is not a thing to change by a misclick.
                */}
              {onEdit && (
                <>
                  <button onClick={onEdit}
                          className="whitespace-nowrap rounded-lg border border-line/70 bg-bg/70 px-2.5 py-1 text-title max-sm:min-h-11 max-sm:flex-auto text-ink/85 transition-colors hover:border-accent hover:text-accent">
                    ✎ {t("pf.edit")}
                  </button>
                  {/*
                    * Closing it, and saying how it went.
                    *
                    * Offered until somebody has said: before the start, while
                    * it runs, and after its time is up — a party marked a fail
                    * because nobody came back to it within the day can still
                    * be called a success by the lead who does. Gone once it is a success or
                    * a test, where reopening is the way to change the answer.
                    */}
                  {party.outcome !== "success" && party.outcome !== "test" && (
                    <button onClick={() => setEnding(true)}
                            className="whitespace-nowrap rounded-lg border border-line/70 bg-bg/70 px-2.5 py-1 text-title max-sm:min-h-11 max-sm:flex-auto text-ink/85 transition-colors hover:border-jade hover:text-jade">
                      {t("pf.closeParty")}
                    </button>
                  )}
                  {/* Reopening, where somebody closed it. Not on a party with
                      nobody in it: that one closed because the room emptied,
                      and reopening it would put an empty listing back on the
                      board. Delete is still there beside it. */}
                  {party.endedAt && !isEmpty(party) && (
                    <button onClick={() => void run(() => finishParty(supabase!, party.id, false))}
                            className="whitespace-nowrap rounded-lg border border-line/70 bg-bg/70 px-2.5 py-1 text-title max-sm:min-h-11 max-sm:flex-auto text-ink/85 transition-colors hover:border-accent hover:text-accent">
                      {t("pf.reopenParty")}
                    </button>
                  )}
                  <button onClick={() => setDropping(true)}
                          className="whitespace-nowrap rounded-lg border border-line/70 bg-bg/70 px-2.5 py-1 text-title max-sm:min-h-11 max-sm:flex-auto text-chili/90 transition-colors hover:border-chili hover:text-chili">
                    {t("pf.deleteParty")}
                  </button>
                </>
              )}
              {/*
                * Always, full or not. A party that is full tonight is a party
                * somebody may still have to put up in the game — and the one
                * moment you want this is the moment you are about to go and
                * do it, which is not a moment the board can predict.
                *
                * Fights only, including the old ones, because the words it
                * writes are a fight's words. "P3 practice, free lot, macros
                * ok" is the wrong sentence about a photo shoot or a hunt
                * train, and a button that produces a wrong sentence is worse
                * than no button — those evenings get posted in the game's own
                * Other category, in whatever words the person running it
                * would have used anyway.
                */}
              {(isFight(def?.kind) || def?.kind === "legacy") && (
                <button onClick={() => setPf(true)}
                        className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-line/70 bg-bg/70 px-2.5 py-1 text-title max-sm:min-h-11 max-sm:flex-auto text-ink/85 transition-colors hover:border-accent hover:text-accent">
                  {/* The same badge the "new party" button wears, because it
                      is the same act — putting a party up. That one puts it up
                      here and this one puts it up in the game, and a sword
                      beside it said "fight", which is the half of the evening
                      this button has nothing to do with. */}
                  <PartyIcon size={16} />
                  {t("pf.helper")}
                  <span className="rounded-full border border-gold/50 px-1.5 font-data text-label uppercase tracking-[0.1em] text-gold">
                    {t("pf.betaTag")}
                  </span>
                </button>
              )}
              <ShareParty id={party.id} />
            </span>
          </span>
        </div>

        {/*
          * A static's next session (his word, 2026-12-17: the same room is
          * used week after week, so say when the next one is). Its start time
          * IS the next session — the leads already move it on the day they
          * play — so this is that time said plainly, and a two-tap way for the
          * lead to move it that can tell the room in the same step.
          */}
        {party.isStatic && !party.endedAt && (
          <StaticNext party={party} now={now} canEdit={!!(onEdit && supabase && userId)}
                      onSave={async (at, announce) => {
                        if (!supabase || !userId) return t("live.err.other");
                        const r = await setNextSession(supabase, party.id, at);
                        if (r.error) return t("live.err.other");
                        let said: string | null = null;
                        if (announce && me) {
                          if (!await nextSessionIs(supabase, party.id, at)) {
                            // Somebody else moved it meanwhile: theirs stands, and nothing is said.
                            said = t("static.movedMeanwhile");
                          } else {
                            const text = t("static.announceText", { when: `${fmtDay(at)} · ${fmtTime(at)}` });
                            const c = await addComment(supabase, userId, party.id, {
                              characterId: me.id, name: me.name, avatar: me.avatar,
                              text, images: [], mentionsAll: true,
                            });
                            if ("error" in c) said = t("static.announceFail");
                          }
                        }
                        await refresh();
                        return said;
                      }} />
        )}

        {/* The group photos, on the party they were taken at. Only inside the
            party, not on its row: the row carries the Success tag and that is
            all the board says about how an evening went. */}
        <GroupPhotos party={party} supabase={supabase} userId={userId}
                     canAdd={!!onEdit} onAdded={refresh} />

        {pf && (
          <PfHelper party={party} def={def} onClose={() => setPf(false)} />
        )}

        {ending && supabase && userId && (
          <CloseParty party={party} supabase={supabase} userId={userId}
                      admin={isAdmin}
                      onClose={() => setEnding(false)}
                      onDone={refresh} />
        )}

        {/* Only the picture, saved the moment it is chosen. */}
        {recover && def && supabase && userId && (
          <Modal open onOpenChange={(v) => { if (!v && !coverBusy) setRecover(false); }}
                 title={t("pf.coverEdit")}>
            <div className="flex flex-col gap-3">
              <CoverPicker value={party.cover ?? null} def={def} content={content}
                           userId={userId}
                           onChange={(path) => {
                             setCoverBusy(true); setCoverErr(null);
                             void setPartyCover(supabase, party.id, path).then(async (r) => {
                               if (r.error) { setCoverErr(r.error); setCoverBusy(false); return; }
                               await refresh();
                               setCoverBusy(false);
                               setRecover(false);
                             });
                           }} />
              <p className="text-read text-muted">
                {coverBusy ? t("pf.coverSaving") : t("pf.coverEditNote")}
              </p>
              {coverErr && <p className="text-read text-chili" role="alert">{coverErr}</p>}
            </div>
          </Modal>
        )}

        {dropping && (
          <ConfirmDialog z={120} danger
                         message={t("pf.deleteAsk")}
                         confirmLabel={t("pf.deleteParty")}
                         onCancel={() => setDropping(false)}
                         onConfirm={async () => {
                           setDropping(false);
                           if (!supabase) return;
                           const r = await deleteParty(supabase, party.id);
                           if (r.error) { setErr(r.error); return; }
                           onClose();
                           await refresh();
                         }} />
        )}

        {party.note && (
          <p className="text-head text-ink/80">{party.note}</p>
        )}

        {/*
          * When it last changed, where it has.
          *
          * A board people read once and come back to: a party that moved from
          * nine to ten is the same row in the same place, and somebody who
          * read it this morning has no way of knowing it moved. Only when it
          * actually has — the database sets updated_at on the insert too, so
          * a party nobody has touched would otherwise announce an edit it
          * never had.
          */}
        {edited && (
          <p className="font-data text-lead text-muted">
            {t("pf.editedAt", { at: `${fmtDay(party.updatedAt!)} ${fmtTime(party.updatedAt!)}` })}
          </p>
        )}

        {/* The terms of the evening, the way the row says them. */}
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-title text-muted">
          <span className="flex items-center gap-1"
                title={whyEstimate(party, def?.kind, t)}>
            {lengthIsEstimate(party, def?.kind) && <span className="opacity-70">~</span>}
            {party.lengthUnit === "food" && <FoodIcon size={11} className="text-gold" />}
            {lengthSay(party, t)}
          </span>
          <span className="opacity-40">·</span>
          <span>{headSay(party, def?.kind, t, def?.queueIn)}</span>
          {progressText(party.progress) && (
            <><span className="opacity-40">·</span>
              <span>{progressText(party.progress)}</span></>
          )}
          {lootLine(party.loot, t) && (
            <><span className="opacity-40">·</span>
              <span>{lootLine(party.loot, t)}</span></>
          )}
          {mapsText(party.maps, mapLabel) && (
            <><span className="opacity-40">·</span>
              <span>🗺 {mapsText(party.maps, mapLabel)}</span></>
          )}
          {!!party.roulettes?.length && (
            <><span className="opacity-40">·</span>
              <span>{party.roulettes.join(", ")}</span></>
          )}
          {/* Which world it is on, spelled out. Everybody here is on
              Tonberry and will read past it, which is the point: the row where
              it says something else is the row somebody has to travel for. */}
          {worldText(party.spot) && (
            <><span className="opacity-40">·</span>
              <span>🌐 {worldText(party.spot)}</span></>
          )}
          {spotText(party.spot) && (
            <><span className="opacity-40">·</span>
              <span>📍 {spotText(party.spot)}</span></>
          )}
          {party.oneOfEachJob && (
            <><span className="opacity-40">·</span>
              <span>{t("party.onePerJob")}</span></>
          )}
        </p>

          {/* Where it is, on the map, once there are coordinates to put a
              pin at. The line above is an address anybody in the game can
              use and also two numbers: somebody who does not know the zone
              would otherwise log in to find out whether that is the north
              end or the far side of a river. */}
          <MapShot spot={party.spot} size={300} />

          {/* The write-up first, then who is in it. What the party is
              doing is the thing somebody opened the row to read; the
              seats are the answer to whether they can join it. */}
          {hasBody(party.body) && <PartyBody body={party.body!} />}

          {/*
            * The grid is the control.
            *
            * Everything it can be asked is worked out here, where the reader
            * and the party are both in hand, and handed to it as one question
            * per seat — the grid itself stays a drawing of the party and does
            * not learn who is looking at it.
            */}
          <PartySeats party={party} kind={def?.kind} queueIn={def?.queueIn}
                      helpers={helpers}
                      pick={me && userId && supabase ? {
                        busy: seating,
                        ask: (slot) => {
                          const mine = placeOf(party, me.id);
                          // The evening is over: nothing to ask about it.
                          if (party.endedAt) return null;
                          // Already asked and waiting on the lead. Pressing a
                          // second seat would be a second request.
                          if (mine?.pending) return null;
                          /*
                           * Your own seat. Not a question about the chair —
                           * you are in it — but the one thing about it that
                           * does change after everybody has sat down: what
                           * you are bringing. A full party with every seat
                           * locked had nowhere to say "I'll go Sage instead"
                           * short of leaving and asking to come back.
                           */
                          if (mine?.seat === slot.id && !mine.invited) {
                            return t("party.changeJobAt", { seat: slot.label });
                          }
                          const res = resolveParty(party);
                          /*
                           * A seat somebody offered to move out of is a seat
                           * that can be asked for. They said so themselves,
                           * in advance and in public, and the offer only ever
                           * meant this — so the question names them and what
                           * would happen, and the press does the rest.
                           */
                          const sat = res.seats[slot.id];
                          const moving =
                            sat && res.takeable.some((s) => s.id === slot.id)
                            && sat.characterId !== me.id ? sat : null;
                          if (!moving
                              && seatState(party, slot.id, res) !== "open") {
                            return null;
                          }
                          const also = moving
                            ? t("party.theyWouldMove", { who: moving.name })
                            : "";
                          /*
                           * Not in it yet: pressing a seat is how you ask for
                           * one.
                           *
                           * It used to be a row of chips and a button under
                           * the grid, which asked the same question the grid
                           * was already drawing the answer to — and made
                           * joining the one thing on this page that did not
                           * work by pressing the thing you meant. Somebody
                           * already busy that evening is shown why by the
                           * notice below rather than by a seat that does
                           * nothing when pressed.
                           */
                          if (!mine) {
                            if (busyThen) return null;
                            return (iAmOwner
                              ? t("party.takeOwnSeatAt", { seat: slot.label })
                              : t("party.askForSeat", { seat: slot.label })) + also;
                          }
                          if (mine.invited) {
                            return t("party.acceptInto", { seat: slot.label }) + also;
                          }
                          return (mine.seat
                            ? t("party.moveHere", { seat: slot.label })
                            : t("party.sitHere", { seat: slot.label })) + also;
                        },
                        jobNow: (slot) => {
                          const mine = placeOf(party, me.id);
                          return mine?.seat === slot.id && !mine.invited
                            ? (party.seats[slot.id]?.job ?? null) : undefined;
                        },
                        take: (slot, job) => void (async () => {
                          const mine = placeOf(party, me.id);
                          if (!mine) {
                            setSeating(true);
                            const asked = await askToJoin(
                              supabase, userId, party.id, {
                                characterId: me.id, name: me.name,
                                avatar: me.avatar ?? null, job,
                                seat: slot.id, own: iAmOwner,
                              });
                            setSeating(false);
                            if ("error" in asked) { setErr(asked.error); return; }
                            await refresh();
                            return;
                          }
                          if (!mine.rowId) return;
                          // The job on the seat you already have, and nothing
                          // else: going through the seat claim would ask the
                          // database to seat somebody where they already sit.
                          if (mine.seat === slot.id && !mine.invited) {
                            setSeating(true);
                            const j = await setSeatJob(supabase, mine.rowId, job);
                            setSeating(false);
                            if (j.error) { setErr(j.error); return; }
                            await refresh();
                            return;
                          }
                          setSeating(true);
                          const r = mine.invited
                            ? await acceptInto(supabase, mine.rowId, slot.id, job)
                            : await takeSeat(supabase, mine.rowId, slot.id, job);
                          setSeating(false);
                          if ("error" in r) { setErr(r.error); return; }
                          if (r.got === "taken") {
                            setErr(t("party.seatGone", { seat: slot.label }));
                          }
                          if (r.got === "full") setErr(t("party.tooLateFull"));
                          await refresh();
                        })(),
                        /*
                         * Flex is a state you can be moved into and out of,
                         * like the other two. It used to be a one-way door
                         * with one answer behind it: stand up, play anywhere.
                         * Somebody already flexing could not narrow it, and
                         * somebody who could play the two DPS seats and
                         * nothing else had to leave the party and ask to join
                         * it again to say so.
                         */
                        benchAsk: (() => {
                          if (party.endedAt) return null;
                          const mine = placeOf(party, me.id);
                          // The other half of joining: everything the old row
                          // of chips did, one press, in the same place the
                          // party's own flexers are already listed.
                          if (!mine) {
                            return busyThen ? null
                              : t(iAmOwner ? "party.ownFlex"
                                : isFull(party) ? "party.joinSpare"
                                : "party.joinFlex");
                          }
                          if (mine.invited || mine.pending) return null;
                          return mine.seat
                            ? t("party.toBench") : t("party.editFlex");
                        })(),
                        benchNow: placeOf(party, me.id)?.flex ?? null,
                        bench: (flex) => void (async () => {
                          const mine = placeOf(party, me.id);
                          if (!mine) {
                            setSeating(true);
                            const asked = await askToJoin(
                              supabase, userId, party.id, {
                                characterId: me.id, name: me.name,
                                avatar: me.avatar ?? null,
                                seat: null, flex, own: iAmOwner,
                              });
                            setSeating(false);
                            if ("error" in asked) { setErr(asked.error); return; }
                            await refresh();
                            return;
                          }
                          if (!mine.rowId) return;
                          setSeating(true);
                          const r = await leaveSeat(supabase, mine.rowId, flex);
                          setSeating(false);
                          if (r.error) { setErr(r.error); return; }
                          await refresh();
                        })(),
                        /*
                         * The lead moving somebody else. Their own place is
                         * left to the presses above, which already say what
                         * a lead pressing their own chair means.
                         */
                        moveAsk: (who) => (canArrange && who.seatRowId != null
                          && who.characterId !== me.id
                          ? t("party.moveWho", { who: who.name }) : null),
                        move: (who, to) => void (async () => {
                          if (who.seatRowId == null) return;
                          const from = heldSeat(party, who.seatRowId);
                          const holder = to ? party.seats[to] ?? null : null;
                          const seatOf = (id: string | null) =>
                            (id ? slotsOf(party.shape).find((s) => s.id === id) : undefined);
                          setSeating(true);
                          const r = await moveMember(supabase, who.seatRowId, to, {
                            holder: holder?.seatRowId ?? null,
                            keepJob: jobFits(who.job, seatOf(to)),
                            keepTheirJob: jobFits(holder?.job, seatOf(from)),
                          });
                          setSeating(false);
                          if ("error" in r) {
                            // A board ahead of its migration. Said in words
                            // rather than as a schema-cache message.
                            setErr(/party_move/.test(r.error)
                              && /schema cache|could not find/i.test(r.error)
                              ? t("party.moveNotYet") : r.error);
                            return;
                          }
                          if (r.got === "changed") setErr(t("party.moveChanged"));
                          await refresh();
                        })(),
                        /*
                         * And taking them out. Anybody the reader may move,
                         * except the lead: an admin standing in for a lead
                         * arranges the party, and does not put its own lead
                         * out of it.
                         */
                        canKick: (who) => who.characterId == null
                          || who.characterId !== party.ownerCharacterId,
                        kick: (who) => void (async () => {
                          if (who.seatRowId == null) return;
                          setErr(null);
                          setSeating(true);
                          const r = await kickMember(supabase, who.seatRowId);
                          setSeating(false);
                          if ("error" in r) { setErr(r.error); return; }
                          if (r.got === "gone") setErr(t("party.kickGone", { who: who.name }));
                          await refresh();
                        })(),
                      } : undefined} />

          <PartyJoin party={party} me={me} userId={userId} people={people}
                     clash={busyThen}
                     supabase={supabase} now={now}
                     onDone={refresh} onError={setErr} />

          {/* What the lead is asking everybody, under the seats and above
              the conversation: what the party is, whether there is a place in
              it, then what is being asked and said. Asked by whoever may
              change the listing — the lead, or an admin standing in. */}
          <PartyPolls party={party} me={me} userId={userId} people={people}
                      supabase={supabase} canAsk={!!onEdit}
                      refresh={refresh} setErr={setErr} setParties={setParties} />

          {/* The boss, which neither the title nor the row has room for: the
              title leads with the duty you queue for, and this is the third
              name the same fight has. The clock is in the subtitle already. */}
          {/* And the guide for it, when the FC has one: the party is the
              moment somebody is about to need it. */}
          <GuideLink contentKey={party.contentKey} className="self-start" />
          <p className="text-lead text-muted">
            {def?.name && def.name !== def.badge && def.name !== def.duty && (
              <>{def.name}</>
            )}
            {/* The sentence names treasure, because treasure is the only
                evening whose end is a dice roll rather than a decision. A
                party counted in runs is also a guess, and says so in its own
                words beside the length rather than borrowing these. */}
            {timeIsEstimate(def?.kind) && (
              <>{def?.name ? " · " : ""}{t("party.estimateWhy")}</>
            )}
          </p>

          {/*
            * The conversation, as a door rather than as a thread.
            *
            * What it says is the last thing anybody said, because that is the
            * question the button is answering — somebody opening a party at
            * eight o'clock wants to know whether the plan changed since they
            * read it, and a count of messages does not tell them.
            */}
          {!chatting && (
          <button type="button" onClick={() => setChatting(true)}
                  className="flex items-center gap-3 rounded-xl border border-line bg-card/40 px-3 py-2.5 text-left transition-colors hover:border-accent/60">
            <span aria-hidden
                  className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-surface text-[18px]">
              💬
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="font-data text-read uppercase tracking-[0.12em] text-muted">
                {talk.length ? t("pf.commentsN", { n: talk.length })
                  : t("party.chatNone")}
              </span>
              {last && (
                <span className="truncate text-lead text-ink/80">
                  <span className="text-accent/80">{last.author.name}</span>
                  {": "}
                  {last.deletedAt ? t("party.msgGone") : last.text || "🖼"}
                </span>
              )}
            </span>
            <span className="ml-auto shrink-0 text-lead text-accent">
              {t("party.chatOpen")} →
            </span>
          </button>
          )}

          {/* In from the right on a desktop, up from the bottom on a phone,
              and on a screen with room for both the party moves over rather
              than being covered — see ui/Modal, Sheet and `beside` above. */}
          <Sheet open={chatting}
                 /*
                  * Side by side the two are one thing, and this is its ✕: the
                  * party's own is hidden while they stand together, so closing
                  * the conversation closes the pair rather than leaving half of
                  * it on the screen with no way out of it.
                  *
                  * Where they are not side by side they are two things — the
                  * panel was opened from the party and the party is still
                  * behind it — so it only closes itself.
                  */
                 onOpenChange={(v) => {
                   setChatting(v);
                   if (!v && roomBeside) onClose();
                 }}
                 wide flush split
                 /*
                  * One ✕ for the pair, at the top right of it. Beside the party
                  * that is this panel's; above the party — a phone, where the
                  * two share the height — it is the party's own, so this one
                  * goes. Dragging the panel down still puts it away, which is
                  * the gesture a sheet on a phone already has.
                  */
                 hideClose={phone}
                 /* No scrim wherever the party has made room to be read —
                    moved over beside it, or moved up above it. */
                 quiet={roomBeside || phone}
                 title={t("party.chat")}
                 subtitle={def?.duty ?? def?.name ?? party.contentKey}>
            <Messages chat comments={talk} people={people} me={me}
                      userId={userId}
                      /* Where this page keeps its pictures and its
                         reactions. The conversation does not know and does
                         not need to — see ui/Messages. */
                      upload={(f) => uploadPartyImage(supabase!, userId!, f)}
                      write={(cid, emoji, mine, who) =>
                        void toggleReaction(supabase!, userId!, cid, emoji, who, mine)}
                      /* The start time has come and the party is still on:
                         somebody has to send the invites, and the moment
                         that has to happen is the moment everybody stops
                         watching the board and starts watching the game. */
                      notice={partyStatus(party, now) === "live"
                        ? t("party.timeToInvite") : undefined}
                      events={streamEvents}
                      onReact={(cid, emoji, on, who) =>
                        // Shown at once; the write and the
                        // realtime event follow behind it.
                        setParties((v) => v.map((x) => (x.id === party.id ? {
                          ...x,
                          comments: (x.comments ?? []).map((c) => {
                            if (c.id !== cid) return c;
                            const rs = [...(c.reactions ?? [])];
                            const i = rs.findIndex((r) => r.emoji === emoji);
                            if (on) {
                              if (i < 0) rs.push({ emoji, by: [who] });
                              else rs[i] = { ...rs[i], by: [...rs[i].by, who] };
                            } else if (i >= 0) {
                              const by = rs[i].by.filter(
                                (w) => w.characterId !== who.characterId);
                              if (by.length) rs[i] = { ...rs[i], by };
                              else rs.splice(i, 1);
                            }
                            return { ...c, reactions: rs };
                          }),
                        } : x)))}
                      onAdd={async (c: PartyComment) => {
                        // On the screen first: a reply that waits
                        // for a round trip before appearing reads
                        // as a reply that did not send.
                        setParties((v) => v.map((x) => (x.id === party.id
                          ? { ...x, comments: [...(x.comments ?? []), c] }
                          : x)));
                        if (!supabase || !userId) return;
                        const r = await addComment(supabase, userId, party.id, {
                          characterId: c.author.characterId,
                          name: c.author.name,
                          avatar: c.author.avatar,
                          text: c.text,
                          images: c.images ?? [],
                          mentions: c.mentions,
                          mentionsAll: c.mentionsAll,
                          replyTo: c.replyTo,
                        });
                        if ("error" in r) { setErr(r.error); void refresh(); }
                      }}
                      /*
                       * Both the same shape as the reply above: on the
                       * screen at once, the write behind it. A correction
                       * that waits for a round trip reads as a correction
                       * that did not take, which is the thing somebody
                       * fixing a typo is least patient about.
                       */
                      onEdit={supabase && userId
                        ? async (cid, text) => {
                            const at = new Date().toISOString();
                            setParties((v) => v.map((x) => (x.id === party.id ? {
                              ...x,
                              comments: (x.comments ?? []).map((c) => (
                                c.id === cid ? { ...c, text, editedAt: at } : c)),
                            } : x)));
                            const r = await editComment(supabase, cid, text);
                            if (r.error) { setErr(r.error); void refresh(); }
                          }
                        : undefined}
                      onDrop={supabase && userId
                        ? async (cid) => {
                            const at = new Date().toISOString();
                            setParties((v) => v.map((x) => (x.id === party.id ? {
                              ...x,
                              comments: (x.comments ?? []).map((c) => (
                                c.id === cid
                                  ? { ...c, text: "", images: undefined, deletedAt: at }
                                  : c)),
                            } : x)));
                            const r = await dropComment(supabase, cid);
                            if (r.error) { setErr(r.error); void refresh(); }
                          }
                        : undefined} />
          </Sheet>
        </SeatLive.Provider>
      </div>
    </Modal>
  );
}

function noop() {}

export default function PartyBoard(
  { people, extremes, savage, ultimates, alliances, chaotics, criterions, art,
    me, userId, openParty, suggest, labels }: {
    people: PersonOption[];
    extremes: ContentSeed[];
    savage: ContentSeed[];
    /** Who plays what, for the seat suggestions. */
    suggest?: SuggestRow[];
    /** The tier's labels, which is how the savage clears are indexed. */
    labels?: string[];
    ultimates: ContentSeed[];
    alliances: ContentSeed[];
    chaotics: ContentSeed[];
    criterions: ContentSeed[];
    art: DutyArt;
    /** Whoever is reading, for "I am in it" and for taking a seat. */
    me: PersonOption | null;
    /** Their account, which is what the tables are written as. */
    userId: string | null;
    /**
     * A party to open on arrival, from /party/[id].
     *
     * Same idea as the `?p=` in the address and handled by the same latch: the
     * page was opened *for* this party, so it stays findable whatever the
     * filters would otherwise have done with it.
     */
    openParty?: string;
  },
) {
  // Chosen pictures over Lodestone portraits, the same order as everywhere else.
  const overrides = useAvatarOverrides();
  const face = (id: number | null | undefined, fallback: string | null) =>
    (id != null && overrides[id]) || fallback || null;

  const content = useMemo(
    () => catalogue({
      extremes, savage, ultimates, alliances, chaotics, criterions, art,
    }),
    [extremes, savage, ultimates, alliances, chaotics, criterions, art]);
  const byKey = useMemo(
    () => Object.fromEntries(content.map((c) => [c.key, c])) as Record<string, ContentDef>,
    [content]);

  const [supabase] = useState(createClient);
  const [parties, setParties] = useState<Party[]>([]);
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  /**
   * The party being changed, where somebody is changing one.
   *
   * Held on the board rather than inside the window it is opened from, because
   * the form replaces the window: two dialogs, one over the other, asking about
   * the same party is two places to press Escape and one of them wrong.
   */
  const [amending, setAmending] = useState<Party | null>(null);
  /*
   * An admin holds every lead's controls: edit, close, reopen, delete, and
   * answering for either side of a seat. With the admin switch on — the same
   * switch every other admin control on the site obeys — so an admin reading
   * the board as a member sees what a member sees.
   */
  const { isAdmin } = useAdmin();
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  /*
   * The settings this lead has used before, and the one being copied.
   *
   * Read once when the board knows who is looking, not on every render: what
   * somebody posted last week does not change while they are reading the
   * board, and it changes exactly once — when they post another, which is what
   * refreshes it.
   */
  const [setups, setSetups] = useState<Setup[]>([]);

  const [query, setQuery] = useState("");
  const [kinds, setKinds] = useState<Set<string>>(new Set());
  const [showOtherKinds, setShowOtherKinds] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [sort, setSort] = useState<Sort>("soon");
  const [adv, setAdv] = useState(EMPTY);
  const { t } = useLang();

  /*
   * A link to one party.
   *
   * Read once, on the way in, and then held rather than re-read: the id in the
   * address is where the reader arrived, and it goes on being the party they
   * came for even after they have changed a filter that would otherwise have
   * hidden it. Sending somebody a link to Tuesday's raid and having it open on
   * an empty board because Tuesday is over would make the link useless in
   * exactly the case people share one.
   */
  const [pinned, setPinned] = useState<string | null>(openParty ?? null);
  /*
   * The address, re-read on every navigation rather than once on arrival.
   *
   * A party notification links to /party?p=38, and somebody who is already
   * looking at the board is exactly who gets one — the board does not remount
   * for that, so reading the query once when the component mounted meant
   * following the link did nothing at all. Which is the whole point of the
   * link, and the case it was most often used in.
   *
   * Through the router's own hook rather than window.location, because that
   * is the one that changes when Next navigates.
   */
  const linked = useSearchParams().get("p");
  useEffect(() => {
    if (openParty) return;
    setPinned(linked && /^\d+$/.test(linked) ? linked : null);
  }, [linked, openParty]);

  /*
   * ?new=1 opens the form, once, and leaves the plain board's address behind.
   *
   * For the "ตั้งปาร์ตี้" button under the Discord board, which is somebody
   * in a channel deciding to put one up; arriving at the board and then
   * looking for its button is a step that asks them nothing.
   *
   * &duty= comes with it from a guide's "สร้างปาร์ตี้" button: the form opens
   * on that fight already chosen (the owner, 2026-11-25). Only a key the board
   * knows is taken; anything else opens the form as before.
   */
  const params = useSearchParams();
  const askedNew = params.get("new") === "1";
  const askedDuty = params.get("duty");
  const [startWith, setStartWith] = useState<string | undefined>(undefined);
  useEffect(() => {
    if (!askedNew) return;
    setStartWith(askedDuty && byKey[askedDuty] ? askedDuty : undefined);
    setWriting(true);
    router.replace("/party", { scroll: false });
  }, [askedNew, askedDuty, byKey, router]);

  const [openId, setOpenIdRaw] = useState<string | null>(null);
  const setOpenId = useCallback((id: string | null) => {
    setOpenIdRaw(id);
    if (!id) setPinned(null);
    // Arriving at /party/11 and closing the window leaves you on the board,
    // not on an address for a party that is no longer open. That one is a
    // different route, so it is rewritten rather than navigated.
    if (!id && openParty) { window.history.replaceState(null, "", "/party"); return; }
    /*
     * Through the router rather than history.replaceState.
     *
     * The address is read back through the router's hook now, and a raw
     * replaceState does not reach it: the query would change while the hook
     * went on reporting the old one, and closing a party would leave the board
     * believing it was still open. /party is a static route, so this is the
     * client cache rather than a request.
     */
    router.replace(id ? `/party?p=${id}` : "/party", { scroll: false });
  }, [openParty, router]);
  /*
   * Open whatever the link named, once the board has it — and once only.
   *
   * The board reloads whenever anything on it changes, so without the latch
   * this would fire again on every seat somebody takes anywhere, and snap a
   * reader who had since opened a different party back to the one they arrived
   * on. Which is a page that will not let go of you.
   */
  const landed = useRef<string | null>(null);
  useEffect(() => {
    // Which party was landed on, not merely whether one was. A flag meant the
    // second link anybody followed in a session was ignored — and following a
    // second link is what a board full of parties is for.
    if (!pinned) { landed.current = null; return; }
    if (landed.current === pinned) return;
    if (!parties.some((p) => p.id === pinned)) return;
    landed.current = pinned;
    setOpenIdRaw(pinned);
  }, [pinned, parties]);

  /*
   * A finished party is not in the usual load at all — the query stops twelve
   * hours back, which is what keeps the common case small. So asking to see
   * ended ones, or following a link to one, is a wider read rather than a
   * filter over what is already here.
   */
  const wide = adv.status === "done" || !!pinned;

  const refresh = useCallback(async () => {
    if (!supabase) { setLoading(false); return; }
    /*
     * The evening's parties and the open statics, as one list.
     *
     * One list so that everything which finds a party by id — the open
     * window, the comment writes that update it in place, a link somebody
     * followed — finds a static the same way. Where each one is drawn is
     * decided afterwards; see base and statics.
     */
    const [evening, statics] = await Promise.all([
      loadParties(supabase, wide ? { back: 24 * 30 } : undefined),
      loadParties(supabase, { statics: true }),
    ]);
    setParties([...evening, ...statics]);
    setLoading(false);
  }, [supabase, wide]);

  /*
   * Who is looking, read once beside the parties.
   *
   * Its own call rather than part of loadParties: a want is not a party, it
   * outlives any one of them, and a board that could not load the list of
   * people looking should still show the parties.
   *
   * Read only when somebody is signed in, because the policy that guards the
   * table says the same thing — a list of who is free when belongs to the
   * Free Company, and an anonymous visitor would get an empty array and a
   * heading over nothing.
   */
  const [wants, setWants] = useState<Want[]>([]);
  const readWants = useCallback(async () => {
    if (!supabase || !userId) { setWants([]); return; }
    setWants(await loadWants(supabase));
  }, [supabase, userId]);
  useEffect(() => { void readWants(); }, [readWants]);

  /*
   * And what this lead has put up before.
   *
   * Beside the wants for the same reason and with the same rule: it belongs to
   * one person, so it is asked for only when there is a person, and a board
   * that could not read it still draws the parties.
   */
  const readSetups = useCallback(async () => {
    if (!supabase || !userId) { setSetups([]); return; }
    setSetups(await recentSetups(supabase, userId));
  }, [supabase, userId]);
  useEffect(() => { void readSetups(); }, [readSetups]);

  useEffect(() => { void refresh(); }, [refresh]);

  // And keeps itself current: two people looking at the last open seat should
  // not both take it because neither could see the other.
  useLiveParties(supabase, refresh);

  /** One clock for the board. See PartyClock. */
  const now = useNow(parties);

  /*
   * Who is streaming (v356), for the LIVE mark on a row, the rooms on air at
   * the top of the board and the player in the room. One answer for the whole
   * site, shared with the red dot on the tab (components/party/onAir), asked
   * every minute while the board is open.
   */
  const onAir = useOnAir(60_000);
  /*
   * A new line about a stream starting or stopping has just reached the board
   * (v357's hint): ask who is on air now rather than at the next minute, so
   * the player is up for everybody in the room the moment the line is. Asked
   * under the line's number, so every reader of the board shares one fresh
   * copy at the edge instead of each going past it.
   */
  const lastLine = useMemo(() => parties.reduce((m, p) => Math.max(m,
    ...(p.streamLog ?? []).map((l) => l.id)), 0), [parties]);
  const lineSeen = useRef<number | null>(null);
  useEffect(() => {
    if (!parties.length) return;
    if (lineSeen.current !== null && lastLine > lineSeen.current) askOnAirAgain(`l${lastLine}`);
    lineSeen.current = Math.max(lineSeen.current ?? 0, lastLine);
  }, [lastLine, parties.length]);
  const isLive = useCallback(
    (p: Party) => !!onAir.parties[p.id]?.length, [onAir.parties]);
  /** The rooms on air that this board has, for the chip's count. */
  const liveCount = useMemo(
    () => parties.filter((p) => !p.endedAt && onAir.parties[p.id]?.length).length,
    [parties, onAir.parties]);
  /*
   * "Live now", the chip in the place the role chip had (his word,
   * 2026-12-17). Let go by itself when the site turns out to have no Twitch,
   * so it can never keep a list empty that nobody can see a way to undo.
   */
  const [liveOnly, setLiveOnly] = useState(false);
  useEffect(() => { if (liveOnly && !onAir.on) setLiveOnly(false); }, [liveOnly, onAir.on]);
  /*
   * ?live=1 turns it on, once, and leaves the plain board's address behind:
   * the "ดูไลฟ์ตอนนี้" button under the Discord board (2026-12-17). Once the
   * site knows it has Twitch, or the line above would let it straight go.
   */
  const askedLive = params.get("live") === "1";
  useEffect(() => {
    if (!askedLive || !onAir.on) return;
    setLiveOnly(true);
    router.replace("/party", { scroll: false });
  }, [askedLive, onAir.on, router]);

  /**
   * Where this reader stands with a party — which of the three it is.
   *
   * The lead is in it whether or not they took a seat, which is the part a
   * roster walk on its own gets wrong. Everybody else is told apart by what
   * has to happen next and by whom: an invitation waits on the reader, a
   * request waits on the lead, and being in it waits on nobody.
   */
  const standing = useCallback(
    (p: Party): "in" | "invited" | "asked" | null => {
      if (!me) return null;
      if (p.ownerCharacterId === me.id) return "in";
      const at = placeOf(p, me.id);
      if (!at) return null;
      return at.invited ? "invited" : at.pending ? "asked" : "in";
    },
    [me]);

  /*
   * The reader's own hours, from the grid on their profile.
   *
   * One row, fetched once. The suggestions in the create form need everybody's
   * and ask for all of them; a board only ever has to answer "does this clash
   * with me", which is one person's.
   *
   * Null means they have never filled it in, which is not the same as being
   * busy — so the filter below is offered but cannot be switched on, rather
   * than switched on and quietly emptying the board.
   */
  const [myHours, setMyHours] = useState<string | null>(null);
  useEffect(() => {
    if (!supabase || !me) return;
    void supabase.from("profiles").select("availability")
      .eq("character_id", me.id).maybeSingle()
      .then(({ data }) => {
        setMyHours((data as { availability?: string | null } | null)?.availability ?? null);
      });
  }, [supabase, me]);

  const kindCounts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const p of parties) {
      if (!p.isStatic && p.id !== pinned
          && (partyStatus(p, now) === "done") !== (adv.status === "done")) continue;
      const k = byKey[p.contentKey]?.kind;
      if (k) c[k] = (c[k] ?? 0) + 1;
    }
    return c;
  }, [parties, byKey, now, pinned, adv.status]);

  /*
   * Everything the reader has narrowed to, except by progress and by loot.
   *
   * Split out because those two controls have to know whether they are worth
   * offering, and they cannot ask a list they have already filtered — a board
   * showing only farm parties would report that progress is worth filtering on
   * because it is, circularly, filtered on. This is the list they are choosing
   * from, which is the honest thing to ask.
   */
  /*
   * Names by character id, built once rather than per party per keystroke.
   *
   * Only for the lead: everybody else in a party is carried on the party
   * itself, and a lead who never took a seat is not.
   */

  const leadName = useMemo(
    () => new Map(people.map((x) => [x.id, x.name])), [people]);

  /*
   * The fight chips and the search box, for both lists.
   *
   * Asked of a party on the schedule and of a static alike, so that picking
   * Ultimate or typing a friend's name narrows the Static finder the same way
   * it narrows the evening — and so the long list of what a search looks in is
   * written once.
   */
  const matches = useCallback((p: Party) => {
    const q = query.trim().toLowerCase();
    const c = byKey[p.contentKey];
    if (kinds.size && (!c || !kinds.has(c.kind))) return false;

    if (q) {
      /*
       * Everybody who is actually in it, which is not only the seated.
       *
       * "Which party is Dessiny in" is one of the two ways anybody finds a
       * party — the other is the fight — and it was matching the seat grid
       * only. Somebody flexing without a chair could not be found, and
       * neither could a lead who put a party up and has not sat down in it,
       * which is a normal thing for a lead to do. Searching a friend's name
       * and getting nothing reads as "they are not raiding tonight".
       *
       * Not the invitations or the requests. Those are questions somebody
       * has been asked and has not answered, they are shown on the party
       * only to the lead, and a search box is not the place to publish who
       * is thinking about what.
       */
      const hay = [c?.name, c?.short, c?.badge, c?.duty, p.note,
                   progressText(p.progress), lootText(p.loot), spotText(p.spot),
                   mapsText(p.maps, mapLabel),
                   p.roulettes?.join(" "),
                   leadName.get(p.ownerCharacterId),
                   ...Object.values(p.seats).map((s) => s.name),
                   ...(p.floating ?? []).map((f) => f.name)]
        .filter(Boolean).join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }, [byKey, kinds, query, leadName]);

  const base = useMemo(() => {
    const horizon = adv.when === "today" ? 1 : adv.when === "3d" ? 3 : adv.when === "week" ? 7 : 0;

    const out = parties.filter((p) => {
      // Statics are not on the schedule; they have a section of their own.
      if (p.isStatic) return false;
      // The party somebody followed a link to is shown whatever else is set.
      if (p.id === pinned) return true;

      // Finished is out of the way by default and one setting away. Everything
      // else on this board is about an evening somebody can still be part of.
      // Unless somebody is still streaming it: an evening that ran long is on.
      const over = partyStatus(p, now) === "done" && !isLive(p);
      if (over !== (adv.status === "done")) return false;
      if (liveOnly && !isLive(p)) return false;

      if (!matches(p)) return false;

      if (horizon) {
        const days = (new Date(p.startsAt).getTime() - now) / 86_400_000;
        if (days > horizon) return false;
      }

      if (adv.role) {
        if (!needsByRole(p)[adv.role]) return false;
      }
      if (adv.openOnly && !slotsOf(p.shape).some((s) => seatState(p, s.id) === "open")) {
        // "Open" means a seat somebody could take. A hunt train has none and is
        // always joinable, so it stays.
        if (p.shape !== "open") return false;
      }
      /*
       * Parties that start while the reader is usually around.
       *
       * The start alone, not the whole evening: somebody who plays from eight
       * is available for a party that begins at eight and runs past when they
       * log off, and they can say so themselves. Requiring the whole length to
       * fit would hide every long raid night from everybody who has been
       * honest about when they go to bed.
       */
      if (adv.free && freeAt(myHours, p.startsAt) !== true) return false;

      return true;
    });

    return out;
  }, [parties, adv, me, now, pinned, myHours, matches, isLive, liveOnly]);

  const anyProgress = useMemo(() => base.some((p) => p.progress), [base]);
  const anyLoot = useMemo(() => base.some((p) => p.loot), [base]);

  /**
   * Parties this reader has already promised the same hours to.
   *
   * The check existed and ran in one place: inside a party, after you had
   * opened it. On the board a party that clashes with something you are
   * already in looked exactly like one you could walk into, so the way to
   * find out was to open it — which is the click this is here to save.
   *
   * Worked out once for the whole list rather than per row: clashFor walks
   * every party looking for the reader, and doing that inside the render of
   * each row is the same walk forty times over.
   *
   * Parties the reader is in do not appear here, because clashFor is asked to
   * ignore the party it is being asked about — being in something is not
   * clashing with it.
   */
  const busy = useMemo(() => {
    const out = new Map<string, Party>();
    if (!me) return out;
    for (const p of base) {
      const other = clashFor(parties, me.id, p, p.id, now);
      if (other) out.set(p.id, other);
    }
    return out;
  }, [base, parties, me, now]);

  const shown = useMemo(() => {
    // The most useful pair of filters on the page: somebody who wants a farm
    // run and somebody who wants to learn the fight are looking for opposite
    // things in the same list.
    const out = base.filter((p) =>
      (!adv.prog || p.progress?.at === adv.prog)
      && (!adv.loot || p.loot?.rule === adv.loot));

    const openCount = (p: Party) =>
      slotsOf(p.shape).filter((s) => seatState(p, s.id) === "open").length;

    /*
     * "Soonest first" has nothing to sort when everything has already
     * happened. Looking at finished parties, the one somebody wants is the one
     * that just finished — so the same setting runs the other way, and a month
     * of history does not open on the oldest night in it.
     */
    const back = adv.status === "done" ? -1 : 1;

    return [...out].sort((a, b) =>
      sort === "new" ? b.createdAt.localeCompare(a.createdAt)
      : sort === "open" ? openCount(b) - openCount(a)
                          || back * a.startsAt.localeCompare(b.startsAt)
      : back * a.startsAt.localeCompare(b.startsAt));
  }, [base, adv.prog, adv.loot, adv.status, sort]);

  /**
   * The reader's own parties, and then everybody else's by day.
   *
   * Yours at the top and out of the schedule entirely. A party you are in is
   * not one listing among forty — it is the thing you came to check, and
   * hunting for your own name down a list of Thursdays is the work this board
   * exists to remove. Sorting them first inside the list would have been
   * half of it; they would still have been rows in somebody else's Friday.
   *
   * The rest stay grouped by the day they fall on in Bangkok, which is how
   * people read a schedule.
   */
  /*
   * The open statics, for the section at the foot of the board.
   *
   * Only the fight chips and the search apply. The rest of the filters are
   * about one evening — when it starts, which seat is free tonight, whether
   * it has finished — and a static is not one; it is open until it is closed.
   * Newest first, because a static that went up yesterday is the one still
   * most likely to be looking.
   */
  const statics = useMemo(
    () => parties.filter((p) => p.isStatic && matches(p))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [parties, matches]);

  /*
   * The rooms on air, at the very top of the board (his word, 2026-12-17).
   *
   * Statics as well as tonight's parties: a static streaming its prog is the
   * room most people will come here to watch, and at the foot of the board it
   * would be the last thing anybody found. Out of their usual place while
   * they are on, so no room is listed twice. Most watched first.
   */
  const onAirRooms = useMemo(() => {
    const views = (p: Party) => (onAir.parties[p.id] ?? []).reduce((n, v) => n + v.viewers, 0);
    return [...shown.filter(isLive), ...statics.filter((p) => !p.endedAt && isLive(p))]
      .sort((a, b) => views(b) - views(a));
  }, [shown, statics, isLive, onAir.parties]);
  const offAirStatics = useMemo(() => statics.filter((p) => !isLive(p)), [statics, isLive]);

  const sections = useMemo(() => {
    const invited: Party[] = [];
    const mine: Party[] = [];
    const asked: Party[] = [];
    const rest: Party[] = [];
    for (const p of shown) {
      if (isLive(p)) continue;
      const where = standing(p);
      (where === "invited" ? invited
        : where === "in" ? mine
        : where === "asked" ? asked
        : rest).push(p);
    }

    const m = new Map<string, Party[]>();
    for (const p of rest) {
      const k = dayKey(p.startsAt);
      (m.get(k) ?? m.set(k, []).get(k)!).push(p);
    }
    // In the order the list is already in, rather than always oldest first.
    // Sorting the days by their own key would put a month of finished parties
    // above tonight the moment somebody looked at the archive.
    const days = [...m.entries()];
    // Invitations at the very top: they are the only rows on the board that
    // cannot move without the reader, and everything else will still be there
    // once they have answered.
    return [
      ...(onAirRooms.length ? [[ON_AIR, onAirRooms]] : []),
      ...(invited.length ? [[INVITED, invited]] : []),
      ...(mine.length ? [[MINE, mine]] : []),
      ...(asked.length ? [[ASKED, asked]] : []),
      ...days,
    ] as [string, Party[]][];
  }, [shown, standing, isLive, onAirRooms]);

  /*
   * A filter for something nothing on the board has is a control that can only
   * ever empty the list.
   *
   * Progress and loot belong to a handful of kinds -- loot to savage and
   * extreme alone -- so on an evening of hunt trains and photo shoots both
   * controls are questions about nothing. They come back the moment somebody
   * puts up a fight, and are counted from what is actually listed rather than
   * from what the model allows, so they follow the board rather than the code.
   */
  // A filter left set on a control that has just gone away would keep filtering
  // invisibly, which is the worst way for a list to be empty.
  useEffect(() => {
    if ((!anyProgress && adv.prog) || (!anyLoot && adv.loot)) {
      setAdv((v) => ({
        ...v,
        prog: anyProgress ? v.prog : "",
        loot: anyLoot ? v.loot : "",
      }));
    }
  }, [anyProgress, anyLoot, adv.prog, adv.loot]);

  const advCount = (adv.role ? 1 : 0) + (adv.when ? 1 : 0)
    + (adv.openOnly ? 1 : 0) + (adv.prog ? 1 : 0)
    + (adv.loot ? 1 : 0) + (adv.status ? 1 : 0) + (adv.free ? 1 : 0);

  const sel = "rounded-lg border border-line bg-surface px-3 py-2 text-title text-ink";

  /** One party as a row, on the schedule or in the Static finder. */
  const row = (p: Party) => {
    const c = byKey[p.contentKey];
    const tint = c ? KIND_COLOR[c.kind] : "#8b93a1";
    const pic = partyArt(p.cover, c);
    const open = openId === p.id;
    const res = resolveParty(p);
    const inIt = [...Object.values(res.seats), ...res.loose];
    // Whoever put it up, wherever they ended up -- seated, or still
    // floating between two seats they offered for.
    const owner = inIt.find((m) => m.characterId === p.ownerCharacterId);
    return (
      <article key={p.id}
               className="overflow-hidden rounded-xl border border-line bg-surface site-dark:border-transparent">
        {/*
          * A poster rather than a line of chips.
          *
          * The picture is the left rail at full height, and a row with
          * no picture gets a block in its kind's colour with the game's
          * own badge on it — so every title starts at the same x. The
          * old row could not manage that: a thumbnail on some rows and
          * not others gave a column of eight rows two title columns.
          *
          * The time goes on the rail, over the art, where a poster puts
          * it. Everything that used to be a coloured chip is one muted
          * line of dots underneath, because those are the terms of the
          * evening rather than five separate alarms — and the only
          * coloured thing left is what the party is short of, which is
          * the one fact a reader is actually deciding on.
          */}
        <button onClick={() => setOpenId(open ? null : p.id)}
                className="flex w-full items-stretch text-left hover:bg-card/30">
          {/* The lead's own picture where there is one (v332), the duty's
              banner where not; the middle of either, as before. */}
          <span style={{
                  backgroundImage: pic ? `url(${pic.url})` : undefined,
                  backgroundPosition: pic?.focus ?? "center",
                  backgroundColor: `color-mix(in srgb, ${tint} 22%, var(--color-bg))`,
                }}
                className="relative flex w-[100px] shrink-0 items-end bg-cover bg-center p-2 sm:w-[124px]">
            <span aria-hidden
                  className="absolute inset-0 bg-gradient-to-t from-black/85 to-black/25" />
            {!pic && c && (c.icon || KIND_ICON[c.kind]) && (
              <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-90">
                <TagIcon tag={c.icon ?? KIND_ICON[c.kind]!} size={34} />
              </span>
            )}
            <span className="relative z-[1] flex flex-col">
              <span className="font-data text-[19.5px] font-semibold tabular-nums text-white drop-shadow">
                {fmtTime(p.startsAt)}
              </span>
              {/*
                * The answer to the question the time only poses.
                * "20:00" says when and not whether that is soon, which
                * is the arithmetic people do badly across a day
                * boundary — a party reading "tomorrow 20:00" on a
                * Tuesday night is one nobody registers is nine hours
                * away.
                */}
              <WhenLine party={p} now={now}
                        className="font-data text-ui text-white/80 drop-shadow" />
            </span>
          </span>

          {/*
            * Beside each other where there is width, stacked where
            * there is not.
            *
            * The right-hand column holds what the party is short of,
            * and three chips reading "needs 2 tank" is three hundred
            * pixels that will not shrink — on a 360px phone that left
            * the title about forty pixels to wrap in, so "The Epic of
            * Alexander" came out one word per line with the chips
            * printed over the top of it.
            */}
          <span className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-stretch">
          <span className="flex min-w-0 flex-1 basis-[14rem] flex-col justify-center gap-1 px-3.5 pb-1.5 pt-3 sm:py-3">
            <span className="flex flex-wrap items-baseline gap-2">
              {c && (c.icon || KIND_ICON[c.kind]) && (
                <TagIcon tag={c.icon ?? KIND_ICON[c.kind]!} size={17} />
              )}
              <span className="font-display text-[17.5px] font-semibold text-ink">
                {c?.duty ?? c?.name ?? p.contentKey}
              </span>
              {/* The shorthand as a badge beside the name rather than
                  instead of it: the old row printed "Hunt train Hunt
                  train" wherever a content had no separate short form. */}
              {c?.badge && c.badge !== c.duty && (
                <span style={{ color: `color-mix(in srgb, ${tint} var(--category-color-share), var(--category-ink))`,
                               borderColor: `color-mix(in srgb, ${tint} 45%, transparent)` }}
                      className="rounded border px-1.5 font-data text-ui font-bold">
                  {c.badge}
                </span>
              )}
              {/* Last, after the fight has finished naming itself.
                  The badge is part of the title — EX6 and UCOB are what
                  people call these — and a status word wedged between
                  the name and its own shorthand breaks the name in
                  half. */}
              {p.isStatic ? <StaticTag /> : <StatusPill status={partyStatus(p, now)} />}
              {onAir.parties[p.id]?.length ? <LivePill n={onAir.parties[p.id].length} />
                // A static is never "done" by its clock: its start is only its first night.
                : p.willStream && onAir.on && !p.endedAt
                    && (p.isStatic || partyStatus(p, now) !== "done") ? <PlannedPill />
                : null}
              {p.outcome === "success" && <SuccessTag />}
            </span>

            {/* The date and the two clock times, written out once.
                The stamp on the left is the start alone and the line
                under it is relative — neither is the thing you copy
                into a Discord post when you tell people to be there. */}
            <span className="font-data text-ui tabular-nums text-muted">
              {/* A static's date is its next session, or its last one once
                  that has gone by: said, so November is not read as coming. */}
              {p.isStatic && !p.endedAt && (
                <span className={staticWhenKey(p, now) === "static.last" ? "" : "text-steel"}>
                  {t(staticWhenKey(p, now))} ·{" "}
                </span>
              )}
              {whenFull(p)}
            </span>

            <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-read text-muted">
              <span className="flex items-center gap-1"
                    title={whyEstimate(p, c?.kind, t)}>
                {/* A map night has no end anybody chose — it runs until
                    the maps are done, and that is a dice roll. Saying
                    so is better than a time that quietly turns out to
                    have been a guess. Same for a party counted in
                    runs, which said as much on purpose. */}
                {lengthIsEstimate(p, c?.kind) && <span className="opacity-70">~</span>}
                {p.lengthUnit === "food" && (
                  <FoodIcon size={11} className="text-gold" />
                )}
                {lengthSay(p, t)}
              </span>
              <span className="opacity-40">·</span>
              <span>{headSay(p, c?.kind, t, c?.queueIn)}</span>
              {progressText(p.progress) && (
                <><span className="opacity-40">·</span>
                  <span>{progressText(p.progress)}</span></>
              )}
              {lootLine(p.loot, t) && (
                <><span className="opacity-40">·</span>
                  <span>{lootLine(p.loot, t)}</span></>
              )}
              {p.oneOfEachJob && (
                <><span className="opacity-40">·</span>
                  <span>{t("party.onePerJob")}</span></>
              )}
              {mapsText(p.maps, mapLabel) && (
                <><span className="opacity-40">·</span>
                  <span>🗺 {mapsText(p.maps, mapLabel)}</span></>
              )}
              {/* Which roulettes, which is the whole of what one
                  roulette listing says that another does not. */}
              {!!p.roulettes?.length && (
                <><span className="opacity-40">·</span>
                  <span>{p.roulettes.join(", ")}</span></>
              )}
              {worldText(p.spot) && (
                <><span className="opacity-40">·</span>
                  <span>🌐 {worldText(p.spot)}</span></>
              )}
              {spotText(p.spot) && (
                <><span className="opacity-40">·</span>
                  <span>📍 {spotText(p.spot)}</span></>
              )}
            </span>

            {p.note && (
              <span className="truncate text-lead text-ink/70">{p.note}</span>
            )}
          </span>

          {/*
            * This column yields, and the title does not.
            *
            * It was shrink-0, which is right about what it holds — a
            * count and two or three role chips do not read at half
            * width — and wrong about what happens when there is not
            * room for all of it. Something has to give on a narrow
            * screen, and a chip wrapping onto a second line costs a
            * row twenty pixels while a title broken a word to a line
            * costs it three hundred and is unreadable besides. Which
            * is how one party came out four times the height of the
            * one under it.
            *
            * Two fifths, so a party short of three different roles
            * cannot take the row over however many chips it has.
            */}
          <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 px-3.5 pb-3 sm:max-w-[40%] sm:flex-col sm:items-end sm:justify-center sm:gap-2 sm:px-0 sm:py-3 sm:pr-3.5">
            <span className="flex flex-wrap items-center gap-2.5">
              {/* Who is already in it. The strongest reason to join a
                  party is that other people have, and the row said
                  nothing at all about that before. */}
              <span className="hidden -space-x-2 sm:flex">
                {inIt.slice(0, 6).map((m, i) => {
                  const src = face(m.characterId, m.avatar);
                  return src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={src} alt={m.name} title={m.name}
                         width={34} height={34}
                         className="size-[34px] rounded-full border-2 border-surface object-cover" />
                  ) : (
                    <span key={i} title={m.name}
                          className={`grid size-[34px] place-items-center rounded-full border-2 border-surface text-read text-muted ${
                            m.characterId == null ? "bg-bg" : "bg-card"}`}>
                      {m.characterId == null ? "?" : ""}
                    </span>
                  );
                })}
                {inIt.length > 6 && (
                  <span className="grid size-[34px] place-items-center rounded-full border-2 border-surface bg-card font-data text-ui text-muted">
                    +{inIt.length - 6}
                  </span>
                )}
              </span>
              <NeedLine party={p} />
              {/* Said on the row rather than only inside. Gold, and
                  out of the way of the chips beside it: the party is
                  fine, it is the reader's evening that is taken, and
                  they may still be reading it for somebody else. */}
              {busy.has(p.id) && (
                <span title={t("party.clash", {
                        when: fmtDateTime(busy.get(p.id)!.startsAt) })}
                      className="rounded-full border border-gold/45 px-2 py-[2px] font-data text-ui uppercase tracking-[0.1em] text-gold">
                  {t("pf.youAreBusy")}
                </span>
              )}
            </span>

            <span className="flex items-center gap-2">
              {/* Somebody is waiting on an answer. Shown on the closed
                  row because a request nobody sees is a request that
                  goes unanswered, and the lead is the one person who
                  has to notice without being told twice. */}
              {pendingAsks(p) > 0 && (
                <span className="rounded-full border border-gold/50 bg-gold/10 px-1.5 font-data text-ui text-gold">
                  ✋ {pendingAsks(p)}
                </span>
              )}
              {/* A question still open. Gold only for somebody who is in the
                  party and has not answered: to everybody else it is a thing
                  the party has, not a thing they owe it. */}
              {openPolls(p.polls).length > 0 && (() => {
                const n = openPolls(p.polls).length;
                const waits = !!me && !!placeOf(p, me.id) && pollWaitsOn(p.polls, userId);
                return (
                  <span title={t(waits ? "pf.pollsWaiting" : "pf.pollsOpen", { n })}
                        className={waits
                          ? "rounded-full border border-gold/50 bg-gold/10 px-1.5 font-data text-ui text-gold"
                          : "font-data text-read text-muted"}>
                    📊 {n}
                  </span>
                );
              })()}
              {!!p.comments?.length && (
                <span className="font-data text-read text-muted">
                  💬 {p.comments.length}
                </span>
              )}
              {owner && face(owner.characterId, owner.avatar) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={face(owner.characterId, owner.avatar)!} alt=""
                     width={32} height={32}
                     className="size-8 rounded-full border border-line object-cover" />
              )}
              <span className="text-lead text-muted">{owner?.name}</span>
            </span>
          </span>
          </span>
        </button>

        {/* The row is a summary now; the party itself opens over it.
            See PartyDetail. */}
      </article>
    );
  };

  const listedKinds = KIND_ORDER.filter((kind) => kindCounts[kind]);
  const otherKinds = KIND_ORDER.filter((kind) => !kindCounts[kind]);
  const kindButton = (kind: (typeof KIND_ORDER)[number]) => {
    const on = kinds.has(kind);
    const count = kindCounts[kind] ?? 0;
    return (
      <button key={kind} type="button" aria-pressed={on}
              onClick={() => setKinds((previous) => {
                const next = new Set(previous);
                if (!next.delete(kind)) next.add(kind);
                return next;
              })}
              className={`flex min-h-11 items-center gap-1.5 rounded-lg border px-3 py-1 text-read transition-colors sm:min-h-9 ${
                on ? "border-accent bg-accent/15 text-accent"
                   : "border-line text-muted hover:bg-card hover:text-ink site-dark:border-transparent site-dark:bg-surface site-dark:hover:bg-card"}`}>
        {KIND_ICON[kind] && <TagIcon tag={KIND_ICON[kind]!} size={14} />}
        {kindSay(kind, t)}
        <small className="ml-1 font-data text-meta tabular-nums">{count}</small>
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="site-title font-display font-semibold">
            {t("party.title")}
          </h1>
          <p className="mt-1 text-read text-muted sm:text-lead">
            {t("party.times")}
          </p>
        </div>
        {!writing && (
          <button onClick={() => { setStartWith(undefined); setWriting(true); }}
                  className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-accent bg-accent/15 py-1.5 pl-2.5 pr-3.5 text-lead font-semibold text-accent hover:bg-accent/25 site-dark:border-transparent site-dark:bg-gold site-dark:text-bg site-dark:hover:bg-ink">
            {/* The game's own party badge. A plus said "something is being
                added" about a page whose whole subject is parties being
                arranged, and the Duty Finder hexagon was already the Dungeon
                tab's — this says the one thing the button does. */}
            <PartyIcon size={17} />
            {t("party.new")}
          </button>
        )}
      </header>

      {/*
        * The same form, writing a new one or changing one that exists.
        *
        * One component because it is one set of questions, and two would be
        * two places for the loot rules to disagree about which content allows
        * what. Which of the two it is doing is the `editing` party.
        */}
      {(writing || amending) && me && userId && (
        <PartyCreate content={content} people={people} me={me} userId={userId}
                     canStream={onAir.on && streamReady()}
                     busy={saving} suggest={suggest} labels={labels}
                     mine={me ? parties.filter((x) => placeOf(x, me.id)) : []}
                     editing={amending ?? undefined}
                     setups={setups}
                     startWith={amending ? undefined : startWith}
                     onCancel={() => { setWriting(false); setAmending(null); setStartWith(undefined); }}
                     onAdd={async (p) => {
                       setSaving(true);
                       setErr(null);
                       const r = amending
                         ? await updateParty(supabase!, amending.id, p)
                         : await createParty(supabase!, userId, p);
                       /*
                        * And the one row of the roster this form may write.
                        *
                        * After the listing, not with it: the party's own
                        * details are what the save is for, and a seat that
                        * cannot be had should not cost somebody the start
                        * time they came here to fix.
                        */
                       if (amending && !("error" in r && r.error)) {
                         const s = await setOwnSeat(
                           supabase!, userId, amending.id,
                           { characterId: me.id, name: me.name, avatar: me.avatar },
                           placeOf(amending, me.id), placeOf(p, me.id));
                         if (s.error) { setSaving(false); setErr(s.error); return; }
                         if (s.taken) {
                           setSaving(false);
                           setErr(t("party.seatGone", { seat: s.taken }));
                           await refresh();
                           return;
                         }

                         /*
                          * And anybody the lead has just added.
                          *
                          * Told apart by having no row id: everybody the form
                          * was opened with came out of the database with one,
                          * and the form locks them. What is left is new, and
                          * goes in as an invitation for them to answer.
                          */
                         const fresh = [
                           ...Object.entries(p.seats).map(([seat, w]) => ({ ...w, seat })),
                           ...(p.floating ?? []).map((f) => ({ ...f, seat: null })),
                         ].filter((w) => w.seatRowId == null
                                      && w.characterId !== me.id);
                         if (fresh.length) {
                           const a = await inviteMembers(supabase!, userId, amending.id, fresh);
                           if (a.error) { setSaving(false); setErr(a.error); return; }
                         }
                       }
                       setSaving(false);
                       // Truthiness, not the key: an update reports success as
                       // an object with an absent error, and "error" in r is
                       // true for a type that merely allows one.
                       if ("error" in r && r.error) { setErr(r.error); return; }
                       setWriting(false);
                       setAmending(null);
                       // Read it back rather than dropping the local copy in:
                       // the row that matters is the one the database kept, and
                       // it is the only one with a real id to comment against.
                       await refresh();
                       // And the settings list, which has just changed: a
                       // party put up is either a new way of doing it or one
                       // more time through an old one, and both show here.
                       await readSetups();
                     }} />
      )}

      {err && (
        <p className="rounded-lg border border-chili/50 bg-chili/10 px-3 py-2 text-lead text-chili">
          {err}
        </p>
      )}

      {/* ── The chip row, as on the member board ──────────────────────────── */}
      <div className="flex flex-wrap gap-2 empty:hidden">
        {listedKinds.map(kindButton)}

        {/*
          * Live now (v356), in the place the role chip had (his word,
          * 2026-12-17: a viewer looking for something to watch is one press
          * from it). Only while something is on air, or while it is pressed:
          * a chip that can only empty the list is no chip, and one that went
          * away while pressed would leave a list emptied with no way back.
          */}
        {onAir.on && (liveCount > 0 || liveOnly) && (
          <button type="button" aria-pressed={liveOnly}
                  onClick={() => setLiveOnly((v) => !v)}
                  className={`flex min-h-11 items-center gap-1.5 rounded-lg border px-3 py-1 text-read transition-colors sm:min-h-9 ${
                    liveOnly ? "border-chili bg-chili/15 text-ink"
                      : "border-line text-muted hover:bg-card hover:text-ink site-dark:border-transparent site-dark:bg-surface site-dark:hover:bg-card"}`}>
            <span aria-hidden className="relative inline-flex size-2 shrink-0">
              <span className="absolute inset-0 animate-ping rounded-full bg-chili/60 motion-reduce:hidden" />
              <span className="relative size-2 rounded-full bg-chili" />
            </span>
            {t("live.filter")}
            <small className="ml-1 font-data text-meta tabular-nums">{liveCount}</small>
          </button>
        )}
        {otherKinds.length > 0 && (!loading || kinds.size > 0) && (
          <button type="button" aria-expanded={showOtherKinds} aria-controls="party-other-kinds"
                  onClick={() => setShowOtherKinds((shown) => !shown)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-read font-semibold text-accent hover:underline sm:min-h-9">
            {t("pf.otherKinds")}
            <svg aria-hidden viewBox="0 0 16 16" className={`size-3 ${showOtherKinds ? "rotate-180" : ""}`}
                 fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="m4 6 4 4 4-4" />
            </svg>
          </button>
        )}
      </div>

      <div id="party-other-kinds" className="flex flex-wrap gap-2 empty:hidden">
        {otherKinds.filter((kind) => showOtherKinds || kinds.has(kind)).map(kindButton)}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2.5 sm:flex sm:flex-wrap">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
               placeholder={t("party.search")}
               aria-label={t("party.search")}
               className={`${sel} col-span-2 min-w-0 placeholder:text-muted sm:min-w-[200px] sm:flex-1`} />
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}
                aria-label={t("party.sortSoon")} className={`${sel} min-w-0`}>
          <option value="soon">{t("party.sortSoon")}</option>
          <option value="new">{t("party.sortNew")}</option>
          <option value="open">{t("party.sortOpen")}</option>
        </select>
        <button type="button" aria-expanded={showAdvanced} aria-controls="party-advanced-filters"
                onClick={() => setShowAdvanced((shown) => !shown)}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-2.5 text-ui font-semibold sm:hidden ${
                  showAdvanced || advCount ? "border-accent bg-accent/15 text-accent"
                    : "border-line-strong bg-surface text-muted hover:text-ink"}`}>
          {t("party.moreFilters")}
          {advCount > 0 && <span className="font-data tabular-nums">({advCount})</span>}
          <svg aria-hidden viewBox="0 0 16 16" className={`size-3 shrink-0 ${showAdvanced ? "rotate-180" : ""}`}
               fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="m4 6 4 4 4-4" />
          </svg>
        </button>
      </div>

      <div id="party-advanced-filters"
           className={`flex-col gap-3 rounded-xl border border-line bg-surface p-3.5 site-dark:border-transparent ${
             showAdvanced ? "flex" : "hidden sm:flex"}`}>
        {advCount > 0 && (
          <button onClick={() => setAdv(EMPTY)}
                  className="self-end text-lead text-muted underline hover:text-ink">
            {t("party.clearN", { n: advCount })}
          </button>
        )}
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5 sm:flex sm:flex-wrap">
          {/*
            * Where the five states live.
            *
            * First, because it is the one control that decides whether a party
            * is on the board at all rather than which of them are — and because
            * "where did Tuesday's raid go" is answered by the setting a reader
            * meets first.
            */}
          <span className="font-data text-ui uppercase tracking-[0.14em] text-muted">
            {t("party.status")}
          </span>
          <select value={adv.status}
                  onChange={(e) => setAdv({ ...adv, status: e.target.value as StatusPick })}
                  className={sel} aria-label={t("party.status")}>
            <option value="">{t("party.stOpenOnly")}</option>
            <option value="done">{t("party.stDone")}</option>
          </select>

          <span className="font-data text-ui uppercase tracking-[0.14em] text-muted">
            {t("party.needs")}
          </span>
          <select value={adv.role}
                  onChange={(e) => setAdv({ ...adv, role: e.target.value as SlotRole | "" })}
                  className={sel} aria-label={t("party.anyRole")}>
            <option value="">{t("party.anyRole")}</option>
            {(Object.keys(ROLE_LABEL) as SlotRole[]).map((r) => (
              <option key={r} value={r}>{t("party.wantsRole", { role: ROLE_LABEL[r] })}</option>
            ))}
          </select>

          {anyProgress && (
            <>
              <span className="font-data text-ui uppercase tracking-[0.14em] text-muted">
                {t("party.progress")}
              </span>
              <select value={adv.prog}
                      onChange={(e) => setAdv({ ...adv, prog: e.target.value as ProgressAt | "" })}
                      className={sel} aria-label={t("party.progress")}>
                <option value="">{t("party.anyProgress")}</option>
                {(Object.keys(PROGRESS_LABEL) as ProgressAt[]).map((k) => (
                  <option key={k} value={k}>{PROGRESS_LABEL[k]}</option>
                ))}
              </select>
            </>
          )}

          {anyLoot && (
            <>
              <span className="font-data text-ui uppercase tracking-[0.14em] text-muted">
                {t("party.loot")}
              </span>
              <select value={adv.loot}
                      onChange={(e) => setAdv({ ...adv, loot: e.target.value as LootRule | "" })}
                      className={sel} aria-label={t("party.loot")}>
                <option value="">{t("party.anyLoot")}</option>
                {(Object.keys(LOOT_LABEL) as LootRule[]).map((k) => (
                  <option key={k} value={k}>{LOOT_LABEL[k]}</option>
                ))}
              </select>
            </>
          )}

          <span className="font-data text-ui uppercase tracking-[0.14em] text-muted">
            {t("party.when")}
          </span>
          <select value={adv.when}
                  onChange={(e) => setAdv({ ...adv, when: e.target.value as When })}
                  className={sel} aria-label={t("party.when")}>
            <option value="">{t("party.anyTime")}</option>
            <option value="today">{t("party.within1")}</option>
            <option value="3d">{t("party.within3")}</option>
            <option value="week">{t("party.within7")}</option>
          </select>

          <label className="col-span-2 flex items-center gap-1.5 text-lead text-muted">
            <input type="checkbox" checked={adv.openOnly}
                   onChange={(e) => setAdv({ ...adv, openOnly: e.target.checked })} />
            {t("party.hasRoom")}
          </label>
          {/*
            * Offered even to somebody who has not filled the grid in, because
            * a control that is simply absent is a feature nobody finds. It
            * cannot be switched on, and it says why.
            */}
          <label className={`col-span-2 flex flex-wrap items-center gap-1.5 text-lead ${
            myHours ? "text-muted" : "text-muted/50"}`}
                 title={myHours ? undefined : t("party.setHours")}>
            <input type="checkbox" checked={adv.free} disabled={!myHours}
                   onChange={(e) => setAdv({ ...adv, free: e.target.checked })} />
            {t("party.whenIPlay")}
            {!myHours && (
              <Link href="/profile" className="underline hover:text-ink">
                {t("party.setHoursShort")}
              </Link>
            )}
          </label>
        </div>
      </div>

      <p className="text-lead text-muted">
        {shown.length === 1 ? t("party.countOne")
                            : t("party.countMany", { n: shown.length })}
      </p>

      {/*
        * The other half of the market, at the head of the list.
        *
        * Above the rows rather than under them, because a list nobody scrolls
        * to is a list nobody posts to and this one is worth nothing until
        * enough people have. Below the filters, because it is part of the
        * list and not part of the page — the chips and the search box are
        * about parties and do not touch it.
        *
        * It collapses to a single line when nobody has signed up, so on the
        * ordinary day it costs one row rather than putting a panel of nothing
        * between the reader and the parties they came for.
        *
        * Only to somebody signed in, which is the same answer the table's own
        * policy gives: a list of who is free when belongs to the Free Company,
        * and it is no use to a reader who cannot be invited anyway.
        */}
      {userId && supabase && (
        <WantList wants={wants} content={content} me={me} userId={userId}
                  supabase={supabase} refresh={readWants} />
      )}

      {/* ── The list, by day ─────────────────────────────────────────────── */}
      {loading && (
        <p className="px-4 py-10 text-center text-lead text-muted">{t("party.loading")}</p>
      )}

      {!loading && sections.length === 0 && (
        <p className="rounded-xl border border-dashed border-line px-4 py-10 text-center text-lead text-muted">
          {t("party.none")}
        </p>
      )}

      {sections.map(([key, list]) => (
        <section key={key} className="flex flex-col gap-2">
          <h2 className={`font-data text-ui uppercase tracking-[0.14em] ${
            key === ON_AIR ? "flex items-center gap-2 text-ink"
            : key === INVITED ? "text-gold"
            : key === MINE ? "text-accent"
            : key === ASKED ? "text-jade" : "text-muted"}`}>
            {key === ON_AIR && (
              <span aria-hidden className="relative inline-flex size-2 shrink-0">
                <span className="absolute inset-0 animate-ping rounded-full bg-chili/60 motion-reduce:hidden" />
                <span className="relative size-2 rounded-full bg-chili" />
              </span>
            )}
            {key === ON_AIR ? t("live.heading", { n: list.length })
              : key === INVITED ? t("party.invitedHeading", { n: list.length })
              : key === MINE ? t("party.mineHeading", { n: list.length })
              : key === ASKED ? t("party.askedHeading", { n: list.length })
              : fmtDay(list[0].startsAt)}
          </h2>
          {list.map((p) => row(p))}
        </section>
      ))}

      {/*
        * The Static finder, at the foot of the board.
        *
        * Below the evening's parties rather than among them, because it is a
        * different question: not "who is free tonight" but "who wants to play
        * with us every week until this is cleared". Always drawn, even empty,
        * so the place to look for one — and to put one up — is known before
        * there is anything in it.
        */}
      {/* Not while only what is on air is asked for: those statics are at the top. */}
      {!loading && !liveOnly && (
        // An id, so the Discord statics message's button lands here (v333).
        <section id="statics" className="mt-4 flex scroll-mt-20 flex-col gap-2 border-t border-line pt-5">
          <h2 className="font-display text-[20px] font-semibold text-ink">
            {t("pf.staticHeading")}
          </h2>
          {offAirStatics.length
            ? offAirStatics.map((p) => row(p))
            // Every open static is on air: they are at the top, and saying
            // "no statics" here would be telling the reader something untrue.
            : statics.length ? (
              <p className="text-read text-muted">{t("live.staticsAbove")}</p>
            ) : (
              <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-lead text-muted">
                {t("pf.staticNone")}
              </p>
            )}
        </section>
      )}

      {/*
        * Whichever party is open, over the board.
        *
        * One window for the whole page rather than one per row: only ever one
        * is open, and mounting thirty dialogs to keep twenty-nine of them shut
        * is thirty comment threads and thirty seat grids built for nothing.
        */}
      {openId && (() => {
        const p = shown.find((x) => x.id === openId)
          ?? parties.find((x) => x.id === openId);
        if (!p) return null;
        return (
          <PartyDetail party={p} def={byKey[p.contentKey]} now={now}
                       parties={parties} suggest={suggest} labels={labels}
                       content={content}
                       live={onAir.parties[p.id]} liveAgain={onAir.again}
                       people={people} me={me} userId={userId} supabase={supabase}
                       refresh={refresh} setErr={setErr} setParties={setParties}
                       /* Theirs to change. The policy says the same thing and
                          is the one that counts; this decides whether the
                          buttons are worth drawing. */
                       onEdit={userId && (p.owner === userId || isAdmin)
                         ? () => { setOpenId(null); setAmending(p); } : undefined}
                       onClose={() => setOpenId(null)} />
        );
      })()}
    </div>
  );
}
