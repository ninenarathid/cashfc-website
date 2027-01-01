"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useMemo, useRef, useState } from "react";
import { SEATS, inLang, seatColor, type Seat, type StepRow } from "@/lib/guides";
import {
  along,
  branchStep,
  chooseBranch,
  focused,
  isRotation,
  local,
  pathFor,
  rotateAttacks,
  stages,
  type Chapter,
  type Stage,
} from "@/lib/guides/extreme";
import books from "@/lib/guides/extremePlans.json";
import raids from "@/lib/guides/raidPlans.json";
import { useLang } from "@/lib/i18n";
import NavArrow from "@/components/ui/NavArrow";
import usePlanTime from "./usePlanTime";
import styles from "./ExtremePlan.module.css";

const chapters = { ...books, ...raids } as unknown as Record<string, Chapter>;
const seconds = 2.65;
const speeds = [1, 0.5, 1.5, 2];

export default function ExtremePlan({
  slug,
  steps,
  index,
  seat,
  onStill,
  pattern,
  onStep,
}: {
  slug: string;
  steps: StepRow[];
  index: number;
  seat: Seat;
  onStill?: () => void;
  pattern?: number;
  onStep: (index: number, branch: number) => void;
}) {
  const { lang } = useLang();
  const say = (th: string, en: string) => inLang(lang, th, en);
  const first = steps[0].sort;
  const chapter = chapters[slug];
  const variants = chapter.lessons[first];
  const rotation = isRotation(slug, first);
  const authority = slug === "ex3-queen-eternal" && first === 31;
  const choice = useMemo(() => pattern ?? chooseBranch(chapter, steps, steps[index]), [pattern, chapter, steps, index]);
  const [order, setOrder] = useState([0, 1, 2, 3]);
  const [start, setStart] = useState(3);
  const [expanded, setExpanded] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [failed, setFailed] = useState(false);
  const [manual, setManual] = useState(false);
  const board = useRef<HTMLDivElement>(null);
  const frames = useMemo(() => {
    const route = rotation ? rotateAttacks(variants, order, start, choice === 1) : variants[choice].frames;
    return stages(chapter, steps, route, lang);
  }, [rotation, variants, order, start, choice, chapter, steps, lang]);
  const total = frames.length * seconds;
  // Prime the next backgrounds while this example is in view. The current
  // frame can always be read without downloading the rest of the fight.
  useEffect(() => {
    if (!board.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      for (const id of new Set(frames.map((f) => f.id))) {
        const img = new Image();
        img.fetchPriority = "low";
        img.src = "/guides/movement/" + slug + "/" + id + ".webp";
      }
    });
    observer.observe(board.current);
    return () => observer.disconnect();
  }, [frames, slug]);
  const [tick, seek] = usePlanTime(board, total, paused || failed, speed);
  const offset =
    manual || !index
      ? 0
      : Math.max(
          0,
          frames.findIndex((f) => f.n === steps[index].sort),
        );
  const time = (tick + offset * seconds) % total;
  const k = Math.min(frames.length - 1, Math.floor(time / seconds));
  const stage = frames[k];
  const active = focused(stage, seat);
  const label = active === "P" ? say("ตัวอย่าง", "Example") : active || say("สังเกต", "Watch");
  const toggle = paused ? say("เล่น", "Play") : say("หยุด", "Pause");
  function reset() {
    seek(0);
    setManual(true);
    setFailed(false);
  }
  function choose(i: number, axis?: number) {
    const route = rotation ? rotateAttacks(variants, order, start, i === 1) : variants[i].frames;
    const target = rotation
      ? steps.findIndex((s) => s.sort === route.at(-1)!.id)
      : branchStep(slug, steps, index, variants, choice, i, axis);
    const sort = steps[target]?.sort;
    // Named layouts (e.g. alt60) still resolve on their original page.
    const match = route.findIndex((f) => f.id === sort || chapter.layers[f.id].n === sort);
    const beat = slug === "ex6-doomtrain" && (first === 4 || first === 8) ? route.length - 1 : match;
    setManual(true);
    seek((Math.max(0, beat) + (paused ? 0.86 : 0)) * seconds);
    onStep(target < 0 ? index : target, i);
  }
  function jump(i: number) {
    setManual(true);
    setPaused(true);
    seek((((i + frames.length) % frames.length) + 0.86) * seconds);
  }
  function shuffle() {
    const next = [...order];
    for (let j = next.length - 1; j > 0; j--) {
      const i = Math.floor(Math.random() * (j + 1));
      [next[i], next[j]] = [next[j], next[i]];
    }
    setOrder(next);
    setStart(Math.floor(Math.random() * 4));
    reset();
  }
  const variantTitle = say("เลือกเงื่อนไข", "Choose pattern");
  const turrets = slug === "ex6-doomtrain" && first === 13;
  const switches = [
    [say("ป้อมขวา", "Right"), say("ป้อมซ้าย", "Left")],
    ["Express", "Windpipe"],
    [say("คู่", "Pairs"), say("แยก", "Spread")],
  ];
  // Each pair of examples shares the same turret side and train attack.
  const patterns = [
    [0, 0],
    [1, 1],
    [0, 1],
    [1, 0],
  ];
  const flags = turrets ? [...patterns[Math.floor(choice / 2)], choice % 2] : [];
  const controls = (
    <>
      {turrets ? (
        <div role="group" aria-label={variantTitle} className={styles.switches}>
          {switches.map((options, axis) => (
            <div key={axis}>
              {options.map((option, value) => (
                <button
                  type="button"
                  aria-pressed={flags[axis] === value}
                  key={option}
                  onClick={() => {
                    const [left, wind, spread] = flags.map((flag, k) => (k === axis ? value : flag));
                    const group = patterns.findIndex(([side, attack]) => side === left && attack === wind);
                    choose(group * 2 + spread, axis);
                  }}
                >
                  {option}
                </button>
              ))}
            </div>
          ))}
        </div>
      ) : (
        variants.length > 1 &&
        !(authority && choice === 2) && (
          <div className={styles.choices} role="group" aria-label={variantTitle}>
            {variants.map((v, i) =>
              authority && i === 2 ? null : (
                <button type="button" key={i} aria-pressed={choice === i} onClick={() => choose(i)}>
                  {local(v.label, lang)}
                </button>
              ),
            )}
          </div>
        )
      )}
      {rotation && (
        <div className={styles.rotate}>
          <div>{say("เริ่มที่ท่า", "Start at")}</div>
          {order.map((id, i) => (
            <button
              type="button"
              key={i}
              aria-pressed={start === i}
              onClick={() => {
                setStart(i);
                reset();
              }}
            >
              {i + 1} · {["OUT", "IN", "OUT", "IN"][id]}
            </button>
          ))}
          <button type="button" onClick={shuffle}>
            {say("สุ่ม", "Mix")}
          </button>
        </div>
      )}
    </>
  );
  const player = (
    <div className={styles.player} data-extreme={first} data-variant={choice}>
      {controls}
      <button
        type="button"
        className={styles.map}
        onClick={() => setExpanded(!expanded)}
        aria-label={expanded ? say("ย่อแผน", "Shrink plan") : say("ขยายแผนการเดิน", "Expand movement plan")}
      >
        <Board
          seat={seat}
          slug={slug}
          stage={stage}
          previous={frames[k - 1]}
          time={time / seconds - k}
          onError={() => setFailed(true)}
        />
        <svg
          className={styles.zoom}
          aria-hidden
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d={expanded ? "M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6" : "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"} />
        </svg>
      </button>
      <div className={styles.progress}>
        <div style={{ width: (time / total) * 100 + "%" }} />
      </div>
      <div className={styles.cue}>
        <b>{label}</b>
        <div>
          {frames.map((f, i) => (
            <span key={i} aria-hidden={i !== k}>
              <strong>
                {i + 1}/{frames.length}
              </strong>{" "}
              {f.title}
            </span>
          ))}
        </div>
      </div>
      <div className={styles.tools}>
        <button type="button" onClick={() => setPaused(!paused)} aria-label={toggle}>
          <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden>
            <path d={paused ? "M3 1L15 8 3 15Z" : "M2 1H6V15H2ZM10 1H14V15H10Z"} />
          </svg>
          {toggle}
        </button>
        <button type="button" aria-label={say("จังหวะก่อนหน้า", "Previous beat")} onClick={() => jump(k - 1)}>
          <NavArrow back />
        </button>
        <button type="button" aria-label={say("จังหวะถัดไป", "Next beat")} onClick={() => jump(k + 1)}>
          <NavArrow />
        </button>
        <button
          type="button"
          aria-label={say("ความเร็ว", "Speed")}
          onClick={() => setSpeed(speeds[(speeds.indexOf(speed) + 1) % speeds.length])}
        >
          {speed}×
        </button>
        {onStill && !expanded && (
          <button type="button" className={styles.still} onClick={onStill}>
            {say("ภาพนิ่ง", "Still")}
          </button>
        )}
      </div>
    </div>
  );
  if (failed)
    return (
      <div className={styles.tools}>
        <button type="button" onClick={reset}>
          {say("โหลดแผนอีกครั้ง", "Retry plan")}
        </button>
        {onStill && (
          <button type="button" onClick={onStill}>
            {say("ภาพนิ่ง", "Still")}
          </button>
        )}
      </div>
    );
  return (
    <div ref={board}>
      <Dialog.Root open={expanded} onOpenChange={setExpanded}>
        <div inert={expanded}>{player}</div>
        <Dialog.Portal>
          <Dialog.Overlay className={styles.overlay} />
          <Dialog.Content
            className={styles.modal}
            aria-describedby={undefined}
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              board.current?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
            }}
          >
            <div className={styles.head}>
              <Dialog.Title>{steps[0].mech}</Dialog.Title>
              <Dialog.Close aria-label={say("ปิด", "Close")}>×</Dialog.Close>
            </div>
            {player}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

function Board({
  slug,
  stage,
  previous,
  time,
  seat,
  onError,
}: {
  slug: string;
  stage: Stage;
  previous?: Stage;
  time: number;
  seat: Seat;
  onError: () => void;
}) {
  const aspect = stage.aspect;
  const focus = focused(stage, seat);
  const keys = Object.keys(stage.spots).filter((key) => key !== focus);
  if (focus) keys.push(focus);
  const ratio = Math.min(1, Math.max(0, (time - 0.04) / 0.56));
  const t = ratio * ratio * (3 - 2 * ratio);
  const marks = keys.map((key) => {
    const path = pathFor(previous?.spots ?? {}, stage, key, focus);
    const [x, y] = along(path, t, aspect);
    return { key, path, x, y: y * aspect };
  });
  const selected = marks.at(-1);
  const route = selected?.path.map(([x, y]) => [x, y * aspect].join(",")).join(" ");
  const height = 100 * aspect;
  return (
    <svg viewBox={"-1 -1 102 " + (height + 2)} className={styles.arena} role="img" aria-label={stage.title}>
      <image
        href={"/guides/movement/" + slug + "/" + stage.id + ".webp"}
        width="100"
        height={height}
        onError={onError}
      />
      {stage.turn && (
        <g transform={"rotate(" + (t - 1) * stage.turn * 90 + " 50 50)"}>
          <circle cx="50" cy="50" r="45" stroke="#ffd56c" strokeWidth=".6" strokeDasharray="3 3" fill="none" />
          <path d={stage.turn > 0 ? "M48 2L54 5 48 8Z" : "M52 2L46 5 52 8Z"} fill="#ffd56c" />
        </g>
      )}
      {focus && route && selected!.path.length > 1 && (
        <g fill="none" strokeLinejoin="round">
          <polyline points={route} stroke="#171823" strokeWidth="1.55" />
          <polyline points={route} stroke="#ffde77" strokeWidth=".85" strokeDasharray="1.45 1" />
        </g>
      )}
      {marks.map(({ key, x, y }, i) => {
        const mine = key === focus;
        const txt = key.split("~")[0];
        const near = marks.slice(i + 1).some((m) => Math.hypot(m.x - x, m.y - y) < (m.key === focus ? 6.9 : 5.2));
        const r = mine ? 3.9 : near ? 1.2 : 2.9;
        const color = SEATS.includes(key as Seat)
          ? seatColor(key as Seat)
          : txt === "T"
            ? "#315ec9"
            : txt === "H"
              ? "#24824c"
              : "#ac3349";
        return (
          <g key={key} transform={"translate(" + x + " " + y + ")"}>
            {mine && (
              <circle r={4.65 + 0.22 * Math.sin(time * 6.28)} fill="#151524" stroke="#ffdd6d" strokeWidth=".75" />
            )}
            <circle r={r} fill={mine ? "#ffdc69" : color} stroke="white" strokeWidth=".26" />
            {!near && (
              <text
                y={mine ? 1.33 : 1}
                textAnchor="middle"
                fontWeight="bold"
                fontFamily="Arial,sans-serif"
                fontSize={mine ? 3.9 : 3}
                fill={mine ? "#121521" : "white"}
              >
                {txt === "P" ? "●" : txt}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
