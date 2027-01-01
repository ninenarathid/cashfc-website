"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAdmin } from "@/lib/admin";
import { useLang } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/client";
import Skeleton from "@/components/ui/Skeleton";
import NavArrow from "@/components/ui/NavArrow";
import GuideMechanic, { readingPoint } from "./GuideMechanic";
import styles from "./GuideReader.module.css";
import SeatBar, { useParty, useSeat } from "@/components/guides/SeatBar";
import PartyIcon from "@/components/party/PartyIcon";
import PictureViewer from "@/components/guides/PictureViewer";
import GuideRewards from "@/components/guides/GuideRewards";
import GuideNeeds from "@/components/guides/GuideNeeds";
import RoleText from "@/components/guides/RoleText";
import GuideTalk from "@/components/guides/GuideTalk";
import { GuideCheatsheet, GuideMacro } from "@/components/guides/GuideExtras";
import GuideTimeline from "@/components/guides/GuideTimeline";
import GuideLive from "@/components/guides/GuideLive";
import BossSprite from "@/components/guides/BossSprite";
import type { PersonOption } from "@/lib/people";
import { bossesOf } from "@/lib/guides/bosses";
import { rememberGuide } from "@/lib/guides/shelf";
import { guideNav, idFromHash, partHref, partOf, placeOf, type NavPhase } from "@/lib/guides/navigation";
import {
  GUIDE_COLUMNS, REWARD_COLUMNS, STEP_COLUMNS, cleanPanels, cleanRefs, cleanReward, cleanStep, inLang, inPhases, kindLabel, partiesFor, partyFor, seatAmong, seatsFor, spotsForParty, stepsUnder, videosOf,
  type Block, type DutyOption, type GuideRow, type RewardRow, type Seat, type StepRow,
} from "@/lib/guides";

/** The editor is admins' only, so nobody else downloads it. */
const GuideEditor = dynamic(() => import("@/components/guides/GuideEditor"), {
  ssr: false,
  loading: () => <Skeleton className="mt-4 h-64 w-full" rounded="rounded-xl" />,
});

type Load =
  | { kind: "loading" }
  | { kind: "missing" }
  | { kind: "error" }
  | { kind: "ok"; guide: GuideRow; steps: StepRow[]; rewards: RewardRow[] };

/**
 * One fight, read by your own seat.
 *
 * Pick a seat once at the top, and every picture below lights up only where
 * that seat stands, with that seat's line under it. The picture is the same
 * for everybody; a tap on it shows the whole of it, undimmed, for the moment
 * somebody wants to see where the rest of the party is going.
 */
export default function GuideScreen(
  { slug, duties = [], people = [] }: { slug: string; duties?: DutyOption[]; people?: PersonOption[] },
) {
  const { t, lang } = useLang();
  const { isAdmin, realAdmin, ready } = useAdmin();
  const [mySeat, setSeat] = useSeat();
  const [party, setParty] = useParty();
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [editing, setEditing] = useState(false);

  const fetchGuide = useCallback(async () => {
    const sb = createClient();
    if (!sb) { setLoad({ kind: "error" }); return; }
    const g = await sb.from("guides").select(GUIDE_COLUMNS).eq("slug", slug).maybeSingle();
    if (g.error) { setLoad({ kind: "error" }); return; }
    if (!g.data) { setLoad({ kind: "missing" }); return; }
    const raw = g.data as GuideRow;
    const guide = {
      ...raw, unlock_pics: cleanRefs(raw.unlock_pics),
      cheat_pics: cleanRefs(raw.cheat_pics), cheat_pics_en: cleanRefs(raw.cheat_pics_en),
      cheat_panels: cleanPanels(raw.cheat_panels),
    };
    const s = await sb.from("guide_steps").select(STEP_COLUMNS)
      .eq("guide_id", guide.id).order("sort").order("id");
    if (s.error) { setLoad({ kind: "error" }); return; }
    // What the fight gives (v347). A database without it answers with an
    // error, read as "no rewards": the guide itself still shows.
    const rw = await sb.from("guide_rewards").select(REWARD_COLUMNS)
      .eq("guide_id", guide.id).order("sort").order("id");
    const rewards = rw.error ? [] : (rw.data as RewardRow[]).map(cleanReward);
    setLoad({ kind: "ok", guide, steps: (s.data as StepRow[]).map(cleanStep), rewards });
  }, [slug]);

  // Again once the session is known: a draft is only handed to an admin.
  useEffect(() => { if (ready) void fetchGuide(); }, [ready, realAdmin, fetchGuide]);

  // Count direct links too, but never a draft, a failed request or a prefetch.
  const viewedId = load.kind === "ok" && load.guide.published ? load.guide.id : null;
  useEffect(() => { if (viewedId !== null) rememberGuide(viewedId); }, [viewedId]);

  // A guide just made on the shelf opens straight into editing.
  useEffect(() => {
    if (isAdmin && new URLSearchParams(window.location.search).get("edit") === "1") setEditing(true);
  }, [isAdmin]);

  // The fight's phases and mechanics, each with its address (#p3, #akh-morn).
  const nav = useMemo(() => (load.kind === "ok" ? guideNav(load.steps) : []), [load]);

  // A page of the guide at a time (the owner, 2026-12-14: "ช่วยแยกหน้าเป็น
  // หน้าย่อยๆของดันเจี้ยนนั้นให้หน่อย ไม่อยากให้คนเลื่อนลงไปเยอะเกินไป"): the
  // overview at the guide's address, a phase at ?p=p3. Changed in place with
  // the history API, so the guide is not fetched again and Back goes back.
  const part = partOf(nav, useSearchParams().get("p"));
  // Where to put the reader once the page asked for is on the screen.
  const pending = useRef<string | null>(null);
  const goPart = useCallback((i: number, anchor?: string) => {
    const target = anchor ?? nav[i]?.id ?? "guide-intro";
    if (i === part) {
      document.getElementById(target)?.scrollIntoView({ block: "start" });
      return;
    }
    const url = `${partHref(slug, nav, i)}${anchor ? `#${anchor}` : ""}`;
    try { window.history.pushState(null, "", url); } catch { /* sandboxed frame */ }
    pending.current = target;
  }, [slug, nav, part]);
  useEffect(() => {
    const id = pending.current;
    if (!id || load.kind !== "ok") return;
    pending.current = null;
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
  }, [part, load.kind]);

  // A link to one mechanic opens the guide there, on its phase's page, once
  // the guide has come (the browser's own jump found nothing: the page was a
  // skeleton then). A link from before the pages (#akh-morn alone) still lands.
  const landed = useRef(false);
  useEffect(() => {
    if (landed.current || load.kind !== "ok" || nav.length === 0) return;
    landed.current = true;
    const id = idFromHash(nav, window.location.hash);
    const at = id ? placeOf(nav, id) : null;
    // the overview's own sections, opened in a new tab from a phase's page
    const own = window.location.hash.slice(1);
    if (!at && part < 0 && (own === "rewards" || own === "talk")) {
      requestAnimationFrame(() => document.getElementById(own)?.scrollIntoView({ block: "start" }));
      return;
    }
    if (!id || !at) return;
    if (at.phase === part) {
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
      return;
    }
    pending.current = id;
    try { window.history.replaceState(null, "", `${partHref(slug, nav, at.phase)}#${id}`); } catch { /* sandboxed frame */ }
  }, [load.kind, nav, part, slug]);

  if (load.kind === "loading") {
    return (
      <main data-guide-page className="pt-7">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="mt-4 h-9 w-48" />
        <Skeleton className="mt-2 h-4 w-72 max-w-full" />
        <Skeleton className="mt-5 h-[46px] w-full max-w-xl" rounded="rounded-lg" />
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <Skeleton className="aspect-square w-full" rounded="rounded-xl" />
          <Skeleton className="hidden aspect-square w-full sm:block" rounded="rounded-xl" />
        </div>
      </main>
    );
  }

  if (load.kind !== "ok") {
    return (
      <main data-guide-page className="pt-7">
        <BackLink />
        <div className="mt-5 rounded-xl border border-dashed border-line p-10 text-center leading-relaxed text-muted">
          {load.kind === "missing" ? t("guide.notFound") : t("guide.loadFail")}
          {load.kind === "error" && (
            <div className="mt-3">
              <button type="button" onClick={() => { setLoad({ kind: "loading" }); void fetchGuide(); }}
                      className="rounded-lg border border-line px-3 py-1.5 text-read text-ink hover:border-accent hover:text-accent">
                {t("guide.retry")}
              </button>
            </div>
          )}
        </div>
      </main>
    );
  }

  const { guide, steps, rewards } = load;
  const overview = part < 0;
  // A party of four is read by its own four seats; an H2 reads it as its healer.
  const seats = seatsFor(guide.content_key);
  const seat = seatAmong(mySeat, seats);
  // A twenty-four is read by party as well as by seat (2026-12-15): every
  // picture, the cheatsheet and the seat's own lines follow the reader's party.
  // The editor keeps every party's points.
  const parties = partiesFor(guide.content_key);
  const pick = parties ? { party, parties, onParty: setParty } : null;
  const shown = parties ? steps.map((s) => ({ ...s, spots: spotsForParty(s.spots, party) })) : steps;
  const sheet = parties
    ? { ...guide, cheat_panels: guide.cheat_panels.map((p) => (p.spots ? { ...p, spots: spotsForParty(p.spots, party) } : p)) }
    : guide;
  // Functional, because several steps save themselves at once while editing.
  const setGuide = (g: GuideRow) => setLoad((l) => (l.kind === "ok" ? { ...l, guide: g } : l));
  const setSteps = (fn: (prev: StepRow[]) => StepRow[]) =>
    setLoad((l) => (l.kind === "ok" ? { ...l, steps: fn(l.steps) } : l));

  const art = duties.find(d => d.key === guide.content_key);
  const [boss, duty] = guide.name.split(/\s+·\s+(.+)/);
  const title = boss.replace(/ \((Ultimate|Chaotic)\)$/, "");
  const subtitle = duty?.replace(/ \((Extreme|Savage)\)$/, "");

  return (
    <main data-guide-page className={styles.reader}>
      <div id="guide-intro" className={styles.toolbar}>
        <BackLink />
        {/* Straight to what lies past the fight: the rewards and the talk.
            The cheatsheet and the macro are at the top already. */}
        {!editing && ([
          [rewards.length > 0, "rewards", "guide.rewardsJump"],
          [true, "talk", "guide.talkJump"],
        ] as const).filter(([on]) => on).map(([, id, key]) => (
          // on the overview's page: from a phase's page they go there first
          <a key={id} href={`${partHref(guide.slug, nav, -1)}#${id}`}
             onClick={(e) => { if (part < 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; e.preventDefault(); goPart(-1, id); }}
             className="hover:text-gold">
            {t(key)}
          </a>
        ))}
        {/* Straight to the party finder's form with this fight chosen. */}
        {guide.content_key && !editing && (
          <Link href={partyFor(guide.content_key)}
                className={styles.party}>
            <PartyIcon size={16} />
            {t("guide.makeParty")}
          </Link>
        )}
        {isAdmin && (
          <button type="button" onClick={() => setEditing((v) => !v)} aria-pressed={editing}
                  className={`min-h-10 shrink-0 rounded-lg border px-3.5 text-read font-semibold transition-colors ${editing ? "border-accent bg-accent text-bg" : "border-line text-ink hover:border-accent hover:text-accent"}`}>
            {editing ? t("guide.doneEdit") : `✎ ${t("guide.edit")}`}
          </button>
        )}
      </div>

      <header className={styles.hero}>
        {art?.art && <div className={styles.art} aria-hidden
          style={{ backgroundImage: `url("${art.art}")`, backgroundPosition: art.focus ?? "center" }} />}
        <div className={styles.intro}>
          <h1>{guide.short && <span>{guide.short}</span>}{title}</h1>
          <p>{[subtitle, guide.expansion, kindLabel(guide), guide.patch && `Patch ${guide.patch}`].filter(Boolean).join(" · ")}</p>
          <div className={styles.sources}>
            {guide.source_name && <Source name={guide.source_name} url={guide.source_url} />}
            <Videos list={videosOf(steps)} />
          </div>
          {!editing && overview && nav.length > 0 && (
            <StartReading guide={guide} nav={nav} onPart={goPart} />
          )}
        </div>
      </header>

      {/* Members streaming this fight right now (v356), one tap from watching. */}
      {!editing && <GuideLive contentKey={guide.content_key} />}

      {!editing && (
        <SeatBar seat={seat} seats={seats} onSeat={setSeat} party={party} parties={parties} onParty={setParty} />
      )}

      {/* The guide's pages in one row, and on a phase's page its mechanics in
          a line that docks to the bottom of the screen once scrolled past
          (2026-12-14). */}
      {!editing && <GuideTimeline nav={nav} part={part} onPart={goPart} slug={guide.slug} seat={seat} seats={seats} onSeat={setSeat} pick={pick} />}

      {!guide.published && (
        <p className="mt-3 rounded-xl border border-chili/50 bg-chili/10 px-3.5 py-2 text-read text-ink/90">
          {t("guide.draftTitle")}
        </p>
      )}
      {!editing && overview && <GuideNeeds guide={guide} />}
      {(guide.note || guide.note_en) && !editing && overview && (
        <section className={styles.strategy}>
          <h2>{t("guide.strategy")}</h2>
          <p className={styles.prose}><RoleText text={inLang(lang, guide.note, guide.note_en)} seat={seat} /></p>
        </section>
      )}

      {editing && isAdmin ? (
        <GuideEditor guide={guide} steps={steps} seat={seat} onSeat={setSeat} duties={duties}
                     onGuide={setGuide} onSteps={setSteps} />
      ) : overview ? (
        <>
          {/* The cheatsheet and the macro first (the owner, 2026-11-25: "ควรอยู่
              ด้านบน"): what somebody wants just before a pull. Under the role
              bar, so the cheatsheet is lit for the seat picked there. */}
          <GuideCheatsheet guide={sheet} seat={seat} />
          <GuideMacro guide={guide} />
          {nav.length > 0
            ? <div className="mt-4 flex"><PartLink part={0} nav={nav} slug={guide.slug} onPart={goPart} lead={t("guide.part.start")} /></div>
            : <Steps steps={shown} seat={seat} guideId={guide.id} nav={nav} part={-1} slug={guide.slug} />}
          <GuideRewards rewards={rewards} />
          <GuideTalk guideId={guide.id} people={people} />
        </>
      ) : (
        <>
          <Steps steps={shown} seat={seat} guideId={guide.id} nav={nav} part={part} slug={guide.slug} />
          {/* Where the phase ends: the docked line goes away from here, and
              leaves the way to the next page uncovered. */}
          <div id="guide-steps-end" aria-hidden />
          <PartFoot part={part} nav={nav} slug={guide.slug} onPart={goPart} rewards={rewards.length > 0} />
        </>
      )}
    </main>
  );
}

/** The last step the reader selected, only when its mechanic still exists. */
function StartReading({ guide, nav, onPart }: {
  guide: GuideRow; nav: NavPhase[]; onPart: (part: number, anchor?: string) => void;
}) {
  const { t, lang } = useLang();
  const [saved] = useState(() => readingPoint(guide.id));
  const at = placeOf(nav, saved?.anchor ?? null);
  const mech = at && nav[at.phase].mechs[at.mech];
  const link = (i: number, text: string, id?: string) => (
    <a href={partHref(guide.slug, nav, i) + (id ? `#${id}` : "")}
       onClick={e => {
         if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.button !== 0) return;
         e.preventDefault();
         onPart(i, id);
       }}>
      <span>{text}</span><NavArrow stem size={19} />
    </a>
  );
  return (
    <div className={styles.start}>
      {at && mech && link(at.phase, `${t("guide.resume")} · ${inLang(lang, mech.name, mech.name_en)}`, mech.id)}
      {link(0, t("guide.part.start"))}
    </div>
  );
}

function BackLink() {
  const { t } = useLang();
  return (
    <Link href="/guides"
          className="inline-flex items-center gap-1.5 text-read text-muted no-underline transition-colors hover:text-accent">
      <NavArrow back stem size={17} /> {t("guide.all")}
    </Link>
  );
}

/** "Strategy from <link>", with the link where the language puts it. */
function Source({ name, url }: { name: string; url: string | null }) {
  const { t } = useLang();
  const [before, after = ""] = t("guide.source", { name: "\u0000" }).split("\u0000");
  return (
    <p className="text-ui text-muted">
      {before}
      {url && /^https:\/\//.test(url) ? (
        <a href={url} target="_blank" rel="noopener noreferrer"
           className="text-accent underline decoration-accent/40 underline-offset-2">{name}</a>
      ) : name}
      {after}
    </p>
  );
}

/**
 * "Pictures from videos by Nukemaru · Hamukatsu": every video a picture on
 * the page was taken from, each a link (the owner, 2026-11-25: "เขียน credit
 * แนบลิงค์ให้ด้วย"). Each picture also names its own under it.
 */
function Videos({ list }: { list: { by: string; url: string }[] }) {
  const { t } = useLang();
  if (list.length === 0) return null;
  return (
    <p className="text-ui text-muted">
      {t("guide.videos")}{" "}
      {list.map((v, i) => (
        <span key={v.url}>
          {i > 0 && " · "}
          <a href={v.url} target="_blank" rel="noopener noreferrer"
             className="text-accent underline decoration-accent/40 underline-offset-2">{v.by}{list.filter(x => x.by === v.by).length > 1 && ` ${list.slice(0, i + 1).filter(x => x.by === v.by).length}`}</a>
        </span>
      ))}
    </p>
  );
}

const PLANS_KEY = (guideId: number) => `cashfc_guide_plans_${guideId}`;

/**
 * Which way of playing each mechanic this reader picked (v350), by the
 * mechanic's name, kept per guide in this browser: somebody whose party plays
 * the shortcut picks it once.
 */
function usePlans(guideId: number): [Record<string, string>, (mech: string, plan: string) => void] {
  const [chosen, setChosen] = useState<Record<string, string>>({});
  useEffect(() => {
    try {
      const raw = JSON.parse(window.localStorage.getItem(PLANS_KEY(guideId)) ?? "{}");
      if (raw && typeof raw === "object" && !Array.isArray(raw)) {
        setChosen(Object.fromEntries(Object.entries(raw).filter(([, v]) => typeof v === "string")) as Record<string, string>);
      }
    } catch { /* private window, or something else wrote there */ }
  }, [guideId]);
  const choose = useCallback((mech: string, plan: string) => {
    setChosen((prev) => {
      const next = { ...prev, [mech]: plan };
      try { window.localStorage.setItem(PLANS_KEY(guideId), JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }, [guideId]);
  return [chosen, choose];
}

/** The steps of one phase's page (`part`), or of every phase (-1); numbered as across the whole fight. */
function Steps(
  { steps, seat, guideId, nav, part, slug }:
  { steps: StepRow[]; seat: Seat; guideId: number; nav: NavPhase[]; part: number; slug: string },
) {
  const { t } = useLang();
  const [view, setView] = useState<number | null>(null);
  const [chosen, choose] = usePlans(guideId);
  if (steps.length === 0) {
    return (
      <div className="mt-5 rounded-xl border border-dashed border-line p-10 text-center text-muted">
        {t("guide.noSteps")}
      </div>
    );
  }
  // One number per thing in the fight: a step on its own, or a big mechanic
  // (whose parts are numbered inside it). A page shows its phase's own, so
  // that a number read out in the party is the same on every page.
  const groups = inPhases(steps);
  const firstN: number[] = [];
  groups.reduce((n, g) => { firstN.push(n); return n + g.blocks.length; }, 0);
  const shownGroups = groups.map((g, gi) => ({ g, gi })).filter(({ gi }) => part < 0 || gi === part);
  // What each block shows: a mechanic played two ways shows the reader's way.
  const shown = (b: Block) => (b.mech ? stepsUnder(b.steps, chosen[b.mech] ?? null) : b.steps);
  // Every picture on the page in reading order, for the large viewer's ‹ ›.
  const pictured = shownGroups.flatMap(({ g }) => g.blocks.flatMap(shown)).filter((s) => s.picture);
  const open = (id: number) => setView(Math.max(0, pictured.findIndex((s) => s.id === id)));
  return (
    <div className="mt-4 flex flex-col gap-6">
      {view !== null && (
        <PictureViewer steps={pictured} at={view} seat={seat} onMove={setView} onClose={() => setView(null)} />
      )}
      {shownGroups.map(({ g: group, gi }) => {
        // (guideNav cuts the steps the same way, so its phase gi is this one)
        const here = nav[gi];
        let n = firstN[gi];
        return (
          <section key={gi} id={group.phase ? undefined : here?.id} className="scroll-mt-[calc(var(--nav-h)+1rem)]">
            {group.phase && here && <PhaseHead phase={here} slug={slug} />}
            <div className="flex min-w-0 flex-col gap-5">
              {group.blocks.map((b, bi) => (
                <GuideMechanic key={b.steps[0].id} slug={slug} block={b} guideSteps={steps} seat={seat} n={++n} onOpen={open}
                               anchor={here?.mechs[bi]?.id}
                               plan={b.mech ? chosen[b.mech] ?? null : null}
                               onPlan={p => { if (b.mech) choose(b.mech, p); }} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/**
 * A way to another page of the guide, as a wide card: the next phase from
 * the end of one, the first from the overview. `lead` is the small line above.
 */
function PartLink(
  { part, nav, slug, onPart, lead, back = false }:
  { part: number; nav: NavPhase[]; slug: string; onPart: (part: number, anchor?: string) => void; lead: string; back?: boolean },
) {
  const { t, lang } = useLang();
  const p = nav[part];
  const bosses = p ? bossesOf(slug, p) : [];
  return (
    <a href={partHref(slug, nav, part)}
       onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; e.preventDefault(); onPart(part); }}
       className={`flex min-h-[60px] min-w-0 flex-1 items-center gap-3 rounded-xl border px-3.5 py-2 no-underline transition-colors hover:border-accent ${back ? "border-line bg-bg/40" : "border-line-lit bg-surface"}`}>
      {back && <NavArrow back className="text-muted" />}
      {bosses.length > 0 && (
        <span aria-hidden className="boss-stage shrink-0">
          {bosses.map((b) => <BossSprite key={b.id} boss={b} height={36} />)}
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col leading-snug">
        <span className="text-meta text-muted">{lead}</span>
        <span className="truncate text-read font-semibold text-ink">
          {p?.tag && <span className="mr-1.5 font-data text-gold">{p.tag}</span>}
          {p ? (inLang(lang, p.name, p.name_en) || t("guide.part.fight")) : t("guide.part.overview")}
        </span>
      </span>
      {!back && <NavArrow className="text-muted" />}
    </a>
  );
}

/**
 * The foot of a phase's page: back a page and on to the next. After the last
 * phase, on to the rewards and the talk on the overview.
 */
function PartFoot(
  { part, nav, slug, onPart, rewards }:
  { part: number; nav: NavPhase[]; slug: string; onPart: (part: number, anchor?: string) => void; rewards: boolean },
) {
  const { t } = useLang();
  const last = part >= nav.length - 1;
  return (
    <nav aria-label={t("guide.part.pages")} className="mt-6 flex flex-col-reverse gap-2 sm:flex-row">
      <PartLink part={part - 1} nav={nav} slug={slug} onPart={onPart} lead={t("guide.part.prev")} back />
      {last ? (
        <a href={`${partHref(slug, nav, -1)}#${rewards ? "rewards" : "talk"}`}
           onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; e.preventDefault(); onPart(-1, rewards ? "rewards" : "talk"); }}
           className="flex min-h-[60px] min-w-0 flex-1 items-center gap-3 rounded-xl border border-line-lit bg-surface px-3.5 py-2 no-underline transition-colors hover:border-accent">
          <span className="flex min-w-0 flex-1 flex-col leading-snug">
            <span className="text-meta text-muted">{t("guide.part.done")}</span>
            <span className="truncate text-read font-semibold text-ink">{t(rewards ? "guide.part.rewards" : "guide.part.talk")}</span>
          </span>
          <NavArrow className="text-muted" />
        </a>
      ) : (
        <PartLink part={part + 1} nav={nav} slug={slug} onPart={onPart} lead={t("guide.tl.next")} />
      )}
    </nav>
  );
}

/**
 * A phase's heading: its P number on gold, its name, how many mechanics it
 * holds, and whom it is fought against idling beside it where the guide has
 * them drawn (lib/guides/bosses). The address a timeline jump lands on.
 */
function PhaseHead({ phase, slug }: { phase: NavPhase; slug: string }) {
  const { t, lang } = useLang();
  const bosses = bossesOf(slug, phase);
  return (
    <h2 id={phase.id} className="mb-3 flex scroll-mt-[calc(var(--nav-h)+1rem)] items-end gap-3 border-b border-line pb-2.5">
      {bosses.length > 0 && (
        <span className="boss-stage shrink-0 px-1">
          {/* two at once (P4) a little smaller and overlapping, or the name has no room on a phone */}
          {bosses.map((b, i) => <BossSprite key={b.id} boss={b} height={bosses.length > 1 ? 64 : undefined} className={i > 0 ? "-ml-4" : ""} />)}
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2.5 gap-y-1">
        {phase.tag && (
          <span className="rounded-md bg-gold px-2 py-0.5 font-data text-meta font-bold text-bg">{phase.tag}</span>
        )}
        <span className="font-display text-xl font-semibold leading-snug">{inLang(lang, phase.name, phase.name_en)}</span>
      </span>
      <span className="shrink-0 pb-0.5 font-data text-meta text-muted">{t("guide.tl.count", { n: phase.mechs.length })}</span>
    </h2>
  );
}
