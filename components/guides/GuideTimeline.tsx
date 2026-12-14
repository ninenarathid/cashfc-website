"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useLang } from "@/lib/i18n";
import { Popover } from "@/components/ui/Popover";
import BossSprite from "@/components/guides/BossSprite";
import { SeatGrid } from "@/components/guides/SeatBar";
import { bossesOf } from "@/lib/guides/bosses";
import { phaseLabel, placeOf, type NavPhase } from "@/lib/guides/navigation";
import { inLang, seatColor, seatIcon, type Seat } from "@/lib/guides";

const FOLD_KEY = "cashfc_guide_timeline_folded";
/** Where on the screen "here" is, of its height: the last part whose top has passed it is the current one. */
const READING_LINE = 0.3;
/** How long a press holds what was pressed as current while the page scrolls there. */
const PIN_MS = 1000;

/**
 * The last of the ids (in page order, so their tops rise down the list) whose
 * top is above `line`: a binary search, a handful of reads however long the
 * fight. Null above the first.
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

/**
 * The fight as a line of its phases and mechanics (the owner, 2026-12-14:
 * "โชว์เป็น timeline สวยๆไปเลย กดแล้วจะไปส่วนนั้นๆ แถม lock กับหน้าจอด้านล่างเมื่อ
 * เลื่อนด้วย สามารถพับเก็บได้"), after a member asked for a table of contents.
 *
 * In the page under the title; once that has scrolled away it docks to the
 * bottom of the screen (above the phone's tab bar), lights where the reader
 * is, and folds to one slim line. It goes away again where the fight ends, so
 * the rewards and the talk below have the whole screen. The seat travels with
 * it, as the bar at the top no longer does.
 */
export default function GuideTimeline(
  { nav, slug, seat, seats, onSeat }:
  { nav: NavPhase[]; slug: string; seat: Seat; seats: readonly Seat[]; onSeat: (s: Seat) => void },
) {
  const { t } = useLang();
  const inlineRef = useRef<HTMLElement>(null);
  const [here, setHere] = useState<string | null>(null);
  const [docked, setDocked] = useState(false);
  const [ended, setEnded] = useState(false);
  const [folded, setFolded] = useState(false);
  const [tabH, setTabH] = useState(0);
  const pin = useRef({ until: 0, moved: false });

  useEffect(() => {
    try { setFolded(window.localStorage.getItem(FOLD_KEY) === "1"); } catch { /* private window */ }
  }, []);
  const fold = (v: boolean) => {
    setFolded(v);
    try { window.localStorage.setItem(FOLD_KEY, v ? "1" : "0"); } catch { /* ignore */ }
  };

  // Docked once the timeline in the page has gone up under the header.
  useEffect(() => {
    const el = inlineRef.current;
    if (!el) return;
    const head = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--nav-h"), 10) || 64;
    const io = new IntersectionObserver(([e]) => setDocked(!e.isIntersecting && e.boundingClientRect.top < head), { rootMargin: `-${head}px 0px 0px 0px` });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Gone where the fight ends (the rewards, the talk).
  useEffect(() => {
    const end = document.getElementById("guide-steps-end");
    if (!end) return;
    const io = new IntersectionObserver(([e]) => setEnded(e.isIntersecting || e.boundingClientRect.top < 0));
    io.observe(end);
    return () => io.disconnect();
  }, [nav]);

  // Which part the reader is at: read from where the parts stand, once a
  // frame while the page scrolls. A press holds what was pressed (pin, below)
  // until the reader moves the page themselves.
  const ids = useMemo(() => nav.flatMap((p) => [p.id, ...p.mechs.map((m) => m.id)]), [nav]);
  const read = useRef<() => void>(() => {});
  useEffect(() => {
    let frame = 0;
    read.current = () => {
      if (Date.now() < pin.current.until) return;
      setHere(lastAbove(ids, window.innerHeight * READING_LINE));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; read.current(); }); };
    // the reader's own hand: after a press, the page is theirs again
    const onHand = () => { pin.current.moved = true; if (Date.now() >= pin.current.until) return; pin.current.until = 0; };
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

  if (nav.length === 0 || nav.every((p) => p.mechs.length === 0)) return null;
  const at = placeOf(nav, here);
  const showDock = docked && !ended;

  return (
    <>
      <nav ref={inlineRef} aria-label={t("guide.tl.label")}
           className="gtl relative mt-4 overflow-hidden rounded-2xl border border-line-lit bg-surface">
        <Progress nav={nav} at={at} />
        <div className="flex items-center gap-2 px-2.5 pb-2 pt-3">
          <Track nav={nav} slug={slug} at={at} onJump={jump} live={!showDock} />
        </div>
      </nav>

      {showDock && createPortal(
        <nav aria-label={t("guide.tl.label")} style={{ bottom: tabH }}
             className="gtl gtl-dock fixed inset-x-0 z-[45] mx-auto w-full max-w-[63.5rem] border-t border-line-lit bg-surface sm:rounded-t-2xl sm:border-x">
          <button type="button" onClick={() => fold(!folded)} aria-expanded={!folded}
                  aria-label={folded ? t("guide.tl.unfold") : t("guide.tl.fold")}
                  className="gtl-handle">
            <span aria-hidden className={`transition-transform duration-200 ${folded ? "" : "rotate-180"}`}>⌃</span>
          </button>
          <Progress nav={nav} at={at} />
          {folded ? (
            <div className="flex min-h-[52px] items-center gap-2.5 px-3 pb-1.5 pt-2">
              <button type="button" onClick={() => fold(false)}
                      className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left">
                <Here nav={nav} at={at} slug={slug} />
              </button>
              <SeatButton seat={seat} seats={seats} onSeat={onSeat} slim />
            </div>
          ) : (
            <div className="flex items-center gap-2 px-2.5 pb-2 pt-3">
              <Track nav={nav} slug={slug} at={at} onJump={jump} live />
              <SeatButton seat={seat} seats={seats} onSeat={onSeat} />
            </div>
          )}
        </nav>,
        document.body,
      )}
    </>
  );
}

/** A thin bar across the top: a piece a phase, as long as it has mechanics, gold as far as the reader has come. */
function Progress({ nav, at }: { nav: NavPhase[]; at: ReturnType<typeof placeOf> }) {
  return (
    <div aria-hidden className="gtl-progress">
      {nav.map((p, i) => {
        const n = Math.max(p.mechs.length, 1);
        const fill = !at || i > at.phase ? 0 : i < at.phase ? 100 : Math.round(((Math.max(at.mech, 0) + 0.5) / n) * 100);
        return <b key={p.id} style={{ flexGrow: n }}><i style={{ width: `${fill}%` }} /></b>;
      })}
    </div>
  );
}

/** The phases and their mechanics, to scroll sideways; where the reader is kept in view. */
function Track(
  { nav, slug, at, onJump, live }:
  { nav: NavPhase[]; slug: string; at: ReturnType<typeof placeOf>; onJump: (id: string) => void; live: boolean },
) {
  const { lang } = useLang();
  const ref = useRef<HTMLDivElement>(null);
  const curId = at ? (at.mech >= 0 ? nav[at.phase].mechs[at.mech].id : nav[at.phase].id) : null;

  // The current mechanic a little left of the middle, but never so far that
  // the end of the phase before shows beside the phase's own label.
  useEffect(() => {
    const sc = ref.current;
    if (!sc || !live) return;
    if (!at) { sc.scrollTo({ left: 0 }); return; }
    const grp = sc.querySelector<HTMLElement>(`[data-phase="${nav[at.phase].id}"]`);
    const node = curId ? sc.querySelector<HTMLElement>(`[data-node="${curId}"]`) : null;
    if (!grp) return;
    const left = Math.max(grp.offsetLeft - sc.offsetLeft, node ? node.offsetLeft - sc.offsetLeft - sc.clientWidth * 0.42 : 0);
    sc.scrollTo({ left, behavior: still() ? "auto" : "smooth" });
  }, [at, curId, nav, live]);

  return (
    <div ref={ref} className="gtl-scroll flex min-w-0 flex-1 overflow-x-auto">
      {nav.map((p, pi) => {
        const state = !at ? "" : pi < at.phase ? "done" : pi === at.phase ? "on" : "";
        const bosses = bossesOf(slug, p.num);
        return (
          <div key={p.id} data-phase={p.id} className="flex flex-none">
            <button type="button" onClick={() => onJump(p.id)} className={`gtl-lab ${state}`}
                    aria-current={curId === p.id ? "location" : undefined}
                    title={p.tag ? `${p.tag} ${inLang(lang, p.name, p.name_en)}` : undefined}>
              {bosses.length > 0 && (
                <span className="gtl-boss">
                  {bosses.map((b, i) => <BossSprite key={b.id} boss={b} height={40} />)}
                </span>
              )}
              <span className="gtl-tag">{phaseLabel(p, lang)}</span>
            </button>
            {p.mechs.map((m, mi) => {
              const k = !at ? "" : pi < at.phase || (pi === at.phase && mi < at.mech) ? "past" : pi === at.phase && mi === at.mech ? "cur" : "";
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
      })}
    </div>
  );
}

/** The folded dock's one line: the phase and the mechanic the reader is at. */
function Here({ nav, at, slug }: { nav: NavPhase[]; at: ReturnType<typeof placeOf>; slug: string }) {
  const { t, lang } = useLang();
  const p = nav[at?.phase ?? 0];
  const m = at && at.mech >= 0 ? p.mechs[at.mech] : null;
  const boss = bossesOf(slug, p.num)[0];
  return (
    <>
      {boss && <span className="boss-stage shrink-0"><BossSprite boss={boss} height={34} /></span>}
      <span className="shrink-0 rounded-md bg-gold px-1.5 py-0.5 font-data text-meta font-bold leading-tight text-bg">{phaseLabel(p, lang)}</span>
      <span className="min-w-0 truncate text-read text-ink">
        {m ? `${m.n} ${inLang(lang, m.name, m.name_en)}` : p.tag ? inLang(lang, p.name, p.name_en) : t("guide.tl.start")}
      </span>
    </>
  );
}

/** The reader's seat, one press from anywhere in the guide; the eight to choose from open above it. */
function SeatButton(
  { seat, seats, onSeat, slim = false }:
  { seat: Seat; seats: readonly Seat[]; onSeat: (s: Seat) => void; slim?: boolean },
) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const c = seatColor(seat);
  const face: ReactNode = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={seatIcon(seat)} alt="" width={20} height={20} className="size-5 rounded-[5px]" />
      <span className="font-data text-label font-bold leading-none">{seat}</span>
    </>
  );
  return (
    <Popover open={open} onOpenChange={setOpen} side="top" align="end"
             trigger={
               <button type="button" aria-label={t("guide.tl.seat", { seat })}
                       className={`flex flex-none items-center justify-center rounded-xl border text-ink transition-colors ${slim ? "min-h-11 gap-1.5 px-2.5" : "size-12 flex-col gap-0.5"}`}
                       style={{ borderColor: c, backgroundColor: `${c}2e` }}>
                 {face}
               </button>
             }>
      <div className="mb-2 px-0.5 text-ui text-muted">{t("guide.tl.seatAs")}</div>
      <SeatGrid seat={seat} seats={seats} onSeat={(s) => { onSeat(s); setOpen(false); }} cols={4} />
    </Popover>
  );
}
