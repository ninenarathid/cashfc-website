"use client";

import { useEffect, useMemo, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import NavArrow from "@/components/ui/NavArrow";
import { SEATS, inLang, type Seat, type StepRow } from "@/lib/guides";
import { movement, type Example } from "@/lib/guides/movement";
import { frameAt, timeline } from "@/lib/guides/movementFrame";
import { useLang } from "@/lib/i18n";
import MovementArena from "./MovementArena";
import styles from "./GuideMovement.module.css";

function format(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
}

export default function GuideMovement({ example, steps, seat, title, initialAlternate = false, initialBeat = 0, onClose }: {
  example: Example; steps: StepRow[]; seat: Seat; title: string; onClose: () => void;
  initialAlternate?: boolean; initialBeat?: number;
}) {
  const { lang } = useLang();
  const say = (th: string, en: string) => inLang(lang, th, en);
  const [focus, setFocus] = useState(seat);
  const [alternate, setAlternate] = useState(initialAlternate);
  const [speed, setSpeed] = useState(1);
  const [playing, setPlaying] = useState(() => !matchMedia("(prefers-reduced-motion: reduce)").matches);
  const { beats, duration, round, variants } = useMemo(
    () => movement(example, steps, alternate, focus, lang), [example, steps, alternate, focus, lang],
  );
  const track = useMemo(() => timeline(beats, round), [beats, round]);
  const [time, setTime] = useState(() => track[initialBeat].start);
  const frame = frameAt(track, time);
  const { index, segment: { beat } } = frame;
  const ended = time >= duration;
  const running = playing && !ended;

  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    let handle = requestAnimationFrame(tick);
    function tick(now: number) {
      const delta = Math.max(0, now - last) * speed / 1000;
      last = now;
      setTime(t => Math.min(duration, t + delta));
      handle = requestAnimationFrame(tick);
    }
    const hide = () => { if (document.hidden) setPlaying(false); };
    document.addEventListener("visibilitychange", hide);
    return () => {
      cancelAnimationFrame(handle);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [running, speed, duration]);

  function play() {
    if (ended) setTime(0);
    setPlaying(!running);
  }

  function seek(t: number) {
    setPlaying(false);
    setTime(t);
  }

  function jump(i: number) {
    if (track[i]) seek(track[i].start + track[i].beat.seconds * .8);
  }

  const action = running ? say("หยุดชั่วคราว", "Pause") : ended ? say("เล่นอีกครั้ง", "Replay") : say("เล่น", "Play");
  return (
    <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.backdrop}>
          <Dialog.Content className={styles.player} aria-describedby={undefined} onKeyDown={e => {
            if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return;
            if (e.key === "ArrowLeft") jump(index - 1);
            else if (e.key === "ArrowRight") jump(index + 1);
            else if (e.key === " " && !(e.target instanceof HTMLButtonElement)) play();
            else return;
            e.preventDefault();
          }} onOpenAutoFocus={e => {
            e.preventDefault();
            (e.currentTarget as HTMLElement).focus({ preventScroll: true });
          }}>
            <header className={styles.head}>
              <Dialog.Title>{title}</Dialog.Title>
              <label className={styles.role}>
                <span>{say("ตำแหน่ง", "Role")}</span>
                <select aria-label={say("ตำแหน่งที่ติดตาม", "Follow role")} value={focus} onChange={e => setFocus(e.target.value as Seat)}>
                  {SEATS.map(s => <option key={s}>{s}</option>)}
                </select>
              </label>
              <Dialog.Close aria-label={say("ปิด", "Close")}>
                <svg aria-hidden width="23" height="23" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M5 5l14 14M19 5 5 19" />
                </svg>
              </Dialog.Close>
            </header>

            <div className={styles.main}>
              <div className={styles.arena}>
                <MovementArena frame={frame} round={round} focus={focus} />
              </div>
              <div className={styles.panel}>
                {!!variants.length && (
                  <div className={styles.variants}>
                    {variants.map((label, i) => (
                      <button type="button" key={label} aria-pressed={alternate === !!i} onClick={() => {
                        if (alternate === !!i) return;
                        setAlternate(!!i);
                        setTime(0);
                        setPlaying(running || ended);
                      }}>
                        {round && <span aria-hidden="true" />}{label}
                      </button>
                    ))}
                  </div>
                )}
                <div className={styles.steps}>
                  <p>{say("ลำดับการเดิน", "Sequence")}</p>
                  {beats.map((b, i) => (
                    <button type="button" key={i} onClick={() => jump(i)} aria-current={index === i ? "step" : undefined}>
                      <span>{i + 1}</span>{b.title}
                    </button>
                  ))}
                </div>
                <div className={styles.cue} aria-live="polite" aria-atomic="true">
                  <strong><span>{index + 1} / {beats.length}</span>{beat.title}</strong>
                  <p><b>{focus}</b>{beat.tip}</p>
                </div>
              </div>
            </div>

            <footer className={styles.controls}>
              <div className={styles.seek}>
                <time>{format(time)}</time>
                <div>
                  <div className={styles.rail}>
                    <span style={{ width: time / duration * 100 + "%" }} />
                    {track.slice(1).map(s => <i key={s.start} style={{ left: s.start / duration * 100 + "%" }} />)}
                  </div>
                  <input type="range" min={0} max={duration} step="0.01" value={time}
                         aria-label={say("เลื่อนเวลา", "Seek")} aria-valuetext={format(time) + " " + beat.title}
                         onChange={e => seek(e.target.valueAsNumber)} />
                </div>
                <time>{format(duration)}</time>
              </div>
              <div className={styles.buttons}>
                <small>{say("เส้นทางและเวลาโดยประมาณ", "Illustrative path and timing")}</small>
                <div>
                  <button type="button" onClick={() => jump(index - 1)} disabled={!index} aria-label={say("จังหวะก่อนหน้า", "Previous step")}><NavArrow back /></button>
                  <button type="button" className={styles.play} onClick={play} aria-label={action} title={action}>
                    <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                      {running ? <path d="M5 4h5v16H5zM14 4h5v16h-5z" />
                        : ended ? <path d="M4 10a8 8 0 1 1 1 7M4 4v6h6" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                        : <path d="M6 3 21 12 6 21Z" />}
                    </svg>
                  </button>
                  <button type="button" onClick={() => jump(index + 1)} disabled={index === track.length - 1} aria-label={say("จังหวะถัดไป", "Next step")}><NavArrow /></button>
                </div>
                <select value={speed} onChange={e => setSpeed(Number(e.target.value))} aria-label={say("ความเร็ว", "Speed")}>
                  {[.5, 1, 1.5, 2].map(s => <option key={s} value={s}>{s}×</option>)}
                </select>
              </div>
            </footer>
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
