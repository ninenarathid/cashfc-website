"""Builds scripts/guides/data/m8s.json (M8S, Howling Blade: game8's plan over its two pages, Nukemaru's two videos for
the footage).
usage (from the worktree root): python -I scripts/guides/builders/m8s/m8s/tools/gen.py"""
import sys, json, os, re, html
sys.stdout.reconfigure(encoding="utf-8")
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import scenes as S

WORK = r"scripts/guides/.work/m8s"
OUT = r"scripts/guides/data/m8s.json"
FRAMES = r"scripts/guides/data/frames/m8s"
URLS = [l.strip() for l in open(WORK + "/imgs.txt", encoding="utf-8") if l.strip()]
G8 = lambda k: URLS[k - 1]          # game8 picture k = dl/img/kk (1-56 the first page, 57-97 the second)
ICON = lambda p: f"https://v2.xivapi.com/api/asset?path={p}&format=png"
NUKE1 = "Pqxs9VBKn74"               # Nukemaru: M8S first half (game8 links it)
NUKE2 = "HnFCYfJ-HaM"               # Nukemaru: M8S second half, Alice strat (game8 links it)
MISSING = []


def F(name, vid, t, say, say_en):
    """A footage picture from one of Nukemaru's videos (left out, and listed, while its file is not made yet)."""
    if not os.path.exists(f"{FRAMES}/{name}.webp"):
        MISSING.append(name)
        return None
    return (f"frames/m8s/{name}.webp", say, say_en, "Nukemaru", f"https://youtu.be/{vid}?t={t}")


# xivjpraids' macro blocks (English, Japanese, the waymark preset, the other Beckon Moonlight strat)
_x = open(WORK + "/dl/xjr-m8s.html", encoding="utf-8").read()
PRES = [html.unescape(re.sub(r"<[^>]+>", "", p)) for p in re.findall(r"<pre[^>]*>(.*?)</pre>", _x, re.S)]
MACRO_EN, MACRO_JA = PRES[0].rstrip("\n"), PRES[1].rstrip("\n")
MACRO_EN = MACRO_EN.replace("ー", "─").replace("：", ":")  # no kana where readers see English

steps = []


def step(phase, mech, name, name_en, note, note_en, strict=False, pic=None, scene=None, says=None, says_en=None, refs=None,
         mech_en=None):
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


def says(d):
    """{seat: (thai, english)} -> the two says maps."""
    return {k: v[0] for k, v in d.items()}, {k: v[1] for k, v in d.items()}


def same(th, en, seats):
    return {k: (th, en) for k in seats}


P0 = ("เตรียมตัว", "Setup")
P1 = ("ช่วงแรก", "First half")
P2 = ("ช่วงหลัง", "Second half")

# ------------------------------------------------------------------ setup
step(P0, "Waymarks", "Marker ลานแรก: A B C D 1 2 3 4", "Waymarks on the first arena: A B C D 1 2 3 4",
     "game8 ไม่ได้วาง marker ไว้\nใช้ preset \"M8S\" ของ xivjpraids\n\n"
     "A B C D: เหนือ ตะวันออก ใต้ ตะวันตก ห่างกลางลาน 10.8 yalm\n1 2 3 4: มุมเฉียง (1 ตะวันตกเฉียงเหนือ ไปตามเข็มนาฬิกา)\n\n"
     "ภาพนี้วาง marker ตามที่ game8 วาด (ที่ขอบพื้นหิน)",
     "game8 places no waymarks\nThis uses xivjpraids' preset \"M8S\"\n\n"
     "A B C D: north, east, south, west, 10.8 yalms from the middle\n1 2 3 4: the corners (1 north-west, then clockwise)\n\n"
     "The picture puts them where game8 draws them (the stone floor's edge)",
     strict=False, scene=S.waymarks1())
step(P0, "Waymarks", "Marker ช่วงหลัง: C บนเกาะใต้", "Waymarks in the second half: C on the south island",
     "ช่วงหลังลานแตกเป็นเกาะ 5 เกาะรอบบอส\nเกาะใต้คือเกาะหลัก (base island): ทุกคนกลับมารวมที่นี่\n\n"
     "preset ของ xivjpraids วาง C ไว้บนเกาะใต้\nC บนเกาะนี้วางเองได้หลังเคลียร์แล้วเท่านั้น (xivjpraids)\n\n"
     "ภาพช่วงหลังของ game8 ไม่มี marker",
     "In the second half the floor breaks into five islands round the boss\nThe south island is the base island: everyone gathers back there\n\n"
     "xivjpraids' preset puts C on the south island\nC there can only be placed by hand once the fight is cleared (xivjpraids)\n\n"
     "game8's second-half pictures show no waymarks",
     strict=False, scene=S.waymarks2())

# ------------------------------------------------------------------ first half
step(P1, "Extraplanar Pursuit", "raid-wide กายภาพ", "A physical raid-wide",
     "Extraplanar Pursuit: raid-wide กายภาพ (physical) แรงราว 180,000\nใช้ mitigate ให้ดี เช่น Feint\n\n"
     "ตามด้วย auto-attack แรงราว 80,000 อีก 2 ครั้งทันที\nmitigate ที่ครอบทั้ง raid-wide และ auto-attack คุ้มที่สุด",
     "Extraplanar Pursuit: a physical raid-wide of about 180,000\nMitigate it well, Feint for one\n\n"
     "Two auto-attacks of about 80,000 follow at once\nMitigation that covers the raid-wide and the auto-attacks is best",
     strict=False)

FANG_NOTE = ("Stonefang / Windfang: บอสร่ายแบบใดแบบหนึ่ง\n"
             "Stonefang: วงกลมรอบบอส + cone ไปที่ทั้ง 8 คน: ออกนอกวง แล้ว spread\n"
             "Windfang: donut รอบบอส + cone ประกบคู่ (stack 2 คน) ไปที่ T/H 4 คน หรือ DPS 4 คน: เข้าใน\n\n"
             "พร้อมกัน fang (bit) ที่ลอยอยู่ยิงเส้นเป็นกากบาท (+) หรือรูป X\nยืนตรง safe ที่หลบได้ทั้งสองอย่าง\n\n"
             "raid-wide แรงราว 180,000: ใช้ mitigate")
FANG_NOTE_EN = ("Stonefang / Windfang: the boss casts one of the two\n"
                "Stonefang: a circle round the boss + a cone at all eight: get out and spread\n"
                "Windfang: a donut round the boss + pair-stack cones on the four T/H or the four DPS: get in\n\n"
                "With it the floating fangs (bits) fire lines in a cross (+) or an X\nStand where both are dodged\n\n"
                "About 180,000 raid-wide damage: mitigate")
STONE_SAYS = says({"MT": ("นอกวง ฝั่งเหนือ ซ้าย", "Outside, north side, left"), "D4": ("นอกวง ฝั่งเหนือ ขวา", "Outside, north side, right"),
                   "D3": ("นอกวง ตะวันตก บน", "Outside, west, upper"), "H1": ("นอกวง ตะวันตก ล่าง", "Outside, west, lower"),
                   "H2": ("นอกวง ตะวันออก บน", "Outside, east, upper"), "D2": ("นอกวง ตะวันออก ล่าง", "Outside, east, lower"),
                   "D1": ("นอกวง ฝั่งใต้ ซ้าย", "Outside, south side, left"), "ST": ("นอกวง ฝั่งใต้ ขวา", "Outside, south side, right")})
step(P1, "Stonefang / Windfang", "Stonefang + กากบาท: spread 8 ทาง", "Stonefang + a cross: spread eight ways",
     FANG_NOTE + "\n\nภาพนี้: Stonefang + เส้นกากบาท: spread 8 คนนอกวง ตามช่องระหว่างเส้น",
     FANG_NOTE_EN + "\n\nHere: Stonefang + a cross: all eight spread outside the circle, between the lines",
     strict=True, pic=1, scene=S.g01(), says=STONE_SAYS[0], says_en=STONE_SAYS[1],
     refs=[F("fangs", NUKE1, 108, "Stonefang: วงกลมรอบบอส + cone ไปทุกคน และ fang ยิงเส้น (ภาพนี้: รูป X)",
             "Stonefang: a circle round the boss + a cone at everyone, and the fangs fire lines (here: an X)")])
step(P1, "Stonefang / Windfang", "Stonefang + X: spread 8 ทาง", "Stonefang + an X: spread eight ways",
     "Stonefang + เส้นรูป X: ตำแหน่งเดิม (spread นอกวง)\nเส้น X ไม่โดนช่องที่ยืน",
     "Stonefang + an X: the same spots (spread outside the circle)\nThe X misses those spots",
     strict=True, pic=2, scene=S.g02(), says=STONE_SAYS[0], says_en=STONE_SAYS[1])
WIND_SAYS = says({**same("คู่ตะวันตกเฉียงเหนือ (MT/D3)", "North-west pair (MT/D3)", ["MT", "D3"]),
                  **same("คู่ตะวันออกเฉียงเหนือ (H2/D4)", "North-east pair (H2/D4)", ["H2", "D4"]),
                  **same("คู่ตะวันตกเฉียงใต้ (H1/D1)", "South-west pair (H1/D1)", ["H1", "D1"]),
                  **same("คู่ตะวันออกเฉียงใต้ (ST/D2)", "South-east pair (ST/D2)", ["ST", "D2"])})
step(P1, "Stonefang / Windfang", "Windfang + กากบาท: คู่ในมุมเฉียง", "Windfang + a cross: pairs on the diagonals",
     "Windfang + เส้นกากบาท: เข้าในวง ยืนเป็นคู่ที่มุมเฉียง\nMT/D3 ตะวันตกเฉียงเหนือ / H2/D4 ตะวันออกเฉียงเหนือ\n"
     "H1/D1 ตะวันตกเฉียงใต้ / ST/D2 ตะวันออกเฉียงใต้",
     "Windfang + a cross: get inside, in pairs on the diagonals\nMT/D3 north-west / H2/D4 north-east\n"
     "H1/D1 south-west / ST/D2 south-east",
     strict=True, pic=3, scene=S.g03(), says=WIND_SAYS[0], says_en=WIND_SAYS[1])
WINDX = says({**same("คู่เหนือ (MT/D3)", "North pair (MT/D3)", ["MT", "D3"]), **same("คู่ตะวันออก (H2/D4)", "East pair (H2/D4)", ["H2", "D4"]),
              **same("คู่ตะวันตก (H1/D1)", "West pair (H1/D1)", ["H1", "D1"]), **same("คู่ใต้ (ST/D2)", "South pair (ST/D2)", ["ST", "D2"])})
step(P1, "Stonefang / Windfang", "Windfang + X: คู่ใน 4 ทิศ", "Windfang + an X: pairs at the four sides",
     "Windfang + เส้นรูป X: เข้าในวง คู่เดิมหมุนไปยืนที่ 4 ทิศ (ตามเข็มนาฬิกา)\n"
     "MT/D3 เหนือ / H2/D4 ตะวันออก / ST/D2 ใต้ / H1/D1 ตะวันตก",
     "Windfang + an X: get inside, the same pairs turned to the four sides (clockwise)\n"
     "MT/D3 north / H2/D4 east / ST/D2 south / H1/D1 west",
     strict=True, pic=4, scene=S.g04(), says=WINDX[0], says_en=WINDX[1])

REIGN = "Eminent Reign / Revolutionary Reign"
REIGN_NOTE = ("บอสร่าย Eminent Reign หรือ Revolutionary Reign: safe สุดท้ายต่างกัน\n"
              "clone 3 ตัวโผล่ออกมา วงกลมลงที่ที่ clone ไปและที่บอส\n"
              "บอสไปอยู่ที่ขอบลาน แล้วพุ่งข้ามไปฝั่งตรงข้ามเป็นเส้นตรง\n\n"
              "พุ่งถึงแล้ว:\nEminent: บอสหันเข้ากลางลาน cone ใหญ่: เข้าใกล้บอส\nRevolutionary: วงกลมรอบตัวบอส: ออกห่างบอส\n\n"
              "ต่อด้วย cone หนาที่ enmity อันดับ 1 และ 2 + cone stack ที่ Healer 2 คน\nยืนตามตำแหน่งที่กำหนด")
REIGN_NOTE_EN = ("The boss casts Eminent Reign or Revolutionary Reign: the last safe spot differs\n"
                 "Three clones appear; circles land where they go and on the boss\n"
                 "The boss goes to the edge, then dashes straight across to the far side\n\n"
                 "After the dash:\nEminent: he faces the middle, a huge cone: get close to him\nRevolutionary: a circle round him: get away\n\n"
                 "Then a thick cone on the top two in enmity + a stack cone on each healer\nStand where the plan says")
REIGN_SAYS = says({"MT": ("ด้านหลังบอส ซ้าย (มองจากบอส)", "Behind the boss, left (seen from him)"),
                   "ST": ("ด้านหลังบอส ขวา (มองจากบอส)", "Behind the boss, right (seen from him)"),
                   "H1": ("ข้างบอส ซ้าย: stack กลุ่ม H1", "Beside the boss, left: H1's stack"),
                   "H2": ("ข้างบอส ขวา: stack กลุ่ม H2", "Beside the boss, right: H2's stack"),
                   **same("แบ่งเข้า stack กลุ่ม H1 หรือกลุ่ม H2", "Join H1's or H2's stack", ["D1", "D2", "D3", "D4"])})
REIGN_R = says({"MT": ("ซ้ายของบอส (มองจากบอส) ที่ขอบวง", "The boss's left (seen from him), at the circle's edge"),
                "ST": ("ขวาของบอส (มองจากบอส) ที่ขอบวง", "The boss's right (seen from him), at the circle's edge"),
                "H1": ("ไกลบอส ซ้าย: stack กลุ่ม H1", "Far from the boss, left: H1's stack"),
                "H2": ("ไกลบอส ขวา: stack กลุ่ม H2", "Far from the boss, right: H2's stack"),
                **same("แบ่งเข้า stack กลุ่ม H1 หรือกลุ่ม H2", "Join H1's or H2's stack", ["D1", "D2", "D3", "D4"])})
step(P1, REIGN, "Revolutionary ①: ออกห่างบอส", "Revolutionary ①: get away from the boss",
     REIGN_NOTE + "\n\nภาพนี้: Revolutionary: วงกลมจากตัวบอส: ออกห่าง",
     REIGN_NOTE_EN + "\n\nHere: Revolutionary: the circle comes from the boss: get away",
     strict=["MT", "ST", "H1", "H2"], pic=5, scene=S.g05(), says=REIGN_R[0], says_en=REIGN_R[1],
     refs=[F("revolutionary", NUKE1, 334, "Revolutionary Reign: วงกลมใหญ่รอบตัวบอสหลังพุ่ง: ออกห่าง (มุม Tank)",
             "Revolutionary Reign: the big circle round the boss after the dash: get away (a tank's view)")])
step(P1, REIGN, "Revolutionary ②: cone Tank + stack Healer", "Revolutionary ②: the tank cones + the healer stacks",
     "ครั้งที่ 2: cone ที่ enmity อันดับ 1-2 + cone stack ที่ Healer\nMT ซ้าย / ST ขวา ของบอส (มองจากบอส)\n"
     "กลุ่ม H1 / กลุ่ม H2 อยู่ข้างหลัง Tank แยกซ้ายขวา",
     "The second hit: cones on the top two in enmity + stack cones on the healers\nMT the boss's left / ST his right (seen from him)\n"
     "H1's group / H2's group behind the tanks, left and right",
     strict=["MT", "ST", "H1", "H2"], pic=6, scene=S.g06(), says=REIGN_R[0], says_en=REIGN_R[1])
step(P1, REIGN, "Eminent ①: เข้าใกล้บอส", "Eminent ①: get close to the boss",
     "Eminent: cone ใหญ่จากบอส: เข้าใกล้บอส (หลบด้านหลัง cone)",
     "Eminent: a huge cone from the boss: get close to him (out of the cone, behind it)",
     strict=["MT", "ST", "H1", "H2"], pic=7, scene=S.g07(), says=REIGN_SAYS[0], says_en=REIGN_SAYS[1],
     refs=[F("eminent", NUKE1, 304, "Eminent Reign: cone ใหญ่จากบอสหลังพุ่ง: เข้าใกล้บอส (มุม Melee)",
             "Eminent Reign: the huge cone from the boss after the dash: get close (a melee's view)")])
step(P1, REIGN, "Eminent ②: cone Tank + stack Healer", "Eminent ②: the tank cones + the healer stacks",
     "ครั้งที่ 2: cone ที่ enmity อันดับ 1-2 + cone stack ที่ Healer\nMT ซ้าย / ST ขวา ด้านหลังบอส (มองจากบอส)\n"
     "กลุ่ม H1 / กลุ่ม H2 ข้างบอส ซ้ายขวา",
     "The second hit: cones on the top two in enmity + stack cones on the healers\nMT the boss's left / ST his right, behind him (seen from him)\n"
     "H1's group / H2's group beside him, left and right",
     strict=["MT", "ST", "H1", "H2"], pic=8, scene=S.g08(), says=REIGN_SAYS[0], says_en=REIGN_SAYS[1])
step(P1, REIGN, "Tank: ยืนตรงไหน", "Tanks: where to stand",
     "Revolutionary: ยืนชิดขอบวงกลมที่สุด\nถ้าไม่ชิดขอบจริง ๆ cone จะโดน DPS และ Healer ข้างหลัง\n\n"
     "Eminent: ยืนเข้ามาด้านในเล็กน้อยจากช่องที่ขาดของวงเป้าบอส ด้านหลัง",
     "Revolutionary: stand right at the circle's edge\nUnless you are really at the edge, the cone catches the DPS and healers behind\n\n"
     "Eminent: a little inside the gap in the boss's target ring, behind him",
     strict=False, pic=[9, 10])
step(P1, REIGN, "Healer: ยืนตรงไหน", "Healers: where to stand",
     "Revolutionary: ยืนบนรอยทางที่บอสพุ่งผ่าน (เส้นตรง)\n\n"
     "Eminent: ดูลูกศรซ้ายขวาบนวงเป้าบอสตอนที่ cone สุดท้ายลง แล้วยืนตรงนั้น",
     "Revolutionary: stand on the path the boss's dash left (the straight line)\n\n"
     "Eminent: when the last cones come, stand at the arrows left and right on the boss's target ring",
     strict=False, pic=[11, 12])

MD = "Millennial Decay"
MD_PAIRS = says({**same("ตะวันตก (กลุ่ม MT)", "West (MT's group)", ["MT", "D3", "H1", "D1"]),
                 **same("ตะวันออก (กลุ่ม ST)", "East (ST's group)", ["ST", "D4", "H2", "D2"])})
step(P1, MD, "① แยกตะวันตก / ตะวันออก", "① Split west / east",
     "Millennial Decay: แก้แบบ IQ6000 (แบบหลัก)\nหัวหมาป่า (wolf head) ลงที่ขอบลานทีละตัว ยิงเส้นตรงออกนอกลาน\n"
     "แล้ว AoE วงกลมลง 4 คน ตามด้วยอีก 4 คน\nสุดท้าย: หัวหมาป่า 4 ตัวโยงเส้น (tether) + tower 4 อัน\n\n"
     "เริ่ม: อิง A (เหนือ) กลุ่ม MT ไปตะวันตก กลุ่ม ST ไปตะวันออก",
     "Millennial Decay: the IQ6000 way (the usual one)\nWolf heads land at the edge one by one and fire straight lines out of the arena\n"
     "Then circles on four players, then on the other four\nLast: four wolf heads tether players + four towers\n\n"
     "Start: with A as north, MT's group west, ST's group east",
     strict=True, pic=13, scene=S.g13(), says=MD_PAIRS[0], says_en=MD_PAIRS[1])
step(P1, MD, "② หัวหมาป่าลงที่ A หรือ C", "② The heads land at A or C",
     "หัวแรกลงที่ A หรือ C\nแล้วลงต่อตามเข็มหรือทวนเข็มนาฬิกา รวม 4 ตัว\n\nภาพนี้: เริ่มที่ A ไปตามเข็มนาฬิกา",
     "The first head lands at A or C\nThe rest follow clockwise or counter-clockwise, four in all\n\nHere: from A, clockwise",
     strict=True, pic=14, scene=S.g14(), says=MD_PAIRS[0], says_en=MD_PAIRS[1])
step(P1, MD, "③ AoE ชุดแรก", "③ The first circles",
     "AoE วงกลมชุดแรกลงที่ T/H 4 คน หรือ DPS 4 คน\n\nภาพนี้: T/H โดนก่อน",
     "The first circles go on the four T/H or the four DPS\n\nHere: the T/H first",
     strict=True, pic=15, scene=S.g15(), says=MD_PAIRS[0], says_en=MD_PAIRS[1],
     refs=[F("decay", NUKE1, 442, "Millennial Decay: หัวหมาป่าที่ขอบลานยิงเส้นตรง + AoE วงกลมบนผู้เล่น",
             "Millennial Decay: the wolf heads at the edge fire lines + circles on the players")])
KB_SAYS = says({**same("มี AoE: ไปทิ้งที่ marker ตัวเลขของตัวเอง (X)", "With a circle: drop it at your number marker (the X)", ["MT", "ST", "H1", "H2"]),
                **same("ไม่มี AoE: ไปทางตะวันตก / ตะวันออก", "Without one: out west / east", ["D1", "D2", "D3", "D4"])})
step(P1, MD, "④ Aero III: knockback ทิ้ง AoE ที่ X", "④ Aero III: knocked back, drop at the X",
     "บอสร่าย Aero III: knockback จากกลางลาน\nคนที่มี AoE ชุดแรก: ทิ้งเป็นรูป X ที่ marker ตัวเลข (1 2 3 4)\n\n"
     "knockback ไกลมาก: ใช้ Arm's Length / Surecast แล้วทิ้งที่ marker ตัวเลข ปลอดภัยกว่า",
     "The boss casts Aero III: a knockback from the middle\nThose with the first circles: drop them in an X, at the number markers (1 2 3 4)\n\n"
     "The knockback throws far: Arm's Length / Surecast, then drop at the number marker, is safer",
     strict=True, pic=16, scene=S.g16(), says=KB_SAYS[0], says_en=KB_SAYS[1])
KB2 = says({**same("ไม่มี AoE: ไปทางตะวันตก / ตะวันออก", "Without one: out west / east", ["MT", "ST", "H1", "H2"]),
            **same("มี AoE: ไปทิ้งที่ marker ตัวเลขของตัวเอง (X)", "With a circle: drop it at your number marker (the X)", ["D1", "D2", "D3", "D4"])})
step(P1, MD, "⑤ ถ้า DPS โดนชุดแรก", "⑤ If the DPS get the first circles",
     "แบบนี้ DPS มี AoE ชุดแรก: DPS ไปทิ้งที่ X\nT/H ไปตะวันตก / ตะวันออก",
     "Here the DPS have the first circles: the DPS drop them at the X\nThe T/H go west / east",
     strict=True, pic=17, scene=S.g17(), says=KB2[0], says_en=KB2[1])
SECOND = says({"MT": ("AoE ชุดที่ 2 (Tank): ไล่ตามเส้นของหัวหมาป่าข้างหน้า แล้วทิ้ง", "Second circle (tank): chase the heads' line at the front, then drop", ),
               "ST": ("AoE ชุดที่ 2 (Tank): ไล่ตามเส้นของหัวหมาป่าข้างหน้า แล้วทิ้ง", "Second circle (tank): chase the heads' line at the front, then drop"),
               "H1": ("AoE ชุดที่ 2 (Range): ไปทิ้งที่ A หรือ C", "Second circle (ranged): drop it at A or C"),
               "H2": ("AoE ชุดที่ 2 (Range): ไปทิ้งที่ A หรือ C", "Second circle (ranged): drop it at A or C"),
               **same("ไม่มี AoE: ยืนในช่อง safe ระหว่างวง", "No circle: wait in the gap between the circles", ["D1", "D2", "D3", "D4"])})
step(P1, MD, "⑥ AoE ชุดที่ 2", "⑥ The second circles",
     "AoE ชุดที่ 2 ลงที่ 4 คนที่ชุดแรกไม่โดน\nRange: สุดท้ายไปทิ้งที่ A / C\nMelee / Tank: ไล่ตามเส้นของหัวหมาป่าจากด้านหน้า แล้วทิ้ง\n\n"
     "ภาพนี้: T/H โดนชุดที่ 2",
     "The second circles go on the four without one the first time\nRanged: end up at A / C to drop them\nMelee / tanks: chase the heads' lines from the front, then drop\n\n"
     "Here: the T/H get the second set",
     strict=True, pic=18, scene=S.g18(), says=SECOND[0], says_en=SECOND[1])
step(P1, MD, "⑦ ตอน AoE ชุดที่ 2 ลง", "⑦ When the second circles land",
     "ตอน AoE ชุดที่ 2 ลง จะเป็นประมาณภาพนี้\nคนที่ทิ้งชุดแรกแล้ว: ยืนในช่อง safe ระหว่างวง\n\n"
     "Range: ยืนที่ A / C ตอน AoE ลง\nMelee / Tank: ไล่ปลายเส้นของหัวหมาป่าให้มากที่สุด",
     "When the second circles land it looks roughly like this\nThose who dropped the first ones: in the safe gap between the circles\n\n"
     "Ranged: stand at A / C when they land\nMelee / tanks: keep as near the end of the heads' lines as you can",
     strict=False, pic=19, scene=S.g19())
TETH = says({"D3": ("tether หัวเหนือ: ไปขอบใต้", "Tethered to the north head: go to the south edge"),
             "D4": ("tether หัวใต้: ไปขอบเหนือ", "Tethered to the south head: go to the north edge"),
             "D1": ("tether หัวตะวันออก: ไปขอบตะวันตก", "Tethered to the east head: go to the west edge"),
             "D2": ("tether หัวตะวันตก: ไปขอบตะวันออก", "Tethered to the west head: go to the east edge"),
             "MT": ("tower ตะวันตกเฉียงเหนือ", "The north-west tower"), "H2": ("tower ตะวันออกเฉียงเหนือ", "The north-east tower"),
             "H1": ("tower ตะวันตกเฉียงใต้", "The south-west tower"), "ST": ("tower ตะวันออกเฉียงใต้", "The south-east tower")})
step(P1, MD, "⑧ หัวหมาป่า 4 ตัว + tether", "⑧ Four heads + tethers",
     "สุดท้าย หัวหมาป่า 4 ตัวลงเป็นกากบาท (+) หรือรูป X\nแล้วโยง tether ไปที่ T/H หรือ DPS\n\nภาพนี้: DPS ติด tether",
     "Last, four wolf heads land in a cross (+) or an X\nand tether the T/H or the DPS\n\nHere: the DPS are tethered",
     strict=False, pic=20, scene=S.g20())
step(P1, MD, "⑨ tower 4 อัน", "⑨ Four towers",
     "แล้ว tower 4 อันโผล่\nหัวหมาป่าเป็นกากบาท: tower เป็นรูป X\nspread ตาม macro\n\n"
     "คนติด tether: ดึงเส้นไปฝั่งตรงข้ามของหัว\nคนไม่มี tether: เข้า tower ของตัวเอง (knockback พาเข้า)",
     "Then four towers appear\nHeads in a cross: towers in an X\nSpread as the macro says\n\n"
     "The tethered: pull the line to the far side from your head\nThe rest: into your own tower (the knockback carries you in)",
     strict=True, pic=21, scene=S.g21(), says=TETH[0], says_en=TETH[1],
     refs=[F("decay-towers", NUKE1, 588, "Millennial Decay: หัวหมาป่า 4 ตัว + tower 4 อัน: คนไม่มี tether โดน knockback เข้า tower",
             "Millennial Decay: four heads + four towers: the untethered are knocked back into them")])
step(P1, MD, "⑩ ยิง", "⑩ It goes off",
     "ทุกอย่างลง\nจากนั้นเป็น Tracking Tremors: ทุกคนรวมกลางลาน",
     "Everything goes off\nNext is Tracking Tremors: everyone gathers in the middle",
     strict=True, pic=22, scene=S.g22(), says=TETH[0], says_en=TETH[1])
TETX = says({"D1": ("tether: ไปมุมตะวันตกเฉียงเหนือ", "Tethered: go to the north-west"), "D4": ("tether: ไปมุมตะวันออกเฉียงเหนือ", "Tethered: go to the north-east"),
             "D3": ("tether: ไปมุมตะวันตกเฉียงใต้", "Tethered: go to the south-west"), "D2": ("tether: ไปมุมตะวันออกเฉียงใต้", "Tethered: go to the south-east"),
             "MT": ("tower เหนือ", "The north tower"), "H1": ("tower ตะวันตก", "The west tower"), "H2": ("tower ตะวันออก", "The east tower"),
             "ST": ("tower ใต้", "The south tower")})
step(P1, MD, "⑪ อีกแบบ: หัวรูป X tower กากบาท", "⑪ The other way: heads in an X, towers in a cross",
     "หัวหมาป่าเป็นรูป X: tower เป็นกากบาท (+)\nspread ตาม macro (ถ้า tower ไม่ตรงที่: เลื่อนตามเข็มนาฬิกา)",
     "Heads in an X: towers in a cross (+)\nSpread as the macro says (if the towers are off: shift clockwise)",
     strict=True, pic=23, scene=S.g23(), says=TETX[0], says_en=TETX[1])

step(P1, "Tracking Tremors", "stack 8 ครั้ง + Extraplanar Pursuit", "Eight stacks + Extraplanar Pursuit",
     "Tracking Tremors: stack ทุกคน 8 ครั้งติด ครั้งละราว 100,000\nครั้งที่ 3, 5, 8 มี auto-attack ด้วย\nเจ็บมาก: ต้องใช้ mitigate\n\n"
     "แล้วตามด้วย Extraplanar Pursuit (raid-wide): เตรียม heal, mitigate และ barrier ให้พร้อม\n\n"
     "Melee: ใช้ Feint ตอน stack ครั้งแรก ครอบไปถึง Extraplanar Pursuit",
     "Tracking Tremors: everyone stacks, eight hits in a row, about 100,000 each\nAuto-attacks on the 3rd, 5th and 8th too\nIt hurts: mitigate\n\n"
     "Extraplanar Pursuit (raid-wide) follows: have heals, mitigation and barriers ready\n\n"
     "Melee: Feint on the first stack lasts to Extraplanar Pursuit",
     strict=False)
step(P1, "Great Divide", "Tank buster แบ่ง 2 Tank", "A tank buster shared by both tanks",
     "Great Divide: เส้นตรงแรง แบ่งรับ (stack) 2 Tank\nแบ่ง 2 คนก็ยังเจ็บ: ถ้าแบ่งรับใช้ mitigate หนา ๆ\n\n"
     "invuln ใช้ได้: ถ้าไม่มีเหตุผลอื่น ให้ Tank ใช้ invuln รับ",
     "Great Divide: a heavy line shared (stacked) by the two tanks\nEven shared it hurts: if you share it, mitigate heavily\n\n"
     "Invulns work: unless there is a reason not to, take it with a tank's invuln",
     strict=False)

TT = "Terrestrial Titans"
step(P1, TT, "① เสาหิน 2 ต้น", "① Two stone pillars",
     "Terrestrial Titans: เสาหินใหญ่ 2 ต้นโผล่ ที่ตะวันออก-ตะวันตก หรือ เหนือ-ใต้\nTitanic Pursuit: บอสฟันเสา แล้วเสาล้มลงตามรอยฟัน\n\n"
     "ภาพนี้: เสาตะวันออก-ตะวันตก ล้มแบบนี้",
     "Terrestrial Titans: two huge stone pillars rise, east and west or north and south\nTitanic Pursuit: the boss cuts them and they fall along the cut\n\n"
     "Here: east-west pillars falling this way",
     strict=False, pic=24, scene=S.g24(),
     refs=[F("titans", NUKE1, 654, "Terrestrial Titans: เสาหินใหญ่ 2 ต้นโผล่ แล้วล้มตามรอยฟัน",
             "Terrestrial Titans: two huge stone pillars rise, then fall along the cut")])
step(P1, TT, "② ฟันอีกทาง", "② Cut the other way",
     "รอยฟันอาจเป็นอีกทางก็ได้: เสาล้มอีกแนว",
     "The cut can go the other way: the pillars fall the other way",
     strict=False, pic=25, scene=S.g25())
step(P1, TT, "③ fang: ฝั่ง X คือ safe", "③ The fangs: the X side is safe",
     "ก่อนเสาล้ม fang โผล่ 2 กลุ่ม ในทิศที่ไม่มีเสา\nกลุ่มหนึ่งเป็นกากบาท อีกกลุ่มเป็นรูป X\n\n"
     "safe: จุดที่เสาไม่ล้มทับ และอยู่ฝั่ง fang รูป X",
     "Before the pillars fall, fangs appear in two groups, on the sides without pillars\nOne group is a cross, the other an X\n\n"
     "Safe: where no pillar falls, on the X fangs' side",
     strict=False, pic=26, scene=S.g26())

TP = "Tactical Pack"
TP_NOTE = ("Tactical Pack: บอสเลือกเป้าไม่ได้\nหัวหมาป่าลม (wind) กับหัวหมาป่าหิน (stone) โผล่ที่ตะวันตก / ตะวันออก\n"
           "Howling Havoc: สัญลักษณ์ลม / หินโผล่ และผู้เล่นทุกคนได้ debuff (หายเมื่อชนสัญลักษณ์)\n"
           "ฆ่าหัวหมาป่าให้หมด พร้อมล้าง debuff ทุกคน")
TP_NOTE_EN = ("Tactical Pack: the boss can't be targeted\nA wind wolf head and a stone wolf head appear west / east\n"
              "Howling Havoc: wind / stone symbols appear and everyone gets a debuff (cleared by touching a symbol)\n"
              "Kill the heads while everyone clears their debuff")
step(P1, TP, "① tether: ไปหาหัวที่ไม่ได้โยง", "① Tethers: go to the other head",
     TP_NOTE + "\n\nคนที่โดน tether: ไปที่หัวอีกตัว (ธาตุตรงข้ามกับตัวที่โยงมา)\nจะแบ่งเป็น light party พอดี (T D D H)",
     TP_NOTE_EN + "\n\nTethered players go to the other head (the opposite element to the one tethering them)\nThis makes light parties of its own (T D D H)",
     strict=False, pic=27, scene=S.g27(),
     refs=[F("tactical-pack", NUKE1, 742, "Tactical Pack: หัวหมาป่าหิน / ลม ที่ตะวันออก-ตะวันตก แบ่งเป็น light party",
             "Tactical Pack: the stone / wind heads east and west, the party split into light parties")])
step(P1, TP, "② สัญลักษณ์โผล่", "② The symbols appear",
     "สัญลักษณ์ลม / หินโผล่\nTank: ไล่ตามสัญลักษณ์ธาตุตรงข้ามกับหัวที่ตัวเองถือ: ยืนฝั่งที่สัญลักษณ์นั้นอยู่\n"
     "DPS / Healer: ยืนฝั่งตรงข้ามกับ Tank",
     "The wind / stone symbols appear\nTanks chase the symbol of the opposite element to their head: stand on that symbol's side\n"
     "DPS / healers: on the side away from your tank",
     strict=False, pic=28, scene=S.g28())
step(P1, TP, "③ Pack Predation: เส้นตรง", "③ Pack Predation: the lines",
     "marker ลงแล้ว Pack Predation ยิงเส้นตรงไปที่ Tank และคนที่ติด marker\nอย่าหันเส้นไปทางหัวอีกฝั่ง",
     "Markers go out, then Pack Predation fires lines at the tanks and the marked players\nDon't point a line at the other head",
     strict=False, pic=29, scene=S.g29())
step(P1, TP, "④ debuff ลม (เร็ว) ชนสัญลักษณ์ลม", "④ Wind (early) touches the wind symbol",
     "Magic Vulnerability Up หายแล้ว: debuff ลม (เร็ว) รีบไปชนสัญลักษณ์ลมทันที",
     "Once Magic Vulnerability Up wears off, the wind (early) debuff runs to the wind symbol at once",
     strict=False, pic=30, scene=S.g30(),
     refs=[F("symbol", NUKE1, 838, "Tactical Pack: เดินไปชนสัญลักษณ์ธาตุเดียวกับ debuff ของตัวเอง",
             "Tactical Pack: walk into the symbol of your own debuff's element")])
step(P1, TP, "⑤ Magic Vulnerability Up 4 วินาที", "⑤ Four seconds of Magic Vulnerability Up",
     "ชนสัญลักษณ์แล้ว ได้ Magic Vulnerability Up 4 วินาที\ndebuff หิน (เร็ว): ห้ามชนสัญลักษณ์จนกว่า Magic Vulnerability Up จะหาย",
     "Touching a symbol gives four seconds of Magic Vulnerability Up\nThe stone (early) debuff keeps off the symbol until it has worn off",
     strict=False, pic=31, scene=S.g31())
step(P1, TP, "⑥ debuff หิน (เร็ว) ชนสัญลักษณ์หิน", "⑥ Stone (early) touches the stone symbol",
     "Magic Vulnerability Up หายแล้ว: debuff หิน (เร็ว) ไปชนสัญลักษณ์หินทันที\n\n"
     "ทำ ③ ถึง ⑥ ซ้ำ 3 รอบ จน debuff ทุกคนหาย แล้วฆ่าหัวหมาป่าให้หมด",
     "Once it has worn off, the stone (early) debuff goes to the stone symbol at once\n\n"
     "Do ③ to ⑥ three times until everyone's debuff is gone, then finish the heads",
     strict=False, pic=32, scene=S.g32())
step(P1, TP, "debuff ที่ได้", "The debuffs",
     "Windpack / Stonepack: ตีได้แค่หัวหมาป่าธาตุตรงข้าม\nล้าง End ด้วยการชนสัญลักษณ์แล้ว ธาตุของ pack จะกลับข้าง\nฆ่าหัวได้ 1 ตัว pack ของทุกคนหาย\n\n"
     "Windborne End / Earthborne End: หายเมื่อชนสัญลักษณ์ธาตุเดียวกัน\nลำดับ: ลมก่อน แล้วหิน\n"
     "ชนแล้วเกิดระเบิด: หัวหมาป่าโดน 20% (ถ้าระเบิดธาตุตรงข้ามกับหัว)\nตัวเองโดนราว 13,000 + Magic Vulnerability Up 4 วินาที\n"
     "คนหินที่ชนทีหลัง: รอ Magic Vulnerability Up หายก่อน\n\n"
     "เวลา debuff มี 3 แบบ: 53 / 36 / 20 วินาที\nเวลาน้อยสุดไปชนก่อน\n\n"
     "คนลม: ถึงตาแล้วรีบไป\nถ้าช้า Magic Vulnerability Up จากคนหินจะทับกับ Pack Predation (เวทมนตร์): wipe\n"
     "ดูด้วยว่า Magic Vulnerability Up จาก Pack Predation หายแล้ว",
     "Windpack / Stonepack: you can only hurt the head of the opposite element\nClearing your End at a symbol flips your pack's element\nKilling one head clears everyone's pack\n\n"
     "Windborne End / Earthborne End: cleared by touching the symbol of the same element\nOrder: wind first, then stone\n"
     "Touching one sets off a burst: 20% of a head's HP (when the burst is the head's opposite element)\nYou take about 13,000 + Magic Vulnerability Up for 4 seconds\n"
     "The stone player after you waits until that has worn off\n\n"
     "The timers come in three: 53 / 36 / 20 seconds\nShortest goes first\n\n"
     "Wind players: go quickly when it's your turn\nLate, the stone player's Magic Vulnerability Up meets Pack Predation (magic): a wipe\n"
     "Check that Pack Predation's Magic Vulnerability Up has worn off too",
     strict=False)
step(P1, TP, "ลำดับ phase add", "The add phase in order",
     "① Howling Havoc: ผู้เล่นได้ debuff และตีหัวหมาป่าได้\n"
     "② Pack Predation ครั้งที่ 1: จบแล้ว ลม (เร็ว) ชนลม แล้ว Magic Vulnerability Up หาย หิน (เร็ว) ชนหิน\n"
     "③ ครั้งที่ 2: ลม (กลาง) แล้วหิน (กลาง)\n④ ครั้งที่ 3: ลม (ช้า) แล้วหิน (ช้า)\n⑤ ฆ่าหัวหมาป่าให้หมด\n\n"
     "นับตาจาก Pack Predation ดีที่สุด เช่น debuff ช้า: ชนหลัง Pack Predation ครั้งที่ 3\n\n"
     "ลืมดูเวลา debuff: ตอน Pack Predation ร่าย ถ้า debuff เหลือไม่เกิน 20 วินาที = ตาของเรา",
     "① Howling Havoc: debuffs go out and the heads can be hit\n"
     "② The first Pack Predation: after it, wind (early) touches wind, and once the vulnerability is gone stone (early) touches stone\n"
     "③ The second: wind (middle), then stone (middle)\n④ The third: wind (late), then stone (late)\n⑤ Finish the heads\n\n"
     "Count your turn by Pack Predation: a late debuff, for one, goes after the third\n\n"
     "Forgot your timer? If it reads 20 seconds or less while Pack Predation casts, it's your turn",
     strict=False)

TR = "Terrestrial Rage"
RAGE1 = says({**same("ทิ้งวง: ตำแหน่ง spread แบบ Millennial Decay (เลื่อนตามเข็มนาฬิกาไปช่อง safe)", "Circle: the Millennial Decay spread, turned clockwise to the safe spot", ["D1", "D2", "D3", "D4"]),
              **same("stack กลางลาน", "Stack in the middle", ["MT", "ST", "H1", "H2"])})
step(P1, TR, "① spread รูป X, fang ชุดแรก", "① Spread in an X, the first fangs",
     "Terrestrial Rage: fang โผล่ 2 รอบ\nพร้อมกัน AoE วงกลมลง T/H หรือ DPS และอีก role ได้ stack\n"
     "รอใน safe ของ fang ชุดแรก แล้ววิ่งเข้า safe ของ fang ชุดที่ 2 ทิ้งวงและ stack\n"
     "แล้ว clone ของบอส กับหัวหมาป่า ยิงเส้นติดกัน: ทิ้งวงและ stack ชุดที่เหลือ (สลับ role) ใน safe\n"
     "Eminent / Revolutionary Reign มาพร้อมหัวหมาป่า 2 ตัวยิงเส้นตรง\n\n"
     "เริ่ม: spread เป็นรูป X แล้ว fang ชุดแรกโผล่",
     "Terrestrial Rage: fangs come twice\nWith them, circles on the T/H or the DPS, and a stack on the other role\n"
     "Wait in the first fangs' safe spot, then run into the second fangs' safe spot to drop circles and stack\n"
     "Then the boss's clones and the wolf heads fire lines one after the other: the other set (roles swapped) in their safe spots\n"
     "Eminent / Revolutionary Reign comes with two heads firing straight lines\n\n"
     "Start: spread in an X; the first fangs appear",
     strict=True, pic=33, scene=S.g33(), says=MD_PAIRS[0], says_en=MD_PAIRS[1])
step(P1, TR, "② วงหลบ fang ชุดแรก stack กลาง", "② Circles out of the first fangs, the stack in the middle",
     "role ที่มีวง: ออกนอกแนว fang ชุดแรก\nอีก role: stack ใกล้กลางลาน ในแนว fang ชุดที่ 2\n\nภาพนี้: T/H stack / DPS มีวง",
     "The role with circles: out of the first fangs' lines\nThe other role: stack near the middle, in the second fangs' line\n\nHere: T/H stack, the DPS have circles",
     strict=True, pic=34, scene=S.g34(), says=RAGE1[0], says_en=RAGE1[1],
     refs=[F("rage", NUKE1, 922, "Terrestrial Rage: fang 2 รอบ + วงกลมสีชมพูบน role หนึ่ง และ stack อีก role",
             "Terrestrial Rage: two rounds of fangs + pink circles on one role and a stack on the other")])
step(P1, TR, "③ fang ชุดที่ 2: หลบเข้ารอยชุดแรก", "③ The second fangs: into the first ones' ground",
     "fang ชุดที่ 2 ยิง\nทุกคนหลบเข้าแนวที่ fang ชุดแรกเพิ่งยิงไป",
     "The second fangs fire\nEveryone dodges into the lines the first fangs just fired",
     strict=True, pic=35, scene=S.g35(), says=RAGE1[0], says_en=RAGE1[1])
RAGE4 = says({**same("stack ที่ A", "Stack at A", ["D1", "D2", "D3", "D4"]),
              "MT": ("ทิ้งวง: หลัง clone ตะวันตก", "Circle: behind the west clone"), "H2": ("ทิ้งวง: หลัง clone ตะวันออก", "Circle: behind the east clone"),
              "H1": ("ทิ้งวง: หลัง clone ตะวันตกเฉียงใต้", "Circle: behind the south-west clone"),
              "ST": ("ทิ้งวง: หลัง clone ตะวันออกเฉียงใต้", "Circle: behind the south-east clone")})
step(P1, TR, "④ สลับ role: DPS stack ที่ A", "④ Roles swap: the DPS stack at A",
     "แล้วสลับ: DPS ได้ stack / T/H มีวง\nDPS: รวมที่ A\nT/H: ยืนหลัง clone (spread ตาม macro)",
     "Then they swap: the DPS stack, the T/H get circles\nDPS: gather at A\nT/H: behind a clone each (spread as the macro says)",
     strict=True, pic=36, scene=S.g36(), says=RAGE4[0], says_en=RAGE4[1])
step(P1, TR, "⑤-① วงลง: เตรียมหลบหัวหมาป่า", "⑤-① The circles go off: ready for the heads",
     "วงลง\nแล้วหัวหมาป่ายิงต่อทันที: เตรียมตัวไว้",
     "The circles go off\nThe wolf heads fire straight after: be ready",
     strict=True, pic=37, scene=S.g37(), says=RAGE4[0], says_en=RAGE4[1])
step(P1, TR, "⑤-② clone ไม่ตรง A: เลื่อนตามเข็มนาฬิกา", "⑤-② Clones not at A: shift clockwise",
     "บางครั้ง clone ไม่ได้อยู่ที่ A\nแบบนั้น: ทุกคนเลื่อนตามเข็มนาฬิกาไปช่องถัดไป",
     "Sometimes no clone stands at A\nThen everyone shifts clockwise to the next gap",
     strict=False, pic=38, scene=S.g38())
step(P1, TR, "⑥ หัวหมาป่า: ยืนหลังหัว", "⑥ The heads: stand behind them",
     "clone ยิงเสร็จ หัวหมาป่ายิงต่อทันที: ยืนหลังหัวหมาป่า\n\nตอนนี้บอสร่าย Eminent / Revolutionary Reign: ดูให้ออกว่าแบบไหน",
     "Straight after the clones, the heads fire: stand behind a head\n\nMeanwhile the boss casts Eminent / Revolutionary Reign: tell which",
     strict=False, pic=39, scene=S.g39(),
     refs=[F("rage-heads", NUKE1, 988, "หัวหมาป่ายิงเส้นตรงผ่านลาน: ยืนหลังหัว (บอสร่าย Reign ไปด้วย)",
             "The wolf heads fire lines across the arena: stand behind one (the boss casts a Reign meanwhile)")])
step(P1, TR, "⑦ Reign เริ่ม", "⑦ The Reign begins",
     "Reign เริ่ม: ดูจุดที่ clone และบอสจะลง แล้วหลบวง",
     "The Reign begins: watch where the clones and the boss land and dodge the circles",
     strict=False, pic=40, scene=S.g40())
step(P1, TR, "⑧ บอสพุ่งเส้นตรง", "⑧ The boss's dash",
     "Reign: บอสพุ่งเป็นเส้นตรง",
     "The Reign: the boss's straight dash",
     strict=False, pic=41, scene=S.g41())
step(P1, TR, "⑨ ท่าสุดท้าย + หัวหมาป่าโผล่", "⑨ The last hits + the heads appear",
     "ภาพนี้: Eminent (ตำแหน่งเดียวกับ Eminent ②)\nตอนนี้หัวหมาป่าโผล่: ดูให้ดีว่าอยู่ตรงไหน",
     "Here: Eminent (the spots of Eminent ②)\nThe heads appear now: note where they are",
     strict=["MT", "ST", "H1", "H2"], pic=42, scene=S.g08(), says=REIGN_SAYS[0], says_en=REIGN_SAYS[1])
step(P1, TR, "⑩ หัวหมาป่ายิงเส้นตรง", "⑩ The heads' lines",
     "Reign จบ หัวหมาป่ายิงเส้นตรงทันที: หลบ",
     "As soon as the Reign ends the heads fire straight lines: dodge",
     strict=False, pic=43, scene=S.g43())
RG_NOTE = ("ภาพ fang ชุดแรกทุกแบบ และตำแหน่งเริ่มของแต่ละคน\n"
           "spread รูป X ไว้ก่อน: ถ้า fang ชุดแรกทับ safe ของเรา ให้เลื่อนตามเข็มนาฬิกาไป safe ฝั่ง fang ชุดที่ 2\n"
           "fang ชุดแรกยิงแล้ว: เข้ารอยของชุดแรก")
RG_NOTE_EN = ("Every first-fang layout, with each player's starting spot\n"
              "Spread in an X first: if the first fangs cover your spot, move clockwise to the safe spot on the second fangs' side\n"
              "Once the first fangs fire, step into their ground")
for i, k in enumerate((44, 45, 46, 47), 1):
    step(P1, TR, f"แบบที่ {i}: fang ชุดแรก", f"Layout {i}: the first fangs",
         RG_NOTE, RG_NOTE_EN, strict=True, pic=k, scene=getattr(S, f"g{k}")())

BM = "Beckon Moonlight"
MOON = says({"MT": ("ทิ้งวง: แถวซ้ายสุด (ด้านที่โดนฟันเป็นเหนือ)", "Circle: leftmost in the row (the cleaved side as north)"),
             "H1": ("ทิ้งวง: ที่ 2 จากซ้าย", "Circle: second from the left"),
             "ST": ("ทิ้งวง: ที่ 3 จากซ้าย", "Circle: third from the left"),
             "H2": ("ทิ้งวง: ขวาสุด", "Circle: rightmost"),
             **same("stack ข้างบอส ใน safe", "Stack beside the boss, in the safe half", ["D1", "D2", "D3", "D4"])})
MOON2 = says({"D3": ("ทิ้งวง: แถวซ้ายสุด (ด้านที่โดนฟันเป็นเหนือ)", "Circle: leftmost in the row (the cleaved side as north)"),
              "D1": ("ทิ้งวง: ที่ 2 จากซ้าย", "Circle: second from the left"),
              "D2": ("ทิ้งวง: ที่ 3 จากซ้าย", "Circle: third from the left"),
              "D4": ("ทิ้งวง: ขวาสุด", "Circle: rightmost"),
              **same("stack ข้างบอส ใน safe", "Stack beside the boss, in the safe half", ["MT", "ST", "H1", "H2"])})
step(P1, BM, "① clone 4 ตัว", "① Four clones",
     "Beckon Moonlight: clone ถือดาบ 4 ตัวโผล่ เริ่มจากทิศใดทิศหนึ่ง (เหนือ ตะวันออก ใต้ ตะวันตก) ตามเข็มหรือทวนเข็มนาฬิกา\n"
     "แต่ละตัวฟันครึ่งลาน (half-room) ตามลำดับ\nAoE วงกลม / stack ลงแยก role 2 ชุด: ทิ้งใน safe\n\nภาพนี้: เริ่มที่ใต้ ไปตามเข็มนาฬิกา",
     "Beckon Moonlight: four sword-holding clones appear, from one side (N, E, S or W), clockwise or counter-clockwise\n"
     "Each cleaves half the arena (a half-room) in turn\nCircles / stacks by role come twice: take them in the safe half\n\nHere: from the south, clockwise",
     strict=False, pic=48, scene=S.g48(),
     refs=[F("moonlight", NUKE1, 1104, "Beckon Moonlight: clone ฟันครึ่งลาน + วงสีชมพู / stack: ทิ้งในครึ่งที่ safe",
             "Beckon Moonlight: a clone cleaves half the arena + pink circles / a stack: take them in the safe half")])
step(P1, BM, "②-① ทิ้งวงและ stack ใน safe ครั้งแรก", "②-① Circles and stack in the first safe half",
     "ทิ้งวงและ stack ใน safe ของการฟันครั้งแรก\nแถวทิ้งวง: นับด้านที่โดนฟันเป็นเหนือ แล้วเรียงจากตะวันตกไปตะวันออก\n"
     "MT/D3 · H1/D1 · ST/D2 · H2/D4\n\nภาพนี้: T/H มีวง DPS stack",
     "Circles and the stack go in the first cleave's safe half\nThe circles' row: take the cleaved side as north, then west to east\n"
     "MT/D3 · H1/D1 · ST/D2 · H2/D4\n\nHere: circles on the T/H, the DPS stack",
     strict=True, pic=49, scene=S.g49(), says=MOON[0], says_en=MOON[1])
step(P1, BM, "②-② ถ้า T/H stack DPS มีวง", "②-② If the T/H stack and the DPS have circles",
     "แบบนี้ T/H stack / DPS มีวง\nDPS เรียงแถวเดิม (D3 · D1 · D2 · D4)",
     "Here the T/H stack, the DPS have circles\nThe DPS take the same row (D3 · D1 · D2 · D4)",
     strict=True, pic=50, scene=S.g50(), says=MOON2[0], says_en=MOON2[1])
step(P1, BM, "④ ฟันครึ่งลานทีละตัว", "④ The cleaves one by one",
     "clone ฟันครึ่งลานไปทีละตัว\n\nภาพนี้: เริ่มที่ใต้ ไปตามเข็มนาฬิกา",
     "The clones cleave half the arena one after another\n\nHere: from the south, clockwise",
     strict=False, pic=51, scene=S.g51())
step(P1, BM, "⑤ ตัวที่ 2", "⑤ The second",
     "clone ตัวที่ 2 ฟันครึ่งลาน",
     "The second clone cleaves",
     strict=False, pic=52, scene=S.g52())
step(P1, BM, "⑥ ตัวที่ 3: คิดถึง safe ตัวที่ 4", "⑥ The third: think of the fourth's safe half",
     "clone ตัวที่ 3 ฟันครึ่งลาน\nตอนนี้นึกถึง safe ของตัวที่ 4 ไว้ แล้วเดินไปที่ spread",
     "The third clone cleaves\nNow have the fourth's safe half in mind and head for your spread spot",
     strict=False, pic=53, scene=S.g53())
step(P1, BM, "⑦ ตัวที่ 4 + วงและ stack ครั้งที่ 2", "⑦ The fourth + the second circles and stack",
     "พร้อมกับ clone ตัวที่ 4: วงและ stack ครั้งที่ 2 ลง\nrole ที่ครั้งแรกมีวง: ครั้งนี้ stack\nrole ที่ครั้งแรก stack: ครั้งนี้มีวง",
     "With the fourth clone come the second circles and stack\nThe role with circles the first time stacks now\nThe role that stacked has the circles now",
     strict=True, pic=54, scene=S.g54(), says=MOON2[0], says_en=MOON2[1])
step(P1, BM, "⑧ หัวหมาป่ายิงรูป X: ขอบ 4 ทิศ safe", "⑧ The heads fire an X: the four edges are safe",
     "ทันทีหัวหมาป่ายิงเส้นตรงเป็นรูป X\nขอบลานที่เหนือ ตะวันออก ใต้ ตะวันตก safe เสมอ\n\n"
     "ตอนนี้บอสร่าย Stonefang / Windfang: อยู่ safe ที่ไปตำแหน่ง spread ต่อได้ง่าย\n(เช่น ST ใช้ safe ใต้ จะไปตำแหน่งถัดไปได้ง่าย)",
     "At once the heads fire straight lines in an X\nThe edges at north, east, south and west are always safe\n\n"
     "Meanwhile the boss casts Stonefang / Windfang: pick the safe spot nearest your next spread spot\n(ST, for one, takes the south one)",
     strict=False, pic=55, scene=S.g55(),
     refs=[F("moonlight-heads", NUKE1, 1188, "หัวหมาป่ายิงเส้นตรงเป็นรูป X: ขอบลานที่ A B C D safe",
             "The wolf heads fire lines in an X: the edges at A B C D are safe")])
step(P1, BM, "⑨ Stonefang / Windfang", "⑨ Stonefang / Windfang",
     "Stonefang / Windfang ลง: ครั้งนี้เป็นธาตุที่ครั้งแรกยังไม่ได้ใช้\n\nภาพนี้: Windfang + กากบาท\n\n"
     "ตรงนี้มี 2-minute burst สุดท้ายของช่วงแรก\n\nwipe ง่ายมาก: จำ Beckon Moonlight ถึง Stonefang / Windfang เป็นชุดเดียว\n"
     "ท่าสุดท้ายเดินไปตาม marker ที่ตัวเองใช้ (เช่น H2 ใช้แค่ระหว่าง marker 2 ถึง B)",
     "Stonefang / Windfang goes off: this time the element not used the first time\n\nHere: Windfang + a cross\n\n"
     "The first half's last 2-minute burst comes here\n\nAn easy wipe: learn Beckon Moonlight through to Stonefang / Windfang as one set\n"
     "For the last one, move by the markers you use (H2, for one, only uses marker 2 to B)",
     strict=True, pic=56, scene=S.g03(), says=WIND_SAYS[0], says_en=WIND_SAYS[1])
step(P1, "DPS check", "ไปให้ถึงช่วงหลัง", "Getting to the second half",
     "สำคัญที่สุด: เล่นช่วงแรกให้นิ่ง\nMillennial Decay, Terrestrial Rage, Beckon Moonlight พลาดบ่อยที่สุด: ซ้อมให้คล่อง\n"
     "DPS: อย่าโดน Damage Down จากการพลาด และอย่าให้ GCD ว่าง\n\n"
     "LB:\nถ้าจะผ่านช่วงแรกไปซ้อมช่วงหลัง: ใช้ LB3 ในช่วงแรกเลย\nเกณฑ์ (LB3): HP บอสเหลือราว 47-48% ก่อน add\n\n"
     "ถ้าจะเคลียร์: LB133 ก็ได้ (ช่วงแรก LB1 ช่วงหลัง LB3 2 ครั้ง)\nช่วงแรกต้องตีเองมากขึ้น: HP บอสเหลือราว 45% ก่อน add\n\n"
     "ของดีขึ้นทุกสัปดาห์: ผ่านง่ายขึ้นเรื่อย ๆ",
     "Most important: make the first half steady\nMillennial Decay, Terrestrial Rage and Beckon Moonlight go wrong most: practise them\n"
     "DPS: no Damage Down from mistakes, and keep your GCD rolling\n\n"
     "LB:\nTo get past the first half and practise the second: use LB3 in the first half\nThe mark (with LB3): the boss at about 47-48% just before the adds\n\n"
     "To clear: LB133 works too (LB1 in the first half, LB3 twice in the second)\nThe first half then rests on your own damage: about 45% before the adds\n\n"
     "Gear gets better each week and it gets easier",
     strict=False)

# ------------------------------------------------------------------ second half
QUAKE = says({**same("stack เกาะตะวันตก (ด้านหน้า ใกล้บอส)", "Stack on the west island (at the front, near the boss)", ["MT", "H1", "D1", "D3"]),
              **same("stack เกาะตะวันออก (ด้านหน้า ใกล้บอส)", "Stack on the east island (at the front, near the boss)", ["ST", "H2", "D2", "D4"])})
step(P2, "Quake III", "stack ที่ Healer 2 คน แยกเกาะ", "Stacks on both healers, on separate islands",
     "Quake III: stack เวทมนตร์ที่ Healer 2 คน\nโดนทั้งเกาะ: Healer ต้องอยู่คนละเกาะ (เกาะที่อยู่ถัดจากเกาะหลักไปตะวันตก / ตะวันออก)\n"
     "ต่อจากนี้ Quake III ใช้เกาะตะวันตก (กลุ่ม MT) และเกาะตะวันออก (กลุ่ม ST)\n\n"
     "ยืนด้านหน้า (ชิดฝั่งบอส): ไม่หลุดระยะ mitigate และ heal ของ Healer อีกเกาะ\n\n"
     "ถ้ารับไม่ถึง 4 คน ดาเมจพุ่ง: ถ้าคนไม่พอ ให้รับคนเดียวเสียไปคนเดียว",
     "Quake III: magic stacks on both healers\nIt hits the whole island: the healers stand on different islands (one step west / east of the base island)\n"
     "From here on Quake III is taken on the west island (MT's group) and the east island (ST's group)\n\n"
     "Stand at the front (the boss's side): stay inside the other island's healer's mitigation and heals\n\n"
     "Under four people the damage soars: if you are short, let one take it alone and lose only one",
     strict=True, pic=57, scene=S.g57(), says=QUAKE[0], says_en=QUAKE[1],
     refs=[F("quake", NUKE2, 68, "Quake III: stack ที่ Healer 2 คน กลุ่ม MT เกาะตะวันตก กลุ่ม ST เกาะตะวันออก (แผนภาพของ Nukemaru)",
             "Quake III: stacks on the two healers, MT's group west island, ST's east (Nukemaru's board)")])
UR = "Ultraviolent Ray"
RAY = says({"MT": ("เกาะตะวันตก แถวบนสุด", "West island, top of the line"), "D3": ("เกาะตะวันตก ที่ 2", "West island, second"),
            "D1": ("เกาะตะวันตก ที่ 3", "West island, third"), "H1": ("เกาะตะวันตก ล่างสุด", "West island, bottom"),
            "ST": ("เกาะตะวันออก แถวบนสุด", "East island, top of the line"), "D4": ("เกาะตะวันออก ที่ 2", "East island, second"),
            "D2": ("เกาะตะวันออก ที่ 3", "East island, third"), "H2": ("เกาะตะวันออก ล่างสุด", "East island, bottom")})
step(P2, UR, "① เรียงแถวก่อนร่าย", "① Line up before the cast",
     "Ultraviolent Ray: marker สีฟ้าลง 5 คน\nแต่ละคนโดนยิงเวทมนตร์ทั้งเกาะที่ตัวเองอยู่: คนติด marker แยกไปคนละเกาะ\n"
     "พร้อมกัน funnel หลังแต่ละเกาะยิงครึ่งเกาะ (half-room): ดูตำแหน่ง funnel แล้วหลบ\n\n"
     "ก่อนร่าย: เรียงแถวบนเกาะตะวันตก / ตะวันออก\nจากเหนือลงใต้: Tank > Range DPS > Melee DPS > Healer",
     "Ultraviolent Ray: blue markers on five players\nEach marked player's whole island takes a magic hit: the marked go to separate islands\n"
     "With it, the funnel behind each island fires half of it (a half-room): check the funnels and dodge\n\n"
     "Before the cast: line up on the west / east islands\nNorth to south: tank > ranged DPS > melee DPS > healer",
     strict=True, pic=58, scene=S.g58(), says=RAY[0], says_en=RAY[1])
step(P2, UR, "② funnel + marker", "② The funnels + the markers",
     "funnel โผล่รอบนอก และ marker ลงผู้เล่น",
     "Funnels appear round the outside, and the markers go on players",
     strict=True, pic=59, scene=S.g59(), says=RAY[0], says_en=RAY[1],
     refs=[F("ray", NUKE2, 95, "Ultraviolent Ray: funnel หลังเกาะยิงครึ่งเกาะ + marker สีฟ้า 1 คนต่อเกาะ",
             "Ultraviolent Ray: the funnels behind the islands fire half of each + one blue marker per island")])
RAYMOVE = says({"MT": ("ติด marker เป็นคนเหนือสุด: ไปเกาะเหนือ", "Northmost marked: go to the north island"),
                "ST": ("ติด marker เป็นคนเหนือสุด: ไปเกาะเหนือ", "Northmost marked: go to the north island"),
                "D3": ("ติด marker ตรงกลาง (3 คน): อยู่ที่เดิม", "Middle of three marked: stay"),
                "H1": ("ติด marker ใต้สุด (3 คน): ไปเกาะหลัก (ใต้)", "Southmost of three: go to the base island (south)"),
                "H2": ("ติด marker ใต้สุด (2 คน): อยู่ที่เดิม", "Southmost of two: stay"),
                **same("ไม่มี marker: อยู่ที่เดิม", "No marker: stay", ["D1", "D2", "D4"])})
step(P2, UR, "③ คนละเกาะ 1 marker", "③ One marker per island",
     "ย้ายให้แต่ละเกาะมี marker 1 อัน\n\nภาพนี้: ฝั่งตะวันตกมี 3 / ฝั่งตะวันออกมี 2",
     "Move so each island holds one marker\n\nHere: three on the west, two on the east",
     strict=True, pic=60, scene=S.g60(), says=RAYMOVE[0], says_en=RAYMOVE[1])
step(P2, UR, "④ ยิง", "④ It goes off",
     "funnel ยิงครึ่งเกาะ พร้อมกับ marker ยิงทั้งเกาะ: จบ",
     "The funnels fire their halves as the markers hit their islands: done",
     strict=True, pic=61, scene=S.g61(), says=RAYMOVE[0], says_en=RAYMOVE[1])
step(P2, UR, "ดูยังไงว่าใครย้าย", "Who moves",
     "กลุ่ม MT / กลุ่ม ST แยกเกาะตะวันตก / ตะวันออก เรียงจากเหนือ: Tank > Range DPS > Melee DPS > Healer\n"
     "นับ marker บนเกาะตัวเอง แล้วรู้เลยว่าย้ายหรืออยู่\n\n"
     "marker 3 อัน:\nคนเหนือสุด: ไปเกาะเหนือ\nคนกลาง: อยู่ที่เดิม\nคนใต้สุด: ไปเกาะหลัก (ใต้)\n\n"
     "marker 2 อัน:\nคนเหนือ: ไปเกาะเหนือ\nคนใต้: อยู่ที่เดิม",
     "MT's / ST's groups on the west / east islands, north to south: tank > ranged DPS > melee DPS > healer\n"
     "Count the markers on your island and you know whether to move\n\n"
     "Three markers:\nThe northmost: to the north island\nThe middle: stay\nThe southmost: to the base island (south)\n\n"
     "Two markers:\nThe northern: to the north island\nThe southern: stay",
     strict=False, scene=S.g62(), pic=62)
step(P2, "Twinbite", "Tank buster: MT เกาะตะวันตก ST เกาะตะวันออก", "Tank busters: MT west island, ST east island",
     "Twinbite: ท่าแรงที่ enmity อันดับ 1 และ 2\nโดนทั้งเกาะ: ต้องอยู่คนละเกาะ\n\n"
     "ลงที่ enmity อันดับ 1-2 ไม่ใช่ที่ Tank: ST ต้องรักษา enmity อันดับ 2 ไว้ตลอด\n\n"
     "ตำแหน่ง: MT เกาะตะวันตก / ST เกาะตะวันออก / คนอื่นเกาะหลัก",
     "Twinbite: heavy hits on the top two in enmity\nIt hits a whole island: they must be on separate islands\n\n"
     "It goes to the top two in enmity, not to the tanks: ST keeps second place in enmity all the time\n\n"
     "Spots: MT on the west island / ST on the east island / everyone else on the base island",
     strict=False,
     refs=[F("twinbite", NUKE2, 172, "Twinbite: Tank 2 คนรับคนละเกาะ (ซ้ายขวาของเกาะหลัก)",
             "Twinbite: the two tanks take it on separate islands (left and right of the base island)")])
step(P2, "Hero's Blow", "ครึ่งลานจากฝั่งดาบ + วงกลม / donut", "A half-room from the sword side + a circle / donut",
     "Hero's Blow: บอสฟันครึ่งลาน + fang รอบบอสยิงวงกลม หรือ donut\n"
     "ครึ่งลาน: มาจากฝั่งที่บอสเงื้อดาบ\nวงกลม / donut: ดูทิศที่ fang รอบบอสหัน\n\n"
     "วงกลมและ donut กว้างมาก: วงกลม ออกห่างให้พอ / donut เข้าใกล้ให้พอ",
     "Hero's Blow: the boss cleaves half the floor + the fangs round him fire a circle or a donut\n"
     "The half: from the side he raises his sword\nCircle or donut: read which way the fangs round him point\n\n"
     "The circle and the donut are big: get well out for the circle, well in for the donut",
     strict=False,
     refs=[F("heros-blow", NUKE2, 202, "Hero's Blow: ครึ่งลานมาจากฝั่งที่บอสเงื้อดาบ (ในวง) + fang รอบบอสยิงวงกลม หรือ donut",
             "Hero's Blow: half the floor from the side the sword is raised (ringed) + the fangs fire a circle or a donut")])
step(P2, "Mooncleaver", "ทำลายเกาะ: ไปเกาะหลักก่อน", "Breaking an island: gather on the base island first",
     "Mooncleaver: ทำลายเกาะที่ผู้เล่นคนหนึ่ง (สุ่ม) ยืนอยู่\n\n"
     "ก่อนร่าย: ทุกคนรวมที่เกาะใต้ (เกาะหลัก)\nเริ่มร่าย: กลุ่ม MT ไปฝั่งตะวันตก กลุ่ม ST ไปฝั่งตะวันออก (มองบอส)\n\n"
     "เตรียมท่าต่อไป: Tank ยืนเกาะที่ติดกับเกาะใต้ที่ถูกทำลาย\nอีก 6 คน: ยืนเกาะที่ติดกับเกาะของ Tank",
     "Mooncleaver: destroys the island a random player stands on\n\n"
     "Before the cast: everyone on the south (base) island\nWhen it starts: MT's group goes west, ST's group east (facing the boss)\n\n"
     "Ready for what's next: the tanks on the islands next to the broken south island\nThe other six on the islands next to the tanks'",
     strict=False,
     refs=[F("mooncleaver", NUKE2, 258, "Mooncleaver: ก่อนร่าย ทุกคนรวมที่เกาะหลัก แล้วแยกซ้ายขวาตามกลุ่ม",
             "Mooncleaver: everyone on the base island before the cast, then split left and right by group")])
EP = "Elemental Purge"
step(P2, EP, "① ยืนตามเกาะหลัง Mooncleaver", "① On the islands after Mooncleaver",
     "Elemental Purge (แบบหลัก: Tank 2 คนรับ AoE และ debuff)\nmarker ลง Tank 1 คน และอีก 1 คนจาก DPS / Healer 6 คน\n"
     "marker ของ DPS / Healer เป็น stack: 6 คนที่ไม่ใช่ Tank รับด้วยกัน\nTank ที่ติด marker: AoE วงกลมใหญ่ อยู่เกาะเดิม\n"
     "พร้อมกัน enmity อันดับ 1 โดน bind + cone ใหญ่ (ไม่ร่าย)\n\nเริ่ม: หลัง Mooncleaver ยืนเกาะตามภาพ",
     "Elemental Purge (the usual way: the two tanks take the AoE and the debuff)\nMarkers on one tank and on one of the six DPS / healers\n"
     "The DPS / healer marker is a stack: the six non-tanks take it together\nThe marked tank: a huge circle, stays on his island\n"
     "With it the top of the enmity list is bound + hit by a huge cone (no cast)\n\nStart: after Mooncleaver, on the islands as shown",
     strict=True, pic=63, scene=S.g63(),
     refs=[F("purge", NUKE2, 300, "Elemental Purge: Tank ติด marker วงกลมใหญ่ (เขียว) + cone ที่ enmity อันดับ 1 (ฟ้า) (แผนภาพของ Nukemaru)",
             "Elemental Purge: the marked tank's huge circle (green) + the cone on the top of enmity (blue) (Nukemaru's board)")])
EP_SAYS = says({"MT": ("ติด marker: อยู่เกาะเดิม / ไม่ติด: Provoke ขึ้น enmity อันดับ 1", "Marked: stay / not marked: Provoke to the top"),
                "ST": ("ติด marker: อยู่เกาะเดิม / ไม่ติด: Provoke ขึ้น enmity อันดับ 1", "Marked: stay / not marked: Provoke to the top"),
                **same("ไปเกาะที่ติดกับ Tank ที่ติด marker: stack", "Go to the island next to the marked tank: stack", ["H1", "H2", "D1", "D2", "D3", "D4"])})
step(P2, EP, "② marker: ไปเกาะข้าง Tank ที่ติด", "② The markers: to the island beside the marked tank",
     "Elemental Purge ร่าย: marker ลง\nทุกคนที่ไม่ใช่ Tank: ไปเกาะที่ติดกับ Tank ที่ติด marker\nTank ที่ไม่ติด: Provoke ขึ้นเป็น enmity อันดับ 1\n\n"
     "Tank 2 คนขยับเข้าหากันนิดหน่อย จะ heal ทั้งคู่ได้ง่ายขึ้น",
     "Elemental Purge is cast: the markers go out\nEveryone but the tanks: to the island next to the marked tank\nThe unmarked tank: Provoke to the top of the list\n\n"
     "The tanks edging a little toward each other makes heals easier to share",
     strict=True, pic=64, scene=S.g64(), says=EP_SAYS[0], says_en=EP_SAYS[1])
step(P2, EP, "③ ลง: วงกลมใหญ่ + stack + cone", "③ It goes off: the circle + the stack + the cone",
     "Elemental Purge ลง\nTank ที่ติด marker: วงกลมใหญ่ (อย่าให้โดน DPS / Healer)\nDPS ที่ติด marker: stack\nenmity อันดับ 1: cone + bind\n\n"
     "จำง่าย: DPS / Healer ไปเกาะข้าง Tank ที่ติด marker\nเจ็บมาก: ใช้ mitigate",
     "Elemental Purge goes off\nThe marked tank: the huge circle (keep it off the DPS / healers)\nThe marked DPS: the stack\nThe top of the list: the cone + bind\n\n"
     "In short: DPS / healers go to the island beside the marked tank\nIt hurts: mitigate",
     strict=True, pic=65, scene=S.g65(), says=EP_SAYS[0], says_en=EP_SAYS[1])
GALE =says({**same("เกาะตะวันตก (คู่ MT/H1)", "West island (MT/H1)", ["MT", "H1"]), **same("เกาะตะวันออก (คู่ ST/H2)", "East island (ST/H2)", ["ST", "H2"]),
             **same("เกาะตะวันตกเฉียงเหนือ (คู่ D1/D3)", "North-west island (D1/D3)", ["D1", "D3"]),
             **same("เกาะตะวันออกเฉียงเหนือ (คู่ D2/D4)", "North-east island (D2/D4)", ["D2", "D4"])})
step(P2, EP, "ต่อไป: ไปตำแหน่ง Prowling Gale", "Next: to the Prowling Gale spots",
     "Elemental Purge จบ\nต่อด้วย Prowling Gale: ไปตำแหน่งของตัวเอง",
     "Elemental Purge is over\nProwling Gale is next: go to your spot",
     strict=True, pic=66, scene=S.g66(), says=GALE[0], says_en=GALE[1])
step(P2, "Prowling Gale", "tower 2 คน เกาะละอัน", "A two-man tower on each island",
     "Prowling Gale: tower 2 คน 1 อันบนแต่ละเกาะ (4 เกาะ)\nspread ตามตำแหน่งที่กำหนด แล้วเข้า tower\n\n"
     "tower ลงแล้ว: DPS รีบไปเกาะที่ T/H เข้า tower (เตรียมท่าต่อไป)",
     "Prowling Gale: a two-man tower on each of the four islands\nSpread to your set spot and take your tower\n\n"
     "Once they go off: the DPS go at once to the T/H's islands (ready for what's next)",
     strict=True, pic=67, scene=S.g67(), says=GALE[0], says_en=GALE[1],
     refs=[F("gale", NUKE2, 364, "Prowling Gale: tower 2 คนบนเกาะละอัน",
             "Prowling Gale: a two-man tower on each island")])

TT2 = "Twofold Tempest"
TT_NOTE = ("Rise of the Howling Wind: debuff ห้ามใช้ portal ระหว่างเกาะยาวขึ้นเป็น 7 วินาที แล้วตามด้วย Twofold Tempest\n"
           "ร่ายเริ่ม: tether ลงคนหนึ่ง (สุ่ม)\ntether: stack 2 คน + วงกลมรูปโดมที่ขยายจากจุดที่ลง: รับที่ขอบนอกของเกาะ\n"
           "ตอน tether ลง: stack 2 คนที่คนใกล้บอสที่สุดด้วย (ล่อเส้นตรง)\nทำ tether + stack ใกล้บอส พร้อมกัน 4 ครั้ง\n\n"
           "tether: T/H รับก่อน ส่งผ่าน DPS ไปจนถึง T/H อีกฝั่ง (แบบผลัด)")
TT_NOTE_EN = ("Rise of the Howling Wind: the island-portal lockout debuff grows to 7 seconds, then Twofold Tempest\n"
              "As the cast starts a tether goes on a random player\nThe tether: a two-man stack + a dome-shaped circle growing from where it lands: take it at the island's outer edge\n"
              "As the tether lands, the two nearest the boss get a two-man hit too (baiting a line)\nTether + near-boss hit together, four times\n\n"
              "The tether: the T/H take it first, then pass it via the DPS to the T/H on the far side (a relay)")
TSIDE = says({**same("เกาะตะวันตก (กลุ่ม MT)", "West island (MT's group)", ["MT", "H1", "D1", "D3"]),
              **same("เกาะตะวันออก (กลุ่ม ST)", "East island (ST's group)", ["ST", "H2", "D2", "D4"])})
step(P2, TT2, "ST ก่อน ①: รวมเกาะซ้ายขวา", "ST first ①: gather left and right",
     TT_NOTE + "\n\ntower ของ Prowling Gale จบ: กลุ่ม MT เกาะตะวันตก กลุ่ม ST เกาะตะวันออก",
     TT_NOTE_EN + "\n\nAfter Prowling Gale's towers: MT's group on the west island, ST's group on the east",
     strict=True, pic=68, scene=S.g68(), says=TSIDE[0], says_en=TSIDE[1],
     refs=[F("tempest", NUKE2, 542, "Twofold Tempest: tether ส่งต่อกันข้ามเกาะ + stack 2 คนที่ขอบนอกเกาะ (ขวา: แผนภาพของ Nukemaru)",
             "Twofold Tempest: the tether passed island to island + a two-man stack at the outer edge (right: Nukemaru's board)")])
step(P2, TT2, "ST ก่อน ②: tether ลงฝั่งไหน", "ST first ②: which side has the tether",
     "Twofold Tempest ร่าย: ดูว่า tether ลงฝั่งเราไหม\nภาพนี้: ลงฝั่ง ST",
     "Twofold Tempest is cast: see whether the tether is on your side\nHere: ST's side",
     strict=True, pic=69, scene=S.g69(), says=TSIDE[0], says_en=TSIDE[1])
ST3 = says({**same("ขึ้นเกาะเหนือถัดไป (ตะวันตกเฉียงเหนือ)", "Up to the next island north (north-west)", ["D1", "D3"]),
            **same("ขึ้นเกาะเหนือถัดไป (ตะวันออกเฉียงเหนือ)", "Up to the next island north (north-east)", ["D2", "D4"]),
            **same("อยู่เกาะตะวันตก", "Stay on the west island", ["MT", "H1"]), **same("อยู่เกาะตะวันออก (ถือ tether)", "Stay on the east island (with the tether)", ["ST", "H2"])})
step(P2, TT2, "ST ก่อน ③: DPS ขึ้นเกาะเหนือ", "ST first ③: the DPS go up an island",
     "DPS ขึ้นไปเกาะเหนือถัดไป",
     "The DPS move up one island",
     strict=True, pic=70, scene=S.g70(), says=ST3[0], says_en=ST3[1])
step(P2, TT2, "ST ก่อน ④: D1/D3 ล่อเส้น tether stack หลังเกาะ", "ST first ④: D1/D3 bait, the tether stacks at the back",
     "D1 กับ D3 เข้าใกล้บอส ล่อเส้นตรง\nคนถือ tether: stack ที่ด้านหลังเกาะตัวเอง",
     "D1 and D3 go near the boss to bait the line\nThe tethered pair stack at the back of their island",
     strict=True, pic=71, scene=S.g71(),
     says={"D1": "เข้าใกล้บอส ล่อเส้นตรง", "D3": "เข้าใกล้บอส ล่อเส้นตรง", "ST": "stack tether หลังเกาะตะวันออก",
           "H2": "stack tether หลังเกาะตะวันออก", "MT": "อยู่เกาะตะวันตก", "H1": "อยู่เกาะตะวันตก", "D2": "อยู่เกาะตะวันออกเฉียงเหนือ",
           "D4": "อยู่เกาะตะวันออกเฉียงเหนือ"},
     says_en={"D1": "Near the boss: bait the line", "D3": "Near the boss: bait the line", "ST": "Stack the tether at the back of the east island",
              "H2": "Stack the tether at the back of the east island", "MT": "On the west island", "H1": "On the west island",
              "D2": "On the north-east island", "D4": "On the north-east island"})
step(P2, TT2, "ST ก่อน ⑤: ST/H2 ส่ง tether MT/H1 ล่อเส้น", "ST first ⑤: ST/H2 pass the tether, MT/H1 bait",
     "ST กับ H2 ขึ้นเกาะเหนือถัดไป ส่ง tether ให้ D2/D4\nMT กับ H1 เข้าใกล้บอสไว้ (ล่อเส้นตรงครั้งต่อไป)",
     "ST and H2 go up an island and pass the tether to D2/D4\nMT and H1 move near the boss (they bait the next line)",
     strict=True, pic=72, scene=S.g72())
step(P2, TT2, "ST ก่อน ⑥: เส้นตรง + stack tether", "ST first ⑥: the line + the tether stack",
     "เส้นตรงและ stack tether ลงแบบเดียวกับ ④\nST กับ H2: รอบน portal (ระวังอย่าแย่ง tether กลับ)",
     "The line and the tether stack go off as in ④\nST and H2: wait on the portal (careful not to take the tether back)",
     strict=True, pic=73, scene=S.g73())
step(P2, TT2, "ST ก่อน ⑦: D2/D4 ส่ง tether ST/H2 ล่อเส้น", "ST first ⑦: D2/D4 pass the tether, ST/H2 bait",
     "D2 กับ D4 ไปเกาะข้าง ๆ ส่ง tether ให้ D1/D3\nST กับ H2 กลับเกาะตัวเอง เตรียมล่อเส้นตรง",
     "D2 and D4 go to the next island and pass the tether to D1/D3\nST and H2 go back to their island, ready to bait the line",
     strict=True, pic=74, scene=S.g74())
step(P2, TT2, "ST ก่อน ⑧: เส้นตรง + stack tether", "ST first ⑧: the line + the tether stack",
     "เส้นตรงและ stack tether ลง\nD2 กับ D4 กลับเกาะประจำ",
     "The line and the tether stack go off\nD2 and D4 go back to their island",
     strict=True, pic=75, scene=S.g75())
step(P2, TT2, "ST ก่อน ⑨: ส่ง tether + เตรียมล่อเส้น", "ST first ⑨: pass the tether + ready to bait",
     "D1/D3 ส่ง tether ให้ MT/H1\nD2/D4 เตรียมล่อเส้นตรง",
     "D1/D3 pass the tether to MT/H1\nD2/D4 get ready to bait the line",
     strict=True, pic=76, scene=S.g76())
step(P2, TT2, "ST ก่อน ⑩: tether ครั้งสุดท้าย", "ST first ⑩: the last tether",
     "stack tether ครั้งสุดท้าย และเส้นตรง",
     "The last tether stack and line",
     strict=True, pic=77, scene=S.g77())
step(P2, TT2, "⑪ กลับเกาะหลัก", "⑪ Back to the base island",
     "ทุกคนกลับไปเกาะใต้ (เกาะหลัก)\n\nส่ง tether ต่อกันเป็นผลัด ตามที่ macro กำหนด\nคนที่ได้หน้าที่: เข้าใกล้บอสล่อเส้นตรง",
     "Everyone back to the south (base) island\n\nThe tether is passed on as a relay, as the macro sets\nThose on duty go near the boss to bait the line",
     strict=False, pic=78, scene=S.g78())
MT3 = says({**same("ขึ้นเกาะเหนือถัดไป (ตะวันตกเฉียงเหนือ)", "Up to the next island north (north-west)", ["D1", "D3"]),
            **same("ขึ้นเกาะเหนือถัดไป (ตะวันออกเฉียงเหนือ)", "Up to the next island north (north-east)", ["D2", "D4"]),
            **same("อยู่เกาะตะวันตก (ถือ tether)", "Stay on the west island (with the tether)", ["MT", "H1"]),
            **same("อยู่เกาะตะวันออก", "Stay on the east island", ["ST", "H2"])})
step(P2, TT2, "MT ก่อน ①: tether ลงฝั่ง MT", "MT first ①: the tether on MT's side",
     "รวมเกาะซ้ายขวา: tether ลงฝั่ง MT",
     "Gathered left and right: the tether is on MT's side",
     strict=True, pic=79, scene=S.g79(), says=TSIDE[0], says_en=TSIDE[1])
step(P2, TT2, "MT ก่อน ②: DPS ขึ้นเกาะเหนือ", "MT first ②: the DPS go up an island",
     "DPS ขึ้นไปเกาะเหนือถัดไป",
     "The DPS move up one island",
     strict=True, pic=80, scene=S.g80(), says=MT3[0], says_en=MT3[1])
step(P2, TT2, "MT ก่อน ③: MT/H1 stack หลังเกาะ D2/D4 ล่อเส้น", "MT first ③: MT/H1 stack at the back, D2/D4 bait",
     "MT กับ H1: stack tether ที่ด้านหลังเกาะ\nD2 กับ D4: เข้าใกล้บอส ล่อเส้นตรง",
     "MT and H1: stack the tether at the back of their island\nD2 and D4: near the boss to bait the line",
     strict=True, pic=81, scene=S.g81())
step(P2, TT2, "MT ก่อน ④: ส่งให้ D1/D3 ST/H2 ล่อเส้น", "MT first ④: pass to D1/D3, ST/H2 bait",
     "คนถือ tether จาก ③ (MT/H1) ส่ง tether ให้ D1/D3\nST กับ H2 ล่อเส้นตรง",
     "The tethered pair from ③ (MT/H1) pass it to D1/D3\nST and H2 bait the line",
     strict=True, pic=82, scene=S.g82())
step(P2, TT2, "MT ก่อน ⑤: stack tether + เส้นตรง", "MT first ⑤: the tether stack + the line",
     "stack tether และเส้นตรงลง",
     "The tether stack and the line go off",
     strict=True, pic=83, scene=S.g83())
step(P2, TT2, "MT ก่อน ⑥: D1/D3 ส่ง tether MT/H1 ล่อเส้น", "MT first ⑥: D1/D3 pass the tether, MT/H1 bait",
     "D1 กับ D3 ไปเกาะของ D2/D4 ส่ง tether ให้\nMT กับ H1 กลับเกาะตัวเอง ล่อเส้นตรง",
     "D1 and D3 go to D2/D4's island and pass the tether\nMT and H1 go back to their island and bait the line",
     strict=True, pic=84, scene=S.g84())
step(P2, TT2, "MT ก่อน ⑦: ลง", "MT first ⑦: it goes off",
     "ทุกอย่างลง",
     "Everything goes off",
     strict=True, pic=85, scene=S.g85())
step(P2, TT2, "MT ก่อน ⑧: ส่งให้ ST/H2 D1/D3 ล่อเส้น", "MT first ⑧: pass to ST/H2, D1/D3 bait",
     "D2/D4 ส่ง tether สุดท้ายให้ ST/H2\nD1 กับ D3 กลับเกาะตัวเอง ล่อเส้นตรง",
     "D2/D4 pass the last tether to ST/H2\nD1 and D3 go back to their island and bait the line",
     strict=True, pic=86, scene=S.g86())
step(P2, TT2, "MT ก่อน ⑨: ครั้งสุดท้าย", "MT first ⑨: the last one",
     "ครั้งสุดท้ายลง\n\ntether ลงฝั่ง MT หรือฝั่ง ST ลำดับที่โดนจะต่างกัน",
     "The last one goes off\n\nWith the tether on MT's side or ST's, the order you are hit in differs",
     strict=True, pic=87, scene=S.g87())
step(P2, TT2, "ทำอะไรรอบไหน", "What each round asks",
     "Tank / Healer:\ntether ฝั่งเรา: ถือ tether > ส่งต่อ > เข้าใกล้ > ออกห่าง\ntether ไม่ใช่ฝั่งเรา: ออกห่าง > เข้าใกล้ > ออกห่าง > ถือ tether\n\n"
     "DPS:\ntether ฝั่งเรา: ออกห่าง > ถือ tether > ส่งต่อ > เข้าใกล้\ntether ไม่ใช่ฝั่งเรา: เข้าใกล้ > ออกห่าง > ถือ tether > ส่งต่อ\n\n"
     "จำง่าย: T/H ถือ tether ครั้งแรกกับครั้งสุดท้าย / DPS ถือครั้งที่ 2-3\n\n"
     "คนส่ง tether: Melee ที่ขยับง่ายดีที่สุด (Range ก็ได้)",
     "Tanks / healers:\nTether on your side: hold > pass > go near > stay away\nTether on the other side: stay away > go near > stay away > hold\n\n"
     "DPS:\nTether on your side: stay away > hold > pass > go near\nTether on the other side: go near > stay away > hold > pass\n\n"
     "In short: the T/H hold it first and last, the DPS second and third\n\n"
     "Passing the tether is easiest for the mobile melee (ranged can too)",
     strict=False)
step(P2, TT2, "auto-attack เจ็บ: ดูแลด้วย", "The auto-attacks hurt: look after them",
     "ระหว่าง Twofold Tempest บอสตี auto-attack ใส่ Tank 2 คนตลอด\nใช้ mitigate สั้น ๆ และ heal ให้ทัน\nMelee: ใช้ Feint\n\n"
     "Healer ดูแล Tank ที่อยู่ข้างตัวเอง: MT คือ H1 / ST คือ H2",
     "All through Twofold Tempest the boss auto-attacks both tanks\nShort mitigation and timely heals\nMelee: Feint\n\n"
     "Each healer looks after the tank beside them: MT is H1's, ST is H2's",
     strict=False)
CC = "Champion's Circuit"
CC_NOTE = ("Bare Fangs: วาง fang ใหญ่หลังทุกเกาะ\nChampion's Circuit: AoE 5 แบบ 5 ครั้งติด\nพร้อมกันกับ fang หลังเกาะยิงครึ่งเกาะ: หลบทั้งสองอย่าง\n\n"
           "AoE ต่อไปดูได้จาก: ทิศที่หมุน (ตอน Champion's Circuit ร่าย) และ AoE ของเกาะข้าง ๆ\n"
           "ลำดับของรูปแบบมีกฎ แต่เกาะเริ่มกับทิศหมุนสุ่ม\nsafe ด้านหลัง ต่อด้วย safe ใกล้บอส เสมอ\n"
           "ตามเข็มนาฬิกา: safe ซ้ายขวา แล้ว donut / ทวนเข็มนาฬิกา: donut แล้ว safe ซ้ายขวา\nอย่าลืมครึ่งเกาะของ fang")
CC_NOTE_EN = ("Bare Fangs: big fangs are set behind every island\nChampion's Circuit: five AoEs of five kinds, one after another\nWith each, the fang behind an island fires half of it: dodge both\n\n"
              "Tell the next AoE by the turning direction (shown during Champion's Circuit's cast) and the AoE on the next island\n"
              "The order of the shapes has rules, but the first island and the direction are random\nBack-safe is always followed by safe-near-the-boss\n"
              "Clockwise: left-and-right safe, then the donut / counter-clockwise: the donut, then left-and-right safe\nDon't forget the fangs' halves")
step(P2, CC, "ตามเข็มนาฬิกา", "Clockwise",
     CC_NOTE + "\n\nภาพนี้: ตัวอย่าง AoE บนเกาะ หมุนตามเข็มนาฬิกา\n\n"
     "ถ้า burst ตอน Quake III ครั้งที่ 2: 2-minute burst ครั้งที่ 2 มาราวท้าย Champion's Circuit",
     CC_NOTE_EN + "\n\nHere: an example of the AoEs on the islands, turning clockwise\n\n"
     "If you burst at the second Quake III, the second 2-minute burst comes near the end of Champion's Circuit",
     strict=False, pic=88, scene=S.g88(),
     refs=[F("circuit", NUKE2, 648, "Champion's Circuit: AoE บนเกาะ + fang หลังเกาะยิงครึ่งเกาะ",
             "Champion's Circuit: the AoEs on the islands + the fangs behind them firing half")])
step(P2, CC, "ทวนเข็มนาฬิกา", "Counter-clockwise",
     "ตัวอย่างหมุนทวนเข็มนาฬิกา\n\nต่อจากนี้ Quake III > Ultraviolent Ray > Twinbite มาอีกรอบ\nกลุ่ม MT / กลุ่ม ST รีบไปเกาะตะวันตก / ตะวันออก",
     "An example turning counter-clockwise\n\nQuake III > Ultraviolent Ray > Twinbite come again next\nMT's / ST's groups hurry to the west / east islands",
     strict=False, pic=89, scene=S.g89())

LW = "Lone Wolf's Lament"
LW_NOTE = ("Rise of the Hunter's Blade: debuff ห้ามใช้ portal ยาวขึ้นเป็น 7 วินาที แล้วตามด้วย Lone Wolf's Lament\n"
           "ก่อนร่าย: ทุก role รอที่ตำแหน่งเริ่ม\nทุกคนได้ tether: สีฟ้า (ออกห่าง) / สีเขียว (เข้าใกล้)\n"
           "รักษาระยะ tether ให้ถูก แล้วเข้า tower ของ Prowling Gale\n\n"
           "tower ออกได้แค่ 2 แบบ: Tank กับ DPS ทางเหนือ สลับที่หรือไม่สลับเท่านั้น")
LW_NOTE_EN = ("Rise of the Hunter's Blade: the portal lockout grows to 7 seconds, then Lone Wolf's Lament\n"
              "Before the cast every role waits at its start\nEveryone gets a tether: blue (keep apart) / green (keep close)\n"
              "Keep each tether at the right length while you take Prowling Gale's towers\n\n"
              "The towers come in only two layouts: the northern tank and DPS swap places or don't")
LW1 = says({**same("เกาะตะวันตกเฉียงเหนือ", "North-west island", ["MT", "ST"]), **same("เกาะตะวันออก", "East island", ["D1", "D2", "D3", "D4"]),
            **same("เกาะหลัก (ใต้)", "Base island (south)", ["H1", "H2"])})
step(P2, LW, "① Alice: ตำแหน่งเริ่ม", "① Alice: the starting spots",
     LW_NOTE + "\n\nแก้แบบ Alice\nเริ่ม: Tank เกาะตะวันตกเฉียงเหนือ / DPS เกาะตะวันออก / Healer เกาะหลัก",
     LW_NOTE_EN + "\n\nThe Alice way\nStart: tanks on the north-west island / DPS on the east island / healers on the base island",
     strict=True, pic=90, scene=S.g90(), says=LW1[0], says_en=LW1[1])
step(P2, LW, "② tether ลง T-D และ H-D", "② Tethers on T-D and H-D",
     "tether ลง: Tank กับ DPS / Healer กับ DPS",
     "The tethers go out: tank with DPS / healer with DPS",
     strict=True, pic=91, scene=S.g91(), says=LW1[0], says_en=LW1[1],
     refs=[F("lone-wolf", NUKE2, 864, "Lone Wolf's Lament: tether สีเขียว (เข้าใกล้) / สีฟ้า (ลูกศร: ออกห่าง)",
             "Lone Wolf's Lament: the green tether (keep close) / the blue one (arrows: keep apart)")])
LW3 = says({"MT": ("เขียว: เกาะตะวันออกเฉียงเหนือ / ฟ้า: เกาะตะวันตก", "Green: north-east island / blue: west island"),
            "ST": ("เขียว: เกาะตะวันออกเฉียงเหนือ / ฟ้า: เกาะตะวันตก", "Green: north-east island / blue: west island"),
            **same("เขียว: โยงเหนือ (Tank) ไปตะวันออกเฉียงเหนือ / โยงใต้ (Healer) ไปเกาะหลัก\nฟ้า: โยงเหนือ อยู่ที่เดิม / โยงใต้ ไปตะวันออกเฉียงเหนือ",
                   "Green: tied north (tank) to the north-east / tied south (healer) to the base island\nBlue: tied north, stay / tied south, to the north-east",
                   ["D1", "D2", "D3", "D4"]),
            **same("อยู่เกาะหลัก", "Stay on the base island", ["H1", "H2"])})
step(P2, LW, "③ ย้ายตามสี tether", "③ Move by the tether's colour",
     "ดู tether สีฟ้า (ออกห่าง) / สีเขียว (เข้าใกล้) แล้วย้าย\n\nTank: เขียว ไปเกาะตะวันออกเฉียงเหนือ / ฟ้า ไปเกาะตะวันตก\n"
     "DPS เขียว: เส้นยืดไปทางเหนือ (โยง Tank) ไปตะวันออกเฉียงเหนือ / ยืดไปทางใต้ (โยง Healer) ไปเกาะหลัก\n"
     "DPS ฟ้า: เส้นยืดไปทางเหนือ อยู่ที่เดิม / ยืดไปทางใต้ ไปตะวันออกเฉียงเหนือ\nHealer: ไม่ขยับ",
     "Read the blue (keep apart) / green (keep close) tether and move\n\nTanks: green to the north-east island / blue to the west island\n"
     "Green DPS: tether running north (to a tank) to the north-east / running south (to a healer) to the base island\n"
     "Blue DPS: running north, stay / running south, to the north-east\nHealers: don't move",
     strict=True, pic=92, scene=S.g92(), says=LW3[0], says_en=LW3[1])
step(P2, LW, "④ tower โผล่", "④ The towers appear",
     "tower โผล่ สุ่มแค่ 2 อันทางเหนือ\nTank และ DPS ที่เกาะตะวันออกเฉียงเหนือ: ดูจำนวนคนของ tower แล้วแยกทาง\n\n"
     "เกาะตะวันตก: tower 1 คน (Tank ฟ้า) / เกาะตะวันออก: tower 1 คน (DPS ฟ้าที่โยง Tank) / เกาะหลัก: tower 3 คน",
     "The towers appear; only the two northern ones are random\nThe tank and DPS on the north-east island: read how many each tower needs and split\n\n"
     "West island: a one-man tower (the blue tank) / east island: one-man (the blue DPS tied to a tank) / base island: three-man",
     strict=False, pic=93, scene=S.g93())
step(P2, LW, "⑤α ตะวันตกเฉียงเหนือเป็น tower 1 คน", "⑤α The north-west tower takes one",
     "แบบนี้ tower ตะวันตกเฉียงเหนือรับ 1 คน: DPS สีฟ้า (ที่โยง Healer) ย้ายไปเข้า",
     "Here the north-west tower takes one: the blue DPS (tied to a healer) moves into it",
     strict=False, pic=94, scene=S.g94())
step(P2, LW, "⑤β ตะวันตกเฉียงเหนือเป็น tower 2 คน", "⑤β The north-west tower takes two",
     "แบบนี้ tower ตะวันตกเฉียงเหนือรับ 2 คน: Tank กับ DPS สีเขียว ย้ายไปเข้าด้วยกัน",
     "Here the north-west tower takes two: the green tank and DPS move into it together",
     strict=False, pic=95, scene=S.g95())
step(P2, LW, "⑥ Hero's Blow ทันที", "⑥ Hero's Blow at once",
     "ทันทีตามด้วย Hero's Blow: หาที่ที่หลบได้โดยใช้ portal ไปเกาะซ้ายหรือขวา 1 ครั้ง\n\n"
     "แล้ว Ultraviolent Ray ทันที: ตรงนี้พลาดบ่อยมาก",
     "Hero's Blow follows at once: find the spot you can reach with one portal hop left or right\n\n"
     "Ultraviolent Ray comes straight after: a very common place to fail",
     strict=False, pic=96, scene=S.g96())
step(P2, LW, "แต่ละ role ทำอะไร", "Each role's moves",
     "Tank: เริ่มเกาะตะวันตกเฉียงเหนือ\nฟ้า (ออกห่าง, โยง DPS): ไปเกาะตะวันตก เข้า tower ที่นั่น (ไม่ขยับ)\n"
     "เขียว (เข้าใกล้, โยง DPS): ไปเกาะตะวันออกเฉียงเหนือ: เกาะนั้นมี tower 2 คน อยู่ที่เดิม / ไม่มี ไปเกาะตะวันตกเฉียงเหนือเข้า tower 2 คน\n\n"
     "DPS: เริ่มเกาะตะวันออก\nฟ้า โยง Tank: อยู่เกาะตะวันออก เข้า tower ที่นั่น\nฟ้า โยง Healer: ไปเกาะตะวันออกเฉียงเหนือ: มี tower 1 คน อยู่ที่เดิม / ไม่มี ไปตะวันตกเฉียงเหนือเข้า tower 1 คน\n"
     "เขียว โยง Tank: ไปตะวันออกเฉียงเหนือ: มี tower 2 คน อยู่ที่เดิม / ไม่มี ไปตะวันตกเฉียงเหนือเข้า tower 2 คน\n"
     "เขียว โยง Healer: ไปเกาะหลัก เข้า tower 3 คน\n\n"
     "Healer: อยู่เกาะหลัก ไม่ขยับ เข้า tower 3 คน\nTank โดนหนัก: heal ให้เต็มก่อน",
     "Tanks: start on the north-west island\nBlue (apart, tied to a DPS): to the west island, take the tower there (no more moving)\n"
     "Green (close, tied to a DPS): to the north-east island: a two-man tower there, stay / none, go to the north-west for the two-man\n\n"
     "DPS: start on the east island\nBlue tied to a tank: stay on the east island, take its tower\nBlue tied to a healer: to the north-east: a one-man tower there, stay / none, go north-west for the one-man\n"
     "Green tied to a tank: to the north-east: a two-man there, stay / none, go north-west for the two-man\n"
     "Green tied to a healer: to the base island, the three-man tower\n\n"
     "Healers: on the base island, no moving, the three-man tower\nThe tanks take a beating: top them up beforehand",
     strict=False)
step(P2, LW, "Ultraviolent Ray หลัง Hero's Blow ครั้งที่ 2", "Ultraviolent Ray after the second Hero's Blow",
     "แถวแบบ Ultraviolent Ray ครั้งแรก มักทำไม่ทัน: ดูเพื่อนแล้วขยับ\n\n"
     "หลัง Hero's Blow ครั้งที่ 2 portal กลับเป็นสีขาว debuff ห้ามใช้ portal สั้นลงเหมือนเดิม\n"
     "เห็น portal เป็นสีขาวแล้ว: รีบกลับเกาะเดียวกับตอน Quake III แล้วตัดสินแบบเดิม\nคนที่ไกล: 2 ทอดก็กลับทัน\n\n"
     "เรียงแถวทุกคนยากมาก แต่กลุ่ม MT / กลุ่ม ST แยกตะวันตก / ตะวันออก ต้องทำให้ได้\nเช็กให้ได้ว่าฝั่งตัวเองมี marker 3 หรือ 2",
     "The first Ray's neat line rarely happens here: watch your team and move\n\n"
     "After the second Hero's Blow the portals turn white again and the lockout goes back to short\n"
     "Once they are white, go straight back to your Quake III island and read it as before\nIf you are far: two hops will do\n\n"
     "Lining everyone up is hard, but MT's and ST's groups split west / east is a must\nAlways check whether your side has three markers or two",
     strict=True, pic=97, scene=S.g97(), says=RAY[0], says_en=RAY[1])
step(P2, "Howling Eight", "81128: รับ stack ใหญ่ 5 ครั้ง", "81128: the five big stacks",
     "Howling Eight: stack ลงเกาะ\nMooncleaver: ทำลายเกาะทีละเกาะ\nทำลายเกาะ 1 ครั้ง บอสได้บัฟ: stack ของ Howling Eight แรงขึ้นเรื่อย ๆ: ตกลง mitigate กันให้ดี\n"
     "รับ stack ด้วย invuln ของ Tank หรือ Tank 2 คนเปิดบัฟเต็มก็ได้\nHowling Eight + Mooncleaver 5 รอบ: เกาะหมด = หมดเวลา (enrage)\n\n"
     "81128: 8 คน > MT invuln > ST invuln > Tank 2 คนบัฟเต็ม > 8 คน\n\n"
     "ครั้งแรก 8 คนรับ แล้วตอน Mooncleaver ร่าย ไปเกาะข้าง ๆ\nครั้งที่ 2-4: ทุกคนยกเว้น Tank ไปเกาะข้าง ๆ ตอน Howling Eight ร่าย",
     "Howling Eight: stacks on an island\nMooncleaver: breaks the islands one by one\nEach island broken buffs the boss: Howling Eight's stacks grow; agree your mitigation\n"
     "A tank's invuln, or both tanks with full buffs, can take a stack\nFive rounds of Howling Eight + Mooncleaver: no islands left = time is up (the enrage)\n\n"
     "81128: all 8 > MT invuln > ST invuln > both tanks full buffs > all 8\n\n"
     "The first is taken by all eight; move to the next island when Mooncleaver is cast\nThe 2nd to 4th: everyone but the tanks moves to the next island while Howling Eight casts",
     strict=False,
     says={"MT": "ครั้งที่ 2: รับด้วย invuln / ครั้งที่ 4: รับคู่ ST บัฟเต็ม", "ST": "ครั้งที่ 3: รับด้วย invuln / ครั้งที่ 4: รับคู่ MT บัฟเต็ม"},
     says_en={"MT": "2nd: take it with an invuln / 4th: with ST, full buffs", "ST": "3rd: take it with an invuln / 4th: with MT, full buffs"},
     refs=[F("howling-eight", NUKE2, 1068, "Howling Eight: tower ใหญ่บนเกาะ stack ทีละครั้ง (81128)",
             "Howling Eight: the big tower on an island, one stack at a time (81128)")])
step(P2, "Timeline", "ลำดับช่วงหลัง", "The second half in order",
     "เริ่ม: potion + 1-minute burst\nQuake III: กลุ่ม MT เกาะตะวันตก / กลุ่ม ST เกาะตะวันออก\nUltraviolent Ray: เรียง Tank > Range > Melee > Healer\n"
     "Twinbite: MT ตะวันตก / ST ตะวันออก / คนอื่นเกาะหลัก\nHero's Blow: ทุกคนเกาะหลัก จบแล้ว กลุ่ม MT ตะวันตก กลุ่ม ST ตะวันออก\n"
     "Ultraviolent Ray: รีบเรียงแถว\nQuake III: เริ่ม 2-minute burst\nMooncleaver: ทุกคนเกาะหลัก ร่ายแล้วไปตำแหน่ง Elemental Purge\n"
     "Elemental Purge: DPS / Healer เกาะข้าง Tank ที่ติด marker / Tank ที่ไม่ติด Provoke\n"
     "Prowling Gale: MT/H1 ตะวันตก D1/D3 ตะวันตกเฉียงเหนือ D2/D4 ตะวันออกเฉียงเหนือ ST/H2 ตะวันออก แล้ว DPS ไปเกาะ T/H\n"
     "Twofold Tempest: ส่ง tether ให้ลื่น auto-attack เจ็บ\nChampion's Circuit: ทุกคนเกาะหลัก\nQuake III: เริ่ม 2-minute burst\n"
     "Ultraviolent Ray > Twinbite\nLone Wolf's Lament: Healer เกาะหลัก DPS ตะวันออก Tank ตะวันตกเฉียงเหนือ\n"
     "Hero's Blow: ย้ายเกาะถ้าต้อง จบแล้ว portal ขาว กลับเกาะ Quake III\nUltraviolent Ray: เรียงให้ได้มากที่สุด\n"
     "Howling Eight: 81128 ราวเกาะที่ 2: 2-minute burst สุดท้าย + potion",
     "Start: potion + 1-minute burst\nQuake III: MT's group west island / ST's group east island\nUltraviolent Ray: line up tank > ranged > melee > healer\n"
     "Twinbite: MT west / ST east / the rest on the base island\nHero's Blow: all on the base island; after it MT's group west, ST's east\n"
     "Ultraviolent Ray: line up fast\nQuake III: start the 2-minute burst\nMooncleaver: all on the base island, then the Elemental Purge spots\n"
     "Elemental Purge: DPS / healers beside the marked tank / the other tank Provokes\n"
     "Prowling Gale: MT/H1 W, D1/D3 NW, D2/D4 NE, ST/H2 E; then the DPS join the T/H\n"
     "Twofold Tempest: pass the tether smoothly; the auto-attacks hurt\nChampion's Circuit: all on the base island\nQuake III: the 2-minute burst\n"
     "Ultraviolent Ray > Twinbite\nLone Wolf's Lament: healers base island, DPS east, tanks north-west\n"
     "Hero's Blow: hop if needed; portals white, back to your Quake III island\nUltraviolent Ray: line up as you can\n"
     "Howling Eight: 81128; around the second island the last 2-minute burst + potion",
     strict=False)
step(P2, "DPS check", "ผ่านช่วงหลัง", "Getting through the second half",
     "จำลำดับช่วงหลังให้ได้: ท่ามาเร็ว และต้องย้ายเกาะตอน Quake III / Ultraviolent Ray\n\n"
     "LB: ถ้าเก็บ LB ไว้จากช่วงแรกได้ ใช้ LB3 ตอนเริ่มช่วงหลัง แล้วอีกครั้งตอนท้าย\nใช้ LB3 2 ครั้ง ผ่าน DPS check ง่ายขึ้นมาก\n\n"
     "burst: ตอนเริ่ม 1-minute buff กลับมาแล้ว แต่ 2-minute buff ยังกลับมาไม่ครบ\nใช้ 1-minute buff ตอนเริ่ม เก็บ 2-minute buff ไว้ถึง Quake III ครั้งที่ 2\n"
     "burst ที่ Quake III ครั้งที่ 2 แล้ว: หลังจากนั้นใช้ตามที่ cooldown กลับมา\n\n"
     "potion: ใช้ตอนเริ่มช่วงหลัง จะใช้ได้อีกครั้งตอนท้าย (2-minute burst สุดท้าย ราว Howling Eight + Mooncleaver)",
     "Learn the second half's order: it comes fast, and you hop islands for Quake III / Ultraviolent Ray\n\n"
     "LB: if you saved the LB through the first half, fire LB3 as the second half starts and again near the end\nTwo LB3s make the DPS check much easier\n\n"
     "Burst: at the start the 1-minute buffs are back but the 2-minute ones only partly\nUse the 1-minute buffs at once; keep the 2-minute ones for the second Quake III\n"
     "After bursting there, use them as they come back\n\n"
     "Potion: take one as the second half starts and it is back for the end (the last 2-minute burst, around Howling Eight + Mooncleaver)",
     strict=False)

# ------------------------------------------------------------------ guide
# NOTE is held under 1000 characters (the guides table's check), in both languages.
NOTE = ('แผนตาม game8 (2 หน้า) / footage จากวิดีโอ Nukemaru\n'
        'Marker: preset ของ xivjpraids (ดู 2 ขั้นแรก)\n'
        '\n'
        'Stonefang: MT D4 / D3 H2 / H1 D2 / D1 ST\n'
        'Windfang + Millennial Decay: MT/D3 ตก.เหนือ · H2/D4 ตอ.เหนือ · H1/D1 ตก.ใต้ · ST/D2 ตอ.ใต้\n'
        'Reign: MT ซ้าย ST ขวา / กลุ่ม H1 · กลุ่ม H2\n'
        'Terrestrial Rage: spread แบบ Millennial Decay เลื่อนตามเข็ม / stack กลาง แล้ว A\n'
        'Beckon Moonlight: MT/D3 · H1/D1 · ST/D2 · H2/D4 (ด้านที่โดนฟันเป็นเหนือ)\n'
        '\n'
        'Quake III / Ray: ตะวันตก MT D3 D1 H1 · ตะวันออก ST D4 D2 H2 (marker: เหนือ > อยู่ > ใต้)\n'
        'Twinbite: MT ตะวันตก · ST ตะวันออก\n'
        'Elemental Purge: คนอื่นไปเกาะข้าง Tank ที่ติด marker · Tank ที่ไม่ติด Provoke\n'
        'Prowling Gale: D1D3 ตก.เหนือ · D2D4 ตอ.เหนือ · MT H1 ตะวันตก · ST H2 ตะวันออก\n'
        'Twofold Tempest tether: MT ก่อน MTH1 > D1D3 > D2D4 > STH2 / ST ก่อน กลับทาง\n'
        'Lone Wolf (Alice): T ตก.เหนือ · D ตะวันออก · H เกาะหลัก\n'
        'Howling Eight: 8 > MT > ST > MT+ST > 8')
NOTE_EN = ("Plan: game8 (two pages); footage: Nukemaru's videos\n"
           "Waymarks: xivjpraids' preset (the first two steps)\n"
           '\n'
           'Stonefang: MT D4 / D3 H2 / H1 D2 / D1 ST\n'
           'Windfang + Millennial Decay: MT/D3 NW · H2/D4 NE · H1/D1 SW · ST/D2 SE\n'
           'Reign: MT left, ST right / H1 group · H2 group\n'
           'Terrestrial Rage: Millennial Decay spread, shift clockwise / stack middle, then A\n'
           'Beckon Moonlight: MT/D3 · H1/D1 · ST/D2 · H2/D4 (cleaved side as north)\n'
           '\n'
           'Quake III / Ray: west MT D3 D1 H1 · east ST D4 D2 H2 (markers: north > stay > south)\n'
           'Twinbite: MT west · ST east\n'
           'Elemental Purge: the rest go beside the marked tank · the other tank Provokes\n'
           'Prowling Gale: D1D3 NW · D2D4 NE · MT H1 west · ST H2 east\n'
           'Twofold Tempest tether: MT first MTH1 > D1D3 > D2D4 > STH2 / ST first the other way\n'
           'Lone Wolf (Alice): T NW · D east · H base island\n'
           'Howling Eight: 8 > MT > ST > MT+ST > 8')

WEAPONS = [  # (weapon, job, icon)
    ("Sword", "PLD", "030000/030693"), ("Shield", "PLD", "030000/030282"), ("Knuckles", "MNK", "030000/030857"),
    ("War Axe", "WAR", "031000/031267"), ("Spear", "DRG", "031000/031669"), ("Compound Bow", "BRD", "032000/032057"),
    ("Cane", "WHM", "032000/032488"), ("Rod", "BLM", "032000/032903"), ("Index", "SMN", "037000/037837"),
    ("Codex", "SCH", "037000/037836"), ("Knives", "NIN", "033000/033643"), ("Greatsword", "DRK", "034000/034022"),
    ("Culverin", "MCH", "034000/034516"), ("Astrometer", "AST", "034000/034715"), ("Blade", "SAM", "036000/036571"),
    ("Tuck", "RDM", "036000/036870"), ("Gunblade", "GNB", "036000/036113"), ("Glaives", "DNC", "036000/036312"),
    ("Zaghnal", "RPR", "037000/037283"), ("Milpreves", "SGE", "037000/037079"), ("Twinfangs", "VPR", "037000/037446"),
    ("Flat Brush", "PCT", "037000/037656")]
pieces = [{"name": f"Babyface Champion's {w}", "job": job, "icon_src": ICON(f"ui/icon/{i}_hr1.tex")} for w, job, i in WEAPONS]
HHIHWI = {"map": {"map": "x6t1/00", "size": 180, "x": 8.7, "y": 13.4, "label": "Hhihwi"},
          "say": "จุดแลก: Hhihwi ใน Solution Nine (X: 8.7 Y: 13.4)", "say_en": "Where to exchange: Hhihwi in Solution Nine (X: 8.7 Y: 13.4)"}
rewards = [
    {"kind": "token", "name": "AAC Illustrated: CW Edition IV", "icon_src": ICON("ui/icon/026000/026460_hr1.tex"),
     "say": "ได้ 1 เล่มเมื่อเคลียร์ (การันตี)\n\nแลกที่ Hhihwi ใน Solution Nine (X: 8.7 Y: 13.4)\n"
            "อาวุธ Babyface Champion's IL765: 8 เล่ม ต่อชิ้น (PLD: ดาบกับโล่ 8 เล่ม)\n"
            "แลกเป็น AAC Illustrated: CW Edition I / II / III ได้ 1 ต่อ 1",
     "say_en": "Every clear gives 1 (guaranteed)\n\nExchange them with Hhihwi in Solution Nine (X: 8.7 Y: 13.4)\n"
               "A Babyface Champion's weapon, IL765: 8 each (PLD: sword and shield for 8)\n"
               "One can be traded for one AAC Illustrated: CW Edition I / II / III",
     "pics": [HHIHWI]},
    {"kind": "other", "name": "Babyface Champion's Weapon Coffer (IL 765)", "ilvl": 765,
     "icon_src": ICON("ui/icon/026000/026557_hr1.tex"),
     "say": "หีบมีกล่องอาวุธ 1 กล่อง (ทอยของ): เปิดแล้วได้อาวุธของอาชีพตัวเอง IL765\n"
            "หีบยังมีอาวุธของอาชีพใดอาชีพหนึ่ง (สุ่ม) ด้วย\n"
            "หรือแลกด้วย AAC Illustrated: CW Edition IV 8 เล่ม ต่อชิ้น\nแตะไอคอนเพื่อดูชื่ออาวุธ",
     "say_en": "The chest holds one weapon coffer (rolled for): opening it gives your job's IL765 weapon\n"
               "It also holds one job's weapon (random)\n"
               "Or exchange 8 AAC Illustrated: CW Edition IV per weapon\nTap an icon for the weapon's name",
     "pieces": pieces},
    {"kind": "mount", "name": "Air-wheeler C9", "icon_src": ICON("ui/icon/004000/004311_hr1.tex"),
     "say": "ของ rare ดรอปจากหีบ (ไอเทม Air-wheeler C9 Identification Key)",
     "say_en": "A rare drop from the chest (the Air-wheeler C9 Identification Key item)",
     "pics": [{"src": ICON("ui/icon/068000/068311_hr1.tex"), "say": "หน้าตา Air-wheeler C9 (ภาพจาก Mount Guide ในเกม)",
               "say_en": "The Air-wheeler C9, as the in-game Mount Guide shows it"}]},
    {"kind": "other", "name": "The Faces We Wear - Groovy Glasses", "icon_src": ICON("ui/icon/026000/026074_hr1.tex"),
     "say": "ของ rare ดรอปจากหีบ: ใช้แล้วได้แว่น (facewear) Groovy Glasses",
     "say_en": "A rare drop from the chest: use it to unlock the Groovy Glasses facewear"},
    {"kind": "orchestrion", "name": "Peerless Orchestrion Roll", "icon_src": ICON("ui/icon/025000/025945_hr1.tex"),
     "say": "orchestrion roll ดรอปจากหีบรางวัล", "say_en": "An orchestrion roll from the treasure"},
]

MAP = lambda x, y, label: {"map": "x6t1/00", "size": 180, "x": x, "y": y, "label": label}
guide = {
    "slug": "m8s", "short": "M8S", "sort": 8,
    "name": "Howling Blade · AAC Cruiserweight M4 (Savage)",
    "category": "savage", "expansion": "Dawntrail", "patch": "7.2",
    "source_name": "game8", "source_url": "https://game8.jp/ff14/681843",
    "content_key": "leg:1026",
    "note": NOTE, "en": {"note": NOTE_EN},
    "req": {"level": 100, "ilvl": 740, "party": 8, "minutes": 120,
            "unlock": "ทำเควสต์ชุด AAC Light-heavyweight (normal) ให้จบก่อน\n"
                      "เริ่มที่ A New Challenger Appears จาก stylish stranger ใน Solution Nine (X: 19.1 Y: 18.8)\n"
                      "จบที่ The Neoteric Witch\n"
                      "ปลดล็อก AAC Cruiserweight (normal): เควสต์ Souls under Siege จาก Yaana ใน Solution Nine (X: 22.2 Y: 16.6)\n"
                      "เคลียร์ AAC Cruiserweight (normal) ให้ครบ: เควสต์สุดท้าย The Lone Wolf\n"
                      "แล้วคุยกับ Gabbro ที่ Solution Nine (X: 22.3 Y: 17.1)\n"
                      "M8S เข้าได้หลังเคลียร์ AAC Cruiserweight M3 (Savage)",
            "unlock_en": "Finish the AAC Light-heavyweight (normal) quests first\n"
                         "They start with A New Challenger Appears from the stylish stranger in Solution Nine (X: 19.1 Y: 18.8)\n"
                         "and end with The Neoteric Witch\n"
                         "Unlock AAC Cruiserweight (normal): the quest Souls under Siege from Yaana in Solution Nine (X: 22.2 Y: 16.6)\n"
                         "Finish AAC Cruiserweight (normal): the last quest is The Lone Wolf\n"
                         "then talk to Gabbro in Solution Nine (X: 22.3 Y: 17.1)\n"
                         "M8S opens once AAC Cruiserweight M3 (Savage) is cleared",
            "unlock_pics": [{"map": MAP(19.1, 18.8, "stylish stranger"),
                             "say": "Solution Nine (X: 19.1 Y: 18.8) — stylish stranger", "say_en": "Solution Nine (X: 19.1 Y: 18.8) — stylish stranger"},
                            {"map": MAP(22.2, 16.6, "Yaana"),
                             "say": "Solution Nine (X: 22.2 Y: 16.6) — Yaana", "say_en": "Solution Nine (X: 22.2 Y: 16.6) — Yaana"},
                            {"map": MAP(22.3, 17.1, "Gabbro"),
                             "say": "Solution Nine (X: 22.3 Y: 17.1) — Gabbro", "say_en": "Solution Nine (X: 22.3 Y: 17.1) — Gabbro"}]},
    "macro_en": MACRO_EN, "macro_ja": MACRO_JA,
    "xref_name": "xivjpraids.com", "xref_url": "https://xivjpraids.com/7.0_dawntrail/savage_raids/m8s/",
}

defaults = {"frame": [1, 1], "bg": S.BG, "arena": dict(S.ARENA1), "waymarks": dict(S.WAY1),
            "iconSize": 5.4, "markSize": 5.0, "bossSize": 7.5, "ring": 5.0}

data = {"guide": guide, "defaults": defaults, "steps": steps, "rewards": rewards}
json.dump(data, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("steps", len(steps), "scenes", sum(1 for s in steps if s["scene"]), "refs", sum(len(s.get("refs", [])) for s in steps))
print("note", len(NOTE), len(NOTE_EN))
if MISSING:
    print("footage not made yet:", ", ".join(MISSING))
