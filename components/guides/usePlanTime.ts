import { useEffect, useState, type RefObject } from "react";

export default function usePlanTime(board: RefObject<HTMLElement | null>, duration: number, paused: boolean, speed: number) {
  const [elapsed, setElapsed] = useState(0);
  // A long guide can contain dozens of diagrams. Only advance a visible plan,
  // retaining its place when the reader scrolls away, hides the tab or zooms in.
  useEffect(() => {
    if (paused || !board.current) return;
    let visible = false;
    let handle = 0;
    let lastTick = 0;
    function tick(now: number) {
      const delta = now - lastTick;
      if (delta >= 1000 / 30 - 1) {
        setElapsed(t => (t + Math.min(delta, 100) * speed / 1000) % duration);
        lastTick = now;
      }
      handle = requestAnimationFrame(tick);
    }
    function update() {
      cancelAnimationFrame(handle);
      if (visible && !document.hidden) {
        lastTick = performance.now();
        handle = requestAnimationFrame(tick);
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .3;
      update();
    }, { threshold: .3 });
    observer.observe(board.current);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      cancelAnimationFrame(handle);
    };
  }, [board, duration, paused, speed]);


  return [elapsed, setElapsed] as const;
}
