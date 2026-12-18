/**
 * The snow over the town in winter (lib/town/season), drawn as cheaply as the rain is (lib/town/rain): the flakes of a
 * depth are drawn once onto small sheets, and each frame the sheets are laid side by side over the screen, sinking
 * and drifting with the wind, each at its own pace and sway (two to a depth, a little faster and a little slower). A
 * few large flakes near the eye go on their own ways over that, each with a sway of its own, so that the fall never
 * looks like one picture sliding.
 *
 * It falls in the town, not on the screen (the owner, 2026-12-18: "หิมะตกมันเหมือนติดอยู่กับหน้าจอ … เหมือนหิมะตกใน
 * เมือง ไม่ใช่เลื่อนตามจอ"): everything is laid from where the town's own corner is on the screen, so that as the
 * camera follows somebody the snow goes by with the roofs and the ground, as the air over them would.
 *
 * The flakes are the art's own pixels: square, crisp, one, two or three of the map's pixels a side at the zoom the map
 * is at (the town's pictures are drawn a map pixel to a picture's), never a blurred dot.
 *
 * A sheet's flakes are the same ones however hard it snows: as it comes on a sheet has more of them, and the ones it
 * had stay where they were. A sheet is drawn again only when what it shows changes (how many, the zoom), which the
 * snow does slowly.
 */

/** One flake to this many square CSS pixels of a sheet, at the snow's hardest, all depths together. */
const SPARSE = 420;
/**
 * The depths, far to near: the share of the flakes, how many map pixels a side (the near depth has some of three, as
 * a cross), how strong, how fast they sink (CSS pixels a second at the starting zoom), how far and how slowly they
 * sway, how much the wind takes them, and the sheet's side in CSS pixels (each its own, so the three never repeat together).
 */
const DEPTHS = [
  { share: 0.5, px: 1, alpha: 0.5, fall: 15, sway: 6, hz: 0.23, wind: 0.45, side: 352 },
  { share: 0.32, px: 2, alpha: 0.72, fall: 26, sway: 10, hz: 0.17, wind: 0.7, side: 416 },
  { share: 0.18, px: 2, alpha: 0.88, fall: 40, sway: 15, hz: 0.13, wind: 1, side: 480 },
] as const;
/** A sheet is never more device pixels a side than this. */
const SIDE_MOST = 960;
/** The large flakes near the eye: as many as this to a 1280×800 screen at the snow's hardest. */
const NEAR_MOST = 60;

/** A number from 0 to 1 that is a flake's own. */
function chance(depth: number, i: number, salt: number): number {
  let h = Math.imul(i + 977 * depth + 31, 0x9e3779b1) ^ Math.imul(salt + 1013, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

interface Sheet { canvas: HTMLCanvasElement; shows: string; x: number; y: number }
/** The two sheets of a depth: how much faster or slower than the depth's own pace each sinks, and its sway's offset. */
const PAIR = [{ pace: 0.86, ph: 0 }, { pace: 1.16, ph: 2.4 }] as const;
interface Near { x: number; y: number; z: number; ph: number }

export class Snow {
  private sheets: Array<Sheet | undefined> = [];
  private near: Near[] = [];
  /** Where the town's corner was on the screen at the last draw, to carry the near flakes with it. */
  private was: { x: number; y: number } | null = null;
  /** How many flakes were laid at the last draw (sheets and near ones together), for the town's own checks. */
  flakes = 0;

  /** Forget what was falling (the town's motion turned off, or out of the snow): it starts again where it is next drawn. */
  stop(): void {
    this.near.length = 0;
    this.flakes = 0;
    this.was = null;
  }

  /**
   * Draw the snow over a screen of `cw` × `ch` CSS pixels, `dpr` device pixels to one, `sec` seconds after it was last
   * drawn, at `s` screen pixels to a map pixel. `snow` is how hard it snows (0 to 1), `wind` how hard it blows (0 to
   * 1), `rgb` the flakes' colour as the hour lights them; `t` seconds on a clock, for the sway; `ox`, `oy` where the
   * town's own corner is on the screen now (CSS pixels), which the snow is laid from.
   */
  draw(ctx: CanvasRenderingContext2D, cw: number, ch: number, dpr: number, s: number, sec: number, t: number, snow: number, wind: number, rgb: string, ox: number, oy: number): void {
    this.flakes = 0;
    if (snow <= 0.01) { this.near.length = 0; this.was = null; return; }
    const mod = (a: number, b: number) => ((a % b) + b) % b;
    const pace = Math.sqrt(s / 1.6), blow = 6 + 46 * wind;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (const [d0, depth] of DEPTHS.entries()) for (const [v, pair] of PAIR.entries()) {
      const d = d0 * 2 + v;
      const px = Math.min(SIDE_MOST, Math.round((depth.side + v * 32) * dpr)), side = px / dpr;
      // (a few at a time: a sheet is not drawn again for every hair the snow eases)
      const n = Math.round((snow * (side * side) / SPARSE * depth.share / 2) / 4) * 4;
      if (n <= 0) continue;
      const unit = Math.max(1, Math.round(s * dpr)), shows = `${px}|${n}|${unit}|${rgb}`;
      let sheet = this.sheets[d];
      if (!sheet || sheet.canvas.width !== px) {
        const canvas = document.createElement("canvas");
        canvas.width = px; canvas.height = px;
        sheet = this.sheets[d] = { canvas, shows: "", x: chance(d, 0, 9) * side, y: chance(d, 0, 8) * side };
      }
      if (sheet.shows !== shows) {
        sheet.shows = shows;
        const g = sheet.canvas.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, px, px);
        g.fillStyle = `rgb(${rgb})`;
        for (let i = 0; i < n; i++) {
          const x = Math.floor(chance(d, i, 1) * px), y = Math.floor(chance(d, i, 2) * px);
          // (the far ones a pixel; the middle mostly two, some one; the near mostly two, a few a cross of three)
          const big = d0 === 2 && chance(d, i, 3) < 0.25, size = (d0 === 0 ? 1 : d0 === 1 && chance(d, i, 3) < 0.4 ? 1 : depth.px) * unit;
          g.globalAlpha = 0.65 + 0.35 * chance(d, i, 4);
          for (const dx of [0, -px]) for (const dy of [0, -px]) {
            if (big) {
              g.fillRect(x + dx, y + dy + unit, 3 * unit, unit);
              g.fillRect(x + dx + unit, y + dy, unit, 3 * unit);
            } else g.fillRect(x + dx, y + dy, size, size);
          }
        }
      }
      sheet.y = (sheet.y + depth.fall * pair.pace * pace * sec) % side;
      sheet.x = (sheet.x + blow * depth.wind * pair.pace * sec) % side;
      const sway = Math.sin(t * Math.PI * 2 * depth.hz * pair.pace + d0 * 1.7 + pair.ph) * depth.sway * pace;
      ctx.globalAlpha = depth.alpha * Math.min(1, 0.55 + snow);
      const snap = (at: number) => Math.round(at * dpr) / dpr;
      // (laid from the town's corner: the camera's going by takes the snow with the town)
      const y0 = mod(sheet.y + oy, side) - side, x0 = mod(sheet.x + sway + ox, side) - side;
      for (let y = snap(y0); y < ch; y += side) {
        for (let x = snap(x0); x < cw; x += side) ctx.drawImage(sheet.canvas, x, y, side, side);
      }
      this.flakes += n;
    }
    // the large ones near the eye, each on its own way: sinking, swaying, taken by the wind
    const want = Math.round(NEAR_MOST * snow * Math.min(1.6, (cw * ch) / (1280 * 800)));
    const N = this.near;
    if (N.length > want) N.length = want;
    while (N.length < want) N.push({ x: Math.random() * cw, y: N.length ? -12 : Math.random() * ch, z: Math.random(), ph: Math.random() * 6.283 });
    const u = Math.max(1, Math.round(s * 1.25 * dpr)) / dpr;
    // (carried with the town as the camera goes; a leap, a jump through a gate, starts them where they are)
    const moved = this.was ? { x: ox - this.was.x, y: oy - this.was.y } : { x: 0, y: 0 };
    const leap = Math.abs(moved.x) > cw / 2 || Math.abs(moved.y) > ch / 2;
    this.was = { x: ox, y: oy };
    ctx.fillStyle = `rgb(${rgb})`;
    for (const f of N) {
      if (!leap) { f.x += moved.x; f.y += moved.y; }
      f.y += (52 + 30 * f.z) * pace * sec;
      f.x += (blow * (1.1 + 0.4 * f.z) + Math.cos(t * (0.7 + 0.5 * f.z) + f.ph) * 22) * sec;
      // (gone off one side, in again at the other, as the air beyond the screen's edge would bring it)
      if (f.x < -24) f.x += cw + 48; else if (f.x > cw + 24) f.x -= cw + 48;
      if (f.y < -24) f.y += ch + 36;
      else if (f.y > ch + 12) { f.y = -12; f.x = Math.random() * (cw + 200) - 200; f.z = Math.random(); }
      const x = Math.round(f.x * dpr) / dpr, y = Math.round(f.y * dpr) / dpr;
      ctx.globalAlpha = 0.8 + 0.2 * f.z;
      ctx.fillRect(x - u, y, 3 * u, u);
      ctx.fillRect(x, y - u, u, 3 * u);
    }
    this.flakes += N.length;
    ctx.restore();
  }
}
