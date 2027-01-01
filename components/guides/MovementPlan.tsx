"use client";

import dynamic from "next/dynamic";
import { useMemo, useRef, useState } from "react";
import { inLang, seatColor, type Seat, type StepRow } from "@/lib/guides";
import { movement, planForStep, type Example } from "@/lib/guides/movement";
import { frameAt, timeline } from "@/lib/guides/movementFrame";
import { useLang } from "@/lib/i18n";
import usePlanTime from "./usePlanTime";
import MovementArena from "./MovementArena";
import styles from "./MovementPlan.module.css";

const GuideMovement = dynamic(() => import("./GuideMovement"), { ssr: false });
const speeds = [1, .5, 1.5, 2];

export default function MovementPlan({ example, title, steps, index, seat, red, onStill }: {
  example: Example; title: string; steps: StepRow[]; index: number;
  seat: Seat; red: boolean; onStill?: () => void;
}) {
  const { lang } = useLang();
  const say = (th: string, en: string) => inLang(lang, th, en);
  const board = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [paused, setPaused] = useState(() => !onStill && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [speed, setSpeed] = useState(1);
  const { first, last, alternate } = planForStep(example, index, red);
  const { track, round } = useMemo(() => {
    const sequence = movement(example, steps, alternate, seat, lang);
    // Keep the lead-in short while scrolling. Replaying a single attack
    // still gives the reader time to see where the group starts and lands.
    const beats = sequence.beats.map((beat, i) =>
      i === 0 && beat.effect === "ready" ? { ...beat, seconds: 1.6 } : beat);
    return { round: sequence.round, track: timeline(beats, sequence.round) };
  }, [example, steps, alternate, seat, lang]);
  const start = track[first].start;
  const duration = track[last].end - start;
  const [elapsed] = usePlanTime(board, duration, paused || expanded, speed);
  const frame = frameAt(track, start + elapsed);
  const overview = first !== last;
  const variant = round && index === 0
    ? (alternate ? say("ไฟ", "Fire") : say("สายฟ้า", "Lightning")) + " · "
    : "";

  const toggle = paused ? say("เล่น", "Play") : say("หยุด", "Pause");
  return (
    <div className={styles.plan}>
      <button type="button" ref={board} className={styles.board} aria-haspopup="dialog"
              aria-label={say("ขยายแผนการเดิน", "Expand movement plan") + " · " + title}
              onClick={() => setExpanded(true)}>
        <MovementArena frame={frame} round={round} focus={seat} />
      </button>
      <div className={styles.caption}>
        <b style={{ backgroundColor: seatColor(seat) }}>{seat}</b>
        {/* Sharing one grid cell reserves space for the longest instruction,
            so a changing caption never moves the reader's place in the text. */}
        <span className={styles.cues}>
          {track.slice(first, last + 1).map(({ beat }, i) => (
            <span key={i} aria-hidden={frame.index !== first + i}>
              {overview && <strong>{variant}{beat.title}</strong>}
              {beat.tip}
            </span>
          ))}
        </span>
      </div>
      <div className={styles.tools}>
        <button type="button" className={styles.toggle} onClick={() => setPaused(!paused)}>
          <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d={paused ? "M6 3 21 12 6 21Z" : "M5 4h5v16H5zM14 4h5v16h-5z"} />
          </svg>
          {toggle}
        </button>
        <button type="button" aria-label={say("ความเร็ว", "Speed") + " " + speed + "×"}
                onClick={() => setSpeed(speeds[(speeds.indexOf(speed) + 1) % speeds.length])}>
          {speed}×
        </button>
        {onStill && (
          <button type="button" onClick={onStill}>
            <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <circle cx="9" cy="9" r="1.5" /><path d="m4 18 5-5 3 3 4-5 5 6" />
            </svg>
            {say("ภาพนิ่ง", "Original")}
          </button>
        )}
      </div>
      {expanded && (
        <GuideMovement example={example} title={title} seat={seat} steps={steps}
                       initialAlternate={alternate} initialBeat={frame.index}
                       onClose={() => {
                         setExpanded(false);
                         requestAnimationFrame(() => board.current?.focus({ preventScroll: true }));
                       }} />
      )}
    </div>
  );
}
