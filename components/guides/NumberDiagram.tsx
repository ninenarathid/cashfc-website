"use client";

import { useMemo, useRef, useState } from "react";
import { inLang, type Point } from "@/lib/guides";
import { LANDINGS, NUMBERS, numberSequence, numberWindow, type NumberPlan } from "@/lib/guides/numberMovement";
import { useLang } from "@/lib/i18n";
import usePlanTime from "./usePlanTime";
import styles from "./MovementPlan.module.css";

// Keep a route between two positions on the rim near the rim.
function route(from: Point, to: Point) {
  const [x,y] = from;
  const [u,v] = to;
  const r1 = Math.hypot(x-50, y-50), r2 = Math.hypot(u-50, v-50);
  const mid = Math.hypot((x+u)/2-50, (y+v)/2-50);
  const bend = r1 > 26 && r2 > 26 && mid > 16 ? Math.max(1,(r1+r2)/mid-1) : 1;
  const cx = 50 + ((x+u)/2-50)*bend, cy = 50 + ((y+v)/2-50)*bend;
  return {
    d: `M${from}Q${cx} ${cy} ${to}`,
    at(t: number): Point {
      const k = 1-t;
      return [x*k*k+2*cx*k*t+u*t*t, y*k*k+2*cy*k*t+v*t*t];
    },
  };
}

export default function NumberDiagram({ plan, index, number, onStill }: {
  plan: NumberPlan; index: number; number: number; onStill?: () => void;
}) {
  const { lang } = useLang();
  const say = (th: string, en: string) => inLang(lang, th, en);
  const [landing, setLanding] = useState(0);
  const [counter, setCounter] = useState(false);
  const { frames, turn, summary } = useMemo(() => numberSequence(plan, number, lang, landing, counter), [plan, number, lang, landing, counter]);
  const { first, last } = numberWindow(plan, index, frames.length);
  const board = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [speed, setSpeed] = useState(1);
  const seconds = first === last ? 4 : 2.9;
  const [time, seek] = usePlanTime(board, (last-first+1)*seconds, paused, speed);
  const i = first + Math.floor(time / seconds);
  const frame = frames[i];
  const fraction = Math.min(1, Math.max(0,(time % seconds / seconds-.07)/.57));
  const t = fraction*fraction*(3-2*fraction);
  const paths = useMemo(() => frames.map((f, k) => f.positions.map((to, j) =>
    route(frames[k-1]?.positions[j] ?? (plan === "blaster" ? [46,50] : to), to))), [frames, plan]);
  const at = paths[i].map(p => p.at(t));
  const selected = number-1;
  const highlighted = paths[i][selected];
  const group = NUMBERS.filter(n => n !== number);
  const jump = () => {
    seek(turn * seconds);
    setPaused(false);
  };
  return (
    <div className={styles.plan}>
      {plan === "blaster" && (
        <div className={styles.call}>
          <label>{say("จุดเริ่มเรียง", "Start at")}
            <select value={landing} onChange={e => setLanding(Number(e.target.value))}>
              {LANDINGS.map((m,k) => <option key={m} value={k}>{m}</option>)}
            </select>
          </label>
          <label>{say("ทิศที่ผู้เล่นเรียง", "Player direction")}
            <select value={Number(counter)} onChange={e => setCounter(e.target.value === "1")}>
              <option value="0">{say("ตามเข็ม", "Clockwise")}</option>
              <option value="1">{say("ทวนเข็ม", "Counterclockwise")}</option>
            </select>
          </label>
        </div>
      )}
      <div className={styles.summary}><b>{number}</b>{summary}</div>
      <div ref={board} className={styles.board} role="img" aria-label={summary + " · " + frame.tip}>
        <svg viewBox="-2 -2 104 104" fontFamily="Arial,sans-serif" fontWeight="bold" textAnchor="middle">
          <image href={frame.image} x="0" y="0" width="100" height="100" />
          <path d={highlighted.d} fill="none" stroke="#1b1620" strokeWidth="1.6" />
          <path d={highlighted.d} fill="none" stroke="#ffe27a" strokeWidth=".85" strokeDasharray="1.4 1.1" />
          {[...group, number].map(n => {
            const [x,y] = at[n-1];
            const mine = n === number;
            // Some source diagrams stack six badges on top of one another.
            // Keep the selected spot exact. Collapse crowded neighbours to dots.
            const crowd = !mine && at.some(([a,b], j) => (j === selected || j > n-1) && Math.hypot(a-x,b-y) < 6);
            const fill = n%2 ? "#2451a2" : "#ad3348";
            return (
              <g key={n} transform={`translate(${x},${y})`}>
                {mine && <circle r="5.1" fill="#191523" stroke="#ffda63" strokeWidth="1" />}
                <circle r={crowd ? 1.2 : mine ? 4 : 3.1} fill={mine ? "#ffda63" : fill} stroke="#fff" strokeWidth=".35" />
                {!crowd && <text y={mine ? 2 : 1.55} fontSize={mine ? 5.7 : 4.3} fill={mine ? "#15131c" : "#fff"}>{n}</text>}
              </g>
            );
          })}
        </svg>
      </div>
      <div className={styles.caption}>
        <span className={styles.cues}>
          {frames.slice(first,last+1).map((f, k) => (
            <span key={f.label} aria-hidden={first+k !== i}>
              <strong>{f.label}</strong>{f.tip}
            </span>
          ))}
        </span>
      </div>
      <div className={styles.tools}>
        <button type="button" className={styles.toggle} onClick={() => setPaused(!paused)}>
          {paused ? say("เล่น", "Play") : say("หยุด", "Pause")}
        </button>
        <button type="button" onClick={() => setSpeed(speed === 1 ? .5 : 1)} aria-label={say("ความเร็ว", "Speed")}>{speed}×</button>
        {last > first && first === 0 && <button type="button" onClick={jump}>{say("ไปคิวฉัน", "My turn")}</button>}
        {onStill && <button type="button" onClick={onStill}>{say("ภาพนิ่ง", "Original")}</button>}
      </div>
    </div>
  );
}
