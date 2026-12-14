import type { CSSProperties } from "react";
import type { Boss } from "@/lib/guides/bosses";

/**
 * A phase's boss, idling: one strip of frames played in a loop by CSS alone
 * (globals.css, .boss-sprite), still on its first frame under reduced motion.
 *
 * `height` is the box it is drawn into. At its own size or a whole multiple of
 * it the pixels stay square and hard (`pixelated`); smaller, as in the
 * timeline's chips, it is shrunk smoothly, as nearest-neighbour shrinking
 * drops whole rows of a sprite. Decorative beside a name that says who it is,
 * so it is hidden from screen readers unless `label` asks otherwise.
 */
export default function BossSprite(
  { boss, height, label = false, className = "" }:
  { boss: Boss; height?: number; label?: boolean; className?: string },
) {
  const k = height ? height / boss.h : 1;
  const w = Math.round(boss.w * k), h = Math.round(boss.h * k);
  const style = {
    width: w, height: h,
    backgroundImage: `url(${boss.src})`,
    backgroundSize: `${w * boss.frames}px ${h}px`,
    imageRendering: k >= 1 && Number.isInteger(k) ? "pixelated" : "auto",
    "--boss-run": `-${w * boss.frames}px`,
    "--boss-steps": boss.frames,
  } as CSSProperties;
  return label
    ? <span role="img" aria-label={boss.name} className={`boss-sprite ${className}`} style={style} />
    : <span aria-hidden className={`boss-sprite ${className}`} style={style} />;
}
