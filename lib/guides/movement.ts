import { SEATS, inLang, type Point, type Seat, type StepRow } from "./index";

/** Only reviewed sequences are playable. Guide pictures can be alternative outcomes,
 * conditional assignments, or different perspectives of the same moment. */
const examples = {
  "cyclonic-break": { slug: "fru", order: ["spread", "แรก", "น้ำเงิน", "แดง", "ที่ 3", "ที่ 4"], fixed: [0, 1, 2, 3, 4, 5] },
  "raw-steel-trophy-raw-steel": { slug: "m11s", order: ["ขวาน", "เคียว"], fixed: [0] },
  "trophy-weapons-assault-evolved": { slug: "m11s", order: ["กฎ", "①", "②", "เคียว", "ดาบ", "ขวาน"], fixed: [3, 4] },
  "dance-of-domination-trophy": { slug: "m11s", order: ["①", "②"], fixed: [1] },
} as const;
export type Example = keyof typeof examples;

export function exampleFor(slug: string, anchor: string | undefined, steps: StepRow[]): Example | null {
  if (!anchor || !Object.hasOwn(examples, anchor)) return null;
  const key = anchor as Example;
  const recipe = examples[key];
  if (slug !== recipe.slug || steps.length !== recipe.order.length ||
      steps.some((s, i) => s.plan || !s.name.includes(recipe.order[i]))) return null;
  const valid = (step: StepRow, seat: Seat) => {
    const points = step.spots[seat]?.at;
    return points?.length === 1 && points[0].length === 2 && points[0].every(n => Number.isFinite(n) && n >= 0 && n <= 100);
  };
  if (key === "raw-steel-trophy-raw-steel" && (!valid(steps[1], "MT") || !valid(steps[1], "ST"))) return null;
  return recipe.fixed.every(i => SEATS.every(seat => valid(steps[i], seat))) ? key : null;
}

export type Formation = Record<Seat, Point>;

/** Reader steps describe alternative outcomes as well as points in time.
 * The opening overviews show the sequence. Later diagrams repeat just the
 * transition being explained, keeping the surrounding article stationary. */
export function planForStep(key: Example, index: number, red = false) {
  switch (key) {
    case "cyclonic-break": {
      const beat = [0, 1, 2, 2, 3, 4][index];
      return { first: beat, last: index === 0 ? 4 : beat, alternate: index === 3 || (index !== 2 && red) };
    }
    case "raw-steel-trophy-raw-steel":
      return { first: 0, last: 2, alternate: index === 1 };
    case "trophy-weapons-assault-evolved":
      return { first: Math.max(0, index - 1), last: index === 0 ? 4 : index - 1, alternate: false };
    case "dance-of-domination-trophy":
      return { first: index === 0 ? 0 : 2, last: index === 0 ? 1 : 2, alternate: false };
  }
}

export type Effect = "ready" | "cleave" | "spread" | "pairs" | "return" | "swap"
  | "axe" | "scythe" | "weapons" | "face" | "donut" | "cross" | "center" | "lines" | "safe";

export interface Beat {
  effect: Effect;
  title: string;
  tip: string;
  seconds: number;
  roles: Formation;
  boss: Point;
  facing: number;
}

export function formation(point: (seat: Seat) => Point): Formation {
  return Object.fromEntries(SEATS.map(s => [s, point(s)])) as Formation;
}

/** Coordinates are percentages of the guide frame. FRU is 1:1, M11S is 4:3.
 * Fixed positions come from the selected guide. Loose stacks are illustrative
 * formations taken from the corresponding scripts/guides/data diagrams. */
export function movement(key: Example, steps: StepRow[], alternate: boolean, seat: Seat, lang: string) {
  const say = (th: string, en: string) => inLang(lang, th, en);
  const fixed = (i: number) => formation(s => steps[i].spots[s]!.at![0]);
  const cue = (i: number) => {
    const spot = steps[i].spots[seat];
    return inLang(lang, spot?.say, spot?.say_en);
  };
  const beats: Beat[] = [];
  const add = (effect: Effect, title: string, tip: string, seconds: number, roles: Formation,
    boss: Point = [50, 50], facing = 0) => beats.push({ effect, title, tip, seconds, roles, boss, facing });
  let variants: string[] = [];
  const tank = seat === "MT" || seat === "ST";

  if (key === "cyclonic-break") {
    variants = [say("สายฟ้า · แยก", "Lightning · Spread"), say("ไฟ · จับคู่", "Fire · Pairs")];
    const partner = { MT: "D3", ST: "D2", H1: "D1", H2: "D4", D1: "H1", D2: "ST", D3: "MT", D4: "H2" }[seat];
    const clockwise = !alternate || seat.startsWith("D");
    const out = ["H1", "H2", "ST", "D3", "D4"].includes(seat);
    const turn = clockwise ? say("หมุนตามเข็ม", "Move clockwise") : say("หมุนทวนเข็ม", "Move counterclockwise");
    add("ready", say("ตั้งตำแหน่ง", "Clock positions"),
      say("ยืนตามจุดรอบบอส สังเกตสีมังกร", "Take your clock position and check the dragon’s color."), 2.6, fixed(0));
    add("cleave", say("ฟันครั้งที่ 1", "First cleaves"),
      say("รับ cleave ที่จุดเดิม รอให้บอสฟันก่อนขยับ", "Take the first cleave in place. Wait for the hit before moving."), 2.5, fixed(1));
    add(alternate ? "pairs" : "spread", alternate ? say("ฟันครั้งที่ 2 · จับคู่", "Second cleaves · Pairs") : say("ฟันครั้งที่ 2 · แยกยืน", "Second cleaves · Spread"),
      turn + (alternate ? say(` ไปรับ stack กับ ${partner}`, ` and stack with ${partner}.`)
        : out ? say(" ถอยออกอีกนิดให้พ้นวงของคนอื่น", " and step further out of other players’ circles.")
          : say(" เข้าช่องว่าง แยกวงจากคนอื่น", " into the gap and spread.")), 4, fixed(alternate ? 3 : 2));
    add("return", say("ฟันครั้งที่ 3", "Third cleaves"),
      say("กลับจุดเริ่มต้น หลบแนวฟันที่ตำแหน่งก่อนหน้า", "Return to your clock spot, away from the last cleave lines."), 3.4, fixed(4));
    add("swap", say("ฟันครั้งที่ 4 · สลับแทงก์", "Fourth cleaves · Tank swap"),
      seat === "MT" ? say("หลบตามเข็ม เปิดสกิลลดดาเมจรับ Powder Mark Trail", "Move clockwise and mitigate Powder Mark Trail.")
      : seat === "ST" ? say("หลบตามเข็ม แล้วดึงบอสต่อจาก MT", "Move clockwise and take aggro from MT.")
      : say("หลบตามเข็มอีกครั้ง ระวัง Powder Mark Trail ที่ MT", "Dodge clockwise again. Watch for Powder Mark Trail on MT."), 3.6, fixed(5));
  } else {
    const behind: Formation = {
      MT: [50, 38], ST: [49.5, 63], H1: [46.4, 59], H2: [46.4, 63],
      D1: [49.5, 59], D2: [52.6, 59], D3: [52.6, 63], D4: [49.5, 67],
    };
    if (key === "raw-steel-trophy-raw-steel") {
      variants = [say("ขวาน · Axe", "Axe"), say("เคียว · Scythe", "Scythe")];
      const scythe: Formation = { MT: steps[1].spots.MT!.at![0], ST: steps[1].spots.ST!.at![0],
        H1: [47.4, 64.5], D1: [50.5, 64.5], D2: [53.6, 64.5],
        H2: [47.4, 68.5], D4: [50.5, 68.5], D3: [53.6, 68.5] };
      add("ready", say("ดูอาวุธของบอส", "Read the weapon"),
        tank ? say("อยู่หน้าบอส ให้แทงก์ถือ aggro อันดับ 1 และ 2", "Stay in front. Tanks need first and second aggro.")
             : say("เริ่มหลังบอส ดูว่าเป็นขวานหรือเคียว", "Start behind the boss. Check for axe or scythe."), 2.8,
        { ...behind, MT: [46, 38], ST: [54, 38] });
      const target = alternate ? scythe : fixed(0);
      const line = cue(alternate ? 1 : 0) || say("รวมกับกลุ่มหลังบอส รักษาระยะจากแทงก์", "Group behind the boss, away from the tanks.");
      add("ready", say("เข้าตำแหน่ง", "Move into position"), line, 3.4, target);
      add(alternate ? "scythe" : "axe", alternate ? say("รับกรวยหน้าและหลัง", "Front and rear cones") : say("รับวง AoE", "Circular AoEs"),
        line, 2.8, target);
    } else if (key === "trophy-weapons-assault-evolved") {
      add("weapons", say("หาอาวุธทั้งสาม", "Locate the weapons"),
        say("ตัวอย่างนี้เริ่มที่เคียว ตามด้วยดาบและขวาน", "This example starts at the scythe, then sword and axe."), 2.6, behind);
      add("face", say("ดูทิศที่บอสหัน", "Watch the boss turn"),
        say("บอสหันไปหาเคียว เตรียมตามเข้าไปชิดบอส", "The boss turns to the scythe. Get ready to follow."), 2.4, behind, [50, 50], -64);
      add("donut", say("เคียว · แยก 8 ทิศ", "Scythe · Eight-way spread"),
        cue(3) || say("เข้าวงในแล้วแยกตามทิศบอส", "Move inside and spread relative to the boss."), 4.3, fixed(3), [30.5, 39], -64);
      add("cross", say("ดาบ · แบ่งกลุ่ม 4 ต่อ 4", "Sword · Two light parties"),
        cue(4) || say("แยกกลุ่มหลบกากบาท", "Split into groups outside the cross."), 4.7, fixed(4), [69, 33], 83);
      add("center", say("ขวาน · รวม 8 คน", "Axe · Full stack"),
        say("หลบวงรอบบอสแล้วรวมกลางสนาม", "Avoid the circle and stack in the middle."), 4.2,
        { MT: [49,46], ST: [52,46], H1: [55,46], H2: [49,50], D1: [52,50], D2: [55,50],
          D3: [50.5,54], D4: [53.5,54] }, [56, 78], 202);
    } else {
      add("ready", say("เตรียมรับดาเมจ", "Prepare for raid damage"),
        say("ใช้สกิลลดดาเมจระหว่างบอสฟันสนาม", "Mitigate the raid damage while the boss marks the floor."), 2.5, behind);
      add("lines", say("หาจุดปลอดภัยริมขอบ", "Find the safe edge"),
        say("ถือฝั่งที่มีช่องปลอดภัยริมขอบเป็นเหนือ ภาพนี้อยู่ด้านบน", "Treat the safe edge as north. Here it is at the top."), 3, behind);
      add("safe", say("แบ่งคู่เข้าช่องปลอดภัย", "Pair up in the gaps"),
        cue(1) || say("แยกยืนคู่ละช่อง", "Take one gap per pair."), 5, fixed(1), [50, 51]);
    }
  }
  const duration = Math.round(beats.reduce((sum, beat) => sum + beat.seconds, 0) * 100) / 100;
  return { beats, variants, duration, round: key === "cyclonic-break" };
}
