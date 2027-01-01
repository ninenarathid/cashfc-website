import { memo, useId } from "react";
import { SEATS, seatColor, type Point, type Seat } from "@/lib/guides";
import type { Beat } from "@/lib/guides/movement";
import { frameAt, project, scale } from "@/lib/guides/movementFrame";

const octants = Array.from({ length: 8 }, (_, i) => i * 45);
const gold = "#ffda72";


function Boundary({ round }: { round: boolean }) {
  return round ? <circle cx="300" cy="300" r="260" /> : <rect x="40" y="40" width="520" height="520" rx="8" />;
}

const Floor = memo(function Floor({ round, id }: { round: boolean; id: string }) {
  return (
    <>
      <defs><clipPath id={id}><Boundary round={round} /></clipPath></defs>
      <image href={round ? "/guides/movement/fru.webp" : "/guides/movement/m11s.webp"}
             clipPath={`url(#${id})`} x={300 - 50 * scale(round)} y={300 - (round ? 50 : 37.5) * scale(round)}
             width={100 * scale(round)} height={(round ? 100 : 75) * scale(round)} />
      <g fill="none" stroke={round ? "#514c46" : "#e2e2e2"} strokeWidth="3"><Boundary round={round} /></g>
      {["N", "E", "S", "W"].map((name, i) => (
        <text key={name} x={[300,580,300,20][i]} y={[28,308,590,308][i]} fontSize="22" fill={i ? "#97afd0" : gold}>{name}</text>
      ))}
    </>
  );
});

function Cone({ angle, width, length = 520 }: { angle: number; width: number; length?: number }) {
  const a = width * Math.PI / 360;
  const x = length * Math.sin(a), y = -length * Math.cos(a);
  return <path transform={`rotate(${angle})`} d={`M0 0L${-x} ${y} A${length} ${length} 0 ${width > 180 ? 1 : 0} 1 ${x} ${y}Z`} />;
}

const slashes = [
  [24.5, 50, 12, 0], [50, 50, 12, 0], [75.5, 50, 12, 0],
  [50, 85, 12, 90], [50, 50, 10, -46], [50, 50, 10, 46],
];

const Telegraph = memo(function Telegraph({ beat, round, reveal }: { beat: Beat; round: boolean; reveal: number }) {
  const { effect, roles } = beat;
  const k = scale(round);
  const at = (point: Point) => `translate(${project(point, round)})`;
  const target = (s: Seat, r: number) => <circle key={s} transform={at(roles[s])} r={r * k} />;

  switch (effect) {
    case "ready": return null;
    case "cleave": case "spread": case "pairs": case "return": case "swap":
      return (
        <>
          <g transform={at(beat.boss)}>
            {octants.map(a => <Cone key={a} angle={a + (effect === "return" ? 22.5 : 0)} width={20} />)}
          </g>
          {effect === "spread" && <g stroke="#8fceff" fill="#1979ed">{SEATS.map(s => target(s, 11.5))}</g>}
          {effect === "pairs" && <g stroke="#ff86a1" fill="#f83f49">{SEATS.slice(0, 4).map(s => target(s, 11.5))}</g>}
        </>
      );
    case "axe":
      return <><circle transform={at([50,36.5])} r={12*k} />{SEATS.slice(2).map(s => target(s, 12))}</>;
    case "scythe":
      return <>
        <g transform={at([50,52])}><Cone angle={0} width={192} /></g>
        <g transform={at([50,54])}><Cone angle={180} width={34} /></g>
      </>;
    case "weapons": case "face":
      return ([[31,38], [68.5,31.5], [56,78]] as Point[]).map((p, i) => (
        <g key={i} transform={at(p)} fillOpacity="1" opacity={Math.min(1, Math.max(0, reveal * 3 - i))}>
          <rect transform="rotate(45)" x="-22" y="-22" width="44" height="44" rx="5" stroke={gold} fill="#4c3923" />
          <text fill={gold} stroke="none" fontSize="26" y="9">{i + 1}</text>
        </g>
      ));
    case "donut":
      return <g transform={at(beat.boss)}>
        <circle r={14.7*k + 350} strokeWidth="700" strokeOpacity=".35" fill="none" />
        <circle r={14.7*k} fill="none" />
        <g strokeWidth="1" fillOpacity=".15">
          {octants.map(a => <Cone key={a} angle={a + 28} width={30} length={14.7*k} />)}
        </g>
      </g>;
    case "cross":
      return <path transform={at(beat.boss) + " rotate(-15)"} d="M-38 -600h76V-38H600v76H38V600h-76V38H-600v-76H-38Z" />;
    case "center": return <circle transform={at(beat.boss)} r={18*k} />;
    case "lines": case "safe":
      return slashes.map(([x,y,w,angle], i) => {
        const width = effect === "lines" ? 4 : w * k;
        return <rect key={i} transform={at([x,y]) + ` rotate(${angle})`} x={-width/2} y="-500"
                     width={width} height={1000 * Math.min(1, Math.max(0, reveal * 6 - i))} />;
      });
  }
});

export default function MovementArena({ frame, round, focus }: {
  frame: ReturnType<typeof frameAt>; round: boolean; focus: Seat;
}) {
  const id = useId();
  const { segment: { paths, beat }, travel, fraction, boss, facing } = frame;
  const track = paths[focus];
  const showPath = track.length > 18;
  const bearing = Math.atan2(track.to[1] - track.from[1], track.to[0] - track.from[0]) * 180 / Math.PI;
  const impact = Math.max(0, 1 - Math.abs(fraction - .74) * 7);
  const reveal = beat.effect === "lines" || beat.effect === "weapons" ? Math.min(1, fraction * 1.45) : 1;
  return (
    <svg viewBox="0 0 600 600" aria-hidden="true" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="700">
      <Floor round={round} id={id} />
      <g clipPath={`url(#${id})`} fill="#f46413" fillOpacity={.28 + impact * .25} stroke="#ffbf72" strokeWidth="2.2"
         opacity={.55 + .45 * Math.min(1, fraction * 1.5)}>
        <Telegraph beat={beat} round={round} reveal={reveal} />
      </g>
      <g transform={`translate(${boss})`}>
        {!round && (
          <g transform={`rotate(${facing})`}>
            <circle r="39" fill="none" stroke="#c8283c" strokeWidth="3" />
            <path d="M-13 -37 0 -52 13 -37Z" fill="#c8283c" stroke="white" strokeWidth="1.5" />
          </g>
        )}
        <image href={round ? "/guides/movement/fru-boss.png" : "/guides/movement/m11s-boss.png"}
               x={round ? -29 : -38} y={round ? -29 : -38} width={round ? 58 : 76} height={round ? 58 : 76} />
      </g>
      {showPath && (
        <g transform={`translate(${track.to})`} stroke={gold} fill="none" strokeWidth="3" opacity={1 - travel}>
          <circle r="18" strokeDasharray="6 4" /><path d="M-7 0H7 M0 -7V7" />
        </g>
      )}
      {showPath && (
        <g strokeLinecap="round" fill="none" opacity={1 - travel * .28}>
          <path d={track.path} stroke="#0b1121" strokeWidth="8" />
          <path d={track.path} stroke={gold} strokeWidth="4" strokeDasharray="7 8" />
          <path transform={`translate(${track.from}) rotate(${bearing})`} d="M-5 -9 6 0 -5 9" stroke="#0b1121" strokeWidth="8" />
          <path transform={`translate(${track.from}) rotate(${bearing})`} d="M-5 -9 6 0 -5 9" stroke={gold} strokeWidth="4" />
        </g>
      )}
      {[...SEATS.filter(s => s !== focus), focus].map(s => (
        <g key={s} transform={`translate(${paths[s].at(travel)})`}>
          {s === focus && <circle r="28" fill="#171927" stroke={gold} strokeWidth="5" />}
          <circle r="22" fill={seatColor(s)} stroke={s === focus ? gold : "#dbe6fb"} strokeWidth="2" />
          <text y="7.5" fontSize="21" fill="#fff">{s}</text>
        </g>
      ))}
    </svg>
  );
}
