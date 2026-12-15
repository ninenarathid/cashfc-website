// Bytes of each step's built `spots` (as JSON text, which jsonb roughly matches) — must stay under 6,000.
// usage (from the worktree root): node scripts/guides/builders/m6s/m6s/tools/spots.mjs scripts/guides/data/m6s.json
import { readFileSync } from "node:fs";
import { sceneSpots } from "../../../../render.mjs";
const d = JSON.parse(readFileSync(process.argv[2], "utf8"));
const sizes = d.steps.map((s, i) => [i, Buffer.byteLength(JSON.stringify(sceneSpots(s.scene ?? {}, s.says ?? {}, s.strict, s.en?.says ?? {})), "utf8"), s.en.mech + " / " + s.en.name]);
sizes.sort((a, b) => b[1] - a[1]);
console.log("largest:", sizes.slice(0, 5).map((x) => x.join(" | ")).join("\n  "));
console.log("over 6000:", sizes.filter((x) => x[1] >= 6000).length);
const cs = d.cheatsheet?.panels ?? [];
console.log("cheatsheet panels bytes:", Buffer.byteLength(JSON.stringify(cs), "utf8"));
