"use client";

import { useRef, useState } from "react";
import { useLang } from "@/lib/i18n";
import { inLang, pictureUrl, plansOf, seatColor, stepsUnder, type Block, type Seat, type StepRow } from "@/lib/guides";
import ImageLightbox from "@/components/ui/ImageLightbox";
import NavArrow from "@/components/ui/NavArrow";
import Tabs from "@/components/ui/Tabs";
import { toast } from "@/components/ui/Toast";
import FocusPicture from "./FocusPicture";
import RoleText from "./RoleText";
import styles from "./GuideReader.module.css";

const progressKey = (guideId: number) => `cashfc_guide_step_${guideId}`;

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
  { block, seat, n, onOpen, plan, onPlan, anchor }:
  { block: Block; seat: Seat; n: number; onOpen: (id: number) => void; plan: string | null; onPlan: (plan: string) => void; anchor?: string },
) {
  const { t, lang } = useLang();
  const first = block.steps[0];
  const title = block.mech ? inLang(lang, block.mech, first.mech_en) : inLang(lang, first.name, first.name_en);
  const plans = plansOf(block.steps);
  const pick = plans.find(p => p.plan === plan)?.plan ?? plans[0]?.plan;
  const [all, setAll] = useState(false);
  const multiple = stepsUnder(block.steps, pick ?? null).length > 1;
  const sequence = (steps: StepRow[]) => (
    <Sequence steps={steps} seat={seat} anchor={anchor} named={!!block.mech}
              all={all} onOpen={onOpen} />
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

function Sequence({ steps, seat, anchor, all, named, onOpen }: {
  steps: StepRow[]; seat: Seat; anchor?: string; all: boolean; named: boolean; onOpen: (id: number) => void;
}) {
  const { t, lang } = useLang();
  const [at, setAt] = useState(() => {
    if (!anchor || window.location.hash !== `#${anchor}`) return 0;
    const point = readingPoint(steps[0].guide_id);
    return point?.anchor === anchor ? Math.max(0, steps.findIndex(s => s.id === point.id)) : 0;
  });
  const box = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const index = Math.min(at, steps.length - 1);
  const current = steps[index];
  const next = steps[index + 1];
  const many = steps.length > 1;
  const label = (i: number) => t("guide.step", { n: i + 1, total: steps.length });
  const title = (step: StepRow) => inLang(lang, step.name, step.name_en);

  function select(i: number) {
    if (!steps[i] || i === index) return;
    setAt(i);
    if (anchor) {
      try {
        localStorage.setItem(progressKey(current.guide_id), JSON.stringify({ anchor, id: steps[i].id }));
      } catch { /* can still read without storage */ }
    }
    // After a long explanation, bring the new diagram back into view.
    const el = box.current;
    if (el && el.getBoundingClientRect().top < parseFloat(getComputedStyle(el).scrollMarginTop)) {
      el.scrollIntoView({ block: "start" });
    }
  }

  if (many && all) return (
    <ol className={styles.compare}>
      {steps.map((s, i) => (
        <li key={s.id}>
          <h4><span>{label(i)}</span> {title(s)}</h4>
          <StepCard step={s} seat={seat} onOpen={onOpen} />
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
           if (Math.abs(dx) > 55 && Math.abs(dx) > 1.6 * Math.abs(dy)) select(index + (dx < 0 ? 1 : -1));
         }}>
      {many ? (
        <div className={styles.stepNav}>
          <button type="button" aria-label={t("guide.prevStep")} onClick={() => select(index - 1)} disabled={!index}>
            <NavArrow back size={24} />
          </button>
          <label>
            <span aria-live="polite"><b>{label(index)}</b> {title(current)}</span>
            <select aria-label={label(index)} value={index} onChange={e => select(Number(e.target.value))}>
              {steps.map((s, i) => <option key={s.id} value={i}>{i + 1}. {title(s)}</option>)}
            </select>
          </label>
          <button type="button" aria-label={t("guide.nextStep")} onClick={() => select(index + 1)} disabled={!next}>
            <NavArrow size={24} />
          </button>
        </div>
      ) : named && <h4>{title(current)}</h4>}
      <StepCard key={current.id} step={current} seat={seat} onOpen={onOpen} />
      {next && (
        <button type="button" className={styles.nextStep} onClick={() => select(index + 1)}>
          <b>{t("guide.nextStep")}</b> <span>{title(next)}</span><NavArrow stem size={20} />
        </button>
      )}
    </div>
  );
}

function StepCard({ step, seat, onOpen }: {
  step: StepRow; seat: Seat; onOpen: (id: number) => void;
}) {
  const { t, lang } = useLang();
  // The ring can be switched off to see the picture as it is (the owner,
  // 2026-11-25), per picture, and only on a picture that has one.
  const [ringOff, setRingOff] = useState(false);
  const [openRef, setOpenRef] = useState<number | null>(null);
  const spot = step.spots[seat];
  const points = spot?.at ?? [];
  const color = seatColor(seat);
  const name = inLang(lang, step.name, step.name_en);
  const note = inLang(lang, step.note, step.note_en);
  const say = inLang(lang, spot?.say, spot?.say_en);
  const refUrls = step.refs.map((r) => pictureUrl(r.path)).filter((u): u is string => !!u);

  return (
    <article className={styles.step} data-diagram={step.picture ? "" : undefined}>
      {say && (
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
      {step.picture && (
        <div className={styles.diagram}>
          <button type="button" onClick={() => onOpen(step.id)} aria-label={t("guide.enlarge")}
                  className="block w-full cursor-zoom-in rounded-lg text-left">
            <FocusPicture picture={step.picture} w={step.pic_w} h={step.pic_h} points={points}
                          ring={step.ring} color={color} focus={!ringOff} alt={name} />
          </button>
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
                <figure key={i} className="min-w-0">
                  <button type="button" onClick={() => setOpenRef(i)} aria-label={t("guide.enlarge")}
                          className="block w-full cursor-zoom-in rounded-lg text-left">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={pictureUrl(r.path) ?? undefined} alt={inLang(lang, r.say, r.say_en) || t("guide.watch")}
                         width={r.w} height={r.h} loading="lazy" decoding="async"
                         style={{ aspectRatio: `${r.w} / ${r.h}` }}
                         className="block h-auto w-full rounded-lg border border-line bg-black" />
                  </button>
                  {(r.say || r.say_en || r.by) && (
                    <figcaption className="mt-1.5 text-read leading-relaxed text-ink">
                      {inLang(lang, r.say, r.say_en)}
                      {/* Whose picture it is, a link back to the moment in their
                          video; outside the button, as a link may not sit in one. */}
                      {r.by && (r.url ? (
                        <a href={r.url} target="_blank" rel="noopener noreferrer"
                           className="mt-0.5 block w-fit font-data text-ui text-muted underline decoration-line underline-offset-2 hover:text-accent">
                          {t("guide.refBy", { by: r.by })} ↗
                        </a>
                      ) : (
                        <span className="mt-0.5 block font-data text-ui text-muted">{t("guide.refBy", { by: r.by })}</span>
                      ))}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </div>
        )}
      </div>}
      {openRef !== null && refUrls.length > 0 && (
        <ImageLightbox images={refUrls} at={Math.min(openRef, refUrls.length - 1)}
                       onMove={setOpenRef} onClose={() => setOpenRef(null)} />
      )}
    </article>
  );
}
