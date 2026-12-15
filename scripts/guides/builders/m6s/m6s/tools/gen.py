"""Builds scripts/guides/data/m6s.json (M6S, Sugar Riot: game8's plan, Lucrezia's video for the footage).
usage (from the worktree root): python -I scripts/guides/builders/m6s/m6s/tools/gen.py"""
import sys, json, os, re, html
sys.stdout.reconfigure(encoding="utf-8")
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import scenes as S

WORK = r"scripts/guides/.work/m6s"
OUT = r"scripts/guides/data/m6s.json"
FRAMES = r"scripts/guides/data/frames/m6s"
URLS = [l.strip() for l in open(WORK + "/imgs.txt", encoding="utf-8") if l.strip()]
G8 = lambda k: URLS[k - 1]          # game8 picture k = dl/img/kk
ICON = lambda p: f"https://v2.xivapi.com/api/asset?path={p}&format=png"
LUC = "1sldDuI4QU4"                 # Lucrezia: M6S first-look guide (game8 credits it for the second half)
MISSING = []


def F(name, t, say, say_en):
    """A footage picture from Lucrezia's video (left out, and listed, while its file is not made yet)."""
    if not os.path.exists(f"{FRAMES}/{name}.webp"):
        MISSING.append(name)
        return None
    return (f"frames/m6s/{name}.webp", say, say_en, "Lucrezia", f"https://youtu.be/{LUC}?t={t}")


# xivjpraids' macro blocks (English first, then Japanese)
_x = open(WORK + "/dl/xjr-m6s.html", encoding="utf-8").read()
PRES = [html.unescape(re.sub(r"<[^>]+>", "", p)) for p in re.findall(r"<pre[^>]*>(.*?)</pre>", _x, re.S)]
MACRO_EN, MACRO_JA = PRES[0].rstrip("\n"), PRES[1].rstrip("\n")
MACRO_EN = MACRO_EN.replace("ー", "─").replace("：", ":")  # no kana where readers see English

steps = []


def step(phase, mech, name, name_en, note, note_en, strict=False, pic=None, scene=None, says=None, says_en=None, refs=None, mech_en=None):
    refs = [r for r in (refs or []) if r]
    s = {"phase": phase[0], "mech": mech, "name": name, "note": note, "strict": strict}
    if says:
        s["says"] = says
    if pic:
        s["game8"] = [G8(k) for k in (pic if isinstance(pic, (list, tuple)) else [pic])]
    if refs:
        s["refs"] = [{"src": r[0], "say": r[1], "by": r[3], "url": r[4]} for r in refs]
    if scene is not None:
        s["ring"] = 5.0
        s["scene"] = scene
    else:
        s["scene"] = None
    en = {"phase": phase[1], "mech": mech_en or mech, "name": name_en, "note": note_en}
    if says_en:
        en["says"] = says_en
    if refs:
        en["refs"] = [r[2] for r in refs]
    s["en"] = en
    steps.append(s)


P0 = ("เตรียมตัว", "Setup")
P1 = ("ช่วงแรก", "First half")
P2 = ("ช่วง add", "Adds")
P3 = ("ช่วงหลัง", "Second half")


def pairs_says(pairs, th="คู่กับ {o}", en="With {o}", extra=None):
    a, b = {}, {}
    for x, y in pairs:
        for k, o in ((x, y), (y, x)):
            a[k] = th.format(o=o) + (extra[0].get(k, "") if extra else "")
            b[k] = en.format(o=o) + (extra[1].get(k, "") if extra else "")
    return a, b


def same(th, en, seats):
    return {k: th for k in seats}, {k: en for k in seats}


# ------------------------------------------------------------------ setup
step(P0, "Waymarks", "Marker", "Waymarks",
     "game8 ไม่ได้วาง marker ไว้\nใช้ preset ของ xivjpraids (เอาไว้ดูทิศ):\nA เหนือ\nB ตะวันออก\nC ใต้\nD ตะวันตก\n"
     "1 ตะวันตกเฉียงเหนือ\n2 ตะวันออกเฉียงเหนือ\n3 ตะวันออกเฉียงใต้\n4 ตะวันตกเฉียงใต้\n\n"
     "ทุกอันห่างกลางลาน 8.6 yalm\nแผนนี้ใช้แค่ A กับ C (Wave 4 ช่วง add)",
     "game8 places no waymarks\nThis uses xivjpraids' preset (for directions):\nA north\nB east\nC south\nD west\n"
     "1 north-west\n2 north-east\n3 south-east\n4 south-west\n\n"
     "All of them 8.6 yalms from the middle\nThe plan only uses A and C (Wave 4 of the adds)",
     strict=False, scene=S.waymarks())

# ------------------------------------------------------------------ first half
step(P1, "Mousse Mural", "raid-wide เวท", "A magic raid-wide",
     "Mousse Mural: raid-wide เวท (magic)\nใช้ mitigate และ barrier\n\n"
     "ถ้าจะใช้ LB2 ตอนเริ่มช่วง add:\nครั้งนี้รับด้วย barrier อย่างเดียว\nทุกคนเลือดเหลือน้อยมาก (ถ้าใส่ของ IL740 ครบ)\n"
     "Healer ใช้ heal GCD กลับทันที: ได้ Nice heal เกจ LB ขึ้นเร็ว",
     "Mousse Mural: a magic raid-wide\nUse mitigation and barriers\n\n"
     "If you want LB2 at the start of the adds:\ntake this one on barriers only\neveryone drops very low (in full IL740 gear)\n"
     "Healers heal it straight back with GCDs: the big heal fills the LB gauge fast",
     strict=False)

step(P1, "Color Riot", "Tank buster 2 สี: ใกล้ / ไกล", "Two-colour tank buster: near / far",
     "Color Riot: Tank buster 2 สี แดงกับน้ำเงิน\nสีที่บอสชูปืนขึ้น: โดนคนที่ใกล้บอสที่สุด\nสีที่บอสชี้ปืนลง: โดนคนที่ไกลบอสที่สุด\n\n"
     "Tank ที่โดนสีไหน ติด debuff สีนั้น (Warm Tint แดง / Cool Tint น้ำเงิน): รับสีนั้นซ้ำไม่ได้\n"
     "ดู debuff ตัวเอง แล้วเลือก: เข้าชิดเท้าบอส หรือออกไกลสุด\n\n"
     "Tank อีกคนทำตรงข้าม\nDPS + Healer: อยู่หลังบอส นอกวงเป้าบอส",
     "Color Riot: a tank buster in two colours, red and blue\nThe colour of the raised gun hits whoever is nearest the boss\nThe colour of the lowered gun hits whoever is farthest\n\n"
     "A tank hit by a colour gets its debuff (Warm Tint red / Cool Tint blue): don't take that colour again\n"
     "Read your debuff, then choose: right at the boss's feet, or as far away as you can\n\n"
     "The other tank does the opposite\nDPS + healers: behind the boss, outside her target ring",
     strict=False, pic=[2, 1, 3, 4], scene=S.color_riot(),
     refs=[F("color-riot", 140, "Color Riot (รอบนี้): สีแดงลงคนที่ใกล้บอส / สีน้ำเงินลงคนที่ไกลที่สุด", "Color Riot (this time): red on whoever is nearest, blue on whoever is farthest")])

step(P1, "Color Riot", "เก็บ cooldown ไว้ก่อนช่วง add", "Keep cooldowns for the adds",
     "Color Riot ก่อนช่วง add มาประมาณ:\n0:20\n1:20\n3:26\nช่วง add: 3:50 – 6:30\n\n"
     "ช่วง add คือจุดยากของชั้นนี้: add ตีแรงมาก\nครั้งที่ 3 (3:26): ใช้ mitigate สั้นของ Tank (Holy Sheltron / Bloodwhetting / Heart of Corundum)\n"
     "เก็บ mitigate 120 วินาทีไว้ใช้ช่วง add",
     "Color Riot before the adds comes at about:\n0:20\n1:20\n3:26\nThe adds: 3:50 – 6:30\n\n"
     "The adds are this floor's hard part: they hit very hard\nThe third one (3:26): use a tank's short mitigation (Holy Sheltron / Bloodwhetting / Heart of Corundum)\n"
     "Keep the 120-second mitigation for the adds",
     strict=False)

DS = "Wingmark + Color Clash + Double Style"
DS_NOTE = ("Wingmark: ทุกคนติด debuff หมดเวลาแล้วกระโดดไกลไปทางที่หันหน้า\n"
           "Color Clash: บอสยิง 2 นัด = stack 4:4 / ยิง 4 นัด = stack คู่ (2:2:2:2)\n"
           "Double Style: บอสวาดภาพ 2 ภาพ ภาพละท่า safe อยู่ที่มุมลานมุมใดมุมหนึ่งเสมอ\n\n"
           "ลำดับ: จำจำนวนนัด > หามุม safe > หันหน้าไปมุมนั้น กระโดดด้วย Wingmark > รับ stack ที่มุม\n\n")
DS_NOTE_EN = ("Wingmark: everyone gets a debuff and, when it runs out, jumps far the way they face\n"
              "Color Clash: 2 shots = 4:4 stacks / 4 shots = pair stacks (2:2:2:2)\n"
              "Double Style: the boss paints two pictures, each its own attack; the safe spot is always one corner\n\n"
              "In order: remember the shots > find the safe corner > face it and jump with Wingmark > take the stacks there\n\n")
step(P1, DS, "① Succubus ×2: ตะวันออกเฉียงเหนือ", "① Succubus ×2: north-east",
     DS_NOTE + "เส้นต่อจากภาพไปที่ไหน ท่าออกจากตรงนั้น (ดูท่าของแต่ละภาพท้ายหัวข้อนี้)\n\nภาพนี้: Succubus 2 ภาพ: safe ตะวันออกเฉียงเหนือ",
     DS_NOTE_EN + "Where a picture's tether lands is where its attack comes from (each picture's attack is at the end of this part)\n\nHere: two succubi: safe north-east",
     strict=False, pic=5, scene=S.style(1),
     refs=[F("double-style", 80, "Double Style: บอสวาดภาพ 2 ภาพ (Succubus ×2) เส้นต่อไปขอบไหน ท่าออกจากตรงนั้น", "Double Style: two pictures (two succubi); each attack comes from the edge its tether reaches")])
step(P1, DS, "② Succubus + Morbol: ตะวันออกเฉียงใต้", "② Succubus + morbol: south-east",
     "ภาพนี้: Succubus + Morbol: safe ตะวันออกเฉียงใต้",
     "Here: a succubus and a morbol: safe south-east",
     strict=False, pic=6, scene=S.style(2))
step(P1, DS, "③ Morbol ×2: มุมระหว่างพัด", "③ Morbol ×2: the corner between the cones",
     "ภาพนี้: Morbol 2 ภาพ: safe ตะวันตกเฉียงใต้\nMorbol 2 ภาพ: safe คือมุมเดียวระหว่างพัดสองอันเสมอ",
     "Here: two morbols: safe south-west\nWith two morbols the safe spot is always the one corner between the cones",
     strict=False, pic=7, scene=S.style(3))
step(P1, DS, "④ Succubus + Bomb: ตะวันตกเฉียงใต้", "④ Succubus + bomb: south-west",
     "ภาพนี้: Succubus + Bomb: safe ตะวันตกเฉียงใต้",
     "Here: a succubus and a bomb: safe south-west",
     strict=False, pic=8, scene=S.style(4))
step(P1, DS, "⑤ Morbol + Bomb: ตะวันตกเฉียงเหนือ", "⑤ Morbol + bomb: north-west",
     "ภาพนี้: Morbol + Bomb: safe ตะวันตกเฉียงเหนือ",
     "Here: a morbol and a bomb: safe north-west",
     strict=False, pic=9, scene=S.style(5))
step(P1, DS, "⑥ Morbol + Heaven bomb: ตะวันตกเฉียงเหนือ", "⑥ Morbol + heaven bomb: north-west",
     "ภาพนี้: Morbol + Heaven bomb: safe ตะวันตกเฉียงเหนือ\nHeaven bomb ระเบิดที่แถวฝั่งตรงข้ามเส้น",
     "Here: a morbol and a heaven bomb: safe north-west\nThe heaven bombs go off in the column opposite their tethers",
     strict=False, pic=10, scene=S.style(6))

CL_TH = {"D4": " (มุม)", "H2": " (มุม)", "D3": " (ด้านเหนือ)", "H1": " (ด้านเหนือ)", "MT": " (กลาง)", "D1": " (กลาง)", "ST": " (ด้านตะวันตก)", "D2": " (ด้านตะวันตก)"}
CL_EN = {"D4": " (the corner)", "H2": " (the corner)", "D3": " (north side)", "H1": " (north side)", "MT": " (middle)", "D1": " (middle)", "ST": " (west side)", "D2": " (west side)"}
a, b = pairs_says([("H1", "D3"), ("MT", "D1"), ("ST", "D2"), ("H2", "D4")], "stack คู่กับ {o}", "Pair stack with {o}", (CL_TH, CL_EN))
step(P1, DS, "Color Clash: stack คู่ (4 นัด)", "Color Clash: pair stacks (4 shots)",
     "กระโดดไปมุม safe แล้ว Color Clash ตามมา\nบอสยิง 4 นัด: stack คู่ 2:2:2:2\n\n"
     "หันหน้าเข้ากลางลาน เรียงตาม macro:\nแถวหน้า (จากซ้าย): H1·D3 / MT·D1 / ST·D2\nแถวหลัง: H2·D4\n\nภาพนี้: safe ตะวันตกเฉียงเหนือ",
     "After the jump to the safe corner, Color Clash comes\n4 shots: pair stacks, 2:2:2:2\n\n"
     "Face the middle; the macro's rows:\nFront (from the left): H1·D3 / MT·D1 / ST·D2\nBack: H2·D4\n\nHere: safe north-west",
     strict=True, pic=11, scene=S.clash(False), says=a, says_en=b,
     refs=[F("color-clash", 75, "Color Clash: นับนัดที่บอสยิง 2 นัด = stack 4:4 / 4 นัด = stack คู่", "Color Clash: count the shots: 2 = 4:4 stacks / 4 = pair stacks")])
a, b = same("กลุ่ม MT: MT H1 D1 D3", "MT's group: MT H1 D1 D3", ["MT", "H1", "D1", "D3"])
a2, b2 = same("กลุ่ม ST: ST H2 D2 D4", "ST's group: ST H2 D2 D4", ["ST", "H2", "D2", "D4"])
a.update(a2); b.update(b2)
step(P1, DS, "Color Clash: stack 4:4 (2 นัด)", "Color Clash: 4:4 stacks (2 shots)",
     "บอสยิง 2 นัด: stack 4:4\nหันหน้าเข้ากลางลาน:\nซ้าย: กลุ่ม MT (MT H1 D1 D3)\nขวา: กลุ่ม ST (ST H2 D2 D4)\n\nภาพนี้: safe ตะวันตกเฉียงเหนือ",
     "2 shots: 4:4 stacks\nFacing the middle:\nLeft: MT's group (MT H1 D1 D3)\nRight: ST's group (ST H2 D2 D4)\n\nHere: safe north-west",
     strict=True, pic=12, scene=S.clash(True), says=a, says_en=b)

step(P1, DS, "ท่าของภาพ: Succubus", "The pictures: succubus",
     "Succubus: วงกลมใหญ่มาก จากจุดที่เส้นต่อ (ขอบลาน)",
     "Succubus: a huge circle from where its tether lands (the edge)",
     strict=False, pic=[14, 13], scene=S.paint("succubus"))
step(P1, DS, "ท่าของภาพ: Morbol", "The pictures: morbol",
     "Morbol: พัดใหญ่ 90° จากจุดที่เส้นต่อ\nMorbol 2 ภาพ: safe คือมุมเดียวระหว่างพัดเสมอ",
     "Morbol: a huge 90° cone from where its tether lands\nTwo morbols: the safe spot is always the one corner between them",
     strict=False, pic=[16, 15], scene=S.paint("morbol"))
step(P1, DS, "ท่าของภาพ: Bomb", "The pictures: bomb",
     "Bomb: ระเบิด 3 ลูกเรียงแนวตั้ง\nวงกลมระเบิดที่แถวที่เส้นต่อ",
     "Bomb: three bombs in a column\nThe circles go off in the column its tethers reach",
     strict=False, pic=[18, 17], scene=S.paint("bomb"))
step(P1, DS, "ท่าของภาพ: Heaven bomb", "The pictures: heaven bomb",
     "Heaven bomb: ระเบิดมีปีก 3 ลูกเรียงแนวตั้ง\nบินข้ามไประเบิดแถวฝั่งตรงข้ามเส้น\nต่างจาก Bomb: ฝั่งที่เส้นต่อคือฝั่ง safe",
     "Heaven bomb: three winged bombs in a column\nThey fly over and go off in the column opposite their tethers\nUnlike the bomb: the tethered side is the safe side",
     strict=False, pic=[20, 19], scene=S.paint("heaven"))

SM = "Sticky Mousse"
SP_TH = {"D3": "หน้าบอส ซ้าย", "D4": "หน้าบอส ขวา", "H1": "ตะวันตกของบอส", "H2": "ตะวันออกของบอส",
         "MT": "ใต้บอส: จาก A ทวนเข็ม ไปฝั่งที่ใกล้", "ST": "ใต้บอส: จาก A ตามเข็ม ไปฝั่งที่ใกล้", "D1": "หลังบอส ซ้าย", "D2": "หลังบอส ขวา"}
SP_EN = {"D3": "In front, left", "D4": "In front, right", "H1": "West of the boss", "H2": "East of the boss",
         "MT": "Under the boss: from A, anticlockwise, the nearer side", "ST": "Under the boss: from A, clockwise, the nearer side",
         "D1": "Behind, left", "D2": "Behind, right"}
step(P1, SM, "① ยืน spread พื้นฐาน", "① The basic spread",
     "Sticky Mousse: วงกลมลงที่ 2 คนแบบสุ่ม (ไม่ลง Tank)\nแล้ว stack 4:4 ที่ 2 คนนั้น\n\n"
     "ยืน spread พื้นฐานตาม macro ก่อน (อิงทิศเหนือ Tank อยู่ใต้บอส):\nเหนือ: D3 D4\nกลาง: H1 · บอส · H2\nใต้: D1 D2\n\n"
     "Tank อยู่กลาง:\nMT: จาก A ไปทางทวนเข็ม ไปข้างที่ใกล้\nST: จาก A ไปทางตามเข็ม ไปข้างที่ใกล้\n\nภาพนี้: วงกลมลง H1 กับ D2",
     "Sticky Mousse: circles drop on two players at random (never a tank)\nthen 4:4 stacks on those two\n\n"
     "Stand in the macro's basic spread first (north-based, tanks under the boss):\nNorth: D3 D4\nMiddle: H1 · boss · H2\nSouth: D1 D2\n\n"
     "The tanks in the middle:\nMT: from A anticlockwise, to the nearer side\nST: from A clockwise, to the nearer side\n\nHere: the circles drop on H1 and D2",
     strict=True, pic=21, scene=S.mousse(1), says=SP_TH, says_en=SP_EN,
     refs=[F("sticky-mousse", 131, "Sticky Mousse: stack 4:4 ลงที่ 2 คนที่โดนวง คนอื่นไปรวมคนที่ใกล้", "Sticky Mousse: the 4:4 stacks land on the two hit; everyone else joins the nearer")])
step(P1, SM, "② stack 4:4 ที่คนโดน", "② 4:4 on the two hit",
     "② คนที่โดนวงกลมติดหนึบ ขยับไม่ได้\nคนอื่นไปรวม stack กับคนที่ใกล้ตัว\n\nภาพนี้: กลุ่ม H1 ฝั่งตะวันตก / กลุ่ม D2 ฝั่งตะวันออก",
     "② The two hit are stuck and can't move\nEveryone else joins whichever of them is nearer\n\nHere: H1's group west / D2's group east",
     strict=True, pic=22, scene=S.mousse(2))

SG = "Sugarscape (desert)"
step(P1, SG, "พื้นเป็นทะเลทราย + debuff ร้อน", "The desert and its heat debuffs",
     "Sugarscape: พื้นเป็นทะเลทราย\nทุกคนติด Sweltering (DoT)\n\n"
     "Heating Up: Healer 2 คนเสมอ + Tank 1 + DPS 1\nหมดเวลา: วงกลมใหญ่รอบตัวเอง\n"
     "Healer: ระเบิดช้า ตอนทรายดูด (quicksand)\nTank + DPS: ระเบิดตอนกระบองเพชรใกล้จบ\n\n"
     "Burning Up: 1 คนที่ไม่ใช่ Healer และไม่มี Heating Up\nหมดเวลา: stack (แบ่งดาเมจ)\nระเบิดพร้อม Heating Up ของ Tank + DPS: 2 คนนั้นออกห่าง stack ไกล ๆ",
     "Sugarscape: the floor turns to desert\nEveryone gets Sweltering (a DoT)\n\n"
     "Heating Up: always both healers + 1 tank + 1 DPS\nWhen it runs out: a big circle around yourself\n"
     "Healers: theirs goes off late, during the quicksand\nTank + DPS: theirs goes off as the cacti end\n\n"
     "Burning Up: 1 player who is not a healer and has no Heating Up\nWhen it runs out: a stack\nIt goes off with the tank's and DPS's Heating Up: those two get well away from the stack",
     strict=False, pic=[23, 24])

step(P1, SG, "Layer ครั้งที่ 1: กระบองเพชร", "Layer 1: the cacti",
     "Layer: กระบองเพชรงอกขึ้นมา ระเบิดวงกลม (Spray Pain) ต่อเนื่อง\nกระบองเพชรขึ้นเป็นแบบ: รวมกันที่ขอบเหนือ ขยับซ้าย-ขวาหลบ\n"
     "ไปฝั่งที่กระบองเพชรไม่ขึ้นสลับไปมา\nแบบเดียวที่ต่างคือกระบองเพชรขึ้นที่เท้าบอส: ต้องล่อจากฝั่งตะวันออก ไม่งั้น safe แคบมาก\n\n"
     "ตอนใกล้จบ Heating Up (Tank + DPS) กับ Burning Up ระเบิด:\nmacro: 6 คนอยู่เหนือ / Tank ที่มี Heating Up ตะวันตกเฉียงใต้ / DPS ที่มี Heating Up ตะวันออกเฉียงใต้\n"
     "ถ้า MT ได้ Heating Up: สลับ Tank (ดูภาพใน cheatsheet)",
     "Layer: cacti grow and keep bursting in circles (Spray Pain)\nThey follow patterns: gather at the north edge and step left and right to dodge\n"
     "Keep switching to the side with no cactus\nThe one odd pattern is a cactus at the boss's feet: bait from the east, or the safe space gets very small\n\n"
     "Near the end, Heating Up (tank + DPS) and Burning Up go off:\nthe macro: 6 north / the tank with Heating Up south-west / the DPS with it south-east\n"
     "If MT gets Heating Up: swap tanks (the picture is in the cheatsheet)",
     strict=False,
     refs=[F("cactus", 172, "กระบองเพชรงอกรอบลาน ระเบิดวงกลมทีละต้น: ไปฝั่งที่ไม่มีต้นขึ้น", "The cacti grow round the room and burst one by one: go to the side with none")])

QS_TH = {"H1": "ตะวันตกเฉียงเหนือ (ถ้าโดนทับ: ตะวันตกเฉียงใต้)", "H2": "ตะวันออกเฉียงใต้ (ถ้าโดนทับ: ตะวันตกเฉียงใต้)"}
QS_EN = {"H1": "North-west (if crushed: south-west)", "H2": "South-east (if crushed: south-west)"}
for k in ("MT", "ST", "D1", "D2", "D3", "D4"):
    QS_TH[k] = "ตะวันออกเฉียงเหนือ (ถ้าโดนทับ: ตะวันตกเฉียงใต้)"
    QS_EN[k] = "North-east (if crushed: south-west)"
step(P1, SG, "Layer ครั้งที่ 2: ทรายดูด ① แบบปกติ", "Layer 2: quicksand ① the usual",
     "Layer: ทรายดูดกลางลาน + กระบองเพชรขึ้นอีก\nมุมลาน 3 ใน 4 มุมเป็น safe\nHealer 2 คนมี Heating Up ระเบิดตอนนี้: ใช้คนละมุม\n\n"
     "H1: ตะวันตกเฉียงเหนือ\nH2: ตะวันออกเฉียงใต้\nคนอื่น: ตะวันออกเฉียงเหนือ\nมุมไหนโดนกระบองเพชรทับ: คนนั้นไปตะวันตกเฉียงใต้ (มุมสำรอง)",
     "Layer: quicksand in the middle + more cacti\n3 of the 4 corners are safe\nBoth healers' Heating Up goes off now: one corner each\n\n"
     "H1: north-west\nH2: south-east\nEveryone else: north-east\nWhoever's corner a cactus crushes: south-west (the spare corner)",
     strict=True, pic=25, scene=S.sands(1), says=QS_TH, says_en=QS_EN,
     refs=[F("quicksand", 204, "Layer ครั้งที่ 2: ภาพทรายดูดบนผนัง กลางลานจมเป็นทรายดูด ใช้มุมลาน", "Layer 2: the quicksand picture on the wall; the middle sinks, use the corners")])
step(P1, SG, "② มุมตะวันออกเฉียงเหนือโดนทับ", "② The north-east corner crushed",
     "② บางครั้งกระบองเพชรทับมุมตะวันออกเฉียงเหนือ\nHealer ยืนที่เดิม\nคนอื่นไปตะวันตกเฉียงใต้",
     "② Sometimes a cactus crushes the north-east corner\nThe healers stay\nEveryone else goes south-west",
     strict=True, pic=26, scene=S.sands(2))
step(P1, SG, "③ Heating Up ของ Healer ระเบิด", "③ The healers' Heating Up goes off",
     "③ สุดท้าย Heating Up ของ Healer ระเบิด: วงใหญ่รอบ Healer แต่ละคน\nจบท่า",
     "③ Last, the healers' Heating Up goes off: a big circle on each\nDone",
     strict=False, pic=27, scene=S.sands(3))

PB = "Layer + Pudding Graf"
PB_TH = {"D3": "Bomb: ในทรายดูด คอลัมน์ 1", "D1": "Bomb: ในทรายดูด คอลัมน์ 2", "D2": "Bomb: ในทรายดูด คอลัมน์ 3", "D4": "Bomb: ในทรายดูด คอลัมน์ 4",
         "H1": "Heaven bomb: บนทราย หันหน้าเข้าทรายดูด คอลัมน์ 1", "MT": "Heaven bomb: บนทราย หันหน้าเข้าทรายดูด คอลัมน์ 2",
         "ST": "Heaven bomb: บนทราย หันหน้าเข้าทรายดูด คอลัมน์ 3", "H2": "Heaven bomb: บนทราย หันหน้าเข้าทรายดูด คอลัมน์ 4"}
PB_EN = {"D3": "Bomb: in the quicksand, column 1", "D1": "Bomb: in the quicksand, column 2", "D2": "Bomb: in the quicksand, column 3", "D4": "Bomb: in the quicksand, column 4",
         "H1": "Heaven bomb: on the sand, facing the quicksand, column 1", "MT": "Heaven bomb: on the sand, facing the quicksand, column 2",
         "ST": "Heaven bomb: on the sand, facing the quicksand, column 3", "H2": "Heaven bomb: on the sand, facing the quicksand, column 4"}
step(P1, PB, "① เส้น Bomb / Heaven bomb: แยกตามคู่", "① Bomb / heaven bomb tethers: split by pairs",
     "Layer: ทรายดูดครึ่งลาน\nDouble Style วาด Bomb (4 คน) กับ Heaven bomb (4 คน) ต่อเส้นกับผู้เล่น\nHeaven bomb บินไปทางที่ผู้เล่นหันหน้า\n\n"
     "ให้ระเบิดทุกลูกตกลงทรายดูด:\nคนต่อ Bomb: ยืนในทรายดูด\nคนต่อ Heaven bomb: ยืนบนทราย หันหน้าเข้าทรายดูด\n\n"
     "นับทรายดูดเป็นทิศเหนือ คู่เรียงจากซ้าย (macro): H1/D3 > MT/D1 > ST/D2 > H2/D4\nคนต่อ Bomb ในคู่ขึ้นไปฝั่งทรายดูด อีกคนอยู่ฝั่งทราย\n\n"
     "ภาพนี้: DPS ได้ Bomb / Tank + Healer ได้ Heaven bomb",
     "Layer: quicksand over half the floor\nDouble Style paints a bomb (4 players) and a heaven bomb (4 players), tethered to players\nA heaven bomb flies the way its player faces\n\n"
     "Sink every bomb in the quicksand:\nBomb tethers: stand in the quicksand\nHeaven bomb tethers: stand on the sand, facing the quicksand\n\n"
     "With the quicksand as north, the pairs from the left (macro): H1/D3 > MT/D1 > ST/D2 > H2/D4\nIn each pair the bomb's player goes to the quicksand side, the other stays on the sand\n\n"
     "Here: DPS have the bombs / tanks + healers the heaven bombs",
     strict=True, pic=28, scene=S.pudding(1), says=PB_TH, says_en=PB_EN,
     refs=[F("pudding-graf", 250, "Pudding Graf: Heaven bomb (มีปีก) + Bomb ต่อเส้นกับผู้เล่น", "Pudding Graf: the heaven bomb (winged) and the bomb, tethered to players")])
step(P1, PB, "② Pudding Graf: วงกลมทุกคน แล้วรีบขึ้นจากทรายดูด", "② Pudding Graf: circles on all, then out of the quicksand",
     "② Pudding Graf: debuff ทุกคน หมดเวลาวงกลมลงทุกคน แล้วระเบิดทำงาน\nรับวงแล้ว คนในทรายดูดรีบกลับขึ้นทราย",
     "② Pudding Graf: a debuff on all; when it runs out a circle lands on everyone, then the bombs start\nAfter your circle, whoever is in the quicksand gets back onto the sand quickly",
     strict=False, pic=29, scene=S.pudding(2),
     refs=[F("pudding-circles", 258, "Pudding Graf: วงกลมลงที่ทุกคน ยืนตามคอลัมน์ของคู่ วงไม่ซ้อนกัน", "Pudding Graf: a circle on everyone; stand in your pair's column so none overlap")])
step(P1, PB, "③ ระเบิดจมทรายดูด", "③ The bombs sink",
     "③ Heaven bomb กระโดดลงทรายดูด ระเบิดไม่ทำงาน\n④ ต่อด้วย raid-wide แล้ว Color Riot: DPS + Healer ไปหลังบอส",
     "③ The heaven bombs jump into the quicksand and fizzle\n④ Then a raid-wide and Color Riot: DPS + healers go behind the boss",
     strict=False, pic=30, scene=S.pudding(3))

# ------------------------------------------------------------------ the adds
AD = "Soul Sugar + Live Painting"
step(P2, AD, "ลำดับตี + จุดยากของชั้น", "Kill order + the hard part",
     "Soul Sugar: บอสเรียกพุดดิ้งหลายตัว\nLive Painting: พุดดิ้งกลายเป็น add\n\n"
     "ต้องฆ่า add ให้หมด แต่ DPS check โหดมาก\nทุก role ต้องเล่นดี: ลำดับตี / Tank ล่อ + mitigate / DPS ตีแรง / Healer heal + ตี\n\n"
     "ลำดับตี (macro): Jabberwock > Cat > Ray > Mu > Yan\nใช้ burst ทันทีที่พร้อม (ไม่รอรอบ)",
     "Soul Sugar: the boss calls several puddings\nLive Painting: the puddings turn into adds\n\n"
     "All the adds must die, and the DPS check is very tight\nEvery role has to play well: kill order / tank pulls + mitigation / DPS damage / healers heal and attack\n\n"
     "Kill order (macro): Jabberwock > Cat > Ray > Mu > Yan\nUse bursts on cooldown",
     strict=False,
     refs=[F("adds", 290, "Live Painting: บอสวาดพุดดิ้งให้เป็น add ตีตามลำดับ", "Live Painting: the boss paints the puddings into adds; kill them in order")])
step(P2, "Adds", "Yan", "Yan",
     "Yan: แกะตัวน่ารัก แต่ตีธรรมดา (auto-attack) แรงมาก\nMu เข้าใกล้เมื่อไร Yan ได้บัฟแรงขึ้นมากถาวร\nกฎเหล็ก: ดึง Yan ห่าง Mu เสมอ\nปกติ ST ดึง",
     "Yan: a cute ram whose auto-attacks hit very hard\nWhenever a Mu gets close, the Yan gets a huge buff for good\nThe iron rule: keep the Yan away from the Mu\nST usually holds it",
     strict=False, pic=31)
step(P2, "Adds", "Mu", "Mu",
     "Mu: กระรอก มาหลายตัว\nผ่านไปสักพัก บอสใช้ Ready Ore Not (raid-wide)\nแล้วร่าย Ore-rigato: ดาเมจแรงทั้งปาร์ตี้ + DoT\n"
     "Mu เหลือหลายตัวตอน Ore-rigato = wipe: ฆ่าให้หมดก่อน (เหลือ 1–2 ตัวยังรอด)\nอย่าพา Mu เข้าใกล้ Yan",
     "Mu: squirrels, several at a time\nAfter a while the boss uses Ready Ore Not (a raid-wide)\nthen casts Ore-rigato: heavy party damage + a DoT\n"
     "Several Mu alive at Ore-rigato = a wipe: kill them first (1–2 left is survivable)\nNever bring a Mu near the Yan",
     strict=False, pic=32)
step(P2, "Adds", "Gimme Cat", "Gimme Cat",
     "Gimme Cat: แมวบินไปทั่วลาน ดูดเกจ LB ทีละนิด\nใช้ AoE ครบ 3 ครั้ง ได้ stack 3 แล้วร่ายเวทใหญ่: ฆ่าให้ได้ก่อนร่าย\n"
     "AoE เล็งผู้เล่น: ถ้ารวมกันที่เดียว AoE ลงตรงนั้น",
     "Gimme Cat: a cat flying round the room, draining the LB gauge bit by bit\nAfter 3 AoEs it has 3 stacks and casts a huge spell: kill it before\n"
     "The AoEs target players: gather in one place and they land there",
     strict=False, pic=33)
step(P2, "Adds", "Feather Ray", "Feather Ray",
     "Feather Ray: ต่อเส้นกับคนที่ตีมันคนแรก (ไม่มีใครตี: ต่อกับใครก็ได้)\nแล้วยิง Water III ใส่คนนั้นหลายครั้ง: แอ่งน้ำค้างบนพื้น\n"
     "ล็อกตัว 2 คน + แอ่งน้ำกินพื้นที่ลานเรื่อย ๆ: ฆ่าให้เร็ว",
     "Feather Ray: tethers to whoever hits it first (if nobody does, to anyone)\nthen casts Water III on them over and over: the puddles stay\n"
     "It ties down 2 players and the puddles keep eating the floor: kill it fast",
     strict=False, pic=34)
step(P2, "Adds", "Jabberwock", "Jabberwock",
     "Jabberwock: เกิดแล้วติด marker ที่ Healer 1 คน แล้ว bind ไว้\nเดินเข้าหาคนนั้น ถึงตัวแล้วใช้ Slayous Snicker-snack: คนนั้นตาย\n"
     "Stun ได้: stun ให้เดินช้าลง แล้วฆ่าให้เร็วที่สุด",
     "Jabberwock: marks one healer and binds them\nWalks to them and, on arrival, kills them with Slayous Snicker-snack\n"
     "It can be stunned: stun it to slow it, and kill it as fast as you can",
     strict=False, pic=35,
     refs=[F("jabberwock", 360, "Jabberwock: ติด marker ที่ Healer แล้วเดินเข้าหา stun ตามลำดับแล้วฆ่าให้เร็ว", "Jabberwock: marks a healer and walks to them; stun it in turn and kill it fast")])

W1 = "Wave 1: Cat + Yan + Mu ×2"
W1_TH = {"MT": "Mu: ดึงไปทางตะวันออกเฉียงใต้", "ST": "Yan: ดึงทันที (ตะวันตก)", "D1": "ตี Yan", "D2": "ตี Yan",
         "D3": "ตี Cat (ยืนที่ Yan)", "D4": "ตี Cat (ยืนที่ Yan)", "H1": "ยืนที่ Yan", "H2": "ยืนที่ Yan"}
W1_EN = {"MT": "Mu: take them south-east", "ST": "Yan: grab it at once (west)", "D1": "Hit the Yan", "D2": "Hit the Yan",
         "D3": "Hit the cat (stand at the Yan)", "D4": "Hit the cat (stand at the Yan)", "H1": "Stand at the Yan", "H2": "Stand at the Yan"}
step(P2, W1, "① ดึง add", "① Pick up the adds",
     "ลำดับตี: Yan > Cat\nMT: ดึง Mu ไปทางตะวันออกเฉียงใต้\nST: ดึง Yan ตะวันตกทันที\nMelee: ฆ่า Yan ให้ทันก่อน Wave 2 มา\n"
     "Range: ตี Cat ถ้า Yan ลงช้าช่วยตี Yan\nburst ใช้ทันทีที่พร้อม แต่เก็บสกิล AoE แรง ๆ ไว้ Wave 2\n\n① add มา: MT ดึง Mu / ST ดึง Yan ตะวันตก",
     "Kill order: Yan > cat\nMT: take the Mu south-east\nST: grab the Yan in the west at once\nMelee: kill the Yan before Wave 2 arrives\n"
     "Range: the cat; help on the Yan if it is slow\nBursts on cooldown, but keep strong AoE skills for Wave 2\n\n① The adds come: MT takes the Mu / ST the Yan in the west",
     strict=True, pic=36, scene=S.wave(11), says=W1_TH, says_en=W1_EN,
     refs=[F("wave-1", 300, "Wave 1: Cat บินรอบลาน + Yan + Mu 2 ตัว: Tank พา Mu ห่างจาก Yan", "Wave 1: the cat flying round + the Yan + two Mu: a tank keeps the Mu away from the Yan")])
step(P2, W1, "② ล่อ AoE ของ Cat มาที่ Yan", "② Draw the cat's AoE onto the Yan",
     "② ทุกคนยกเว้น MT รวมกันที่ Yan\nAoE ของ Cat ลงที่ Yan ตีโดนทั้ง 2 ตัว",
     "② Everyone but MT gathers at the Yan\nThe cat's AoE lands on the Yan, and AoEs hit both",
     strict=True, pic=37, scene=S.wave(12))
step(P2, W1, "ตัวอย่างของแต่ละ role", "Each role, an example",
     "ตัวอย่างจาก game8 (Wave 1)",
     "game8's examples (Wave 1)",
     strict=False,
     says={"D1": "เต็มที่กับ Yan แต่เก็บสกิล AoE แรงไว้ Wave 2\nVPR: ใช้ Reawaken 1 ครั้ง ถ้า Cat บินมาใกล้ ตีโดนด้วย\nเป้า: Yan ลงก่อน Ray (Wave 2) เกิด\njob synergy ใช้ทันที: กลับมาอีกที Wave 4",
           "D2": "เต็มที่กับ Yan แต่เก็บสกิล AoE แรงไว้ Wave 2\nเป้า: Yan ลงก่อน Ray (Wave 2) เกิด",
           "ST": "Yan ตีธรรมดาแรง (ประมาณ 80,000 ไม่ใช้ mitigate)\nPLD: Holy Sheltron 1–2 ครั้ง\nYan ตายแล้วไปช่วยตี AoE จนถึง Yan ของ Wave 3",
           "H2": "ตี Cat ไปด้วย heal ไปด้วย\nheal MT ก่อน ST\nTank แต่ละคนแข็งไม่เท่ากัน ดูหน้างาน",
           "D4": "Cat ตีได้เมื่อไรตี Cat ก่อน\nดูเลือด Yan กับ Cat แล้วตีให้สมดุล\nใช้ LB caster ตอนเริ่มได้จะสบายขึ้น ไม่มั่นใจไม่ต้องใช้"},
     says_en={"D1": "All out on the Yan, but keep strong AoE skills for Wave 2\nVPR: one Reawaken; catch the cat if it comes near\nAim: the Yan dies before the rays (Wave 2) appear\nSynergies on cooldown: back by Wave 4",
              "D2": "All out on the Yan, but keep strong AoE skills for Wave 2\nAim: the Yan dies before the rays (Wave 2) appear",
              "ST": "The Yan's auto-attacks hit hard (about 80,000 unmitigated)\nPLD: Holy Sheltron once or twice\nOnce it dies, help with the AoE until Wave 3's Yan",
              "H2": "Hit the cat while healing\nHeal MT before ST\nTanks differ in toughness: judge on the spot",
              "D4": "Hit the cat as soon as it can be hit\nWatch the Yan's and the cat's health and keep them balanced\nA caster LB at the start makes it easier; skip it if unsure"})

W2 = "Wave 2: Feather Ray ×2 + Mu ×2"
W2_TH = {"D3": "Ray ตะวันตก: ตีก่อนใคร ทิ้ง Water III ที่มุม", "H2": "Ray ตะวันออก: ตีก่อนใคร ทิ้ง Water III ที่มุม",
         "MT": "Mu: พาไปที่ Ray ตะวันออก แล้วไป Ray ตะวันตก", "ST": "ปิด tank stance ไปช่วยตี AoE"}
W2_EN = {"D3": "West ray: hit it first; drop Water III in the corner", "H2": "East ray: hit it first; drop Water III in the corner",
         "MT": "Mu: bring them to the east ray, then the west ray", "ST": "Tank stance off; join the AoE"}
for k in ("D1", "D2", "D4", "H1"):
    W2_TH[k] = "อย่าตี Ray ก่อนคนรับ: ตี Ray ตะวันออก + Mu แล้วไป Ray ตะวันตก"
    W2_EN[k] = "Don't hit a ray before its owner: east ray + Mu, then the west ray"
step(P2, W2, "① คนรับ Ray รอที่จุดเกิด", "① The ray owners wait where they spawn",
     "Ray ตะวันตก: D3 / Ray ตะวันออก: H2\nRay เกิดแล้วคนรับรีบตีก่อน (first attack) คนอื่นอย่าเพิ่งตี\n"
     "MT: พา Mu ไป Ray ตะวันออก ให้ตี AoE โดนทั้ง Ray และ Mu\nRay ตะวันออกตายแล้ว พา Mu ไป Ray ตะวันตก\n"
     "อย่าให้ Mu เลยขึ้นเหนือ: Yan ของ Wave 3 เกิดทางเหนือ\n\n① D3 กับ H2 ไปรอที่พุดดิ้งที่ Ray จะเกิด",
     "West ray: D3 / east ray: H2\nAs a ray spawns its owner hits it first; nobody else touches it yet\n"
     "MT: bring the Mu to the east ray, so AoEs hit the ray and the Mu\nWhen the east ray dies, take the Mu to the west ray\n"
     "Keep the Mu out of the north: Wave 3's Yan spawns there\n\n① D3 and H2 wait at the puddings that turn into rays",
     strict=True, pic=38, scene=S.wave(21), says=W2_TH, says_en=W2_EN)
step(P2, W2, "② first attack + ทิ้ง Water III", "② First attack + drop Water III",
     "② ตีได้เมื่อไรคนรับ Ray ตีก่อนทันที แล้วไปทิ้ง Water III (macro: ทิ้งจากเหนือ)\nMT พา Mu มาที่ Ray ตะวันออก ทุกคนตี AoE",
     "② As soon as they can be hit, the owners hit them first, then drop Water III (the macro: from the north)\nMT brings the Mu to the east ray; everyone AoEs",
     strict=True, pic=39, scene=S.wave(22),
     refs=[F("feather-ray", 335, "Feather Ray 2 ตัว: ต่อเส้นกับคนที่ตีก่อน แล้วยิง Water III ใส่คนนั้น", "Two feather rays: each tethers to whoever hits it first and casts Water III on them")])
step(P2, W2, "③ Ray ตะวันออกลง: ไป Ray ตะวันตก", "③ The east ray is down: to the west ray",
     "③ Ray ตะวันออกตายแล้ว ทุกคนไป Ray ตะวันตก ฆ่าให้เร็ว\nMT พา Mu ตามไป",
     "③ With the east ray dead, everyone goes to the west ray and kills it fast\nMT brings the Mu along",
     strict=True, pic=40, scene=S.wave(23))
step(P2, W2, "④ ตี Mu จน Jabberwock มา", "④ Burn the Mu until the Jabberwock",
     "④ Ray ลงหมดแล้ว ตี AoE ใส่ Mu จน Jabberwock เกิด",
     "④ With both rays dead, AoE the Mu until the Jabberwock appears",
     strict=True, pic=41, scene=S.wave(24))
step(P2, W2, "ตัวอย่างของแต่ละ role", "Each role, an example",
     "ตัวอย่างจาก game8 (Wave 2)",
     "game8's examples (Wave 2)",
     strict=False,
     says={"D1": "ใส่สกิลแรงทั้งหมดที่ Ray ตะวันออก (ตีเดี่ยวใส่ Ray)\nMu ที่ MT พามาโดน AoE ของสกิลแรงไปด้วย\nRay ตะวันออกลง: ตี Ray ตะวันตกเต็มที่",
           "ST": "ปิด tank stance ก่อนตี AoE (อย่าแย่ง Mu)\nระวังอย่าไปรับเส้นของ Ray\nPLD: ยืนในระยะ auto-attack แม้ตอนคอมโบดาบ (เกจ Oath ขึ้นจาก auto-attack)",
           "H2": "ตี Yan ของ Wave 1 รอที่จุดเกิด Ray ตะวันออก\nRay เกิดรับเส้นทันที ไปทิ้ง Water III\nRay ตะวันออกลง: ไปช่วยตี Ray ตะวันตก heal ดูแค่ MT",
           "D4": "ตี Ray ด้วยสกิล AoE ให้ลงเร็ว\nถ้า DPS เหลือ: ตี Ray เดี่ยวจน Tank รวมเสร็จ แล้วค่อย AoE"},
     says_en={"D1": "Every strong skill into the east ray (single-target on the ray)\nThe Mu MT brings take your AoE skills' splash\nEast ray down: all out on the west ray",
              "ST": "Tank stance off before AoEing (don't take the Mu)\nDon't take a ray's tether\nPLD: stay in auto-attack range even in the sword combo (auto-attacks fill the Oath gauge)",
              "H2": "Hit Wave 1's Yan while waiting at the east ray's spawn\nTake its tether the moment it spawns and drop Water III\nEast ray down: help on the west ray; heal only MT",
              "D4": "AoE the ray so it dies fast\nWith damage to spare: single-target the ray until the tanks have gathered, then AoE"})

W3 = "Wave 3: Jabberwock + Cat + Yan"
W3_TH = {"ST": "Yan: ดึงไว้ทางเหนือ ห่าง Mu", "MT": "Mu + Jabberwock: stun ครั้งที่ 1",
         "D1": "เต็มที่กับ Jabberwock: stun ครั้งที่ 2", "D2": "เต็มที่กับ Jabberwock: stun ครั้งที่ 3",
         "D3": "ตี Cat (ช่วย Jabberwock ถ้าลงช้า)", "D4": "ตี Cat (ช่วย Jabberwock ถ้าลงช้า)"}
W3_EN = {"ST": "Yan: hold it north, away from the Mu", "MT": "Mu + Jabberwock: first stun",
         "D1": "All out on the Jabberwock: second stun", "D2": "All out on the Jabberwock: third stun",
         "D3": "Hit the cat (help on the Jabberwock if it is slow)", "D4": "Hit the cat (help on the Jabberwock if it is slow)"}
for k in ("H1", "H2"):
    W3_TH[k] = "ถ้าโดน bind: ไปขอบตะวันออกเฉียงใต้"
    W3_EN[k] = "If bound: go to the south-east edge"
step(P2, W3, "① Jabberwock มา", "① The Jabberwock comes",
     "Healer ที่โดน bind: ไปโดน bind ที่ขอบตะวันออกเฉียงใต้\nJabberwock ตีได้เมื่อไร Melee เต็มที่ทันที\nMT: พา Mu ตามทางเดินของ Jabberwock ให้ตี AoE โดน\n"
     "Stun Jabberwock: MT > D1 > D2\nMT stun ให้หยุดแถว C: Healer ที่โดน bind ตีโดนได้\nRange: ตี Cat ถ้า Jabberwock ลงช้าช่วยตี\n"
     "ST: ดึง Yan ไว้ทางเหนือ ห่าง Mu\nบอสใช้ Ready Ore Not แรง: mitigate ให้พร้อม\n\n① ก่อน Jabberwock ตีได้: MT + Melee ตี Mu / Range ตี Cat",
     "The bound healer: get bound at the south-east edge\nThe moment the Jabberwock can be hit, melee go all out\nMT: drag the Mu along the Jabberwock's path so AoEs hit both\n"
     "Jabberwock stuns: MT > D1 > D2\nMT's stun stopping it near C lets the bound healer hit it too\nRange: the cat; help on the Jabberwock if it is slow\n"
     "ST: hold the Yan north, away from the Mu\nThe boss's Ready Ore Not hurts: have mitigation ready\n\n① Until the Jabberwock can be hit: MT + melee on the Mu / range on the cat",
     strict=True, pic=42, scene=S.wave(31), says=W3_TH, says_en=W3_EN)
step(P2, W3, "② Healer โดน bind ที่ตะวันออกเฉียงใต้", "② The bound healer in the south-east",
     "② Healer ที่โดนเลือก ไปโดน bind ที่ขอบตะวันออกเฉียงใต้\nJabberwock เริ่มเดิน: ฆ่าเต็มที่\nstun ครั้งแรกให้อยู่ในระยะที่ Healer คนนั้นตีถึง",
     "② The chosen healer goes to the south-east edge to be bound\nThe Jabberwock starts walking: kill it all out\nMake the first stun where that healer can reach it",
     strict=True, pic=43, scene=S.wave(32))
step(P2, W3, "③ Jabberwock ลง: Mu แล้ว Cat", "③ Jabberwock down: the Mu, then the cat",
     "③ Jabberwock ตายแล้ว ฆ่า Mu ที่เหลือก่อน แล้ว Cat\nสิ่งที่ทำให้ wipe: Jabberwock > Mu > Cat\nRange ดู Cat แต่ไว้ทีหลังได้",
     "③ With the Jabberwock dead, kill the remaining Mu first, then the cat\nWhat wipes you: Jabberwock > Mu > cat\nRange watch the cat, but it can wait",
     strict=True, pic=44, scene=S.wave(33))
step(P2, W3, "ตัวอย่างของแต่ละ role", "Each role, an example",
     "ตัวอย่างจาก game8 (Wave 3)",
     "game8's examples (Wave 3)",
     strict=False,
     says={"D1": "ก่อน Jabberwock ตีได้: AoE ใส่ Mu\nJabberwock ตีได้: สกิลแรงทั้งหมด\nVPR: Reawaken ตี Mu โดนด้วย\nJabberwock ลง: ฆ่า Mu (เหลือ 2 ตัว ตีเดี่ยว)",
           "ST": "Yan เหนือ: ห่าง Mu แต่อยู่ในระยะ heal\nPLD: Holy Sheltron > Clemency (ถ้าจำเป็น) > Holy Sheltron > Rampart ถ้าฆ่าช้า\nReady Ore Not: เข้ากลางนิดแล้ว Divine Veil",
           "H2": "ถ้าโดน bind: ไปทิ้งที่ตะวันออกเฉียงใต้ ตี Jabberwock หรือ Cat\nไม่โดน: ช่วยตี AoE รอบ Jabberwock หรือตี Cat\nmitigate ให้ตรงกับ Ready Ore Not ของบอสเสมอ",
           "D4": "Cat ตีได้ก่อน: ตี Cat ก่อน\nแล้ว AoE ใส่ Jabberwock แล้วกลับไป Cat\nJabberwock ลงแต่ Mu ลงช้า: ช่วย AoE Mu แล้วกลับไป Cat"},
     says_en={"D1": "Before the Jabberwock can be hit: AoE the Mu\nOnce it can: every strong skill on it\nVPR: Reawaken catching the Mu too\nJabberwock down: kill the Mu (2 left: single-target)",
              "ST": "The north Yan: away from the Mu, within heal range\nPLD: Holy Sheltron > Clemency (if needed) > Holy Sheltron > Rampart if kills are slow\nReady Ore Not: step in a little and Divine Veil",
              "H2": "If bound: get bound south-east, then hit the Jabberwock or the cat\nIf not: join the AoE round the Jabberwock or hit the cat\nAlways mitigate the boss's Ready Ore Not",
              "D4": "The cat can be hit first: start on it\nThen AoE the Jabberwock, then back to the cat\nJabberwock down but the Mu slow: help AoE them, then back to the cat"})

W4 = "Wave 4: Cat + Yan + Feather Ray ×2 + Jabberwock"
W4_TH = {"MT": "Mu: ถือไว้แถว C แล้วพาไป Ray ตะวันออก > ตะวันตก", "ST": "Yan 2 ตัวที่ A + Jabberwock: stun ครั้งที่ 1",
         "D1": "เต็มที่กับ Jabberwock: stun ครั้งที่ 2", "D2": "เต็มที่กับ Jabberwock: stun ครั้งที่ 3",
         "D3": "Ray ตะวันตก: ทิ้ง Water III จากใต้", "D4": "Ray ตะวันออก: ทิ้ง Water III"}
W4_EN = {"MT": "Mu: hold them near C, then to the east ray > west ray", "ST": "Both Yan at A + the Jabberwock: first stun",
         "D1": "All out on the Jabberwock: second stun", "D2": "All out on the Jabberwock: third stun",
         "D3": "West ray: drop Water III from the south", "D4": "East ray: drop Water III"}
for k in ("H1", "H2"):
    W4_TH[k] = "ถ้าโดน bind: ไปขอบใต้สุด"
    W4_EN[k] = "If bound: go to the very south edge"
step(P2, W4, "① Jabberwock มา: Healer ไปขอบใต้", "① The Jabberwock comes: the healer to the south edge",
     "ลำดับตี: Jabberwock > Cat = Ray > Yan\nRay ตะวันตก: D3 / Ray ตะวันออก: D4 (macro: ทิ้ง Water III จากใต้)\nJabberwock เกิด: Melee ฆ่าทันที\n"
     "Range ตี Cat ต่อ ถ้า Jabberwock ลงช้าช่วยตี\nStun Jabberwock: ST > D1 > D2\nPLD ใช้ Shield Bash stun 1–2 ครั้งได้ 10 วินาที\n"
     "Jabberwock ลง: ฆ่า Ray ตะวันออก / ตะวันตก (burst กลับมาพอดี)\nสุดท้ายฆ่า Yan: add ลงหมด เกจ LB เต็ม\n\n① Healer ที่โดน bind ไปขอบใต้สุด",
     "Kill order: Jabberwock > cat = rays > Yan\nWest ray: D3 / east ray: D4 (the macro: drop Water III from the south)\nWhen the Jabberwock spawns, melee kill it at once\n"
     "Range stay on the cat; help on the Jabberwock if it is slow\nJabberwock stuns: ST > D1 > D2\nA PLD's Shield Bash can hold it 10 seconds over one or two stuns\n"
     "Jabberwock down: kill the east and west rays (the bursts are back)\nThe Yan last: with every add dead the LB gauge is full\n\n① The bound healer goes to the very south edge",
     strict=True, pic=45, scene=S.wave(41), says=W4_TH, says_en=W4_EN)
step(P2, W4, "② stun ซื้อเวลา", "② Stuns buy time",
     "② Jabberwock ตีได้: Melee เต็มที่\nstun ให้ทันก่อนถึงตัว Healer",
     "② The Jabberwock can be hit: melee all out\nStun it before it reaches the healer",
     strict=True, pic=46, scene=S.wave(42),
     refs=[F("wave-4", 400, "Wave 4: Jabberwock (ตัวแดง) + Yan: stun ST > D1 > D2", "Wave 4: the Jabberwock (red) + the Yan: stuns ST > D1 > D2")])
step(P2, W4, "③ Ray ตะวันออก (ของ D4) ก่อน", "③ The east ray (D4's) first",
     "③ Jabberwock ลงแล้ว ตี Ray\nเริ่มที่ Ray ตะวันออกของ D4 ก่อน (ปล่อยคนร่ายเวทให้ว่างก่อน)",
     "③ The Jabberwock is down: on to the rays\nStart with D4's east ray (free the caster first)",
     strict=True, pic=47, scene=S.wave(43))
step(P2, W4, "④ Ray ตะวันตก + burst", "④ The west ray + bursts",
     "④ แล้ว Ray อีกตัว\nตอนนี้ burst กลับมาพอดี ใช้เลย",
     "④ Then the other ray\nThe bursts are back about now: use them",
     strict=True, pic=48, scene=S.wave(44))
step(P2, W4, "⑤ Mu แล้ว Yan เหนือ", "⑤ The Mu, then the north Yan",
     "⑤ Ray ลงหมด: ฆ่า Mu ให้หมด แล้ว Yan เหนือเป็นตัวสุดท้าย\n\nD3 ทิ้ง Water III ที่ไหน มีหลายแบบ: game8 ลงแบบที่เคลียร์ได้\nเริ่มจากใต้แล้ววนกลับจากเหนือก็ได้",
     "⑤ Rays down: finish the Mu, then the north Yan last\n\nWhere D3 drops Water III varies: game8 shows what cleared for them\nStarting south and turning back from the north works too",
     strict=True, pic=49, scene=S.wave(45))
step(P2, "Single Style", "⑥ ลูกศรจากขอบ: หาช่อง safe", "⑥ Arrows from the edges: find a safe cell",
     "⑥ Single Style: ลูกศรยิงจากขอบลาน เป็นแถบ\nหาช่องที่ไม่มีแถบผ่าน\nฆ่า Yan ให้ทันประมาณตอนนี้",
     "⑥ Single Style: arrows fly from the edges in bands\nFind a cell no band crosses\nThe Yan should die about now",
     strict=False, pic=50, scene=S.single_style())
step(P2, W4, "ตัวอย่างของแต่ละ role", "Each role, an example",
     "ตัวอย่างจาก game8 (Wave 4)",
     "game8's examples (Wave 4)",
     strict=False,
     says={"D1": "ก่อน Jabberwock ตีได้: ตี Yan เหนือ\nJabberwock ตีได้: เต็มที่\nVPR: เก็บเกจ 50 ไว้ใช้ Reawaken ตอนนี้\nแล้ว Ray (synergy 2 นาทีกลับมา: AoE โดน Mu ด้วย) > Mu > Yan\nST ถือ Yan 2 ตัว: ใช้ Feint ช่วย",
           "ST": "Yan 2 ตัวตีพร้อมกัน ~160,000 (ไม่ mitigate)\nPLD: Rampart > Reprisal > Shield Bash (stun) > Hallowed Ground > Guardian > Holy Sheltron + Bulwark > Holy Sheltron\nRampart กลับมาทัน Color Riot",
           "H2": "เน้น heal ก่อน ดู ST ที่ถือ Yan 2 ตัวตลอด\nตีตามลำดับ Jabberwock > Ray ตะวันออก: Ray ตะวันออกลงเร็ว D4 ว่างเร็ว\nmitigate ให้ตรงกับ Ready Ore Not ของบอสเสมอ",
           "D4": "ล่อ Water III ไปพร้อมตี Jabberwock / Cat / Ray\nตีไม่ถึง: ขยับเข้ากลางลาน\nดูร่าย Water III แล้วปรับตำแหน่งทีละนิด"},
     says_en={"D1": "Before the Jabberwock can be hit: the north Yan\nOnce it can: all out\nVPR: save 50 gauge for Reawaken here\nThen the rays (synergy back: AoE the Mu too) > Mu > Yan\nST holds two Yan: Feint helps",
              "ST": "Two Yan together: ~160,000 unmitigated\nPLD: Rampart > Reprisal > Shield Bash (stun) > Hallowed Ground > Guardian > Holy Sheltron + Bulwark > Holy Sheltron\nRampart is back for Color Riot",
              "H2": "Healing first; always watch ST holding two Yan\nAttack Jabberwock > east ray: the faster the east ray dies, the sooner D4 is free\nAlways mitigate the boss's Ready Ore Not",
              "D4": "Bait Water III while hitting the Jabberwock / cat / rays\nOut of reach: step towards the middle\nRead the Water III casts and adjust bit by bit"})

# ------------------------------------------------------------------ second half
RV = "Sugarscape (river)"
step(P3, RV, "พื้นเป็นภูเขากับแม่น้ำ", "Mountains and a river",
     "Sugarscape: พื้นเป็นเกาะ 3 เกาะ มีแม่น้ำรูปตัว Y\nเกาะ: ตะวันตกเฉียงเหนือ / ตะวันออกเฉียงเหนือ / ใต้ มีสะพาน 3 สะพาน\n\n"
     "ยืนในแม่น้ำ: ติด Fire Resistance Up + Lightning Resistance Down II",
     "Sugarscape: the floor becomes three islands and a river in a Y\nIslands: north-west / north-east / south, with three bridges\n\n"
     "Standing in the river: Fire Resistance Up + Lightning Resistance Down II",
     strict=False,
     refs=[F("river", 518, "Sugarscape: พื้นหญ้า แม่น้ำตัว Y + สะพาน ในแม่น้ำทนไฟขึ้นแต่แพ้สายฟ้า", "Sugarscape: grass, a Y-shaped river and bridges; in the river fire hurts less and lightning more")])

FI_TH = {k: "stack ใน (กับ H1): ในแม่น้ำ" for k in ("MT", "H1", "D1", "D2")}
FI_TH.update({k: "stack นอก (กับ H2): ในแม่น้ำ" for k in ("ST", "H2", "D3", "D4")})
FI_EN = {k: "Inner stack (with H1): in the river" for k in ("MT", "H1", "D1", "D2")}
FI_EN.update({k: "Outer stack (with H2): in the river" for k in ("ST", "H2", "D3", "D4")})
step(P3, "Double Style", "ลูกศร + ไฟ ①: stack 2 กลุ่มในแม่น้ำ", "Arrows + fire ①: two stacks in the river",
     "Double Style: ลูกศรยิงเป็นแถบตารางทั้งลาน + ไฟหรือสายฟ้า\n\n"
     "ไฟ (Taste of Fire): stack ที่ Healer 2 คน: ต้องรับในแม่น้ำ (Fire Resistance Up)\nmacro:\nกลุ่มใน: MT H1 D1 D2\nกลุ่มนอก: ST H2 D3 D4\n"
     "ภาพของ cheatsheet: กลุ่มนอกไปทางตะวันตกเฉียงใต้\n\nภาพนี้: แบบแรก",
     "Double Style: arrows sweep the floor in a grid of bands + fire or thunder\n\n"
     "Fire (Taste of Fire): stacks on both healers, taken in the river (Fire Resistance Up)\nThe macro:\nInner group: MT H1 D1 D2\nOuter group: ST H2 D3 D4\n"
     "The cheatsheet sends the outer group south-west\n\nHere: the first pattern",
     strict=True, pic=51, scene=S.arrows_fire(1), says=FI_TH, says_en=FI_EN,
     refs=[F("fire-stacks", 527, "ลูกศร + ไฟ: stack 4:4 ในแม่น้ำ (วงแดง) นอกแถบลูกศร", "Arrows + fire: 4:4 stacks in the river (red circles), clear of the arrow bands")])
step(P3, "Double Style", "ลูกศร + ไฟ ②", "Arrows + fire ②",
     "ภาพนี้: อีกแบบ ช่องที่ไม่มีแถบเปลี่ยน\nstack 2 กลุ่มเหมือนเดิม ในแม่น้ำ",
     "Here: the other pattern, with other cells clear\nThe same two stacks, in the river",
     strict=True, pic=52, scene=S.arrows_fire(2), says=FI_TH, says_en=FI_EN)
TH_TH = {"D3": "บนบก: แถวบน ซ้าย", "MT": "บนบก: แถวบน กลาง", "D4": "บนบก: แถวบน ขวา",
         "H1": "บนบก: แถวกลาง ซ้าย", "H2": "บนบก: แถวกลาง ขวา", "D1": "บนบก: แถวล่าง ซ้าย", "ST": "บนบก: แถวล่าง กลาง", "D2": "บนบก: แถวล่าง ขวา"}
TH_EN = {"D3": "On land: top row, left", "MT": "On land: top row, middle", "D4": "On land: top row, right",
         "H1": "On land: middle row, left", "H2": "On land: middle row, right", "D1": "On land: bottom row, left", "ST": "On land: bottom row, middle", "D2": "On land: bottom row, right"}
step(P3, "Double Style", "ลูกศร + สายฟ้า ①: spread บนบก", "Arrows + thunder ①: spread on land",
     "สายฟ้า (Taste of Thunder): วงกลมทุกคน รับคนเดียว บนบก (ไม่อยู่ในแม่น้ำ)\nmacro (spread พื้นฐาน):\nแถวบน: D3 MT D4\nแถวกลาง: H1 H2\nแถวล่าง: D1 ST D2",
     "Thunder (Taste of Thunder): a circle on everyone, taken alone, on land (not in the river)\nThe macro (the basic spread):\nTop row: D3 MT D4\nMiddle row: H1 H2\nBottom row: D1 ST D2",
     strict=True, pic=53, scene=S.arrows_thunder(1), says=TH_TH, says_en=TH_EN)
step(P3, "Double Style", "ลูกศร + สายฟ้า ②", "Arrows + thunder ②",
     "ภาพนี้: อีกแบบ\nspread ตามแถวเดิม ในช่องที่ไม่มีแถบ",
     "Here: the other pattern\nThe same rows, in the clear cells",
     strict=True, pic=54, scene=S.arrows_thunder(2), says=TH_TH, says_en=TH_EN)

TC = "Layer (thundercloud)"
step(P3, TC, "① เมฆฝนฟ้าคะนองเกิด: ไปฝั่งตรงข้าม รวมกัน", "① The thundercloud appears: go across and stack up",
     "Layer: เมฆฝนฟ้าคะนองใหญ่ (Tempest piece) เกิดบนลาน ระเบิดวงใหญ่แล้วย้ายที่\n"
     "ตอนเมฆระเบิด 1 Tank/Healer กับ 1 DPS ติด marker: ระเบิดทั้งเกาะที่ยืนอยู่\n\n"
     "คนมี marker: นับจุดที่เมฆลงเป็นทิศเหนือ\nTank/Healer: เกาะซ้าย (ตะวันตก)\nDPS: เกาะขวา (ตะวันออก)\nคนอื่น: สะพานฝั่งตรงข้ามเมฆ\n"
     "ถ้า MT โดน marker: สลับ Tank\nทำแบบนี้ประมาณ 4 รอบ\n\n① เมฆเกิด: ไปฝั่งทแยงตรงข้าม ทุกคนรวมกันจุดเดียว",
     "Layer: a big thundercloud (tempest piece) appears, bursts in a huge circle and moves on\n"
     "As it bursts, one tank/healer and one DPS get markers: lightning over the whole island they stand on\n\n"
     "Marked players: count where the cloud lands as north\nTank/healer: the left (west) island\nDPS: the right (east) island\nEveryone else: the bridge across from the cloud\n"
     "If MT is marked: swap tanks\nThis repeats about 4 times\n\n① The cloud appears: go diagonally across and all stack in one spot",
     strict=False, pic=55, scene=S.thundercloud(1),
     refs=[F("thundercloud", 581, "Tempest piece: เมฆระเบิดวงใหญ่มาก คนมี marker แยกเกาะซ้าย / ขวา", "The tempest piece: the cloud bursts very wide; marked players split to the left / right islands")])
step(P3, TC, "② วงที่เท้า: ออก", "② Circles at your feet: out",
     "② มีสายฟ้าบนจอ วงขึ้นที่เท้าผู้เล่น: ออกจากวง",
     "② Lightning flashes and circles appear under the players: step out",
     strict=False, pic=56, scene=S.thundercloud(2))
step(P3, TC, "③ เมฆระเบิด", "③ The cloud bursts",
     "③ วงใหญ่ของเมฆระเบิด",
     "③ The cloud's huge circle goes off",
     strict=False, pic=57, scene=S.thundercloud(3))
step(P3, TC, "④ เมฆย้าย + marker 2 คน", "④ The cloud moves + two markers",
     "④ เมฆเริ่มย้าย marker สายฟ้าลง 2 คน\nหลบวงบนพื้นไปจุดของตัวเอง",
     "④ The cloud starts moving; lightning markers on two\nDodge the circles on the floor on the way to your spot",
     strict=False, pic=58, scene=S.thundercloud(4))
step(P3, TC, "⑤ แยกเกาะตามจุดที่เมฆลง", "⑤ Split by where the cloud lands",
     "⑤ คนมี marker: นับจุดที่เมฆลงเป็นเหนือ\nDPS เกาะขวา / Tank+Healer เกาะซ้าย\nภาพนี้: เมฆลงใต้ จึงกลับด้าน: DPS เกาะตะวันตกเฉียงเหนือ / Healer เกาะตะวันออกเฉียงเหนือ\n"
     "⑥ คนอื่น: สะพานฝั่งตรงข้ามเมฆ (ภาพนี้: สะพานเหนือ)\n\nมีหลายแบบว่า 'เมฆเป็นเหนือ' นับจากตอนไหน: game8 นับจากจุดหลังเมฆย้ายแล้ว",
     "⑤ Marked players: count where the cloud lands as north\nDPS the right island / tank+healer the left\nHere the cloud lands south, so it flips: DPS on the north-west island / the healer on the north-east\n"
     "⑥ Everyone else: the bridge across from the cloud (here, the north bridge)\n\nGuides differ on when 'the cloud is north' is read: game8 reads it after the cloud has moved",
     strict=False, pic=59, scene=S.thundercloud(5))

step(P3, "Pudding Party", "stack 5 ครั้งติด", "Five stacks in a row",
     "Pudding Party: stack (แบ่งดาเมจ) 5 ครั้งติดกัน ค่อนข้างแรง\nใช้ mitigate + barrier\nแต่ท่าหลังจากนี้แรงด้วย: เก็บ mitigate ของ Range ไว้ใช้ตั้งแต่ magma",
     "Pudding Party: five stacks in a row, quite heavy\nUse mitigation + barriers\nWhat follows hurts too: keep the range's mitigation for the magma onwards",
     strict=False)

MG = "Layer (magma) + Mousse Drip + Moussacre"
MG_TH = {"H1": "เกาะตะวันตกเฉียงเหนือ (กับ D3)", "D3": "เกาะตะวันตกเฉียงเหนือ (กับ H1)", "H2": "เกาะตะวันออกเฉียงเหนือ (กับ D4)", "D4": "เกาะตะวันออกเฉียงเหนือ (กับ H2)"}
MG_EN = {"H1": "North-west island (with D3)", "D3": "North-west island (with H1)", "H2": "North-east island (with D4)", "D4": "North-east island (with H2)"}
for k in ("MT", "ST", "D1", "D2"):
    MG_TH[k] = "เกาะใต้ (Melee + Tank)"
    MG_EN[k] = "South island (melee + tanks)"
TW_TH = {"H1": "tower เกาะตะวันตกเฉียงเหนือ", "D3": "tower เกาะตะวันตกเฉียงเหนือ", "H2": "tower เกาะตะวันออกเฉียงเหนือ", "D4": "tower เกาะตะวันออกเฉียงเหนือ"}
TW_EN = {"H1": "A north-west island tower", "D3": "A north-west island tower", "H2": "A north-east island tower", "D4": "A north-east island tower"}
for k in ("MT", "ST", "D1", "D2"):
    TW_TH[k] = "tower เกาะใต้"
    TW_EN[k] = "A south island tower"
step(P3, MG, "① ขึ้นเกาะของตัวเองก่อน", "① Onto your island first",
     "Layer: แม่น้ำเป็น magma\nก่อนร่ายเสร็จ ขึ้นเกาะของตัวเอง:\nเกาะตะวันตกเฉียงเหนือ: H1 D3\nเกาะตะวันออกเฉียงเหนือ: H2 D4\nเกาะใต้: Melee + Tank 4 คน\n\n① รับ barrier / mitigate ตรงนี้",
     "Layer: the river turns to magma\nBefore the cast ends, get on your island:\nNorth-west island: H1 D3\nNorth-east island: H2 D4\nSouth island: the 4 melee + tanks\n\n① Take the barriers / mitigation here",
     strict=True, pic=60, scene=S.magma(1), says=MG_TH, says_en=MG_EN,
     refs=[F("magma", 629, "Layer: แม่น้ำกลายเป็น magma สะพานพัง: ขึ้นเกาะของตัวเองให้ทัน", "Layer: the river turns to magma and the bridges break: be on your island in time")])
step(P3, MG, "② Mousse Drip: Healer ล่อ stack", "② Mousse Drip: the healers bait the stacks",
     "② Mousse Drip: stack ต่อเนื่องที่ 2 คนที่ไกลบอสที่สุด ลงแล้วทิ้งพื้นดาเมจไว้\nH1 (เกาะตะวันตกเฉียงเหนือ) กับ H2 (เกาะตะวันออกเฉียงเหนือ) ยืนไกลบอส ล่อ stack\nD3 / D4 stack กับ Healer ของเกาะตัวเอง",
     "② Mousse Drip: repeated stacks on the two farthest from the boss, each leaving a damaging puddle\nH1 (north-west island) and H2 (north-east island) stand far from the boss to bait them\nD3 / D4 stack with their island's healer",
     strict=True, pic=61, scene=S.magma(2), says=MG_TH, says_en=MG_EN)
step(P3, MG, "③ ทิ้งแอ่งห่าง tower", "③ Drop the puddles clear of the towers",
     "③ stack ลงต่อเนื่อง: ขยับทิ้งแอ่งไม่ให้ทับ tower\nH1 D3: มุมตะวันตกเฉียงเหนือ\nH2 D4: ขอบตะวันออก",
     "③ The stacks keep coming: move so the puddles don't cover the towers\nH1 D3: the north-west corner\nH2 D4: the east edge",
     strict=True, pic=62, scene=S.magma(3))
step(P3, MG, "④ Moussacre: Melee + Tank กระจายรอบบอส", "④ Moussacre: melee + tanks spread round the boss",
     "④ ระหว่างนั้นบอสร่าย Moussacre: พัดแคบไปที่ 4 คนที่ใกล้บอส\nMelee + Tank บนเกาะใต้รับ: กระจายรอบบอส อย่าให้พัดโดน Range / Healer",
     "④ Meanwhile the boss casts Moussacre: thin cones at the 4 nearest\nThe melee + tanks on the south island take them: spread round the boss, cones away from range / healers",
     strict=True, pic=63, scene=S.magma(4))
step(P3, MG, "⑤ พัดลง", "⑤ The cones",
     "⑤ พัดลง Range + Healer ยังทิ้ง stack อยู่",
     "⑤ The cones go off while the range + healers are still dropping stacks",
     strict=True, pic=64, scene=S.magma(5),
     refs=[F("moussacre", 661, "Moussacre: พุดดิ้งพุ่งเป็นพัดแคบไปที่ 4 คนที่ใกล้บอส หันออกจาก Range", "Moussacre: puddings rush out in thin cones at the 4 nearest; aim them away from the range")])
step(P3, MG, "⑥ สายฟ้าก่อน tower: รอนอก tower", "⑥ Lightning before the towers: wait outside",
     "⑥ ก่อน tower ลง มีสายฟ้าลงที่ผู้เล่นก่อน\nอย่าเพิ่งเข้า tower: ทิ้งสายฟ้านอก tower",
     "⑥ Before the towers go off, lightning lands on the players\nDon't step in yet: drop the lightning outside the towers",
     strict=True, pic=65, scene=S.magma(6))
step(P3, MG, "⑦ เข้า tower", "⑦ Into the towers",
     "⑦ สายฟ้าลงแล้ว ออกจากวงแล้วเข้า tower ตาม macro\nจบแล้วทุกคนเข้ากลางรับ heal\nช่วง magma: จบท่าเมื่อไรเข้ากลางทุกครั้ง",
     "⑦ When the lightning has landed, leave it and take a tower, as the macro says\nAfterwards everyone comes to the middle for heals\nAll through the magma: back to the middle after every mechanic",
     strict=True, pic=66, scene=S.magma(7), says=TW_TH, says_en=TW_EN)

WT = "Wingmark + towers"
T4_TH = {k: "Melee + Tank: กระโดดไปเกาะตะวันตกเฉียงเหนือ (4 tower)" for k in ("MT", "ST", "D1", "D2")}
T4_TH.update({"H1": "กระโดดไปเกาะตะวันออกเฉียงเหนือ", "D3": "กระโดดไปเกาะตะวันออกเฉียงเหนือ", "H2": "กระโดดไปเกาะใต้", "D4": "กระโดดไปเกาะใต้"})
T4_EN = {k: "Melee + tanks: jump to the north-west island (4 towers)" for k in ("MT", "ST", "D1", "D2")}
T4_EN.update({"H1": "Jump to the north-east island", "D3": "Jump to the north-east island", "H2": "Jump to the south island", "D4": "Jump to the south island"})
step(P3, WT, "① Wingmark", "① Wingmark",
     "Wingmark อีกครั้ง + tower บนแต่ละเกาะ\n① ทุกคนติด Wingmark",
     "Wingmark again + towers on each island\n① Everyone gets Wingmark",
     strict=False, pic=67, scene=S.wing_towers(1))
step(P3, WT, "② 4 tower ที่เกาะตะวันตกเฉียงเหนือ: ย้ายเกาะตามเข็ม", "② Four towers on the north-west island: move clockwise",
     "② tower ขึ้น\n4 tower ที่เกาะตะวันตกเฉียงเหนือ: ทุกคนย้ายไปเกาะถัดไปตามเข็ม\n4 tower ที่เกาะตะวันออกเฉียงเหนือ: ย้ายทวนเข็ม\n"
     "macro: ให้ Melee 4 คนได้ 4 tower\nกระโดดไกลมาก: รอที่ขอบลาน\n\nภาพนี้: 4 tower ทางตะวันตกเฉียงเหนือ: ตามเข็ม",
     "② The towers appear\nFour towers on the north-west island: everyone moves one island clockwise\nFour on the north-east island: anticlockwise\n"
     "The macro: the 4 melee take the 4 towers\nThe jump is long: wait at the edge\n\nHere: four towers north-west: clockwise",
     strict=True, pic=68, scene=S.wing_towers(2), says=T4_TH, says_en=T4_EN,
     refs=[F("wing-towers", 673, "Wingmark: กระโดดไกลไปทางที่หันหน้า ใช้ข้าม magma ไปเกาะที่มี tower", "Wingmark: a long jump the way you face; use it to cross the magma to your tower island")])
step(P3, WT, "③ ลงแล้ว: สายฟ้าก่อน", "③ Landed: the lightning first",
     "③ กระโดดลงแล้ว\nสายฟ้ามาก่อน tower: อย่าเพิ่งเข้า tower",
     "③ Landed\nThe lightning comes before the towers: don't step in yet",
     strict=True, pic=69, scene=S.wing_towers(3))
T4B_TH = {"D1": "tower เหนือสุดของเกาะตะวันตกเฉียงเหนือ", "MT": "tower ที่ 2 ของเกาะตะวันตกเฉียงเหนือ", "ST": "tower ที่ 3 ของเกาะตะวันตกเฉียงเหนือ",
          "D2": "tower ใต้สุดของเกาะตะวันตกเฉียงเหนือ", "H1": "tower เหนือของเกาะตะวันออกเฉียงเหนือ", "D3": "tower ตะวันออกของเกาะตะวันออกเฉียงเหนือ",
          "D4": "tower ตะวันตกของเกาะใต้", "H2": "tower ตะวันออกของเกาะใต้"}
T4B_EN = {"D1": "The north-west island's northernmost tower", "MT": "The north-west island's 2nd tower", "ST": "The north-west island's 3rd tower",
          "D2": "The north-west island's southernmost tower", "H1": "The north-east island's north tower", "D3": "The north-east island's east tower",
          "D4": "The south island's west tower", "H2": "The south island's east tower"}
step(P3, WT, "④ เข้า tower", "④ Into the towers",
     "④ สายฟ้าลงแล้วเข้า tower\nmacro หันเข้ากลางลาน จากซ้าย: D1 MT ST D2 / D3 H1 / D4 H2\nจบแล้ว Mousse Mural (raid-wide) แรงมาก: mitigate 2 อย่างขึ้นไป + barrier เข้ากลางรับ heal",
     "④ After the lightning, into the towers\nThe macro, facing the middle, from the left: D1 MT ST D2 / D3 H1 / D4 H2\nThen Mousse Mural (a raid-wide) hits very hard: 2+ mitigations + barriers, and come to the middle for heals",
     strict=True, pic=70, scene=S.wing_towers(4), says=T4B_TH, says_en=T4B_EN)
S8_TH = {"H2": "แถวหลัง ซ้าย", "D3": "แถวหลัง กลาง", "D4": "แถวหลัง ขวา", "H1": "แถวหน้า ซ้ายสุด", "D1": "แถวหน้า ที่ 2", "MT": "แถวหน้า ที่ 3",
         "ST": "แถวหน้า ที่ 4", "D2": "แถวหน้า ขวาสุด"}
S8_EN = {"H2": "Back row, left", "D3": "Back row, middle", "D4": "Back row, right", "H1": "Front row, far left", "D1": "Front row, 2nd", "MT": "Front row, 3rd",
         "ST": "Front row, 4th", "D2": "Front row, far right"}
step(P3, WT, "⑤ 8 tower บนเกาะใต้", "⑤ Eight towers on the south island",
     "⑤ บางครั้ง tower ขึ้น 8 อันบนเกาะใต้\nทุกคนกระโดดไปเกาะใต้\nMelee + Tank: จากขอบตะวันออก / ตะวันตก กระโดดไปฝั่งตรงข้าม\n"
     "หันหน้าตรงไปทางที่จะกระโดดเป๊ะ ๆ: เอียงนิดเดียวก็กระโดดเฉียงตกขอบ",
     "⑤ Sometimes all eight towers are on the south island\nEveryone jumps to the south island\nMelee + tanks: from the east / west edge, jump across to the other side\n"
     "Face exactly the way you jump: the slightest angle sends you off the edge",
     strict=False, pic=[71, 73], scene=S.south8(1))
step(P3, WT, "⑥ ทิ้งสายฟ้าที่ว่าง แล้วเข้า tower", "⑥ Drop the lightning in the open, then the towers",
     "⑥ ทิ้งสายฟ้าในที่ว่างกว้าง ๆ ที่ไม่มี tower\nmacro (หันเข้ากลาง):\nแถวหลัง: H2 D3 D4\nแถวหน้า: H1 D1 MT ST D2",
     "⑥ Drop the lightning in an open space with no tower\nThe macro (facing the middle):\nBack row: H2 D3 D4\nFront row: H1 D1 MT ST D2",
     strict=True, pic=72, scene=S.south8(2), says=S8_TH, says_en=S8_EN)
step(P3, WT, "ใช้ gamepad แล้วกระโดดเบี้ยว", "Gamepad jumps going astray",
     "ใช้ gamepad แล้ว Wingmark กระโดดไม่ตรงทาง: ลอง macro นี้\nตัวละครก้าวไปทางที่กล้องหัน 1 ทีพอดี:\n/automove on\n/automove off",
     "Gamepad users whose Wingmark jumps go astray: try this macro\nIt steps your character exactly the way the camera faces, once:\n/automove on\n/automove off",
     strict=False)

step(P3, "Sticky Mousse > Color Riot > Wingmark > Double Style", "ท่าเดิมซ้ำ จนหมดเวลา", "Repeats, to the enrage",
     "ต่อจากนี้ท่าจากช่วงแรกซ้ำ:\nSticky Mousse > Color Riot > Wingmark > Double Style\nแล้ว Artistic Anarchy: หมดเวลา (enrage)\n\n"
     "Sticky Mousse มาทันทีหลัง magma: อย่าพลาดยืน spread\nจบ magma แล้วคิดถึงท่านี้ไว้เลย",
     "From here the first half's mechanics repeat:\nSticky Mousse > Color Riot > Wingmark > Double Style\nthen Artistic Anarchy: the enrage\n\n"
     "Sticky Mousse comes right after the magma: don't miss the spread\nHave it in mind as the magma ends",
     strict=False, mech_en="Sticky Mousse > Color Riot > Wingmark > Double Style")

# ------------------------------------------------------------------ the cheatsheet (xivjpraids: Dz178Ruca's sheet after game8, 10 April)
def panel(title, title_en, scene, lines, lines_en, strict=True, span=1):
    p = {"title": title, "title_en": title_en, "scene": scene, "lines": lines, "lines_en": lines_en, "strict": strict}
    if span != 1:
        p["span"] = span
    return p


def lite(scene):
    """A panel's scene without waymarks would lose its bearings; keep them, but drop the shapes' outline widths."""
    for sh in scene.get("shapes", []):
        if sh.get("wd") in (0.1, 0.2, 0.25, 0.3) and sh["t"] in ("rect", "circle", "cone"):
            del sh["wd"]
    return scene


cheatsheet = {
    "title": "M6S Sugar Riot — Cheatsheet", "title_en": "M6S Sugar Riot — Cheatsheet", "columns": 4,
    "panels": [
        panel("Sticky Mousse: spread พื้นฐาน", "Sticky Mousse: basic spread", lite(S.mousse(1)),
              ["อิงทิศเหนือ Tank ใต้บอส", "เหนือ D3 D4 / ใต้ D1 D2"], ["North-based, tanks under the boss", "North D3 D4 / south D1 D2"]),
        panel("Color Clash: stack คู่", "Color Clash: pairs", lite(S.clash(False)),
              ["หันเข้ากลาง: H1·D3 MT·D1 ST·D2", "หลัง: H2·D4"], ["Face the middle: H1·D3 MT·D1 ST·D2", "Behind: H2·D4"]),
        panel("Color Clash: 4:4", "Color Clash: 4:4", lite(S.clash(True)),
              ["ซ้าย: MT H1 D1 D3", "ขวา: ST H2 D2 D4"], ["Left: MT H1 D1 D3", "Right: ST H2 D2 D4"]),
        panel("ทะเลทราย: กระบองเพชร", "Desert: cacti", lite(S.cs_cactus()),
              ["หลบกระบองเพชรที่ขอบเหนือ", "Heating Up: Tank ซ้าย / DPS ขวา"], ["Dodge the cacti at the north edge", "Heating Up: tank left / DPS right"], strict=False),
        panel("ทรายดูด", "Quicksand", lite(S.sands(1)),
              ["H1 ตต.น. / H2 ตอ.ต. / คนอื่น ตอ.น.", "มุมโดนทับ: ไป ตต.ต. (สำรอง)"], ["H1 NW / H2 SE / the rest NE", "Corner crushed: to SW (spare)"]),
        panel("Bomb: ให้จมทรายดูด", "Bombs: sink them", lite(S.cs_bombs()),
              ["คู่: H1/D3 MT/D1 ST/D2 H2/D4", "Bomb ในทรายดูด / Heaven bomb บนทราย"], ["Pairs: H1/D3 MT/D1 ST/D2 H2/D4", "Bomb in it / heaven bomb on the sand"]),
        panel("Wave 1", "Wave 1", lite(S.wave(12)),
              ["Cat: D3 D4 H1 H2", "Yan: ST D1 D2 (burst)", "Mu: MT"], ["Cat: D3 D4 H1 H2", "Yan: ST D1 D2 (burst)", "Mu: MT"]),
        panel("Wave 2", "Wave 2", lite(S.wave(22)),
              ["Ray ตะวันออก: H2", "Ray ตะวันตก: D3", "Mu: MT พา ตะวันออก > ตะวันตก"], ["East ray: H2", "West ray: D3", "Mu: MT, east > west"]),
        panel("Wave 3", "Wave 3", lite(S.wave(32)),
              ["Jabberwock: stun MT > D1 > D2", "Mu: MT D1 D2 / Cat: D3 D4", "Yan: ST"], ["Jabberwock: stun MT > D1 > D2", "Mu: MT D1 D2 / cat: D3 D4", "Yan: ST"]),
        panel("Wave 4", "Wave 4", lite(S.wave(42)),
              ["Jabberwock: stun ST > D1 > D2", "Cat: D3 D4 / Ray ตอ.: D4 / ตต.: D3", "Mu: MT ตะวันออก > ตะวันตก / Yan: ST"],
              ["Jabberwock: stun ST > D1 > D2", "Cat: D3 D4 / east ray D4 / west D3", "Mu: MT east > west / Yan: ST"]),
        panel("ไฟ: stack 4:4 ในแม่น้ำ", "Fire: 4:4 in the river", lite(S.arrows_fire(1)),
              ["ใน: MT H1 D1 D2", "นอก: ST H2 D3 D4"], ["Inner: MT H1 D1 D2", "Outer: ST H2 D3 D4"]),
        panel("สายฟ้า: spread บนบก", "Thunder: spread on land", lite(S.arrows_thunder(2)),
              ["D3 MT D4 / H1 H2 / D1 ST D2"], ["D3 MT D4 / H1 H2 / D1 ST D2"]),
        panel("เมฆฝนฟ้าคะนอง", "Thundercloud", lite(S.thundercloud(5)),
              ["เมฆเป็นเหนือ: T/H ซ้าย / DPS ขวา", "คนอื่น: สะพานตรงข้ามเมฆ"], ["Cloud as north: T/H left / DPS right", "The rest: the bridge across"], strict=False),
        panel("Magma + Moussacre", "Magma + Moussacre", lite(S.magma(5)),
              ["H1 D3 ตต.น. / H2 D4 ตอ.น.", "Melee + Tank: เกาะใต้ กระจาย", "Healer ล่อ stack"], ["H1 D3 NW / H2 D4 NE", "Melee + tanks: south, spread", "Healers bait the stacks"]),
        panel("tower ครั้งที่ 2: 4·2·2", "Towers #2: 4/2/2", lite(S.wing_towers(2)),
              ["ให้ Melee 4 คนได้ 4 tower", "ตามเข็ม / ทวนเข็ม", "อย่าเข้า tower ก่อนสายฟ้า"], ["The 4 melee take the 4 towers", "Clockwise / anticlockwise", "Not in before the lightning"]),
        panel("8 tower เกาะใต้", "South island: 8 towers", lite(S.south8(2)),
              ["หลัง: H2 D3 D4", "หน้า: H1 D1 MT ST D2", "อย่าเข้า tower ก่อนสายฟ้า"], ["Back: H2 D3 D4", "Front: H1 D1 MT ST D2", "Not in before the lightning"]),
    ],
    "footer": "ลำดับตี add: Jabberwock > Cat > Ray > Mu > Yan",
    "footer_en": "Add kill order: Jabberwock > cat > ray > Mu > Yan",
    "credit": "อ้างอิง cheatsheet จาก xivjpraids.com (ภาพโดย Dz178Ruca) · แปลและวาดใหม่โดย Cafe And SHabu",
    "credit_en": "Cheatsheet after xivjpraids.com (sheet by Dz178Ruca) · translated and redrawn by Cafe And SHabu",
}

# ------------------------------------------------------------------ guide
# NOTE is held under 1000 characters (the guides table's check), in both languages.
NOTE = ('แผนตาม game8 (macro New FFO) / footage จากวิดีโอ Lucrezia\n'
        'Marker: preset ของ xivjpraids (ดูขั้นแรก)\n'
        '\n'
        'Sticky Mousse: เหนือ D3 D4 / H1 บอส H2 / ใต้ D1 D2\n'
        'Color Clash คู่: H1·D3 MT·D1 ST·D2 / H2·D4\n'
        '4:4: MT H1 D1 D3 / ST H2 D2 D4\n'
        '\n'
        'ทรายดูด: H1 ตะวันตกเฉียงเหนือ / H2 ตะวันออกเฉียงใต้ / คนอื่นตะวันออกเฉียงเหนือ / มุมโดนทับ: ตะวันตกเฉียงใต้\n'
        'Bomb: H1/D3 MT/D1 ST/D2 H2/D4\n'
        '\n'
        'ลำดับตี add: Jabberwock > Cat > Ray > Mu > Yan\n'
        'Wave 2 Ray: D3 ตะวันตก / H2 ตะวันออก\n'
        'Wave 4 Ray: D3 ตะวันตก / D4 ตะวันออก\n'
        'Stun Jabberwock: MT (Wave 3) หรือ ST (Wave 4) > D1 > D2\n'
        '\n'
        'ไฟ: ใน MT H1 D1 D2 / นอก ST H2 D3 D4\n'
        'สายฟ้า: D3 MT D4 / H1 H2 / D1 ST D2\n'
        'เมฆ: เมฆเป็นเหนือ T/H ซ้าย / DPS ขวา\n'
        'Magma: H1 D3 ตะวันตกเฉียงเหนือ / H2 D4 ตะวันออกเฉียงเหนือ / Melee + Tank ใต้\n'
        'tower 4·2·2: D1 MT ST D2 / D3 H1 / D4 H2\n'
        '8 tower: H2 D3 D4 / H1 D1 MT ST D2')
NOTE_EN = ("Plan: game8 (the New FFO macro); footage: Lucrezia's video\n"
           "Waymarks: xivjpraids' preset (step 1)\n"
           '\n'
           'Sticky Mousse: north D3 D4 / H1 boss H2 / south D1 D2\n'
           'Color Clash pairs: H1·D3 MT·D1 ST·D2 / H2·D4\n'
           '4:4: MT H1 D1 D3 / ST H2 D2 D4\n'
           '\n'
           'Quicksand: H1 north-west / H2 south-east / the rest north-east / crushed: south-west\n'
           'Bombs: H1/D3 MT/D1 ST/D2 H2/D4\n'
           '\n'
           'Add kill order: Jabberwock > cat > ray > Mu > Yan\n'
           'Wave 2 rays: D3 west / H2 east\n'
           'Wave 4 rays: D3 west / D4 east\n'
           'Jabberwock stuns: MT (Wave 3) or ST (Wave 4) > D1 > D2\n'
           '\n'
           'Fire: inner MT H1 D1 D2 / outer ST H2 D3 D4\n'
           'Thunder: D3 MT D4 / H1 H2 / D1 ST D2\n'
           'Cloud: cloud as north, T/H left / DPS right\n'
           'Magma: H1 D3 north-west / H2 D4 north-east / melee + tanks south\n'
           'Towers 4/2/2: D1 MT ST D2 / D3 H1 / D4 H2\n'
           '8 towers: H2 D3 D4 / H1 D1 MT ST D2')

KINDS = [("Fending", "PLD WAR DRK GNB", ("Headset", "056835"), ("Gloves", "056343"), ("Boots", "057845")),
         ("Maiming", "DRG RPR", ("Headset", "056836"), ("Gloves", "056344"), ("Boots", "057846")),
         ("Striking", "MNK SAM BST", ("Face Guard", "056839"), ("Halfgloves", "056347"), ("Shoes", "057849")),
         ("Aiming", "BRD MCH DNC", ("Goggles", "056837"), ("Gloves", "056345"), ("Boots", "057847")),
         ("Scouting", "NIN VPR", ("Face Guard", "056838"), ("Halfgloves", "056346"), ("Shoes", "057848")),
         ("Healing", "WHM SCH AST SGE", ("Headgear", "056834"), ("Halfgloves", "056342"), ("Boots", "057844")),
         ("Casting", "BLM SMN RDM PCT", ("Headgear", "056833"), ("Halfgloves", "056341"), ("Boots", "057843"))]
pieces = []
for kind, jobs, *slots in KINDS:
    for nm, ic in slots:
        pieces.append({"name": f"Babyface Champion's {nm} of {kind}", "job": jobs, "icon_src": ICON(f"ui/icon/{ic[:3]}000/{ic}_hr1.tex")})
HHIHWI = {"map": {"map": "x6t1/00", "size": 180, "x": 8.7, "y": 13.4, "label": "Hhihwi"},
          "say": "จุดแลก: Hhihwi ใน Solution Nine (X: 8.7 Y: 13.4)", "say_en": "Where to exchange: Hhihwi in Solution Nine (X: 8.7 Y: 13.4)"}
rewards = [
    {"kind": "token", "name": "AAC Illustrated: CW Edition II", "icon_src": ICON("ui/icon/026000/026458_hr1.tex"),
     "say": "ได้ 1 เล่มเมื่อเคลียร์ (การันตี)\n\nแลกที่ Hhihwi (Arcadion Relic Exchange) ใน Solution Nine (X: 8.7 Y: 13.4)\n"
            "หัว / มือ / เท้า Babyface Champion's IL760: 4 เล่ม ต่อชิ้น\nEvercharged Glaze: 3 เล่ม\nAAC Illustrated: CW Edition IV 1 เล่ม แลกเป็นเล่มนี้ได้ 1 เล่ม",
     "say_en": "Every clear gives 1 (guaranteed)\n\nExchange them with Hhihwi (Arcadion Relic Exchange) in Solution Nine (X: 8.7 Y: 13.4)\n"
               "Babyface Champion's head / hands / feet, IL760: 4 per piece\nEvercharged Glaze: 3\nOne AAC Illustrated: CW Edition IV can be traded for one of these",
     "pics": [HHIHWI]},
    {"kind": "other", "name": "Babyface Champion's Head / Hand / Foot Gear Coffer (IL 760)", "ilvl": 760,
     "icon_src": ICON("ui/icon/026000/026558_hr1.tex"),
     "say": "หีบมีกล่องอุปกรณ์ หัว / มือ / เท้า อย่างละ 1 กล่อง (ทอยของ)\nเปิดแล้วได้ชิ้นของอาชีพตัวเอง IL760\nหรือแลกด้วย AAC Illustrated: CW Edition II 4 เล่ม ต่อชิ้น\nแตะไอคอนเพื่อดูชื่อชิ้น",
     "say_en": "The chest holds one head, one hand and one foot gear coffer (rolled for)\nOpening one gives your job's IL760 piece\nOr exchange 4 AAC Illustrated: CW Edition II per piece\nTap an icon for the piece's name",
     "pieces": pieces},
    {"kind": "other", "name": "Universal Tomestone 2.0", "icon_src": ICON("ui/icon/026000/026679_hr1.tex"),
     "say": "หีบมี 1 ชิ้น (ทอยของ)\nใช้คู่กับ Allagan Tomestone of Mathematics 500 แลกอาวุธ Historia IL750",
     "say_en": "The chest holds 1 (rolled for)\nWith 500 Allagan Tomestones of Mathematics it buys a Historia weapon, IL750"},
    {"kind": "other", "name": "Evercharged Glaze", "icon_src": ICON("ui/icon/027000/027638_hr1.tex"),
     "say": "หีบมี 1 ชิ้น (ทอยของ) หรือแลกด้วย AAC Illustrated: CW Edition II 3 เล่ม\nใช้อัปเกรด accessory Historia (IL750) เป็น Augmented Historia (IL760)",
     "say_en": "The chest holds 1 (rolled for), or exchange 3 AAC Illustrated: CW Edition II\nUpgrades Historia accessories (IL750) to Augmented Historia (IL760)"},
]

MAP = lambda x, y, label: {"map": "x6t1/00", "size": 180, "x": x, "y": y, "label": label}
guide = {
    "slug": "m6s", "short": "M6S", "sort": 6,
    "name": "Sugar Riot · AAC Cruiserweight M2 (Savage)",
    "category": "savage", "expansion": "Dawntrail", "patch": "7.2",
    "source_name": "game8", "source_url": "https://game8.jp/ff14/681086",
    "content_key": "leg:1022",
    "note": NOTE, "en": {"note": NOTE_EN},
    "req": {"level": 100, "ilvl": 735, "party": 8, "minutes": 90,
            "unlock": "ทำเควสต์ชุด AAC Light-heavyweight (normal) ให้จบก่อน\n"
                      "เริ่มที่ A New Challenger Appears จาก stylish stranger ใน Solution Nine (X: 19.1 Y: 18.8)\n"
                      "จบที่ The Neoteric Witch\n"
                      "ปลดล็อก AAC Cruiserweight (normal): เควสต์ Souls under Siege จาก Yaana ใน Solution Nine (X: 22.2 Y: 16.6)\n"
                      "เคลียร์ AAC Cruiserweight (normal) ให้ครบ: เควสต์สุดท้าย The Lone Wolf\n"
                      "แล้วคุยกับ Gabbro ที่ Solution Nine (X: 22.3 Y: 17.1)\n"
                      "M6S เข้าได้หลังเคลียร์ AAC Cruiserweight M1 (Savage)",
            "unlock_en": "Finish the AAC Light-heavyweight (normal) quests first\n"
                         "They start with A New Challenger Appears from the stylish stranger in Solution Nine (X: 19.1 Y: 18.8)\n"
                         "and end with The Neoteric Witch\n"
                         "Unlock AAC Cruiserweight (normal): the quest Souls under Siege from Yaana in Solution Nine (X: 22.2 Y: 16.6)\n"
                         "Finish AAC Cruiserweight (normal): the last quest is The Lone Wolf\n"
                         "then talk to Gabbro in Solution Nine (X: 22.3 Y: 17.1)\n"
                         "M6S opens once AAC Cruiserweight M1 (Savage) is cleared",
            "unlock_pics": [{"map": MAP(19.1, 18.8, "stylish stranger"),
                             "say": "Solution Nine (X: 19.1 Y: 18.8) — stylish stranger", "say_en": "Solution Nine (X: 19.1 Y: 18.8) — stylish stranger"},
                            {"map": MAP(22.2, 16.6, "Yaana"),
                             "say": "Solution Nine (X: 22.2 Y: 16.6) — Yaana", "say_en": "Solution Nine (X: 22.2 Y: 16.6) — Yaana"},
                            {"map": MAP(22.3, 17.1, "Gabbro"),
                             "say": "Solution Nine (X: 22.3 Y: 17.1) — Gabbro", "say_en": "Solution Nine (X: 22.3 Y: 17.1) — Gabbro"}]},
    "macro_en": MACRO_EN, "macro_ja": MACRO_JA,
    "xref_name": "xivjpraids.com", "xref_url": "https://xivjpraids.com/7.0_dawntrail/savage_raids/m6s/",
}

defaults = {"frame": [1, 1], "bg": S.BG, "arena": dict(S.ARENA), "waymarks": dict(S.WAYMARKS),
            "iconSize": 5.4, "markSize": 5.0, "bossSize": 7.5, "ring": 5.0}

data = {"guide": guide, "defaults": defaults, "steps": steps, "rewards": rewards, "cheatsheet": cheatsheet}
json.dump(data, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("steps", len(steps), "scenes", sum(1 for s in steps if s["scene"]), "refs", sum(len(s.get("refs", [])) for s in steps))
print("note", len(NOTE), len(NOTE_EN))
if MISSING:
    print("footage not made yet:", ", ".join(MISSING))
