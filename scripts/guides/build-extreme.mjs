// Replay the authored guide diagrams. Run with node scripts/guides/build-extreme.mjs.
// Numbers in the recipes are the one-based step numbers in data/*.json.
// A branch is a sequence of compatible steps, never the concatenation of two
// alternative answers. Every coordinate is in the guide's 0–100 space.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { prepareBosses, sceneSvg } from "./render.mjs";

const seats = ["MT", "ST", "H1", "H2", "D1", "D2", "D3", "D4"];
const party = (points) => Object.fromEntries(seats.map((seat, i) => [seat, points[i]]));
const pack = (x, y, space = 4) =>
  party(seats.map((_, i) => [x + ((i % 4) - 1.5) * space, y + (i < 4 ? -0.5 : 0.5) * space]));
const rect = (at, w, h, c = "#ff9837") => ({ t: "rect", at, w, h, c, o: 0.54 });
const circle = (at, r) => ({ t: "circle", at, r, c: "#ff973a", o: 0.55 });
const ring = (at, r) => ({ t: "ring", at, r, wd: 1, c: "#ffcf59", o: 0.96 });
const span = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const branch = (label, ...frames) => ({ label, frames });
const point = (id, x, y, title) => ({ id, spots: { P: [x, y] }, title });
const beat = (id, title, spots, via) => ({ id, title, spots, via });
const note = (id, title) => beat(id, title);
const pair = ["จับคู่|Pairs", "แยกยืน|Spread"];
const rows = {};
const root = "public/guides/movement";
const chapters = {};

async function fight(slug, author) {
  const data = JSON.parse(readFileSync("scripts/guides/data/" + slug + ".json", "utf8"));
  const src = (n) => data.steps[n - 1].scene;
  const edits = new Map(),
    layers = {},
    lessons = {};
  const add = (id, n, scene) => {
    edits.set(String(id), { n, scene });
    return id;
  };
  const copy = (id, n, patch) => add(id, n, { ...src(n), ...patch });
  const lesson = (start, ...choices) => {
    const s = data.steps[start - 1];
    chapters[slug] ??= {};
    chapters[slug][start] = s.mech;
    lessons[start] = choices[0].frames ? choices : [branch("", ...choices)];
  };
  author({ lesson, src, copy, add, steps: data.steps });
  const needed = new Set(
    Object.values(lessons).flatMap((choices) => choices.flatMap((c) => c.frames.map((f) => String(f.id ?? f)))),
  );
  const out = root + "/" + slug;
  mkdirSync(out, { recursive: true });
  const pending = [...needed].map((id) => {
    const { n, scene } = edits.get(id) ?? { n: Number(id), scene: src(Number(id)) };
    if (!scene) throw Error(slug + " missing scene " + id);
    const shapes = [...(scene.shapes || [])];
    const spots = {};
    for (const [k, v] of Object.entries(scene.roles || {})) spots[k] = Array.isArray(v[0]) ? v[0] : v;
    // Group tokens in the originals have no fixed seats. Preserve the group
    // instead of inventing an assignment for each member.
    const count = {};
    const remove = new Set();
    shapes.forEach((s, i) => {
      if (
        s.t !== "text" ||
        !/^(T|H|D|TDH|THD)$/.test(s.s) ||
        shapes[i - 1]?.t !== "rect" ||
        shapes[i - 2]?.t !== "rect"
      )
        return;
      const group = s.s.length === 3 ? "P" : s.s;
      const j = (count[group] = (count[group] || 0) + 1);
      spots[group + (j === 1 ? "" : "~" + j)] = s.at;
      for (let k = i - 2; k <= i; k++) remove.add(k);
    });
    const art = { ...scene, roles: {}, shapes: shapes.filter((_, i) => !remove.has(i)) };
    const [w, h] = art.frame ?? data.defaults.frame;
    layers[id] = { n, aspect: +(h / w).toFixed(4), spots };
    return { ...data.steps[n - 1], scene: art, id };
  });
  await prepareBosses({ ...data, steps: pending });
  for (const step of pending) {
    const { svg } = sceneSvg(step.scene, data.defaults, { slug, step });
    await sharp(Buffer.from(svg))
      .resize(800)
      .webp({ quality: 88, smartSubsample: true })
      .toFile(out + "/" + step.id + ".webp");
  }
  for (const [start, variants] of Object.entries(lessons)) {
    for (const choice of variants) {
      if (choice.frames.length < 2) throw Error(slug + " " + start + " needs motion");
      choice.frames = choice.frames.map((f) => {
        const frame = typeof f === "object" ? f : { id: f };
        const ref = data.steps[layers[frame.id].n - 1];
        if (
          !frame.title &&
          (ref.mech !== data.steps[start - 1].mech || ref.phase !== data.steps[start - 1].phase)
        ) {
          frame.title = ref.name + "|" + (ref.en?.name ?? ref.name);
        }
        return frame;
      });
    }
  }
  rows[slug] = { layers, lessons };
  console.log(slug, Object.keys(lessons).length, "lessons,", pending.length, "layers");
}

await fight("ex7-enuo", ({ lesson, src, copy }) => {
  lesson(
    3,
    ...[7, 8, 9, 10].map((n, i) => {
      const shape = i % 2 ? "Donut" : "Circle";
      return branch(
        shape + " · H ×" + (i < 2 ? 1 : 2),
        beat(i % 2 ? 6 : 5, "ดูสัญลักษณ์ที่ Void|Read the Void", src(3).roles),
        n,
      );
    }),
  );
  lesson(12, 12, 13, 14);
  const ready = copy("middle", 12, { shapes: [] });
  lesson(15, branch("Airy · 2", ready, 15), branch("Dense · 4", ready, 16));
  // Use the paired orbs from the illustrated complex pattern.
  const balls = src(18).shapes.filter((s) => s.t === "dot");
  const gaze = copy("gaze", 18, { shapes: balls });
  const meet = (targets) =>
    party(
      targets.flatMap(([x, y]) => [
        [x - 2.2, y],
        [x + 2.2, y],
      ]),
    );
  lesson(
    17,
    beat(gaze, "รอกรวยชุดสุดท้าย จับคู่ตามกลุ่ม|Wait for the last cones and pair up", pack(50, 50, 6)),
    beat(
      gaze,
      "ชนลูกเหลืองเป็นคู่|Take yellow in pairs",
      meet([
        [11, 49],
        [47, 86.5],
        [75.5, 23],
        [87.5, 49],
      ]),
    ),
    beat(
      gaze,
      "รอดีบัฟหมด แล้วชนลูกม่วง|Wait for the debuff, then take purple",
      meet([
        [22, 23.5],
        [20.5, 75],
        [49, 11],
        [77, 75.5],
      ]),
    ),
  );
  lesson(
    19,
    ...[15, 16].map((n, i) =>
      branch(
        i ? "Dense · 4" : "Airy · 2",
        note(44, "รอตรงข้ามเส้นสั้น|Wait opposite the short curve"),
        note(45, "หลบปลายเส้น|Dodge the ends"),
        n,
      ),
    ),
  );
  lesson(21, branch("Tower · รอบแรก|First towers", 21, 22, 24), branch("ล่อกรวย|Bait cones", 21, 27, 24));
  lesson(30, branch("Donut ที่บอส|Boss donut", 30, 31), branch("Donut ที่ Void|Void donut", 32, 33));
  lesson(
    34,
    ...["กลาง|Center", "N / Z", "◇", "H"].map((label, i) =>
      branch(
        label,
        point(34 + 2 * i, 50, 65, "นับคู่ Void รอบนอก|Count the outer Void pairs"),
        point(
          35 + 2 * i,
          ...[
            [50, 58],
            [39, 61],
            [51, 55],
            [50, 72],
          ][i],
          "ไปที่ช่องว่าง|Move into the opening",
        ),
      ),
    ),
  );
  lesson(44, 44, 45, 46);
  // The tethers in the guide switch owners between the two sets.
  lesson(
    48,
    ...[
      ["สายแรก|First tether", "MT", "H1"],
      ["สายสอง|Second tether", "ST", "D1"],
      ["ไม่มีสาย|Untethered", "H2", "D2"],
    ].map(([label, a, b], i) =>
      branch(
        label,
        ...span(48, 59).map((n) => ({
          id: n,
          focus: n < 55 ? a : b,
          via:
            n === 50
              ? {
                  MT: [
                    [30, 33],
                    [37, 17],
                  ],
                  D3: [
                    [73, 68],
                    [65, 84],
                  ],
                }
              : n === 56
                ? { H1: [[68, 22]], D4: [[30, 78]] }
                : undefined,
        })),
      ),
    ),
  );
});

await fight("ex6-doomtrain", ({ lesson, src, copy }) => {
  const start = copy("ready", 2, { shapes: [], roles: pack(50, 47, 5) });
  lesson(
    2,
    branch("8 · Spread", note(start, "นับลูกบอล · 8 ลูก|Count the orbs · 8"), 2),
    branch("4 · Pairs", note(start, "นับลูกบอล · 4 ลูก|Count the orbs · 4"), 3),
  );
  for (const [n, finish] of [
    [4, 7],
    [8, 11],
  ]) {
    lesson(
      n,
      ...[2, 3].map((end, i) =>
        branch(pair[1 - i], n, n + 1, n + 2, (i === 0 && n === 4) || (i === 1 && n === 8) ? finish : end),
      ),
    );
  }
  // Show both follow-ups after either illustrated turret sequence.
  lesson(
    13,
    ...[0, 1, 2, 3].flatMap((combination) =>
      [0, 1].map((spread) => {
        const left = combination === 1 || combination === 3;
        const wind = combination === 1 || combination === 2;
        const call = wind ? "Windpipe" : "Express";
        return branch(
          (left ? "ซ้าย" : "ขวา") +
            " · " +
            call +
            " · " +
            (spread ? "แยก" : "คู่") +
            "|" +
            (left ? "Left" : "Right") +
            " · " +
            call +
            " · " +
            (spread ? "Spread" : "Pairs"),
          ...span(left ? 19 : 13, left ? 22 : 14),
          ...(wind ? [23, 24] : [15, 16]),
          (wind ? 25 : 17) + spread,
        );
      }),
    ),
  );
  lesson(
    28,
    ...[29, 30].map((n, i) =>
      branch(
        i ? "2 นัด · 3:3|2 shots · 3:3" : "3 นัด · Spread|3 shots · Spread",
        beat(n, "นับจำนวนครั้งที่ยิง|Count the shots", pack(50, 49, 5)),
        n,
      ),
    ),
  );
  lesson(34, ...span(34, 41));
  lesson(44, ...span(44, 51));
  const swapped = (target, from) => {
    const newScene = src(from);
    const base = src(target);
    return copy("alt" + target, target, {
      roles: newScene.roles,
      shapes: [
        ...base.shapes.filter((s) => s.t === "rect" && s.w >= 10),
        ...newScene.shapes.filter((s) => s.t !== "rect" || s.w < 10),
      ],
    });
  };
  const spread = swapped(60, 66),
    pairs = swapped(66, 60);
  for (const n of [52, 62]) {
    const normal = n === 52;
    lesson(
      n,
      ...pair.map((label, i) =>
        branch(
          label,
          note(n, i ? "จำไว้ · แยก 8 คน|Remember spread" : "จำไว้ · จับคู่|Remember pairs"),
          ...span(n + 1, normal ? 59 : 65),
          note(normal ? (i ? spread : 60) : i ? 66 : pairs, i ? "แยก 8 คน|Spread" : "จับคู่|Pair up"),
          ...span(normal ? 61 : 67, normal ? 61 : 70),
        ),
      ),
    );
  }
});

await fight("ex5-necron", ({ lesson, src, copy }) => {
  lesson(3, branch("แนวตั้ง|Vertical", 3, 4), branch("แนวนอน|Horizontal", 3, 5));
  const floor = src(3).arena;
  const center = copy("grip", 3, {
    arena: floor,
    roles: pack(50, 50),
    shapes: [rect([20, 50], 24, 82), rect([80, 50], 24, 82)],
  });
  lesson(
    6,
    ...[0, 1].map((i) => {
      const x = i ? 72 : 28;
      const grip = copy("grip" + i, 3, {
        shapes: [rect([x, 50], 56, 82), { t: "dot", at: [x, 13], r: 3, c: "#100e1b" }],
        roles: pack(100 - x, 50),
      });
      return branch(
        i ? "แขนดำขวา|Black right" : "แขนดำซ้าย|Black left",
        note(center, "รอในแถบกลาง|Wait in the middle"),
        note(grip, "ไปฝั่งแขนที่ไม่เรืองดำ|Move away from the dark arm"),
      );
    }),
  );
  // Move whole groups, preserving the west/east order within each pair.
  const mirror = [7, 8, 9].map((n) => {
    const scene = src(n);
    const roles = Object.fromEntries(
      seats.map((key, i) => {
        const [x, y] = scene.roles[seats[i ^ 1]];
        return [key, [100 - x, y]];
      }),
    );
    const flip = (p) => p && [100 - p[0], p[1]];
    return copy("west" + n, n, {
      roles,
      shapes: scene.shapes.map((s) => ({
        ...s,
        at: flip(s.at),
        from: flip(s.from),
        to: flip(s.to),
        rot: s.rot && -s.rot,
      })),
    });
  });
  lesson(7, branch("ดำตะวันออก|Black east", 7, 8, 9), branch("ดำตะวันตก|Black west", ...mirror));
  const combo = ["Out · 4:4", "Out · 2", "In · 4:4", "In · 2"];
  lesson(
    10,
    ...combo.map((label, i) =>
      branch(label, beat(10, "จำ In / Out ก่อน|Read in or out first", pack(50, 35)), 11 + i),
    ),
  );
  lesson(15, 15, 16, 17, 18);
  lesson(19, branch("X · T/H", 19, 20), branch("+ · DPS", 19, 21));
  lesson(
    25,
    ...[0, 1].map((i) =>
      branch(
        i ? "หลบลงใต้|Dodge south" : "หลบขึ้นเหนือ|Dodge north",
        beat(25, undefined, pack(50, 50)),
        26,
        beat(27, "ล่อแนวยิงกลางสนาม|Bait the lines at center", pack(50, 50, 2)),
        beat(27, i ? "ออกทางใต้|Dodge south" : "ออกทางเหนือ|Dodge north", pack(50, i ? 74 : 26, 3)),
      ),
    ),
  );
  // These four clean diagrams encode the independent attacks. Only the
  // fourth attack in a rotation resolves with partner or party stacks.
  lesson(
    28,
    ...["4:4", "คู่|Pairs"].map((label, k) =>
      branch(
        label,
        ...[36, 35, 34, 37].map((n, i) => ({
          id: n + k * 4,
          title: [
            "กลาง · ออก|Center · out",
            "Donut · เข้า|Donut · in",
            "วงกลม · ออก|Circle · out",
            "สองข้าง · เข้า|Sides · in",
          ][i],
        })),
      ),
    ),
  );
  lesson(
    42,
    ...combo.map((label, i) => branch(label, 42, 43, 44, 45, 46, 47, 48, note(i === 3 ? 49 : 11 + i, label))),
  );
  lesson(50, 50, 51, 52, 53, 54, 55);
});

await fight("ex4-zelenia", ({ lesson, src, copy }) => {
  const ready = copy("start", 3, { roles: pack(50, 49, 6), shapes: [] });
  lesson(
    3,
    ...[3, 4].map((n, i) =>
      branch(i ? "DPS" : "Tank / Healer", note(ready, "ดูว่าใครได้ Donut|Check who has donuts"), n),
    ),
  );
  lesson(6, branch("สีต่างกัน|Different colors", 7, 8, 9, 10), branch("สีเหมือนกัน|Same colors", 11, 12, 13, 14));
  lesson(16, 16, 17, 18, 19);
  lesson(
    21,
    ...[21, 22].map((n, i) =>
      branch(
        i ? "ทวนเข็ม|Counterclockwise" : "ตามเข็ม|Clockwise",
        point(n, 50, 50, "อ่านทิศหมุน|Read the rotation"),
        point(n, i ? 46 : 70, i ? 32 : 56),
      ),
    ),
  );
  lesson(24, branch("วงกลม|Circle", 25, 26, 27), branch("Donut", 28, 29, 30));
  lesson(31, branch("Tower · T/H", 31, 32), branch("Tower · DPS", 33, 34));
  // The second baiting group starts inside the donut. Exchange groups, not the cone pattern.
  const swapped = [35, 36, 37, 38, 39].map((n) => {
    const s = src(n);
    const roles = Object.fromEntries(Object.entries(s.roles).map(([k, p]) => [seats[seats.indexOf(k) ^ 4], p]));
    return copy("donut" + n, n, {
      roles,
      shapes: s.shapes.map((v) => (v.t === "text" && v.s === "D" ? { ...v, s: "THD" } : v)),
    });
  });
  lesson(
    35,
    branch("Donut · DPS", 35, 36, 37, 38, 39),
    branch(
      "Donut · T/H",
      ...swapped.map((id, i) =>
        note(
          id,
          [
            "T/H รับ Donut ทางใต้|T/H south with donuts",
            "DPS ล่อก่อน|DPS bait first",
            "T/H เข้ารับ|T/H bait",
            "DPS เข้ารับ|DPS bait",
            "T/H เข้ารับ|T/H bait",
          ][i],
        ),
      ),
    ),
  );
  lesson(40, 40, 41, 42, 43);
  lesson(44, ...span(44, 50));
  lesson(51, branch("Donut", 51, 52, 53), branch("วงกลม|Circle", 51, 54, 53));
  lesson(55, 55, 56, 57, 58);
});

await fight("ex3-queen-eternal", ({ lesson, src, copy }) => {
  const start = copy("start", 3, { shapes: src(3).shapes.slice(0, 1), roles: pack(50, 50) });
  lesson(
    2,
    ...["ตะวันตก|West", "ตะวันออก|East", "กลาง|Center"].map((label, k) =>
      branch(label, note(start, "ดูด้านที่พื้นบิดเบี้ยว|Watch for the distorted grid"), 3 + k),
    ),
  );
  lesson(
    7,
    ...["ลมไปซ้าย|Wind left", "ลมไปขวา|Wind right"].map((label, i) =>
      branch(
        label,
        7,
        8,
        9,
        10,
        11,
        12,
        beat(13, "ตั้งตัวฝั่งตรงข้ามลูกศร|Set up opposite your arrow", {
          T: [i ? 16 : 85, 78],
          D: [i ? 16 : 85, 17],
        }),
        beat(13, "รับแรงลมบนทางราบ|Land on the platform", { T: [i ? 64 : 36, 78], D: [i ? 64 : 36, 17] }),
      ),
    ),
  );
  lesson(16, 16, 17);
  lesson(19, 19, 20, 21);
  lesson(
    22,
    ...[
      ["สาย|Tether", 29, 8],
      ["วงใหญ่|Large AoE", 10, 43],
      ["Tower", 34, 31],
    ].map(([label, x, y]) =>
      branch(label, point(22, 34, 49, "ดูสัญญาณของตัวเอง|Check your marker"), point(23, x, y, label)),
    ),
  );
  lesson(24, 24, 25, 26, 27);
  lesson(
    31,
    branch("Flare · T/H", 31, 32, 33, 34, 36, 38),
    branch("Flare · DPS", 31, 32, 33, 35, 36, 38),
    branch("รวมกลาง|Stay together", 31, 32, 33, 37, 38),
  );
  // Single player examples follow the left bridge. Do not interpolate
  // diagonally through the gaps between platforms.
  const ice = (i, x, y, via) => beat(i, undefined, { P: [x, y] }, via);
  lesson(
    39,
    branch(
      "สายชุด 1|First tether",
      ice(39, 46, 72),
      ice(40, 34, 72),
      ice(41, 14, 13, [[20, 72]]),
      ice(42, 18, 17),
      ice(43, 15, 13),
      ice(44, 20, 18),
      ice(45, 21, 41),
      ice(46, 46, 64, [
        [21, 57],
        [46, 57],
      ]),
    ),
    branch(
      "สายชุด 2|Second tether",
      ice(39, 46, 57),
      ice(40, 48, 63),
      ice(41, 45, 58),
      ice(42, 46, 57),
      ice(43, 33, 57),
      ice(44, 14, 43, [[20, 57]]),
      ice(45, 33, 57, [[20, 57]]),
      ice(46, 47, 61),
    ),
  );
  lesson(48, 48, beat(49, undefined, undefined, { D1: [[20, 57]], D2: [[79, 57]] }), 50, 51);
  lesson(
    54,
    ...["เขียว · X|Green · X", "ฟ้า · 3 เกาะ|Blue · 3 islands", "เหลือง · 2 เกาะ|Yellow · 2 islands"].flatMap(
      (name, k) =>
        [0, 1].map((ccw) =>
          branch(
            name
              .split("|")
              .map((n) => (ccw ? "↺ " : "↻ ") + n)
              .join("|"),
            beat(
              start,
              ccw
                ? "ฉากหมุนทวนเข็ม · อ่านสีพื้นใหม่|Counterclockwise · read the incoming floor"
                : "ฉากหมุนตามเข็ม · อ่านสีพื้นใหม่|Clockwise · read the incoming floor",
              party([
                [30, 31],
                [70, 31],
                [30, 67],
                [70, 67],
                [32, 32],
                [68, 32],
                [32, 68],
                [68, 68],
              ]),
            ),
            { id: 55 + k, turn: ccw ? -1 : 1 },
          ),
        ),
    ),
  );
  lesson(60, 60, 61, 62, 63);
});

await fight("ex2-zoraal-ja", ({ lesson, src, copy }) => {
  const divide = beat(3, "อ่านรอยตัดก่อนออกจากกลาง|Read the cuts before leaving center", pack(50, 49, 3));
  lesson(
    3,
    branch("Forward", divide, beat(4, "เตรียมขยับไปด้านหน้าบอส|Prepare to move in front", pack(51, 43, 3)), 6),
    branch("Backward", divide, 4, 5),
  );
  lesson(10, 10, 11, 12, 13, 14);
  lesson(
    15,
    ...[
      [50, 67],
      [50, 56],
      [39, 56],
      [50, 67],
    ].map(([x, y], i) =>
      branch(
        "Sync " + (i + 1),
        point(i + 15, 50, 50, "ตรวจมุมใต้ก่อน|Check the south corner"),
        point(
          i + 15,
          x,
          y,
          [
            "มุมใต้|South",
            "ก่อนถึงมุมใต้|One tile up",
            "เลือกซ้ายหรือขวาตาม Half Full|Either side per Half Full",
            "มุมใต้|South",
          ][i],
        ),
      ),
    ),
  );
  lesson(
    20,
    branch(
      "แดง + ฟ้า|Red + blue",
      beat(20, undefined, pack(50, 50, 2.5)),
      beat(21, undefined, pack(50, 50, 2.5)),
      22,
      23,
    ),
    branch(
      "เขียว · ผลัก|Green · knockback",
      beat(20, undefined, pack(50, 50, 2.5)),
      beat(21, undefined, pack(50, 50, 2.5)),
      24,
      25,
    ),
    branch(
      "เขียว · กันผลัก|Green · immunity",
      beat(20, undefined, pack(50, 50, 2.5)),
      beat(21, undefined, pack(50, 50, 2.5)),
      24,
      beat(25, "Arm’s Length / Surecast", src(24).roles),
    ),
  );
  lesson(
    28,
    ...["Forward", "Backward"].map((label, i) => branch(label, 28, 29, 30, 31, 32, 33, i ? 35 : 34, 36, 37)),
  );
  // One contact per player. Everyone stays inside stack range of the line.
  const order = ["H1", "H2", "D4", "D3", "D2", "D1", "ST", "MT"];
  const edge = src(28)
    .shapes.filter((s) => s.t === "line" || s.t === "rect")
    .slice(0, 7);
  lesson(
    39,
    ...order.map((key, i) => {
      const x = 32 + i * 4.8,
        y = 50;
      const spots = pack(x + 9, y, 3);
      spots[key] = [x, y];
      return {
        id: copy("stack" + i, 28, {
          boss: [x, 35],
          shapes: [...edge, rect([x, y], 1.3, 43), ring([x, y], 17)],
          roles: spots,
        }),
        title: key + " แตะเส้น · รอดีบัฟหาย|" + key + " touches · wait for debuff expiry",
        focus: key,
      };
    }),
  );
  lesson(42, 42, 43, 44, 45);
  // Backward Half leaves the DPS platform intact. Only players who
  // did not take Aero III before the line stack can cross afterwards.
  const flip = ([x, y]) => [101 - x, 99 - y];
  const reverse = [47, 50, 51, 52, 53].map((n) => {
    const scene = src(n);
    return copy("back" + n, n, {
      roles: party(seats.map((_, i) => flip(scene.roles[seats[i ^ 4]]))),
      shapes: scene.shapes.map((s) => ({
        ...s,
        at: s.at && flip(s.at),
        from: s.from && flip(s.from),
        to: s.to && flip(s.to),
        dir: s.dir === undefined ? undefined : s.dir + 180,
      })),
    });
  });
  lesson(
    46,
    branch("Forward", 46, 47, 48, 50, 51, 52, 53),
    branch(
      "Backward",
      46,
      note(reverse[0], "T/H ข้ามไปฝั่ง DPS|T/H cross to DPS"),
      49,
      reverse[1],
      reverse[2],
      note(reverse[3], "DPS เข้าลม · T/H อยู่ฝั่งเดิม|DPS take the wind, T/H stay"),
      reverse[4],
    ),
  );
  lesson(
    55,
    branch("Out → In", 28, 29, 30, 31, 56, 57, 60, 61),
    branch("In → Out", 28, 29, 30, 31, 58, 59, 60, 61),
  );
});

await fight("ex1-valigarmanda", ({ lesson, src, copy }) => {
  const stage = (name, n, shapes, roles) => copy(name, n, { shapes, roles });
  const arc = (right) =>
    [0, 1, 2].flatMap((i) =>
      Array.from({ length: 15 }, (_, k) => {
        const p = (j) => [
          right
            ? 83 - 22 * i - 12 * Math.sin((Math.PI * j) / 15)
            : 17 + 22 * i + 12 * Math.sin((Math.PI * j) / 15),
          18 + j * 4.3,
        ];
        return { t: "line", from: p(k), to: p(k + 1), c: "#68ceff", wd: 1.1 };
      }),
    );
  const ice = [circle([23, 49], 19), circle([77, 49], 19), circle([50, 73], 17)];
  const start = stage("start", 6, [], pack(50, 46));
  lesson(
    2,
    ...[0, 1].map((i) =>
      branch(
        i ? "ขวา → ซ้าย|Right → left" : "ซ้าย → ขวา|Left → right",
        point(
          stage("arc" + i, 6, arc(i)),
          i ? 68 : 32,
          31,
          i ? "เริ่มหน้า B|Start at B" : "เริ่มหน้า A|Start at A",
        ),
        point(stage("ice", 6, ice), 50, 27, "เข้ากลางวงเป้าบอส|Move into the hitbox"),
      ),
    ),
  );
  lesson(
    6,
    ...["ลม · Donut|Wind · Donut", "แขน · ใต้|Arms · South", "ปาก · มุมเหนือ|Mouth · North corners"].map(
      (label, i) => branch(label, note(start, "ดูท่าบอส|Watch the boss"), 6 + i),
    ),
  );
  lesson(10, 10, 11, 12, 13, 14, 15);
  lesson(16, 16, 17, 18, 19, 20);
  lesson(23, 23, 24, 25);
  lesson(
    29,
    ...[29, 30].map((n, i) =>
      branch(
        i ? "ตกตะวันตก|West first" : "ตกตะวันออก|East first",
        n,
        beat(n, "ไปทำลายขนที่ 2|Destroy feather 2", Object.fromEntries(seats.map((k) => [k, src(n).roles[k][1]]))),
      ),
    ),
  );
  const swap = copy("swap", 32, {
    roles: party([0, 1, 2, 3, 4, 5, 6, 7].map((i) => src(32).roles[seats[i ^ 4]])),
  });
  lesson(
    32,
    ...[0, 1].map((i) =>
      branch(
        i ? "สายฟ้า · DPS|Lightning · DPS" : "สายฟ้า · T/H|Lightning · T/H",
        note(i ? swap : 32, "สายฟ้าอยู่ช่องกลาง น้ำแข็งอยู่มุม|Lightning inside, ice at corners"),
        note(i ? 32 : swap, "สลับกับคู่ของคุณ|Swap with your partner"),
      ),
    ),
  );
  lesson(
    36,
    ...[0, 1].map((i) => {
      const y = i ? 74 : 27;
      return branch(
        i ? "ลอยด้านล่าง|South tiles" : "ลอยด้านบน|North tiles",
        point(start, 50, 50, "เช็กแนวยิงด้านข้าง|Check the side lanes"),
        point(
          stage("lift" + i, 33, [
            rect([50, 100 - y], 92, 22),
            rect([18, y], 22, 21, "#29cb85"),
            rect([82, y], 22, 21, "#29cb85"),
          ]),
          18,
          y,
          "ยืนบนช่องเขียวนอกแนวยิง|Stand on green outside the line",
        ),
      );
    }),
  );
  lesson(
    41,
    ...[41, 42].map((n, i) =>
      branch(
        i ? "B" : "A",
        point(start, 50, 50, "ดูวงเวทน้ำแข็ง|Check ice sigils"),
        point(n, i ? 67.7 : 32.4, 34),
      ),
    ),
  );
  lesson(
    44,
    ...[0, 1].map((i) =>
      branch(
        i ? "หิมะจากขวา|From right" : "หิมะจากซ้าย|From left",
        point("ice", 50, 27, "หลบวงน้ำแข็ง|Dodge the ice"),
        point(
          stage("snow" + i, 6, [...ice, rect([i ? 75 : 25, 51], 50, 70)]),
          i ? 42 : 58,
          25,
          "ขยับออกจากฝั่งหิมะถล่ม|Step off the avalanche side",
        ),
      ),
    ),
  );
  lesson(
    33,
    ...["Donut", "วงกลม|Circle", "กรวย|Cone"].map((label, i) =>
      branch(label, note(start, "ดูท่าบอส|Watch the boss"), 33 + i),
    ),
  );
  lesson(49, 10, 11, 12, 13, 14, 15);
});

await fight("arkveld", ({ lesson, src, copy }) => {
  const mid = [50.5, 52];
  const arena = (id, shapes, boss = mid) => copy(id, 13, { boss, shapes });
  const sides = [0, 1].map((i) => arena("hand" + i, [rect([i ? 71 : 30, 52], 41, 83)]));
  lesson(
    3,
    ...[0, 1].map((i) =>
      branch(
        i ? "ขวาก่อน|Right first" : "ซ้ายก่อน|Left first",
        point(sides[i], i ? 35 : 65, 62, "หลบฝั่งตรงข้ามมือที่ยก|Dodge opposite the raised arm"),
        point(sides[1 - i], i ? 65 : 35, 62, "ข้ามไปหลบครั้งที่สอง|Cross for the second hit"),
      ),
    ),
  );
  lesson(4, branch("ขาว|White", 6, 7, 4), branch("แดง|Red", note(6, "รอดูสีทางพุ่ง|Read the charge color"), 5));
  const drop1 = circle([72, 44], 10),
    drop2 = circle([55, 58], 10);
  lesson(
    8,
    point(arena("drop1", [drop1, rect([51, 25], 67, 10)], [50, 12]), 72, 44, "วางวงแรก|Drop first AoE"),
    point(
      arena("drop2", [drop1, drop2, rect([51, 42], 78, 10)], [50, 12]),
      55,
      58,
      "หลบแนวเส้นพร้อมวางวงที่สอง|Move with the line and drop the second",
    ),
    point(
      arena("drop3", [drop2, rect([51, 76], 67, 10)], [50, 12]),
      38,
      45,
      "หลบกลับหลังแนวที่ผ่านไป|Move behind the line",
    ),
  );
  const rush = [
    [30, 32],
    [74, 44],
    [42, 72],
  ];
  lesson(
    9,
    ...rush.map((p, i) =>
      point(arena("rush" + i, [circle(p, 14)], p), 58, 63, "รอข้างจุดที่ 3|Wait beside the third landing"),
    ),
    point(
      arena("inside", [{ t: "donut", at: rush[2], r: 58, r2: 13, c: "#ff9d39", o: 0.58 }], rush[2]),
      42,
      72,
      "เข้าที่เท้าบอส|Move under the boss",
    ),
  );
  const end = party([
    [28, 42.5],
    [73, 60],
    [27, 60],
    [76, 43],
    [34, 65.5],
    [58.5, 74.5],
    [44.5, 28.5],
    [69, 38],
  ]);
  lesson(
    13,
    ...[14, 13].map((n, i) =>
      branch(
        i ? "ตะวันตก / ตะวันออก|West / east" : "เหนือ / ใต้|North / south",
        beat(n, "รวมกลาง วางวงแรก|Bait first AoEs at center", pack(50, 52)),
        beat(n, "ออกไปวางวงที่สอง|Drop the second outside", { ...src(16).roles, ...src(20).roles }),
        beat(n, "ตีใกล้กลับกลาง ตีไกลไปขอบ|Melee return, ranged to the edge", {
          ...src(15).roles,
          ...src(21).roles,
        }),
        beat(
          n,
          "DPS ลง Tower เล็ก · Healer ช่วยเติม|DPS soak small towers, healers fill gaps",
          i ? end : src(18).roles,
        ),
      ),
    ),
  );
  // The numbered Clamorous Chase is rendered by NumberDiagram.
  lesson(
    32,
    ...[0, 1].map((i) =>
      branch(
        i ? "ไม่มีมาร์ก|Unmarked" : "มีมาร์ก|Marked",
        point(32, i ? 31 : 71, 18),
        point(33, 30, 19),
        point(34, 32, 18),
        35,
        36,
        point(37, 31, 19),
        38,
      ),
    ),
  );
  lesson(
    41,
    ...[0, 1, 2, 3].map((k) =>
      point(
        arena(
          "exa" + k,
          [0, 1, 2].flatMap((j) =>
            [0, 1].map((m) => circle([78 - k * 15 + (j % 2) * 10 + m * 38, 36 + 16 * j], 7)),
          ),
          [50, 12],
        ),
        [37, 37, 51, 62][k],
        [52, 36, 36, 36][k],
        k < 2
          ? "รอให้ระเบิดผ่าน ระวังผลึก|Wait for the blast and check crystals"
          : "เข้าช่องที่ระเบิดไปแล้ว|Step into the cleared lane",
      ),
    ),
  );
});

// Keep the small index in the reader. Load positions only on supported guides.
const write = (file, object) =>
  writeFileSync("lib/guides/" + file + ".json", JSON.stringify(object).replaceAll('},"', '},\n"') + "\n");
write("extremeIndex", chapters);
write("extremePlans", rows);
