"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { hasExtremePlan, hasRaidPlan } from "@/lib/guides/extreme";
import { defaultOverdraught, readerStep } from "@/lib/guides/extremeCues";
import { raidStep } from "@/lib/guides/raidCues";
import GuideTell, { referenceMedia } from "./GuideTell";
import MovementPlan from "./MovementPlan";
import NumberDiagram from "./NumberDiagram";
import { NUMBERS, hasNumberMap, numberedPlan } from "@/lib/guides/numberMovement";
import { exampleFor, type Example } from "@/lib/guides/movement";
import { useLang } from "@/lib/i18n";
import { inLang, plansOf, seatColor, stepsUnder, type Block, type Seat, type StepRow } from "@/lib/guides";
import ImageLightbox from "@/components/ui/ImageLightbox";
import NavArrow from "@/components/ui/NavArrow";
import Tabs from "@/components/ui/Tabs";
import { toast } from "@/components/ui/Toast";
import FocusPicture from "./FocusPicture";
import RoleText from "./RoleText";
import styles from "./GuideReader.module.css";

const progressKey = (guideId: number) => `cashfc_guide_step_${guideId}`;
const ExtremePlan = dynamic(() => import("./ExtremePlan"), { ssr: false });

/** Save deliberate step selections, never a scroll past a section. */
export function readingPoint(guideId: number): { anchor: string; id: number } | null {
  try {
    const saved = JSON.parse(localStorage.getItem(progressKey(guideId)) ?? "null");
    if (typeof saved?.anchor === "string" && Number.isSafeInteger(saved.id)) return saved;
  } catch { /* private window */ }
  return null;
}

/** A link to this mechanic, for the party's chat ("read #akh-morn before tonight"). */
function CopyLink({ id }: { id: string }) {
  const { t } = useLang();
  const copy = async () => {
    const url = `${window.location.origin}${window.location.pathname}${window.location.search}#${id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast({ text: t("guide.tl.copied") });
    } catch {
      toast({ text: t("guide.tl.copyFail") });
    }
    try { window.history.replaceState(null, "", `#${id}`); } catch { /* sandboxed frame */ }
  };
  return (
    <button type="button" onClick={copy} aria-label={t("guide.tl.copy")} title={t("guide.tl.copy")}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:border-accent hover:text-accent">
      <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
        <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
      </svg>
    </button>
  );
}


/** One step and its diagram together, or the whole sequence for comparison. */
export default function GuideMechanic(
  { slug, block, guideSteps, seat, n, onOpen, plan, onPlan, anchor }:
  { slug: string; block: Block; guideSteps: StepRow[]; seat: Seat; n: number; onOpen: (id: number) => void; plan: string | null; onPlan: (plan: string) => void; anchor?: string },
) {
  const { t, lang } = useLang();
  const first = block.steps[0];
  const title = block.mech ? inLang(lang, block.mech, first.mech_en) : inLang(lang, first.name, first.name_en);
  const plans = plansOf(block.steps);
  const pick = plans.find(p => p.plan === plan)?.plan ?? plans[0]?.plan;
  const [all, setAll] = useState(false);
  const [number, setNumber] = useState(1);
  const demo = exampleFor(slug, anchor, block.steps);
  const multiple = stepsUnder(block.steps, pick ?? null).length > 1;
  const sequence = (steps: StepRow[]) => (
    <Sequence steps={steps} seat={seat} anchor={anchor} named={!!block.mech} slug={slug} number={number} onNumber={setNumber}
              all={all} onSingle={() => setAll(false)} guideSteps={guideSteps} onOpen={onOpen} example={demo} mechanic={title} />
  );
  return (
    <section id={anchor} className={styles.mechanic}>
      <div className={styles.mechHead}>
        <h3 data-long={multiple && title.length > 28 ? "" : undefined}><span>{n}</span>{title}</h3>
        {multiple && (
          <button type="button" aria-pressed={all} onClick={() => setAll(!all)}>
            {t(all ? "guide.singleStep" : "guide.allSteps")}
          </button>
        )}
        {anchor && <CopyLink id={anchor} />}
      </div>
      {plans.length ? (
        <div className={styles.plans}>
          <p>{t("guide.plans")}</p>
          <Tabs value={pick} onValueChange={onPlan}
                tabs={plans.map(p => ({
                  key: p.plan,
                  label: inLang(lang, p.plan, p.plan_en),
                  body: sequence(stepsUnder(block.steps, p.plan)),
                }))} />
        </div>
      ) : sequence(block.steps)}
    </section>
  );
}

function Sequence({ steps, guideSteps, seat, anchor, all, onSingle, named, onOpen, example, mechanic, slug, number, onNumber }: {
  guideSteps: StepRow[]; onSingle: () => void;
  slug: string; number: number; onNumber: (n: number) => void;
  example: Example | null; mechanic: string;
  steps: StepRow[]; seat: Seat; anchor?: string; all: boolean; named: boolean; onOpen: (id: number) => void;
}) {
  const { t, lang } = useLang();
  const [at, setAt] = useState(() => {
    if (!anchor || window.location.hash !== `#${anchor}`) return 0;
    const point = readingPoint(steps[0].guide_id);
    return point?.anchor === anchor ? Math.max(0, steps.findIndex(s => s.id === point.id)) : 0;
  });
  const numbers = numberedPlan(slug, anchor, steps);
  const extreme = hasExtremePlan(slug, steps[0]);
  const sharedPattern = extreme ? defaultOverdraught(slug, steps[0].sort) : undefined;
  const [pattern, setPattern] = useState(sharedPattern);
  const [page, setPage] = useState(0);
  const [still, setStill] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [red, setRed] = useState(at === 3);
  const [reverse, setReverse] = useState(at === 1);
  const box = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const index = Math.min(at, steps.length - 1);
  const pages = extreme
    ? steps.map(step => readerStep(slug, step, guideSteps, all ? sharedPattern : pattern))
    : steps.map(step => raidStep(slug, step, guideSteps));
  const current = pages[index];
  const cyclonic = example === "cyclonic-break";
  const raw = example === "raw-steel-trophy-raw-steel";
  const chase = numbers === "chase";
  const options = steps.map((_, i) => i).filter(i => {
    if (all) return true;
    if (cyclonic) return i !== (red ? 2 : 3);
    // The original step-by-step prose only describes the clockwise example.
    if (chase) return reverse ? i === 1 || i === 7 : i !== 1;
    return true;
  });
  const pos = options.indexOf(index);
  const next = pages[options[pos + 1]];
  const many = steps.length > 1;
  const label = (i: number) => t("guide.step", { n: options.indexOf(i) + 1, total: options.length });
  const title = (step: StepRow) => inLang(lang, step.name, step.name_en);

  function select(i: number, branch?: number) {
    if (!steps[i] || (i === index && branch === undefined)) return;
    if (branch !== undefined) {
      if (all) onSingle();
      setPattern(branch);
    } else {
      // Manual navigation starts at the chosen page. A pattern change keeps
      // the live player (including zoom, pause and speed) mounted.
      setPage(p => p + 1);
      if (sharedPattern === undefined) setPattern(undefined);
    }
    setAt(i);
    if (example === "cyclonic-break" && (i === 2 || i === 3)) setRed(i === 3);
    if (anchor) {
      try {
        localStorage.setItem(progressKey(current.guide_id), JSON.stringify({ anchor, id: steps[i].id }));
      } catch { /* can still read without storage */ }
    }
    // After a long explanation, bring the new diagram back into view.
    const el = box.current;
    if (branch === undefined && el && el.getBoundingClientRect().top < parseFloat(getComputedStyle(el).scrollMarginTop)) {
      el.scrollIntoView({ block: "start" });
    }
  }

  function card(step: StepRow, i: number) {
    const animated = !still || !step.picture;
    const numbered = numbers && hasNumberMap(numbers, i);
    const replay = (extreme || hasRaidPlan(slug, steps[0], steps[i])) && (!all || !i);
    return (
      <StepCard key={replay && animated ? `replay-${page}` : step.id} step={step} seat={seat} onOpen={onOpen} fire={cyclonic && red}
                keepInstruction={replay}
                onAnimate={(example || numbered || replay) && !animated ? () => setStill(false) : undefined}
                plan={replay && animated ? (
                  <ExtremePlan slug={slug} steps={steps} index={i} seat={seat}
                               pattern={all ? sharedPattern : pattern}
                               onStep={select}
                               onStill={step.picture ? () => setStill(true) : undefined} />
                ) : numbers && numbered && animated ? (
                  <>
                    <div className={styles.numberPrompt}>{inLang(lang, "เลือกเลขของคุณ", "Choose your number")}</div>
                    <div className={styles.numbers} role="group" aria-label={inLang(lang, "เลขของคุณ", "Your number")}>
                      {NUMBERS.map(n => (
                        <button type="button" key={n} onClick={() => onNumber(n)} aria-pressed={number === n}>{n}</button>
                      ))}
                    </div>
                    <NumberDiagram plan={chase && (i === 1 || (i === 7 && reverse)) ? "reverse" : numbers} index={i} number={number}
                                   onStill={step.picture ? () => setStill(true) : undefined} />
                  </>
                ) : example && animated ? (
                  <MovementPlan key={String(red)} example={example} title={mechanic} steps={steps} index={i} red={red}
                                seat={seat} onStill={step.picture ? () => setStill(true) : undefined} />
                ) : null} />
    );
  }

  if (many && all) return (
    <ol className={styles.compare}>
      {pages.map((s, i) => (
        <li key={s.id}>
          <h4><span>{label(i)}</span> {title(s)}</h4>
          {card(s, i)}
        </li>
      ))}
    </ol>
  );

  return (
    <div ref={box} className={styles.sequence}
         onTouchStart={e => {
           const finger = e.touches[0];
           touch.current = many && e.touches.length === 1 ? { x: finger.clientX, y: finger.clientY } : null;
         }}
         onTouchEnd={e => {
           const start = touch.current;
           touch.current = null;
           if (!start) return;
           const dx = e.changedTouches[0].clientX - start.x;
           const dy = e.changedTouches[0].clientY - start.y;
           if (Math.abs(dx) > 55 && Math.abs(dx) > 1.6 * Math.abs(dy)) select(options[pos + (dx < 0 ? 1 : -1)]);
         }}>
      {(cyclonic || raw || chase) && (
        <Conditions kind={cyclonic ? "dragon" : raw ? "weapon" : "arm"}
                    alternate={cyclonic ? red : chase ? reverse : index === 1}
                    onChange={alt => {
                      if (cyclonic) {
                        setRed(alt);
                        if (index === 2 || index === 3) select(alt ? 3 : 2);
                      } else {
                        if (chase) setReverse(alt);
                        select(alt ? 1 : 0);
                      }
                    }} />
      )}
      {many && !raw ? (
        <div className={styles.stepNav}>
          <button type="button" aria-label={t("guide.prevStep")} onClick={() => select(options[pos - 1])} disabled={!pos}>
            <NavArrow back size={24} />
          </button>
          <label>
            <span aria-live="polite"><b>{label(index)}</b> {title(current)}</span>
            <select aria-label={label(index)} value={index} onChange={e => select(Number(e.target.value))}>
              {options.map((i, k) => <option key={steps[i].id} value={i}>{k + 1}. {title(pages[i])}</option>)}
            </select>
          </label>
          <button type="button" aria-label={t("guide.nextStep")} onClick={() => select(options[pos + 1])} disabled={!next}>
            <NavArrow size={24} />
          </button>
        </div>
      ) : named && !raw && <h4>{title(current)}</h4>}
      {card(current, index)}
      {next && !raw && (
        <button type="button" className={styles.nextStep} onClick={() => select(options[pos + 1])}>
          <b>{t("guide.nextStep")}</b> <span>{title(next)}</span><NavArrow stem size={20} />
        </button>
      )}
    </div>
  );
}

function Conditions({ kind, alternate, onChange }: {
  kind: "dragon" | "weapon" | "arm"; alternate: boolean; onChange: (v: boolean) => void;
}) {
  const { lang } = useLang();
  const say = (th: string, en: string) => inLang(lang, th, en);
  const [name, first, second] = {
    dragon: [say("สีมังกร", "Dragon"), say("สายฟ้า · แยก", "Lightning · Spread"), say("ไฟ · จับคู่", "Fire · Pairs")],
    weapon: [say("อาวุธ", "Weapon"), say("ขวาน · Axe", "Axe"), say("เคียว · Scythe", "Scythe")],
    arm: [say("ง้างมือ", "Raised arm"), say("ซ้าย · ตามเข็ม", "Left · Clockwise"), say("ขวา · ทวนเข็ม", "Right · Counterclockwise")],
  }[kind];
  return (
    <div className={styles.conditions} role="group" aria-label={name} data-kind={kind}>
      <span>{name}</span>
      {[first, second].map((label, i) => (
        <button key={label} type="button" aria-pressed={alternate === !!i} onClick={() => onChange(!!i)}>
          {kind === "dragon" && <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d={i ? "M13 1c1 5-5 7-4 12-2-1-3-3-3-5-6 8-1 15 6 15 6 0 10-5 8-11-1-3-3-7-7-11Z" : "M14 1 3 14h7l-1 9 12-14h-8Z"} />
          </svg>}
          {label}
        </button>
      ))}
    </div>
  );
}

function StepCard({ step, seat, onOpen, plan, onAnimate, fire, keepInstruction }: {
  keepInstruction?: boolean;
  fire: boolean;
  plan: React.ReactNode; onAnimate?: () => void;
  step: StepRow; seat: Seat; onOpen: (id: number) => void;
}) {
  const { t, lang } = useLang();
  // The ring can be switched off to see the picture as it is (the owner,
  // 2026-11-25), per picture, and only on a picture that has one.
  const [ringOff, setRingOff] = useState(false);
  const [openRef, setOpenRef] = useState<{ index: number; src?: string } | null>(null);
  const spot = step.spots[seat];
  const points = spot?.at ?? [];
  const color = seatColor(seat);
  const name = inLang(lang, step.name, step.name_en);
  const note = inLang(lang, step.note, step.note_en);
  const say = inLang(lang, spot?.say, spot?.say_en);
  const media = step.refs.map(r => referenceMedia(r, fire));
  const refUrls = media.map((m,i) => (openRef?.index === i && openRef.src) || m.gif || m.original);

  return (
    <article className={styles.step} data-diagram={plan || step.picture ? "" : undefined}>
      {say && (!plan || keepInstruction) && (
        <p className={styles.instruction} style={{ borderColor: color }}>
          <b style={{ backgroundColor: color }}>{seat}</b>
          <span>{say}</span>
        </p>
      )}

      {/* A tap on the picture opens it large (PictureViewer), still lit on
          your spot, with the whole picture one more tap away. Nothing sits on
          the picture (the owner, 2026-11-26: "เอา ปิดวง กับ ดูภาพใหญ่ ออกจาก
          ภาพเลยดีกว่ามันบังภาพ"), and no enlarge button at all: the picture is
          that button ("click ที่ภาพ มันเป็นการดูภาพใหญ่อยู่แล้ว ... เอาออกได้").
          The ring switch is under it, on a picture that has a ring. */}
      {plan ? <div className={styles.diagram}>{plan}</div> : step.picture && (
        <div className={styles.diagram}>
          <button type="button" onClick={() => onOpen(step.id)} aria-label={t("guide.enlarge")}
                  className="block w-full cursor-zoom-in rounded-lg text-left">
            <FocusPicture picture={step.picture} w={step.pic_w} h={step.pic_h} points={points}
                          ring={step.ring} color={color} focus={!ringOff} alt={name} />
          </button>
          {onAnimate && (
            <button type="button" onClick={onAnimate}
                    className="mt-1.5 mr-2 inline-flex min-h-11 items-center rounded-full border border-line px-3 text-ui font-semibold text-gold">
              {inLang(lang, "แผนเคลื่อนไหว", "Animated plan")}
            </button>
          )}
          {points.length > 0 && (
            <button type="button" onClick={() => setRingOff((v) => !v)} aria-pressed={!ringOff}
                    className="mt-1.5 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line px-3 text-ui text-ink/90 transition-colors hover:border-accent">
              <span aria-hidden className="inline-block size-2.5 rounded-full border-2"
                    style={{ borderColor: color, backgroundColor: ringOff ? "transparent" : color }} />
              {ringOff ? t("guide.ringOn") : t("guide.ringOff")}
            </button>
          )}
        </div>
      )}

      {(note || step.refs.length > 0) && <div className={styles.explanation}>
        {note && <p className={styles.prose}><RoleText text={note} seat={seat} /></p>}

        {/* What to watch for in the game: the boss's pose, an object at the
            edge. The card's full width and the picture's own shape, nothing
            cropped (the owner, 2026-11-25: "ช่วยแสดงภาพให้ใหญ่กว่านี้ ให้คนที่
            อ่านไม่ต้องกดดูภาพใหญ่ก็รู้เรื่อง"); a tap still opens it large. */}
        {step.refs.length > 0 && (
          <div className="mt-3 px-0.5">
            <div className="mb-1.5 text-ui font-semibold text-muted">{t("guide.watch")}</div>
            <div className="flex flex-col gap-3">
              {step.refs.map((r, i) => (
                <GuideTell key={media[i].gif ?? r.path} item={r} media={media[i]}
                           position={step.refs.length > 1 ? `${i + 1}/${step.refs.length}` : undefined}
                           onOpen={src => setOpenRef({ index: i, src })} />
              ))}
            </div>
          </div>
        )}
      </div>}
      {openRef !== null && refUrls.length > 0 && (
        <ImageLightbox images={refUrls} at={Math.min(openRef.index, refUrls.length - 1)}
                       credit={refUrls[openRef.index] === media[openRef.index]?.original ? step.refs[openRef.index] : media[openRef.index]}
                       onMove={index => setOpenRef({ index })} onClose={() => setOpenRef(null)} />
      )}
    </article>
  );
}
