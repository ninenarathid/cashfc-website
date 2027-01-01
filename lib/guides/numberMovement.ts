import spots from "./numberSpots.json";
import { inLang, type Point, type StepRow } from "./index";

export type NumberPlan = keyof typeof spots;
export const NUMBERS = [1,2,3,4,5,6,7,8];
export const LANDINGS = ["B","3","C","4","D","1","A","2"];

export function numberedPlan(slug: string, anchor: string | undefined, steps: StepRow[]): NumberPlan | null {
  if (slug === "tea" && anchor === "limit-cut" && steps.length === 13) {
    const strategy = steps[2].plan?.slice(0,4);
    if (strategy === "1211" || strategy === "1256") return strategy;
  }
  if (slug === "tea" && anchor === "wormhole-formation" && steps[1]?.name.startsWith("①")) return "wormhole";
  if (slug === "arkveld" && anchor === "clamorous-chase" && steps.length === 8) return "chase";
  if (slug === "dmu" && anchor === "ultima-blaster" && steps.length === 2) return "blaster";
  return null;
}

export function hasNumberMap(plan: NumberPlan, i: number) {
  if (plan === "wormhole") return i <= 10;
  if (plan === "blaster") return i === 1;
  if (plan === "1211" || plan === "1256") return i !== 1;
  return true;
}

export interface NumberFrame {
  image: string;
  positions: Point[];
  label: string;
  tip: string;
}

export function numberSequence(plan: NumberPlan, n: number, lang: string, landing = 0, counter = false) {
  const say = (th: string, en: string) => inLang(lang, th, en);
  const pair = Math.floor((n - 1) / 2);
  const odd = n % 2 === 1;
  const attack = odd ? say("รับฟัน", "Take the cleave") : say("รับพุ่ง", "Take the charge");
  const frames: NumberFrame[] = [];
  const add = (type: NumberPlan, frame: number, label: string, tip: string, second = false) => {
    const positions = spots[type][frame] as Point[];
    frames.push({ image: `/guides/movement/${type}-${frame}.webp`, label, tip,
      positions: second ? [...positions.slice(4), ...positions.slice(0,4)] : positions });
  };
  let turn = 0;
  let summary = "";

  if (plan === "1211" || plan === "1256") {
    const main = plan === "1211";
    const north = main || [1,2,5,6].includes(n);
    const prep = (main ? [2,4,7,8] : [3,4,7,8])[pair];
    const hit = [4,6,8,10][pair];
    turn = prep - 1;
    const partner = odd ? n + 1 : n - 1;
    const side = north ? say("เริ่มฝั่งเหนือ", "Start north") : say("เริ่มฝั่งใต้", "Start south");
    summary = say(`${side} · คู่กับ ${partner} · ${attack}`, `${side} · Pair with ${partner} · ${attack}`);
    const position = main
      ? odd ? say("ออกนอก เยื้องไปข้างหน้า", "Move outside and forward.")
            : say("ออกนอก เยื้องไปข้างหลัง", "Move outside and back.")
      : odd ? say("เข้าไปจุดที่เพิ่งระเบิด อย่าข้ามเส้น", "Enter the cleared blast area. Stay inside your slice.")
            : say(`ตามหลังเลข ${partner} ในช่องเดียวกัน`, `Stand behind ${partner} in the same slice.`);
    for (let i = 1; i <= 10; i++) {
      let tip = say("ตามกลุ่มไปช่องถัดไป รอถึงคิวตัวเอง", "Follow the group into the next safe gap.");
      if (i === 1) tip = north ? say("ไปหาระเบิดฝั่งเหนือ (ตะวันตก)", "Move towards the northern (west) blast.")
        : say("ไปหาระเบิดฝั่งใต้ (ตะวันออก)", "Move towards the southern (east) blast.");
      else if (!main && i === 2 && n === 1) tip = say("เปิด Sprint ไปจุดแรก", "Sprint to the first spot.");
      else if (i === prep) tip = position + (main ? say(" เปิดกันกระเด็น", " Use knockback immunity.") : "");
      else if (i > prep && i < hit) tip = position;
      else if (i === hit) tip = odd ? say(`รับฟันก่อนบอสพุ่งหา ${partner}`, `Take the cleave before the dash to ${partner}.`)
        : say(`รอบอสฟัน ${partner} แล้วรับพุ่ง`, `Take the dash after ${partner} is cleaved.`);
      else if (i > hit) tip = i === 10 ? say("เตรียมรับฮีลก่อน J Kick", "Get healed for J Kick.")
        : say("กลับเข้ากลุ่ม ระวังแนวพุ่งของคู่ถัดไป", "Rejoin the group, clear of the next charge.");
      if (main && i === 9) tip += say(" อย่าเพิ่งเข้ากลาง", " Stay out of the center.");
      add(plan, i-1, say(`ระเบิด ${i}/10`, `Blast ${i}/10`), tip);
    }
  } else if (plan === "wormhole") {
    const north = pair === 0 || pair === 2;
    const location = north ? say("เหนือ", "North") : say("ใต้", "South");
    const duty = [say("ล่อ Ray · แอ่งที่ 3", "Bait Ray · Void 3"), say("ระวัง Super Jump", "Watch Super Jump"),
      say("แอ่งที่ 1", "Void 1"), say("แอ่งที่ 2", "Void 2")][pair];
    summary = location + " · " + attack + " · " + duty;
    turn = [1,1,3,5][pair];
    for (let i = 1; i <= 10; i++) {
      let tip = say("ตามจุดวงทอง เว้นทางให้คู่ที่กำลังรับท่า", "Follow the gold marker and clear the active pair.");
      if (i === 1) tip = say("รวมกลางล่อ Chakram ดูตำแหน่ง Brute Justice", "Stack mid to bait Chakram. Locate Brute Justice.");
      else if (i === 2) tip = pair === 1 ? say("คนตรงข้าม Brute Justice ล่อ Super Jump", "Opposite Brute Justice? Bait Super Jump.") : duty;
      if (i === [2,4,6,8][pair]) tip = say("เปิดกันกระเด็น", "Use knockback immunity.");
      if (i === n + 2) tip = odd ? say("หันหน้าออกนอก รับฟัน", "Face out and take the cleave.") : say("รับพุ่งจาก Cruise Chaser", "Take the Cruise Chaser dash.");
      if ((pair === 0 && i === 9) || (pair === 2 && i === 5) || (pair === 3 && i === 7)) tip = duty;
      if (i === 10 && n === 7) tip = say("รอให้พุ่งผ่านก่อนเข้ากลาง ห้ามตัดหน้า", "Wait for the dash before returning to mid.");
      add(plan, i-1, say(`จังหวะ ${i}/10`, `Step ${i}/10`), tip);
    }
  } else if (plan === "blaster") {
    const marker = (offset: number) => LANDINGS[(landing + (counter ? -offset : offset) + 8) % 8];
    const gap = marker(n-1) + "–" + marker(n);
    summary = say(`ยืนระหว่าง ${gap}`, `Stand between ${gap}`);
    add(plan, landing + (counter ? 8 : 0), say("แยกยืน", "Spread"), say(`รับเส้นจากร่างที่ ${n === 1 ? 1 : 10-n} เช็กเลขคนข้าง ๆ`, `Take line ${n === 1 ? 1 : 10-n}. Check adjacent numbers.`));
  } else {
    const reverse = plan === "reverse";
    const marker = (reverse ? "DCBA" : "BCDA")[(n-1)%4];
    summary = say(`ไป ${marker} · สลับกับเลข ${n > 4 ? n-4 : n+4}`, `Go to ${marker} · Swap with ${n > 4 ? n-4 : n+4}`);
    turn = n > 4 ? n-4 : 0;
    add("chase", reverse ? 1 : 0, say("ตั้งตำแหน่ง", "Set up"),
      n > 4 ? say("รอกลางสนาม", "Wait in the middle.") : say(`ไปรอที่ ${marker}`, `Wait at ${marker}.`));
    for (let i = 1; i <= 8; i++) {
      const tip = i === n ? say(`รับพุ่งที่ ${marker} แล้วรีบเข้ากลางทันที`, `Bait at ${marker}, then return to mid immediately.`)
        : i === n-4 ? say(`รอให้ ${i} รับพุ่งก่อน แล้วไปแทนที่ ${marker}`, `After ${i} takes the dash, replace them at ${marker}.`)
        : i < n && i > n-4 ? say(`เตรียมรับที่ ${marker}`, `Get ready at ${marker}.`)
        : say("อยู่กลางสนาม หลบครึ่งวง", "Stay mid, away from the half-room cleave.");
      add(plan, (i-1)%4 + (reverse ? 0 : 2), say(`พุ่ง ${i}/8`, `Dash ${i}/8`), tip, i > 4);
      // Only the first four have replacements. On the second lap completed
      // numbers stay in the middle instead of walking back into an attack.
      if (i > 4) frames[i].positions.splice(0,4, ...frames[0].positions.slice(4));
    }
  }
  return { frames, turn, summary };
}

// The same frames drive the opening loop and each individual guide diagram.
export function numberWindow(plan: NumberPlan, index: number, total: number) {
  if (plan === "blaster") return { first: 0, last: 0 };
  if (plan === "chase" || plan === "reverse") {
    if (index > 1 && index <= 6) return { first: index - 1, last: index === 6 ? 8 : index - 1 };
  } else {
    const first = index - (plan === "wormhole" ? 1 : 3);
    if (first >= 0) return { first, last: first };
  }
  return { first: 0, last: total-1 };
}
