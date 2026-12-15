"""Builds scripts/guides/data/m4s.json (M4S, Wicked Thunder: game8's plan over its two pages, Nukemaru's videos).
usage (from the worktree root): python -I scripts/guides/builders/m4s/m4s/tools/gen.py"""
import sys, json, os, re, html
sys.stdout.reconfigure(encoding="utf-8")
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import scenes as S

WORK = r"scripts/guides/.work/m4s"
OUT = r"scripts/guides/data/m4s.json"
URLS = [l.strip() for l in open(WORK + "/imgs.txt", encoding="utf-8") if l.strip()]
G8 = lambda k: URLS[k - 1]          # game8 picture k = dl/img/kk (1-65 the first page, 66-107 the second)
ICON = lambda p: f"https://v2.xivapi.com/api/asset?path={p}&format=png"
NUKE1, NUKE2 = "gl4BNKLr3rk", "vFh4YWxUVrE"   # Nukemaru: the first half, the second half
FA = lambda name, t, say, say_en: (f"frames/m4s/{name}.webp", say, say_en, "Nukemaru", f"https://youtu.be/{NUKE1}?t={t}")
FB = lambda name, t, say, say_en: (f"frames/m4s/{name}.webp", say, say_en, "Nukemaru", f"https://youtu.be/{NUKE2}?t={t}")

# xivjpraids' macro blocks (English first, then Japanese)
_x = open(WORK + "/dl/xjr-m4s.html", encoding="utf-8").read()
PRES = [html.unescape(re.sub(r"<[^>]+>", "", p)) for p in re.findall(r"<pre[^>]*>(.*?)</pre>", _x, re.S)]
MACRO_EN, MACRO_JA = PRES[0].rstrip("\n"), PRES[1].rstrip("\n")
# as M3S: the katakana long mark that draws the rules becomes a box-drawing line, the full-width colon a plain one
MACRO_EN = MACRO_EN.replace("ー", "─").replace("：", ": ")

steps = []


def step(phase, mech, name, name_en, note, note_en, strict=False, pic=None, scene=None, says=None, says_en=None, refs=None, mech_en=None):
    s = {"phase": phase[0], "mech": mech, "name": name, "note": note, "strict": strict}
    if says:
        s["says"] = says
    if pic:
        s["game8"] = [G8(pic)]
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
P2 = ("ช่วงหลัง", "Second half")

ALL = ["MT", "ST", "H1", "H2", "D1", "D2", "D3", "D4"]
TH = ["MT", "ST", "H1", "H2"]
DPS = ["D1", "D2", "D3", "D4"]
DIR = {"N": ("เหนือ", "north"), "NE": ("ตะวันออกเฉียงเหนือ", "north-east"), "E": ("ตะวันออก", "east"),
       "SE": ("ตะวันออกเฉียงใต้", "south-east"), "S": ("ใต้", "south"), "SW": ("ตะวันตกเฉียงใต้", "south-west"),
       "W": ("ตะวันตก", "west"), "NW": ("ตะวันตกเฉียงเหนือ", "north-west")}
cap = lambda t: t[0].upper() + t[1:]


def same(th, en, who=ALL):
    return ({k: th for k in who}, {k: en for k in who})


def merge(*pairs):
    a, b = {}, {}
    for x, y in pairs:
        a.update(x)
        b.update(y)
    return a, b

# ------------------------------------------------------------------ setup
step(P0, "Waymarks", "Marker", "Waymarks",
     "Marker ตามภาพของ game8 (ใช้กับ macro ของ Nukemaru):\nA เหนือ\nB ตะวันออก\nC ใต้\nD ตะวันตก\n"
     "1 ตะวันออกเฉียงเหนือ\n2 ตะวันออกเฉียงใต้\n3 ตะวันตกเฉียงใต้\n4 ตะวันตกเฉียงเหนือ\n\n"
     "ABCD วางบนจุดตัดของเส้นช่องพื้นกับเส้นกากบาทกลางลาน\n1234 วางกลางช่องพื้นช่องในสุด\n"
     "ใช้เป็นจุดยืนของ Widening / Narrowing Witch Hunt: ยืนพลาดนิดเดียวก็ wipe ได้ วางให้ตรงภาพ",
     "Waymarks as game8 draws them (for Nukemaru's macro):\nA north\nB east\nC south\nD west\n"
     "1 north-east\n2 south-east\n3 south-west\n4 north-west\n\n"
     "ABCD go where the floor's tile lines meet the cross through the middle\n1234 go in the middle of the inner tiles\n"
     "They are the spots for Widening / Narrowing Witch Hunt: a step off can wipe, so place them as in the picture",
     strict=False, pic=1, scene=S.waymarks())

# ------------------------------------------------------------------ first half
step(P1, "Wrath of Zeus", "raid-wide เวท", "A magic raid-wide",
     "Wrath of Zeus: raid-wide เวท (magic) แรงมาก\nใช้ mitigate และ barrier ให้ครบ\n\n"
     "ครั้งที่ 1 กับ 2 ห่างกันราว 80 วินาที\nmitigate ที่ cooldown 90 วินาที ใช้เร็วหน่อยแล้วจะทันทั้งสองครั้ง",
     "Wrath of Zeus: a very heavy magic raid-wide\nUse mitigation and barriers\n\n"
     "The first and second are about 80 s apart\nUse 90-second mitigation early and it is back for both",
     strict=False)
step(P1, "Bewitching Flight", "เส้นตรงจากปีกบอส + จากทางตะวันตก", "Lines from the boss's wings and from the west",
     "Bewitching Flight: เส้นตรงหลายเส้น 2 ทาง\nแนวนอน: จาก Electrope ฝั่งตะวันตก\nแนวตั้ง: จากปีกของบอส ยิงไปด้านหน้า\nยืนให้พ้นทั้งสองแบบ\n\n"
     "บอสจะไปอยู่ขอบเหนือเสมอ และ Electrope อยู่ตะวันตกเสมอ: ดูแค่ทางเหนือกับทางตะวันตก\n\n"
     "MT: ดึงบอสไปทางเหนือตั้งแต่เริ่มสู้\nบอสไม่ต้องย้ายเอง Melee ตีได้ต่อเนื่อง",
     "Bewitching Flight: several straight lines from two sides\nAcross: from the Electrope on the west\nDown: from the boss's wings, ahead of her\nStand clear of both\n\n"
     "The boss always goes to the north edge and the Electrope is always west: look north and west only\n\n"
     "MT: pull the boss north from the start\nShe need not move herself, so Melee keep hitting",
     strict=False,
     says={"MT": "ดึงบอสไปขอบเหนือตั้งแต่เริ่มสู้"}, says_en={"MT": "Pull the boss to the north edge from the start"},
     refs=[FA("bewitching-flight", 98, "Bewitching Flight: เส้นแนวตั้งจากปีกบอส + เส้นแนวนอนจากทางตะวันตก",
              "Bewitching Flight: lines down from the boss's wings + lines across from the west")])

EWH = "Electrifying Witch Hunt"
VROW = {"D3": (1, "W"), "D4": (1, "E"), "MT": (2, "W"), "ST": (2, "E"), "D1": (3, "W"), "D2": (3, "E"), "H1": (4, "W"), "H2": (4, "E")}


def ewh_says(inner):
    a, b = {}, {}
    for k, (n, side) in VROW.items():
        if inner:
            a[k] = f"ด้านใน ฝั่ง{DIR[side][0]}ของเส้นกลาง ช่องว่างที่ {n} จากเหนือ"
            b[k] = f"Inside, {DIR[side][1]} of the middle line, gap {n} from the north"
        else:
            a[k] = f"ริมขอบ{DIR[side][0]} ช่องว่างที่ {n} จากเหนือ"
            b[k] = f"At the {DIR[side][1]} edge, gap {n} from the north"
    return a, b


step(P1, EWH, "① ดูเส้นบนพื้น: ในหรือนอก", "① Read the floor: inside or outside",
     "Electrifying Witch Hunt: เส้นบนพื้นเริ่มเรือง\nเส้นด้านใน 3 เส้นเรือง: ด้านนอก safe\nเส้นด้านนอก 2 เส้นเรือง: ด้านใน safe\n\n"
     "ภาพนี้: ด้านใน 3 เส้นเรือง = ด้านนอก safe\n\n"
     "ระเบิดแล้วอีกฝั่งจะตามมา: ใน > นอก หรือ นอก > ใน",
     "Electrifying Witch Hunt: lines on the floor start to glow\nThe inner three glow: outside is safe\nThe outer two glow: inside is safe\n\n"
     "Here: the inner three glow = outside is safe\n\n"
     "The other part follows: inside > outside, or outside > inside",
     strict=False, pic=4, scene=S.ewh_tell(),
     refs=[FA("electrifying-floor", 174, "Electrifying Witch Hunt: ภาพนี้พื้นด้านนอกระเบิด ด้านใน safe แล้วอีกส่วนตามมา",
              "Electrifying Witch Hunt: here the outer floor goes off and inside is safe; the other part follows")])
a, b = ewh_says(False)
step(P1, EWH, "②-A ด้านนอก safe: spread แนวตั้ง", "②-A Outside safe: the vertical spread",
     "② Electrope ทางตะวันออกยิงเส้นตรงขวางลานหลายเส้น และมีเส้นลงกลางลานจากทางเหนือ 1 เส้น\n"
     "spread ในที่ที่พ้นทั้งพื้นที่ระเบิดและเส้นตรง\n\n"
     "spread แนวตั้ง (macro):\nแถว 1: D3 / D4\nแถว 2: MT / ST\nแถว 3: D1 / D2\nแถว 4: H1 / H2\nตะวันตก / ตะวันออก\n\n"
     "ภาพนี้: ด้านนอก safe ถัดไปเป็นด้านใน",
     "② Electropes to the east fire lines across the arena, and one comes down the middle from the north\n"
     "Spread where neither the floor nor the lines hit\n\n"
     "The vertical spread (macro):\nRow 1: D3 / D4\nRow 2: MT / ST\nRow 3: D1 / D2\nRow 4: H1 / H2\nWest / east\n\n"
     "Here: outside is safe; inside is next",
     strict=True, pic=5, scene=S.ewh_out(), says=a, says_en=b)
a, b = ewh_says(True)
step(P1, EWH, "②-B ด้านใน safe", "②-B Inside safe",
     "ด้านใน safe: ช่อง safe ไม่สมมาตรซ้ายขวา\nและมีเส้นตรงลงกลางลานด้วย: อย่ายืนกลาง\n\nภาพนี้: ด้านใน safe ถัดไปเป็นด้านนอก",
     "Inside safe: the safe parts are not the same on both sides\nand a line comes down the middle too: not in the middle\n\nHere: inside is safe; outside is next",
     strict=True, pic=6, scene=S.ewh_in(), says=a, says_en=b)
step(P1, EWH, "③ วงกลมลง TH หรือ DPS", "③ Circles on the tanks and healers, or the DPS",
     "③ พร้อมกับเส้นตรง: วงกลมลงผู้เล่น 4 คน\nTH 4 คน หรือ DPS 4 คน สุ่มล้วนๆ\nยืน spread แนวตั้งไว้ วงจะไม่ทับกัน\n\n"
     "ภาพแรก: ด้านนอก safe วงลง TH\nภาพถัดไป: วงลง DPS",
     "③ With the lines: circles land on four players\nThe four tanks and healers, or the four DPS, at random\nKeep the vertical spread and they do not overlap\n\n"
     "This picture: outside safe, the circles on the tanks and healers\nThe next: on the DPS",
     strict=True, pic=7, scene=S.ewh_circles(False))
step(P1, EWH, "③ วงลง DPS", "③ The circles on the DPS",
     "วงลง DPS 4 คน: ยืนที่เดิม", "The circles on the four DPS: stay where you are",
     strict=True, pic=8, scene=S.ewh_circles(True))

NEAR = merge(({k: f"ล่อ: ชิดบอส ฝั่ง{DIR[VROW[k][1]][0]} ด้าน{'เหนือ' if VROW[k][0] == 1 else 'ใต้'}" for k in DPS},
              {k: f"Bait: close to the boss, {DIR[VROW[k][1]][1]} side, {'north' if VROW[k][0] == 1 else 'south'}" for k in DPS}),
             ({k: f"ไม่ล่อ: ไป{'ทางเหนือ' if k in ('MT', 'ST') else 'ทางใต้'} ห่างบอส ฝั่ง{DIR[VROW[k][1]][0]}" for k in TH},
              {k: f"Not baiting: far {'north' if k in ('MT', 'ST') else 'south'}, {DIR[VROW[k][1]][1]} side" for k in TH}))
FAR = merge(({k: f"ล่อ: ไกลบอส ทาง{'เหนือ' if VROW[k][0] == 1 else 'ใต้'} ฝั่ง{DIR[VROW[k][1]][0]}" for k in DPS},
             {k: f"Bait: far from the boss, {'north' if VROW[k][0] == 1 else 'south'}, {DIR[VROW[k][1]][1]} side" for k in DPS}),
            ({k: f"ไม่ล่อ: ชิดบอส ด้าน{'เหนือ' if k in ('MT', 'ST') else 'ใต้'} ฝั่ง{DIR[VROW[k][1]][0]}" for k in TH},
             {k: f"Not baiting: close to the boss, {'north' if k in ('MT', 'ST') else 'south'} side, {DIR[VROW[k][1]][1]}" for k in TH}))
step(P1, "Witch Hunt", "④-A คน 4 คนที่ไม่โดนวง ล่อวงถัดไป: ใกล้", "④-A The four not hit bait the next circles: near",
     "④ ส่วนแรกระเบิดแล้ว อีกส่วนจะระเบิดต่อ: รีบเข้าที่ safe\nพร้อมกันนั้นดูสัญญาณรูปข้าวหลามตัดเหนือหัวบอส\n"
     "Witch Hunt: วงกลมลงคน 4 คนที่ใกล้ที่สุด หรือไกลที่สุด\nคน 4 คนที่ไม่โดนวงรอบก่อน เป็นคนล่อ\n\n"
     "ภาพนี้: ด้านใน safe วงลงคนใกล้ DPS 4 คนล่อ\nTH 4 คน (โดนวงไปแล้ว) อยู่ห่างบอส",
     "④ The first part has gone off and the other follows: hurry into the safe part\nAt the same time read the diamonds over the boss's head\n"
     "Witch Hunt: circles on the four nearest, or the four farthest\nThe four not hit before are the baiters\n\n"
     "Here: inside safe, circles on the nearest, the four DPS bait\nThe four tanks and healers (already hit) stay away from the boss",
     strict=True, pic=9, scene=S.ewh_bait(True), says=NEAR[0], says_en=NEAR[1])
step(P1, "Witch Hunt", "④-B ล่อ: ไกล", "④-B Bait: far",
     "ด้านใน safe วงลงคนไกล: DPS 4 คนไปไกลบอส (เหนือ 2 / ใต้ 2)\nTH 4 คนชิดบอส",
     "Inside safe, circles on the farthest: the four DPS go far (2 north / 2 south)\nThe four tanks and healers close to the boss",
     strict=True, pic=10, scene=S.ewh_bait(False), says=FAR[0], says_en=FAR[1])
step(P1, "Witch Hunt", "สัญญาณเหนือหัวบอส", "The tell over the boss's head",
     "ข้าวหลามตัดเหนือหัวบอส:\nสีม่วง อยู่ห่างกัน: วงลงคนไกล 4 คน: คนล่อออกห่าง\nสีชมพู อยู่ชิดกัน: วงลงคนใกล้ 4 คน: คนล่อเข้าหาบอส\n\n"
     "วงกลมเกิดขึ้น\nคน 4 คนที่ไม่โดนวงรอบก่อน เป็นคนล่อ",
     "The diamonds over the boss's head:\nPurple and apart: circles on the four farthest: the baiters go far\nPink and close together: on the four nearest: the baiters come close\n\n"
     "Circles land\nThe four not hit before are the baiters",
     strict=False,
     refs=[FA("witch-hunt-tell", 380, "Witch Hunt: ข้าวหลามตัดที่ตัวบอส ชมพูชิดกัน = คนใกล้ / ม่วงห่างกัน = คนไกล",
              "Witch Hunt: the diamonds at her: pink and close = the nearest / purple and apart = the farthest")])
step(P1, "Witch Hunt", "คนที่โดนวงแรกก็มีวงของตัวเอง", "The first four make circles of their own",
     "คน 4 คนที่โดนวงรอบแรก ไม่ต้องล่อ\nแต่ debuff จากวงแรกจะระเบิดเป็นวงกลมรอบตัวเอง\nคน 4 คนนี้ก็ต้อง spread ไม่ให้วงทับกัน",
     "The four hit by the first circles do not bait\nbut the debuff from that hit goes off as a circle around each of them\nso these four spread too, their circles apart",
     strict=False,
     refs=[FA("witch-hunt-debuff", 264, "วงล่อกับวงจาก debuff ระเบิดพร้อมกัน: คนที่โดนวงแรกต้องห่างกันด้วย",
              "The baited circles and the debuff circles go off together: the first four keep apart too")])

# --- Widening / Narrowing Witch Hunt (DN)
MK = {"MT": "A", "ST": "C", "D1": "D", "D2": "B", "D3": "4", "D4": "1", "H1": "3", "H2": "2"}
SEATDIR = {"MT": "N", "ST": "S", "D1": "W", "D2": "E", "D3": "NW", "D4": "NE", "H1": "SW", "H2": "SE"}
GROUP = {"MT": "T", "ST": "T", "H1": "H", "H2": "H", "D1": "M", "D2": "M", "D3": "R", "D4": "R"}
WORD = {
    "mk_out": ("เหยียบขอบนอก marker {m}", "On the outer edge of marker {m}"),
    "mk_not": ("ถัดออกไปนอก marker {m} (ไม่เหยียบ)", "Just outside marker {m}, not on it"),
    "mk_corner": ("เหยียบมุมด้านนอกของ marker {m}", "On the outer corner of marker {m}"),
    "cross_on": ("บนจุดตัดเส้นช่องพื้น ทาง{d}", "On the tile-line crossing, {d}"),
    "cross_in": ("ด้านในจุดตัดเส้นช่องพื้น ทาง{d} (ฝั่งบอส)", "Just inside the tile-line crossing, {d} (boss side)"),
    "ring_in": ("ในวงเป้าหมายบอส ชิดขอบ ทาง{d}", "Inside the boss's target ring, at its edge, {d}"),
    "ring_not": ("นอกวงเป้าหมายบอส ชิดขอบ ทาง{d} (ไม่เหยียบ)", "Just outside the boss's target ring, {d}, not on it"),
}
WTAB = {
    "circle1": {"T": "mk_out", "H": "cross_on", "M": "mk_not", "R": "cross_in"},
    "donut1": {"T": "ring_in", "H": "mk_not", "M": "ring_not", "R": "mk_corner"},
    "circle2": {"T": "mk_not", "H": "cross_in", "M": "mk_out", "R": "cross_on"},
    "donut2": {"T": "ring_not", "H": "mk_corner", "M": "ring_in", "R": "mk_not"},
}


def wh_says(which):
    a, b = {}, {}
    for k in ALL:
        th, en = WORD[WTAB[which][GROUP[k]]]
        a[k] = th.format(m=MK[k], d=DIR[SEATDIR[k]][0])
        b[k] = en.format(m=MK[k], d=DIR[SEATDIR[k]][1])
    return a, b


WH_POS = ("จุดยืน (DN):\nแถวเหนือ: D3 / MT / D4\nกลาง: D1 / D2\nแถวใต้: H1 / ST / H2",
          "Spots (DN):\nNorth row: D3 / MT / D4\nMiddle: D1 / D2\nSouth row: H1 / ST / H2")
WIDE = "Widening Witch Hunt"
NARROW = "Narrowing Witch Hunt"
step(P1, WIDE, "① วงกลม: ออกห่างบอส", "① Circle: away from the boss",
     "Widening Witch Hunt: วงกลม > โดนัท > วงกลม > โดนัท\nNarrowing Witch Hunt: โดนัท > วงกลม > โดนัท > วงกลม\n"
     "พร้อมกันนั้นมีวงกลมลงคนใกล้ 2 คน หรือคนไกล 2 คน 4 ครั้ง: ทุกคนล่อคนละ 1 ครั้ง\n\n" + WH_POS[0] + "\n\n"
     "① วงกลม: ตอนร่ายเสร็จ ยืนจุดของตัวเองที่ห่างบอส\nTank: ขอบนอก marker\nHealer: บนจุดตัดเส้นช่องพื้น\nMelee: นอก marker ไม่เหยียบ\nRange: ด้านในจุดตัดเส้นช่องพื้น",
     "Widening Witch Hunt: circle > donut > circle > donut\nNarrowing Witch Hunt: donut > circle > donut > circle\n"
     "Circles also land four times on the nearest two or the farthest two: everybody baits once\n\n" + WH_POS[1] + "\n\n"
     "① Circle: as the cast ends, be on your spot away from the boss\nTank: the marker's outer edge\nHealer: on the tile-line crossing\nMelee: outside the marker, not on it\nRange: just inside the tile-line crossing",
     strict=True, pic=14, scene=S.witch_hunt("circle1"), says=wh_says("circle1")[0], says_en=wh_says("circle1")[1],
     refs=[FA("widening-spots", 390, "Widening Witch Hunt: วงใหญ่ที่ตัวบอส สลับวงกลม / โดนัท 4 ครั้ง พร้อมวงล่อ",
              "Widening Witch Hunt: the big circle at the boss; circle / donut four times, with the baited circles")])
step(P1, WIDE, "② โดนัท: เข้าหาบอส", "② Donut: close to the boss",
     "② โดนัท: ยืนจุดของตัวเองที่ใกล้บอส\nTank: ในวงเป้าหมายบอส ชิดขอบ\nHealer: นอก marker ไม่เหยียบ\nMelee: นอกวงเป้าหมายบอส ไม่เหยียบ\nRange: มุมด้านนอกของ marker",
     "② Donut: your spot close to the boss\nTank: inside the boss's target ring, at its edge\nHealer: outside the marker, not on it\nMelee: just outside the target ring, not on it\nRange: the marker's outer corner",
     strict=True, pic=15, scene=S.witch_hunt("donut1"), says=wh_says("donut1")[0], says_en=wh_says("donut1")[1])
step(P1, WIDE, "③ วงกลม", "③ Circle",
     "③ วงกลม: จุดที่ห่างบอส\nTank: นอก marker ไม่เหยียบ\nHealer: ด้านในจุดตัดเส้นช่องพื้น\nMelee: ขอบนอก marker\nRange: บนจุดตัดเส้นช่องพื้น",
     "③ Circle: your spot away from the boss\nTank: outside the marker, not on it\nHealer: just inside the tile-line crossing\nMelee: the marker's outer edge\nRange: on the tile-line crossing",
     strict=True, pic=16, scene=S.witch_hunt("circle2"), says=wh_says("circle2")[0], says_en=wh_says("circle2")[1])
step(P1, WIDE, "④ โดนัท", "④ Donut",
     "④ โดนัท: จุดที่ใกล้บอส\nTank: นอกวงเป้าหมายบอส ไม่เหยียบ\nHealer: มุมด้านนอกของ marker\nMelee: ในวงเป้าหมายบอส ชิดขอบ\nRange: นอก marker ไม่เหยียบ",
     "④ Donut: your spot close to the boss\nTank: just outside the target ring, not on it\nHealer: the marker's outer corner\nMelee: inside the target ring, at its edge\nRange: outside the marker, not on it",
     strict=True, pic=17, scene=S.witch_hunt("donut2"), says=wh_says("donut2")[0], says_en=wh_says("donut2")[1])
step(P1, NARROW, "① โดนัท: เข้าหาบอส", "① Donut: close to the boss",
     "Narrowing Witch Hunt: เริ่มด้วยโดนัท จึงเริ่มใกล้บอส\nใช้จุดเดียวกับ Widening แต่สลับลำดับ: ครั้ง 1 กับ 2 สลับกัน / 3 กับ 4 สลับกัน\n\n"
     "① โดนัท: เหมือน Widening ครั้งที่ 2",
     "Narrowing Witch Hunt: it starts with the donut, so start close to the boss\nThe same spots as Widening in another order: 1 and 2 swap / 3 and 4 swap\n\n"
     "① Donut: as Widening's second",
     strict=True, pic=15, scene=S.witch_hunt("donut1"), says=wh_says("donut1")[0], says_en=wh_says("donut1")[1])
step(P1, NARROW, "② วงกลม", "② Circle",
     "② วงกลม: เหมือน Widening ครั้งที่ 1", "② Circle: as Widening's first",
     strict=True, pic=14, scene=S.witch_hunt("circle1"), says=wh_says("circle1")[0], says_en=wh_says("circle1")[1])
step(P1, NARROW, "③ โดนัท", "③ Donut",
     "③ โดนัท: เหมือน Widening ครั้งที่ 4", "③ Donut: as Widening's fourth",
     strict=True, pic=17, scene=S.witch_hunt("donut2"), says=wh_says("donut2")[0], says_en=wh_says("donut2")[1])
step(P1, NARROW, "④ วงกลม", "④ Circle",
     "④ วงกลม: เหมือน Widening ครั้งที่ 3", "④ Circle: as Widening's third",
     strict=True, pic=16, scene=S.witch_hunt("circle2"), says=wh_says("circle2")[0], says_en=wh_says("circle2")[1])
step(P1, "Widening / Narrowing Witch Hunt", "ไม่ต้องดูสัญญาณ แต่ต้องยืนให้ตรง", "No need to read the tell, but stand exactly",
     "ทำตามจุดยืนแบบนี้ วงล่อใกล้ / ไกลจะลงถูกคนเอง\nไม่ต้องดูข้าวหลามตัดเหนือหัวบอส\nสิ่งที่ต้องดู: ร่าย Widening หรือ Narrowing\n\n"
     "แต่จุดยืนต้องเป๊ะ: พลาดไปก้าวเดียว วงล่อลงผิดคน หรือโดนวงของคนอื่น\n\n"
     "กลุ่มใกล้: MT / ST / D1 / D2\nกลุ่มไกล: H1 / H2 / D3 / D4",
     "Stand like this and the near / far circles find the right people themselves\nNo need to read the diamonds over her head\nWhat to read: Widening or Narrowing\n\n"
     "But the spots must be exact: a step off and a circle lands on the wrong player, or you catch someone else's\n\n"
     "Close group: MT / ST / D1 / D2\nFar group: H1 / H2 / D3 / D4",
     strict=False,
     refs=[FA("witch-hunt-melee-pov", 498, "มุมมอง Melee: ยืนนอกวงเป้าหมายบอส เอียงนิดเดียววงไปโดน Range",
              "A Melee's view: just outside the target ring; a step aside and the circle hits a Range")])

# --- Electrope Edge 1
EE = "Electrope Edge"
step(P1, EE, "ครั้งที่ 1: Witchgleam โดนกี่ครั้ง", "First: how often Witchgleam hits each",
     "Electrope Edge: Electromine 4 อันโผล่ที่มุมลาน\nบอสยิง Witchgleam (เส้นตรง) ใส่ Electromine 3 ครั้ง\n\n"
     "Electromine ระเบิดตามจำนวนครั้งที่โดน:\nโดน 1 ครั้ง: ช่องของตัวเอง 1 ช่อง\nโดน 2 ครั้ง: 4 ช่อง (2x2 รวมช่องรอบๆ)\n\n"
     "พร้อมกัน: Sidewise Spark (ครึ่งลาน) + stack คู่ หรือ spread\nเข้าที่ safe ที่เหลือแล้ว spread",
     "Electrope Edge: four Electromines appear in the corners\nThe boss fires Witchgleam (lines) at them three times\n\n"
     "Each mine goes off by how often it was hit:\nOnce: its own tile\nTwice: 4 tiles (2x2, with the tiles round it)\n\n"
     "At the same time: Sidewise Spark (half the arena) + pair stacks or spread\nGet into what is left and spread",
     strict=False,
     refs=[FA("electrope-edge-mines", 715, "Electrope Edge: Electromine ที่มุมลาน โดน Witchgleam กี่ครั้ง",
              "Electrope Edge: the Electromines in the corners, and how often Witchgleam hits each")])
step(P1, EE, "①-A Witchgleam ครั้งที่ 1", "①-A The first Witchgleam",
     "①-A บอสยิงเส้นตรงใส่ Electromine 2 อัน: จำว่าแต่ละอันโดนกี่ครั้ง\nครั้งแรกสุ่ม 2 อัน\n\nภาพนี้: marker 1 กับ 3",
     "①-A The boss fires lines at two Electromines: remember how often each is hit\nThe first two are random\n\nHere: markers 1 and 3",
     strict=False, pic=27, scene=S.gleam([((83.5, 16.5), (13.0, 85.5))]))
step(P1, EE, "①-B ครั้งที่ 2", "①-B The second",
     "①-B ครั้งที่ 2: 1 อันจากที่โดนแล้ว (อันนี้ระเบิด 4 ช่อง) + 1 อันที่ยังไม่โดน\n\nภาพนี้: marker 1 โดน 2 ครั้ง / 3 กับ 4 โดน 1 ครั้ง",
     "①-B The second: one already hit (that one takes 4 tiles) + one not hit yet\n\nHere: marker 1 hit twice / 3 and 4 once",
     strict=False, pic=28, scene=S.gleam([((13.0, 16.5), (50, 50)), ((83.5, 16.5), (50, 50))]))
step(P1, EE, "①-C ครั้งที่ 3", "①-C The third",
     "①-C ครั้งที่ 3: 1 อันที่โดน 1 ครั้ง (อันนี้ระเบิด 4 ช่อง) + อันสุดท้ายที่ยังไม่โดน\n\nภาพนี้: marker 1 กับ 4 โดน 2 ครั้ง / 2 กับ 3 โดน 1 ครั้ง",
     "①-C The third: one hit once (now 4 tiles) + the last not hit\n\nHere: markers 1 and 4 hit twice / 2 and 3 once",
     strict=False, pic=29, scene=S.gleam([((13.0, 16.5), (83.5, 85.5))]))
step(P1, EE, "①-D อันที่โดน 1 ครั้ง: safe", "①-D The once-hit sides are safe",
     "①-D ผลสุดท้ายเป็น 2-2-1-1 เสมอ\nอันที่โดน 2 ครั้ง: ระเบิดทั้งส่วน 2x2\nอันที่โดน 1 ครั้ง 2 อัน: ระเบิดแค่ช่องมุม ฝั่งนั้น safe\n\nภาพนี้: ฝั่ง marker 2 กับ 3 safe",
     "①-D It always ends 2-2-1-1\nTwice-hit: its whole 2x2 goes\nThe two once-hit: only their corner tile, so those sides are safe\n\nHere: the marker 2 and 3 sides are safe",
     strict=False, pic=30, scene=S.edge1_blast(["NW", "NE"], ["SW", "SE"]))

EE1S = ({"MT": "ใต้เท้าบอส", "D1": "ถัดจาก MT ไปทางซ้าย 1 ช่อง", "D3": "ซ้ายสุด ริมขอบ แนวเดียวกับ MT",
         "D2": "ถัดจาก MT ไปทางขวา 1 ช่อง", "D4": "ขวาสุด ริมขอบ แนวเดียวกับ MT", "ST": "กลางที่ safe (ทแยงจาก MT)",
         "H1": "ริมขอบซ้าย ระหว่าง D3 กับมุม", "H2": "ริมขอบขวา ระหว่าง D4 กับมุม"},
        {"MT": "At the boss's feet", "D1": "One tile left of MT", "D3": "Far left at the edge, in line with MT",
         "D2": "One tile right of MT", "D4": "Far right at the edge, in line with MT", "ST": "Middle of the safe part (diagonal from MT)",
         "H1": "Left edge, between D3 and the corner", "H2": "Right edge, between D4 and the corner"})
EE1P = ({"MT": "ซ้าย ใกล้บอส คู่กับ D1", "D1": "ซ้าย ใกล้บอส คู่กับ MT", "H1": "ซ้าย ไกลบอส คู่กับ D3", "D3": "ซ้าย ไกลบอส คู่กับ H1",
         "ST": "ขวา ใกล้บอส คู่กับ D2", "D2": "ขวา ใกล้บอส คู่กับ ST", "H2": "ขวา ไกลบอส คู่กับ D4", "D4": "ขวา ไกลบอส คู่กับ H2"},
        {"MT": "Left, near the boss, with D1", "D1": "Left, near the boss, with MT", "H1": "Left, far from the boss, with D3",
         "D3": "Left, far from the boss, with H1", "ST": "Right, near the boss, with D2", "D2": "Right, near the boss, with ST",
         "H2": "Right, far from the boss, with D4", "D4": "Right, far from the boss, with H2"})
LR = ("ซ้าย / ขวา: ยืนในที่ safe แล้วหันกล้องเข้าหาบอส", "Left / right: stand in the safe part and face the boss with the camera")
step(P1, EE, "②-A Sidewise Spark + spread (ฝั่ง marker 3)", "②-A Sidewise Spark + spread (the marker 3 side)",
     "②-A บอสร่าย Sidewise Spark: ครึ่งลานฝั่งแขนที่เรือง + stack คู่ หรือ spread\nเหลือที่ safe 1 ส่วน: ทำในนั้น\n\n"
     "spread (macro):\nแนวใกล้บอส: MT / D1 / D3 ไปทางซ้าย\nMT / D2 / D4 ไปทางขวา\nST กลาง / H1 ซ้าย / H2 ขวา ใกล้มุม\n" + LR[0] + "\n\n"
     "ST: Melee ตีไม่ถึง ใช้ท่าระยะไกล\n\nภาพนี้: ฝั่ง marker 3 safe / spread",
     "②-A The boss casts Sidewise Spark: half the arena on the side of her glowing arm + pair stacks or spread\nOne safe part is left: do it there\n\n"
     "Spread (macro):\nBy the boss: MT / D1 / D3 going left\nMT / D2 / D4 going right\nST in the middle / H1 left / H2 right near the corner\n" + LR[1] + "\n\n"
     "ST: out of melee range, use a ranged attack\n\nHere: the marker 3 side is safe / spread",
     strict=True, pic=31, scene=S.edge1("N", ["NE", "SE"], ["NW", "SW"], S.E1_SW), says=EE1S[0], says_en=EE1S[1])
step(P1, EE, "②-B stack คู่ (ฝั่ง marker 3)", "②-B Pairs (the marker 3 side)",
     "②-B stack คู่ ฝั่ง marker 3 safe\nกลุ่ม MT จับคู่ทางซ้าย / กลุ่ม ST ทางขวา\nMT·D1 / H1·D3 ซ้าย\nST·D2 / H2·D4 ขวา\n" + LR[0],
     "②-B Pairs, the marker 3 side safe\nMT's group pairs on the left / ST's on the right\nMT·D1 / H1·D3 left\nST·D2 / H2·D4 right\n" + LR[1],
     strict=True, pic=32, scene=S.edge1("N", ["NE", "SE"], ["NW", "SW"], S.E1_SW_PAIRS, pairs=[(32.75, 51.9), (6.9, 61.25), (45.75, 68.4), (37.05, 92.5)]),
     says=EE1P[0], says_en=EE1P[1])
step(P1, EE, "spread ฝั่ง marker 2", "Spread, the marker 2 side",
     "ฝั่ง marker 2 safe / spread\nแบ่งซ้ายขวาโดยหันหน้าเข้าหาบอสจากที่ safe: จำง่ายกว่า",
     "The marker 2 side safe / spread\nTake left and right facing the boss from the safe part: easier to keep straight",
     strict=True, pic=33, scene=S.edge1("W", ["NW", "NE"], ["SW", "SE"], S.E1_SE), says=EE1S[0], says_en=EE1S[1])
step(P1, EE, "spread ฝั่ง marker 1", "Spread, the marker 1 side",
     "ฝั่ง marker 1 safe / spread", "The marker 1 side safe / spread",
     strict=True, pic=34, scene=S.edge1("S", ["NW", "SW"], ["NE", "SE"], S.E1_NE), says=EE1S[0], says_en=EE1S[1])
step(P1, EE, "spread ฝั่ง marker 4", "Spread, the marker 4 side",
     "ฝั่ง marker 4 safe / spread", "The marker 4 side safe / spread",
     strict=True, pic=35, scene=S.edge1("E", ["SW", "SE"], ["NW", "NE"], S.E1_NW), says=EE1S[0], says_en=EE1S[1])
step(P1, "Witchgleam", "จำอันที่โดน 2 ครั้ง", "Remember the twice-hit ones",
     "Witchgleam:\nครั้งที่ 1: สุ่ม 2 อัน\nครั้งที่ 2: 1 อันที่โดนแล้ว (อันนี้หมด) + 1 อันที่ยังไม่โดน\nครั้งที่ 3: 1 อันที่โดน 1 ครั้ง (อันนี้หมด) + อันที่ยังไม่โดน\n\n"
     "Sidewise Spark: ครึ่งลานฝั่งแขนบอสที่เรือง\n\n"
     "จบที่ 2-2-1-1 เสมอ: อันที่โดน 2 ครั้งหมด\nอันที่โดน 1 ครั้ง 2 อัน: Sidewise Spark ปิดไปอีก 1\nที่ safe จึงเหลือ 1 ส่วนเสมอ",
     "Witchgleam:\nFirst: two at random\nSecond: one already hit (that one is gone) + one not hit\nThird: one hit once (gone too) + the one not hit\n\n"
     "Sidewise Spark: half the arena on the side of her glowing arm\n\n"
     "It always ends 2-2-1-1: the twice-hit are gone\nOf the two hit once, Sidewise Spark takes one more\nso exactly one safe part is left",
     strict=False,
     refs=[FA("witchgleam", 719, "Witchgleam: เส้นจากบอสไปที่ Electromine นับว่าแต่ละอันโดนกี่ครั้ง",
              "Witchgleam: lines from the boss to the Electromines; count the hits on each")])
step(P1, "Sidewise Spark", "ลูกบอลรอบบอส: stack คู่ หรือ spread", "The orbs round the boss: pairs or spread",
     "ดูลูกบอลสายฟ้ารอบตัวบอส ระหว่างที่บอสร่าย Sidewise Spark:\nลูกบอล 4 ลูก: stack คู่\nมากกว่า 4 ลูก: spread\n\nดูพร้อมกับฝั่งที่ safe",
     "Count the lightning orbs round the boss while she casts Sidewise Spark:\n4 orbs: pair stacks\nMore: spread\n\nRead them together with the safe side",
     strict=False,
     refs=[FA("sidewise-orbs", 772, "ลูกบอลใหญ่ 4 ลูกรอบบอส = stack คู่ / ลูกเล็กหลายลูก = spread",
              "Four big orbs round her = pairs / many small ones = spread")])

step(P1, "Wicked Jolt", "tank buster: ST provoke รับต่อ", "Tank buster: ST takes over",
     "Wicked Jolt: tank buster เวท (magic) ใส่ศัตรูอันดับ 1\nโดนแล้วติด debuff รับดาเมจเวทเพิ่ม: ST provoke รับบอสต่อ (tank swap)\n\n"
     "debuff อยู่นานจนบอสตีปกติ: พอ ST รับ tank buster แล้ว MT provoke คืนทันที",
     "Wicked Jolt: a magic tank buster on the top of the enmity list\nIt leaves a magic vulnerability up: ST provokes and takes the boss (tank swap)\n\n"
     "The debuff lasts into her auto-attacks: as soon as ST has taken the buster, MT provokes back",
     strict=False,
     says={"MT": "รับ Wicked Jolt แล้วให้ ST provoke\nST รับแล้ว provoke คืนทันที", "ST": "provoke หลัง MT รับ Wicked Jolt"},
     says_en={"MT": "Take Wicked Jolt, let ST provoke\nProvoke back as soon as ST has taken it", "ST": "Provoke after MT takes Wicked Jolt"})

# --- Electrope Edge 2
E2B = ({"D3": "ตะวันตกเฉียงเหนือ", "MT": "เหนือ หน้าบอส", "D4": "ตะวันออกเฉียงเหนือ", "H1": "ตะวันตก", "H2": "ตะวันออก",
        "D1": "ตะวันตกเฉียงใต้", "ST": "ใต้", "D2": "ตะวันออกเฉียงใต้"},
       {"D3": "North-west", "MT": "North, in front of the boss", "D4": "North-east", "H1": "West", "H2": "East",
        "D1": "South-west", "ST": "South", "D2": "South-east"})
step(P1, EE, "ครั้งที่ 2 ① spread พื้นฐาน", "Second ① The basic spread",
     "Electrope Edge ครั้งที่ 2: Witchgleam + Lightning Cage + Sidewise Spark\n\n"
     "① บอสร่าย Witchgleam: ทุกคนไป spread พื้นฐาน\nแถวเหนือ: D3 / MT / D4\nกลาง: H1 / H2\nแถวใต้: D1 / ST / D2",
     "Electrope Edge, second: Witchgleam + Lightning Cage + Sidewise Spark\n\n"
     "① The boss casts Witchgleam: everybody to the basic spread\nNorth row: D3 / MT / D4\nMiddle: H1 / H2\nSouth row: D1 / ST / D2",
     strict=True, pic=42, scene=S.edge2_basic(), says=E2B[0], says_en=E2B[1])
step(P1, EE, "② debuff 22 หรือ 42 วินาที", "② A 22 s or a 42 s debuff",
     "② ทุกคนได้ Electrical Condenser: ครบเวลาแล้วระเบิดรอบตัว\nดูว่าของตัวเองเร็ว (22 วินาที) หรือช้า (42 วินาที)\n"
     "โดน Witchgleam กี่ครั้ง วงระเบิดก็ใหญ่ขึ้นตามนั้น",
     "② Everybody gets Electrical Condenser: it goes off round you when it runs out\nSee whether yours is short (22 s) or long (42 s)\n"
     "Each Witchgleam hit makes its blast bigger",
     strict=True, pic=43, scene=S.edge2_basic(debuffs=True), says=E2B[0], says_en=E2B[1])
step(P1, EE, "③ นับว่าโดน Witchgleam กี่ครั้ง", "③ Count your Witchgleam hits",
     "③ Witchgleam ยิงเป็นเส้นจากบอส: จำว่าตัวเองโดนกี่ครั้ง",
     "③ Witchgleam fires lines from the boss: remember how often you are hit",
     strict=True, pic=44, scene=S.edge2_basic(debuffs=True, lines=True), says=E2B[0], says_en=E2B[1],
     refs=[FA("witchgleam-hits", 828, "Witchgleam ยิงเป็นเส้นจากบอสโดนคน: นับว่าตัวเองโดนกี่ครั้ง",
              "Witchgleam lines from the boss hit players: count your hits")])
step(P1, EE, "④ Lightning Cage: ไปที่ของตัวเอง", "④ Lightning Cage: to your spot",
     "④ Lightning Cage: ช่องบนพื้นระเบิด\nโดน Witchgleam มาก: มุมบน\nโดนน้อย: มุมล่าง (แถวที่ 4)\nTH ฝั่งตะวันตก / DPS ฝั่งตะวันออก\n"
     "คนที่ยังไม่ถึงเวลา: รอกลางขอบใต้\n\n"
     "debuff 22 วินาที: โดน 3 ครั้ง = มาก / 2 ครั้ง = น้อย\ndebuff 42 วินาที: 2 ครั้ง = มาก / 1 ครั้ง = น้อย",
     "④ Lightning Cage: cells of the floor go off\nHit more by Witchgleam: the top corners\nHit less: the lower corners (row 4)\nTanks and healers west / DPS east\n"
     "Those not due yet: wait at the middle of the south edge\n\n"
     "22 s debuff: 3 hits = more / 2 = less\n42 s debuff: 2 hits = more / 1 = less",
     strict=False, pic=45, scene=S.edge2_cage(22),
     refs=[FA("lightning-cage", 890, "Lightning Cage: ช่องบนพื้นระเบิด มุมที่ไม่ระเบิด = ที่ของคนถึงเวลา",
              "Lightning Cage: cells of the floor go off; the corners left are for those due")])
step(P1, EE, "⑤ debuff และ Lightning Cage ระเบิด", "⑤ The debuffs and the cage go off",
     "⑤ debuff 22 วินาทีกับ Lightning Cage ระเบิดพร้อมกัน\nคนที่รออยู่ใต้ไม่โดน",
     "⑤ The 22 s debuffs and Lightning Cage go off together\nThose waiting south are clear",
     strict=False, pic=46, scene=S.edge2_blast(22))
E2SP = ({"D3": "เหนือสุด ริมขอบ", "MT": "ข้างบอส ด้านเหนือ", "H1": "ริมขอบฝั่ง safe แนวเดียวกับ MT", "D1": "ใต้เท้าบอส",
         "ST": "กลางฝั่ง safe แนวเดียวกับ D1", "D2": "ข้างบอส ด้านใต้", "H2": "ริมขอบฝั่ง safe แนวเดียวกับ D2", "D4": "ใต้สุด ริมขอบ"},
        {"D3": "Far north at the edge", "MT": "Beside the boss, north", "H1": "At the safe side's edge, in line with MT", "D1": "At the boss's feet",
         "ST": "Middle of the safe side, in line with D1", "D2": "Beside the boss, south", "H2": "At the safe side's edge, in line with D2", "D4": "Far south at the edge"})
step(P1, EE, "⑥ Sidewise Spark: spread", "⑥ Sidewise Spark: spread",
     "⑥ ต่อด้วย Sidewise Spark: ดูลูกบอลรอบบอสว่า stack คู่ หรือ spread\nSidewise Spark ก็นับเพิ่มให้ Electrical Condenser ด้วย\n\n"
     "spread (macro ยึดทิศเหนือ):\nเหนือสุด: D3\nMT ข้างบอส / H1 ริมขอบ\nD1 ใต้เท้าบอส / ST กลาง\nD2 ข้างบอส / H2 ริมขอบ\nใต้สุด: D4\n"
     "ภาพนี้: ตะวันออกโดน ยืนฝั่งตะวันตก (ตะวันตกโดน: กลับซ้ายขวา)",
     "⑥ Then Sidewise Spark: count the orbs for pairs or spread\nSidewise Spark adds to Electrical Condenser too\n\n"
     "Spread (macro, north up):\nFar north: D3\nMT beside the boss / H1 at the edge\nD1 at her feet / ST in the middle\nD2 beside the boss / H2 at the edge\nFar south: D4\n"
     "Here: the east is hit, stand west (west hit: mirror it)",
     strict=True, pic=47, scene=S.edge2_side(False), says=E2SP[0], says_en=E2SP[1],
     refs=[FA("sidewise-spark-2", 905, "Sidewise Spark: ลูกบอลเล็กหลายลูก = spread / ฝั่งแขนที่เรืองโดน",
              "Sidewise Spark: many small orbs = spread; the glowing arm's side is hit")])
step(P1, EE, "⑦ Sidewise Spark: stack คู่", "⑦ Sidewise Spark: pairs",
     "⑦ stack คู่: จับคู่ตามจำนวนที่โดน\nTH โดนมาก: B หรือ D (ฝั่งที่ safe)\nTH โดนน้อย: A\nDPS โดนมาก: ใต้เท้าบอส\nDPS โดนน้อย: C\n\n"
     "TH โดนน้อยอยู่ที่ A: Tank ยังตีบอสได้ต่อ",
     "⑦ Pair stacks: pair up by hit count\nTanks and healers with more: B or D (the safe side)\nTanks and healers with less: A\nDPS with more: at the boss's feet\nDPS with less: C\n\n"
     "With the less-hit tanks and healers at A, the tanks keep hitting",
     strict=False, pic=48, scene=S.edge2_side(True))
step(P1, EE, "⑧ debuff 42 วินาที: ไปที่ของตัวเอง", "⑧ The 42 s debuffs: to your spot",
     "⑧ Sidewise Spark อีกครั้ง แล้ว debuff 42 วินาทีระเบิด\nคน 42 วินาทีไปมุมตามจำนวนที่โดน (แบบเดียวกับ ④)\nคน 22 วินาที (เสร็จแล้ว) ไปรอกลางขอบใต้",
     "⑧ Another Sidewise Spark, then the 42 s debuffs go off\nThe 42 s players go to the corners by hit count (as in ④)\nThe 22 s players (done) wait at the middle of the south edge",
     strict=False, pic=49, scene=S.edge2_blast(42))
step(P1, "Lightning Cage", "แผนที่ของ Lightning Cage", "The Lightning Cage map",
     "จุดยืนของ Lightning Cage:\nมุมบน: โดนมาก / มุมล่าง: โดนน้อย\nTH ตะวันตก / DPS ตะวันออก\nคนที่ยังไม่ถึงเวลา หรือเสร็จแล้ว: กลางขอบใต้",
     "Where to stand for Lightning Cage:\nTop corners: hit more / lower corners: hit less\nTanks and healers west / DPS east\nNot due yet, or done: the middle of the south edge",
     strict=False, pic=50, scene=S.edge2_layout())
step(P1, "Lightning Cage", "ถ้า Cage หันไปทางอื่น", "When the cage is turned",
     "Lightning Cage อาจหันไปทางอื่น\nหาช่อง safe ช่องเดียวที่ขอบ (ที่ของคนรอ) แล้วนับฝั่งนั้นเป็น \"ใต้\"\nจากนั้นแบ่งตะวันตก / ตะวันออก ตามเดิม",
     "Lightning Cage may come turned\nFind the lone safe cell at the edge (the waiting spot) and take that side as \"south\"\nthen west / east as usual",
     strict=False, pic=51, scene=S.edge2_turned())

step(P1, "Wicked Bolt", "stack 5 ครั้งที่ Healer", "A five-hit stack on a healer",
     "Wicked Bolt: stack เวท (magic) ที่ Healer ตี 5 ครั้งติดกัน\nแรงพอสมควร: ใช้ mitigate\n\n"
     "จากนั้นบอสย้ายไปทางเหนือเพื่อ Ion Cluster\nMT: ดึงบอสไปทางเหนือไว้ก่อน Melee ตีง่าย",
     "Wicked Bolt: a magic stack on a healer, five hits in a row\nIt hurts: mitigate\n\n"
     "Then the boss moves north for Ion Cluster\nMT: take her north first so Melee can keep hitting",
     strict=False, says={"MT": "หลัง stack ดึงบอสไปทางเหนือ"}, says_en={"MT": "After the stack, take the boss north"})

# --- Ion Cluster + Electron Stream
IC = "Ion Cluster + Electron Stream"
step(P1, IC, "① Stampeding Thunder: ไปแถวที่เหลือ", "① Stampeding Thunder: to the column left",
     "① Ion Cluster: ทุกคนได้ debuff สีเหลือง (Positron) หรือสีฟ้า (Negatron) 3 stack\nบอสไปทางเหนือ ถือปืน แล้วเอียงตัว\n"
     "Stampeding Thunder: ยิงพื้น 3 ใน 4 แถวฝั่งที่เอียง 5 ครั้ง แล้วพื้นตรงนั้นพัง\nแรงมาก โดน 3 ครั้งอาจตาย: รีบไปแถวที่เหลือทันที\n\n"
     "ดูปลายวงเป้าหมายบอส รู้ได้ทันทีว่าเอียงไปทางไหน\nMelee: อย่ายืนที่ปลายวง",
     "① Ion Cluster: everybody gets a yellow (Positron) or blue (Negatron) debuff, 3 stacks\nThe boss goes north with a gun and leans over\n"
     "Stampeding Thunder: 5 hits on the three columns she leans over, then that floor breaks\nVery heavy, three hits can kill: go to the column left at once\n\n"
     "The tip of her target ring shows at once which way she leans\nMelee: do not stand at its tip",
     strict=False, pic=52, scene=S.stream_start(),
     refs=[FA("stampeding-thunder", 1004, "Stampeding Thunder: พื้น 3 แถวฝั่งที่บอสเอียงหายไป เหลือแถบเดียว",
              "Stampeding Thunder: the three columns she leans over are gone; one strip is left")])
step(P1, IC, "② ดูสีลำแสง: ไปฝั่งสีตรงข้าม", "② Read the beams: to the other colour",
     "② ดูสีลำแสงที่ปลายปืนบอส (หน้า / หลัง)\nไปรับลำแสงสีตรงข้ามกับ debuff ของตัวเอง\nTank ยืนหน้าสุด: หัวลำแสงแรงมาก\n\nภาพนี้: เหลือง (Positron) ทางเหนือ / ฟ้า (Negatron) ทางใต้",
     "② Read the beam colours at the ends of her gun (front / back)\nTake the beam of the other colour from your debuff\nTanks at the head: the first hit is very heavy\n\nHere: yellow (Positron) north / blue (Negatron) south",
     strict=False, pic=53, scene=S.stream_line(),
     refs=[FA("electron-stream", 1038, "Electron Stream: ลำแสงเหลือง / ฟ้า รับสีตรงข้ามกับ debuff ตัวเอง",
              "Electron Stream: yellow / blue beams; take the colour opposite to your debuff")])
step(P1, IC, "③ รับลำแสง", "③ Take the beam",
     "③ รับลำแสง: stack ลดลง 1 และได้ debuff ใหม่", "③ Take the beam: one stack comes off and a new debuff goes on",
     strict=False, pic=54, scene=S.stream_line(beams=True))
step(P1, IC, "④ debuff ใหม่: ไปที่ของตัวเอง", "④ The new debuffs: to your spot",
     "④ รับลำแสงแล้วไปตามจุดของ debuff ใหม่\nทำซ้ำจนสีเหลือง / ฟ้าหมด\n\n"
     "Spinning Conductor / Roundhouse Conductor: วงกลม หรือ โดนัท รอบตัว\nยืนด้านข้าง: DPS ด้านใน (ฝั่งพื้นที่พัง) / TH ด้านนอก (ฝั่งกำแพง)\n\n"
     "Remote Current / Proximate Current: พัดใส่คน Collider Conductor\nยืนหน้า Collider Conductor เสมอ\n\n"
     "Collider Conductor: คนรับพัด ยืนหลัง Current (ปลายสุด)",
     "④ After the beam go to your new debuff's spot\nRepeat until the yellow / blue is gone\n\n"
     "Spinning Conductor / Roundhouse Conductor: a circle or a donut round you\nAt the sides: DPS inner (the broken-floor side) / tanks and healers outer (the wall)\n\n"
     "Remote Current / Proximate Current: a cone at the Collider Conductor\nAlways in front of the Collider Conductor\n\n"
     "Collider Conductor: takes the cone, behind the Current (at the end)",
     strict=False, pic=55, scene=S.stream_spots())
step(P1, IC, "จุดยืนตาม debuff", "Where each debuff stands",
     "macro:\nปลายสุด: Collider Conductor\nถัดเข้ามา: Remote / Proximate Current\nด้านข้าง 4 คน: Spinning / Roundhouse Conductor\nTH ด้านนอก / DPS ด้านใน\n\nยืนตามจุดนี้ก็พอ",
     "Macro:\nAt the ends: Collider Conductor\nNext in: Remote / Proximate Current\nThe four at the sides: Spinning / Roundhouse Conductor\nTanks and healers outer / DPS inner\n\nStanding on these spots is enough",
     strict=False, pic=56, scene=S.stream_map())

# --- Electrope Transplant
TPS = ({"MT": "คู่กับ D3 (Melee หน้า)", "D3": "คู่กับ MT (Range หลัง)", "ST": "คู่กับ D4 (Melee หน้า)", "D4": "คู่กับ ST (Range หลัง)",
        "D1": "คู่กับ H1 (Melee หน้า)", "H1": "คู่กับ D1 (Range หลัง)", "D2": "คู่กับ H2 (Melee หน้า)", "H2": "คู่กับ D2 (Range หลัง)"},
       {"MT": "With D3 (Melee in front)", "D3": "With MT (Range behind)", "ST": "With D4 (Melee in front)", "D4": "With ST (Range behind)",
        "D1": "With H1 (Melee in front)", "H1": "With D1 (Range behind)", "D2": "With H2 (Melee in front)", "H2": "With D2 (Range behind)"})
ET = "Electrope Transplant"
step(P1, ET, "① X ตามทิศบอส: หลบตามเข็ม", "① An X by the boss's facing: dodge clockwise",
     "Electrope Transplant: พัดแคบ 8 ทางจากบอส 7 ครั้ง x 2 ชุด\n\n"
     "① ยืนเป็นคู่รูป X ตามทิศของบอส (ไม่ใช่ทิศ marker)\nคู่: MT·D3 / ST·D4 / D1·H1 / D2·H2\nMelee ใกล้บอส / Range ห่างออกไป\n"
     "พัด 8 ทางเตือน: ทุกคนหลบไปตามเข็มนาฬิกา",
     "Electrope Transplant: thin cones 8 ways from the boss, 7 times, twice over\n\n"
     "① Stand in pairs on an X by the boss's facing (not the markers)\nPairs: MT·D3 / ST·D4 / D1·H1 / D2·H2\nMelee close / Range further out\n"
     "The 8 cones telegraph: everybody dodges clockwise",
     strict=True, pic=62, scene=S.transplant("1"), says=TPS[0], says_en=TPS[1],
     refs=[FA("electrope-transplant", 1164, "Electrope Transplant: พัดแคบ 8 ทางจากบอส หลบเข้าช่องว่าง",
              "Electrope Transplant: 8 thin cones from the boss; step into the gaps")])
step(P1, ET, "② หลบทวนเข็ม แล้วสลับไปมา", "② Counter-clockwise, then back and forth",
     "② พัดชุดถัดไป: หลบทวนเข็ม\nจากนั้นตามเข็ม > ทวนเข็ม สลับไปมา\n7 ครั้ง x 2 ชุด",
     "② The next cones: dodge counter-clockwise\nThen clockwise > counter-clockwise, back and forth\n7 times, twice over",
     strict=True, pic=63, scene=S.transplant("2"), says=TPS[0], says_en=TPS[1])
step(P1, ET, "③ ครั้งที่ 5: Conduction Point", "③ The fifth: Conduction Point",
     "③ พัดครั้งที่ 5: Conduction Point ลง 4 คน (TH 4 คน หรือ DPS 4 คน)\nMelee กับ Range ในคู่ ยืนห่างกันไว้: ชิดกันวงจะโดนคู่ แล้วรับ Forked Fissures ไม่ได้",
     "③ With the fifth cones: Conduction Point on four (the four tanks and healers, or the four DPS)\nKeep Melee and Range apart in each pair: too close and the circle catches your partner, who can then not take Forked Fissures",
     strict=True, pic=64, scene=S.transplant("3"), says=TPS[0], says_en=TPS[1])
step(P1, ET, "④ ครั้งที่ 6: คนไม่โดน Point ยืนหน้า", "④ The sixth: the ones without the Point go in front",
     "④ พัดครั้งที่ 6: Forked Fissures (ลำแสงใหญ่) ยิงไปที่คนโดน Conduction Point\nคนโดน Point มี debuff: ยืนหน้ารับแล้วตาย\nคนที่ไม่โดน Point ขึ้นไปยืนหน้าคู่ รับแทน\n\n"
     "พัดครั้งที่ 7 อย่าประมาท หลบให้พ้น\nแล้วทำแบบเดียวกันอีก 1 ชุด",
     "④ The sixth cones: Forked Fissures (a huge beam) at the Conduction Point players\nThey carry a debuff: taking it in front kills them\nThe partner without the Point steps in front and takes it\n\n"
     "Dodge the seventh cones too\nThen the whole set once more",
     strict=True, pic=65, scene=S.transplant("4"), says=TPS[0], says_en=TPS[1])
step(P1, "Soulshock + Impact + Cannonbolt", "บอสตัวใหญ่ขึ้น ไปลานใหม่", "She grows huge; on to a new floor",
     "บอสขยายตัว:\nSoulshock: raid-wide เวท (magic)\nImpact 2 ครั้ง: กายภาพ (physical) จากการกระทืบ\nCannonbolt: raid-wide กายภาพ (physical) พังพื้น ส่งทุกคนไปลานใหม่\n\n"
     "แรงพอสมควร: Tank ใช้ Reprisal / Healer ที่ใส่ barrier ได้ใส่ไว้ / Melee ใช้ Feint\n"
     "ช่วงหลังเปิดมาก็ต้องใช้ mitigate: อย่าใช้หมดที่นี่",
     "The boss grows:\nSoulshock: a magic raid-wide\nImpact twice: physical, from her stomps\nCannonbolt: a physical raid-wide that breaks the floor and sends everybody to a new one\n\n"
     "It adds up: tanks Reprisal / barrier healers shield / Melee Feint\n"
     "The second half opens with mitigation too: do not spend it all here",
     strict=False)

# ------------------------------------------------------------------ second half
step(P2, "Cross Tail Switch", "raid-wide 9 ครั้ง: Tank LB", "Nine raid-wides: the tank limit break",
     "Cross Tail Switch: raid-wide เวท (magic) 9 ครั้งติดกัน แรงมาก\nใช้ Tank LB (ระดับ 3)\nTank LB อย่างเดียวรับไม่ครบ 9 ครั้ง: ต้องใช้ mitigate อื่นด้วย\n\n"
     "game8: กด LB ตอนแถบร่ายใกล้เต็ม (ราว 90%) LB จะคลุมถึงครั้งสุดท้ายพอดี",
     "Cross Tail Switch: nine magic raid-wides in a row, very heavy\nUse the tank limit break (level 3)\nIt cannot cover all nine alone: use other mitigation too\n\n"
     "game8: press it when the cast bar is nearly full (about 90%) and it lasts just to the last hit",
     strict=False,
     refs=[FB("cross-tail-switch", 45, "Cross Tail Switch: ตีทั้งปาร์ตี้หลายครั้ง แรงมาก Tank LB3 ตอนแถบร่ายใกล้เต็ม",
              "Cross Tail Switch: many heavy hits on everyone; the tank limit break as the cast bar nears full")])
BLZ = merge(({k: "กลุ่ม MT: stack กับ H1 ริมขอบตะวันตก" for k in ("MT", "D1", "D3")}, {k: "MT's group: stack on H1 at the west edge" for k in ("MT", "D1", "D3")}),
            ({k: "กลุ่ม ST: stack กับ H2 ริมขอบตะวันออก" for k in ("ST", "D2", "D4")}, {k: "ST's group: stack on H2 at the east edge" for k in ("ST", "D2", "D4")}),
            ({"H1": "กลุ่ม MT ริมขอบตะวันตก (stack ที่คุณ)", "H2": "กลุ่ม ST ริมขอบตะวันออก (stack ที่คุณ)"},
             {"H1": "MT's group at the west edge (the stack is on you)", "H2": "ST's group at the east edge (the stack is on you)"}))
step(P2, "Wicked Blaze", "exaflare + stack Healer 4 ครั้ง", "Exaflares + four-hit stacks on the healers",
     "Wicked Blaze: stack ที่ Healer 2 คน ลง 4 ครั้งติดกัน แล้ว exaflare โผล่เต็มลาน\nstack เริ่มลงตอนหลบ exaflare: กลุ่มละ 4 คนเดินไปด้วยกัน\n\n"
     "กลุ่ม MT (MT D1 H1 D3) ตะวันตก / กลุ่ม ST (ST D2 H2 D4) ตะวันออก\nรอที่ช่อง safe ช่องที่ 2 จากหน้า ริมขอบ\n\n"
     "แถว safe: แถวที่ exaflare ฝั่งตรงข้ามหันออกนอกลาน\nภาพนี้: กลุ่ม MT ลง 1 แถว / กลุ่ม ST ขึ้น 1 แถว\n\n"
     "ถ้าแถวหน้าสุด safe: เดินต่อไม่หยุด กลัว stack หลุดแล้วหยุดเดิน จะโดน exaflare",
     "Wicked Blaze: a stack on each healer, four hits in a row, then exaflares fill the arena\nThe stacks land while you dodge: each group of four moves together\n\n"
     "MT's group (MT D1 H1 D3) west / ST's group (ST D2 H2 D4) east\nWait in the second safe gap from the front, at the edge\n\n"
     "The safe row: the one whose exaflare on the far side faces out of the arena\nHere: MT's group one row south / ST's one row north\n\n"
     "If the front row is the safe one, keep walking: stopping so as not to miss the stack walks you into an exaflare",
     strict=True, pic=67, scene=S.wicked_blaze(), says=BLZ[0], says_en=BLZ[1],
     refs=[FB("wicked-blaze", 80, "Wicked Blaze: exaflare เต็มลาน ลูกศรขาวบอกทางที่วงจะวิ่งไป",
              "Wicked Blaze: exaflares everywhere; the white arrows show where each runs")])
step(P2, "Wicked Special", "ดาบไฟ = นอก safe / ข้างเรืองม่วง = ใน safe", "Flame sword = out / purple sides = in",
     "Wicked Special: เส้นตรงกลางลาน หรือ 2 ข้างลาน (สุ่ม)\nบอสถือดาบไฟ: ยิงกลาง ด้านนอก safe\nข้างตัวบอสเรืองม่วง: ยิง 2 ข้าง ด้านใน safe",
     "Wicked Special: a line down the middle, or down both sides (random)\nShe holds a flame sword: the middle, outside is safe\nPurple glow at her sides: both sides, inside is safe",
     strict=False,
     refs=[FB("wicked-special-sword", 125, "Wicked Special: ดาบติดไฟ = ยิงกลางลาน ด้านนอก safe",
              "Wicked Special: a burning sword = the middle, outside safe"),
           FB("wicked-special-sides", 150, "Wicked Special: ข้างตัวบอสเรืองม่วง = ยิง 2 ข้าง ตรงกลาง safe",
              "Wicked Special: purple at her sides = both sides, the middle safe")])
MBS = ({"D1": "แถวหน้า ซ้ายสุด", "MT": "แถวหน้า ซ้าย", "ST": "แถวหน้า ขวา", "D2": "แถวหน้า ขวาสุด",
        "D3": "แถวหลัง ซ้ายสุด", "H1": "แถวหลัง ซ้าย", "H2": "แถวหลัง ขวา", "D4": "แถวหลัง ขวาสุด"},
       {"D1": "Front row, far left", "MT": "Front row, left", "ST": "Front row, right", "D2": "Front row, far right",
        "D3": "Back row, far left", "H1": "Back row, left", "H2": "Back row, right", "D4": "Back row, far right"})
step(P2, "Mustard Bomb", "① Tank รับเส้น / วงลง 4 คน", "① The tanks take the tethers / circles on four",
     "Mustard Bomb: แถวหน้า D1 / MT / ST / D2\nแถวหลัง D3 / H1 / H2 / D4\n\n"
     "① ร่ายพร้อมเส้น 2 เส้นจากบอส: Tank 2 คนรับเส้น (ใช้ mitigate)\nวงกลมลงคนอื่น 4 คน (สุ่ม): อีก 6 คน spread",
     "Mustard Bomb: front row D1 / MT / ST / D2\nBack row D3 / H1 / H2 / D4\n\n"
     "① Cast with two tethers from the boss: the two tanks take them (with mitigation)\nCircles land on four others at random: the other six spread",
     strict=True, pic=70, scene=S.mustard(1), says=MBS[0], says_en=MBS[1],
     refs=[FB("mustard-bomb", 175, "Mustard Bomb: เส้นเชื่อม 2 เส้นจากบอส Tank รับเส้นไว้",
              "Mustard Bomb: two tethers from the boss; the tanks take them")])
step(P2, "Mustard Bomb", "② Tank ได้ debuff ระเบิด", "② The tanks get a bomb",
     "② พร้อมกับเส้นและวงลง: Tank ที่รับเส้นได้ debuff ที่จะระเบิดเมื่อครบเวลา\ndebuff นี้ส่งต่อให้คนอื่นได้\n\n"
     "วงกลมของ Mustard Bomb แรงมากด้วย ไม่ใช่แค่ Tank\nHealer: เติม HP ทุกคนให้เต็มก่อน",
     "② As the tethers and circles land: each tank gets a debuff that blows up when it runs out\nIt can be passed on\n\n"
     "The circles hit very hard too, not only the tanks\nHealers: top everybody up first",
     strict=True, pic=71, scene=S.mustard(2), says=MBS[0], says_en=MBS[1])
MBR = ({"MT": "ส่ง debuff ให้ (ลำดับ: D1 > D3 > H1)", "ST": "ส่ง debuff ให้ (ลำดับ: D2 > D4 > H2)",
        "D1": "ไม่โดนวง: ไปรับ debuff ของ MT (อันดับ 1)", "D3": "ไม่โดนวง: ไปรับของ MT (ถ้า D1 โดนวง)", "H1": "ไม่โดนวง: ไปรับของ MT (ถ้า D1 / D3 โดนวง)",
        "D2": "ไม่โดนวง: ไปรับ debuff ของ ST (อันดับ 1)", "D4": "ไม่โดนวง: ไปรับของ ST (ถ้า D2 โดนวง)", "H2": "ไม่โดนวง: ไปรับของ ST (ถ้า D2 / D4 โดนวง)"},
       {"MT": "Pass the debuff (order: D1 > D3 > H1)", "ST": "Pass the debuff (order: D2 > D4 > H2)",
        "D1": "No circle: take MT's debuff (first)", "D3": "No circle: take MT's (if D1 had one)", "H1": "No circle: take MT's (if D1 and D3 had one)",
        "D2": "No circle: take ST's debuff (first)", "D4": "No circle: take ST's (if D2 had one)", "H2": "No circle: take ST's (if D2 and D4 had one)"})
step(P2, "Mustard Bomb", "③ คน 2 คนที่ไม่โดนวง ไปรับ debuff", "③ The two without a circle take the debuffs",
     "③ คน 2 คนที่ไม่โดนวงใน ① ไปยืนทับ Tank รับ debuff ไป\nลำดับ (macro): MT ← D1 > D3 > H1 / ST ← D2 > D4 > H2\n\nภาพนี้: D3 รับของ MT / D2 รับของ ST",
     "③ The two not hit by a circle in ① stand on the tanks and take the debuffs\nOrder (macro): MT ← D1 > D3 > H1 / ST ← D2 > D4 > H2\n\nHere: D3 takes MT's / D2 takes ST's",
     strict=True, pic=72, scene=S.mustard(3), says=MBR[0], says_en=MBR[1])
step(P2, "Mustard Bomb", "④ คนถือ debuff ยืนหน้า / อีก 6 คนหลัง", "④ The bomb carriers in front / the other six behind",
     "④ 2 คนที่ได้ debuff ไปรอด้านหน้าจนระเบิด\nอีก 6 คนรอด้านหลัง",
     "④ The two with the debuff wait in front until it goes off\nThe other six wait behind",
     strict=True, pic=73, scene=S.mustard(4))
step(P2, "Aetherial Conversion + Tail Thrust", "ไฟ = วงใหญ่ / น้ำ = knockback", "Fire = huge circles / water = knockbacks",
     "Aetherial Conversion: บอสใส่ธาตุไฟ หรือน้ำ ที่หางซ้ายขวา แล้ว Tail Thrust ตามธาตุ\n"
     "ไฟ: วงกลมใหญ่มาก จากหางที่ใส่ธาตุก่อน แล้วอีกข้าง\nน้ำ: knockback จากหางที่ใส่ธาตุก่อน แล้วอีกข้าง\n\n"
     "ทั้งสองแบบออกจากจุดแดงซ้ายขวาบนพื้น\nknockback น้ำ: จุดแดงคือจุดที่ถูกผลักออก ดูให้ดี",
     "Aetherial Conversion: the boss gives her tails fire or water, left and right, then Tail Thrust by element\n"
     "Fire: a huge circle from the tail given its element first, then the other\nWater: a knockback from the first tail, then the other\n\n"
     "Both come from the red dots left and right on the floor\nFor the water knockbacks, the red dots are where you are pushed from: watch them",
     strict=False,
     refs=[FB("conversion-fire", 222, "Aetherial Conversion: หางติดไฟ = วงกลมใหญ่ (มาทีหลัง จำไว้)",
              "Aetherial Conversion: a fire tail = a huge circle (later; remember it)"),
           FB("tail-thrust-dots", 238, "Tail Thrust: ออกมาจากจุดแดงบนพื้นซ้าย / ขวา",
              "Tail Thrust: from the red dots on the floor, left / right")])
step(P2, "Aetherial Conversion + Tail Thrust", "ลำดับไฟ / น้ำ", "The fire and water order",
     "ไฟ: วงกลมใหญ่ 2 ครั้งติดกัน: ไปหน้าลานแล้วหลบ\nตัวอย่างในวิดีโอ: ขวาก่อนแล้วซ้าย: ซ้ายหน้า > ขวาหน้า\n\n"
     "น้ำ: knockback ตามลำดับที่ใส่ธาตุ\nตัวอย่างในวิดีโอ: ซ้ายก่อนแล้วขวา: ถูกผลักจากซ้ายไปขวา แล้วจากขวากลับไปซ้าย",
     "Fire: two huge circles in a row: go to the front and dodge\nIn the video: right first, then left: front left > front right\n\n"
     "Water: knockbacks in the order the elements went on\nIn the video: left first, then right: pushed left to right, then right back to left",
     strict=False,
     refs=[FB("conversion-water", 266, "Aetherial Conversion: หางติดน้ำ (สีฟ้า) = knockback",
              "Aetherial Conversion: a water tail (blue) = a knockback")])
step(P2, "Azure Thunder", "raid-wide + ลานกลายเป็นวงกลม", "A raid-wide, then a round arena",
     "Azure Thunder: raid-wide เวท (magic) แรงมาก: ใช้ mitigate และ barrier\nจากนั้นพื้นรอบนอกกลายเป็นพื้นตายทันที: ลานเหลือเป็นวงกลม",
     "Azure Thunder: a very heavy magic raid-wide: mitigation and barriers\nThen the floor round the edge kills: the arena is left round",
     strict=False)

TW = "Twilight Sabbath"
step(P2, TW, "① วงกลม: รวมกลางลาน", "① A circle: all in the middle",
     "Twilight Sabbath: ร่างแยก 4 ตัวที่ 4 ทิศ ใช้ Sidewise Spark ทีละ 2 ตัว\n\n① มีวงกลม: ทุกคนรวมกลางลาน",
     "Twilight Sabbath: four replicas at the four sides use Sidewise Spark, two at a time\n\n① A circle comes: everybody in the middle",
     strict=False, pic=77, scene=S.twilight(1),
     refs=[FB("twilight-sabbath", 325, "Twilight Sabbath: ร่างแยกใช้ Sidewise Spark ครึ่งลานฝั่งแขนที่เรืองโดน",
              "Twilight Sabbath: the replicas use Sidewise Spark; the glowing arm's half is hit")])
step(P2, TW, "② ร่างแยก 2 ตัวแรก: ไปที่ safe", "② The first two replicas: to the safe part",
     "② ร่างแยก 2 ตัวที่อยู่ติดกันโผล่พร้อมกัน ใช้ Sidewise Spark พร้อมกัน\nทิ้งวงกลมไว้กลางลาน แล้วไปที่ safe ของ Sidewise Spark ทั้ง 2",
     "② Two neighbouring replicas appear together and use Sidewise Spark together\nLeave the circle in the middle and go where both Sparks miss",
     strict=False, pic=78, scene=S.twilight(2))
step(P2, TW, "③ ดูร่างแยกที่กำลังโผล่", "③ Watch the replicas forming",
     "③ Sidewise Spark ของ 2 ตัวแรกออก\nระหว่างนั้นร่างแยกอีก 2 ตัวกำลังโผล่: ดูว่าที่ safe ถัดไปอยู่ไหน",
     "③ The first two Sparks go off\nMeanwhile the other two replicas are forming: see where the next safe part will be",
     strict=False, pic=79, scene=S.twilight(3))
step(P2, TW, "④ ร่างแยก 2 ตัวหลัง + Wicked Special: นอก", "④ The last two + Wicked Special: outside",
     "④ ร่างแยกอีก 2 ตัวโผล่: ไปที่ safe ของทั้ง 2\nพร้อมกันบอสใช้ Wicked Special: ในที่ safe เลือกด้านใน หรือด้านนอก\n\nภาพนี้: ด้านนอก safe",
     "④ The other two appear: go where both miss\nAt the same time the boss uses Wicked Special: inside or outside within that part\n\nHere: outside safe",
     strict=False, pic=80, scene=S.twilight(4))
step(P2, TW, "④ Wicked Special: ใน", "④ Wicked Special: inside",
     "Wicked Special ด้านใน safe", "Wicked Special with inside safe",
     strict=False, pic=81, scene=S.twilight(5))

MS = "Midnight Sabbath"
MSB = ({"MT": "เหนือ ฝั่งตะวันตก", "D2": "เหนือ ฝั่งตะวันออก", "ST": "ตะวันออก ด้านเหนือ", "D4": "ตะวันออก ด้านใต้",
        "H2": "ใต้ ฝั่งตะวันออก", "D3": "ใต้ ฝั่งตะวันตก", "H1": "ตะวันตก ด้านใต้", "D1": "ตะวันตก ด้านเหนือ"},
       {"MT": "North, west side", "D2": "North, east side", "ST": "East, north side", "D4": "East, south side",
        "H2": "South, east side", "D3": "South, west side", "H1": "West, south side", "D1": "West, north side"})
step(P2, MS, "ร่างแยกถือปืน / มีปีก", "The gun replicas / the winged ones",
     "Midnight Sabbath: ร่างแยก 8 ตัว ลงมา 2 ชุด (บวก / กากบาท)\nถือปืน: เส้นตรงผ่านกลางลาน\nมีปีก: โดนัท (ชิดร่างแยก safe)\n\n"
     "พร้อมกันบอสร่าย:\nScattered Burst: spread ก่อน แล้ว stack คู่\nConcentrated Burst: stack คู่ก่อน แล้ว spread\n\n"
     "ดูว่าชุดไหนลงก่อน > ร่ายแบบไหน > ไปที่ของตัวเอง",
     "Midnight Sabbath: eight replicas come down in two sets (plus / cross)\nWith guns: lines through the middle\nWith wings: donuts (safe close to them)\n\n"
     "With them the boss casts:\nScattered Burst: spread first, then pairs\nConcentrated Burst: pairs first, then spread\n\n"
     "See which set lands first > which cast > go to your spot",
     strict=False,
     refs=[FB("midnight-guns", 405, "Midnight Sabbath: ร่างแยกถือปืนใหญ่ = เส้นตรง / มีปีก = โดนัท",
              "Midnight Sabbath: a replica with a cannon = a line / with wings = a donut"),
           FB("midnight-wings", 560, "Midnight Sabbath: ร่างแยกมีปีก = โดนัท ชิดตัวร่างแยกได้",
              "Midnight Sabbath: winged replicas = donuts; close to them is safe")])
step(P2, MS, "① ร่างแยก 8 ทิศเตือน", "① Eight replicas telegraph",
     "① วงเตือนร่างแยก 8 ทิศโผล่\nยืนจุดพื้นฐาน (macro):\nเหนือ: MT / D2\nตะวันออก: ST / D4\nใต้: H2 / D3\nตะวันตก: H1 / D1",
     "① Eight replica telegraphs appear\nThe base spots (macro):\nNorth: MT / D2\nEast: ST / D4\nSouth: H2 / D3\nWest: H1 / D1",
     strict=True, pic=84, scene=S.midnight(1), says=MSB[0], says_en=MSB[1])
step(P2, MS, "② ชุดแรกลง: บวก หรือ กากบาท", "② The first set: plus or cross",
     "② ร่างแยกลงมาทีละชุด: บวก หรือ กากบาท ก่อน\nภาพนี้: ชุดกากบาท (ถือปืน) ลงก่อน",
     "② The replicas come a set at a time: the plus or the cross first\nHere: the cross (guns) first",
     strict=True, pic=85, scene=S.midnight(2), says=MSB[0], says_en=MSB[1])
step(P2, MS, "③-A Scattered Burst: spread", "③-A Scattered Burst: spread",
     "③ Scattered Burst: หลบร่างแยก แล้ว spread ที่จุดพื้นฐาน",
     "③ Scattered Burst: dodge the replicas and spread on the base spots",
     strict=True, pic=86, scene=S.midnight(3), says=MSB[0], says_en=MSB[1])
MSP1 = ({"MT": "ตะวันตกเฉียงเหนือ คู่กับ D1", "D1": "ตะวันตกเฉียงเหนือ คู่กับ MT", "D2": "ตะวันออกเฉียงเหนือ คู่กับ ST", "ST": "ตะวันออกเฉียงเหนือ คู่กับ D2",
         "H1": "ตะวันตกเฉียงใต้ คู่กับ D3", "D3": "ตะวันตกเฉียงใต้ คู่กับ H1", "D4": "ตะวันออกเฉียงใต้ คู่กับ H2", "H2": "ตะวันออกเฉียงใต้ คู่กับ D4"},
        {"MT": "North-west, with D1", "D1": "North-west, with MT", "D2": "North-east, with ST", "ST": "North-east, with D2",
         "H1": "South-west, with D3", "D3": "South-west, with H1", "D4": "South-east, with H2", "H2": "South-east, with D4"})
MSP2 = ({"MT": "เหนือ คู่กับ D2", "D2": "เหนือ คู่กับ MT", "D1": "ตะวันตก คู่กับ H1", "H1": "ตะวันตก คู่กับ D1",
         "ST": "ตะวันออก คู่กับ D4", "D4": "ตะวันออก คู่กับ ST", "D3": "ใต้ คู่กับ H2", "H2": "ใต้ คู่กับ D3"},
        {"MT": "North, with D2", "D2": "North, with MT", "D1": "West, with H1", "H1": "West, with D1",
         "ST": "East, with D4", "D4": "East, with ST", "D3": "South, with H2", "H2": "South, with D3"})
step(P2, MS, "④-A stack คู่ ในที่ safe ของชุดที่ 2", "④-A Pairs where the second set misses",
     "④ ต่อด้วย stack คู่ ในที่ safe ของร่างแยกชุดที่ 2\nภาพนี้: ชุดบวกยิง: คู่ไปมุมทแยง\nMT·D1 / D2·ST / H1·D3 / D4·H2",
     "④ Then pairs, where the second set misses\nHere: the plus fires: the pairs go to the diagonals\nMT·D1 / D2·ST / H1·D3 / D4·H2",
     strict=True, pic=87, scene=S.midnight(4), says=MSP1[0], says_en=MSP1[1])
step(P2, MS, "③-B Concentrated Burst: stack คู่", "③-B Concentrated Burst: pairs",
     "③ Concentrated Burst: หลบร่างแยก แล้ว stack คู่ก่อน\nภาพนี้: ชุดกากบาทยิง: คู่ไปทิศหลัก\nMT·D2 เหนือ / ST·D4 ตะวันออก / D3·H2 ใต้ / D1·H1 ตะวันตก",
     "③ Concentrated Burst: dodge the replicas and pair up first\nHere: the cross fires: the pairs go to the four sides\nMT·D2 north / ST·D4 east / D3·H2 south / D1·H1 west",
     strict=True, pic=88, scene=S.midnight(5), says=MSP2[0], says_en=MSP2[1])
step(P2, MS, "④-B spread ในที่ safe ของชุดที่ 2", "④-B Spread where the second set misses",
     "④ ต่อด้วย spread ในที่ safe ของร่างแยกชุดที่ 2 (จุดพื้นฐาน)",
     "④ Then spread where the second set misses (the base spots)",
     strict=True, pic=89, scene=S.midnight(6), says=MSB[0], says_en=MSB[1])
step(P2, MS, "ร่างแยกมีปีก: spread", "Winged replicas: spread",
     "ร่างแยกมีปีก (โดนัท): ยืนชิดร่างแยกที่ทิศหลัก\nspread: MT / D2 เหนือ / ST / D4 ตะวันออก / D3 / H2 ใต้ / D1 / H1 ตะวันตก",
     "Winged replicas (donuts): stand close to the ones at the four sides\nSpread: MT / D2 north / ST / D4 east / D3 / H2 south / D1 / H1 west",
     strict=True, pic=90, scene=S.midnight(7), says=MSP2[0], says_en=MSP2[1])
step(P2, MS, "ร่างแยกมีปีก: stack คู่", "Winged replicas: pairs",
     "ร่างแยกมีปีก stack คู่: MT·D2 เหนือ / ST·D4 ตะวันออก / D3·H2 ใต้ / D1·H1 ตะวันตก",
     "Winged replicas, pairs: MT·D2 north / ST·D4 east / D3·H2 south / D1·H1 west",
     strict=True, pic=91, scene=S.midnight(8), says=MSP2[0], says_en=MSP2[1])

FSR = "Flame Slash + Raining Swords"
FSS = merge(({k: "กลุ่ม MT: ไปฝั่งตะวันตก" for k in ("MT", "D1", "H1", "D3")}, {k: "MT's group: to the west" for k in ("MT", "D1", "H1", "D3")}),
            ({k: "กลุ่ม ST: ไปฝั่งตะวันออก" for k in ("ST", "D2", "H2", "D4")}, {k: "ST's group: to the east" for k in ("ST", "D2", "H2", "D4")}))
step(P2, FSR, "① Flame Slash: กลุ่ม MT ซ้าย / กลุ่ม ST ขวา", "① Flame Slash: MT's group left / ST's right",
     "① Flame Slash: เส้นตรงกลางลาน แล้วพื้นตรงนั้นพัง เหลือฝั่งซ้ายกับขวา\nไปก่อนให้แน่ว่า กลุ่ม MT อยู่ซ้าย / กลุ่ม ST อยู่ขวา",
     "① Flame Slash: a line down the middle, then that floor breaks, leaving left and right\nGo early so MT's group is left / ST's right",
     strict=True, pic=92, scene=S.flame_slash(), says=FSS[0], says_en=FSS[1],
     refs=[FB("flame-slash", 640, "Flame Slash: กลางลานโดน แล้วพื้นตรงกลางพัง เหลือ 2 ฝั่ง",
              "Flame Slash: the middle is hit and breaks, two sides left")])
TOW = ({"MT": "tower ซ้ายบนสุด", "D1": "tower ซ้าย ที่ 2", "H1": "tower ซ้าย ที่ 3", "D3": "tower ซ้ายล่างสุด",
        "ST": "tower ขวาบนสุด", "D2": "tower ขวา ที่ 2", "H2": "tower ขวา ที่ 3", "D4": "tower ขวาล่างสุด"},
       {"MT": "Left, top tower", "D1": "Left, second tower", "H1": "Left, third tower", "D3": "Left, bottom tower",
        "ST": "Right, top tower", "D2": "Right, second tower", "H2": "Right, third tower", "D4": "Right, bottom tower"})
step(P2, FSR, "② Raining Swords: tower", "② Raining Swords: the towers",
     "② Raining Swords: tower ฝั่งละ 4: เข้า tower ของตัวเอง\nซ้าย (บนลงล่าง): MT > D1 > H1 > D3\nขวา: ST > D2 > H2 > D4",
     "② Raining Swords: four towers a side: into yours\nLeft (top to bottom): MT > D1 > H1 > D3\nRight: ST > D2 > H2 > D4",
     strict=True, pic=93, scene=S.raining_swords(), says=TOW[0], says_en=TOW[1])
CL = "Chain Lightning"
step(P2, CL, "① ลูกศรจากบอส 3 เส้น", "① Three arrows from the boss",
     "① ลูกศรจากบอสเชื่อม tower 3 อันฝั่งหนึ่ง: อันที่เหลือ safe\nคน 4 คนฝั่งนั้น จำว่าเชื่อมอันไหนบ้าง",
     "① Arrows from the boss link three towers on one side: the fourth is safe\nThe four on that side remember which were linked",
     strict=False, pic=94, scene=S.chain(1),
     refs=[FB("chain-lightning", 700, "Chain Lightning: สายฟ้าจากบอสไปดาบ ระเบิดวงม่วงตามดาบที่โดนเชื่อม",
              "Chain Lightning: lightning from the boss to the swords; purple blasts where it links")])
step(P2, CL, "② ลูกศรข้ามไปอีกฝั่ง", "② Arrows across",
     "② จาก tower ที่โดนเชื่อม มีลูกศรต่อไปอีกฝั่ง\nฝั่งละ 4 รวม 8 ครั้ง\nจำที่ safe 4 ครั้งของฝั่งตัวเอง",
     "② From the linked towers, arrows go on to the other side\nFour a side, eight in all\nRemember your side's four safe spots",
     strict=False, pic=95, scene=S.chain(2))
step(P2, CL, "③ วงกลมจาก tower ที่เชื่อมก่อน", "③ Circles from the first linked",
     "③ วงกลมออกจาก tower ที่เชื่อมก่อน\nแนวนอนของ tower ที่ไม่ได้เชื่อม: safe",
     "③ Circles go off from the first linked tower\nThe row of the tower not linked is safe",
     strict=False, pic=96, scene=S.chain(3))
step(P2, CL, "④ สลับซ้ายขวาตามลำดับ", "④ Left and right in turn",
     "④ ต่อด้วยอีกฝั่ง ตามลำดับลูกศร สลับซ้ายขวา รวม 8 ครั้ง\ntower เดิมไม่ safe ซ้ำ 2 ครั้ง\nที่ safe แคบ: อย่ายืนชิดดาบข้างๆ",
     "④ Then the other side in arrow order, left and right in turn, eight in all\nThe same tower is never safe twice\nThe safe spot is narrow: keep off the next sword's circle",
     strict=False, pic=97, scene=S.chain(4))

SR = "Ion Cluster + Sunrise Sabbath"
step(P2, SR, "① debuff สั้นล่อ / ยาวเข้า tower", "① Short debuff baits / long takes towers",
     "① Ion Cluster: ทุกคนได้ debuff\nเวลาสั้น: ล่อลำแสงก่อน\nเวลายาว: เข้า tower ก่อน\nจากนั้นสลับกัน",
     "① Ion Cluster: everybody gets a debuff\nShort: bait the beams first\nLong: take the towers first\nThen swap",
     strict=False, pic=98, scene=S.sunrise(1))
step(P2, SR, "② ร่างแยก 6 ตัว: ดูตัวที่เอียง", "② Six replicas: see which lean",
     "② ร่างแยก 6 ตัวโผล่\nร่างแยกซ้ายขวา 2 ตัว (มีปีก) เอียงตัวไปทางที่จะวาง tower: ดูไว้",
     "② Six replicas appear\nThe two at left and right (winged) lean towards where they put the towers: note it",
     strict=False, pic=99, scene=S.sunrise(2),
     refs=[FB("sunrise-lean", 785, "Sunrise Sabbath: ร่างแยกมีปีกซ้ายขวา หันไปทางไหน tower ลงทางนั้น",
              "Sunrise Sabbath: the winged replicas left and right face where the towers go")])
step(P2, SR, "③ ไปที่ของตัวเอง", "③ To your spot",
     "③ ร่างแยก 4 ตัวตั้งท่ายิงลำแสง: ไปที่ของตัวเองตาม macro", "③ Four replicas aim beams: go to your macro spot",
     strict=False, pic=100, scene=S.sunrise(3))
step(P2, SR, "④ ล่อลำแสง / เข้า tower", "④ Bait the beams / take the towers",
     "④ debuff สั้น: ล่อลำแสงไปทางที่ไม่มี tower\ndebuff ยาว: เข้า tower ของตัวเอง\n\n"
     "ล่อลำแสง: TH จาก 11 นาฬิกาไล่ทวนเข็ม / DPS จาก 12 นาฬิกาไล่ตามเข็ม\ntower: TH ใต้ / ตะวันตก / DPS เหนือ / ตะวันออก",
     "④ Short debuff: bait the beams away from the towers\nLong debuff: take your tower\n\n"
     "Beams: tanks and healers from 11 o'clock going counter-clockwise / DPS from 12 going clockwise\nTowers: tanks and healers south / west / DPS north / east",
     strict=False, pic=101, scene=S.sunrise(4),
     refs=[FB("sunrise-beams", 896, "Sunrise Sabbath: ร่างแยกถือปืนยิงลำแสงไปที่คนที่ใกล้ที่สุด",
              "Sunrise Sabbath: the gun replicas fire at the nearest player")])
step(P2, SR, "⑤ Wicked Special", "⑤ Wicked Special",
     "⑤ ล่อลำแสง / tower เสร็จ บอสร่าย Wicked Special ทันที: ไปด้านนอก หรือด้านใน",
     "⑤ Beams and towers done, the boss casts Wicked Special at once: go out or in",
     strict=False, pic=102, scene=S.sunrise(5))
step(P2, SR, "⑥ สลับ: debuff ยาวล่อ / สั้นเข้า tower", "⑥ Swap: long baits / short takes towers",
     "⑥ ร่างแยกหันไปทางที่จะวาง tower ตามที่ดูไว้ใน ②\ndebuff ยาว: ล่อลำแสงไปทางที่ไม่มี tower\ndebuff สั้น: เข้า tower",
     "⑥ The replicas face where the towers go, as seen in ②\nLong debuff: bait the beams away from the towers\nShort debuff: take the towers",
     strict=False, pic=103, scene=S.sunrise(6))
step(P2, SR, "หน้าที่ตาม role", "Who does what",
     "ล่อลำแสง:\nTH จาก 11 นาฬิกาไล่ทวนเข็ม\nDPS จาก 12 นาฬิกาไล่ตามเข็ม\n\ntower:\nTH ใต้ / ตะวันตก\nDPS เหนือ / ตะวันออก\n\n"
     "ลำแสงกว้างมาก: ยืนล่อตามจุดในภาพ จะไม่โดนคนอื่น",
     "Beams:\nTanks and healers from 11 o'clock, counter-clockwise\nDPS from 12 o'clock, clockwise\n\nTowers:\nTanks and healers south / west\nDPS north / east\n\n"
     "The beams are very wide: bait from the spots shown and nobody else is hit",
     strict=False,
     says={**{k: "ล่อลำแสง: จาก 11 นาฬิกาไล่ทวนเข็ม\ntower: ใต้ / ตะวันตก" for k in TH}, **{k: "ล่อลำแสง: จาก 12 นาฬิกาไล่ตามเข็ม\ntower: เหนือ / ตะวันออก" for k in DPS}},
     says_en={**{k: "Beams: from 11 o'clock, counter-clockwise\nTowers: south / west" for k in TH}, **{k: "Beams: from 12 o'clock, clockwise\nTowers: north / east" for k in DPS}})

SQ = "Sword Quiver"
SQP = ({"MT": "คู่กับ D1", "D1": "คู่กับ MT", "ST": "คู่กับ D2", "D2": "คู่กับ ST", "H1": "คู่กับ D3", "D3": "คู่กับ H1", "H2": "คู่กับ D4", "D4": "คู่กับ H2"},
       {"MT": "With D1", "D1": "With MT", "ST": "With D2", "D2": "With ST", "H1": "With D3", "D3": "With H1", "H2": "With D4", "D4": "With H2"})
step(P2, SQ, "① safe ตะวันตก / ตะวันออก / ใต้ 2", "① Safe west / east / two south",
     "Sword Quiver: ฟันลาน 4 ครั้ง (raid-wide) ทิ้งรอยเตือน\nจากรอยเตือนออกเป็นเส้นตรงใหญ่ พร้อม stack 2 คน\nมีที่ safe 4 ที่: แบ่ง 2:2:2:2\n\n"
     "คู่: MT·D1 / ST·D2 / H1·D3 / H2·D4\n\n① แบบที่ 1: กลุ่ม MT ตะวันตก / กลุ่ม ST ตะวันออก / H1·D3 / H2·D4 ใต้",
     "Sword Quiver: four slashes over the arena (raid-wide) leave telegraphs\nBig lines come out of them, with two-player stacks\nFour safe spots: split 2:2:2:2\n\n"
     "Pairs: MT·D1 / ST·D2 / H1·D3 / H2·D4\n\n① Pattern 1: MT's pair west / ST's east / H1·D3 / H2·D4 south",
     strict=True, pic=105, scene=S.quiver(1), says=SQP[0], says_en=SQP[1],
     refs=[FB("sword-quiver", 1130, "Sword Quiver: เส้นฟันเฉียง / ตรง แล้วฟันแนวนอน ไปที่ safe 4 ที่ stack คู่",
              "Sword Quiver: diagonal / straight slashes, then across; four safe spots, pairs")])
step(P2, SQ, "② safe เหนือ 2 / ใต้ 2", "② Safe two north / two south",
     "② แบบที่ 2: MT·D1 / ST·D2 เหนือ / H1·D3 / H2·D4 ใต้", "② Pattern 2: MT·D1 / ST·D2 north / H1·D3 / H2·D4 south",
     strict=True, pic=106, scene=S.quiver(2), says=SQP[0], says_en=SQP[1])
step(P2, SQ, "③ safe เหนือ 2 / ตะวันตก / ตะวันออก", "③ Safe two north / west / east",
     "③ แบบที่ 3: MT·D1 / ST·D2 เหนือ / H1·D3 ตะวันตก / H2·D4 ตะวันออก\n\n"
     "Sword Quiver 3 ครั้ง แล้วบอสใช้ Wicked Thunder: หมดเวลา (enrage)",
     "③ Pattern 3: MT·D1 / ST·D2 north / H1·D3 west / H2·D4 east\n\n"
     "Three Sword Quivers, then the boss uses Wicked Thunder: the enrage",
     strict=True, pic=107, scene=S.quiver(3), says=SQP[0], says_en=SQP[1])

# ------------------------------------------------------------------ guide
# NOTE is held under 1000 characters (the guides table's check), in both languages.
NOTE = ('แผนตาม game8 (2 หน้า) / macro ตามวิดีโอ Nukemaru\n'
        'Marker: ABCD บนกากบาท / 1234 กลางช่องใน (ดูขั้นแรก)\n'
        '\n'
        'Electrifying Witch Hunt (spread แนวตั้ง):\n'
        '1) D3 / D4\n'
        '2) MT / ST\n'
        '3) D1 / D2\n'
        '4) H1 / H2\n'
        '\n'
        'Widening / Narrowing Witch Hunt (DN):\n'
        'เหนือ: D3 / MT / D4\n'
        'กลาง: D1 / D2\n'
        'ใต้: H1 / ST / H2\n'
        '\n'
        'Electrope Edge 1: MT ใต้เท้าบอส / ST กลางที่ safe\n'
        'คู่: MT·D1 / H1·D3 ซ้าย / ST·D2 / H2·D4 ขวา\n'
        '\n'
        'Electrope Edge 2 (spread พื้นฐาน):\n'
        'เหนือ: D3 / MT / D4\n'
        'กลาง: H1 / H2\n'
        'ใต้: D1 / ST / D2\n'
        'Lightning Cage: TH ตะวันตก / DPS ตะวันออก\n'
        '\n'
        'Electron Stream: TH ด้านนอก / DPS ด้านใน\n'
        'Electrope Transplant (ตามทิศบอส): MT·D3 / ST·D4 / D1·H1 / D2·H2\n'
        'Wicked Blaze: MT D1 H1 D3 ตะวันตก / ST D2 H2 D4 ตะวันออก\n'
        'Mustard Bomb รับ debuff: MT ← D1 > D3 > H1 / ST ← D2 > D4 > H2\n'
        'Midnight Sabbath (เหนือ ตามเข็ม): MT > D2 > ST > D4 > H2 > D3 > H1 > D1\n'
        'Raining Swords (บนลงล่าง): ซ้าย MT > D1 > H1 > D3 / ขวา ST > D2 > H2 > D4\n'
        'Sunrise Sabbath: tower TH ใต้ / ตะวันตก, DPS เหนือ / ตะวันออก\n'
        'Sword Quiver: MT·D1 / ST·D2 / H1·D3 / H2·D4')
NOTE_EN = ("Plan: game8 (2 pages); macro: Nukemaru's videos\n"
        'Waymarks: ABCD on the cross / 1234 mid inner tiles (step 1)\n'
        '\n'
        'Electrifying Witch Hunt (vertical spread):\n'
        '1) D3 / D4\n'
        '2) MT / ST\n'
        '3) D1 / D2\n'
        '4) H1 / H2\n'
        '\n'
        'Widening / Narrowing Witch Hunt (DN):\n'
        'North: D3 / MT / D4\n'
        'Middle: D1 / D2\n'
        'South: H1 / ST / H2\n'
        '\n'
        "Electrope Edge 1: MT at the boss's feet / ST mid safe part\n"
        'Pairs: MT·D1 / H1·D3 left / ST·D2 / H2·D4 right\n'
        '\n'
        'Electrope Edge 2 (basic spread):\n'
        'North: D3 / MT / D4\n'
        'Middle: H1 / H2\n'
        'South: D1 / ST / D2\n'
        'Lightning Cage: TH west / DPS east\n'
        '\n'
        'Electron Stream: TH outer / DPS inner\n'
        "Electrope Transplant (boss's facing): MT·D3 / ST·D4 / D1·H1 / D2·H2\n"
        'Wicked Blaze: MT D1 H1 D3 west / ST D2 H2 D4 east\n'
        'Mustard Bomb takers: MT ← D1 > D3 > H1 / ST ← D2 > D4 > H2\n'
        'Midnight Sabbath (N, clockwise): MT > D2 > ST > D4 > H2 > D3 > H1 > D1\n'
        'Raining Swords (top down): left MT > D1 > H1 > D3 / right ST > D2 > H2 > D4\n'
        'Sunrise Sabbath towers: TH south / west, DPS north / east\n'
        'Sword Quiver: MT·D1 / ST·D2 / H1·D3 / H2·D4')

WEAPONS = [  # (weapon, job, icon)
    ("Sword", "PLD", "030000/030677"), ("Kite Shield", "PLD", "030000/030266"), ("Jamadhars", "MNK", "030000/030842"),
    ("Labrys", "WAR", "031000/031251"), ("Spear", "DRG", "031000/031653"), ("Longbow", "BRD", "032000/032041"),
    ("Cane", "WHM", "032000/032471"), ("Rod", "BLM", "032000/032886"), ("Index", "SMN", "037000/037804"),
    ("Codex", "SCH", "037000/037805"), ("Knives", "NIN", "033000/033627"), ("Greatsword", "DRK", "034000/034007"),
    ("Musketoon", "MCH", "034000/034500"), ("Astrometer", "AST", "034000/034998"), ("Samurai Blade", "SAM", "036000/036554"),
    ("Foil", "RDM", "036000/036854"), ("Gunblade", "GNB", "036000/036097"), ("Tathlums", "DNC", "036000/036295"),
    ("War Scythe", "RPR", "037000/037264"), ("Milpreves", "SGE", "037000/037062"), ("Twinfangs", "VPR", "037000/037409"),
    ("Round Brush", "PCT", "037000/037612"),
]
pieces = [{"name": f"Dark Horse Champion's {w}", "job": job, "icon_src": ICON(f"ui/icon/{i}_hr1.tex")} for w, job, i in WEAPONS]
HHIHWI = {"map": {"map": "x6t1/00", "size": 180, "x": 8.7, "y": 13.4, "label": "Hhihwi"},
          "say": "จุดแลก: Hhihwi ใน Solution Nine (X: 8.7 Y: 13.4)", "say_en": "Where to exchange: Hhihwi in Solution Nine (X: 8.7 Y: 13.4)"}
rewards = [
    {"kind": "token", "name": "AAC Illustrated: LHW Edition IV", "icon_src": ICON("ui/icon/026000/026460_hr1.tex"),
     "say": "ได้ 1 เล่มเมื่อเคลียร์ (การันตี)\n\nแลกที่ Hhihwi ใน Solution Nine (X: 8.7 Y: 13.4)\n"
            "อาวุธ Dark Horse Champion's IL735: 8 เล่ม ต่อชิ้น (PLD: ดาบกับโล่ 8 เล่ม)\n"
            "แลกเป็น AAC Illustrated: LHW Edition I / II / III ได้ 1 ต่อ 1",
     "say_en": "Every clear gives 1 (guaranteed)\n\nExchange them with Hhihwi in Solution Nine (X: 8.7 Y: 13.4)\n"
               "A Dark Horse Champion's weapon, IL735: 8 each (PLD: sword and shield for 8)\n"
               "One can be traded for one AAC Illustrated: LHW Edition I / II / III",
     "pics": [HHIHWI]},
    {"kind": "other", "name": "Dark Horse Champion's Weapon Coffer (IL 735)", "ilvl": 735,
     "icon_src": ICON("ui/icon/026000/026557_hr1.tex"),
     "say": "หีบมีกล่องอาวุธ 1 กล่อง (ทอยของ): เปิดแล้วได้อาวุธของอาชีพตัวเอง IL735\n"
            "หีบยังมีอาวุธของอาชีพใดอาชีพหนึ่ง (สุ่ม) ด้วย\n"
            "หรือแลกด้วย AAC Illustrated: LHW Edition IV 8 เล่ม ต่อชิ้น\nแตะไอคอนเพื่อดูชื่ออาวุธ",
     "say_en": "The chest holds one weapon coffer (rolled for): opening it gives your job's IL735 weapon\n"
               "It also holds one job's weapon (random)\n"
               "Or exchange 8 AAC Illustrated: LHW Edition IV per weapon\nTap an icon for the weapon's name",
     "pieces": pieces},
    {"kind": "mount", "name": "Monowheel S1", "icon_src": ICON("ui/icon/004000/004287_hr1.tex"),
     "say": "ของ rare ดรอปจากหีบ (ไอเทม Monowheel S1 Identification Key)",
     "say_en": "A rare drop from the chest (the Monowheel S1 Identification Key item)",
     "pics": [{"src": ICON("ui/icon/068000/068287_hr1.tex"), "say": "หน้าตา Monowheel S1 (ภาพจาก Mount Guide ในเกม)",
               "say_en": "The Monowheel S1, as the in-game Mount Guide shows it"}]},
    {"kind": "minion", "name": "Black Kitten", "icon_src": ICON("ui/icon/059000/059924_hr1.tex"),
     "say": "ของ rare ดรอปจากหีบ", "say_en": "A rare drop from the chest"},
    {"kind": "orchestrion", "name": "A Risky Bet Orchestrion Roll", "icon_src": ICON("ui/icon/025000/025945_hr1.tex"),
     "say": "orchestrion roll ดรอปจากหีบรางวัล", "say_en": "An orchestrion roll from the treasure"},
]

guide = {
    "slug": "m4s", "short": "M4S", "sort": 4,
    "name": "Wicked Thunder · AAC Light-heavyweight M4 (Savage)",
    "category": "savage", "expansion": "Dawntrail", "patch": "7.05",
    "source_name": "game8", "source_url": "https://game8.jp/ff14/631136",
    "content_key": "leg:992",
    "note": NOTE, "en": {"note": NOTE_EN},
    "req": {"level": 100, "ilvl": 710, "party": 8, "minutes": 120,
            "unlock": "ปลดล็อก AAC Light-heavyweight (normal) ก่อน: เควสต์ A New Challenger Appears จาก stylish stranger ใน Solution Nine (X: 19.1 Y: 18.8)\n"
                      "เคลียร์ AAC Light-heavyweight (normal) ให้ครบ: เควสต์สุดท้าย The Neoteric Witch\n"
                      "แล้วคุยกับ Gabbro ที่ Solution Nine — Recreation Zone (X: 22.3 Y: 17.1) ใกล้ aethernet True Vue\n"
                      "M4S เข้าได้หลังเคลียร์ AAC Light-heavyweight M3 (Savage)",
            "unlock_en": "Unlock AAC Light-heavyweight (normal) first: the quest A New Challenger Appears from the stylish stranger in Solution Nine (X: 19.1 Y: 18.8)\n"
                         "Finish AAC Light-heavyweight (normal): the last quest is The Neoteric Witch\n"
                         "then talk to Gabbro in Solution Nine — Recreation Zone (X: 22.3 Y: 17.1), near the True Vue aethernet shard\n"
                         "M4S opens once AAC Light-heavyweight M3 (Savage) is cleared",
            "unlock_pics": [{"map": {"map": "x6t1/00", "size": 180, "x": 19.1, "y": 18.8, "label": "stylish stranger"},
                             "say": "Solution Nine (X: 19.1 Y: 18.8) — stylish stranger", "say_en": "Solution Nine (X: 19.1 Y: 18.8) — stylish stranger"},
                            {"map": {"map": "x6t1/00", "size": 180, "x": 22.3, "y": 17.1, "label": "Gabbro"},
                             "say": "Solution Nine (X: 22.3 Y: 17.1) — Gabbro", "say_en": "Solution Nine (X: 22.3 Y: 17.1) — Gabbro"}]},
    "macro_en": MACRO_EN, "macro_ja": MACRO_JA,
    "xref_name": "xivjpraids.com", "xref_url": "https://xivjpraids.com/7.0_dawntrail/savage_raids/m4s/",
}

defaults = {"frame": [1, 1], "bg": "#5b5c60", "arena": dict(S.ARENA), "waymarks": dict(S.WAYMARKS),
            "iconSize": 5.4, "markSize": 5.0, "bossSize": 7.5, "ring": 5.0}

data = {"guide": guide, "defaults": defaults, "steps": steps, "rewards": rewards}
json.dump(data, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("steps", len(steps), "scenes", sum(1 for s in steps if s["scene"]), "refs", sum(len(s.get("refs", [])) for s in steps))
