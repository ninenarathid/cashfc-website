"""Builds scripts/guides/data/cod-chaotic.json: the Cloud of Darkness (Chaotic), game8's plan (page 641317,
"Idyllshire-kai"), footage from Nukemaru (and IenashiLala where it fills a gap).

Run from the repo root:  python -X utf8 scripts/guides/builders/cod-chaotic/cod/tools/gen.py
"""
import json
import os
import sys

sys.stdout.reconfigure(encoding="utf-8")
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import scenes as S  # noqa: E402
from refs import REFS  # noqa: E402

ROOT = os.path.abspath(os.path.join(HERE, "../../../.."))          # scripts/guides
WORK = os.path.join(ROOT, ".work/cod-chaotic")
OUT = os.path.join(ROOT, "data/cod-chaotic.json")
URLS = [l.split()[1] for l in open(os.path.join(WORK, "imgs.txt"), encoding="utf-8") if l.strip()]
G8 = lambda k: URLS[k - 1]
ICON = lambda p: f"https://v2.xivapi.com/api/asset?path={p}&format=png"

steps = []


def step(phase, mech, name, name_en, note, note_en, strict=False, pic=None, scene=None, says=None, says_en=None,
         refs=None, mech_en=None):
    s = {"phase": phase[0], "mech": mech, "name": name, "note": note, "strict": strict}
    if says:
        s["says"] = says
    if pic:
        s["game8"] = [G8(p) for p in (pic if isinstance(pic, (list, tuple)) else [pic])]
    rs = [REFS[k] for k in (refs or []) if k in REFS and os.path.exists(os.path.join(ROOT, "data", REFS[k]["src"]))]
    if rs:
        s["refs"] = [{"src": r["src"], "say": r["say"], "by": r["by"], "url": r["url"]} for r in rs]
    if scene is not None:
        s["ring"] = max(3, round(scene.get("iconSize", 3)))
        s["scene"] = scene
    else:
        s["scene"] = None
    en = {"phase": phase[1], "mech": mech_en or mech, "name": name_en, "note": note_en}
    if says_en:
        en["says"] = says_en
    if rs:
        en["refs"] = [r["say_en"] for r in rs]
    s["en"] = en
    steps.append(s)


def same(th, en, seats=S.SEATS):
    return {k: th for k in seats}, {k: en for k in seats}


PA = ("ช่วงแรก", "First half")
PB = ("ช่วงหลัง: วงใน", "Second half: inner")
PC = ("ช่วงหลัง: วงนอก", "Second half: outer")
PD = ("หลัง Looming Chaos", "After Looming Chaos")
PE = ("การชุบ", "Raising")

# ================================================================== first half
step(PA, "Auto-attack", "AA ใส่ Tank ทุก alliance: สลับที่ 4–5 stack", "Auto-attacks on every alliance's tank: swap at 4–5 stacks",
     "บอสตี AA ใส่ Tank ของแต่ละ alliance\nโดนแต่ละครั้งติด debuff ซ้อน stack: ยิ่ง stack มาก AA ยิ่งแรง\n"
     "Tank: debuff ถึง 4–5 stack ให้ Provoke สลับกับ Tank อีกคนใน alliance\n\n"
     "Shirk คูลดาวน์ไม่ทัน: ถ้ามีคนพลาดกลไกจนติด damage down ลำดับ enmity อาจเพี้ยน\n"
     "ว่างเมื่อไหร่ ดูลำดับ enmity ใน list\nถ้าทำได้ ปิดแล้วเปิด Tank Stance ให้สลับชัวร์",
     "The boss auto-attacks each alliance's tank\nEvery hit stacks a debuff: the more stacks, the harder the auto-attacks\n"
     "Tanks: at 4–5 stacks, Provoke and swap with the other tank of your alliance\n\n"
     "Shirk's recast can't keep up: if someone takes a damage down from a mistake, enmity can slip\n"
     "When you have a moment, watch the enmity list\nIf you can, turn tank stance off and on to make the swap sure",
     says={"MT": "4–5 stack: Provoke สลับกับ ST ของ alliance ตัวเอง", "ST": "4–5 stack: Provoke สลับกับ MT ของ alliance ตัวเอง"},
     says_en={"MT": "At 4–5 stacks: Provoke, swapping with your alliance's ST", "ST": "At 4–5 stacks: Provoke, swapping with your alliance's MT"},
     refs=["aa"])

BLADE = ("บอสยกแขนข้างไหน จะฟันจากข้างนั้น: แนวที่ฟันคือ AoE\nมี 3 แบบ: มือซ้าย / สองมือ / มือขวา ที่ปลอดภัยไม่เหมือนกัน\n\n",
         "The boss slashes from the side it raises an arm: the slash is the AoE\nThree kinds: left hand / both hands / right hand, each with its own safe spot\n\n")
step(PA, "Blade of Darkness", "Blade of Darkness: ยกมือซ้าย → ปลอดภัยข้างมือขวาบอส", "Blade of Darkness: left arm up → safe by its right hand",
     BLADE[0] + "มือซ้าย: ปลอดภัยแถวมือขวาของบอส (ฝั่งซ้ายของภาพ บอสหันหน้าลง)",
     BLADE[1] + "Left hand: safe near the boss's right hand (the left of the picture; the boss faces down)",
     pic=6, scene=S.blade("left"), refs=["blade-stances", "blade-crescent"])
step(PA, "Blade of Darkness", "Blade of Darkness: สองมือ → ปลอดภัยขอบนอก", "Blade of Darkness: both hands → safe at the edge",
     BLADE[0] + "สองมือ: AoE วงกลมใหญ่รอบบอส ปลอดภัยที่ขอบนอก ไกลจากบอส",
     BLADE[1] + "Both hands: a big circle round the boss; safe far out at the edge",
     pic=7, scene=S.blade("both"))
step(PA, "Blade of Darkness", "Blade of Darkness: ยกมือขวา → ปลอดภัยข้างมือซ้ายบอส", "Blade of Darkness: right arm up → safe by its left hand",
     BLADE[0] + "มือขวา: ปลอดภัยแถวมือซ้ายของบอส (ฝั่งขวาของภาพ)",
     BLADE[1] + "Right hand: safe near the boss's left hand (the right of the picture)",
     pic=8, scene=S.blade("right"))

step(PA, "Deluge of Darkness", "Deluge of Darkness ครั้งที่ 1: raid-wide แรง แล้วพื้นเปลี่ยน", "Deluge of Darkness 1: a heavy raid-wide, then the floor changes",
     "raid-wide เวท แรงพอสมควร: mitigate ให้เต็ม\nหลังจากนั้นพื้นสนามเปลี่ยน\n\n"
     "จากตรงนี้ลำดับท่าแยกเป็น 2 แบบ:\n"
     "แบบ A: Aero IV / Death IV > Enaero IV / Endeath IV > Grim Embrace debuff 1 > Rapid-sequence Particle Beam > debuff 2 > "
     "Razing-volley Particle Beam (ตัวแยกรอบนอก) > Blade of Darkness + En… > debuff 3 > Flare > debuff 4\n"
     "แบบ B: Flare / Unholy Darkness > Blade of Darkness > En… > debuff 1 > debuff 2 > debuff 3 > Break IV > "
     "Blade of Darkness + En… > Razing-volley Particle Beam > debuff 4 > Aero IV / Death IV\n\nจำลำดับทั้ง 2 แบบไว้",
     "A magic raid-wide, fairly heavy: mitigate fully\nThe floor changes after it\n\n"
     "From here the timeline goes one of two ways:\n"
     "Pattern A: Aero IV / Death IV > Enaero IV / Endeath IV > Grim Embrace debuff 1 > Rapid-sequence Particle Beam > debuff 2 > "
     "Razing-volley Particle Beam (the clones round the edge) > Blade of Darkness + En… > debuff 3 > Flare > debuff 4\n"
     "Pattern B: Flare / Unholy Darkness > Blade of Darkness > En… > debuff 1 > debuff 2 > debuff 3 > Break IV > "
     "Blade of Darkness + En… > Razing-volley Particle Beam > debuff 4 > Aero IV / Death IV\n\nKnow both orders",
     refs=["deluge1"])

step(PA, "Grim Embrace", "Grim Embrace: debuff 2 รอบ AoE ออกหน้าหรือหลัง: ไปทิ้งขอบนอก", "Grim Embrace: two debuff waves, AoE front or back: drop it at the edge",
     "บอสให้ debuff Deadly Embrace 2 รอบ (12 คน แล้วอีก 12 คน)\ndebuff หมดเวลา: ติด Heavy แล้วมี AoE สี่เหลี่ยมออกจากตัว\n"
     "โดน AoE นั้น: ติด Doom (ลบด้วย Esuna ได้)\n\n"
     "AoE ออกด้านหน้าหรือด้านหลังของเรา ดูท่าบอสตอนให้ debuff:\n"
     "ออกด้านหน้า (ทางที่เราหัน): มือซ้ายไปด้านหลัง มือขวาปล่อยออกแบบกลับมือ\n"
     "ออกด้านหลัง: มือซ้ายมาด้านหน้า มือขวาอยู่หน้าหน้าบอส\n\n"
     "ตอนจะระเบิด ไปขอบนอกแล้วทิ้ง AoE ให้พ้นคนอื่น\n"
     "อาชีพที่มีท่าพุ่งเข้าหาศัตรู: อยู่ขอบนอก พอ AoE ออก กดพุ่งหลบได้",
     "The boss gives Deadly Embrace in two waves (12 players, then the other 12)\nWhen it runs out: Heavy, then a rectangle AoE out of you\n"
     "Hit by it: Doom (Esuna removes it)\n\n"
     "The AoE goes to your front or your back; read the boss's pose as it gives the debuff:\n"
     "Your front (the way you face): its left hand goes behind, the right hand let go in a reverse grip\n"
     "Your back: its left hand comes forward, the right hand before its face\n\n"
     "When it goes off, be at the edge and send it away from everyone\n"
     "Jobs with a gap closer: wait at the edge and dash out as the AoE comes",
     refs=["grim-poses", "grim-edge"])

FL = ("ถ้าโดน Flare: วิ่งไปมุมของ alliance ตัวเอง\nA: มุมตะวันตก\nB: มุมใต้\nC: มุมตะวันออก\nไม่โดน: รวมที่เท้าบอส",
      "With Flare: run to your alliance's corner\nA: the west corner\nB: the south corner\nC: the east corner\nWithout: gather at the boss's feet")
fls, fle = same(*FL)
step(PA, "Flare", "Flare: คนโดนไปมุมของ alliance คนอื่นรวมที่เท้าบอส", "Flare: the target to their alliance's corner, everyone else at the feet",
     "Flare ลง 1 คนต่อ alliance (รวม 3 คน): ดาเมจลดตามระยะ อยู่ใกล้ = ตายได้\n"
     "คนโดน: A ไปมุมตะวันตก / B มุมใต้ / C มุมตะวันออก\nคนอื่นทั้งหมด: รวมที่เท้าบอส\n\nต่อด้วย Unholy Darkness (ขั้นถัดไป)",
     "Flare marks one player per alliance (three in all): proximity damage, so close means dead\n"
     "Targets: A to the west corner / B to the south corner / C to the east corner\nEveryone else: gather at the boss's feet\n\nUnholy Darkness follows (next step)",
     pic=11, scene=S.flare(), says=fls, says_en=fle, refs=["flare"])

HOLY_TH = {g: "กลุ่ม {}: stack แถว{}\nA: คอลัมน์ซ้าย\nB: คอลัมน์กลาง\nC: คอลัมน์ขวา" for g in ("MT", "ST")}
hs, he = {}, {}
for s_ in S.MT_GROUP:
    hs[s_] = "กลุ่ม MT: stack แถวเหนือ\nA: คอลัมน์ซ้าย\nB: คอลัมน์กลาง\nC: คอลัมน์ขวา"
    he[s_] = "MT group: stack on the north row\nA: the left column\nB: the middle column\nC: the right column"
for s_ in S.ST_GROUP:
    hs[s_] = "กลุ่ม ST: stack แถวใต้\nA: คอลัมน์ซ้าย\nB: คอลัมน์กลาง\nC: คอลัมน์ขวา"
    he[s_] = "ST group: stack on the south row\nA: the left column\nB: the middle column\nC: the right column"
step(PA, "Unholy Darkness", "Unholy Darkness: stack ที่ Healer กลุ่ม MT เหนือ กลุ่ม ST ใต้", "Unholy Darkness: healer stacks, MT group north, ST group south",
     "หลัง Flare: stack ลงที่ Healer ของทุก alliance\nแต่ละ alliance แบ่ง 2 กลุ่ม: กลุ่ม MT ไปเหนือ / กลุ่ม ST ไปใต้\n"
     "แต่ละ alliance อยู่คอลัมน์ของตัวเอง: A ซ้าย / B กลาง / C ขวา\n\nกลุ่ม MT: MT H1 D1 D3\nกลุ่ม ST: ST H2 D2 D4",
     "After Flare: a stack on every alliance's healers\nEach alliance splits in two: MT group north / ST group south\n"
     "Each alliance keeps its own column: A left / B middle / C right\n\nMT group: MT H1 D1 D3\nST group: ST H2 D2 D4",
     strict=True, pic=12, scene=S.holy(), says=hs, says_en=he, refs=["holy"])

VOLLEY_NOTE = ("ตัวแยก (cloudlet) โผล่ที่ขอบล่างทั้ง 2 ด้าน แล้วยิงลำแสงตรงตามลำดับที่สว่าง รวม 4 นัด\nจำลำดับแล้วหลบทีละนัด\nโดน: ติด damage down\n\n",
               "Cloudlets appear along both lower edges and fire straight beams in the order they lit, four shots\nRemember the order and dodge one shot at a time\nHit: damage down\n\n")
step(PA, "Razing-volley Particle Beam", "Razing-volley Particle Beam ①: จำลำดับที่ cloudlet สว่าง", "Razing-volley Particle Beam ①: remember the order the cloudlets light",
     VOLLEY_NOTE[0] + "① ตัวเลขบน cloudlet = ลำดับที่สว่าง (ภาพเป็นตัวอย่าง)", VOLLEY_NOTE[1] + "① The number on each cloudlet is the order it lit (an example)",
     pic=13, scene=S.volley(0), refs=["volley"])
for k, (th, en) in {1: ("นัด 1: cloudlet เลข 1 (ขอบขวาล่าง) กวาดแถบขวาบน 2 ช่อง", "Shot 1: cloudlets 1 (lower right) sweep the upper-right strip, 2 tiles wide"),
                    2: ("นัด 2: cloudlet เลข 2 (ขอบซ้ายล่าง) กวาดแถบซ้ายบน 3 ช่อง", "Shot 2: cloudlets 2 (lower left) sweep the upper-left strip, 3 tiles wide"),
                    3: ("นัด 3: cloudlet เลข 3 (ขอบขวาล่าง) กวาดแถบซ้ายล่าง 3 ช่อง", "Shot 3: cloudlets 3 (lower right) sweep the lower-left strip, 3 tiles wide"),
                    4: ("นัด 4: cloudlet เลข 4 (ขอบซ้ายล่าง) กวาดแถบขวาล่าง 2 ช่อง", "Shot 4: cloudlets 4 (lower left) sweep the lower-right strip, 2 tiles wide")}.items():
    circ = "②③④⑤"[k - 1]
    step(PA, "Razing-volley Particle Beam", f"Razing-volley Particle Beam {circ}: {th.split(':')[0]}", f"Razing-volley Particle Beam {circ}: {en.split(':')[0].lower()}",
         VOLLEY_NOTE[0] + f"{circ} " + th, VOLLEY_NOTE[1] + f"{circ} " + en, pic=13 + k, scene=S.volley(k))

step(PA, "Death IV", "Death IV: ดูดเข้ากลาง แล้ววงกลมกลาง ตามด้วยโดนัท", "Death IV: a pull to the middle, a circle there, then a donut",
     "ดูดทุกคนเข้ากลางสนาม\nตามด้วย AoE วงกลมที่กลางสนาม\nแล้ว AoE โดนัทที่มีกลางสนามเป็นศูนย์กลาง\n\nหลบวงกลมก่อน แล้วหลบโดนัท",
     "Everyone is drawn to the middle\nThen a circle AoE in the middle\nThen a donut AoE centred on the middle\n\nDodge the circle, then the donut",
     refs=["death4"])
step(PA, "Aero IV", "Aero IV: วงกลางตายทันที แล้ว knockback ไปมุม", "Aero IV: instant death in the middle, then a knockback to the corners",
     "AoE ที่กลางสนาม: โดน = ตาย\nหลังจากนั้น knockback ออกจากกลางสนาม\n\nอย่าแตะวงกลาง และยืนให้โดนดีดไปมุมทั้ง 4 ของสนาม",
     "An AoE in the middle: touching it is death\nThen a knockback from the middle\n\nStay off the middle and stand so you are thrown into one of the four corners",
     refs=["aero4"])
step(PA, "Endeath IV / Enaero IV", "Endeath IV / Enaero IV: แบบเดียวกันแต่ออกหลัง Blade", "Endeath IV / Enaero IV: the same, but after Blade of Darkness",
     "ผลเหมือน Death IV / Aero IV แต่ออกช้ากว่า: ร่าย En… แล้วมีกลไกอื่นคั่น ออกผลทันทีหลัง Blade of Darkness\n"
     "Arm's Length / Surecast ใช้ได้: ตอน En… กดไว้เลยทุกครั้งจะปลอดภัยกว่า",
     "The same as Death IV / Aero IV, only later: the En… cast, other mechanics in between, and it goes off right after Blade of Darkness\n"
     "Arm's Length / Surecast work: use them for every En… to be safe")

rs_, re_ = {}, {}
for s_ in ("MT", "ST"):
    rs_[s_] = "หน้าสุดของเส้น stack (ในวงเป้าบอส)\nA: เส้นซ้าย\nB: เส้นกลาง\nC: เส้นขวา"
    re_[s_] = "Front of the line stack (inside the boss's circle)\nA: the left line\nB: the middle line\nC: the right line"
for s_ in ("H1", "H2", "D1", "D2", "D3", "D4"):
    rs_[s_] = "หลัง Tank นอกวงเป้าบอส\nA: เส้นซ้าย\nB: เส้นกลาง\nC: เส้นขวา"
    re_[s_] = "Behind your tanks, outside the boss's circle\nA: the left line\nB: the middle line\nC: the right line"
step(PA, "Rapid-sequence Particle Beam", "Rapid-sequence Particle Beam: stack เส้น 3 ครั้ง Tank หน้าสุด", "Rapid-sequence Particle Beam: a line stack three times, tanks in front",
     "stack แบบเส้น 3 ครั้ง ลงที่แต่ละ alliance\n2 คนหน้าสุดโดนแรงมาก: MT และ ST ยืนหน้าสุด\n"
     "คนอื่น: อยู่นอกวงเป้าของบอส (target circle) อยู่ในวงจะโดนแรงขึ้น\n\nแต่ละ alliance คนละเส้น: A ซ้าย / B กลาง / C ขวา",
     "A line stack three times on each alliance\nThe front two take very heavy hits: MT and ST in front\n"
     "Everyone else: outside the boss's target circle; inside it you take more\n\nOne line per alliance: A left / B middle / C right",
     strict=True, pic=18, scene=S.rapid(), says=rs_, says_en=re_, refs=["rapid"])
step(PA, "Break IV", "Break IV: ตาโผล่ขอบนอก หันไปขอบที่ว่าง", "Break IV: eyes on the edge, face an empty edge",
     "ตา (sinister eye) โผล่ที่ขอบนอก\nบอส + ตา ใช้ gaze พร้อมกัน: มองแล้วกลายเป็นหิน\n\nหันหน้าไปทางขอบนอกที่ไม่มีอะไร อย่ามองบอสและตา\n(ลูกศรในภาพคือทิศที่หันได้)",
     "Sinister eyes appear on the edge\nThe boss and the eyes gaze together: looking turns you to stone\n\nFace an empty part of the edge, away from the boss and the eyes\n(the arrows are ways to face)",
     pic=19, scene=S.break4(), refs=["break4"])
step(PA, "Blade of Darkness", "Blade of Darkness > Endeath IV / Enaero IV", "Blade of Darkness > Endeath IV / Enaero IV",
     "Blade of Darkness (มือซ้ายหรือขวา) แล้ว En… ออกทันที\nกด Arm's Length / Surecast กัน knockback และการดูด",
     "Blade of Darkness (left or right), then the En… goes off at once\nUse Arm's Length / Surecast against the knockback and the pull",
     refs=["blade-en"])
step(PA, "Flood of Darkness", "Flood of Darkness: raid-wide พื้นกลับเป็นแบบเดิม", "Flood of Darkness: a raid-wide, the floor returns",
     "raid-wide เวท\nหลังจากนั้นพื้นกลับเป็นแบบเดิม", "A magic raid-wide\nThe floor goes back to how it was after it")

BASE_SAYS = {
    "MT": ("A: เกาะตะวันตก\nB: แถบล่าง ช่องที่ 3 จากซ้าย\nC: เกาะตะวันออก", "A: the west island\nB: the bottom bar, 3rd tile from the left\nC: the east island"),
    "ST": ("A: แถบบน ช่องที่ 3 จากซ้าย\nB: แถบล่าง ช่องที่ 3 จากขวา\nC: แถบบน ช่องที่ 3 จากขวา", "A: the top bar, 3rd tile from the left\nB: the bottom bar, 3rd tile from the right\nC: the top bar, 3rd tile from the right"),
    "H1": ("A: ปลายบนของเสาซ้าย\nB: เสาซ้าย เหนือแถบล่าง\nC: ปลายบนของเสาขวา", "A: the top end of the left column\nB: the left column, above the bottom bar\nC: the top end of the right column"),
    "H2": ("A: เกาะตะวันตก\nB: เสาขวา เหนือแถบล่าง\nC: เกาะตะวันออก", "A: the west island\nB: the right column, above the bottom bar\nC: the east island"),
    "D1": ("A: เกาะตะวันตก\nB: เสาซ้าย ใต้แถบบน\nC: เกาะตะวันออก", "A: the west island\nB: the left column, below the top bar\nC: the east island"),
    "D2": ("A: เกาะตะวันตก\nB: เสาขวา ใต้แถบบน\nC: เกาะตะวันออก", "A: the west island\nB: the right column, below the top bar\nC: the east island"),
    "D3": ("A: เกาะตะวันตก\nB: ปลายล่างของเสาซ้าย\nC: เกาะตะวันออก", "A: the west island\nB: the bottom end of the left column\nC: the east island"),
    "D4": ("A: เกาะตะวันตก\nB: ปลายล่างของเสาขวา\nC: เกาะตะวันออก", "A: the west island\nB: the bottom end of the right column\nC: the east island"),
}
step(PA, "Deluge of Darkness", "Deluge of Darkness ครั้งที่ 2: พื้นเป็นทางเดิน # กับเกาะ 2 ข้าง", "Deluge of Darkness 2: a # of walkways and two islands",
     "raid-wide เวท แล้วพื้นเปลี่ยน:\nตรงกลาง: ทางเดินรูป # (วงใน)\nตะวันตกและตะวันออก: เกาะ (วงนอก)\n\n"
     "ทางเดิน # แต่ละช่อง: ยืน 2 คน = ช่องหล่น / ยืนนานเกินไป = ช่องหล่น\n"
     "ทุก alliance กระจายไปจุดตามภาพไว้ก่อนพื้นจะเปลี่ยนเสร็จ",
     "A magic raid-wide, then the floor changes:\nIn the middle: a # of walkways (inner)\nWest and east: islands (outer)\n\n"
     "Each tile of the #: two players on it = it falls / standing too long = it falls\n"
     "Every alliance spreads to the spots in the picture before the floor finishes changing",
     strict=True, pic=20, scene=S.base(), says={k: v[0] for k, v in BASE_SAYS.items()}, says_en={k: v[1] for k, v in BASE_SAYS.items()},
     refs=["deluge2"])

# ================================================================== second half, inner (B + A/C's ST and H1)
step(PB, "Deluge of Darkness", "วงใน: ที่ยืนและสิ่งที่ต้องระวัง", "Inner: where to stand and what to watch",
     "วงใน = B ทั้ง 8 คน + ST กับ H1 ของ A และ C\nวงนอก = MT H2 D1 D2 D3 D4 ของ A (เกาะตะวันตก) และของ C (เกาะตะวันออก)\n\n"
     "สิ่งที่วงในต้องระวัง:\nยืนตามจุดพื้นฐานไว้\nย้ายช่อง (รีเฟรชช่อง) อย่าให้ชนช่องกับคนอื่น\nคนที่อยู่บนเสา/แถบ: รีเฟรชไปทางทางเดินให้มากที่สุด\n"
     "ดูรอบตัวแล้วขยับให้ไว\nนึกไว้ก่อนว่าตอน Evil Seed ใครจะโดน แล้วตัวเองจะขยับยังไง\n\n"
     "ยืนแบบนี้เกือบตลอดจนถึง Looming Chaos\nการรีเฟรชช่องกับการขยับตอนกลไกต้องอ่านใจคนข้างๆ: คุยกันไว้ช่วยลดพลาด",
     "Inner = all 8 of B + the ST and H1 of A and C\nOuter = MT H2 D1 D2 D3 D4 of A (west island) and of C (east island)\n\n"
     "What the inner group watches:\nKeep your basic spot\nWhen you step to a fresh tile, don't take someone else's\nOn a column or bar: refresh along the walkway where you can\n"
     "Look around and move quickly\nThink ahead about who gets Evil Seed and how you will move after it\n\n"
     "Hold this layout almost all the way to Looming Chaos\nRefreshing tiles and moving for mechanics means reading your neighbours: talking it through cuts mistakes",
     strict=True, pic=21, scene=S.base(), says={k: v[0] for k, v in BASE_SAYS.items()}, says_en={k: v[1] for k, v in BASE_SAYS.items()})
step(PB, "Particle Concentration", "Particle Concentration: tower ที่ 4 มุม 3 คนต่อมุม", "Particle Concentration: towers at the four corners, three a corner",
     "tower 1 คน และ tower 2 คน เกิดใกล้มุมทั้ง 4 ของวงใน\nแต่ละมุมมี 3 คนอยู่แล้ว: 3 คนนี้รับ tower ของมุมตัวเอง\n\n"
     "ระวัง: ตอนนี้วงนอกกำลังโดน Third Art of Darkness: AoE ครึ่งซ้าย/ขวาของมันล้ำเข้ามาในวงในนิดหน่อย\n"
     "ตอนรับ tower ยืนครึ่งด้านในของช่อง",
     "A one-player and a two-player tower appear near each of the inner area's four corners\nEach corner already has three players: they take their corner's towers\n\n"
     "Careful: the outer group is facing the Third Art of Darkness now, and its half-room cleaves reach a little into the inner area\n"
     "In a tower, stand on the inner half of the tile",
     refs=["towers-in"])

GG_NOTE = ("บอสกลาง (Cloud of Darkness) ใช้ AoE รูปโดนัท หรือกากบาทใหญ่\nดูเอฟเฟกต์: วงแหวนออกจากตัวบอส = โดนัท / เอฟเฟกต์สี่เหลี่ยมกับสายฟ้าบอกแนว = กากบาท\n"
           "โดน: ดาเมจ + ขยับไม่ได้ 5 วินาที\n\n",
           "The Cloud of Darkness in the middle casts a donut or a giant cross\nRead the effect: rings out of the boss = donut / a square effect with lightning marking the lines = cross\n"
           "Hit: damage + unable to move for 5 seconds\n\n")
step(PB, "Ghastly Gloom", "Ghastly Gloom: กากบาท → ไปมุมนอก", "Ghastly Gloom: cross → the outer corners",
     GG_NOTE[0] + "กากบาท: วงในไปมุมนอก 3 ช่องของมุมตัวเอง (ปลายเสา ปลายแถบ ช่องตัด)\n"
     "คนที่ยืนช่องตัดตรงมุม: รอให้อีก 2 คนเข้ามุมก่อน แล้วค่อยเข้า\nวงนอก: ยืนครึ่งนอกของเกาะ (ดูขั้นวงนอก)\n\nที่ยืนตาม cheatsheet ของ game8",
     GG_NOTE[1] + "Cross: the inner group goes to its corner's three outer tiles (column end, bar end, the crossing)\n"
     "Whoever takes the crossing tile: wait until the other two are in the corner, then step in\nOuter: the outer half of the island (see the outer steps)\n\nSpots from game8's cheatsheet",
     strict=True, scene=S.gloom("cross"), refs=["gloom-cross"])
step(PB, "Ghastly Gloom", "Ghastly Gloom: โดนัท → เข้าใกล้บอส", "Ghastly Gloom: donut → in close",
     GG_NOTE[0] + "โดนัท: ปลอดภัยใกล้บอสกลาง\nวงใน: 3 คนต่อมุม ยืนช่องมุมด้านใน (ช่องตัดกับช่องติดกัน)\n\nที่ยืนวงในตาม cheatsheet ของ game8",
     GG_NOTE[1] + "Donut: safe close to the boss\nInner: three a corner on the inner corner tiles (the crossing and the tiles next to it)\n\nInner spots from game8's cheatsheet",
     strict=True, scene=S.gloom("donut"), refs=["gloom-donut"])
step(PB, "Evil Seed", "Evil Seed: วงในวางชิดกัน 2 อันบนเสาซ้าย/ขวา", "Evil Seed: the inner targets pack two onto the left and right columns",
     "seed ลงที่คนแบบสุ่ม (เอฟเฟกต์บนตัว) ไม่กี่วินาทีต่อมามี AoE วงกลมที่เท้า แล้วกลายเป็นพื้นหนาม\n"
     "วงในที่โดน: ไปวาง 2 อันชิดกันบนเสาซ้ายและเสาขวา (ตามภาพ)\nตำแหน่งนี้ทำให้วงนอกหลบโดนัทของบอสได้ง่าย\n\n"
     "ภาพเป็นตัวอย่างฝั่งตะวันตก: A-H1 กับ B-D3 (วงใน) และ A-D3 กับ A-D4 (วงนอก) ได้ seed\nวงขอบฝั่งตะวันออก = จุดวางแบบเดียวกัน",
     "Seeds mark random players; a few seconds later a circle drops at their feet and leaves a thorn patch\n"
     "Inner targets: put two side by side on the left column and two on the right (as drawn)\nThis spot leaves the outer group easy room for the boss's donut\n\n"
     "The picture is an example on the west: A-H1 and B-D3 (inner), A-D3 and A-D4 (outer) have seeds\nThe outlined circles on the east are the same spots",
     pic=22, scene=S.seeds(22), refs=["seed"])
step(PB, "Ghastly Gloom", "Ghastly Gloom ครั้งที่ 2", "Ghastly Gloom 2",
     "แบบเดียวกับครั้งแรก\nถ้าเป็นโดนัท: พื้นหนามทำให้ที่ยืนแคบลง\nแต่ช่องที่หนามกินไม่เต็มช่อง ยืนส่วนที่ไม่มีหนามได้\nคนที่ออกไปฝั่งเสาซ้าย/ขวา: ใช้ช่องแบบนี้",
     "The same as the first\nIf it is the donut: the thorns take some room\nA tile the thorns only partly cover is fine on its clear part\nThose heading to the left/right columns: use those tiles",
     refs=["gloom2"])
step(PB, "Thorny Vine", "Thorny Vine ①: วงใน 4 คนได้หนาม เดินเข้าหากันให้สายเชื่อม", "Thorny Vine ①: four inner players are marked; close in until the tether links",
     "วงใน: 4 คน (2×2) ได้เครื่องหมายหนาม (วงดำที่เท้า)\nได้แล้ว เดินเข้าหาคู่จนสายเชื่อม\n"
     "เชื่อมแล้ว ใช้แถบบนหรือแถบล่างดึงสายให้ขาด (เสาซ้าย/ขวาเต็มไปด้วยหนาม ใช้ไม่ได้)\n\n"
     "ตอน seed ลง ถ้าอยู่ใกล้หนามเกินไป จะไปแย่งสายของวงนอก: คนบนเสาซ้าย/ขวาไปมุมที่ใกล้ ห่างหนามไว้\n\nภาพ: ตัวอย่างคู่ B-D1 กับ A-ST",
     "Inner: four players (2×2) get a thorn mark (a black circle at their feet)\nMarked: walk towards your partner until the tether links\n"
     "Linked: stretch it on the top or bottom bar to break it (the left/right columns are full of thorns)\n\n"
     "When the seeds land, standing too near a thorn steals the outer group's tether: the column players move to the nearest corner, away from the thorns\n\nPicture: an example pair, B-D1 and A-ST",
     pic=23, scene=S.thorns(1, 1), refs=["thorn-in"])
step(PB, "Thorny Vine", "Thorny Vine ②: ดึงสายตามแถบ คนอื่นเปิดทางให้", "Thorny Vine ②: stretch along a bar, everyone else clears the way",
     "ตอนดึงสาย คนที่ไม่มีสาย: หลบไปช่องมุม 2 ช่อง หรือช่องที่หนามกินครึ่งเดียว\nเปิดแถบบน/แถบล่างให้โล่งเป็นเส้นตรง\n\n"
     "ภาพ: A-ST วิ่งไปทางตะวันออกตามแถบบน C-ST ลงเสาขวาให้ทาง",
     "While the tethers stretch, those without one: step onto the two corner tiles or a half-thorned tile\nKeep the top/bottom bar clear in a straight line\n\n"
     "Picture: A-ST runs east along the top bar, C-ST steps down the right column to make way",
     pic=24, scene=S.thorns(2, 2))
step(PB, "Diffusive-force Particle Beam", "Diffusive-force Particle Beam: spread", "Diffusive-force Particle Beam: spread",
     "บอสร่าย Diffusive-force หรือ Chaos-condensed Particle Beam\nDiffusive (กระจาย): AoE วงกลมลงทุกคน (วงใน 1 ลูก วงนอก 1 ลูก)\n"
     "ดูจากบอส: ลูกกลมดำหมุนรอบตัวบอส\n\nยืนตามภาพ อย่าชิดกัน: AoE กว้าง กะระยะดีๆ",
     "The boss casts Diffusive-force or Chaos-condensed Particle Beam\nDiffusive: a circle on everyone (one for the inner, one for the outer)\n"
     "The tell: black orbs circling the boss\n\nStand as drawn, not close together: the circles are wide",
     strict=True, pic=26, scene=S.diffusive(), refs=["diffusive"])
step(PB, "Chaos-condensed Particle Beam", "Chaos-condensed Particle Beam: stack", "Chaos-condensed Particle Beam: stack",
     "Chaos-condensed (รวม): stack\nดูจากบอส: บอสมีแสงสีส้มคลุมตัว\n\n"
     "วงใน: 3 คนที่มุมเดียวกันรับ stack ด้วยกัน\nจะมีคนเข้าช่องกลาง: คนหลังสุดอย่าออกจากช่องมุม\nวงนอก: Tank ยืนหน้าสุด",
     "Chaos-condensed: a stack\nThe tell: an orange glow over the boss\n\n"
     "Inner: the three of each corner take it together\nSomeone steps into the middle tile: the one at the back stays on the corner tile\nOuter: the tank in front",
     strict=True, pic=28, scene=S.condensed(), refs=["condensed"])

PIV = ("บอสยิงลำแสงตรงจากด้านหน้าและด้านหลัง แล้วหมุน 90° ตามเข็มหรือทวนเข็มนาฬิกา\nวงใน: ดูทิศหมุนก่อน\n① ก่อนเริ่ม: ยืนจุดพื้นฐาน\n\n",
       "The boss fires beams from its front and back and turns them 90°, clockwise or counter-clockwise\nInner: check the direction first\n① Before it starts: your basic spot\n\n")
PIV_OUT = ("\n\nวงนอกยืนวงแหวนตามภาพ (ดูขั้นวงนอก)", "\n\nThe outer groups stand on the ring as drawn (see the outer steps)")
step(PB, "Active-pivot Particle Beam", "Active-pivot ตามเข็ม ②: Tank ฝั่งปลอดภัยชิดปลายมุม", "Active-pivot clockwise ②: the safe-side tanks to the far corner",
     PIV[0] + "② เริ่มร่าย (ตามเข็ม): C-ST (มุมตะวันออกเฉียงเหนือ) และ B-MT (มุมตะวันตกเฉียงใต้) ชิดไปปลายมุม" + PIV_OUT[0],
     PIV[1] + "② The cast begins (clockwise): C-ST (north-east) and B-MT (south-west) go to the far end of their corner" + PIV_OUT[1],
     strict=True, pic=30, scene=S.pivot(2, True), says={"ST": "C: ชิดปลายแถบบนด้านขวา", "MT": "B: ชิดปลายแถบล่างด้านซ้าย"},
     says_en={"ST": "C: to the right end of the top bar", "MT": "B: to the left end of the bottom bar"}, refs=["pivot"])
step(PB, "Active-pivot Particle Beam", "Active-pivot ตามเข็ม ③: มุมตะวันตกเฉียงเหนือและตะวันออกเฉียงใต้เดินตามลำแสง", "Active-pivot clockwise ③: north-west and south-east follow the beam",
     PIV[0] + "③ คนที่มุมตะวันตกเฉียงเหนือและตะวันออกเฉียงใต้: เดินตามลำแสงเรียง Tank > Healer > DPS\n"
     "ก้าวทีละช่อง: รอให้คนข้างหน้าไปได้ 1 ช่องก่อน แล้วค่อยตาม" + PIV_OUT[0],
     PIV[1] + "③ The north-west and south-east players follow the beam in the order Tank > Healer > DPS\n"
     "One tile at a time: wait until the one ahead has moved a tile, then follow" + PIV_OUT[1],
     strict=True, pic=31, scene=S.pivot(3, True))
step(PB, "Active-pivot Particle Beam", "Active-pivot ตามเข็ม ④: หยุดที่ 90° แล้วกลับจุดเดิม", "Active-pivot clockwise ④: it stops at 90°, go back",
     PIV[0] + "④ ลำแสงหมุนไปจน 90° แล้วหยุด\nคนที่เดินตาม: กลับจุดพื้นฐาน (①) ทันที\n\n"
     "ต่อจากนี้คือ Looming Chaos: ถ้ามีคนตายตรงนี้ การสลับที่จะเพี้ยน พยายามอย่าให้มีคนตาย",
     PIV[1] + "④ The beam turns to 90° and stops\nThose who followed: back to your basic spot (①) at once\n\n"
     "Looming Chaos comes next: a death here spoils the swap, so keep everyone alive",
     strict=True, pic=32, scene=S.pivot(4, True))
step(PB, "Active-pivot Particle Beam", "Active-pivot ทวนเข็ม ②: Tank ฝั่งปลอดภัยชิดปลายมุม", "Active-pivot counter-clockwise ②: the safe-side tanks to the far corner",
     PIV[0] + "② เริ่มร่าย (ทวนเข็ม): A-ST (มุมตะวันตกเฉียงเหนือ) และ B-ST (มุมตะวันออกเฉียงใต้) ชิดไปปลายมุม" + PIV_OUT[0],
     PIV[1] + "② The cast begins (counter-clockwise): A-ST (north-west) and B-ST (south-east) go to the far end of their corner" + PIV_OUT[1],
     strict=True, pic=33, scene=S.pivot(2, False), says={"ST": "A: ชิดปลายแถบบนด้านซ้าย\nB: ชิดปลายแถบล่างด้านขวา"},
     says_en={"ST": "A: to the left end of the top bar\nB: to the right end of the bottom bar"})
step(PB, "Active-pivot Particle Beam", "Active-pivot ทวนเข็ม ③: มุมตะวันออกเฉียงเหนือและตะวันตกเฉียงใต้เดินตามลำแสง", "Active-pivot counter-clockwise ③: north-east and south-west follow the beam",
     PIV[0] + "③ คนที่มุมตะวันออกเฉียงเหนือและตะวันตกเฉียงใต้: เดินตามลำแสงเรียง Tank > Healer > DPS\n"
     "ก้าวทีละช่อง: รอให้คนข้างหน้าไปได้ 1 ช่องก่อน แล้วค่อยตาม" + PIV_OUT[0],
     PIV[1] + "③ The north-east and south-west players follow the beam in the order Tank > Healer > DPS\n"
     "One tile at a time: wait until the one ahead has moved a tile, then follow" + PIV_OUT[1],
     strict=True, pic=34, scene=S.pivot(3, False))
step(PB, "Active-pivot Particle Beam", "Active-pivot ทวนเข็ม ④: หยุดที่ 90° แล้วกลับจุดเดิม", "Active-pivot counter-clockwise ④: it stops at 90°, go back",
     PIV[0] + "④ ลำแสงหมุนไปจน 90° แล้วหยุด\nคนที่เดินตาม: กลับจุดพื้นฐาน (①) ทันที\n\n"
     "ต่อจากนี้คือ Looming Chaos: ถ้ามีคนตายตรงนี้ การสลับที่จะเพี้ยน พยายามอย่าให้มีคนตาย",
     PIV[1] + "④ The beam turns to 90° and stops\nThose who followed: back to your basic spot (①) at once\n\n"
     "Looming Chaos comes next: a death here spoils the swap, so keep everyone alive",
     strict=True, pic=35, scene=S.pivot(4, False))

LOOM_SAYS = {
    "MT": ("A: รวมด้านนอกของเกาะตะวันตก → ย้ายเข้ามุมตะวันออกเฉียงเหนือ\nB: อยู่ที่เดิม\nC: รวมด้านนอกของเกาะตะวันออก → ย้ายเข้ามุมตะวันตกเฉียงเหนือ",
           "A: gather on the outer side of the west island → moved to the north-east corner\nB: stay\nC: gather on the outer side of the east island → moved to the north-west corner"),
    "H2": ("A: รวมด้านนอกของเกาะตะวันตก → ย้ายเข้ามุมตะวันออกเฉียงเหนือ\nB: อยู่ที่เดิม\nC: รวมด้านนอกของเกาะตะวันออก → ย้ายเข้ามุมตะวันตกเฉียงเหนือ",
           "A: gather on the outer side of the west island → moved to the north-east corner\nB: stay\nC: gather on the outer side of the east island → moved to the north-west corner"),
    "D1": ("A: รวมด้านนอกของเกาะตะวันตก → ย้ายเข้ามุมตะวันออกเฉียงเหนือ\nB: รวมมุมตะวันตกเฉียงเหนือ → ย้ายไปเกาะตะวันออก\nC: รวมด้านนอกของเกาะตะวันออก → ย้ายเข้ามุมตะวันตกเฉียงเหนือ",
           "A: outer side of the west island → moved to the north-east corner\nB: north-west corner → moved to the east island\nC: outer side of the east island → moved to the north-west corner"),
    "ST": ("A: รวมมุมตะวันตกเฉียงเหนือ → ย้ายไปเกาะตะวันออก\nB: อยู่ที่เดิม\nC: รวมมุมตะวันออกเฉียงเหนือ → ย้ายไปเกาะตะวันตก",
           "A: gather in the north-west corner → moved to the east island\nB: stay\nC: gather in the north-east corner → moved to the west island"),
    "H1": ("A: รวมมุมตะวันตกเฉียงเหนือ → ย้ายไปเกาะตะวันออก\nB: อยู่ที่เดิม\nC: รวมมุมตะวันออกเฉียงเหนือ → ย้ายไปเกาะตะวันตก",
           "A: gather in the north-west corner → moved to the east island\nB: stay\nC: gather in the north-east corner → moved to the west island"),
    "D2": ("A: อยู่เกาะตะวันตก (ฝั่งใน)\nB: รวมมุมตะวันออกเฉียงเหนือ → ย้ายไปเกาะตะวันตก\nC: อยู่เกาะตะวันออก (ฝั่งใน)",
           "A: stay on the west island (inner side)\nB: gather in the north-east corner → moved to the west island\nC: stay on the east island (inner side)"),
    "D3": ("A: อยู่เกาะตะวันตก (ฝั่งใน)\nB: ขึ้นมาที่ช่องตัดล่างซ้าย\nC: อยู่เกาะตะวันออก (ฝั่งใน)",
           "A: stay on the west island (inner side)\nB: up to the lower-left crossing\nC: stay on the east island (inner side)"),
    "D4": ("A: อยู่เกาะตะวันตก (ฝั่งใน)\nB: ขึ้นมาที่ช่องตัดล่างขวา\nC: อยู่เกาะตะวันออก (ฝั่งใน)",
           "A: stay on the west island (inner side)\nB: up to the lower-right crossing\nC: stay on the east island (inner side)"),
}
step(PB, "Looming Chaos", "Looming Chaos: รวมกลุ่ม 3 คน แล้ววงในกับวงนอกสลับกัน", "Looming Chaos: groups of three, then inner and outer swap",
     "Looming Chaos: 12 คนสลับระหว่างวงในกับวงนอก อีก 12 คนอยู่วงเดิม\n"
     "วงใน: รวมเป็นกลุ่ม 3 คนตามภาพ\nวงนอก: MT·H2·D1 ยืนรวมกันด้านนอกของเกาะ (D2 D3 D4 อยู่ฝั่งใน) จะถูกพาเข้าวงในตามที่ต้องการ\n\n"
     "เกาะตะวันตก (A: MT·H2·D1) ↔ มุมตะวันออกเฉียงเหนือ (C-ST, C-H1, B-D2)\nเกาะตะวันออก (C: MT·H2·D1) ↔ มุมตะวันตกเฉียงเหนือ (A-ST, A-H1, B-D1)\n\n"
     "คนที่อยู่วงเดิม: ทำกลไกเดิมต่อ\nคนที่ย้ายวง: หน้าที่เปลี่ยน ระวัง",
     "Looming Chaos: 12 players swap between inner and outer, the other 12 stay where they are\n"
     "Inner: gather in threes as drawn\nOuter: MT·H2·D1 stand together on the outer side of the island (D2 D3 D4 on the inner side), so the swap takes the right ones in\n\n"
     "West island (A: MT·H2·D1) ↔ north-east corner (C-ST, C-H1, B-D2)\nEast island (C: MT·H2·D1) ↔ north-west corner (A-ST, A-H1, B-D1)\n\n"
     "Those who stay: carry on with the same mechanics\nThose who swap: your jobs change, take care",
     strict=True, pic=36, scene=S.looming(False), says={k: v[0] for k, v in LOOM_SAYS.items()}, says_en={k: v[1] for k, v in LOOM_SAYS.items()},
     refs=["looming"])
step(PB, "Looming Chaos", "Looming Chaos: หลังสลับ", "Looming Chaos: after the swap",
     "สลับเสร็จ:\nเกาะตะวันตก: C-ST, C-H1, B-D2 + D2 D3 D4 ของ A\nเกาะตะวันออก: A-ST, A-H1, B-D1 + D2 D3 D4 ของ C\n"
     "มุมตะวันตกเฉียงเหนือ: MT H2 D1 ของ C\nมุมตะวันออกเฉียงเหนือ: MT H2 D1 ของ A\nมุมล่าง 2 มุม: B ที่เหลือ ที่เดิม\n\nกลไกหลังจากนี้ ดูช่วง หลัง Looming Chaos",
     "Swapped:\nWest island: C-ST, C-H1, B-D2 + A's D2 D3 D4\nEast island: A-ST, A-H1, B-D1 + C's D2 D3 D4\n"
     "North-west corner: C's MT H2 D1\nNorth-east corner: A's MT H2 D1\nThe two lower corners: the rest of B, as before\n\nWhat follows: see After Looming Chaos",
     strict=True, pic=37, scene=S.looming(True))

# ================================================================== second half, outer (A and C on the islands)
step(PC, "Stygian Shadow", "วงนอก: ดึงตัวบนเกาะ ฆ่า Atomos ไว อย่าแตะซาก", "Outer: take the add, kill the Atomos fast, don't touch their remains",
     "สิ่งที่วงนอก (A, C) ต้องระวัง:\nMT: ดึง stygian shadow บนเกาะของตัวเองทันที\nAtomos 2 ตัวโผล่บนวงแหวนรอบนอกเป็นระยะ: ฆ่าให้ไว\nซากของ Atomos: อย่าไปแตะ",
     "What the outer groups (A, C) watch:\nMT: pick up the stygian shadow on your island at once\nTwo Atomos appear on the outer ring now and then: kill them fast\nAtomos remains: don't touch them",
     says={"MT": "A: ดึง stygian shadow บนเกาะตะวันตกทันที\nB: วงใน\nC: ดึง stygian shadow บนเกาะตะวันออกทันที"},
     says_en={"MT": "A: pick up the stygian shadow on the west island at once\nB: inner\nC: pick up the stygian shadow on the east island at once"},
     refs=["atomos"], mech_en="Stygian Shadow")
step(PC, "the Third Art of Darkness", "Third Art of Darkness: ดูเอฟเฟกต์ก่อนแต่ละท่า", "Third Art of Darkness: read the glow before each attack",
     "stygian shadow ใช้ท่าแบบสุ่ม 3 ครั้ง จาก 4 แบบ: ครึ่งขวา / ครึ่งซ้าย / spread หรือ คู่\nspread กับคู่ มาแค่อย่างใดอย่างหนึ่ง\n\n"
     "ดูจากเอฟเฟกต์บนตัวมันก่อนแต่ละท่า:\nมือขวาเรือง = AoE ครึ่งขวา: ไปฝั่งซ้ายของมัน\nมือซ้ายเรือง = AoE ครึ่งซ้าย: ไปฝั่งขวาของมัน\n"
     "ตัวเรือง = spread 6 ทิศ\nสองมือเรือง = คู่ 2 คน ×3\n\nหลบครบ 3 ครั้ง: tower เกิด",
     "The stygian shadow attacks three times at random, from four kinds: right half / left half / spread or pairs\nOnly one of spread and pairs comes\n\n"
     "Read the glow on it before each one:\nRight hand glows = right-half AoE: go to its left side\nLeft hand glows = left-half AoE: go to its right side\n"
     "Body glows = spread in six directions\nBoth hands glow = pairs, 2 × 3\n\nAfter all three: towers",
     refs=["third-art"])
TA_OUT = ("\n\nถือด้านนอก (ขอบสนาม) เป็นทิศเหนือ: เกาะตะวันออก (C) กลับด้านจากภาพของเกาะตะวันตก", "\n\nTake the outer side (the edge) as north: the east island (C) is the west island's picture turned round")
step(PC, "the Third Art of Darkness", "Third Art: spread 6 ทิศ D1/D2 ล่อข้างตัวมันตรงๆ", "Third Art: spread six ways, D1/D2 bait straight to its sides",
     "spread 6 ทิศตามภาพ\nD1 / D2: ล่อลำแสงไปข้างตัวมันตรงๆ ถ้าเฉียงจะโดนคนวงใน\nคนอื่น: ชิดไปทางด้านนอกให้มากที่สุด\n\nที่ยืนต้องตรงเป๊ะ" + TA_OUT[0],
     "Spread six ways as drawn\nD1 / D2: bait the beam straight out to its sides; at an angle it hits the inner group\nEveryone else: as far to the outer side as you can\n\nKeep the spots exact" + TA_OUT[1],
     strict=True, pic=43, scene=S.third_art("spread"), refs=["third-spread"],
     says={"D1": "A: ข้างตัวมันฝั่งใต้ ล่อตรงๆ\nB: วงใน\nC: ข้างตัวมันฝั่งเหนือ ล่อตรงๆ", "D2": "A: ข้างตัวมันฝั่งเหนือ ล่อตรงๆ\nB: วงใน\nC: ข้างตัวมันฝั่งใต้ ล่อตรงๆ"},
     says_en={"D1": "A: its south side, bait it straight\nB: inner\nC: its north side, bait it straight", "D2": "A: its north side, bait it straight\nB: inner\nC: its south side, bait it straight"})
step(PC, "the Third Art of Darkness", "Third Art: คู่ MT·H2 / D1·D3 / D2·D4", "Third Art: pairs MT·H2 / D1·D3 / D2·D4",
     "คู่ 2 คน ×3 ตามภาพ: MT·H2 / D1·D3 / D2·D4\nท่านี้ลงที่ 3 คนที่ใกล้มันที่สุด: MT, D1, D2 ยืนในวงเป้าของมัน\n"
     "คนอื่น: อยู่นอกวง ห่างพอให้ยังรับคู่ได้\nคู่ 2 คนอยู่ใกล้มันเกินไป: จะโดน 2 ลำ" + TA_OUT[0],
     "Pairs, 2 × 3, as drawn: MT·H2 / D1·D3 / D2·D4\nIt targets the three closest: MT, D1 and D2 stand inside its target circle\n"
     "Everyone else: outside it, just close enough to share\nIf both of a pair stand too close, two beams come" + TA_OUT[1],
     strict=True, pic=45, scene=S.third_art("pairs"), refs=["third-pairs"])
step(PC, "the Third Art of Darkness", "Third Art: tower MT·D1·D3 / H2·D2·D4", "Third Art: towers MT·D1·D3 / H2·D2·D4",
     "หลบครบ 3 ครั้ง tower เกิด 2 อัน (เหนือ-ใต้ หรือ ตะวันออก-ตะวันตก)\n"
     "ถือด้านนอกเป็นเหนือ: tower ฝั่งเหนือ/ตะวันตก = MT D1 D3 / ฝั่งใต้/ตะวันออก = H2 D2 D4\nภาพเป็นแบบตะวันออก-ตะวันตก" + TA_OUT[0],
     "After the three attacks, two towers (north-south or east-west)\n"
     "With the outer side as north: the north/west tower = MT D1 D3 / the south/east tower = H2 D2 D4\nThe picture is the east-west pattern" + TA_OUT[1],
     strict=True, pic=46, scene=S.third_art("towers"), refs=["towers-out"])
step(PC, "Ghastly Gloom", "Ghastly Gloom วงนอก: กากบาท → ครึ่งนอกของเกาะ", "Ghastly Gloom, outer: cross → the outer half of the island",
     "แบบเดียวกับวงใน: ดูเอฟเฟกต์บอสกลางว่าเป็นโดนัทหรือกากบาท\nโดน: ดาเมจ + ขยับไม่ได้ 5 วินาที\n\n"
     "กากบาท: ยืนครึ่งนอกของเกาะ\nMT: ไปที่ปลอดภัยก่อนแล้วลาก stygian shadow ไปด้วย Melee จะตีต่อได้ไม่เสียจังหวะ\n\n(ที่ยืนดูภาพในขั้น Ghastly Gloom ของวงใน)",
     "As for the inner group: read the middle boss for donut or cross\nHit: damage + unable to move for 5 seconds\n\n"
     "Cross: stand on the outer half of your island\nMT: get to the safe side early, bringing the stygian shadow, so the melee keep hitting\n\n(spots: the inner Ghastly Gloom pictures)",
     says={"MT": "A: ไปครึ่งนอกของเกาะก่อน ลาก stygian shadow ไปด้วย\nB: วงใน\nC: ไปครึ่งนอกของเกาะก่อน ลาก stygian shadow ไปด้วย"},
     says_en={"MT": "A: to the island's outer half early, with the stygian shadow\nB: inner\nC: to the island's outer half early, with the stygian shadow"},
     refs=["gloom-out"])
step(PC, "Curse of Darkness", "Curse of Darkness: debuff ระเบิดเป็นกรวยด้านหน้า หันออก", "Curse of Darkness: the debuff ends in a frontal cone, face away",
     "บอสกลางร่าย Curse of Darkness: ลงแล้วมีดาเมจ + debuff\ndebuff หมดเวลา: AoE รูปกรวยออกด้านหน้าตัวเรา: หันออกไม่ให้โดนคนอื่น\n\n"
     "เร็วสุด 7 วินาที\nที่เหลือหมดเวลาระหว่างกลไกอื่น หรือตอนลืมไปแล้ว: ระวัง",
     "The Cloud of Darkness casts Curse of Darkness: damage + a debuff\nWhen it runs out: a cone out of your front; face it away from everyone\n\n"
     "The fastest is 7 seconds\nThe others run out during other mechanics, or when you have forgotten them: careful",
     refs=["curse"])
step(PC, "Evil Seed", "Evil Seed วงนอก: วางตามลำดับ MT > H2 > D1 > D2 > D3 > D4", "Evil Seed, outer: drop by MT > H2 > D1 > D2 > D3 > D4",
     "seed ลง 2 คนแบบสุ่ม\nถือวงในเป็นทิศเหนือ: ลำดับ (ตะวันตก) MT > H2 > D1 > D2 > D3 > D4 (ตะวันออก)\n"
     "คนลำดับก่อนวางฝั่งตะวันตก คนลำดับหลังวางฝั่งตะวันออก\nตอนนี้วงในก็วาง seed บนเสาของตัวเองเหมือนกัน\n\n"
     "ภาพ: ตัวอย่าง A-D3 (ฝั่งเหนือของเกาะ) กับ A-D4 (ฝั่งใต้)",
     "Seeds on two random players\nWith the inner side as north: the order is (west) MT > H2 > D1 > D2 > D3 > D4 (east)\n"
     "The earlier one drops on the west side, the later on the east\nThe inner group drops theirs on the columns at the same time\n\n"
     "Picture: an example, A-D3 (north end of the island) and A-D4 (south end)",
     pic=48, scene=S.seeds(48), refs=["seed-out"])
step(PC, "Ghastly Gloom", "Ghastly Gloom ครั้งที่ 2 วงนอก", "Ghastly Gloom 2, outer",
     "แบบเดียวกับครั้งแรก\nโดนัท: ระวังอย่าโดน seed ที่วงในวางไว้",
     "The same as the first\nDonut: mind the seeds the inner group dropped")
TV_SAYS = {"H2": ("A: seed บนเกาะฝั่งเหนือ\nB: วงใน\nC: seed บนเกาะฝั่งใต้", "A: the island's north seed\nB: inner\nC: the island's south seed"),
           "D4": ("A: seed บนเกาะฝั่งใต้\nB: วงใน\nC: seed บนเกาะฝั่งเหนือ", "A: the island's south seed\nB: inner\nC: the island's north seed"),
           "D2": ("A: seed บนเสาซ้ายฝั่งเหนือ\nB: วงใน\nC: seed บนเสาขวาฝั่งใต้", "A: the left column's north seed\nB: inner\nC: the right column's south seed"),
           "D3": ("A: seed บนเสาซ้ายฝั่งใต้\nB: วงใน\nC: seed บนเสาขวาฝั่งเหนือ", "A: the left column's south seed\nB: inner\nC: the right column's north seed"),
           "MT": ("A, C: ออกไปทางขอบนอก ห่าง seed\nB: วงใน", "A, C: out to the edge, away from the seeds\nB: inner"),
           "D1": ("A, C: ออกไปทางขอบนอก ห่าง seed\nB: วงใน", "A, C: out to the edge, away from the seeds\nB: inner")}
step(PC, "Thorny Vine", "Thorny Vine ①: H2 D2 D3 D4 รับสายจาก seed ของตัวเอง", "Thorny Vine ①: H2 D2 D3 D4 take the tethers from their seeds",
     "หนามจะเชื่อมสายกับคนที่ใกล้ seed ที่สุด\nseed 4 อันฝั่งตัวเอง (บนเกาะ 2 + บนเสาวงใน 2): H2 D2 D3 D4 เดินเข้าหา seed ของตัวเองให้สายเชื่อม\n"
     "MT, D1: ออกไปทางขอบนอก ห่างไว้ไม่ให้ได้สาย\n\nภาพ: ฝั่ง A ตามภาพ / ฝั่ง C กลับด้าน",
     "A thorn tethers the closest player to its seed\nYour side's four seeds (two on the island, two on the inner column): H2 D2 D3 D4 each walk to their own until it links\n"
     "MT, D1: out to the edge, far enough not to get one\n\nPicture: A's side as drawn / C's turned round",
     strict=True, pic=49, scene=S.thorns(1), says={k: v[0] for k, v in TV_SAYS.items()}, says_en={k: v[1] for k, v in TV_SAYS.items()},
     refs=["thorn-out"])
step(PC, "Thorny Vine", "Thorny Vine ②: วิ่งไปขอบนอกฝั่งทแยงให้สายขาด", "Thorny Vine ②: run to the far edge diagonally to break it",
     "สายเชื่อมแล้ว: วิ่งไปขอบนอกฝั่งทแยงเพื่อดึงสายให้ขาด\nวิ่งบนวงแหวนนอก: อย่าเหยียบ AoE ของ Atomos\n"
     "ถ้าเหยียบไปแล้ว: ดูให้ดีว่าถูกส่งไปไหน แล้วกลับมาได้",
     "Linked: run to the edge on the diagonal to stretch it until it breaks\nOn the outer ring: don't step into an Atomos AoE\n"
     "If you do: watch where it sends you and you can come back",
     strict=True, pic=50, scene=S.thorns(2))
step(PC, "Flood of Darkness", "Flood of Darkness ของ stygian shadow: MT ต้อง Interject", "The stygian shadow's Flood of Darkness: MT must Interject",
     "หลังร่าย Thorny Vine, stygian shadow ร่าย Flood of Darkness\nMT: Interject ให้หยุดทุกครั้ง",
     "After Thorny Vine, the stygian shadow casts Flood of Darkness\nMT: stop it with Interject, every time",
     says={"MT": "A: Interject Flood of Darkness ของตัวบนเกาะตะวันตก\nB: วงใน\nC: Interject Flood of Darkness ของตัวบนเกาะตะวันออก"},
     says_en={"MT": "A: Interject the west island add's Flood of Darkness\nB: inner\nC: Interject the east island add's Flood of Darkness"},
     refs=["interject"])
step(PC, "Diffusive-force / Chaos-condensed Particle Beam", "Diffusive / Chaos-condensed: ดูเอฟเฟกต์แล้วยืนตามภาพ", "Diffusive / Chaos-condensed: read the tell, stand as drawn",
     "บอสกลางร่าย Diffusive-force หรือ Chaos-condensed Particle Beam\n"
     "Diffusive: ลูกกลมดำหมุนรอบบอส → spread ตามภาพ (AoE กว้าง กะระยะ)\nChaos-condensed: บอสมีแสงสีส้มคลุม → stack Tank หน้าสุด\n\n(ภาพในขั้นของวงใน)",
     "The Cloud of Darkness casts Diffusive-force or Chaos-condensed Particle Beam\n"
     "Diffusive: black orbs circling the boss → spread as drawn (wide circles, mind the gaps)\nChaos-condensed: an orange glow over the boss → stack, tank in front\n\n(pictures: the inner steps)",
     refs=["diffusive"])
step(PC, "Active-pivot Particle Beam", "Active-pivot + Phaser: หลบ Phaser แล้ววิ่งเข้าที่ปลอดภัย", "Active-pivot + Phaser: dodge the Phaser, then into the safe spot",
     "บอสกลางร่าย Active-pivot Particle Beam, stygian shadow ร่าย Core-lateral Phaser หรือ Lateral-core Phaser (แบบไหนมาก่อนสุ่ม)\n"
     "Phaser สลับเร็ว: หลบ Phaser ก่อน แล้ววิ่งเข้าที่ปลอดภัยของ Active-pivot (2 ขั้นถัดไป)\nจบด้วย Excruciate",
     "The Cloud of Darkness casts Active-pivot Particle Beam, the stygian shadow Core-lateral Phaser or Lateral-core Phaser (which comes first is random)\n"
     "The Phaser switches fast: dodge it, then run into Active-pivot's safe spot (next two steps)\nExcruciate ends it",
     refs=["phaser"], mech_en="Active-pivot Particle Beam")
step(PC, "Active-pivot Particle Beam", "Active-pivot ตามเข็ม: ที่ปลอดภัยวงนอก", "Active-pivot clockwise: the outer safe spots",
     "ตามเข็ม: A ไปวงแหวนนอกฝั่งตะวันตกเฉียงใต้ / C ไปวงแหวนนอกฝั่งตะวันออกเฉียงเหนือ",
     "Clockwise: A to the outer ring's south-west / C to the outer ring's north-east",
     strict=True, pic=53, scene=S.pivot(3, True))
step(PC, "Active-pivot Particle Beam", "Active-pivot ทวนเข็ม: ที่ปลอดภัยวงนอก", "Active-pivot counter-clockwise: the outer safe spots",
     "ทวนเข็ม: A ไปวงแหวนนอกฝั่งตะวันตกเฉียงเหนือ / C ไปวงแหวนนอกฝั่งตะวันออกเฉียงใต้",
     "Counter-clockwise: A to the outer ring's north-west / C to the outer ring's south-east",
     strict=True, pic=54, scene=S.pivot(3, False))
step(PC, "Excruciate", "Excruciate: tank buster แรง", "Excruciate: a heavy tank buster",
     "จบกลไกด้วย Excruciate: tank buster แรง\nTank: เปิด mitigate รับ",
     "Excruciate ends the set: a heavy tank buster\nTanks: mitigate it",
     refs=["excruciate"])

# ================================================================== after Looming Chaos
step(PD, "Looming Chaos", "Looming Chaos: ย้ายเสร็จ Tank วงในดึงบอสกลางทันที", "Looming Chaos: once moved, the inner tanks take the boss at once",
     "ร่ายเสร็จ: raid-wide + ทุกคนถูกย้ายตามภาพ (ดูขั้น Looming Chaos)\nไปยืนตามภาพก่อนร่ายเสร็จ\n"
     "กลุ่มที่ไม่ย้าย: ทำกลไกเดิมซ้ำ แต่ลำดับและที่ยืนเปลี่ยน\n\n"
     "Tank ที่อยู่วงในหลังย้าย: Provoke บอสกลางทันที (บอสกลางตี AA หลายเส้น ถ้า Tank วงในไม่ดึง จะพัง)\n\n"
     "ถ้าสลับไม่ตรงตามภาพ: ใจเย็น แค่ทำ Feint Particle Beam ให้ได้ก็พอ อย่ารีบวิ่งจนช่องหล่น",
     "When it finishes: a raid-wide and everyone is moved as drawn (see the Looming Chaos step)\nBe on your spot before the cast ends\n"
     "Those not moved repeat the same mechanics, but with new orders and spots\n\n"
     "Tanks inside after the move: Provoke the Cloud of Darkness at once (it auto-attacks several players; without the inner tanks it falls apart)\n\n"
     "If the swap went wrong: stay calm, Feint Particle Beam is what matters; don't rush and break tiles",
     strict=True, pic=56, scene=S.looming(False), says={"MT": "A: เข้าวงใน: Provoke บอสกลางทันที\nB: อยู่วงใน\nC: เข้าวงใน: Provoke บอสกลางทันที"},
     says_en={"MT": "A: now inner: Provoke the Cloud of Darkness at once\nB: still inner\nC: now inner: Provoke the Cloud of Darkness at once"},
     refs=["looming2"])
step(PD, "Particle Concentration", "Particle Concentration วงใน: รับ tower ที่ใกล้ที่สุด", "Particle Concentration, inner: take the nearest tower",
     "tower 2 คน และ 1 คน เกิดในวงใน\nรับ tower ที่ใกล้ตัวเองที่สุด\nช่องวงในหล่นเมื่อยืนนานหรือยืน 2 คน: tower เกิดตรงมุม ระวังช่องตอนเดิน",
     "Two-player and one-player towers in the inner area\nTake the tower nearest you\nInner tiles fall when held too long or by two players: with a tower in a corner, mind the tiles as you move",
     refs=["towers-in2"])
step(PD, "Core-lateral / Lateral-core Phaser", "Phaser + tower วงนอก: เคยอยู่วงใน = เหนือ/ตะวันตก", "Phaser + towers, outer: once inner = north/west",
     "หลบ Phaser แล้วรับ tower\nถือด้านนอกเป็นเหนือ: คนที่เคยอยู่วงใน = tower เหนือ/ตะวันตก / คนที่อยู่วงนอกมาตลอด = tower ใต้/ตะวันออก\n"
     "ลำดับเปลี่ยนจากเดิม ระวัง\n\nหลัง tower: Curse of Darkness debuff (เร็ว) หมดเวลา: ดูวินาที\nคนที่เคยอยู่วงใน: นี่คือ Curse ครั้งแรกของคุณ",
     "Dodge the Phaser, then the towers\nWith the outer side as north: those who were inner = the north/west tower / those outer all along = the south/east tower\n"
     "The order is new: take care\n\nAfter the towers: the fast Curse of Darkness runs out; watch your timer\nThose who were inner: this is your first Curse",
     strict=True, pic=57, scene=S.after_island("towers"), refs=["towers-out2"], mech_en="Core-lateral / Lateral-core Phaser")
FE = ("เป้า 4 คน 1 คนต่อมุมของวงใน: AoE ไล่ตาม\nก่อนร่ายเสร็จ: ยืนตามภาพ (ทุกมุมยืนรูปเดียวกัน หมุนไปตามมุม)\n"
      "เป้า: วิ่งตามเข็มนาฬิกา (กด Sprint) จนครบ 1 รอบแล้วกลับที่เดิม\nไม่ใช่เป้า: ไปมุม อย่าขวางคนวิ่ง\n"
      "AoE แรกทิ้งที่ขอบช่อง: ถ้าทิ้งกลางช่อง คนที่จะเข้ามุมจะเหยียบ\n\n",
      "Four targets, one from each inner corner, chased by AoEs\nBefore the cast ends: stand as drawn (every corner the same shape, turned with the corner)\n"
      "Targets: run clockwise (Sprint) all the way round and back to your spot\nNot targeted: go to the corner, out of the runner's way\n"
      "Drop the first AoE at the edge of a tile: dropped mid-tile, whoever moves into the corner steps in it\n\n")
step(PD, "Feint Particle Beam", "Feint Particle Beam: ยืนรูปเดียวกันทุกมุม", "Feint Particle Beam: the same shape in every corner",
     FE[0] + "มุมตะวันตกเฉียงใต้ (ภาพ game8): Healer ปลายแถบล่างซ้าย / Tank แถบล่างถัดช่องตัด / DPS ปลายเสาซ้ายล่าง",
     FE[1] + "South-west corner (game8's picture): healer at the left end of the bottom bar / tank on the bottom bar past the crossing / DPS at the bottom end of the left column",
     strict=True, pic=58, scene=S.feint(), refs=["feint"])
step(PD, "Feint Particle Beam", "Feint Particle Beam: Tank เป็นเป้า", "Feint Particle Beam: the tank is targeted",
     FE[0] + "ตัวอย่าง Tank เป็นเป้า: Tank วิ่งตามเข็ม ผ่านช่องตัดแล้วขึ้นเสาซ้าย ทิ้ง AoE ไปตามทาง\nHealer, DPS: อยู่ที่ปลายของตัวเอง",
     FE[1] + "Example, the tank targeted: the tank runs clockwise through the crossing and up the left column, dropping AoEs behind\nHealer, DPS: stay at your ends",
     pic=59, scene=S.feint("T"))
step(PD, "Feint Particle Beam", "Feint Particle Beam: DPS เป็นเป้า", "Feint Particle Beam: the DPS is targeted",
     FE[0] + "ตัวอย่าง DPS เป็นเป้า: DPS วิ่งขึ้นเสาซ้ายผ่านช่องตัด\nTank: เข้าไปแทนช่องปลายที่ DPS ทิ้งไว้ (รอให้ DPS ออกไปก่อน)",
     FE[1] + "Example, the DPS targeted: the DPS runs up the left column through the crossing\nTank: take the end tile the DPS left (once the DPS has gone)",
     pic=61, scene=S.feint("D"))
step(PD, "Feint Particle Beam", "Feint Particle Beam: Healer เป็นเป้า", "Feint Particle Beam: the healer is targeted",
     FE[0] + "ตัวอย่าง Healer เป็นเป้า: Healer วิ่งเข้าช่องตัดแล้วขึ้นเสาซ้าย\nTank: ไปแทนช่องปลายของ Healer",
     FE[1] + "Example, the healer targeted: the healer runs into the crossing and up the left column\nTank: take the healer's end tile",
     pic=63, scene=S.feint("H"))
step(PD, "the Third Art of Darkness", "Third Art วงนอก หลัง Looming: คู่อย่างเดียว คนเคยวงในล่อ", "Third Art, outer, after Looming: pairs only, the once-inner bait",
     "หลัง Looming: Third Art ไม่มี spread มีแต่คู่\nลำดับเปลี่ยน: คนที่เคยอยู่วงใน (ST, H1, DPS ของ B) เป็นคนล่อ ยืนในวงเป้าของมัน คนอื่นอยู่นอกวง\n"
     "คู่ (ถือด้านนอกเป็นเหนือ): ด้านนอก D3·ST / ขวา D4·DPS ของ B / ซ้าย D2·H1\n\nหลังท่านี้ Curse of Darkness debuff (ช้า) หมดเวลา: อย่าลืม",
     "After Looming the Third Art has no spread, only pairs\nThe order is new: those who were inner (the ST, the H1 and B's DPS) bait inside its target circle, everyone else outside\n"
     "Pairs (outer side as north): outer D3·ST / right D4·B's DPS / left D2·H1\n\nAfter it the slow Curse of Darkness runs out: don't forget it",
     strict=True, pic=64, scene=S.after_island("pairs"))
step(PD, "Ghastly Gloom", "Ghastly Gloom (ทุกคน)", "Ghastly Gloom (everyone)",
     "กลไกเดิม: ดูเอฟเฟกต์บอสกลางว่าเป็นโดนัทหรือกากบาท แล้วเข้าที่ปลอดภัย\nวงใน: อย่ายืนช่องเดียวกัน 2 คน\n"
     "กากบาท: วงนอกยืนครึ่งนอกของเกาะ MT ไปก่อนลาก stygian shadow ไปด้วย",
     "As before: read the middle boss for donut or cross and get to safety\nInner: never two on one tile\n"
     "Cross: the outer groups on the outer half of the island, MT early with the stygian shadow",
     refs=["gloom3"])
step(PD, "Core-lateral / Lateral-core Phaser", "Phaser ครั้งที่ 2 วงนอก: ตรงข้ามกับครั้งก่อน", "Phaser 2, outer: the reverse of the last one",
     "Phaser มาแบบตรงข้ามกับครั้งก่อน: หลบตาม", "The Phaser comes in the reverse order of last time: dodge accordingly")
step(PD, "Diffusive-force / Chaos-condensed Particle Beam", "Diffusive / Chaos-condensed (ทุกคน) + Interject", "Diffusive / Chaos-condensed (everyone) + Interject",
     "กลไกเดิม: ดูเอฟเฟกต์หรือคำพูดบอสแล้วยืนตามภาพเดิม\nTank วงนอก: ระหว่างนี้ Interject Flood of Darkness ของ stygian shadow\n\n"
     "Diffusive หลัง Looming: เกาะตะวันตกมี D2 สองคน (A-D2 กับ B-D2)\nB-D2 (ที่ย้ายมาแทนที่ของ A-D1): ไปจุดของ D1\n"
     "เวลาพอ: เรียง Tank/Healer > Melee > Range อย่าให้ซ้อนกัน",
     "As before: read the effect or the line, stand as in the earlier pictures\nOuter tanks: Interject the stygian shadow's Flood of Darkness meanwhile\n\n"
     "Diffusive after Looming: the west island has two D2s (A-D2 and B-D2)\nB-D2 (who came in where A-D1 stood): take D1's spot\n"
     "There is time: order Tank/Healer > Melee > Ranged so nobody overlaps",
     says={"D2": "B: (เกาะตะวันตก) Diffusive ไปจุดของ D1"}, says_en={"D2": "B: (west island) take D1's spot for Diffusive"},
     refs=["interject"])
step(PD, "Flood of Darkness", "Flood of Darkness: พื้นเปลี่ยน วนกลับไปช่วงแรก", "Flood of Darkness: the floor changes, back to the first half",
     "บอสกลางร่าย Flood of Darkness: พื้นเปลี่ยนอีกครั้ง\nจากนั้นวนกลับไปกลไกของช่วงแรก",
     "The Cloud of Darkness casts Flood of Darkness: the floor changes again\nFrom there the first half's mechanics come round again",
     refs=["flood"])

# ================================================================== raising
step(PE, "Raise", "อย่าให้ Healer วงในชุบคนวงนอก", "Inner healers: don't raise outer players",
     "ถ้าไม่แน่ใจ ให้ Healer วงนอกเป็นคนชุบ\nวงนอกกลับเข้าวงในได้ ผ่านซากของ Atomos แต่วงในออกไปวงนอกไม่ได้\n\n"
     "Healer วงในชุบ: คนนั้นลุกขึ้นในวงใน\nถ้าเขาเป็นคนวงนอก จะกลับออกไปไม่ได้ (ต้องตายอีกครั้งแล้วให้ Healer วงนอกชุบ)",
     "If unsure, let an outer healer raise\nThe outer group can get back in through the Atomos remains, but nobody can get from the inner area out\n\n"
     "Raised by an inner healer, a player gets up inside\nAn outer player raised there can't get back out (they would have to die again and be raised by an outer healer)",
     says={"H1": "A, C: อยู่วงในตอนนี้: อย่าชุบคนวงนอก\nB: อย่าชุบคนวงนอก", "H2": "A, C: วงนอก: ชุบคนวงนอกได้\nB: อย่าชุบคนวงนอก"},
     says_en={"H1": "A, C: inner just now: don't raise outer players\nB: don't raise outer players", "H2": "A, C: outer: you raise outer players\nB: don't raise outer players"},
     mech_en="Raise")


# ================================================================== the rest of the guide
NOTE = ("แผนตาม game8: แผน Idyllshire-kai (ปรับจากมาโครของ kanatan.info) ห้อง PF ญี่ปุ่นเขียนชื่อแผนนี้ไว้\n"
        "A / B / C = alliance A / B / C ของ game8 (ตามตัวอักษร alliance ในเกม)\n\n"
        "ช่วงแรก: A ซ้าย (ตะวันตก) / B กลาง / C ขวา (ตะวันออก)\n"
        "กลุ่ม MT: MT H1 D1 D3 / กลุ่ม ST: ST H2 D2 D4\n\n"
        "ช่วงหลัง:\nวงใน: B ทั้ง 8 คน + ST กับ H1 ของ A และ C\n"
        "วงนอก: MT H2 D1 D2 D3 D4 ของ A (เกาะตะวันตก) และของ C (เกาะตะวันออก)\n"
        "บนเกาะ: tower กับ Third Art ถือด้านนอก (ขอบสนาม) เป็นเหนือ / Evil Seed ถือวงในเป็นเหนือ\n"
        "Looming Chaos สลับ: MT H2 D1 ของ A ↔ ST H1 ของ C + B-D2 / MT H2 D1 ของ C ↔ ST H1 ของ A + B-D1\n\n"
        "ภาพที่ game8 วาดแค่เกาะตะวันตก: เกาะตะวันออกคือภาพเดียวกันหมุนกลับ")
NOTE_EN = ("Plan follows game8: the Idyllshire-kai plan (changed from kanatan.info's macro), the name Japanese PF rooms put in the listing\n"
           "A / B / C = game8's alliance A / B / C (the alliance letters in game)\n\n"
           "First half: A left (west) / B middle / C right (east)\n"
           "MT group: MT H1 D1 D3 / ST group: ST H2 D2 D4\n\n"
           "Second half:\nInner: all 8 of B + the ST and H1 of A and C\n"
           "Outer: MT H2 D1 D2 D3 D4 of A (west island) and of C (east island)\n"
           "On the islands: towers and the Third Art take the outer side (the edge) as north / Evil Seed takes the inner side as north\n"
           "Looming Chaos swaps: A's MT H2 D1 ↔ C's ST H1 + B-D2 / C's MT H2 D1 ↔ A's ST H1 + B-D1\n\n"
           "Where game8 draws only the west island, the east island is the same picture turned round")

MACRO_JA = open(os.path.join(WORK, "macro_ja.txt"), encoding="utf-8").read().rstrip("\n")

GEAR = []
for l in open(os.path.join(WORK, "gear.txt"), encoding="utf-8"):
    f = [x.strip() for x in l.split("|")]
    iid, il = f[0].split()
    if il != "730":
        continue
    GEAR.append((int(iid), f[1], f[1].split(" of ")[-1], f[5]))
GEAR.sort()
assert len(GEAR) == 35, len(GEAR)

UAH = {"map": {"map": "x6t1/00", "size": 180, "x": 8.7, "y": 13.5, "label": "Uah'shepya"},
       "say": "จุดแลก: Uah'shepya ใน Solution Nine — Nexus Arcade (X: 8.7 Y: 13.5)",
       "say_en": "Where to exchange: Uah'shepya in Solution Nine — Nexus Arcade (X: 8.7 Y: 13.5)"}

rewards = [
    {"kind": "token", "name": "Clouddark Demimateria I", "icon_src": ICON("ui/icon/020000/020261_hr1.tex"),
     "say": "ได้ 2 ชิ้นทุกครั้งที่เคลียร์\n\nแลกที่ Uah'shepya ใน Solution Nine — Nexus Arcade (X: 8.7 Y: 13.5)\n"
            "หมวก มือ เท้า IL730: 2 ชิ้น\nเสื้อ กางเกง IL730: 3 ชิ้น\nmount Shroud of Darkness: 99 ชิ้น\n\n"
            "ตั้งแต่ patch 7.16 แลก I หลายชิ้นเป็น II ได้ (ในเกม: I 5 ชิ้น ต่อ II 1 ชิ้น)",
     "say_en": "Every clear gives 2\n\nExchange them with Uah'shepya in Solution Nine — Nexus Arcade (X: 8.7 Y: 13.5)\n"
               "Head, hands, feet IL730: 2\nBody, legs IL730: 3\nShroud of Darkness mount: 99\n\n"
               "Since patch 7.16 several I trade for a II (in game: 5 I for 1 II)",
     "pics": [UAH]},
    {"kind": "token", "name": "Clouddark Demimateria II", "icon_src": ICON("ui/icon/020000/020264_hr1.tex"),
     "say": "ได้ 1 ชิ้นทุกครั้งที่เคลียร์ + โบนัสคนเคลียร์ครั้งแรก ×2\n\nแลกที่ Uah'shepya (X: 8.7 Y: 13.5)\n"
            "mount Dais of Darkness: 75 ชิ้น\nทรงผม Modern Aesthetics - A Half Times Two: 49 ชิ้น",
     "say_en": "Every clear gives 1, plus a first-clear bonus ×2\n\nExchange them with Uah'shepya (X: 8.7 Y: 13.5)\n"
               "Dais of Darkness mount: 75\nModern Aesthetics - A Half Times Two hairstyle: 49",
     "pics": [UAH]},
    {"kind": "other", "name": "Clouddark armor (IL 730)", "ilvl": 730, "icon_src": ICON("ui/icon/057000/057200_hr1.tex"),
     "say": "ชุด IL730 แลกด้วย Clouddark Demimateria I\nหมวก มือ เท้า: 2 ชิ้น / เสื้อ กางเกง: 3 ชิ้น\nแตะไอคอนเพื่อดูชื่อแต่ละชิ้น",
     "say_en": "IL730 armour for Clouddark Demimateria I\nHead, hands, feet: 2 / body, legs: 3\nTap an icon for each piece's name",
     "pieces": [{"name": n, "job": j, "icon_src": ICON(p)} for _, n, j, p in GEAR]},
    {"kind": "mount", "name": "Shroud of Darkness", "icon_src": ICON("ui/icon/068000/068298_hr1.tex"),
     "say": "แลกด้วย Clouddark Demimateria I 99 ชิ้น", "say_en": "99 Clouddark Demimateria I"},
    {"kind": "mount", "name": "Dais of Darkness", "icon_src": ICON("ui/icon/068000/068299_hr1.tex"),
     "say": "แลกด้วย Clouddark Demimateria II 75 ชิ้น", "say_en": "75 Clouddark Demimateria II"},
    {"kind": "other", "name": "Modern Aesthetics - A Half Times Two", "icon_src": ICON("ui/icon/026000/026178_hr1.tex"),
     "say": "ทรงผม: แลกด้วย Clouddark Demimateria II 49 ชิ้น", "say_en": "A hairstyle: 49 Clouddark Demimateria II"},
    {"kind": "minion", "name": "Wisp of Darkness", "icon_src": ICON("ui/icon/059000/059937_hr1.tex"),
     "say": "ของ rare ดรอปจากหีบ", "say_en": "A rare drop from the chest"},
    {"kind": "other", "name": "Limited Time Bonus / first-clear bonus", "icon_src": None,
     "say": "Limited Time Bonus: เข้าตอนที่ Duty Finder มีไอคอนหีบ เคลียร์แล้วโอกาสดรอปกับจำนวนของจากหีบอาจเพิ่มขึ้น\n"
            "โบนัสเคลียร์ครั้งแรก: ถ้ามีคนที่ยังไม่เคยเคลียร์อยู่ในทีม จะได้ของบางอย่างเพิ่มตามจำนวนคนที่ยังไม่เคยเคลียร์",
     "say_en": "Limited Time Bonus: enter while the Duty Finder shows a chest icon and a clear may raise the chest's drop chance and count\n"
               "First-clear bonus: with players who have never cleared it, some rewards are added in proportion to how many there are"},
]
for r in rewards:
    if r.get("icon_src") is None:
        r.pop("icon_src", None)

F = S.FULL
PANELS = [
    ("ที่ยืนหลัง Deluge ครั้งที่ 2", "After Deluge 2: the layout", S.base(F),
     ["วงใน: B + ST·H1 ของ A และ C", "A เกาะตะวันตก / C เกาะตะวันออก"], ["Inner: B + A/C's ST·H1", "A west island / C east island"]),
    ("Third Art ครั้งแรก: spread", "Third Art 1: spread", S.third_art("spread", F),
     ["ถือด้านนอกเป็นเหนือ", "D1 D2 ล่อข้างตัวมันตรงๆ"], ["Outer side as north", "D1 D2 bait straight to its sides"]),
    ("Third Art ครั้งแรก: คู่", "Third Art 1: pairs", S.third_art("pairs", F),
     ["MT·H2 / D1·D3 / D2·D4", "MT D1 D2 ในวงเป้า"], ["MT·H2 / D1·D3 / D2·D4", "MT D1 D2 in its circle"]),
    ("Third Art ครั้งแรก: tower", "Third Art 1: towers", S.third_art("towers", F),
     ["เหนือ/ตะวันตก: MT D1 D3", "ใต้/ตะวันออก: H2 D2 D4"], ["North/west: MT D1 D3", "South/east: H2 D2 D4"]),
    ("Third Art หลัง Looming: คู่", "Third Art after Looming: pairs", S.after_island("pairs", F),
     ["คนเคยวงใน (T H D) ในวงเป้า", "ถือด้านนอกเป็นเหนือ"], ["Once-inner T H D in its circle", "Outer side as north"]),
    ("tower หลัง Looming", "Towers after Looming", S.after_island("towers", F),
     ["เคยวงใน: เหนือ/ตะวันตก", "วงนอกมาตลอด: ใต้/ตะวันออก"], ["Once inner: north/west", "Outer all along: south/east"]),
    ("Ghastly Gloom: กากบาท", "Ghastly Gloom: cross", S.gloom("cross", F),
     ["วงใน: 3 ช่องนอกของมุม", "วงนอก: ครึ่งนอกของเกาะ"], ["Inner: the corner's 3 outer tiles", "Outer: the island's outer half"]),
    ("Ghastly Gloom: โดนัท", "Ghastly Gloom: donut", S.gloom("donut", F),
     ["เข้าใกล้บอส"], ["In close to the boss"]),
    ("Thorny Vine วงนอก", "Thorny Vine, outer", S.thorns(1, None, F),
     ["H2 D2 D3 D4 รับสาย", "MT D1 ออกไปขอบนอก"], ["H2 D2 D3 D4 take the tethers", "MT D1 out to the edge"]),
    ("Diffusive-force Particle Beam", "Diffusive-force Particle Beam", S.diffusive(F),
     ["spread ตามภาพ ห่างกัน"], ["Spread as drawn, well apart"]),
    ("Active-pivot (ตามเข็ม)", "Active-pivot (clockwise)", S.pivot(3, True, F),
     ["ฝั่งไม่ปลอดภัยเดิน T > H > D", "Tank ฝั่งปลอดภัยชิดปลายมุม"], ["Unsafe side moves T > H > D", "Safe-side tanks to the far corner"]),
    ("Looming Chaos: ที่ยืน", "Looming Chaos: where to stand", S.looming(False, F),
     ["วงนอก: MT H2 D1 ด้านนอกเกาะ", "D2 D3 D4 ฝั่งใน"], ["Outer: MT H2 D1 on the outside", "D2 D3 D4 on the inner side"]),
]
cheatsheet = {
    "title": "The Cloud of Darkness (Chaotic) — Cheatsheet", "title_en": "The Cloud of Darkness (Chaotic) — Cheatsheet",
    "columns": 3,
    "panels": [{"title": t, "title_en": te, "scene": sc, "strict": True, "ring": max(3, round(sc.get("iconSize", 3))),
                "lines": l, "lines_en": le} for t, te, sc, l, le in PANELS],
    "footer": "A = alliance A / B = alliance B / C = alliance C", "footer_en": "A = alliance A / B = alliance B / C = alliance C",
    "credit": "อ้างอิง cheatsheet จาก game8 · แปลและวาดใหม่โดย Cafe And SHabu",
    "credit_en": "Cheatsheet after game8 · translated and redrawn by Cafe And SHabu",
}

guide = {
    "slug": "cod-chaotic", "short": "CoD (Chaotic)", "sort": 1,
    "name": "The Cloud of Darkness (Chaotic)",
    "category": "chaotic", "expansion": "Dawntrail", "patch": "7.15",
    "source_name": "game8", "source_url": "https://game8.jp/ff14/641317",
    "content_key": "cha:The Cloud of Darkness (Chaotic)",
    "note": NOTE, "en": {"note": NOTE_EN},
    "req": {"level": 100, "ilvl": 710, "party": 24, "minutes": 90,
            "unlock": "เคลียร์ Main Quest Dawntrail (เควสต์สุดท้าย Dawntrail) ก่อน\n"
                      "แล้วรับเควสต์ How the West Was Sung จาก Wandering Minstrel ที่ Tuliyollal (X: 11.1 Y: 14.6)\n"
                      "ดันเจี้ยนนี้ sync item level 735",
            "unlock_en": "Finish the Dawntrail main scenario first (its last quest is Dawntrail)\n"
                         "then take How the West Was Sung from the Wandering Minstrel in Tuliyollal (X: 11.1 Y: 14.6)\n"
                         "The duty syncs item level to 735",
            "unlock_pics": [{"map": {"map": "y6t1/00", "size": 180, "x": 11.1, "y": 14.6, "label": "Wandering Minstrel"},
                             "say": "Tuliyollal (X: 11.1 Y: 14.6) — Wandering Minstrel",
                             "say_en": "Tuliyollal (X: 11.1 Y: 14.6) — the Wandering Minstrel"}]},
    "macro_ja": MACRO_JA,
    "xref_name": "kanatan.info", "xref_url": "https://kanatan.info/archives/38822195.html",
}

defaults = {"frame": [3, 2], "bg": S.BG, "arena": None, "waymarks": {}, "iconSize": 3.4, "markSize": 4, "bossSize": 6, "ring": 3}

data = {"guide": guide, "defaults": defaults, "steps": steps, "rewards": rewards, "cheatsheet": cheatsheet}
json.dump(data, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("steps", len(steps), "scenes", sum(1 for s in steps if s["scene"]), "refs", sum(len(s.get("refs", [])) for s in steps),
      "panels", len(cheatsheet["panels"]))
