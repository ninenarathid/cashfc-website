// What the raid guides' cutters share (build-guide-bosses.mjs, build-guide-field.mjs): the owner's rule for every
// picture, "outside the outline nothing, inside all filled".
import * as L from "./pxlib.mjs";

/** An empty patch the figure closes in on, of `most` cells or fewer, takes the colour most of its rim has
 *  (the owner's rule, "ข้างในถมสีให้เต็ม"; build-scenery's closeSmallHoles). */
export function closeSmallHoles(g, set, most = 4) {
  const seen = new Set(), b = L.bbox(g, set);
  for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) {
    const start = y * g.GW + x;
    if (set.has(start) || seen.has(start)) continue;
    const patch = [start]; let open = false;
    seen.add(start);
    for (let n = 0; n < patch.length; n++) {
      const i = patch[n], px = i % g.GW, py = (i / g.GW) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = px + dx, Y = py + dy, j = Y * g.GW + X;
        if (X < b.x0 || X > b.x1 || Y < b.y0 || Y > b.y1) { open = true; continue; }
        if (!set.has(j) && !seen.has(j)) { seen.add(j); patch.push(j); }
      }
    }
    if (open || patch.length > most) continue;
    const near = new Map();
    for (const i of patch) for (const j of [i - 1, i + 1, i - g.GW, i + g.GW]) if (set.has(j)) { const k = [g.c[j * 4], g.c[j * 4 + 1], g.c[j * 4 + 2]].join(); near.set(k, (near.get(k) ?? 0) + 1); }
    const [r, gr, bl] = [...near].sort((p, q) => q[1] - p[1])[0][0].split(",").map(Number);
    for (const i of patch) { g.c.set([r, gr, bl, 255], i * 4); set.add(i); }
    console.log(`  filled a hole of ${patch.length} at ${x},${y}`);
  }
}

/** Bits of a frame not joined to its body, of fewer than `most` cells, are taken away (with a `gap` of 0 or more,
 *  only those further than that from it): by the owner's rule, "outside the outline nothing". The 64 bosses of
 *  2026-12-14 had two: a rose two cells off Zelenia's skirt in three frames, and Living Liquid's loose droplets. */
export function dropSpecks(g, set, what, most = 60, gap = -1) {
  const seen = new Set(), parts = [];
  for (const start of set) {
    if (seen.has(start)) continue;
    const part = [start]; seen.add(start);
    for (let n = 0; n < part.length; n++) {
      const i = part[n], px = i % g.GW, py = (i / g.GW) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const j = (py + dy) * g.GW + (px + dx);
        if (set.has(j) && !seen.has(j)) { seen.add(j); part.push(j); }
      }
    }
    parts.push(part);
  }
  parts.sort((p, q) => q.length - p.length);
  const body = new Set(parts[0]);
  const near = (p) => p.some((i) => { const x = i % g.GW, y = (i / g.GW) | 0;
    for (let dy = -gap; dy <= gap; dy++) for (let dx = -gap; dx <= gap; dx++) if (body.has((y + dy) * g.GW + x + dx)) return true;
    return false; });
  for (const p of parts.slice(1)) if (p.length < most && (gap < 0 || !near(p))) {
    for (const i of p) set.delete(i);
    console.log(`  ${what}: a speck of ${p.length} away`);
  }
}
