import { SEATS, SEAT_ROLE, type Point, type Seat } from "./index";
import { formation, type Beat, type Formation } from "./movement";

export const scale = (round: boolean) => round ? 260 / 48 : 520 / 68.4;
export function project([x, y]: Point, round: boolean): Point {
  const k = scale(round);
  return [300 + (x - 50) * k, 300 + (y - 50) * k * (round ? 1 : .75)];
}

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
function ease(n: number) {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
}

// Keep the *labels* legible when several players stand on the same spot.
// Telegraphs and stack centers always use the original coordinates.
function labels(beat: Beat, round: boolean): Formation {
  const points = formation(s => project(beat.roles[s], round));
  const boss = project(beat.boss, round);
  // Separate the labels along the safe lane, never across a cleave.
  if (beat.effect === "pairs") {
    return formation(s => {
      const [x, y] = points[s];
      const a = Math.round((Math.atan2(y - 300, x - 300) - Math.PI / 8) / (Math.PI / 4)) * Math.PI / 4 + Math.PI / 8;
      const r = Math.hypot(x - 300, y - 300) + (SEAT_ROLE[s] === "dps" ? 25 : -25);
      return [300 + Math.cos(a) * r, 300 + Math.sin(a) * r];
    });
  }
  if (beat.effect === "center") {
    const rows: Seat[] = ["D3", "MT", "ST", "D4", "H1", "D1", "D2", "H2"];
    return formation(s => [234 + rows.indexOf(s) % 4 * 49, rows.indexOf(s) < 4 ? 238 : 287]);
  }
  if (beat.effect === "scythe") {
    const rows: Seat[] = ["H1", "H2", "D1", "D2", "D3", "D4"];
    rows.forEach((s, i) => { points[s] = [i % 2 ? 325 : 275, 410 + Math.floor(i / 2) * 49]; });
    return points;
  }
  const list = Object.values(points);
  for (let pass = 0; pass < 16; pass++) {
    for (const [i, p] of list.entries()) {
      for (let j = i + 1; j <= list.length; j++) {
        const q = list[j] ?? boss;
        const x = p[0] - q[0], y = p[1] - q[1];
        const length = Math.hypot(x, y);
        const min = q === boss ? 56 : 49;
        if (length >= min) continue;
        const push = (min - length) * (q === boss ? 1 : .5);
        const dx = length ? push * x / length : push;
        const dy = length ? push * y / length : 0;
        p[0] += dx;
        p[1] += dy;
        if (q !== boss) {
          q[0] -= dx;
          q[1] -= dy;
        }
      }
      p[0] = clamp(p[0], 64, 536);
      p[1] = clamp(p[1], 64, 536);
    }
  }
  return points;
}

function route(from: Point, to: Point, round: boolean) {
  // For clock positions, bend the path around the boss instead of cutting inward.
  const mid: Point = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  if (round) {
    const radius = (Math.hypot(...from.map(v => v - 300)) + Math.hypot(...to.map(v => v - 300))) / 2;
    const ratio = radius / Math.hypot(mid[0] - 300, mid[1] - 300);
    if (Number.isFinite(ratio)) {
      mid[0] += 2 * (mid[0] - 300) * (ratio - 1);
      mid[1] += 2 * (mid[1] - 300) * (ratio - 1);
    }
  }
  const at = (t: number): Point => {
    const u = 1 - t;
    return [u*u*from[0] + 2*u*t*mid[0] + t*t*to[0], u*u*from[1] + 2*u*t*mid[1] + t*t*to[1]];
  };
  return { from, to, at, path: `M${from} Q${mid} ${to}`, length: Math.hypot(to[0] - from[0], to[1] - from[1]) };
}

/** Precompute the layout and trajectories just once per sequence. */
export function timeline(beats: Beat[], round: boolean) {
  const spots = beats.map((beat, i) => {
    const next = beats[i + 1];
    return labels(next?.roles === beat.roles ? next : beat, round);
  });
  let time = 0;
  return beats.map((beat, i) => {
    const start = time;
    time += beat.seconds;
    const prev = Math.max(0, i - 1);
    const paths = Object.fromEntries(SEATS.map(s => [s, route(spots[prev][s], spots[i][s], round)])) as Record<Seat, ReturnType<typeof route>>;
    const boss = route(project(beats[prev].boss, round), project(beat.boss, round), false);
    return { beat, start, end: time, paths, boss, facing: beats[prev].facing };
  });
}

export function frameAt(track: ReturnType<typeof timeline>, time: number) {
  const index = Math.max(0, track.findLastIndex(s => time >= s.start));
  const segment = track[index];
  const fraction = clamp((time - segment.start) / segment.beat.seconds);
  // Hold on the resolved formation so each landing can be studied or paused.
  const travel = ease((fraction - .09) / .58);
  const dash = ease(fraction / .4);
  const facing = segment.facing + (segment.beat.facing - segment.facing) * dash;
  return { index, segment, fraction, travel, facing, boss: segment.boss.at(dash) };
}
