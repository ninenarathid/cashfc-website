"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent, type ReactElement, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useLang } from "@/lib/i18n";
import { Popover } from "@/components/ui/Popover";
import BossSprite from "@/components/guides/BossSprite";
import { PartyRow, SeatGrid, type PartyPick } from "@/components/guides/SeatBar";
import { bossesOf } from "@/lib/guides/bosses";
import { partHref, phaseLabel, type NavPhase } from "@/lib/guides/navigation";
import { inLang, seatColor, seatIcon, type Seat } from "@/lib/guides";

const FOLD_KEY = "cashfc_guide_timeline_folded";
/** Where on the screen "here" is, of its height: the last part whose top has passed it is the current one. */
const READING_LINE = 0.3;
/** How long a press holds what was pressed as current while the page scrolls there. */
const PIN_MS = 1000;

/**
 * The last of the ids (in page order, so their tops rise down the list) whose
 * top is above `line`: a binary search, a handful of reads however long the
 * phase. Null above the first.
 */
function lastAbove(ids: string[], line: number): string | null {
  let lo = 0, hi = ids.length - 1, found: string | null = null;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const el = document.getElementById(ids[mid]);
    if (!el) { hi = mid - 1; continue; }
    if (el.getBoundingClientRect().top <= line) { found = ids[mid]; lo = mid + 1; } else hi = mid - 1;
  }
  return found;
}

const still = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Go to a part of the guide, and leave its address in the bar for sharing. */
export function goTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: still() ? "auto" : "smooth", block: "start" });
  try { window.history.replaceState(null, "", `#${id}`); } catch { /* sandboxed frame */ }
}

/** A plain press on a link to a part: the page changes in place. A press meant for a new tab is left to the browser. */
const inPlace = (e: MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0);

/**
 * The guide's pages and the fight's line (the owner, 2026-12-14: "โชว์เป็น
 * timeline สวยๆไปเลย กดแล้วจะไปส่วนนั้นๆ แถม lock กับหน้าจอด้านล่างเมื่อเลื่อนด้วย
 * สามารถพับเก็บได้", and then "ช่วยแยกหน้าเป็นหน้าย่อยๆของดันเจี้ยนนั้นให้หน่อย
 * ไม่อยากให้คนเลื่อนลงไปเยอะเกินไป").
 *
 * On top, a row of every page of the guide: the overview, then a page a phase,
 * each with whom it is fought against. On a phase's page the phase's
 * mechanics follow in a line; once that has scrolled away the line docks to
 * the bottom of the screen (above the phone's tab bar), lights where the
 * reader is, folds to one slim line, and its phase label opens the list of
 * pages. It goes away where the phase ends, so the way to the next page has
 * the screen. The seat travels with it.
 *
 * `part` is the phase shown, -1 the overview.
 */
export default function GuideTimeline(
  { nav, part, onPart, slug, seat, seats, onSeat, pick = null }:
  {
    nav: NavPhase[]; part: number; onPart: (part: number) => void;
    slug: string; seat: Seat; seats: readonly Seat[]; onSeat: (s: Seat) => void;
    /** An alliance raid's party, picked with the seat. */
    pick?: PartyPick | null;
  },
) {
  const { t } = useLang();
  const inlineRef = useRef<HTMLElement>(null);
  const [here, setHere] = useState<string | null>(null);
  const [docked, setDocked] = useState(false);
  const [ended, setEnded] = useState(false);
  const [folded, setFolded] = useState(false);
  const [tabH, setTabH] = useState(0);
  const pin = useRef({ until: 0, moved: false });
  const phase: NavPhase | null = nav[part] ?? null;

  useEffect(() => {
    try { setFolded(window.localStorage.getItem(FOLD_KEY) === "1"); } catch { /* private window */ }
  }, []);
  const fold = (v: boolean) => {
    setFolded(v);
    try { window.localStorage.setItem(FOLD_KEY, v ? "1" : "0"); } catch { /* ignore */ }
  };

  // Docked once the line in the page has gone up under the header.
  useEffect(() => {
    const el = inlineRef.current;
    if (!el) return;
    const head = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--nav-h"), 10) || 64;
    const io = new IntersectionObserver(([e]) => setDocked(!e.isIntersecting && e.boundingClientRect.top < head), { rootMargin: `-${head}px 0px 0px 0px` });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Gone where the phase ends (the way to the next page).
  useEffect(() => {
    setEnded(false);
    const end = document.getElementById("guide-steps-end");
    if (!end) return;
    const io = new IntersectionObserver(([e]) => setEnded(e.isIntersecting || e.boundingClientRect.top < 0));
    io.observe(end);
    return () => io.disconnect();
  }, [part]);

  // Which part of the phase the reader is at: read from where the parts
  // stand, once a frame while the page scrolls. A press holds what was
  // pressed (pin, below) until the reader moves the page themselves.
  const ids = useMemo(() => (phase ? [phase.id, ...phase.mechs.map((m) => m.id)] : []), [phase]);
  const read = useRef<() => void>(() => {});
  useEffect(() => {
    let frame = 0;
    read.current = () => {
      if (Date.now() < pin.current.until) return;
      setHere(ids.length ? lastAbove(ids, window.innerHeight * READING_LINE) : null);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; read.current(); }); };
    // the reader's own hand: after a press, the page is theirs again
    const onHand = () => { pin.current.moved = true; if (Date.now() >= pin.current.until) return; pin.current.until = 0; };
    pin.current.until = 0;
    read.current();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    for (const ev of ["wheel", "touchstart", "keydown"] as const) window.addEventListener(ev, onHand, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      for (const ev of ["wheel", "touchstart", "keydown"] as const) window.removeEventListener(ev, onHand);
    };
  }, [ids]);

  // The phone's tab bar is fixed at the bottom: the dock sits on it.
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>("nav.tabbar");
    if (!bar) return;
    const read = () => setTabH(getComputedStyle(bar).display === "none" ? 0 : bar.getBoundingClientRect().height);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(bar);
    window.addEventListener("resize", read);
    return () => { ro.disconnect(); window.removeEventListener("resize", read); };
  }, []);

  const jump = useCallback((id: string) => {
    // What was pressed is where the reader is, even where the page cannot
    // scroll it up to the line (a short last part). Held while the page
    // scrolls there; a wheel, a touch or a key in the meantime ends the hold
    // at once, and the place is read again from where things stand.
    pin.current = { until: Date.now() + PIN_MS, moved: false };
    setHere(id);
    goTo(id);
    window.setTimeout(() => { if (pin.current.moved) read.current(); }, PIN_MS + 50);
  }, []);

  if (nav.length === 0) return null;
  // In the phase: -1 at its heading, the mechanic's place past it, null above it.
  const mech = !phase || !here ? null : here === phase.id ? -1 : phase.mechs.findIndex((m) => m.id === here);
  const showDock = !!phase && phase.mechs.length > 0 && docked && !ended;

  return (
    <>
      <nav ref={inlineRef} id="guide-parts" aria-label={t("guide.tl.label")}
           className="gtl relative mt-4 scroll-mt-[calc(var(--nav-h)+0.75rem)] overflow-hidden rounded-2xl border border-line-lit bg-surface">
        <Progress nav={nav} part={part} mech={mech} />
        <Parts nav={nav} part={part} slug={slug} onPart={onPart} />
        {phase && phase.mechs.length > 0 && (
          <div className="flex items-center gap-2 border-t border-line px-2.5 pb-2 pt-3">
            <Track phase={phase} mech={mech} onJump={jump} live={!showDock} bare />
          </div>
        )}
      </nav>

      {showDock && phase && createPortal(
        <nav aria-label={t("guide.tl.label")} style={{ bottom: tabH }}
             className="gtl gtl-dock fixed inset-x-0 z-[45] mx-auto w-full max-w-[63.5rem] border-t border-line-lit bg-surface sm:rounded-t-2xl sm:border-x">
          <button type="button" onClick={() => fold(!folded)} aria-expanded={!folded}
                  aria-label={folded ? t("guide.tl.unfold") : t("guide.tl.fold")}
                  className="gtl-handle">
            <span aria-hidden className={`transition-transform duration-200 ${folded ? "" : "rotate-180"}`}>⌃</span>
          </button>
          <Progress nav={nav} part={part} mech={mech} />
          {folded ? (
            <div className="flex min-h-[52px] items-center gap-2.5 px-3 pb-1.5 pt-2">
              <button type="button" onClick={() => fold(false)}
                      className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left">
                <Here phase={phase} mech={mech} slug={slug} />
              </button>
              <SeatButton seat={seat} seats={seats} onSeat={onSeat} pick={pick} slim />
            </div>
          ) : (
            <div className="flex items-center gap-2 px-2.5 pb-2 pt-3">
              <Track phase={phase} mech={mech} onJump={jump} live slug={slug}
                     label={(lab) => <PartMenu nav={nav} part={part} slug={slug} onPart={onPart}>{lab}</PartMenu>} />
              <SeatButton seat={seat} seats={seats} onSeat={onSeat} pick={pick} />
            </div>
          )}
        </nav>,
        document.body,
      )}
    </>
  );
}

/** A thin bar across the top: a piece a phase, as long as it has mechanics, gold as far as the reader has come. */
function Progress({ nav, part, mech }: { nav: NavPhase[]; part: number; mech: number | null }) {
  return (
    <div aria-hidden className="gtl-progress">
      {nav.map((p, i) => {
        const n = Math.max(p.mechs.length, 1);
        const fill = part < 0 || i > part ? 0 : i < part ? 100 : Math.round(((Math.max(mech ?? -1, 0) + (mech === null ? 0 : 0.5)) / n) * 100);
        return <b key={p.id} style={{ flexGrow: n }}><i style={{ width: `${fill}%` }} /></b>;
      })}
    </div>
  );
}

/**
 * Every page of the guide at once, one press to any of them: the overview,
 * then a phase each with whom it is fought against. Wraps, so the last is
 * never off the edge (the owner, 2026-12-14: "ถ้าผมอยากดู Phase สุดท้าย ...
 * โดยไม่ต้องเลื่อนลงไปเอง"). Links, so a page opens in a new tab as well.
 */
function Parts({ nav, part, slug, onPart }: { nav: NavPhase[]; part: number; slug: string; onPart: (part: number) => void }) {
  const { t, lang } = useLang();
  const chip = (i: number, body: ReactNode, title?: string) => {
    const state = i === part ? "on" : "";
    return (
      <a key={i} href={partHref(slug, nav, i)} title={title} aria-current={i === part ? "page" : undefined}
         onClick={(e) => { if (!inPlace(e)) return; e.preventDefault(); onPart(i); }}
         className={`gtl-chip ${state}`}>
        {body}
      </a>
    );
  };
  return (
    <div className="flex flex-wrap gap-1.5 px-2.5 pb-2.5 pt-3.5">
      {chip(-1, <span className="gtl-chip-tag">{t("guide.part.overview")}</span>)}
      {nav.map((p, pi) => {
        const bosses = bossesOf(slug, p);
        return chip(pi, (
          <>
            {bosses.length > 0 && (
              <span aria-hidden className="gtl-chip-boss">
                {bosses.map((b) => <BossSprite key={b.id} boss={b} height={30} />)}
              </span>
            )}
            <span className="gtl-chip-tag">{phaseLabel(p, lang) || t("guide.part.fight")}</span>
          </>
        ), p.tag ? `${p.tag} ${inLang(lang, p.name, p.name_en)}` : undefined);
      })}
    </div>
  );
}

/** The docked line's phase label opens the list of the guide's pages above it; the dock stays its height. */
function PartMenu(
  { nav, part, slug, onPart, children }:
  { nav: NavPhase[]; part: number; slug: string; onPart: (part: number) => void; children: ReactElement },
) {
  const { t, lang } = useLang();
  const [open, setOpen] = useState(false);
  const go = (i: number) => { setOpen(false); onPart(i); };
  const row = (i: number, on: boolean, body: ReactNode) => (
    <li key={i}>
      <button type="button" aria-current={on ? "page" : undefined} onClick={() => go(i)}
              className={`flex min-h-11 w-full items-center gap-2 rounded-lg px-1.5 py-1 text-left transition-colors hover:bg-card ${on ? "bg-card ring-1 ring-gold/60" : ""}`}>
        {body}
      </button>
    </li>
  );
  return (
    <Popover open={open} onOpenChange={setOpen} side="top" align="start" trigger={children}>
      <div className="mb-1.5 px-1 text-ui text-muted">{t("guide.part.pages")}</div>
      <ul className="-mx-1 grid max-h-[min(60vh,26rem)] gap-0.5 overflow-y-auto">
        {row(-1, part < 0, (
          <span className="min-w-0 flex-1 truncate pl-1 text-read text-ink">{t("guide.part.overview")}</span>
        ))}
        {nav.map((p, pi) => {
          const on = pi === part;
          const bosses = bossesOf(slug, p);
          return row(pi, on, (
            <>
              <span aria-hidden className={`flex h-8 w-11 shrink-0 items-end justify-center ${bosses.length ? "boss-stage" : ""}`}>
                {bosses.map((b) => <BossSprite key={b.id} boss={b} height={28} />)}
              </span>
              {p.tag && (
                <span className={`shrink-0 rounded-md px-1.5 py-0.5 font-data text-meta font-bold leading-tight ${on ? "bg-gold text-bg" : "bg-surface text-gold ring-1 ring-line"}`}>{p.tag}</span>
              )}
              <span className="min-w-0 flex-1 truncate text-read text-ink">{inLang(lang, p.name, p.name_en) || t("guide.part.fight")}</span>
              <span className="shrink-0 font-data text-label text-muted">{p.mechs.length}</span>
            </>
          ));
        })}
      </ul>
    </Popover>
  );
}

/** A phase's mechanics, to scroll sideways; where the reader is kept in view. */
function Track(
  { phase, mech, onJump, live, slug, label, bare = false }:
  {
    phase: NavPhase; mech: number | null; onJump: (id: string) => void; live: boolean;
    /** Given where the phase row is not above it (docked): the boss beside the label. */
    slug?: string;
    /** Wraps the phase label: docked, it opens the list of pages. */
    label?: (lab: ReactElement) => ReactNode;
    /** No label at all: in the page, right under the row whose chip already names the phase. */
    bare?: boolean;
  },
) {
  const { t, lang } = useLang();
  const ref = useRef<HTMLDivElement>(null);
  const curId = mech === null ? null : mech < 0 ? phase.id : phase.mechs[mech]?.id ?? null;

  // The current mechanic a little left of the middle.
  useEffect(() => {
    const sc = ref.current;
    if (!sc || !live) return;
    const node = mech !== null && mech >= 0 ? sc.querySelector<HTMLElement>(`[data-node="${phase.mechs[mech]?.id}"]`) : null;
    const left = node ? Math.max(0, node.offsetLeft - sc.offsetLeft - sc.clientWidth * 0.42) : 0;
    sc.scrollTo({ left, behavior: still() ? "auto" : "smooth" });
  }, [mech, phase, live]);

  const bosses = slug ? bossesOf(slug, phase) : [];
  const text = phaseLabel(phase, lang) || t("guide.part.fight");
  const lab = (
    <button type="button" onClick={label ? undefined : () => onJump(phase.id)} className={`gtl-lab ${mech !== null ? "on" : ""}`}
            aria-current={curId === phase.id ? "location" : undefined}
            aria-label={label ? t("guide.part.pick", { phase: text }) : undefined}>
      {bosses.length > 0 && (
        <span className="gtl-boss">
          {bosses.map((b) => <BossSprite key={b.id} boss={b} height={40} />)}
        </span>
      )}
      <span className="gtl-tag">{text}{label && <span aria-hidden className="gtl-caret">▾</span>}</span>
    </button>
  );
  return (
    <div ref={ref} className="gtl-scroll flex min-w-0 flex-1 overflow-x-auto">
      {bare ? null : label ? label(lab) : lab}
      {phase.mechs.map((m, mi) => {
        const k = mech === null ? "" : mi < mech ? "past" : mi === mech ? "cur" : "";
        return (
          <button key={m.id} type="button" data-node={m.id} onClick={() => onJump(m.id)}
                  aria-current={k === "cur" ? "location" : undefined}
                  className={`gtl-node ${k}`}>
            <i aria-hidden />
            <span>{inLang(lang, m.name, m.name_en)}</span>
          </button>
        );
      })}
    </div>
  );
}

/** The folded dock's one line: the phase and the mechanic the reader is at. */
function Here({ phase, mech, slug }: { phase: NavPhase; mech: number | null; slug: string }) {
  const { t, lang } = useLang();
  const m = mech !== null && mech >= 0 ? phase.mechs[mech] : null;
  const boss = bossesOf(slug, phase)[0];
  return (
    <>
      {boss && <span className="boss-stage shrink-0"><BossSprite boss={boss} height={34} /></span>}
      <span className="shrink-0 rounded-md bg-gold px-1.5 py-0.5 font-data text-meta font-bold leading-tight text-bg">{phaseLabel(phase, lang) || t("guide.part.fight")}</span>
      <span className="min-w-0 truncate text-read text-ink">
        {m ? `${m.n} ${inLang(lang, m.name, m.name_en)}` : phase.tag ? inLang(lang, phase.name, phase.name_en) : t("guide.tl.start")}
      </span>
    </>
  );
}

/** The reader's seat, one press from anywhere in the guide; the eight to choose from open above it. */
function SeatButton(
  { seat, seats, onSeat, pick, slim = false }:
  { seat: Seat; seats: readonly Seat[]; onSeat: (s: Seat) => void; pick: PartyPick | null; slim?: boolean },
) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const c = seatColor(seat);
  const face: ReactNode = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={seatIcon(seat)} alt="" width={20} height={20} className="size-5 rounded-[5px]" />
      <span className="font-data text-label font-bold leading-none">{pick ? `${pick.party}·${seat}` : seat}</span>
    </>
  );
  return (
    <Popover open={open} onOpenChange={setOpen} side="top" align="end"
             trigger={
               <button type="button" aria-label={t("guide.tl.seat", { seat: pick ? `${pick.party}·${seat}` : seat })}
                       className={`flex flex-none items-center justify-center rounded-xl border text-ink transition-colors ${slim ? "min-h-11 gap-1.5 px-2.5" : "size-12 flex-col gap-0.5"}`}
                       style={{ borderColor: c, backgroundColor: `${c}2e` }}>
                 {face}
               </button>
             }>
      <div className="mb-2 px-0.5 text-ui text-muted">{t("guide.tl.seatAs")}</div>
      {/* The party first, and the chooser stays open for the seat. */}
      {pick && <PartyRow party={pick.party} parties={pick.parties} onParty={pick.onParty} className="mb-1.5" />}
      <SeatGrid seat={seat} seats={seats} onSeat={(s) => { onSeat(s); setOpen(false); }} cols={4} />
    </Popover>
  );
}
