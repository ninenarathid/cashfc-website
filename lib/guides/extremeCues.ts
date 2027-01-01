import { guideClips, type StepRow } from "./index";

type Cue = [keyof typeof guideClips, string, string];
const extras: Record<string, Record<number, Cue>> = {
  "ex7-enuo": {
    15: [
      "ex7-175",
      "ถ้าชื่อร่ายเป็น Airy ให้หาคู่แล้วไปประจำทิศ ยึดทิศเหนือของสนามแม้บอสหันไปทางอื่น",
      "For Airy, meet your partner in your assigned direction. Use true north even if the boss turns.",
    ],
    16: ["ex7-310", "ถ้าเป็น Dense ให้แยกกลุ่ม MT ไปตะวันตก และกลุ่ม ST ไปตะวันออก",
      "For Dense, move west with MT or east with ST."],
  },
  "ex6-doomtrain": {
    53: [
      "ex6-691",
      "ดูป้อมที่เรืองแสง แล้วใช้กำแพงบังแนวยิง",
      "Watch which turrets light up and put a wall between you and their shots.",
    ],
    63: [
      "ex6-757",
      "ดูวงที่ขึ้นบนผู้เล่น แล้วแยก Tank สองคนออกจากกลุ่มหกคน",
      "Watch the circles appear. Separate the tanks from the group of six.",
    ],
  },
  "ex5-necron": {
    15: [
      "ex5-221",
      "ดูตำแหน่งมือกับบ่อหลังแยกยืน เตรียมออกจากแนวยิง",
      "After spreading, watch the hands and pools and get ready to dodge the lines.",
    ],
  },
  "ex3-queen-eternal": {
    16: ["ex3-191", "สังเกตแนวลำแสงที่แยกออกจากบอส รับคนละเส้น", "Watch the beams fan out. Take one each."],
    48: [
      "ex3-595",
      "ดูแท่งน้ำแข็งพุ่งตามสาย แล้วส่งต่อให้ Tank รับ",
      "Watch the ice rush along the tether and hand it off to the tanks.",
    ],
  },
  "ex2-zoraal-ja": {
    15: [
      "ex2-131",
      "ดูขอบสีฟ้าของพื้นรอบนอกที่ Sync เลือก",
      "Look for the blue borders on the outer platforms selected by Sync.",
    ],
  },
  "ex1-valigarmanda": {
    32: [
      "ex1-822",
      "เช็กช่องสีเขียวและดีบัฟ ก่อนสลับที่กับคู่",
      "Check the green tiles and your debuff before swapping with your partner.",
    ],
  },
};

// Follow a visual tell through to its resolution. A step may have several
// clips, each with its own caption, credit and link to that exact moment.
const sequence: Record<string, Record<number, Cue[]>> = {
  "ex6-doomtrain": {
    2: [["ex6-95", "หลังท่าขบวนรถจบ แยกยืนให้ครบ 8 จุด สายฟ้าจะลงแยกคน อย่าวิ่งกลับกลางจนกว่าจะโดนดาเมจ",
      "After the train attack, spread to eight positions. Wait for the individual lightning hits before regrouping."]],
    3: [["ex6-71", "รอให้ท่าขบวนรถจบแล้วซ้อนกับคู่ที่จุดนัดหมาย สายฟ้าลงหนึ่งครั้งต่อคู่ ค่อยแยกหลังรับดาเมจ",
      "Once the train attack finishes, stand with your partner. Wait for the shared lightning hit before separating."]],
    4: [["ex6-68", "หลังถูกผลัก ให้ดูแนวยิงอีกครั้ง ลำแสงยิงตรงตามชั้นของวง อย่าข้ามแนวจนแสงหาย",
      "After the knockback, check your lane. Each beam fires at its ring’s height. Wait for it to clear before crossing."]],
    8: [["ex6-93", "หลังแรงดูดหยุด อย่าเพิ่งออกจากหลังบล็อก รอพื้นที่หน้าขบวนระเบิดก่อนวิ่งไปทำ Overdraught",
      "When the pull stops, stay behind the block until the front of the train explodes. Then resolve Overdraught."]],
  },
  "ex7-enuo": {
    5: [["ex7-134", "ดูขอบวงสีส้มที่แผ่จากปลายลูกศร ข้ามไปฝั่งตรงข้าม Void ให้พ้นขอบวงก่อนเข้าแถว",
      "Follow the orange edge expanding from the arrow’s destination. Clear the circle opposite the Void before lining up."]],
    15: [["ex7-178", "กรวยแยกออก 4 ทิศ ยืนซ้อนกับคู่ตัวเองจนลำแสงผ่าน อย่าล้ำเข้าไปในกรวยข้าง ๆ",
      "Four cones fan out. Stay with your partner until the beams clear and avoid overlapping the next pair."]],
    16: [["ex7-313", "ลำแสงออกสองฝั่ง ให้ครบฝั่งละ 4 คนก่อนโดน อย่าข้ามกลางระหว่างท่า",
      "The beams hit both sides. Have four players on each side before the hit and stay there until it clears."]],
  },
  "ex5-necron": {
    11: [["ex5-649", "ตอนแนวกลางระเบิด ให้ยืนรวมกลุ่มสี่คนด้านข้าง รอรับลำแสงก่อนกลับกลาง",
      "Stay in two groups of four on the sides during the center hit. Return only after the beams resolve."]],
  },
  "ex4-zelenia": {
    3: [["ex4-77", "ดูตอนวงแรกหาย คนที่ได้วงกลมออกจากจุด ส่วนคนที่ได้ Donut อยู่รับ Tower ต่อ",
      "Watch the first circles disappear. Circle players leave their spots while donut players stay for the towers."]],
  },
  "ex3-queen-eternal": {
    4: [
      ["ex3-53", "สังเกตตารางด้านขวาของภาพที่เริ่มบิดเบี้ยว เตรียมออกจากฝั่งตะวันออก",
        "Watch the grid distort on the right. Move off the east side."],
      ["ex3-56", "พื้นที่แตกเป็นพัดออกทางตะวันออก ยืนในส่วนที่พื้นยังเป็นตารางปกติ",
        "The east fan breaks up into pixels. Stay on the intact part of the grid."],
      ["ex3-61", "พอพัดหายจะตามด้วยลำแสงสองเส้น อยู่กับกลุ่มตัวเองจนลำแสงผ่าน",
        "Two beams follow the fan. Stay with your group until both clear."],
    ],
  },
  "ex2-zoraal-ja": {
    5: [
      ["ex2-62", "Backward Half ให้มองหาดาบด้านที่ไม่เรือง ไปด้านหลังบอสฝั่งนั้น",
        "For Backward Half, find the unlit blade and move behind the boss on that side."],
      ["ex2-68", "หยุดในช่องว่างระหว่างรอยตัด รอให้ทั้งครึ่งสนามและเส้น X ระเบิดก่อนขยับ",
        "Stand in a gap between the cuts. Wait for both the half-room hit and X lines to resolve."],
    ],
    6: [
      ["ex2-50", "Forward Half ไปด้านหน้าบอสฝั่งดาบเรือง เช็กเส้นเหลืองบนพื้นก่อนหยุด",
        "For Forward Half, move in front on the glowing blade side. Check the yellow cuts before stopping."],
      ["ex2-55", "ดูแนว X ที่ยิงผ่านจุดยืน รอให้เส้นหายก่อนเดินกลับเข้าหาบอส",
        "The X fires along the cuts. Let it clear before moving back to the boss."],
    ],
  },
  "ex1-valigarmanda": {
    6: [["ex1-273", "ตอนวงด้านนอกติดสีส้ม ให้เข้าไปอยู่ในช่องกลมตรงกลางจนวงระเบิด",
      "The outer floor turns orange. Stay in the clear center until the donut resolves."]],
    7: [["ex1-282", "มองขอบวงใหญ่ใต้ตัวบอส ถอยไปทางใต้ให้พ้นเส้นสีส้มก่อนหยุด",
      "Find the edge of the large circle under the boss. Move south beyond the orange line."]],
    8: [["ex1-265", "กรวยพาดลงกลางสนาม ขยับเฉียงไปทางมุมเหนือให้พ้นขอบกรวย",
      "The cone covers the middle. Move diagonally toward a north corner, clear of the cone."]],
  },
  arkveld: {
    3: [["ark-47", "หลังใบมีดแรกฟาด ให้ข้ามไปฝั่งที่เพิ่งโดนทันทีเพื่อหลบอีกข้าง",
      "Cross to the side that was just hit as soon as the first blade lands. The opposite side is next."]],
    4: [["ark-120", "แนวสีขาวระเบิดตรงกลาง ยืนกับกลุ่มด้านข้างจนรอยแยกหาย",
      "The white fissure erupts down the middle. Hold your group on the side until it clears."]],
    5: [
      ["ark-58", "มองรอยแยกสีแดงกลางสนาม เตรียมเข้าแนวเดียวกับรอยแยก",
        "Spot the red fissure across the arena. Line up with it."],
      ["ark-61", "สองข้างระเบิด เหลือแนวกลางปลอดภัย แบ่งสองกลุ่มตามแนวนี้",
        "Both outer lanes erupt. Split into two groups along the safe middle lane."],
    ],
  },
};

function clip([key, say, say_en]: Cue) {
  const { width: w, height: h, ref: url, by } = guideClips[key];
  return { path: "", w, h, say, say_en, url, by };
}

export function withExtraCue(slug: string, step: StepRow) {
  const extra = extras[slug]?.[step.sort];
  const refs = !step.refs.length && extra ? [clip(extra)] : step.refs;
  const more = sequence[slug]?.[step.sort]?.map(clip).filter((r) => !refs.some((ref) => ref.url === r.url));
  if (more?.length) return { ...step, refs: [...refs, ...more] };
  return refs === step.refs ? step : { ...step, refs };
}

// In these sequences both orb counts resolve on the same page. Keep the
// chosen pattern through the intervening steps. The authored diagram is
// the first option for Express and late turrets, the second for the others.
export function defaultOverdraught(slug: string, first: number) {
  if (slug !== "ex6-doomtrain") return;
  if (first === 4 || first === 52) return 0;
  if (first === 8 || first === 62) return 1;
}

/** Repeat a tell where its condition resolves. Reuse the whole reference
 * so its still, captions, video credit and timecode stay together. */
export function readerStep(slug: string, step: StepRow, guide: StepRow[], pattern?: number): StepRow {
  const n = step.sort;
  const row = (sort: number) => guide.find((s) => s.sort === sort);
  const base = withExtraCue(slug, step);
  function borrow(sort: number, only?: keyof typeof guideClips) {
    const source = row(sort);
    if (!source) return base;
    const refs = withExtraCue(slug, source).refs.filter((r) =>
      (!only || r.url === guideClips[only].ref) && !base.refs.some((ref) => ref.url === r.url),
    );
    return refs.length ? { ...base, refs: [...refs, ...base.refs] } : base;
  }
  if (slug === "ex1-valigarmanda" && n >= 33 && n <= 35) return borrow(n - 27);
  if (slug === "ex7-enuo" && n >= 7 && n <= 10) {
    if (!(n % 2)) return borrow(6);
    const circle = borrow(5);
    return { ...circle, refs: circle.refs.filter((r) => r.url) };
  }
  if (slug === "ex5-necron" && n >= 11 && n <= 14) return borrow(10, n <= 12 ? "ex5-188" : "ex5-148");
  if (slug !== "ex6-doomtrain") return base;
  if (n === 17 || n === 25) return borrow(3);
  if (n === 18 || n === 26) return borrow(2);
  if (pattern === undefined) return base;
  if (n === 52 || n === 62) {
    const cue = row(pattern === 0 ? 3 : 2);
    return cue ? { ...base, refs: [...cue.refs, ...base.refs] } : base;
  }
  if (![7, 11, 60, 66].includes(n)) return base;
  const early = n === 7 || n === 11;
  const pairs = pattern === (early ? 1 : 0);
  const cue = row(pairs ? 3 : 2);
  if (!cue) return base;
  const originalPairs = n === 11 || n === 60;
  if (pairs === originalPairs) return borrow(cue.sort);
  // Alternate layouts use the same source diagrams as build-extreme.mjs.
  const diagram = early ? cue : row(pairs ? 60 : 66);
  if (!diagram) return base;
  return {
    ...step,
    id: diagram.id, picture: diagram.picture, pic_w: diagram.pic_w, pic_h: diagram.pic_h,
    ring: diagram.ring, spots: diagram.spots, refs: borrow(cue.sort).refs,
    name: step.name.split(" (")[0] + " · " + cue.name,
    name_en: step.name_en && step.name_en.split(" (")[0] + " · " + cue.name_en,
    note: step.note && step.note.split("\n")[0] + "\n" + cue.name,
    note_en: step.note_en && step.note_en.split("\n")[0] + "\n" + cue.name_en,
  };
}
