"""Builds scripts/guides/data/m5s.json (M5S, Dancing Green: game8's plan, Nukemaru's video for the footage).
usage (from the worktree root): python -I scripts/guides/builders/m5s/m5s/tools/gen.py"""
import sys, json, os, re, html
sys.stdout.reconfigure(encoding="utf-8")
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import scenes as S

WORK = r"scripts/guides/.work/m5s"
OUT = r"scripts/guides/data/m5s.json"
FRAMES = r"scripts/guides/data/frames/m5s"
URLS = [l.strip() for l in open(WORK + "/imgs.txt", encoding="utf-8") if l.strip()]
G8 = lambda k: URLS[k - 1]          # game8 picture k = dl/img/kk
ICON = lambda p: f"https://v2.xivapi.com/api/asset?path={p}&format=png"
NUKE = "s5CACs9ey9o"                # Nukemaru: M5S Guide - AAC Cruiserweight M1 (Savage)
MISSING = []


def F(name, t, say, say_en):
    """A footage picture from Nukemaru's video (left out, and listed, while its file is not made yet)."""
    if not os.path.exists(f"{FRAMES}/{name}.webp"):
        MISSING.append(name)
        return None
    return (f"frames/m5s/{name}.webp", say, say_en, "Nukemaru", f"https://youtu.be/{NUKE}?t={t}")


# xivjpraids' macro blocks (English first, then Japanese)
_x = open(WORK + "/dl/xjr-m5s.html", encoding="utf-8").read()
PRES = [html.unescape(re.sub(r"<[^>]+>", "", p)) for p in re.findall(r"<pre[^>]*>(.*?)</pre>", _x, re.S)]
MACRO_EN, MACRO_JA = PRES[0].rstrip("\n"), PRES[1].rstrip("\n")

steps = []


def step(phase, mech, name, name_en, note, note_en, strict=False, pic=None, scene=None, says=None, says_en=None, refs=None, mech_en=None):
    refs = [r for r in (refs or []) if r]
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


def pairs_says(pairs, th="คู่กับ {o}", en="With {o}", extra=None):
    a, b = {}, {}
    for x, y in pairs:
        for k, o in ((x, y), (y, x)):
            a[k] = th.format(o=o) + (extra[0].get(k, "") if extra else "")
            b[k] = en.format(o=o) + (extra[1].get(k, "") if extra else "")
    return a, b


# ------------------------------------------------------------------ setup
step(P0, "Waymarks", "Marker", "Waymarks",
     "Marker ตามภาพของ game8 (preset เดียวกับ xivjpraids):\nA เหนือ\nB ตะวันออก\nC ใต้\nD ตะวันตก\n"
     "1 ตะวันออกเฉียงเหนือ\n2 ตะวันออกเฉียงใต้\n3 ตะวันตกเฉียงใต้\n4 ตะวันตกเฉียงเหนือ\n\n"
     "ABCD วางบนเส้นช่องพื้น ห่างกลางลาน 3 ช่อง\n1234 วางกลางช่องที่ 2 จากกลางลาน ตามแนวทแยง",
     "Waymarks as game8 draws them (the same preset as xivjpraids'):\nA north\nB east\nC south\nD west\n"
     "1 north-east\n2 south-east\n3 south-west\n4 north-west\n\n"
     "ABCD go on the tile lines, three tiles out from the middle\n1234 go in the middle of the second tile out from the middle, on the diagonals",
     strict=False, pic=1, scene=S.waymarks())

# ------------------------------------------------------------------ first half
step(P1, "Deep Cut", "Tank buster รูปพัด", "Cone tank busters",
     "Deep Cut: Tank buster รูปพัด (cone) จากบอส\nไปที่ enmity อันดับ 1 และ 2\nติด debuff Bleeding (DoT)\n\n"
     "มาทันทีที่เริ่มสู้\nST: เปิด tank stance ไว้ ให้ได้ enmity อันดับ 2\nTank 2 คน: อย่าให้พัดทับกัน",
     "Deep Cut: cone tank busters from the boss\nat the first and second on enmity\nwith Bleeding (a DoT)\n\n"
     "Comes right at the start of the fight\nST: turn on tank stance to be second on enmity\nThe two tanks: keep the cones from overlapping",
     strict=False,
     says={"MT": "รับพัด 1 อัน อย่าให้ทับพัดของ ST", "ST": "เปิด tank stance ให้ได้ enmity อันดับ 2\nรับพัด 1 อัน อย่าให้ทับพัดของ MT"},
     says_en={"MT": "Take one cone, clear of ST's", "ST": "Tank stance on, to be second on enmity\nTake one cone, clear of MT's"},
     refs=[F("deep-cut", 45, "Deep Cut: เครื่องหมายแดงบนหัว Tank = พัดแรงจากบอส Tank 2 คนยืนแยกกัน", "Deep Cut: the red mark over a tank is a heavy cone from the boss; the two tanks stand apart")])

FIX_TH = {"H1": "เหนือบอส", "H2": "ใต้บอส", "MT": "ตะวันตกของบอส ด้านเหนือ", "ST": "ตะวันตกของบอส ด้านใต้",
          "D3": "ตะวันออกของบอส ด้านเหนือ (ที่เดียวกับ D4)", "D4": "ตะวันออกของบอส ด้านเหนือ (ที่เดียวกับ D3)",
          "D1": "ตะวันออกของบอส ด้านใต้ (ที่เดียวกับ D2)", "D2": "ตะวันออกของบอส ด้านใต้ (ที่เดียวกับ D1)"}
FIX_EN = {"H1": "North of the boss", "H2": "South of the boss", "MT": "West of the boss, the north side", "ST": "West of the boss, the south side",
          "D3": "East of the boss, the north side (with D4)", "D4": "East of the boss, the north side (with D3)",
          "D1": "East of the boss, the south side (with D2)", "D2": "East of the boss, the south side (with D1)"}
step(P1, "Flip to A-side / Flip to B-side", "จุดยืนประจำ (ยืนที่เดิม)", "The fixed spots",
     "Flip to A-side / Flip to B-side: บอสร่าย A หรือ B แบบสุ่ม\nใช้ทีหลังตอน X-snap Twist & Drop the Needle\n\n"
     "ปกติ A กับ B ยืนต่างกัน:\nA: spread แยกตาม role\nB: แบ่ง 4:4 กลุ่ม MT / กลุ่ม ST\n\n"
     "game8 ใช้แบบยืนที่เดิม: ยืนตามภาพนี้ทั้ง A และ B\nเหนือ: H1\nตะวันตก: MT (บน) / ST (ล่าง)\n"
     "ตะวันออก: Range D3·D4 (บน) / Melee D1·D2 (ล่าง)\nใต้: H2\n\nFlip A / B มาบ่อยตลอดไฟต์: จำจุดนี้ไว้",
     "Flip to A-side / Flip to B-side: the boss casts A or B at random\nIt is played later, in X-snap Twist & Drop the Needle\n\n"
     "Normally A and B are played differently:\nA: spread by role\nB: 4:4, MT's group / ST's group\n\n"
     "game8 uses fixed spots: stand as drawn for both A and B\nNorth: H1\nWest: MT (upper) / ST (lower)\n"
     "East: Range D3·D4 (upper) / Melee D1·D2 (lower)\nSouth: H2\n\nFlip A / B comes often all fight: learn these spots",
     strict=True, pic=2, scene=S.jingle_fixed(), says=FIX_TH, says_en=FIX_EN)

SNAP = "2-snap Twist & Drop the Needle"
step(P1, SNAP, "① ไปฝั่งที่มือบอสไม่เรือง", "① Go to the side of the unlit hand",
     "2-snap / 3-snap / 4-snap Twist & Drop the Needle:\nบอสฟันครึ่งลานฝั่งที่ยกมือ ตามจำนวนในชื่อ\n2-snap = 2 ครั้ง / 3-snap = 3 ครั้ง / 4-snap = 4 ครั้ง\n"
     "แล้วฟันอีกฝั่ง 1 ครั้ง\nสุดท้าย: เล่น A / B ที่ Flip ไว้\n\n"
     "① ยืนครึ่งลานฝั่งที่มือบอสไม่เรือง จนครบจำนวนครั้ง\nหลบใกล้จุดยืนประจำของ Flip A / B แล้วพลาดน้อยลง\n\nภาพนี้: มือฝั่งตะวันตกเรือง: ยืนฝั่งตะวันออก",
     "2-snap / 3-snap / 4-snap Twist & Drop the Needle:\nthe boss hits the half on the side of her raised hand, as many times as the name says\n2-snap = twice / 3-snap = 3 times / 4-snap = 4 times\n"
     "then the other half once\nLast: the A / B that was flipped is played\n\n"
     "① Stand in the half away from the lit hand until those hits are done\nDodging close to your fixed spot for Flip A / B means fewer mistakes\n\nHere: the west hand is lit: stand east",
     strict=True, pic=3, scene=S.snap("W", S.SNAP_E),
     refs=[F("snap", 88, "Twist & Drop the Needle: กล่องเสียงขาวออกฝั่งไหน ครึ่งลานฝั่งนั้นโดนก่อน", "Twist & Drop the Needle: the half where the white sound blocks come out is hit first")])
step(P1, SNAP, "② อีกฝั่ง 1 ครั้ง", "② The other half, once",
     "② แล้วบอสฟันอีกฝั่ง 1 ครั้งเสมอ: ข้ามไปครึ่งลานฝั่งตรงข้าม\n\nใครที่จุดยืนประจำอยู่ฝั่งที่โดน:\nรอชิดขอบที่ safe ไว้ จะได้เข้าที่ทันที",
     "② Then the boss always hits the other half once: cross to the opposite half\n\nWhoever's fixed spot is on the side that is hit:\nwait at the very edge of the safe half, to be in place at once",
     strict=True, pic=4, scene=S.snap("E", S.SNAP_W))
step(P1, SNAP, "③ A: Play A-side", "③ A: Play A-side",
     "③ สุดท้ายบอสเล่นที่ Flip ไว้\nภาพนี้: A (Play A-side)\nยืนที่จุดยืนประจำ",
     "③ Last, the boss plays what was flipped\nHere: A (Play A-side)\nStand in your fixed spot",
     strict=True, pic=5, scene=S.play_a(), says=FIX_TH, says_en=FIX_EN)
step(P1, SNAP, "③ B: Play B-side", "③ B: Play B-side",
     "ภาพนี้: B (Play B-side)\nยืนที่จุดยืนประจำเหมือนกัน",
     "Here: B (Play B-side)\nThe same fixed spots",
     strict=True, pic=6, scene=S.play_b(), says=FIX_TH, says_en=FIX_EN)

step(P1, "Celebrate Good Times", "raid-wide เวท", "A magic raid-wide",
     "Celebrate Good Times: raid-wide เวท (magic) แรง\nใช้ mitigate และ barrier\nรวมถึง mitigate เวทอย่าง Addle",
     "Celebrate Good Times: a heavy magic raid-wide\nUse mitigation and barriers\nincluding magic mitigation such as Addle",
     strict=False)

DI = "Disco Infernal"
step(P1, DI, "debuff Burn Baby Burn", "The Burn Baby Burn debuff",
     "Disco Infernal: ทุกคนติด debuff Burn Baby Burn\nเร็ว (23 วินาที) หรือ ช้า (31 วินาที)\nแยกตาม role: Tank + Healer แบบหนึ่ง / DPS อีกแบบ\n\n"
     "ตอน debuff หมด: เข้าไปยืนใน spotlight (โพสสำเร็จ = ไม่โดนดาเมจของ debuff)\n1 spotlight แก้ได้ 1 คน: ระวังเข้าซ้อนกัน\n"
     "คนที่ debuff ยังไม่หมด อยู่ใน spotlight เดียวกันได้ ไม่นับว่าพลาด\nห้ามแค่คนที่ต้องโพสตอน 0 วินาที 2 คนในที่เดียว",
     "Disco Infernal: everybody gets Burn Baby Burn\nshort (23 s) or long (31 s)\nby role: tanks + healers one, DPS the other\n\n"
     "When it runs out: stand in a spotlight (a pose there = no damage from the debuff)\nOne spotlight clears one player: do not crowd one\n"
     "Somebody whose debuff is not running out may share it; that is not a failure\nOnly two players posing at 0 s in one spotlight fail",
     strict=False,
     refs=[F("spotlights", 188, "Disco Infernal: spotlight = วงสว่างบนพื้น debuff หมดเวลาให้ยืนในวงคนเดียว", "Disco Infernal: the spotlights are the bright rings; when your debuff runs out stand in one, alone")])
step(P1, DI, "① ดูช่องแดงใต้เท้าบอส", "① Read the red tiles at the boss's feet",
     "ลำดับ (Outside In + Flip A):\n① ร่าย Disco Infernal แล้ว พื้นกลายเป็นตารางหมากรุก และทุกคนติด debuff\n"
     "ตอนนี้ดู 4 ช่องใต้เท้าบอส: ช่องไหนแดง\nใช้ตัดสินจุดแก้ debuff ทีหลัง (ขั้น ⑤)",
     "The order (Outside In + Flip A):\n① After Disco Infernal the floor turns into a checkerboard and everybody has the debuff\n"
     "Now read the four tiles at the boss's feet: which are red\nThey decide where you clear the debuff later (⑤)",
     strict=False, pic=8, scene=S.disco_read(),
     refs=[F("disco-floor", 180, "Disco Infernal: พื้นเป็นตารางหมากรุก ดูช่องแดง 4 ช่องรอบเท้าบอส", "Disco Infernal: the checkerboard; read the four tiles at the boss's feet")])
step(P1, DI, "② Funky Floor: ยืนช่องดำ", "② Funky Floor: stand on dark tiles",
     "② Funky Floor: ช่องแดงกลายเป็นพื้นดาเมจ\nแล้วสีแดงย้ายไปช่องอื่นแล้วระเบิด วนไปเรื่อยๆ\nยืนหลบบนช่องดำ",
     "② Funky Floor: the red tiles become damage\nthen the red moves to the other tiles and goes off, again and again\nDodge on the dark tiles",
     strict=False, pic=9, scene=S.disco_shift(), mech_en=DI)
step(P1, DI, "③ Outside In: โดนัทก่อน", "③ Outside In: the donut first",
     "③ Outside In: โดนัท (donut) ก่อน แล้ววงกลม\nครั้งแรก: หลบโดนัทที่ใต้เท้าบอส\nช่อง safe ไม่ได้อยู่ตามภาพเสมอไป",
     "③ Outside In: the donut first, then the circle\nFirst: dodge the donut at the boss's feet\nThe safe tiles are not always where the picture has them",
     strict=False, pic=10, scene=S.disco_donut())
step(P1, DI, "④ แล้ววงกลม: ออกห่าง", "④ Then the circle: get away",
     "④ หลบโดนัทแล้ว รีบออกห่าง หลบวงกลมใต้เท้าบอส\n\nInside Out: ลำดับกลับกัน (วงกลม > โดนัท)",
     "④ Once the donut is dodged, get away at once from the circle at the boss's feet\n\nInside Out: the other way round (circle > donut)",
     strict=False, pic=11, scene=S.disco_circle())
D1_TH = {"MT": "ฝั่งตะวันตก ช่องด้านใน กับ D1 (2 ช่องให้เลือก)", "D1": "ฝั่งตะวันตก ช่องด้านใน กับ MT (2 ช่องให้เลือก)",
         "H1": "ฝั่งตะวันตก ช่องด้านนอก กับ D3", "D3": "ฝั่งตะวันตก ช่องด้านนอก กับ H1",
         "ST": "ฝั่งตะวันออก ช่องด้านใน กับ D2 (2 ช่องให้เลือก)", "D2": "ฝั่งตะวันออก ช่องด้านใน กับ ST (2 ช่องให้เลือก)",
         "H2": "ฝั่งตะวันออก ช่องด้านนอก กับ D4", "D4": "ฝั่งตะวันออก ช่องด้านนอก กับ H2"}
D1_EN = {"MT": "West, the inner tile, with D1 (one of two)", "D1": "West, the inner tile, with MT (one of two)",
         "H1": "West, the outer tile, with D3", "D3": "West, the outer tile, with H1",
         "ST": "East, the inner tile, with D2 (one of two)", "D2": "East, the inner tile, with ST (one of two)",
         "H2": "East, the outer tile, with D4", "D4": "East, the outer tile, with H2"}
step(P1, DI, "⑤ แก้ debuff ใน spotlight", "⑤ Clear the debuff in a spotlight",
     "⑤ แก้ debuff ใน spotlight ที่ตรงกับช่องแดงใต้เท้าบอสที่ดูไว้ใน ①\nภาพนี้: ช่องแดงอยู่ตะวันออกเฉียงเหนือ / ตะวันตกเฉียงใต้ ของบอส\n\n"
     "กลุ่ม MT ตะวันตก: H1·D3 / MT·D1\nกลุ่ม ST ตะวันออก: ST·D2 / H2·D4\n"
     "ช่องด้านใน: MT·D1 / ST·D2\nช่องด้านนอก: H1·D3 / H2·D4\n\nคู่ละ 1 ช่อง: debuff หมดคนละเวลา (Tank + Healer กับ DPS)",
     "⑤ Clear the debuff in the spotlight that matches the red tiles you read at the boss's feet in ①\nHere: red to the north-east / south-west of the boss\n\n"
     "MT's group west: H1·D3 / MT·D1\nST's group east: ST·D2 / H2·D4\n"
     "Inner tiles: MT·D1 / ST·D2\nOuter tiles: H1·D3 / H2·D4\n\nOne tile a pair: the two debuffs run out at different times (tanks + healers and DPS)",
     strict=True, pic=12, scene=S.debuff_spots(1), says=D1_TH, says_en=D1_EN)
step(P1, DI, "⑥ X-snap Twist อีกครั้ง", "⑥ An X-snap Twist again",
     "⑥ บอสร่าย X-snap Twist & Drop the Needle: หลบครึ่งลานตามจำนวนครั้ง",
     "⑥ The boss casts an X-snap Twist & Drop the Needle: dodge the half as many times as it says",
     strict=False, pic=13, scene=S.disco_snap())
step(P1, DI, "⑦ อีกฝั่ง 1 ครั้ง", "⑦ The other half, once",
     "⑦ เหมือนครั้งแรก: อีกฝั่งโดน 1 ครั้ง\nตอนนี้ช่องแดงไม่มีดาเมจแล้ว",
     "⑦ As the first time: the other half is hit once\nBy now the red tiles do no damage",
     strict=True, pic=14, scene=S.snap("E", S.SNAP_W, lit=True))
step(P1, DI, "⑧ เล่น A / B ที่ยืนเดิม", "⑧ A / B from the fixed spots",
     "⑧ บอสร่าย Flip to A-side / B-side ไว้ตอน Inside Out\nแบบยืนที่เดิม: ยืนที่จุดยืนประจำ\nภาพนี้: B",
     "⑧ The boss flipped A or B during Inside Out\nFixed spots: stand in yours\nHere: B",
     strict=True, pic=15, scene=S.play_b(), says=FIX_TH, says_en=FIX_EN)

SIMPLE = ("Disco Infernal แบบง่าย:\nจุดแก้ debuff ขึ้นกับช่องแดง 4 ช่องใต้เท้าบอส ตอนพื้นเปลี่ยนเป็นตารางหมากรุก\n"
          "ดูช่องนั้นไว้ แล้วตอน debuff จะหมด วิ่งไปจุดของแบบนั้น\nแต่ละคู่เหลือ 2 ช่อง: spotlight เลื่อนไปช่องไหน ใช้ช่องนั้น\n\n")
SIMPLE_EN = ("Disco Infernal, the simple way:\nwhere you clear the debuff depends on the four tiles at the boss's feet when the floor turns into a checkerboard\n"
             "Read them, and when the debuff is about to run out, run to that pattern's spot\nEach pair has two tiles left: the one the spotlight moves to is it\n\n")
step(P1, DI, "แบบง่าย: แบบที่ 1 ดูพื้น", "Simple way: pattern 1, the floor",
     SIMPLE + "แบบที่ 1: ช่องแดงอยู่ตะวันออกเฉียงเหนือ / ตะวันตกเฉียงใต้ ของบอส",
     SIMPLE_EN + "Pattern 1: red to the north-east / south-west of the boss",
     strict=False, pic=16, scene=S.floor_read(True))
step(P1, DI, "แบบที่ 1: จุดแก้ debuff", "Pattern 1: the debuff spots",
     "แบบที่ 1:\nH1·D3: ด้านนอก ตะวันตกเฉียงใต้\nMT·D1: ตะวันตกเฉียงเหนือ ใกล้บอส (2 ช่อง)\nST·D2: ตะวันออกเฉียงใต้ ใกล้บอส (2 ช่อง)\nH2·D4: ด้านนอก ตะวันออกเฉียงเหนือ",
     "Pattern 1:\nH1·D3: out to the south-west\nMT·D1: north-west, near the boss (two tiles)\nST·D2: south-east, near the boss (two tiles)\nH2·D4: out to the north-east",
     strict=True, pic=17, scene=S.debuff_spots(1), says=D1_TH, says_en=D1_EN)
step(P1, DI, "แบบที่ 2 ดูพื้น", "Pattern 2, the floor",
     "แบบที่ 2: ช่องแดงอยู่ตะวันตกเฉียงเหนือ / ตะวันออกเฉียงใต้ ของบอส",
     "Pattern 2: red to the north-west / south-east of the boss",
     strict=False, pic=18, scene=S.floor_read(False))
step(P1, DI, "แบบที่ 2: จุดแก้ debuff", "Pattern 2: the debuff spots",
     "แบบที่ 2:\nH1·D3: ด้านนอก ตะวันตกเฉียงเหนือ\nMT·D1: ตะวันตกเฉียงใต้ ใกล้บอส (2 ช่อง)\nST·D2: ตะวันออกเฉียงเหนือ ใกล้บอส (2 ช่อง)\nH2·D4: ด้านนอก ตะวันออกเฉียงใต้",
     "Pattern 2:\nH1·D3: out to the north-west\nMT·D1: south-west, near the boss (two tiles)\nST·D2: north-east, near the boss (two tiles)\nH2·D4: out to the south-east",
     strict=True, pic=19, scene=S.debuff_spots(2), says=D1_TH, says_en=D1_EN)

step(P1, "Arcady Night Fever", "Tank + Healer เหนือ / DPS ใต้", "Tanks + healers north / DPS south",
     "Arcady Night Fever: เดินเข้าออกสลับกัน รับ AoE รูปพัด (cone) ของตัวเอง\nและหลบพัดที่ยังค้างอยู่ที่เดิม\n\n"
     "spread 8 ทิศ: Tank + Healer ด้านเหนือ / DPS ด้านใต้\nหลบวงกลมกับโดนัทจากบอสสลับกัน ตามวิดีโอ\n"
     "พัดลงสลับ DPS กับ Tank + Healer: แยกเหนือใต้แล้วไม่โดนพัดที่ค้าง\nH1 H2 D3 D4 อยู่ตรงรอยต่อ: ระวังเป็นพิเศษ\n\n"
     "macro (Arcady Night):\nMT / ST\nH1 / H2\nD3 / D4\nD1 / D2\n\n"
     "พัดลงแล้วติด debuff ของ mechanic ถัดไป (Wavelength α / β)\nจบแล้วดูแค่วินาทีของ debuff ตัวเอง",
     "Arcady Night Fever: step in and out by turns, take your own cone\nand stay out of the cones still left where they landed\n\n"
     "Spread in eight: tanks + healers north / DPS south\nDodge the boss's circle and donut by turns, as in the video\n"
     "The cones go to the DPS and to the tanks + healers by turns: split north and south and the cones left behind miss you\nH1 H2 D3 D4 are on the border: take extra care\n\n"
     "Macro (Arcady Night):\nMT / ST\nH1 / H2\nD3 / D4\nD1 / D2\n\n"
     "The cones bring the debuffs for the next mechanic (Wavelength α / β)\nAt the end just read your own seconds",
     strict=False,
     says={**{k: "อยู่ด้านเหนือ" for k in TH}, **{k: "อยู่ด้านใต้" for k in DPS}},
     says_en={**{k: "Stay north" for k in TH}, **{k: "Stay south" for k in DPS}},
     refs=[F("night-fever", 446, "Arcady Night Fever: วงกลม / โดนัทที่บอสสลับกัน ออก เข้า ออก เข้า", "Arcady Night Fever: circle and donut at the boss in turn: out, in, out, in")])

step(P1, "Let's Dance!", "Wavelength α / β: เรียงตามวินาที", "Wavelength α / β: line up by seconds",
     "Let's Dance! + Wavelength α / β + Let's Pose!:\nกบที่ขอบนอกด้านเหนือฟันครึ่งลาน 8 ครั้งติด ไล่จากซ้าย\nหลบไปฝั่งตรงข้ามกับท่าโพส\n\n"
     "พร้อมกันนั้นแก้ Wavelength α / β:\nเรียงแถวจากเหนือลงใต้ วินาทีน้อยอยู่เหนือสุด\nα กับ β ที่วินาทีเท่ากัน stack กันเป็นคู่\n\n"
     "วินาทีในภาพ: ตอนเริ่มร่าย Let's Dance!\n8 / 13 / 18 / 23\n\n"
     "แก้สำเร็จแล้วติด Magic Vulnerability Up: อย่าไปโดนระเบิดของคู่อื่น",
     "Let's Dance! + Wavelength α / β + Let's Pose!:\nthe frogs on the north rim hit half the room 8 times in a row, from the left\nDodge to the side opposite the pose\n\n"
     "Meanwhile, clear Wavelength α / β:\nline up north to south, the shortest timer furthest north\nThe α and β with the same seconds stack as a pair\n\n"
     "The seconds drawn are at the start of the Let's Dance! cast\n8 / 13 / 18 / 23\n\n"
     "A clear leaves Magic Vulnerability Up: keep out of the other pairs' blasts",
     strict=False, pic=21, scene=S.wavelength(),
     refs=[F("lets-dance", 484, "Let's Dance!: กบ 8 ตัวบนเวทีเหนือโพสทีละตัวจากซ้าย ไปฝั่งตรงข้ามมือกบ", "Let's Dance!: the eight frogs on the north stage pose one by one from the left; go opposite the raised hand")])

RW = "Ride the Waves"
W8 = {"MT": ("ตะวันตก", "west", 1), "D1": ("ตะวันตก", "west", 2), "H1": ("ตะวันตก", "west", 3), "D3": ("ตะวันตก", "west", 4),
      "ST": ("ตะวันออก", "east", 1), "D2": ("ตะวันออก", "east", 2), "H2": ("ตะวันออก", "east", 3), "D4": ("ตะวันออก", "east", 4)}
step(P1, RW, "① Eighth Beats มาก่อน: spread", "① Eighth Beats first: spread",
     "Ride the Waves: พื้นดาเมจเดินจากขอบเหนือลงใต้ทีละแถว\nเว้นไว้ 2 คอลัมน์ (คอลัมน์ safe)\n"
     "คลื่นแรก 4 แถววิ่งตรง แล้วตามด้วยคลื่นที่คอลัมน์ safe เลื่อนข้างไป 1 คอลัมน์\n\n"
     "ระหว่างนั้นรับ beat ในคอลัมน์ safe:\nQuarter Beats: วงกลม stack คู่\nEighth Beats: วงกลมคนเดียว\n\n"
     "① Eighth Beats มาก่อน\nกลุ่ม MT: คอลัมน์ safe ตะวันตก (MT D1 H1 D3)\nกลุ่ม ST: คอลัมน์ safe ตะวันออก (ST D2 H2 D4)",
     "Ride the Waves: damage tiles come down from the north rim, a row at a time\nTwo columns are left out (the safe columns)\n"
     "The first wave, 4 rows, comes straight; then a wave whose safe columns are shifted one column sideways\n\n"
     "Meanwhile take the beats in the safe columns:\nQuarter Beats: pair-stack circles\nEighth Beats: a circle each\n\n"
     "① Eighth Beats first\nMT's group: the west safe column (MT D1 H1 D3)\nST's group: the east safe column (ST D2 H2 D4)",
     strict=True, pic=22, scene=S.waves(8),
     says={k: f"คอลัมน์ safe {v[0]} ลำดับที่ {v[2]} จากเหนือ" for k, v in W8.items()},
     says_en={k: f"The {v[1]} safe column, number {v[2]} from the north" for k, v in W8.items()},
     refs=[F("waves", 606, "Ride the Waves: แถวส้มเดินลงมาจากขอบเหนือ ช่องฟ้า 2 แถว = safe", "Ride the Waves: the orange row comes down from the north; the two blue columns are safe")])
a, b = pairs_says([("MT", "D1"), ("ST", "D2"), ("H1", "D3"), ("H2", "D4")], "stack คู่กับ {o}", "Stack with {o}")
step(P1, RW, "② Quarter Beats: stack คู่", "② Quarter Beats: pair stacks",
     "② Quarter Beats: stack คู่ในคอลัมน์ safe\nMT·D1 / ST·D2 / H1·D3 / H2·D4\n"
     "ถ้าคลื่นที่คอลัมน์ safe เลื่อนข้างมาถึงตรงที่ยืน: ดูคอลัมน์ safe ให้ดี\n\n"
     "MT: อย่าลากบอสเข้าฝั่ง safe ของตัวเองมากไป ให้ Melee ทั้ง 2 ฝั่งตีถึง\nหรือถ้าฝั่ง ST ตีไม่ถึง: ST ใช้ Provoke ดึงบอสมา (ชั้นนี้ไม่มี mechanic สลับ Tank)\n\n"
     "ตอนพื้นดาเมจใกล้ผ่านไป บอสร่าย Outside In หรือ Inside Out\nอย่าเหยียบพื้นดาเมจที่ยังเหลือ",
     "② Quarter Beats: pair stacks in the safe columns\nMT·D1 / ST·D2 / H1·D3 / H2·D4\n"
     "Where the shifted wave reaches you: check the safe column carefully\n\n"
     "MT: do not pull the boss too far towards your own safe column, so Melee on both sides can hit\nOr, if ST's side cannot reach: ST takes the boss with Provoke (this floor has no tank swap)\n\n"
     "As the damage tiles pass, the boss casts Outside In or Inside Out\nDo not step on the damage tiles still left",
     strict=True, pic=23, scene=S.waves(4), says=a, says_en=b)

FT = "Frogtourage"
EW_TH = {"MT": "ตะวันตก แถวบน ด้านใน", "H1": "ตะวันตก แถวบน ด้านนอก", "D1": "ตะวันตก แถวล่าง ด้านใน", "D3": "ตะวันตก แถวล่าง ด้านนอก",
         "D2": "ตะวันออก แถวบน ด้านใน", "D4": "ตะวันออก แถวบน ด้านนอก", "ST": "ตะวันออก แถวล่าง ด้านใน", "H2": "ตะวันออก แถวล่าง ด้านนอก"}
EW_EN = {"MT": "West, upper row, inner", "H1": "West, upper row, outer", "D1": "West, lower row, inner", "D3": "West, lower row, outer",
         "D2": "East, upper row, inner", "D4": "East, upper row, outer", "ST": "East, lower row, inner", "H2": "East, lower row, outer"}
NS_TH = {"D3": "เหนือ แถวนอก ซ้าย", "H1": "เหนือ แถวนอก ขวา", "D1": "เหนือ แถวใน ซ้าย", "MT": "เหนือ แถวใน ขวา",
         "ST": "ใต้ แถวใน ซ้าย", "D2": "ใต้ แถวใน ขวา", "H2": "ใต้ แถวนอก ซ้าย", "D4": "ใต้ แถวนอก ขวา"}
NS_EN = {"D3": "North, outer row, left", "H1": "North, outer row, right", "D1": "North, inner row, left", "MT": "North, inner row, right",
         "ST": "South, inner row, left", "D2": "South, inner row, right", "H2": "South, outer row, left", "D4": "South, outer row, right"}
PAIR4 = {"MT": "D1", "D1": "MT", "H1": "D3", "D3": "H1", "ST": "D2", "D2": "ST", "H2": "D4", "D4": "H2"}
step(P1, FT, "① safe ตะวันออก / ตะวันตก", "① Safe east / west",
     "Frogtourage: เรียกกบ 4 ตัว กบไถลไปรอบพื้นที่ แล้วพื้นที่ที่โดนล้อมพัง ที่ safe แคบลง\n"
     "ที่ safe เป็นตะวันออก / ตะวันตก หรือ เหนือ / ใต้\nรับ Quarter Beats / Eighth Beats ในที่ safe\n\n"
     "กลุ่ม MT: เหนือ / ตะวันตก (marker A / D)\nกลุ่ม ST: ใต้ / ตะวันออก (marker B / C)\n\n"
     "① safe ตะวันออก / ตะวันตก\nภาพนี้: Eighth Beats (spread)\nQuarter Beats: stack กับคนข้างๆ\nคู่: MT·D1 / H1·D3 / ST·D2 / H2·D4",
     "Frogtourage: 4 frogs come out and slide round; what they enclose is crushed and the safe area shrinks\n"
     "The safe area is east / west, or north / south\nTake Quarter Beats / Eighth Beats in it\n\n"
     "MT's group: north / west (waymarks A / D)\nST's group: south / east (waymarks B / C)\n\n"
     "① Safe east / west\nHere: Eighth Beats (spread)\nQuarter Beats: stack with the player next to you\nPairs: MT·D1 / H1·D3 / ST·D2 / H2·D4",
     strict=True, pic=24, scene=S.frogs_ew(),
     says={k: v + f"\nQuarter Beats: stack กับ {PAIR4[k]}" for k, v in EW_TH.items()},
     says_en={k: v + f"\nQuarter Beats: stack with {PAIR4[k]}" for k, v in EW_EN.items()})
step(P1, FT, "② safe เหนือ / ใต้", "② Safe north / south",
     "② safe เหนือ / ใต้\nกลุ่ม MT เหนือ / กลุ่ม ST ใต้\nภาพนี้: Eighth Beats (spread)",
     "② Safe north / south\nMT's group north / ST's group south\nHere: Eighth Beats (spread)",
     strict=True, pic=25, scene=S.frogs_ns(),
     says={k: v + f"\nQuarter Beats: stack กับ {PAIR4[k]}" for k, v in NS_TH.items()},
     says_en={k: v + f"\nQuarter Beats: stack with {PAIR4[k]}" for k, v in NS_EN.items()})
step(P1, FT, "ดูว่า safe ทางไหน", "Which way is safe",
     "กบไถลไม่ล้อมเส้นกลางลาน: safe ตะวันออก / ตะวันตก\nกบไถลล้อมเส้นกลางลาน: safe เหนือ / ใต้\n\n"
     "ดูง่ายสุด: ดูกบตัวที่ไถลผ่านกลางลาน ว่าเลี้ยวไปทางไหน\nเลี้ยวเข้าล้อมกลางลาน: safe เหนือ / ใต้\nเลี้ยวออกไปล้อมด้านนอก: safe ตะวันออก / ตะวันตก",
     "The sliding frogs do not enclose the middle line: safe east / west\nThey enclose the middle line: safe north / south\n\n"
     "Easiest: watch which way the frog sliding through the middle turns\nIt turns to wrap the middle: safe north / south\nIt turns out to wrap the outside: safe east / west",
     strict=False,
     refs=[F("frog-turn", 685, "Frogtourage: กบไถล (สีฟ้า) ดูตัวที่ผ่านกลางลานว่าเลี้ยวไปทางไหน", "Frogtourage: the sliding frogs (blue); watch which way the one through the middle turns")])

D2M = "Disco Infernal + Back-up Dance"
step(P1, D2M, "① debuff สั้นเข้า spotlight / ยาวล่อพัดกบ", "① Short debuff to the spotlights / long baits the frogs",
     "Disco Infernal ครั้งที่ 2: เข้า spotlight เหมือนครั้งแรก\nรอบนี้มีกบโผล่รอบบอส เป็นรูป X หรือรูป +\nกบฟันพัด (Back-up Dance) ไปที่คนที่ใกล้\n"
     "spotlight มาอยู่รูป + หรือ X แบบเดียวกับกบ: เข้าตอนนั้น\n\n"
     "โดน Back-up Dance แล้วติด debuff Frogtourage Fan\nโดนซ้ำตอนยังมี debuff: ตาย\n\n"
     "① role ที่ debuff Burn Baby Burn สั้น: เข้า spotlight\nrole ที่ debuff ยาว: ล่อพัดของกบ\nภาพนี้: Tank + Healer เข้า spotlight / DPS ล่อพัด\n\n"
     "คู่ตาม macro: MT·D3 / H2·D4 / H1·D1 / ST·D2",
     "Disco Infernal, second time: the spotlights as before\nThis time frogs appear round the boss, in an X or a +\nThe frogs cone (Back-up Dance) the nearest players\n"
     "The spotlights come to the same + or X as the frogs: go in then\n\n"
     "Back-up Dance leaves Frogtourage Fan\nHit again while it lasts: death\n\n"
     "① The role with the short Burn Baby Burn: the spotlights\nThe role with the long one: bait the frogs' cones\nHere: tanks + healers in the spotlights / DPS bait\n\n"
     "The macro's pairs: MT·D3 / H2·D4 / H1·D1 / ST·D2",
     strict=True, pic=27, scene=S.disco2(1),
     refs=[F("backup-dance", 746, "Back-up Dance: กบรอบบอสฟันพัดไปที่คนใกล้สุด อย่าให้โดนคนใน spotlight", "Back-up Dance: the frogs round the boss cone the nearest player; keep it off whoever is in a spotlight")])
step(P1, D2M, "② สลับกัน", "② Swap",
     "② รอบที่ 2 สลับหน้าที่กัน\nคนที่ล่อพัดรอบแรก: เข้า spotlight\nคนที่อยู่ spotlight รอบแรก: ล่อพัดของกบ\nอย่าหันพัดไปโดนที่ spotlight\n\n"
     "ภาพนี้: DPS เข้า spotlight / Tank + Healer ล่อพัด",
     "② The second round swaps\nWho baited first: the spotlights\nWho was in a spotlight: bait the frogs' cones\nKeep the cones off the spotlights\n\n"
     "Here: DPS in the spotlights / tanks + healers bait",
     strict=True, pic=28, scene=S.disco2(2))

# ------------------------------------------------------------------ second half
step(P2, "Arcady Night Encore", "เหมือน Arcady Night Fever", "As Arcady Night Fever",
     "Ensemble Assemble + Arcady Night Encore:\nเหมือน Arcady Night Fever ครั้งแรก\n"
     "spread Tank + Healer ด้านเหนือ / DPS ด้านใต้\nหลบวงกลมกับโดนัทจากบอสสลับกัน และหลบพัด\nรอบนี้ไม่มี Wavelength α / β",
     "Ensemble Assemble + Arcady Night Encore:\nas the first Arcady Night Fever\n"
     "Spread with tanks + healers north / DPS south\nDodge the boss's circle and donut by turns, and the cones\nNo Wavelength α / β this time",
     strict=False,
     says={**{k: "อยู่ด้านเหนือ" for k in TH}, **{k: "อยู่ด้านใต้" for k in DPS}},
     says_en={**{k: "Stay north" for k in TH}, **{k: "Stay south" for k in DPS}})
step(P2, "Let's Dance! Remix", "หลบกบขอบนอกอย่างเดียว", "Just dodge the frogs on the rim",
     "Let's Dance! Remix + Let's Pose!:\nไม่มี Wavelength α / β: ดู AoE ของกบที่ขอบนอกแล้วหลบอย่างเดียว\n"
     "เพิ่มแบบที่ฟันครึ่งเหนือ / ครึ่งใต้ ด้วย\nและ AoE ออกเร็วกว่าครั้งแรก\nดูที่ safe ให้ไว แล้วย้ายเร็วๆ",
     "Let's Dance! Remix + Let's Pose!:\nno Wavelength α / β: just read the rim frogs' AoEs and dodge\n"
     "It adds the north half and the south half too\nand the AoEs go off faster than the first time\nRead the safe side quickly and move quickly",
     strict=False,
     refs=[F("remix", 814, "Let's Dance! Remix: มีครึ่งเหนือ / ใต้ด้วย และเร็วกว่ารอบแรก", "Let's Dance! Remix: north and south halves too, and faster than the first time")])

F2 = "Frogtourage + Do the Hustle"
step(P2, F2, "① กบ 2 ตัว: ดู effect", "① Two frogs: read the effects",
     "Frogtourage ครั้งที่ 2 ตามลำดับ:\nกบ 2 ตัวฟัน AoE รูปพัด × 2 รอบ\n> บอสฟันครึ่งลาน (Do the Hustle)\n"
     "> กบไถล + ล่อพัดกบ 2 รอบ\n> บอสครึ่งลาน + กบ 2 ตัว พร้อมกัน\nล่อพัดกบ: Tank + Healer ก่อน > DPS\n\n"
     "① เรียกกบ 2 ตัว ฟันครึ่งลาน: ดู effect แล้วหาที่ safe",
     "Frogtourage, second time, in order:\ntwo frogs' cone AoEs × 2\n> the boss hits half the room (Do the Hustle)\n"
     "> sliding frogs + two rounds of frog cone baits\n> the boss's half + two frogs at once\nFrog cone baits: tanks + healers first > DPS\n\n"
     "① Two frogs come out and hit half the room: read the effects to find the safe part",
     strict=False, pic=30, scene=S.frogs2(1),
     refs=[F("frogs-half", 846, "Frogtourage: กบโผล่ที่ขอบลานทีละ 2 ตัว ดู effect ที่ตัวกบหาครึ่งที่ว่าง", "Frogtourage: frogs appear on the rim two at a time; read their effects for the safe half")])
step(P2, F2, "② อีก 2 ตัว", "② Two more",
     "② เรียกกบอีก 2 ตัว: หลบแบบเดียวกัน", "② Two more frogs: dodge the same way",
     strict=False, pic=31, scene=S.frogs2(2))
step(P2, F2, "③ บอส Do the Hustle", "③ The boss: Do the Hustle",
     "③ บอสใช้ Do the Hustle ฟันครึ่งลาน: ดู effect แล้วหลบ",
     "③ The boss's Do the Hustle hits half the room: read the effect and dodge",
     strict=False, pic=32, scene=S.frogs2(3))
step(P2, F2, "④ กบไถล + ล่อพัด: ด้านนอกพังก่อน", "④ Sliding frogs + cone baits: the outside crushed first",
     "④ มีกบไถลแบบครั้งแรก และกบโผล่รูป X รอบบอส\nดูว่ากบไถลทำให้ส่วนไหนพัง หลบ\nแล้วล่อพัดกบ: Tank + Healer ก่อน\n"
     "spread และรับพัดตามทิศของลาน\n\nภาพนี้: ด้านนอกพังก่อน\nTank + Healer ล่อพัดทางตะวันตก / ตะวันออก\nDPS อยู่ใต้เท้าบอส",
     "④ Sliding frogs as the first time, and frogs in an X round the boss\nRead what the sliding frogs will crush and dodge it\nthen bait the frogs' cones: tanks + healers first\n"
     "Spread and take the cones by the arena's directions\n\nHere: the outside is crushed first\nTanks + healers bait west / east\nDPS at the boss's feet",
     strict=True, pic=33, scene=S.frogs2(4),
     says={"MT": "ล่อพัด: ตะวันตก ด้านเหนือ", "H1": "ล่อพัด: ตะวันตก ด้านใต้", "H2": "ล่อพัด: ตะวันออก ด้านเหนือ",
           "ST": "ล่อพัด: ตะวันออก ด้านใต้", **{k: "ใต้เท้าบอส (ไม่ล่อ)" for k in DPS}},
     says_en={"MT": "Bait: west, north side", "H1": "Bait: west, south side", "H2": "Bait: east, north side",
              "ST": "Bait: east, south side", **{k: "At the boss's feet (no bait)" for k in DPS}},
     refs=[F("moonwalk", 886, "กบไถลล้อมที่ไหน ที่นั่นพัง + กบรูป X รอบบอสฟันพัดไปที่คนใกล้สุด", "Where the sliding frogs enclose is crushed; the frogs in an X round the boss cone the nearest players")])
step(P2, F2, "⑤ ตรงกลางพัง: DPS ล่อ", "⑤ The middle crushed: DPS bait",
     "⑤ แบบที่ตรงกลางพัง\nคนที่ไม่ได้ล่อพัด: ไปรวมกันใกล้เท้าบอส จะได้ไม่ล่อพัดกบ\n\n"
     "ภาพนี้: เหลือแถบตะวันตก / ตะวันออก\nDPS ล่อพัดกบที่มุม: D3 ตะวันตกเฉียงเหนือ / D4 ตะวันออกเฉียงเหนือ / D1 ตะวันตกเฉียงใต้ / D2 ตะวันออกเฉียงใต้\n"
     "Tank + Healer อยู่แถบตะวันตก / ตะวันออก",
     "⑤ When the middle is crushed\nWhoever is not baiting: gather by the boss's feet so as not to bait a frog\n\n"
     "Here: the west and east strips are left\nDPS bait the frogs at the corners: D3 north-west / D4 north-east / D1 south-west / D2 south-east\n"
     "Tanks + healers in the west / east strips",
     strict=True, pic=34, scene=S.frogs2(5),
     says={"D3": "ล่อพัด: ตะวันตกเฉียงเหนือ", "D4": "ล่อพัด: ตะวันออกเฉียงเหนือ", "D1": "ล่อพัด: ตะวันตกเฉียงใต้", "D2": "ล่อพัด: ตะวันออกเฉียงใต้",
           "MT": "แถบตะวันตก (ไม่ล่อ)", "H1": "แถบตะวันตก (ไม่ล่อ)", "ST": "แถบตะวันออก (ไม่ล่อ)", "H2": "แถบตะวันออก (ไม่ล่อ)"},
     says_en={"D3": "Bait: north-west", "D4": "Bait: north-east", "D1": "Bait: south-west", "D2": "Bait: south-east",
              "MT": "West strip (no bait)", "H1": "West strip (no bait)", "ST": "East strip (no bait)", "H2": "East strip (no bait)"})
step(P2, F2, "⑥ บอส + กบ 2 ตัว พร้อมกัน", "⑥ The boss + two frogs at once",
     "⑥ สุดท้าย: บอสกับกบ 2 ตัวฟันครึ่งลานพร้อมกัน\nดู effect ของแต่ละตัว\n"
     "ไปที่ safe ของบอสก่อน แล้วค่อยดูครึ่งลานของกบ (effect บอกทางที่ฟัน)\n\nภาพนี้: เหลือแค่ช่วงเหนือ ค่อนไปทางตะวันออก",
     "⑥ Last: the boss and two frogs hit half the room at once\nRead each one's effect\n"
     "Go to the boss's safe half first, then read the frogs' halves (the effects show where they strike)\n\nHere: only a wedge north, towards the east, is left",
     strict=False, pic=35, scene=S.frogs2(6),
     refs=[F("hustle-frogs", 926, "Do the Hustle: แสงฟ้าข้างบอสฝั่งไหน ครึ่งลานฝั่งนั้นโดน ดูบอสก่อน แล้วดูกบ", "Do the Hustle: the half on the side of the blue glow by the boss is hit; read the boss first, then the frogs")])

FF = "Funky Floor"
a, b = pairs_says([("MT", "D3"), ("H2", "D4"), ("H1", "D1"), ("ST", "D2")], "stack คู่กับ {o}", "Stack with {o}",
                  ({"MT": " (ตะวันตกเฉียงเหนือ)", "D3": " (ตะวันตกเฉียงเหนือ)", "H2": " (ตะวันออกเฉียงเหนือ)", "D4": " (ตะวันออกเฉียงเหนือ)",
                    "H1": " (ตะวันตกเฉียงใต้)", "D1": " (ตะวันตกเฉียงใต้)", "ST": " (ตะวันออกเฉียงใต้)", "D2": " (ตะวันออกเฉียงใต้)"},
                   {"MT": " (north-west)", "D3": " (north-west)", "H2": " (north-east)", "D4": " (north-east)",
                    "H1": " (south-west)", "D1": " (south-west)", "ST": " (south-east)", "D2": " (south-east)"}))
step(P2, FF, "① หลบช่องแดง + beat ครั้งแรก", "① Dodge the red + the first beats",
     "Funky Floor ครั้งที่ 2: ช่องแดงเป็นพื้นดาเมจอีกครั้ง\nรอบนี้มี Quarter Beats / Eighth Beats แทรก\nไปอยู่ใกล้จุด spread ไว้ก่อน จะได้ stack คู่ง่าย\n\n"
     "① หลบช่องแดง พร้อมรับ beat ครั้งที่ 1\nภาพนี้: Quarter Beats (stack คู่)\nคู่ตาม macro: MT·D3 / H2·D4 / H1·D1 / ST·D2",
     "Funky Floor, second time: the red tiles do damage again\nThis time Quarter Beats / Eighth Beats come in between\nWait near your spread spot, to pair up easily\n\n"
     "① Dodge the red tiles and take the first beats\nHere: Quarter Beats (pair stacks)\nThe macro's pairs: MT·D3 / H2·D4 / H1·D1 / ST·D2",
     strict=True, pic=36, scene=S.field2(1), says=a, says_en=b,
     refs=[F("funky-floor-2", 952, "Funky Floor ครั้งที่ 2: ยืนบนช่องดำ หลบช่องแดง พร้อมรับ beat", "Funky Floor, second time: stand on the dark tiles, dodge the red, and take the beats")])
step(P2, FF, "② Outside In / Inside Out ครั้งที่ 1", "② Outside In / Inside Out, first hit",
     "② หลัง beat ครั้งแรก: Outside In หรือ Inside Out\nดูที่บอสร่ายให้ดี\n\nภาพนี้: Outside In: โดนัทก่อน: เข้าใต้เท้าบอส",
     "② After the first beats: Outside In or Inside Out\nRead the cast carefully\n\nHere: Outside In: the donut first: in at the boss's feet",
     strict=False, pic=37, scene=S.field2(2))
step(P2, FF, "③ ครั้งที่ 2", "③ The second hit",
     "③ ครั้งที่ 2 ของ Outside In / Inside Out\nภาพนี้: ② เป็นโดนัท ครั้งที่ 2 จึงเป็นวงกลม: ออกห่างบอส",
     "③ The second hit of Outside In / Inside Out\nHere: ② was the donut, so the second is the circle: get away from the boss",
     strict=False, pic=38, scene=S.field2(3))
step(P2, FF, "④ beat ครั้งที่ 2", "④ The second beats",
     "④ สุดท้าย beat ครั้งที่ 2: แบบที่ครั้งแรกยังไม่มา\nภาพนี้: Eighth Beats (spread)",
     "④ Last, the second beats: whichever did not come first\nHere: Eighth Beats (spread)",
     strict=False, pic=39, scene=S.field2(4))

step(P2, "Frogtourage Finale", "หมดเวลา (enrage)", "The enrage",
     "Frogtourage Finale แล้ว Hi-NRG Fever: หมดเวลา (enrage)\nจาก Frogtourage Finale จนร่าย Hi-NRG Fever เสร็จ ยังมีเวลาอยู่บ้าง\nใช้ทุกอย่างที่เหลือ ตีให้จบ",
     "Frogtourage Finale, then Hi-NRG Fever: the enrage\nThere is some time from Frogtourage Finale to the end of the Hi-NRG Fever cast\nUse everything you have left and finish him",
     strict=False)

# ------------------------------------------------------------------ guide
# NOTE is held under 1000 characters (the guides table's check), in both languages.
NOTE = ('แผนตาม game8 / macro ตามวิดีโอ Nukemaru\n'
        'Marker: ABCD บอกทิศ / 1234 ทแยง (ดูขั้นแรก)\n'
        '\n'
        'Flip A / B (ยืนที่เดิม):\n'
        'เหนือ: H1\n'
        'ตะวันตก: MT / ST\n'
        'ตะวันออก: D3·D4 / D1·D2\n'
        'ใต้: H2\n'
        '\n'
        'Disco Infernal 1: กลุ่ม MT ตะวันตก / กลุ่ม ST ตะวันออก\n'
        'ช่องใน: MT·D1 / ST·D2\n'
        'ช่องนอก: H1·D3 / H2·D4\n'
        '\n'
        'Arcady Night Fever: Tank + Healer เหนือ / DPS ใต้\n'
        'MT / ST > H1 / H2 > D3 / D4 > D1 / D2\n'
        'Wavelength α / β: เรียงเหนือลงใต้ วินาทีน้อยก่อน\n'
        '\n'
        'Ride the Waves: MT D1 H1 D3 ตะวันตก / ST D2 H2 D4 ตะวันออก\n'
        'Frogtourage 1: กลุ่ม MT เหนือ / ตะวันตก, กลุ่ม ST ใต้ / ตะวันออก\n'
        'คู่: MT·D1 / H1·D3 / ST·D2 / H2·D4\n'
        '\n'
        'Disco Infernal 2 / Frogtourage 2 / Funky Floor 2:\n'
        'MT·D3 / H2·D4 / H1·D1 / ST·D2\n'
        'ล่อพัดกบ: Tank + Healer > DPS')
NOTE_EN = ("Plan: game8; macro: Nukemaru's video\n"
           'Waymarks: ABCD for directions / 1234 on the diagonals (step 1)\n'
           '\n'
           'Flip A / B (fixed spots):\n'
           'North: H1\n'
           'West: MT / ST\n'
           'East: D3·D4 / D1·D2\n'
           'South: H2\n'
           '\n'
           "Disco Infernal 1: MT's group west / ST's group east\n"
           'Inner tiles: MT·D1 / ST·D2\n'
           'Outer tiles: H1·D3 / H2·D4\n'
           '\n'
           'Arcady Night Fever: tanks + healers north / DPS south\n'
           'MT / ST > H1 / H2 > D3 / D4 > D1 / D2\n'
           'Wavelength α / β: line up north to south, shortest first\n'
           '\n'
           'Ride the Waves: MT D1 H1 D3 west / ST D2 H2 D4 east\n'
           "Frogtourage 1: MT's group north / west, ST's group south / east\n"
           'Pairs: MT·D1 / H1·D3 / ST·D2 / H2·D4\n'
           '\n'
           'Disco Infernal 2 / Frogtourage 2 / Funky Floor 2:\n'
           'MT·D3 / H2·D4 / H1·D1 / ST·D2\n'
           'Frog cone baits: tanks + healers > DPS')

SLOTS = [("Earring", "055000/055553"), ("Gorget", "055000/055101"), ("Bangle", "055000/055899"), ("Ring", "054000/054751")]
KINDS = ["Fending", "Slaying", "Aiming", "Healing", "Casting"]
acc = [{"name": f"Babyface Champion's {s} of {k}", "job": k, "icon_src": ICON(f"ui/icon/{i}_hr1.tex")} for s, i in SLOTS for k in KINDS]
COFFERS = [("Earring", "026564"), ("Necklace", "026565"), ("Bracelet", "026566"), ("Ring", "026567")]
coffers = [{"name": f"Babyface Champion's {s} Coffer (IL 760)", "job": s, "icon_src": ICON(f"ui/icon/026000/{i}_hr1.tex")} for s, i in COFFERS]
HHIHWI = {"map": {"map": "x6t1/00", "size": 180, "x": 8.7, "y": 13.4, "label": "Hhihwi"},
          "say": "จุดแลก: Hhihwi ใน Solution Nine (X: 8.7 Y: 13.4)", "say_en": "Where to exchange: Hhihwi in Solution Nine (X: 8.7 Y: 13.4)"}
rewards = [
    {"kind": "token", "name": "AAC Illustrated: CW Edition I", "icon_src": ICON("ui/icon/026000/026457_hr1.tex"),
     "say": "ได้ 1 เล่มเมื่อเคลียร์ (การันตี)\n\nแลกที่ Hhihwi (Arcadion Relic Exchange) ใน Solution Nine (X: 8.7 Y: 13.4)\n"
            "เครื่องประดับ Babyface Champion's IL760: 3 เล่ม ต่อ 1 ชิ้น\nAAC Illustrated: CW Edition IV 1 เล่ม แลกเป็นเล่มนี้ได้ 1 เล่ม",
     "say_en": "Every clear gives 1 (guaranteed)\n\nExchange them with Hhihwi (Arcadion Relic Exchange) in Solution Nine (X: 8.7 Y: 13.4)\n"
               "A Babyface Champion's IL760 accessory: 3 per piece\nOne AAC Illustrated: CW Edition IV can be traded for one of these",
     "pics": [HHIHWI]},
    {"kind": "accessory", "name": "Babyface Champion's accessory coffers", "ilvl": 760,
     "icon_src": ICON("ui/icon/026000/026564_hr1.tex"),
     "say": "หีบสมบัติหลังเคลียร์มี Coffer อย่างละ 1 ใบ: Earring / Necklace / Bracelet / Ring\n"
            "เปิดแล้วได้เครื่องประดับ IL760 ตามอาชีพที่ใส่อยู่ตอนเปิด (เปิดในดันเจี้ยนไม่ได้)",
     "say_en": "The treasure coffer holds one of each: Earring / Necklace / Bracelet / Ring coffer\n"
               "Opening one gives the IL760 accessory for the job you are on at the time (they can't be opened inside duties)",
     "pieces": coffers},
    {"kind": "accessory", "name": "Babyface Champion's accessories", "ilvl": 760,
     "icon_src": ICON("ui/icon/054000/054751_hr1.tex"),
     "say": "แลกด้วย AAC Illustrated: CW Edition I 3 เล่ม ต่อ 1 ชิ้น หรือได้จาก Coffer ด้านบน\n"
            "Fending: PLD WAR DRK GNB\nSlaying: MNK DRG SAM RPR BST\nAiming: BRD NIN MCH DNC VPR\nHealing: WHM SCH AST SGE\nCasting: BLM SMN RDM PCT\nแตะไอคอนเพื่อดูชื่อ",
     "say_en": "3 AAC Illustrated: CW Edition I per piece, or from the coffers above\n"
               "Fending: PLD WAR DRK GNB\nSlaying: MNK DRG SAM RPR BST\nAiming: BRD NIN MCH DNC VPR\nHealing: WHM SCH AST SGE\nCasting: BLM SMN RDM PCT\nTap an icon for its name",
     "pieces": acc},
]

MAP = lambda x, y, label: {"map": "x6t1/00", "size": 180, "x": x, "y": y, "label": label}
guide = {
    "slug": "m5s", "short": "M5S", "sort": 5,
    "name": "Dancing Green · AAC Cruiserweight M1 (Savage)",
    "category": "savage", "expansion": "Dawntrail", "patch": "7.2",
    "source_name": "game8", "source_url": "https://game8.jp/ff14/680424",
    "content_key": "leg:1020",
    "note": NOTE, "en": {"note": NOTE_EN},
    "req": {"level": 100, "ilvl": 730, "party": 8, "minutes": 90,
            "unlock": "ทำเควสต์ชุด AAC Light-heavyweight (normal) ให้จบก่อน\n"
                      "เริ่มที่ A New Challenger Appears จาก stylish stranger ใน Solution Nine (X: 19.1 Y: 18.8)\n"
                      "จบที่ The Neoteric Witch\n"
                      "ปลดล็อก AAC Cruiserweight (normal): เควสต์ Souls under Siege จาก Yaana ใน Solution Nine (X: 22.2 Y: 16.6)\n"
                      "เคลียร์ AAC Cruiserweight (normal) ให้ครบ: เควสต์สุดท้าย The Lone Wolf\n"
                      "แล้วคุยกับ Gabbro ที่ Solution Nine (X: 22.3 Y: 17.1)",
            "unlock_en": "Finish the AAC Light-heavyweight (normal) quests first\n"
                         "They start with A New Challenger Appears from the stylish stranger in Solution Nine (X: 19.1 Y: 18.8)\n"
                         "and end with The Neoteric Witch\n"
                         "Unlock AAC Cruiserweight (normal): the quest Souls under Siege from Yaana in Solution Nine (X: 22.2 Y: 16.6)\n"
                         "Finish AAC Cruiserweight (normal): the last quest is The Lone Wolf\n"
                         "then talk to Gabbro in Solution Nine (X: 22.3 Y: 17.1)",
            "unlock_pics": [{"map": MAP(19.1, 18.8, "stylish stranger"),
                             "say": "Solution Nine (X: 19.1 Y: 18.8) — stylish stranger", "say_en": "Solution Nine (X: 19.1 Y: 18.8) — stylish stranger"},
                            {"map": MAP(22.2, 16.6, "Yaana"),
                             "say": "Solution Nine (X: 22.2 Y: 16.6) — Yaana", "say_en": "Solution Nine (X: 22.2 Y: 16.6) — Yaana"},
                            {"map": MAP(22.3, 17.1, "Gabbro"),
                             "say": "Solution Nine (X: 22.3 Y: 17.1) — Gabbro", "say_en": "Solution Nine (X: 22.3 Y: 17.1) — Gabbro"}]},
    "macro_en": MACRO_EN, "macro_ja": MACRO_JA,
    "xref_name": "xivjpraids.com", "xref_url": "https://xivjpraids.com/7.0_dawntrail/savage_raids/m5s/",
}

defaults = {"frame": [1, 1], "bg": "#5b5c60", "arena": dict(S.ARENA), "waymarks": dict(S.WAYMARKS),
            "iconSize": 5.4, "markSize": 5.0, "bossSize": 7.5, "ring": 5.0}

data = {"guide": guide, "defaults": defaults, "steps": steps, "rewards": rewards}
json.dump(data, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("steps", len(steps), "scenes", sum(1 for s in steps if s["scene"]), "refs", sum(len(s.get("refs", [])) for s in steps))
if MISSING:
    print("footage not made yet:", ", ".join(MISSING))
