import type { Ref, StepRow } from "./index";
import clips from "./raidTells.json";

function moment(key: keyof typeof clips, say: string, say_en: string): Ref {
  const { width: w, height: h, by, ref: url } = clips[key];
  return { path: "", w, h, by, url, say, say_en };
}

// The two-orb example in the source is a still next to the eight-orb POV.
// Keep that crop separate from the moving spread example.
export const twoOrbs: Ref = {
  path: "/guides/tells/m10s-two.webp", w: 388, h: 222,
  by: clips["m10s-8"].by, url: "https://youtu.be/UXXt0mCNJv0?t=216",
  say: "ลูกใหญ่ 2 ลูกอยู่ซ้ายและขวาของบอส แยกกลุ่มละ 4 คน กลุ่ม MT ไปซ้าย กลุ่ม ST ไปขวา",
  say_en: "Look for two large orbs flanking the boss. Stack in fours, MT group left and ST group right.",
};

const bait = moment("m11s-bait",
  "ก่อนมาร์กขึ้น ให้รวมกลุ่มทิ้งวงสีส้มซ้อนกัน แล้วเดินพร้อมกันตามเข็มให้พ้นวงเก่า ทำครบ 3 ครั้ง",
  "Group up to bait the orange circles together. Move clockwise out of each set. After three sets, check your marker.");
const stack = moment("m11s-stack",
  "ลูกศรสีเหลืองชี้เข้าหาคนเดียว ให้ทุกคนซ้อนที่มาร์กข้างบอส รอจนรับดาเมจแล้วค่อยแยก",
  "Yellow arrows converge on one player. Stack on the marker beside the boss until the hit lands.");
const spread = moment("m11s-7",
  "วงสีชมพูแยกตามตัวผู้เล่น ให้ไปจุดของตัวเอง เช็กขอบวงไม่ให้ทับเพื่อน",
  "Pink circles follow individual players. Move to your spread positions and keep the circles apart.");

// Numbers refer to the source guide's step, never to a clip index. Include
// the selected tell first. Shared setup stays below it for reference.
const cues: Record<string, Record<number, (number | Ref)[]>> = {
  m1s: { 3: [2], 4: [2], 5: [2], 23: [15] },
  m2s: {
    4: [3],
    5: [moment("m2s-2", "Splash ให้มองช่องว่างระหว่างวงพิษ แต่ละช่องมี 2 คน ยืนแยกกันคนละขอบ",
      "For Splash, find the gaps between poison circles. Two players share each gap, one at each edge.")],
    6: [moment("m2s-2", "Drop ให้มองช่องว่างระหว่างวงพิษ แล้วซ้อนกับคู่ตรงกลางช่องของตัวเอง",
      "For Drop, find the gaps between poison circles. Stack with your partner in the middle of your gap.")],
    8: [7],
    9: [moment("m2s-3", "ตอนลำแสงผ่าน ให้ดูแนวกลางที่จะเปิดออก ถ้าเป็น Splash กลับเข้าไปแยกยืน 4 แถว แถวละ 2 คน",
      "Watch the middle lane open after the beam. For Splash, spread in four rows of two.")],
    10: [moment("m2s-3", "ตอนลำแสงผ่าน ให้ดูแนวกลางที่จะเปิดออก ถ้าเป็น Drop กลับเข้าไปซ้อนกับคู่ที่จุดนัดหมาย",
      "Watch the middle lane open after the beam. For Drop, stack with your partner at your assigned spot.")],
  },
  m3s: {
    6: [6, moment("m3s-cones",
      "ยืนนอกวงกลางกับคู่ รอให้วงระเบิดและพัดผ่านก่อนกลับเข้าหาบอส",
      "Stay outside the center circle with your partner. Wait for the cones to hit before moving back in.")],
    9: [8], 19: [18], 22: [21], 23: [21],
  },
  m4s: { 33: [32], 64: [63] },
  m10s: { 17: [17, 16], 18: [twoOrbs, 16], 60: [twoOrbs] },
  m11s: { 12: [bait], 13: [spread, bait], 14: [stack, bait], 18: [stack], 19: [spread] },
  ucob: { 97: [96], 98: [96], 99: [96], 102: [96], 105: [102], 111: [109] },
  tea: { 56: [55] },
};

export function raidStep(slug: string, step: StepRow, guide: StepRow[]): StepRow {
  const sequence = cues[slug]?.[step.sort];
  if (!sequence) return step;
  const refs: Ref[] = [];
  const add = (r: Ref) => {
    if (!refs.some(item => r.url ? item.url === r.url : item.path === r.path)) refs.push(r);
  };
  for (const cue of sequence) {
    if (typeof cue === "number") {
      guide.find(s => s.sort === cue)?.refs.forEach(add);
    } else {
      // Keep the original still for offline/error fallback when replacing a caption.
      const original = step.refs.find(r => r.url === cue.url);
      add(original ? { ...original, say: cue.say, say_en: cue.say_en } : cue);
    }
  }
  step.refs.forEach(add);
  return { ...step, refs };
}
