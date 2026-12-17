"use client";

import type {
  ContentKind, Flex, Floater, Party, Resolved, SlotDef, SlotRole, SlotTaken, Wing,
} from "@/lib/party";
import {
  ROLE_COLOR, ROLE_LABEL, flexBits, headcount, heldSeat, openTo, resolveParty,
  shortfallOf,
  slotsOf,
} from "@/lib/party";
import { Fragment, createContext, useContext, useState } from "react";
import JobIcon, { jobLabel } from "@/components/JobIcon";
import { jobFits, jobsForSlot } from "@/components/party/JobRule";
import { Popover } from "@/components/ui/Popover";
import { RuleMark } from "@/components/party/JobRule";
import ToMember from "@/components/ui/ToMember";
import { useAvatarOverrides } from "@/lib/avatars";
import { useLang } from "@/lib/i18n";

/**
 * The face to draw for somebody.
 *
 * What they chose, then what the Lodestone gave them, then nothing — the same
 * order the rest of the site uses. members.json is written by the nightly
 * crawler and cannot know about a picture uploaded this afternoon, so the
 * override is laid over the top rather than baked in.
 */
/** One face, at whatever size, with the outsider's dashed question mark. */
function Face(
  { who, size }: {
    who: { characterId: number | null; name: string; avatar: string | null };
    size: number;
  },
) {
  const src = useFace()(who.characterId, who.avatar);
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" width={size} height={size} style={{ width: size, height: size }}
           className="shrink-0 rounded-full border border-line object-cover" />
    );
  }
  return (
    <span title={who.characterId == null ? "Not on this site" : undefined}
          style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}
          className={`grid shrink-0 place-items-center rounded-full text-muted ${
            who.characterId == null
              ? "border border-dashed border-line" : "border border-line bg-card"}`}>
      {who.characterId == null ? "?" : ""}
    </span>
  );
}

function useFace() {
  const overrides = useAvatarOverrides();
  return (characterId: number | null | undefined, fallback: string | null) =>
    (characterId != null && overrides[characterId]) || fallback || null;
}

/** A face and a name in a row, and their page where there is one to go to. */
function SeatPerson(
  { id, children }: { id: number | null | undefined; children: React.ReactNode },
) {
  return (
    // The hover only where there is somewhere to go: a name that lights up and
    // then does nothing when pressed is worse than one that never lit.
    <ToMember id={id}
              className={`flex min-w-0 items-center gap-1.5 ${id != null ? "group/who" : ""}`}>
      {children}
    </ToMember>
  );
}

/**
 * "Their profile", inside the question a pressed seat asks.
 *
 * For the seats that are buttons already — the lead's, where pressing a person
 * moves them, and a seat its sitter offered to swap out of. The face and name
 * cannot be the link there, so the popover the press opens carries it.
 */
function Whose({ id }: { id: number | null | undefined }) {
  const { t } = useLang();
  if (id == null) return null;
  return (
    <ToMember id={id}
              className="self-start text-lead text-accent hover:underline">
      {t("party.seeProfile")}
    </ToMember>
  );
}

/**
 * The party list, drawn the way the game draws one.
 *
 * Eight seats in two rows of four, tanks and healers on the top row and the
 * four DPS underneath — which is not a design choice so much as the arrangement
 * every player already has burned in from the party list itself. An alliance is
 * the same block three times with a letter over each, because that is what an
 * alliance is.
 *
 * A seat is in one of four states and each has to be told apart at a glance,
 * since the whole page is people scanning for the one word that concerns them:
 *
 *   taken     somebody is in it and has said yes
 *   waiting   somebody was put in it and has not answered
 *   open      nobody, and the party wants somebody — this is the advert
 *   shut      nobody, and the party does not want anybody
 *
 * "Waiting" is deliberately not drawn as filled. A party of five friends where
 * three have not replied is a party with three seats that may yet open, and
 * showing it as full is how somebody decides not to ask.
 */

export type SeatState = "taken" | "waiting" | "open" | "shut";

export function seatState(p: Party, id: string, r?: Resolved): SeatState {
  const who = (r ?? resolveParty(p)).seats[id];
  if (who) return who.confirmedAt ? "taken" : "waiting";
  return (p.closed ?? []).includes(id) ? "shut" : "open";
}

/**
 * The people hovering over a seat, drawn down its right-hand edge.
 *
 * Small, and cut off at three with a count after them: a seat somebody might
 * take is a smaller fact than a seat somebody is in, and four faces down the
 * side of a card that is mostly a name would say the opposite.
 */
function Maybes({ who }: { who: Floater[] }) {
  const face = useFace();
  if (!who.length) return null;
  const show = who.slice(0, 3);
  return (
    <span title={`Could take this seat: ${who.map((f) => f.name).join(", ")}`}
          className="flex shrink-0 flex-col items-center gap-0.5 self-center">
      <span className="flex -space-x-2">
        {show.map((f) => {
          const src = face(f.characterId, f.avatar);
          return src
            // eslint-disable-next-line @next/next/no-img-element
            ? <img key={f.characterId ?? f.name} src={src} alt={f.name} width={34} height={34}
                   className="size-[34px] rounded-full border border-jade/50 object-cover opacity-85" />
            : <span key={f.characterId ?? f.name} title={f.name}
                    className={`grid size-[34px] place-items-center rounded-full text-head text-muted opacity-85 ${
                      f.characterId == null
                        ? "border border-dashed border-jade/50"
                        : "border border-jade/50 bg-card"}`}>
                {f.characterId == null ? "?" : ""}
              </span>;
        })}
      </span>
      <span className="font-data text-meta uppercase tracking-[0.08em] text-jade/80">
        {who.length > 3 ? `+${who.length - 3} maybe` : "maybe"}
      </span>
    </span>
  );
}

/**
 * What pressing a seat does, where pressing one does anything.
 *
 * The grid already says which seats are free, so a row of buttons underneath
 * repeating them was the same list said twice. `ask` returns the question to
 * put to this reader about this seat — null where there is nothing to ask,
 * which is most seats most of the time — and answering it takes the seat.
 */
export interface SeatPick {
  ask: (slot: SlotDef) => string | null;
  take: (slot: SlotDef, job: string | null) => void;
  /**
   * The job the reader has on this seat, where this seat is theirs.
   *
   * Undefined for every seat that is not: pressing one of those is asking for
   * it. Pressing your own is not a question about the seat — you are already
   * in it — so the same popover opens on the job you have and saves a
   * different one. Null means the seat is yours and no job was named.
   */
  jobNow?: (slot: SlotDef) => string | null | undefined;
  /**
   * The same for the row under the grid: a question, or null for somebody
   * with no business there. Answering it is not one button but a choice of
   * seats — "I can play these" is an offer, and the widest version of it is
   * only the most common one, not the only one. See Bench.
   */
  benchAsk?: string | null;
  /** What they are offering now, so the chips open where they left them. */
  benchNow?: Flex | null;
  bench?: (flex: Flex) => void;
  /**
   * The lead's other use for the grid: moving somebody already in the party.
   *
   * The question to put about this person, or null where the reader may not
   * move them — anybody who is not the lead or an admin, and the lead's own
   * place, which their own press already answers. Asked before `ask`: the lead
   * pressing somebody else's chair means that somebody, and a seat with a
   * person in it is not a question about the chair.
   */
  moveAsk?: (who: SlotTaken | Floater) => string | null;
  /** Do it. `to` is a seat id, or null for Flex. See MoveAsk. */
  move?: (who: SlotTaken | Floater, to: string | null) => void;
  /**
   * And taking them out of the party altogether, from the same press.
   *
   * Whether this one may be, since an admin can move a lead and not remove
   * them from their own party. `kick` does it.
   */
  canKick?: (who: SlotTaken | Floater) => boolean;
  kick?: (who: SlotTaken | Floater) => void;
  busy?: boolean;
}

/**
 * "Flex MT, ST" with the seats that are gone crossed off.
 *
 * The whole offer stays on the card. A person who said they could tank said
 * it, and quietly deleting half the sentence when somebody else took MT would
 * leave the line changing under the reader with nothing on the page to explain
 * why — and would hide, from the lead reading the grid, that this healer is
 * the reason the party never needed a second tank.
 *
 * So the dead parts are struck through and dimmed, and what is left in plain
 * text is exactly what is still in play. Read at a glance it says one thing:
 * this is where she might end up instead.
 */
function FlexLine(
  { flex, open, seat }: {
    flex?: Flex | null; open: readonly SlotDef[]; seat: string;
  },
) {
  const parts = flexBits(flex, open, seat);
  if (!parts) return null;
  return (
    <span className="truncate font-data text-ui uppercase tracking-[0.1em] text-jade">
      {parts.flex && "Flex "}
      {/* The separator sits outside the crossed-out span on purpose: a line
          through the text runs through everything inside it, commas included,
          and a struck comma reads as part of the word next to it. */}
      {parts.bits.map((b, i) => (
        <Fragment key={b.text}>
          {i > 0 && ", "}
          <span className={b.live ? "" : "text-muted/70 line-through"}>
            {b.text}
          </span>
        </Fragment>
      ))}
    </span>
  );
}

/**
 * Who in the party is on air right now, and whose view the room is playing.
 *
 * A context rather than two more props down through the grid: the seats are
 * drawn by several layouts (light, full, alliance, the compact row), and only
 * the open room ever has anything to say here. The mark is a label and not a
 * button — switching views is the tiles' job, and a second way to do it on a
 * seat the size of a name is a second thing to miss.
 */
export const SeatLive = createContext<{
  live: ReadonlySet<number>; watching: ReadonlySet<number>;
} | null>(null);

function Seat(
  { slot, party, res, onPick, pick, compact, helpers }: {
    helpers?: ReadonlySet<number>;
    slot: SlotDef;
    party: Party;
    res: Resolved;
    /** Given by the create form, where clicking a seat fills or empties it. */
    onPick?: (slot: SlotDef) => void;
    /** Given by the open party, where pressing one asks to sit in it. */
    pick?: SeatPick;
    compact?: boolean;
  },
) {
  const { t } = useLang();
  const liveCtx = useContext(SeatLive);
  const state = seatState(party, slot.id, res);
  const who = res.seats[slot.id];
  const maybe = res.maybe[slot.id] ?? [];
  const src = useFace()(who?.characterId, who?.avatar ?? null);
  // A seat with no role has no colour to take from one. Grey, so the grid
  // still reads as a party without claiming somebody has to tank it.
  const tint = slot.free ? "#8b93a1" : ROLE_COLOR[slot.role];

  const ring =
    state === "taken" ? { borderColor: `color-mix(in srgb, ${tint} 55%, transparent)`,
                          background: `color-mix(in srgb, ${tint} 10%, transparent)` }
    : state === "waiting" ? { borderColor: "color-mix(in srgb, #c9a227 60%, transparent)",
                              background: "color-mix(in srgb, #c9a227 8%, transparent)" }
    : {};

  // The lead's question about whoever is here, before the seat's own. See
  // SeatPick.moveAsk.
  const moveQ = pick && !onPick && who && pick.move ? pick.moveAsk?.(who) ?? null : null;
  const ask = pick && !onPick && !moveQ ? pick.ask(slot) : null;
  const Tag = onPick || ask || moveQ ? "button" : "div";
  const cell = (
    <Tag
      {...(onPick ? { onClick: () => onPick(slot), type: "button" as const } : {})}
      {...(ask || moveQ ? { type: "button" as const } : {})}
      style={ring}
      className={`flex min-w-0 items-stretch gap-2 rounded-lg border px-2 py-1.5 text-left transition-colors ${
        compact ? "" : "min-h-[4.6rem]"} ${
        state === "open" ? "border-dashed border-line/80 hover:border-accent/60"
        : state === "shut" ? "border-dashed border-line/40 opacity-40"
        : "border"} ${onPick || ask || moveQ ? "cursor-pointer" : ""} ${
        ask || moveQ ? "hover:border-accent/60" : ""}`}>

      <span className="flex min-w-0 flex-1 flex-col gap-1">
      {/* The seat's name is the constant thing — it is there whether or not
          anybody is in it, which is what makes the grid readable as a party
          rather than as a list of names that happens to be eight long. */}
      <span className="flex items-center gap-1.5">
        <span className="size-2 shrink-0 rounded-full"
              style={{ background: tint, opacity: state === "shut" ? 0.4 : 1 }} />
        <span className="font-data text-read uppercase tracking-[0.12em] text-muted">
          {slot.label}
        </span>
        {/* Helper, in the corner opposite the seat's name, on whoever the
            grid draws here — seated, or flexing and landed here — once they
            have cleared this fight. Only once they are in it: an unanswered
            seat is somebody who has not said yes, and labelling them would
            advertise a helper the party does not have. */}
        {state === "taken" && who?.characterId != null && liveCtx?.live.has(who.characterId) && (
          <span className={`ml-auto inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-[1px] font-data text-meta font-semibold uppercase tracking-[0.1em] ${
            liveCtx.watching.has(who.characterId)
              ? "bg-chili text-white" : "border border-chili/70 bg-chili/15 text-ink"}`}>
            <span aria-hidden className="size-1.5 rounded-full bg-current" />
            {liveCtx.watching.has(who.characterId) ? t("live.watching") : t("live.badge")}
          </span>
        )}
        {state === "taken" && who?.characterId != null && helpers?.has(who.characterId) && (
          <span className="ml-auto rounded-full border border-jade/55 bg-jade/15 px-2 py-[1px] font-data text-meta font-semibold uppercase tracking-[0.1em] text-jade">
            {t("pf.helperTag")}
          </span>
        )}
      </span>

      {state === "taken" || state === "waiting" ? (
        /* Their page, from their face and name — where the seat is not
           itself a button. A link cannot sit inside one, so a seat that is
           pressed for something else says where to find them in the question
           it opens instead (see Whose). */
        <SeatPerson id={Tag === "div" ? who?.characterId : null}>
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt="" width={44} height={44}
                 className="size-[44px] shrink-0 rounded-full border border-line object-cover" />
          ) : (
            // Dashed and with a question mark for somebody who is not on this
            // site: a member who simply has no picture is a solid circle, and
            // the two are different facts that should not look the same.
            <span title={who?.characterId == null ? t("pf.notOnSite") : undefined}
                  className={`grid size-[44px] shrink-0 place-items-center rounded-full text-[19px] text-muted ${
                    who?.characterId == null
                      ? "border border-dashed border-line" : "border border-line bg-card"}`}>
              {who?.characterId == null ? "?" : ""}
            </span>
          )}
          {/* The job, or the offer. Somebody who said "White Mage or Sage"
              has not been placed on either yet, and drawing one of them would
              be the board deciding for the party. */}
          {who?.job ? <JobIcon job={who.job} size={28} />
            : who?.jobs?.length ? (
              <span className="flex shrink-0 -space-x-1.5" title={who.jobs.join(", ")}>
                {who.jobs.slice(0, 3).map((j) => (
                  <JobIcon key={j} job={j} size={26} />
                ))}
                {who.jobs.length > 3 && (
                  <span className="pl-2 font-data text-ui text-muted">
                    +{who.jobs.length - 3}
                  </span>
                )}
              </span>
            ) : null}
          <span className={`truncate text-head transition-colors group-hover/who:text-accent ${
            state === "waiting" ? "text-ink/60" : "text-ink"}`}>
            {who?.name}
          </span>
        </SeatPerson>
      ) : (
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className={`text-lead ${
            state === "open" ? "text-accent/80" : "text-muted"}`}>
            {state === "open" ? t("pf.open") : "—"}
          </span>
          {/* What it is asking for, where it asks for anything in particular.
              An unrestricted seat says nothing, which is what makes a
              restricted one worth noticing. */}
          {state === "open" && <RuleMark party={party} slot={slot} />}
        </span>
      )}

      {state === "waiting" && (
        <span className="font-data text-ui uppercase tracking-[0.1em] text-gold">
          {t("pf.awaitingReply")}
        </span>
      )}


      {/* What else they could play. Drawn on the seat they are in rather than
          on the seats they could move to, because it is a fact about the
          person: one line under their name, not four hints scattered across
          the grid saying the same thing. */}
      {state !== "open" && state !== "shut" && who?.characterId == null && (
        <span className="font-data text-ui uppercase tracking-[0.1em] text-muted">
          {t("pf.outsideFc")}
        </span>
      )}

      {/* What else they could play, with whatever has since been taken struck
          out rather than dropped. See flexBits. */}
      <FlexLine flex={who?.flex} open={res.open} seat={slot.id} />
      </span>

      {/* Whoever else could end up here, down the right-hand edge. A face on
          ST and the same face on D2 is the whole idea said in one picture:
          one of those will happen and nobody has decided which. */}
      <Maybes who={maybe} />
    </Tag>
  );

  if (moveQ && pick && who) {
    return <MoveAsk who={who} party={party} pick={pick} ask={moveQ} trigger={cell} />;
  }
  if (!ask || !pick) return cell;
  return <SeatAsk slot={slot} party={party} pick={pick} ask={ask} cell={cell}
                  sitter={who?.characterId} />;
}

/**
 * Where the lead moves somebody, asked from the person themselves.
 *
 * The party again, small — the same rows of four, with who holds each chair
 * now — because "move Aqua to ST" is only half a question when somebody is
 * already sitting in ST, and the grid is the one picture where the other half
 * is drawn. Pick a free seat and she goes there; pick a taken one and the two
 * swap; Flex takes her out of her chair and keeps her in the party.
 *
 * Only held chairs count as taken. Somebody flexing who is drawn in a seat on
 * the big grid holds nothing (see heldSeat), so that chair is offered as the
 * free seat it is — and moving somebody into it leaves them to be placed again
 * by the resolver, which is what flexing already meant.
 *
 * Nothing is asked of the person moved, and the card says so before the press
 * rather than after it. The seats are the lead's to arrange; what the people
 * in them are owed is to be told, which the database does whichever way a
 * chair changed (v95).
 *
 * Taking them out of the party is here too, beside their name where it is the
 * first thing seen (2026-12-01): a lead swapping one player for another could
 * move the old one anywhere except out, and had to ask them to leave. It asks
 * once more before it happens, in this same card. A party with no seats has
 * nowhere to move anybody, so there this is the only question.
 */
function MoveAsk(
  { who, party, pick, ask, trigger }: {
    who: SlotTaken | Floater; party: Party; pick: SeatPick; ask: string;
    trigger: React.ReactNode;
  },
) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  // Undefined is nothing picked yet; null is Flex.
  const [to, setTo] = useState<string | null | undefined>(undefined);
  /** On the second question, "take them out?". */
  const [out, setOut] = useState(false);
  const canKick = !!pick.kick && !!pick.canKick?.(who);
  const from = heldSeat(party, who.seatRowId);
  const shut = new Set(party.closed ?? []);
  const slots = slotsOf(party.shape);
  const seatOf = (id: string | null | undefined) =>
    (id ? slots.find((s) => s.id === id) : undefined);
  const holder = to ? party.seats[to] ?? null : null;
  const target = seatOf(to);
  /*
   * A job the new chair cannot play, said before it happens.
   *
   * The job is cleared rather than carried, and its owner picks another from
   * their own seat — but a lead who moved their White Mage to D2 on purpose
   * should hear what that does to her job while they can still change their
   * mind, not find a blank where her icon was.
   */
  const mineGoes = !!target && !!who.job && !jobFits(who.job, target);
  const theirsGoes = !!holder?.job && !!from && !jobFits(holder.job, seatOf(from));
  // Somebody on this site is about to be told. Not a promise the page can
  // keep for a friend from off it, who has nowhere to be told.
  const told = who.characterId != null || holder?.characterId != null;
  const wings: (Wing | undefined)[] = party.shape === "alliance" ? ["A", "B", "C"] : [undefined];
  const first = (name: string) => name.split(/\s+/)[0];
  // The last person in it: the database closes a party nobody is left in (v73).
  const { here: inIt, spare } = headcount(party);
  const last = inIt + spare <= 1;
  // Both start again each time it opens, not as it closes: closing takes a
  // moment, and the other question would show through it.
  const toggle = (v: boolean) => {
    setOpen(v);
    if (v) { setTo(undefined); setOut(false); }
  };

  if (out) {
    return (
      <Popover open={open} onOpenChange={toggle} trigger={trigger}>
        <div className="flex flex-col gap-2.5">
          <p className="text-title text-ink">{t("party.kickAsk", { who: who.name })}</p>
          {who.characterId != null && (
            <span className="text-read text-muted">{t("party.kickTold")}</span>
          )}
          {last && (
            <span className="text-read text-gold">{t("party.kickLast")}</span>
          )}
          <div className="flex items-center gap-2">
            <button type="button" disabled={pick.busy} data-party-kick-go
                    onClick={() => { setOpen(false); pick.kick?.(who); }}
                    className="min-h-11 rounded-lg border border-chili/60 bg-chili/15 px-3 py-1.5 text-title text-chili hover:bg-chili/25 disabled:opacity-50 sm:min-h-9">
              {t("party.kickGo")}
            </button>
            <button type="button" onClick={() => setOut(false)}
                    className="min-h-11 rounded-lg px-3 py-1.5 text-lead text-muted hover:text-ink sm:min-h-9">
              {t("pf.cancel")}
            </button>
          </div>
        </div>
      </Popover>
    );
  }

  return (
    <Popover open={open} onOpenChange={toggle} trigger={trigger}>
      <div className="flex flex-col gap-2.5">
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 text-title text-ink">{slots.length ? ask : who.name}</p>
          {canKick && (
            <button type="button" data-party-kick onClick={() => setOut(true)}
                    className="-my-1 min-h-11 shrink-0 rounded-lg border border-chili/50 px-2.5 text-lead text-chili transition-colors hover:bg-chili/10 sm:min-h-9">
              {t("party.kick")}
            </button>
          )}
        </div>
        <Whose id={who.characterId} />
        {slots.length > 0 && (<>
        {wings.map((wing) => (
          <div key={wing ?? "one"} className="flex flex-col gap-1">
            {wing && (
              <span className="font-data text-meta uppercase tracking-[0.14em] text-muted">
                {t("pf.partyWing", { wing })}
              </span>
            )}
            <div className="grid grid-cols-4 gap-1">
              {slots.filter((s) => s.wing === wing).map((s) => {
                const sat = party.seats[s.id];
                const here = s.id === from;
                const off = here || shut.has(s.id);
                const on = to === s.id;
                const c = s.free ? "#8b93a1" : ROLE_COLOR[s.role];
                return (
                  <button key={s.id} type="button" disabled={off}
                          title={sat?.name}
                          onClick={() => setTo(on ? undefined : s.id)}
                          style={on
                            ? { borderColor: c,
                                background: `color-mix(in srgb, ${c} 16%, transparent)` }
                            : undefined}
                          className={`flex min-w-0 flex-col items-start gap-0.5 rounded-md border px-1.5 py-1 text-left transition-colors ${
                            here ? "border-accent/60 bg-accent/10"
                            : off ? "border-dashed border-line/40 opacity-40"
                            : on ? ""
                            : sat ? "border-line hover:border-muted"
                            : "border-dashed border-line hover:border-muted"}`}>
                    <span className="flex items-center gap-1 font-data text-meta uppercase tracking-[0.1em] text-muted">
                      <span style={{ background: c }} className="size-1.5 shrink-0 rounded-full" />
                      {s.label}
                    </span>
                    <span className={`w-full truncate text-ui ${
                      here ? "text-accent" : sat ? "text-ink/85" : "text-muted/60"}`}>
                      {sat ? first(sat.name) : "—"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        {/* Out of the chair and still in the party — only for somebody who
            holds one to be taken out of. */}
        {from && (
          <button type="button" onClick={() => setTo(to === null ? undefined : null)}
                  className={`rounded-md border px-2 py-1 text-lead transition-colors ${
                    to === null ? "border-jade bg-jade/15 text-jade"
                      : "border-dashed border-line text-muted hover:border-muted hover:text-ink"}`}>
            {t("party.bench")}
          </button>
        )}
        {/* Everything else the press does, said before it. */}
        {holder && (
          <span className="text-read text-muted">
            {from ? t("party.moveSwap", { who: holder.name, seat: from })
                  : t("party.moveSwapFlex", { who: holder.name })}
          </span>
        )}
        {to === null && (
          <span className="text-read text-muted">{t("party.moveToFlex")}</span>
        )}
        {mineGoes && (
          <span className="text-read text-gold">
            {t("party.moveNewJob", { who: who.name, job: jobLabel(who.job!), seat: target!.id })}
          </span>
        )}
        {theirsGoes && (
          <span className="text-read text-gold">
            {t("party.moveNewJob", { who: holder!.name, job: jobLabel(holder!.job!), seat: from! })}
          </span>
        )}
        {told && to !== undefined && (
          <span className="text-read text-muted">{t("party.moveTold")}</span>
        )}
        <div className="flex items-center gap-2">
          <button type="button" disabled={pick.busy || to === undefined}
                  onClick={() => {
                    setOpen(false);
                    if (to !== undefined) pick.move?.(who, to);
                  }}
                  className="rounded-lg border border-jade/60 bg-jade/15 px-3 py-1.5 text-title text-jade hover:bg-jade/25 disabled:opacity-50">
            {t("party.moveGo")}
          </button>
          <button type="button" onClick={() => setOpen(false)}
                  className="rounded-lg px-2 py-1.5 text-lead text-muted hover:text-ink">
            {t("pf.cancel")}
          </button>
        </div>
        </>)}
      </div>
    </Popover>
  );
}

/**
 * The question a seat asks when it is pressed, and the answer.
 *
 * A popover rather than a dialog, anchored to the seat itself: what is being
 * confirmed is *this* chair, and a box in the middle of the screen makes the
 * reader hold which one in their head while they read it.
 *
 * The job is offered and not required. Which job somebody brings is a thing
 * they often decide on the night, and a picker that insisted would be a
 * question standing between them and a seat that is free right now — so it is
 * chips they may ignore, and the seat is taken either way.
 */
function SeatAsk(
  { slot, party, pick, ask, cell, sitter }: {
    slot: SlotDef; party: Party; pick: SeatPick; ask: string;
    cell: React.ReactNode;
    /** Whoever is in the seat now, where it is somebody offering to swap. */
    sitter?: number | null;
  },
) {
  const { t } = useLang();
  const now = pick.jobNow?.(slot);
  const mine = now !== undefined;
  const [open, setOpen] = useState(false);
  const [job, setJob] = useState<string | null>(now ?? null);
  // Only what this seat will actually take, which is the seat's own rule
  // narrowed by whatever the party has said about duplicate jobs. The job
  // somebody is already on stays offered even if a rule has since moved past
  // it — otherwise opening this would silently un-pick what they have.
  const allowed = openTo(party, slot.id, jobsForSlot(slot));
  const jobs = now && !allowed.includes(now) ? [now, ...allowed] : allowed;

  return (
    /* Set from the seat each time it opens rather than when it closes: the
       close comes before the board has read the save back, so resetting then
       would put the old job in the chips for the next open. */
    <Popover open={open}
             onOpenChange={(v) => { setOpen(v); if (v) setJob(now ?? null); }}
             trigger={cell}>
      <div className="flex flex-col gap-2.5">
        <p className="text-title text-ink">{ask}</p>
        {/* Not on your own seat: you know where your page is. */}
        {!mine && <Whose id={sitter} />}
        {jobs.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <span className="font-data text-ui uppercase tracking-[0.12em] text-muted">
              {t(mine ? "party.jobPick" : "party.jobOptional")}
            </span>
            <div className="flex flex-wrap gap-1">
              {jobs.map((j: string) => (
                <button key={j} type="button" title={jobLabel(j)}
                        onClick={() => setJob(job === j ? null : j)}
                        className={`grid size-8 place-items-center rounded-lg border transition-colors ${
                          job === j ? "border-accent bg-accent/15"
                                    : "border-line hover:border-muted"}`}>
                  <JobIcon job={j} size={20} />
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="flex items-center gap-2">
          <button type="button" disabled={pick.busy || (mine && job === now)}
                  onClick={() => { setOpen(false); pick.take(slot, job); }}
                  className="rounded-lg border border-jade/60 bg-jade/15 px-3 py-1.5 text-title text-jade hover:bg-jade/25 disabled:opacity-50">
            {t(mine ? "party.saveJob" : "party.confirmSeat")}
          </button>
          <button type="button" onClick={() => setOpen(false)}
                  className="rounded-lg px-2 py-1.5 text-lead text-muted hover:text-ink">
            {t("pf.cancel")}
          </button>
        </div>
      </div>
    </Popover>
  );
}

/** One block of up to eight, in the game's two-row arrangement. */
function Block(
  { slots, party, res, onPick, pick, wing, helpers }: {
    slots: SlotDef[]; party: Party; res: Resolved;
    onPick?: (slot: SlotDef) => void; pick?: SeatPick; wing?: Wing;
    helpers?: ReadonlySet<number>;
  },
) {
  const { t } = useLang();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {wing && (
        <span className="font-data text-read uppercase tracking-[0.14em] text-muted">
          {t("pf.partyWing", { wing })}
        </span>
      )}
      <div className={`grid gap-1.5 ${
        slots.length > 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2 sm:grid-cols-4"}`}>
        {slots.map((s) => (
          <Seat key={s.id} slot={s} party={party} res={res} onPick={onPick}
                pick={pick} helpers={helpers} />
        ))}
      </div>
    </div>
  );
}

export default function PartySeats(
  { party, onPick, pick, kind, queueIn, helpers }: {
    party: Party;
    /**
     * Who in it has already cleared this fight. See helpersIn.
     *
     * Drawn on a locked seat as "Helper": somebody who has seen the whole
     * fight is a different member of a prog party from somebody learning it,
     * and the lead and everybody deciding whether to join read the grid for
     * exactly that.
     */
    helpers?: ReadonlySet<number>;
    onPick?: (slot: SlotDef) => void;
    /** What pressing a seat does. See SeatPick. */
    pick?: SeatPick;
    /** Only so a seatless party can say why it has no seats. */
    kind?: ContentKind;
    /**
     * How many the game lets in at once, where it lets in fewer than turn up.
     *
     * Frontline takes four. See ContentDef.queueIn — the listing holds
     * everybody and this is what makes the grid draw them in fours.
     */
    queueIn?: number;
  },
) {
  const { t } = useLang();
  const slots = slotsOf(party.shape);
  const res = resolveParty(party);

  if (!slots.length) {
    /*
     * No seats, and there never were any: a hunt train, a FATE farm, a PvP
     * queue. Nobody is missing from anything, so there is nothing to advertise
     * — but there is still a list, and it is the only thing anybody wants from
     * one of these. Who else is going.
     */
    const going = party.floating ?? [];
    /*
     * In fours, where the game only lets four in at a time.
     *
     * Frontline is entered as a party of up to four, and a Free Company that
     * turns up with twelve enters it three times. That is one evening and one
     * listing — so the grouping comes out of the list rather than out of three
     * separate rows on the board, and the only fact a seat would have carried
     * on a party with no roles is which four you are going in with.
     *
     * By the order they said yes, because there is nothing else to go on and
     * it is the one order nobody can argue was unfair. Anybody who wants to
     * swap says so in the conversation underneath, which is what it is for.
     *
     * The order is the list's own — see inOrder in loadParties. It was taken
     * on trust here, and the list had none: a Frontline party of twelve was
     * grouped into threes of four by whatever order the rows came back in.
     */
    const per = queueIn ?? 0;
    const groups = per > 0
      ? Array.from({ length: Math.max(1, Math.ceil(going.length / per)) },
          (_, i) => going.slice(i * per, (i + 1) * per))
      : [going];

    return (
      <div className="flex flex-col gap-2 rounded-lg border border-dashed border-line px-3 py-2.5">
        <p className="text-title text-muted">
          {per > 0 ? t("pf.queueInFours", { n: per })
            : t(kind === "community" ? "pf.openCommunityWhy"
              : kind === "pvp" ? "pf.openPvpWhy"
              : "pf.openTurnUp")}
        </p>
        {groups.map((lot, i) => (
          (lot.length > 0 || per > 0) && (
            <div key={i} className="flex flex-wrap items-center gap-2">
              {per > 0 && (
                <span className="font-data text-ui uppercase tracking-[0.12em] text-muted">
                  {t("pf.groupN", { n: i + 1 })}
                </span>
              )}
              {lot.map((f) => {
                /* A bigger face here than anywhere else on the board, because
                   this list is the whole listing. A party with seats says who
                   is coming beside the seat they are in and the seat is what
                   is being read; a party with none says only who — so the
                   faces are what somebody scans, and at the twenty-four
                   pixels the seat grid uses they were too small to tell two
                   Miqo'te apart. The chip grows with it rather than padding
                   staying put around a larger picture. */
                const chip = "flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-3";
                const body = (
                  <>
                    <Face who={f} size={50} />
                    <span className={`text-title transition-colors group-hover/who:text-accent ${
                      f.confirmedAt ? "text-ink" : "text-ink/60"}`}>
                      {f.name}
                    </span>
                    {!f.confirmedAt && (
                      <span className="font-data text-ui uppercase tracking-[0.1em] text-gold">
                        {t("pf.askedShort")}
                      </span>
                    )}
                  </>
                );
                const key = f.seatRowId ?? f.characterId ?? f.name;
                // The lead's press, the same as on a seat. There is no seat to
                // move anybody to here, so what it offers is taking them out.
                const q = pick?.canKick?.(f) ? pick.moveAsk?.(f) ?? null : null;
                return q && pick ? (
                  <MoveAsk key={key} who={f} party={party} pick={pick} ask={q}
                           trigger={
                             <button type="button"
                                     className={`${chip} group/who transition-colors hover:border-accent/60`}>
                               {body}
                             </button>} />
                ) : (
                  <ToMember key={key} id={f.characterId}
                            className={`${chip} ${
                              f.characterId != null ? "group/who transition-colors hover:border-accent/60" : ""}`}>
                    {body}
                  </ToMember>
                );
              })}
              {/* The room left in this one, so somebody reading knows whether
                  pressing the button puts them in it or starts the next. */}
              {per > 0 && lot.length < per && (
                <span className="font-data text-ui text-muted">
                  {t("pf.roomForN", { n: per - lot.length })}
                </span>
              )}
            </div>
          )
        ))}
        {/*
          * And the way in, for a party with no seats to press.
          *
          * The grid is the control everywhere else, and a hunt train has no
          * grid — so the one question these evenings ask gets one button. It
          * opens the same confirmation the flex row opens, which on a party
          * with no seats is the question and nothing else: there are no
          * chairs to choose between, only whether you are coming.
          */}
        {pick?.benchAsk && pick.bench && (
          <BenchAsk res={res} pick={pick} ask={pick.benchAsk}
                    trigger={
                      <button type="button"
                              className="self-start rounded-lg border border-accent/60 px-3 py-1 text-lead text-accent transition-colors hover:bg-accent/10">
                        {t("pf.imComing")}
                      </button>} />
        )}
        <LeadHint party={party} pick={pick} />
      </div>
    );
  }

  const grid = party.shape !== "alliance"
    ? <Block slots={slots} party={party} res={res} onPick={onPick} pick={pick}
             helpers={helpers} />
    : (
      <div className="flex flex-col gap-3">
        {(["A", "B", "C"] as Wing[]).map((wing) => (
          <Block key={wing} wing={wing} party={party} res={res} onPick={onPick}
                 pick={pick} slots={slots.filter((s) => s.wing === wing)}
                 helpers={helpers} />
        ))}
      </div>
    );

  if (!pick && !res.loose.length) return grid;
  return (
    <div className="flex flex-col gap-2">
      {grid}
      <Bench who={res.loose} pick={pick} res={res} party={party} />
      <LeadHint party={party} pick={pick} />
    </div>
  );
}

/**
 * How a lead manages the people, said under them.
 *
 * Only to whoever can, and only while there is somebody to do it to. Pressing
 * a person has moved them since v95 and nothing on the page ever said so: the
 * lead of party 115 wanted one player out and another in, and did not find it.
 */
function LeadHint({ party, pick }: { party: Party; pick?: SeatPick }) {
  const { t } = useLang();
  const anybody = [...Object.values(party.seats), ...(party.floating ?? [])]
    .some((w) => pick?.canKick?.(w) && pick.moveAsk?.(w));
  if (!anybody) return null;
  return (
    <p className="text-lead text-muted">
      {t(slotsOf(party.shape).length ? "party.leadHint" : "party.leadHintOpen")}
    </p>
  );
}

/**
 * In the party, no chair yet.
 *
 * Its own row under the grid rather than a gap in it, because that is what it
 * is: somebody who said yes and has not picked, which is a normal place to
 * stand and not a seat going spare. The resolver already hovers them over the
 * seats they could take — this says how many of them there are and gives them
 * somewhere to be.
 *
 * Pressable where the reader is sitting somewhere, because standing up is the
 * other half of sitting down and there was nowhere to do it from.
 */
function Bench(
  { who, pick, res, party }: {
    who: readonly Floater[]; pick?: SeatPick; res: Resolved; party: Party;
  },
) {
  const { t } = useLang();
  const face = useFace();
  const ask = pick?.benchAsk ?? null;
  /*
   * Which of them the lead can move, each asked from their own name.
   *
   * A name that can be pressed is a button, and a button cannot sit inside
   * the one this whole row becomes for the reader's own offer — that would be
   * two answers to one press. So where anybody here can be moved, the row
   * stops being a button and the reader's own way in or out moves onto the
   * words at the end of it, which were already what said where to press.
   *
   * The same for anybody here with a page: their name is a link to it, and a
   * link cannot sit inside that button either.
   */
  const moves = who.map((f) => (pick?.move ? pick.moveAsk?.(f) ?? null : null));
  const split = moves.some((q) => q != null) || who.some((f) => f.characterId != null);
  if (!who.length && !ask) return null;

  const row = (
    <div className={`flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-line/70 px-2.5 py-2 text-left ${
      ask && !split ? "hover:border-accent/60" : ""}`}>
      <span className="font-data text-ui uppercase tracking-[0.12em] text-muted">
        {t("party.bench")}
      </span>
      {who.map((f, i) => {
        const src = face(f.characterId, f.avatar);
        const body = (
          <>
            {src
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={src} alt="" width={24} height={24}
                     className="size-6 rounded-full border border-line object-cover" />
              : <span className="size-6 rounded-full border border-dashed border-line" />}
            <span className="text-lead text-ink/85 transition-colors group-hover/who:text-accent">
              {f.name}
            </span>
            {res.spare.includes(f) && (
              <span title={t("pf.spareWhy")}
                    className="rounded-full border border-gold/45 px-1.5 text-read text-gold">
                {t("pf.spare")}
              </span>
            )}
          </>
        );
        const q = moves[i];
        if (!q || !pick) {
          return (
            <ToMember key={f.seatRowId ?? f.name} id={f.characterId}
                      className={`flex items-center gap-1.5 ${
                        f.characterId != null ? "group/who" : ""}`}>
              {body}
            </ToMember>
          );
        }
        return (
          <MoveAsk key={f.seatRowId ?? f.name} who={f} party={party} pick={pick} ask={q}
                   trigger={
                     <button type="button"
                             className="flex min-h-11 items-center gap-1.5 rounded-full border border-line/70 bg-surface/60 py-0.5 pl-1.5 pr-2.5 transition-colors hover:border-accent/60 sm:min-h-0 sm:pl-0.5">
                       {body}
                     </button>} />
        );
      })}
      {!who.length && (
        <span className="text-lead text-muted">{t("party.benchEmpty")}</span>
      )}
      {/* Said, not merely hoverable.
          The seats advertise themselves — an empty one says "Open" in the
          accent colour and reads as a thing to press. This row is a dashed
          line with two words of grey in it, so somebody sitting in D4 who
          wanted to give the seat back had nothing telling them where to do
          it. A border that lights up under the pointer is not an answer to
          "how do I", and on a phone there is no pointer at all. */}
      {ask && (split && pick?.bench ? (
        <BenchAsk res={res} pick={pick} ask={ask}
                  trigger={
                    <button type="button"
                            className="ml-auto min-h-11 rounded-md px-1.5 py-0.5 font-data text-ui uppercase tracking-[0.1em] text-accent transition-colors hover:bg-accent/10 sm:min-h-0">
                      {t("party.standUp")}
                    </button>} />
      ) : (
        <span className="ml-auto font-data text-ui uppercase tracking-[0.1em] text-accent">
          {t("party.standUp")}
        </span>
      ))}
    </div>
  );

  if (split || !ask || !pick?.bench) return row;
  return (
    <BenchAsk res={res} pick={pick} ask={ask}
              trigger={
                <button type="button" className="w-full text-left">{row}</button>} />
  );
}

/**
 * Which seats you can play, asked from the row itself.
 *
 * Standing up used to have exactly one answer — anywhere — which made the
 * middle of the three states unreachable once you were in. A party can hold
 * somebody who plays the two DPS seats and nothing else; it could take that
 * answer at the door and never again, so the only way back to it was to leave
 * the party and ask to join it a second time.
 *
 * Nothing picked is "anywhere", which is both the widest offer and the
 * shortest thing to do, so the common answer stays one press. Picking any seat
 * turns that off, because "anywhere" beside a list of two is a contradiction
 * rather than an extra.
 */
function BenchAsk(
  { res, pick, ask, trigger }: {
    res: Resolved; pick: SeatPick; ask: string; trigger: React.ReactNode;
  },
) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const was = pick.benchNow;
  const [want, setWant] = useState<Set<string>>(
    () => new Set(was?.all ? [] : (was?.seats ?? [])));
  const seats = res.takeable;

  return (
    <Popover open={open} onOpenChange={(v) => {
               setOpen(v);
               if (v) setWant(new Set(was?.all ? [] : (was?.seats ?? [])));
             }}
             trigger={trigger}>
      <div className="flex flex-col gap-2.5">
        <p className="text-title text-ink">{ask}</p>
        {seats.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {seats.map((sl) => {
              const on = want.has(sl.id);
              const c = sl.free ? "#8b93a1" : ROLE_COLOR[sl.role];
              return (
                <button key={sl.id} type="button"
                        onClick={() => setWant((v) => {
                          const next = new Set(v);
                          if (!next.delete(sl.id)) next.add(sl.id);
                          return next;
                        })}
                        style={on
                          ? { borderColor: c, color: c,
                              background: `color-mix(in srgb, ${c} 14%, transparent)` }
                          : undefined}
                        className={`flex items-center gap-1 rounded-full border px-2.5 py-[2px] text-lead transition-colors ${
                          on ? "" : "border-line text-muted hover:border-muted hover:text-ink"}`}>
                  <span style={{ background: c }}
                        className="size-1.5 shrink-0 rounded-full" />
                  {sl.label}
                </button>
              );
            })}
          </div>
        )}
        <span className="text-read text-muted">
          {want.size ? t("party.benchThese") : t("party.benchAny")}
        </span>
        <div className="flex items-center gap-2">
          <button type="button" disabled={pick.busy}
                  onClick={() => {
                    setOpen(false);
                    pick.bench?.(want.size ? { seats: [...want] } : { all: true });
                  }}
                  className="rounded-lg border border-jade/60 bg-jade/15 px-3 py-1.5 text-title text-jade hover:bg-jade/25 disabled:opacity-50">
            {t("party.confirmSeat")}
          </button>
          <button type="button" onClick={() => setOpen(false)}
                  className="rounded-lg px-2 py-1.5 text-lead text-muted hover:text-ink">
            {t("pf.cancel")}
          </button>
        </div>
      </div>
    </Popover>
  );
}

/** A one-line summary of what is missing, for the collapsed row. */
export function NeedLine({ party }: { party: Party }) {
  const { t } = useLang();

  /*
   * How many are in it, beside what it is short of.
   *
   * The two answer different halves of the same question and the row only ever
   * carried one: "needs 2 healers" says what is missing and nothing about
   * whether this is a party of three or of seven. Quiet and uncoloured, since
   * the chips beside it are the ones somebody is meant to act on — this is the
   * fact they are read against.
   */
  const { here, seats } = headcount(party);
  const count = seats ? (
    <span title={t("pf.headcount", { n: String(here), of: String(seats) })}
          className="rounded-full border border-line px-2.5 py-[3px] font-data text-read tabular-nums text-muted">
      {here}/{seats}
    </span>
  ) : null;

  /*
   * Looking, or not.
   *
   * The one fact on a row somebody can act on, and until now it looked exactly
   * like the six rows they could not: a party short of a healer and a party
   * that filled up yesterday were the same shape in the same place. So the
   * open ones carry a light travelling across them and the full ones are told
   * in plain words.
   *
   * The full case deliberately gets no mark at all. A badge saying "full" is
   * the board drawing attention to the rows with nothing left in them, which
   * is the opposite of what a row of badges is for.
   */
  // A hunt train has no seats and never fills, so "Full" would be the wrong
  // word twice over -- it has nothing to fill, and it is the one kind of party
  // anybody can always join.
  if (party.shape === "open") {
    return (
      <span className="looking rounded-full border border-jade/50 px-2.5 py-[3px] font-data text-read uppercase tracking-[0.1em] text-jade">
        {t("pf.openToAll")}
      </span>
    );
  }

  const res = resolveParty(party);
  // Who is still being placed. The reserves are not, and the line beside this
  // one counts them (headSay).
  const flexing = res.loose.length - res.spare.length;
  if (!res.wanted) {
    return (
      <span className="flex flex-wrap items-center gap-1.5">
        {count}
        <span className="text-title text-muted">{t("pf.full")}</span>
        {flexing > 0 && (
          // Full, but not settled: the seats are spoken for and who sits where
          // is still being worked out between the people already in.
          <span title={t("pf.stillSettling")}
                className="rounded-full border border-jade/45 px-2 py-[2px] font-data text-read uppercase tracking-[0.1em] text-jade">
            {t("pf.flexingN", { n: flexing })}
          </span>
        )}
      </span>
    );
  }

  /*
   * What it is short of, from the one place that works it out. Roleless seats
   * fall through to "wants N more" below, which is the true answer for a FATE
   * farm: it is short of people, not short of healers.
   */
  const cut = shortfallOf(party);
  const parts = (Object.keys(cut.need) as SlotRole[]).filter((r) => cut.need[r] > 0);

  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {count}
      {parts.map((r) => (
        <span key={r}
              style={{ color: `color-mix(in srgb, ${ROLE_COLOR[r]} var(--category-color-share), var(--category-ink))`,
                       borderColor: `color-mix(in srgb, ${ROLE_COLOR[r]} 55%, transparent)` }}
              className="looking rounded-full border px-2.5 py-[3px] font-data text-read uppercase tracking-[0.1em]">
          {t("pf.needRole", { n: cut.need[r], role: ROLE_LABEL[r] })}
        </span>
      ))}
      {/* The rest, whose role is not settled: somebody inside the party will
          move to suit whoever turns up. Uncoloured, because it is not a chip
          about one role — and where every role is still going it stops naming
          them and says so, which is shorter and says more. */}
      {(cut.either || cut.spare > 0) && (
        <span className="looking rounded-full border border-accent/55 px-2.5 py-[3px] font-data text-read uppercase tracking-[0.1em] text-accent">
          {/* Every role still going is "anybody", and saying it as
              "TANK/HEALER/DPS" is twenty-one characters of chip for a word.
              On a row that is the difference between a readable title and one
              broken a word to a line. */}
          {cut.either && cut.either.roles.length < 3
            ? t("pf.needRole", {
                n: cut.either.n,
                role: cut.either.roles.map((r) => ROLE_LABEL[r]).join("/"),
              })
            : t("pf.needMore", { n: cut.either?.n ?? cut.spare })}
        </span>
      )}
      {!parts.length && !cut.either && !cut.spare && (
        // Every empty seat has somebody hovering over it, so there is no role
        // to name -- but only one of the seats each of them hovers over will
        // actually be theirs. What the party wants is bodies, any role.
        <span className="looking rounded-full border border-accent/55 px-2.5 py-[3px] font-data text-read uppercase tracking-[0.1em] text-accent">
          {t("pf.wantMore", { n: res.wanted })}
        </span>
      )}
      {flexing > 0 && (
        <span title={t("pf.flexingWhy", { n: flexing })}
              className="rounded-full border border-jade/45 px-2 py-[2px] font-data text-read uppercase tracking-[0.1em] text-jade">
          {t("pf.flexingN", { n: flexing })}
        </span>
      )}
    </span>
  );
}
