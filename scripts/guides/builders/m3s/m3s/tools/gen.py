"""Builds scripts/guides/data/m3s.json (M3S, Brute Bomber: game8's plan, Nukemaru's and Hamukatsu's videos).
usage (from the worktree root): python -I scripts/guides/builders/m3s/m3s/tools/gen.py"""
import sys, json, os, re, html
sys.stdout.reconfigure(encoding="utf-8")
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import scenes as S

WORK = r"scripts/guides/.work/m3s"
OUT = r"scripts/guides/data/m3s.json"
URLS = [l.strip() for l in open(WORK + "/imgs.txt", encoding="utf-8") if l.strip()]
G8 = lambda k: URLS[k - 1]          # game8 picture k = dl/img/kk
ICON = lambda p: f"https://v2.xivapi.com/api/asset?path={p}&format=png"
NUKE, HAM = "zZDu5NY7DIo", "mGBQuI-ifS8"
FR = lambda name, t, say, say_en: (f"frames/m3s/{name}.webp", say, say_en, "Nukemaru", f"https://youtu.be/{NUKE}?t={t}")
FRH = lambda name, t, say, say_en: (f"frames/m3s/{name}.webp", say, say_en, "Hamukatsu", f"https://youtu.be/{HAM}?t={t}")

# xivjpraids' macro blocks (English first, then Japanese)
_x = open(WORK + "/dl/xjr-m3s.html", encoding="utf-8").read()
PRES = [html.unescape(re.sub(r"<[^>]+>", "", p)) for p in re.findall(r"<pre[^>]*>(.*?)</pre>", _x, re.S)]
MACRO_EN, MACRO_JA = PRES[0].rstrip("\n"), PRES[1].rstrip("\n")
# the English macro draws its rules with the katakana long mark and uses a full-width colon: the same width in a
# box-drawing line and a plain colon, so no Japanese is left in what readers see (the full-width spaces stay: they
# keep the columns when the macro is pasted into the game)
MACRO_EN = MACRO_EN.replace("\u30fc", "\u2500").replace("\uff1a", ": ")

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
P1 = ("ช่วงแรก", "First part")
P2 = ("หลัง Doping Draught", "After Doping Draught")
P3 = ("ช่วงกลาง", "Middle part")
P4 = ("ช่วงหลัง", "Later part")
P5 = ("ช่วงท้าย", "Last part")

ALL = ["MT", "ST", "H1", "H2", "D1", "D2", "D3", "D4"]
TH = ["MT", "ST", "H1", "H2"]
DPS = ["D1", "D2", "D3", "D4"]
MELEE = ["MT", "ST", "D1", "D2"]
RANGE = ["H1", "H2", "D3", "D4"]
MT_TEAM = ["MT", "D1", "H1", "D3"]

DIR = {"N": ("เหนือ", "north"), "NE": ("ตะวันออกเฉียงเหนือ", "north-east"), "E": ("ตะวันออก", "east"),
       "SE": ("ตะวันออกเฉียงใต้", "south-east"), "S": ("ใต้", "south"), "SW": ("ตะวันตกเฉียงใต้", "south-west"),
       "W": ("ตะวันตก", "west"), "NW": ("ตะวันตกเฉียงเหนือ", "north-west")}
cap = lambda t: t[0].upper() + t[1:]

# the macro's basic spread
BASIC = {"D3": "NW", "MT": "N", "D4": "NE", "H1": "W", "H2": "E", "D1": "SW", "ST": "S", "D2": "SE"}


def basic_says(pre="", pre_en=""):
    return ({k: pre + DIR[BASIC[k]][0] for k in ALL}, {k: cap(pre_en + DIR[BASIC[k]][1]) for k in ALL})


# Quadruple Lariat's pairs (also Bombarian Special's X pairs)
LPAIR = {"MT": ("NW", "D3"), "D3": ("NW", "MT"), "H2": ("NE", "D4"), "D4": ("NE", "H2"),
         "H1": ("SW", "D1"), "D1": ("SW", "H1"), "ST": ("SE", "D2"), "D2": ("SE", "ST")}


def lpair_says(pre="", pre_en=""):
    return ({k: f"{pre}{DIR[LPAIR[k][0]][0]} คู่กับ {LPAIR[k][1]}" for k in ALL},
            {k: cap(f"{pre_en}{DIR[LPAIR[k][0]][1]}, with {LPAIR[k][1]}") for k in ALL})


# Quadroboom Dive's pairs: left / right as you face the boss
QPAIR = {"MT": ("ใกล้บอส ฝั่งซ้าย", "near the boss, left", "D1"), "D1": ("ใกล้บอส ฝั่งซ้าย", "near the boss, left", "MT"),
         "ST": ("ใกล้บอส ฝั่งขวา", "near the boss, right", "D2"), "D2": ("ใกล้บอส ฝั่งขวา", "near the boss, right", "ST"),
         "H1": ("ไกลบอส ฝั่งซ้าย", "far from the boss, left", "D3"), "D3": ("ไกลบอส ฝั่งซ้าย", "far from the boss, left", "H1"),
         "H2": ("ไกลบอส ฝั่งขวา", "far from the boss, right", "D4"), "D4": ("ไกลบอส ฝั่งขวา", "far from the boss, right", "H2")}
QP_SAYS = ({k: f"{QPAIR[k][0]} คู่กับ {QPAIR[k][2]}" for k in ALL}, {k: cap(f"{QPAIR[k][1]}, with {QPAIR[k][2]}") for k in ALL})
OCT_SAYS = ({"MT": "ริมขอบ ข้างบอส ฝั่งซ้าย", "ST": "ริมขอบ ข้างบอส ฝั่งขวา", "D1": "ห่างบอสออกมาเล็กน้อย ฝั่งซ้าย",
             "D2": "ห่างบอสออกมาเล็กน้อย ฝั่งขวา", "D3": "ฝั่งไกล ซ้ายสุด", "H1": "ฝั่งไกล ซ้าย ถัดเข้ามา",
             "H2": "ฝั่งไกล ขวา ถัดเข้ามา", "D4": "ฝั่งไกล ขวาสุด"},
            {"MT": "At the edge beside the boss, left", "ST": "At the edge beside the boss, right",
             "D1": "A little out from the boss, left", "D2": "A little out from the boss, right",
             "D3": "Far side, leftmost", "H1": "Far side, left, next in", "H2": "Far side, right, next in", "D4": "Far side, rightmost"})

# ------------------------------------------------------------------ setup
WM1 = ("1 ตะวันออกเฉียงเหนือ\n2 ตะวันออกเฉียงใต้\n3 ตะวันตกเฉียงใต้\n4 ตะวันตกเฉียงเหนือ",
       "1 north-east\n2 south-east\n3 south-west\n4 north-west")
WM2 = ("1 ตะวันตกเฉียงเหนือ\n2 ตะวันออกเฉียงเหนือ\n3 ตะวันออกเฉียงใต้\n4 ตะวันตกเฉียงใต้",
       "1 north-west\n2 north-east\n3 south-east\n4 south-west")
step(P0, "Waymarks", "Marker แบบที่ 1", "Waymarks, set 1",
     "Marker ตามภาพของ game8 (แบบที่ 1):\nA เหนือ\nB ตะวันออก\nC ใต้\nD ตะวันตก\n" + WM1[0] + "\n\n"
     "Marker ใช้เป็นจุดยืนสุดท้ายของ Fuse or Foe\n"
     "game8 มี 2 แบบ ต่างกันแค่ที่วางเลข 1234: ใช้แบบไหนก็ได้",
     "Waymarks as game8 draws them (set 1):\nA north\nB east\nC south\nD west\n" + WM1[1] + "\n\n"
     "They mark where each player ends Fuse or Foe\n"
     "game8 gives 2 sets that differ only in where 1234 go: use either",
     strict=False, pic=1, scene=S.waymarks(1))
step(P0, "Waymarks", "Marker แบบที่ 2", "Waymarks, set 2",
     "Marker แบบที่ 2:\nABCD เหมือนแบบที่ 1\n" + WM2[0],
     "Waymarks, set 2:\nABCD as in set 1\n" + WM2[1],
     strict=False, pic=2, scene=S.waymarks(2))

# ------------------------------------------------------------------ first part
step(P1, "Brutal Impact", "raid-wide กายภาพ ตีหลายครั้ง", "A multi-hit physical raid-wide",
     "Brutal Impact: raid-wide กายภาพ (physical) ตีหลายครั้งติดกัน\nก่อน Doping Draught: 4 ครั้ง\n"
     "หลัง Doping Draught: ตีมากขึ้น (ดูช่วงหลัง Doping Draught)",
     "Brutal Impact: a physical raid-wide that hits several times in a row\nBefore Doping Draught: 4 hits\n"
     "After Doping Draught: more hits (see the part after Doping Draught)",
     strict=False)
step(P1, "Knuckle Sandwich", "tank buster แบบ stack ของ Tank 2 คน", "A tank buster the two tanks share",
     "Knuckle Sandwich: tank buster แบบ stack ที่ศัตรูอันดับ 1: Tank 2 คนรับด้วยกัน\n"
     "ตีหลายครั้ง: ก่อน Doping Draught 4 ครั้ง\n\n"
     "จนถึง Doping Draught ครั้งที่ 2: MT รับคนเดียวได้ ถ้าใช้ mitigate (แบบในวิดีโอ)\n\n"
     "หลัง Doping Draught ครั้งที่ 2: ตี 8 ครั้ง แรงมาก: ใช้ invuln รับ\n"
     "หลังจากนั้นมา 2 ครั้ง: MT ใช้ invuln 1 ครั้ง / ST 1 ครั้ง",
     "Knuckle Sandwich: a stack tank buster on the top of the enmity list: both tanks take it together\n"
     "Several hits: 4 before Doping Draught\n\n"
     "Until the second Doping Draught: MT can take it alone with mitigation (as in the video)\n\n"
     "After the second Doping Draught: 8 hits, very heavy: take it with an invuln\n"
     "It comes twice after that: MT invulns one / ST the other",
     strict=False,
     says={"MT": "รับคนเดียวได้ด้วย mitigate (ก่อน Doping Draught ครั้งที่ 2)\nหลังครั้งที่ 2: ใช้ invuln รับ 1 ครั้ง",
           "ST": "หลัง Doping Draught ครั้งที่ 2: ใช้ invuln รับ 1 ครั้ง (อีกครั้งเป็นของ MT)"},
     says_en={"MT": "You can take it alone with mitigation (before the second Doping Draught)\nAfter the second: invuln one",
              "ST": "After the second Doping Draught: invuln one (MT takes the other)"},
     refs=[FR("knuckle-sandwich", 50, "Knuckle Sandwich: tank buster แบบ stack ที่ MT ตีหลายครั้ง",
              "Knuckle Sandwich: a multi-hit stack tank buster on MT")])

LAR = "Quadruple Lariat / Octuple Lariat"
bs, bs_en = basic_says()
step(P1, LAR, "① AoE วงกลมรอบบอส: เตรียมออกห่าง", "① A circle around the boss: be ready to step out",
     "บอสร่าย Quadruple Lariat หรือ Octuple Lariat\nทั้งสองแบบ: AoE วงกลมรอบบอส + AoE รูปพัด ลงพร้อมกัน\n\n"
     "① ยืนตาม spread พื้นฐาน เตรียมออกห่างบอสเล็กน้อย\n\n"
     "Quadruple Lariat: พัด 4 อัน: stack คู่\nOctuple Lariat: พัด 8 อัน: spread 8 ทิศ",
     "The boss casts Quadruple Lariat or Octuple Lariat\nBoth: a circle AoE around the boss + cone AoEs at the same time\n\n"
     "① Stand on the basic spread, ready to step a little away from the boss\n\n"
     "Quadruple Lariat: 4 cones: pair stacks\nOctuple Lariat: 8 cones: spread to 8 directions",
     strict=True, pic=3, scene=S.lariat_circle(), says=bs, says_en=bs_en)
lp, lp_en = lpair_says()
step(P1, LAR, "② Quadruple Lariat: stack คู่รับพัด", "② Quadruple Lariat: pairs take the cones",
     "② Quadruple Lariat: ออกนอกวงกลม แล้ว stack คู่รับพัด\nMT·D3 ตะวันตกเฉียงเหนือ\nH2·D4 ตะวันออกเฉียงเหนือ\n"
     "H1·D1 ตะวันตกเฉียงใต้\nST·D2 ตะวันออกเฉียงใต้\n\n"
     "พัดแคบมาก: ยืนทับคู่ให้สนิท\nคลาดนิดเดียว = รับคนเดียว = ตาย\n\n"
     "รูป X เป็นแค่ตัวอย่าง: ไม่ทับคู่อื่นก็พอ (เช่น รูป +)\nทำตาม macro ของปาร์ตี้",
     "② Quadruple Lariat: out of the circle, then pair stacks take the cones\nMT·D3 north-west\nH2·D4 north-east\n"
     "H1·D1 south-west\nST·D2 south-east\n\n"
     "The cones are very thin: stand right on top of your partner\nA little off and you take it alone, and die\n\n"
     "The X is only an example: any shape where pairs don't overlap works (a + for one)\nFollow your party's macro",
     strict=True, pic=4, scene=S.lariat_quad(), says=lp, says_en=lp_en,
     refs=[FR("quadruple-lariat", 92, "Quadruple Lariat: วงกลมรอบบอส + พัดแคบ 4 อัน stack คู่นอกวง",
              "Quadruple Lariat: a circle round the boss + 4 thin cones; pairs stack outside it")])
step(P1, LAR, "② Octuple Lariat: spread 8 ทิศ", "② Octuple Lariat: spread to 8 directions",
     "② Octuple Lariat: ออกนอกวงกลม แล้ว spread 8 ทิศ\nแต่ละคนรับพัดคนละอัน\nทิศตาม spread พื้นฐาน",
     "② Octuple Lariat: out of the circle, then spread to 8 directions\nEach takes one cone\nThe directions of the basic spread",
     strict=True, pic=5, scene=S.lariat_oct(), says=bs, says_en=bs_en)

DIVE = "Quadroboom Dive / Octoboom Dive"
step(P1, DIVE, "① ไปหลังบอส ห่างออกมาเล็กน้อย", "① Behind the boss, a little away",
     "บอสร่าย Quadroboom Dive หรือ Octoboom Dive\nบอสพุ่งลงที่ขอบลาน: กลางด้านที่บอสหันไป\n"
     "จุดที่ลง: AoE แรงตามระยะ (ยิ่งใกล้ยิ่งแรง)\n\n① ไปอยู่ด้านหลังบอส ห่างออกมาเล็กน้อย",
     "The boss casts Quadroboom Dive or Octoboom Dive\nIt dives onto the edge: the middle of the side it faces\n"
     "Where it lands: a proximity AoE (the closer, the harder)\n\n① Get behind the boss, a little away",
     strict=False, pic=6, scene=S.dive_start(),
     refs=[FR("dive", 128, "Quadroboom Dive: บอสพุ่งลงขอบลานด้านที่หันไป ไกลไว้ก่อน แล้วค่อยเข้าหา",
              "Quadroboom Dive: the boss lands on the edge it faces; keep away, then close in")])
step(P1, DIVE, "② Quadroboom Dive: stack คู่", "② Quadroboom Dive: pair stacks",
     "② Quadroboom Dive: หลัง AoE ตามระยะลง: stack คู่\nMT·D1 ใกล้บอส ฝั่งซ้าย\nST·D2 ใกล้บอส ฝั่งขวา\n"
     "H1·D3 ไกลบอส ฝั่งซ้าย\nH2·D4 ไกลบอส ฝั่งขวา\n(ซ้าย / ขวา: หันหน้าหาบอส)\n\n"
     "Tank และ Melee: AoE ลงแล้ว ใช้สกิลพุ่ง (gap closer) เข้าหาบอส",
     "② Quadroboom Dive: after the proximity AoE: pair stacks\nMT·D1 near the boss, left\nST·D2 near the boss, right\n"
     "H1·D3 far from the boss, left\nH2·D4 far from the boss, right\n(left / right as you face the boss)\n\n"
     "Tanks and Melee: once it lands, use a gap closer to get back to the boss",
     strict=True, pic=7, scene=S.dive_pairs(), says=QP_SAYS[0], says_en=QP_SAYS[1])
step(P1, DIVE, "② Octoboom Dive: spread", "② Octoboom Dive: spread",
     "② Octoboom Dive: หลัง AoE ตามระยะลง: spread อย่าให้วงทับกัน\nใกล้บอส: MT ซ้าย / ST ขวา\nถัดออกมา: D1 ซ้าย / D2 ขวา\n"
     "ฝั่งไกล ซ้ายไปขวา: D3 / H1 / H2 / D4\n\n"
     "Melee อยู่ใกล้บอส ที่แคบมาก: ระวังวงทับกัน\nพุ่งเข้าหาบอสแล้ว ขยับออกจากกันเล็กน้อย เว้นที่ให้กัน",
     "② Octoboom Dive: after the proximity AoE: spread so no circles overlap\nNear the boss: MT left / ST right\nA little out: D1 left / D2 right\n"
     "Far side, left to right: D3 / H1 / H2 / D4\n\n"
     "Melee are close to the boss with very little room: mind the overlaps\nAfter the gap closer, step a little apart to make room",
     strict=True, pic=8, scene=S.dive_spread(), says=OCT_SAYS[0], says_en=OCT_SAYS[1])

BB = "Barbarous Barrage + Murderous Mist"
step(P1, BB, "① tower เหนือ-ใต้: Melee เหนือ / Range ใต้", "① Towers north and south: Melee north / Range south",
     "Barbarous Barrage: tower 6 อัน ลงแล้ว knockback จากกลาง tower\nมา 3 อันฝั่งเหนือ + 3 อันฝั่งใต้\nหรือ 3 อันฝั่งตะวันตก + 3 อันฝั่งตะวันออก\n\n"
     "① tower 4 คน (อันกลางของแต่ละฝั่ง) ลงก่อน\nMelee (MT ST D1 D2) 4 คน / Range (H1 H2 D3 D4) 4 คน\n\n"
     "tower เหนือ-ใต้: Melee อันเหนือ / Range อันใต้",
     "Barbarous Barrage: 6 towers that knock back from their centres\nThree come north + three south\nor three west + three east\n\n"
     "① The 4-player towers (the middle one of each side) go first\nMelee (MT ST D1 D2) 4 / Range (H1 H2 D3 D4) 4\n\n"
     "Towers north and south: Melee the north one / Range the south one",
     strict=True, pic=9, scene=S.bb_ns(),
     says={k: ("tower 4 คน ฝั่งเหนือ" if k in MELEE else "tower 4 คน ฝั่งใต้") for k in ALL},
     says_en={k: ("The north 4-player tower" if k in MELEE else "The south 4-player tower") for k in ALL},
     refs=[FR("barbarous-towers", 214, "Barbarous Barrage: tower 4 คน > 2 คน > 8 คน ทุกอัน knockback จากกลาง tower",
              "Barbarous Barrage: 4-player towers > 2-player > the 8-player one, each knocks back from its centre")])
step(P1, BB, "① tower ตะวันตก-ตะวันออก: Melee ตะวันตก / Range ตะวันออก", "① Towers west and east: Melee west / Range east",
     "tower ตะวันตก-ตะวันออก: Melee อันตะวันตก / Range อันตะวันออก",
     "Towers west and east: Melee the west one / Range the east one",
     strict=True, pic=10, scene=S.bb_ew(),
     says={k: ("tower 4 คน ฝั่งตะวันตก" if k in MELEE else "tower 4 คน ฝั่งตะวันออก") for k in ALL},
     says_en={k: ("The west 4-player tower" if k in MELEE else "The east 4-player tower") for k in ALL})
step(P1, BB, "② บินไปมุมไกล: กลุ่ม MT ซ้าย / กลุ่ม ST ขวา", "② Fly to the far corners: MT team left / ST team right",
     "② tower 4 คนลง: knockback จากกลาง tower\nหันหน้าเข้ากลางลาน:\nMT·D1 / H1·D3 (กลุ่ม MT): บินไปมุมไกล ฝั่งซ้าย\n"
     "ST·D2 / H2·D4 (กลุ่ม ST): บินไปมุมไกล ฝั่งขวา\n\n"
     "ในภาพ (tower ตะวันตก-ตะวันออก):\nMT·D1 ตะวันออกเฉียงเหนือ\nST·D2 ตะวันออกเฉียงใต้\nH1·D3 ตะวันตกเฉียงใต้\nH2·D4 ตะวันตกเฉียงเหนือ",
     "② The 4-player towers go off: knockback from their centres\nFacing the middle:\nMT·D1 / H1·D3 (MT team): fly to the far corner on the left\n"
     "ST·D2 / H2·D4 (ST team): fly to the far corner on the right\n\n"
     "Drawn (towers west and east):\nMT·D1 north-east\nST·D2 south-east\nH1·D3 south-west\nH2·D4 north-west",
     strict=True, pic=11, scene=S.bb_fly(),
     says={k: ("หันหน้าเข้ากลาง: บินไปมุมไกล ฝั่งซ้าย" if k in MT_TEAM else "หันหน้าเข้ากลาง: บินไปมุมไกล ฝั่งขวา") for k in ALL},
     says_en={k: ("Facing the middle: fly to the far corner on the left" if k in MT_TEAM else
                  "Facing the middle: fly to the far corner on the right") for k in ALL})
step(P1, BB, "③ จาก tower 2 คนที่มุม บินเข้ากลาง", "③ From the corner 2-player towers into the middle",
     "③ ที่มุมที่ตกลงไป มี tower 2 คน: คู่เดิมเข้า tower นั้น\nknockback จาก tower มุม: บินเข้ากลางลาน\n\n"
     "กลางลาน: tower อันสุดท้าย ทุกคนเข้า",
     "③ Where you land there is a 2-player tower: you and your partner take it\nIts knockback flies you into the middle\n\n"
     "In the middle: the last tower, for everybody",
     strict=True, pic=12, scene=S.bb_middle())
step(P1, BB, "④ บอสไปมุม: จาก tower กลาง บินไปหาบอส", "④ The boss goes to a corner: fly to it from the middle tower",
     "④ บอสย้ายไปมุมใดมุมหนึ่ง (สุ่ม)\nจาก tower กลาง: บินไปทางบอส\n\n(T / H / D ในภาพ = ทั้งปาร์ตี้)",
     "④ The boss moves to a corner (at random)\nFrom the middle tower: fly towards the boss\n\n(T / H / D in the picture = the whole party)",
     strict=False, pic=13, scene=S.bb_to_boss())
step(P1, BB, "⑤ Murderous Mist: หลบไปหลังบอส", "⑤ Murderous Mist: behind the boss",
     "⑤ Murderous Mist: AoE 270 องศา ด้านหน้าบอส\nที่ปลอดภัย: ด้านหลังบอส (ในมุมลาน)\nจบท่า",
     "⑤ Murderous Mist: a 270° AoE in front of the boss\nSafe: behind it (in the corner)\nThat ends it",
     strict=False, pic=14, scene=S.bb_mist(),
     refs=[FR("murderous-mist", 219, "Murderous Mist: บอสที่มุมพ่น AoE 270 องศาไปด้านหน้า หลังบอสปลอดภัย",
              "Murderous Mist: from its corner the boss covers 270° in front; behind it is safe")])

# ------------------------------------------------------------------ after Doping Draught
step(P2, "Doping Draught", "บอสแรงขึ้น: ดูแขนบอส", "The boss powers up: watch its arms",
     "Doping Draught: บอสเข้ากลางลาน แล้วแรงขึ้น\nตัวท่าไม่ได้โจมตี: ตีบอสต่อได้เลย\n\n"
     "หลังจากนี้:\nตอนร่าย แขนบอสทั้งสองข้างติดไฟ = Lariat และ Dive เปลี่ยนแบบ (ขั้นถัดไป)\n"
     "Brutal Impact และ Knuckle Sandwich ตีมากขึ้น",
     "Doping Draught: the boss goes to the middle and powers up\nThe cast itself hits nobody: keep attacking\n\n"
     "From now on:\nBoth arms on fire as it casts = Lariat and Dive change (the next steps)\n"
     "Brutal Impact and Knuckle Sandwich hit more times",
     strict=False,
     refs=[FR("doping-fire", 352, "หลัง Doping Draught: แขนบอสทั้งสองข้างติดไฟ = Lariat / Dive เปลี่ยนแบบ",
              "After Doping Draught: both arms on fire = Lariat / Dive change")])
fs, fs_en = basic_says("ชิดบอส ทาง", "close to the boss, ")
step(P2, LAR, "แขนติดไฟ ① AoE โดนัท: เข้าชิดบอส", "Arms on fire ① a donut: in close to the boss",
     "ตอนร่าย ถ้าแขนบอสทั้งสองข้างติดไฟ: AoE เป็นโดนัท แทนวงกลม\nไม่ติดไฟ: วงกลมแบบเดิม\n\n"
     "① โดนัท: เข้าชิดบอสไว้ก่อน\n\n"
     "Lariat ครั้งแรกหลัง Doping Draught: ติดไฟแน่นอน\nครั้งต่อไป: สุ่ม ดูแขนทุกครั้ง\n\n"
     "พัดเหมือนเดิม: Quadruple stack คู่ / Octuple spread",
     "As it casts, both arms on fire: a donut instead of the circle\nNo fire: the circle as before\n\n"
     "① A donut: get in close to the boss beforehand\n\n"
     "The first Lariat after Doping Draught: always on fire\nAfter that: at random, check the arms every time\n\n"
     "The cones are as before: Quadruple pair stacks / Octuple spread",
     strict=True, pic=16, scene=S.fire_start(), says=fs, says_en=fs_en,
     refs=[FR("donut-lariat", 356, "แขนติดไฟ: Lariat เป็นโดนัท ยืนชิดบอส stack คู่ในวงใน",
              "Arms on fire: the Lariat is a donut; pairs stack close in, inside the hole")])
fp, fp_en = lpair_says("ชิดบอส ทาง", "close to the boss, ")
step(P2, LAR, "แขนติดไฟ ② Quadruple Lariat: stack คู่ชิดบอส", "Arms on fire ② Quadruple Lariat: pairs close in",
     "② Quadruple Lariat กับโดนัท: stack คู่ใกล้บอส คู่เดิม\nMT·D3 ตะวันตกเฉียงเหนือ\nH2·D4 ตะวันออกเฉียงเหนือ\n"
     "H1·D1 ตะวันตกเฉียงใต้\nST·D2 ตะวันออกเฉียงใต้",
     "② Quadruple Lariat with the donut: the same pairs, close to the boss\nMT·D3 north-west\nH2·D4 north-east\n"
     "H1·D1 south-west\nST·D2 south-east",
     strict=True, pic=17, scene=S.fire_quad(), says=fp, says_en=fp_en)
step(P2, LAR, "แขนติดไฟ ② Octuple Lariat: spread ชิดบอส", "Arms on fire ② Octuple Lariat: spread close in",
     "② Octuple Lariat กับโดนัท: spread 8 ทิศ ใกล้บอส\nทิศตาม spread พื้นฐาน",
     "② Octuple Lariat with the donut: spread to 8 directions close to the boss\nThe directions of the basic spread",
     strict=True, pic=18, scene=S.fire_oct(), says=fs, says_en=fs_en)
step(P2, DIVE, "แขนติดไฟ ① knockback จากจุดที่บอสลง", "Arms on fire ① knockback from where it lands",
     "ตอนร่าย ถ้าแขนบอสทั้งสองข้างติดไฟ: จุดที่บอสลงที่ขอบลาน = knockback\nแทน AoE ตามระยะ\nไม่ติดไฟ: AoE ตามระยะแบบเดิม\n\n"
     "① เข้าไปใกล้จุดที่บอสจะลงไว้ก่อน\nหรือใช้ Arm's Length / Surecast\nไม่ใช้: ดูทิศที่จะโดนผลัก อย่ากระเด็นออกนอกลาน\n\n"
     "Dive ครั้งแรกหลัง Doping Draught: knockback แน่นอน\nครั้งต่อไป: สุ่ม ดูบอสทุกครั้ง",
     "As it casts, both arms on fire: where it lands on the edge = a knockback\ninstead of the proximity AoE\nNo fire: the proximity AoE as before\n\n"
     "① Get close to where it will land beforehand\nor use Arm's Length / Surecast\nWithout them: mind which way you are pushed, don't fly off the floor\n\n"
     "The first Dive after Doping Draught: always the knockback\nAfter that: at random, check the boss every time",
     strict=False, pic=19, scene=S.kb_dive(),
     refs=[FR("knockback-dive", 362, "แขนติดไฟ: Dive เป็น knockback จากจุดที่ลง เข้าใกล้ไว้ หรือใช้ Arm's Length",
              "Arms on fire: the Dive knocks back from where it lands; stay close or use Arm's Length")])
step(P2, DIVE, "② Quadroboom Dive: stack คู่ (เหมือนเดิม)", "② Quadroboom Dive: pair stacks (as before)",
     "② หลัง knockback: Quadroboom Dive stack คู่ เหมือนเดิม\nMT·D1 ใกล้บอส ฝั่งซ้าย\nST·D2 ใกล้บอส ฝั่งขวา\n"
     "H1·D3 ไกลบอส ฝั่งซ้าย\nH2·D4 ไกลบอส ฝั่งขวา\n(ซ้าย / ขวา: หันหน้าหาบอส)",
     "② After the knockback: Quadroboom Dive pair stacks as before\nMT·D1 near the boss, left\nST·D2 near the boss, right\n"
     "H1·D3 far from the boss, left\nH2·D4 far from the boss, right\n(left / right as you face the boss)",
     strict=True, pic=7, scene=S.dive_pairs(), says=QP_SAYS[0], says_en=QP_SAYS[1])
step(P2, DIVE, "② Octoboom Dive: spread (เหมือนเดิม)", "② Octoboom Dive: spread (as before)",
     "② หลัง knockback: Octoboom Dive spread เหมือนเดิม\nใกล้บอส: MT ซ้าย / ST ขวา\nถัดออกมา: D1 ซ้าย / D2 ขวา\n"
     "ฝั่งไกล ซ้ายไปขวา: D3 / H1 / H2 / D4",
     "② After the knockback: Octoboom Dive spread as before\nNear the boss: MT left / ST right\nA little out: D1 left / D2 right\n"
     "Far side, left to right: D3 / H1 / H2 / D4",
     strict=True, pic=8, scene=S.dive_spread(), says=OCT_SAYS[0], says_en=OCT_SAYS[1])
step(P2, "Brutal Impact", "หลัง Doping Draught: ตี 6 ครั้ง", "After Doping Draught: 6 hits",
     "Brutal Impact หลัง Doping Draught: ตี 6 ครั้ง\nแรงขึ้นมากจากก่อน Doping Draught\nใช้ mitigate และ barrier",
     "Brutal Impact after Doping Draught: 6 hits\nMuch more damage than before\nUse mitigation and barriers",
     strict=False)
step(P2, "Knuckle Sandwich", "หลัง Doping Draught: ตี 6 ครั้ง", "After Doping Draught: 6 hits",
     "Knuckle Sandwich หลัง Doping Draught: ตี 6 ครั้ง\nตอนนี้ MT ยังรับคนเดียวได้",
     "Knuckle Sandwich after Doping Draught: 6 hits\nMT can still take it alone",
     strict=False,
     says={"MT": "ยังรับคนเดียวได้ (ใช้ mitigate)"}, says_en={"MT": "You can still take it alone (with mitigation)"})

# ------------------------------------------------------------------ middle part
TAG = "Tag Team + Chain Deathmatch + Lariat Combo"
step(P3, TAG, "① ร่างแยก 2 ตัว: ทุกคนโดนโซ่กับตัวหนึ่ง", "① Two clones: everybody chained to one",
     "Tag Team: ร่างแยกของบอส 2 ตัวโผล่ที่ขอบลาน\nChain Deathmatch: ทุกคนโดนโซ่ผูกกับร่างแยกตัวใดตัวหนึ่ง (สุ่ม)\n\n"
     "(T / H / D ในภาพ = Tank / Healer / DPS คนไหนก็ได้)",
     "Tag Team: two clones of the boss appear at the edge\nChain Deathmatch: everybody is chained to one of them (at random)\n\n"
     "(T / H / D in the picture = any Tank / Healer / DPS)",
     strict=False, pic=20, scene=S.tag_chain(),
     refs=[FR("tag-team-chains", 418, "Chain Deathmatch: โซ่ผูกเรากับร่างแยกตัวหนึ่ง (ทุกคนโดน)",
              "Chain Deathmatch: a chain ties you to one clone (everybody has one)")])
step(P3, TAG, "② Lariat Combo ครั้งแรก: รับแค่ของตัวที่ผูกโซ่", "② The first Lariat Combo: take only your clone's",
     "② ร่างแยกทั้ง 2 ใช้ Lariat Combo: AoE ครึ่งลาน\nครั้งแรก: ต้องโดน Lariat ของร่างแยกที่ผูกโซ่กับเรา (ตั้งใจโดน)\n"
     "หลบ Lariat ของอีกตัว\n\nดูไว้ว่าที่ปลอดภัยของครั้งแรกอยู่ไหน: ครั้งที่ 2 ใช้",
     "② Both clones use Lariat Combo: half-floor AoEs\nThe first: you must be hit by the Lariat of the clone chained to you (on purpose)\n"
     "Dodge the other clone's\n\nNote where the first one's safe spot is: the second needs it",
     strict=False, pic=21, scene=S.tag_first(),
     refs=[FR("lariat-combo", 446, "Lariat Combo: ร่างแยกพุ่งตีครึ่งลาน ครั้งแรกให้โดนของตัวที่ผูกโซ่กับเรา",
              "Lariat Combo: each clone sweeps half the floor; the first time, take your own clone's")])
step(P3, TAG, "③ ครั้งที่ 2: หลบทั้งสอง ไปมุมทแยง", "③ The second: dodge both, to the diagonal corner",
     "③ ร่างแยกใช้ Lariat Combo อีกครั้ง: ครั้งนี้หลบทั้งสองตัว\nที่ปลอดภัย: มุมทแยงตรงข้ามกับที่ปลอดภัยครั้งแรก\nวิ่งเข้าไป",
     "③ The clones use Lariat Combo again: dodge both this time\nSafe: the corner diagonally across from the first safe spot\nRun into it",
     strict=False, pic=22, scene=S.tag_second())

FF = "Final Fusedown"
step(P3, FF, "① ระเบิด 8 ลูก", "① Eight bombs",
     "Final Fusedown: ระเบิด 8 ลูกโผล่บนลาน\nfuse สั้นระเบิดก่อน แล้ว fuse ยาว\n\n"
     "ผู้เล่นก็ติด fuse ด้วย: Tank/Healer 4 คนได้แบบหนึ่ง / DPS 4 คนได้อีกแบบ\nของผู้เล่นก็สั้นระเบิดก่อน แล้วยาว\n\n"
     "ในภาพ: สายยาว = fuse ยาว / สายสั้น = fuse สั้น",
     "Final Fusedown: eight bombs appear on the floor\nShort fuses blow first, then the long ones\n\n"
     "Players get fuses too: the 4 tanks/healers one length / the 4 DPS the other\nTheirs also blow short first, then long\n\n"
     "In the picture: a long wick = long fuse / a stub = short fuse",
     strict=False, pic=23, scene=S.ff_bombs(),
     refs=[FRH("final-fusedown-bombs", 345, "Final Fusedown: ระเบิด 8 ลูก fuse สั้นระเบิดก่อน แล้ว fuse ยาว",
               "Final Fusedown: eight bombs, short fuses blow first, then the long ones")])
step(P3, FF, "② ให้ระเบิด fuse ยาวลูกเดี่ยวเป็นเหนือ", "② The lone long-fuse bomb is north",
     "② หาระเบิด fuse ยาว ลูกที่อยู่เดี่ยว: ให้เป็นทิศเหนือ\nภาพต่อจากนี้หมุนให้ลูกนั้นอยู่บน\n\n"
     "ระเบิด fuse ยาวระเบิดทีหลัง: fuse สั้นของผู้เล่นไประเบิดที่ระเบิด fuse ยาว\n"
     "แล้ว fuse ยาวของผู้เล่นไประเบิดที่ของระเบิด fuse สั้น (ที่ระเบิดไปแล้ว)\nกลุ่มที่ยังไม่ถึงตา: รอกลางลาน",
     "② Find the long-fuse bomb that stands alone: take it as north\nThe next pictures are turned so it is at the top\n\n"
     "The long-fuse bombs blow later: players with short fuses go off by the long-fuse bombs\n"
     "Then players with long fuses go off where the short-fuse bombs were (already gone)\nThe group not going waits in the middle",
     strict=False, pic=24, scene=S.ff_turned())

FIRST_TH = {"N": ("ลูกเหนือ (ลูกเดี่ยว)", "the north one (the lone one)"), "L": ("ลูกซ้าย", "the left one"),
            "R": ("ลูกขวา", "the right one"), "S": ("ลูกใต้สุด", "the southmost one")}
SECOND_TH = {"L": ("ซ้ายสุด", "the far left one"), "N": ("ซ้ายบน", "the upper left one"),
             "R": ("ขวาบน", "the upper right one"), "S": ("ขวาสุด", "the far right one")}
F_SEATS = {"TH": dict(N="H1", L="MT", R="ST", S="H2"), "DPS": dict(N="D3", L="D1", R="D2", S="D4")}
S_SEATS = {"TH": dict(L="H1", N="MT", R="ST", S="H2"), "DPS": dict(L="D3", N="D1", R="D2", S="D4")}
GRP = {"TH": ("Tank/Healer", "tanks/healers"), "DPS": ("DPS", "DPS")}


def ff_first_says(who):
    other = "DPS" if who == "TH" else "TH"
    seats = F_SEATS[who]
    th = {seats[k]: f"fuse สั้น: ไปที่ระเบิด fuse ยาว {FIRST_TH[k][0]}" for k in seats}
    en = {seats[k]: f"Short fuse: go by the long-fuse bomb, {FIRST_TH[k][1]}" for k in seats}
    for k in (DPS if other == "DPS" else TH):
        th[k], en[k] = "รอกลางลาน", "Wait in the middle"
    return th, en


def ff_second_says(who):
    other = "DPS" if who == "TH" else "TH"
    seats = S_SEATS[who]
    th = {seats[k]: f"fuse ยาว: ไปที่ของระเบิด fuse สั้น {SECOND_TH[k][0]}" for k in seats}
    en = {seats[k]: f"Long fuse: go where a short-fuse bomb was, {SECOND_TH[k][1]}" for k in seats}
    for k in (DPS if other == "DPS" else TH):
        th[k], en[k] = "รอกลางลาน", "Wait in the middle"
    return th, en


def ff_first_note(who):
    s = F_SEATS[who]
    g, g_en = GRP[who]
    o, o_en = GRP["DPS" if who == "TH" else "TH"]
    return (f"③ {g} (fuse สั้น) ออกไปที่ระเบิด fuse ยาว ตาม macro\n{s['N']} ลูกเหนือ (ลูกเดี่ยว)\n{s['L']} ลูกซ้าย\n"
            f"{s['R']} ลูกขวา\n{s['S']} ลูกใต้สุด\n\n{o} รอกลางลาน",
            f"③ The {g_en} (short fuses) go by the long-fuse bombs, as the macro says\n{s['N']} the north one (the lone one)\n"
            f"{s['L']} the left one\n{s['R']} the right one\n{s['S']} the southmost one\n\nThe {o_en} wait in the middle")


def ff_second_note(who):
    s = S_SEATS[who]
    g, g_en = GRP[who]
    o, o_en = GRP["DPS" if who == "TH" else "TH"]
    return (f"④ ระเบิดรอบแรกจบ: {g} (fuse ยาว) ออกไปที่ของระเบิด fuse สั้น ตาม macro\n{s['L']} ซ้ายสุด\n{s['N']} ซ้ายบน\n"
            f"{s['R']} ขวาบน\n{s['S']} ขวาสุด\n\n{o} รอกลางลาน",
            f"④ Once the first blasts are over: the {g_en} (long fuses) go where the short-fuse bombs were, as the macro says\n"
            f"{s['L']} the far left one\n{s['N']} the upper left one\n{s['R']} the upper right one\n{s['S']} the far right one\n\n"
            f"The {o_en} wait in the middle")


# Tank/Healer long: DPS short go first
n, n_en = ff_first_note("DPS")
a, a_en = ff_first_says("DPS")
step(P3, FF, "Tank/Healer fuse ยาว ③ DPS ออกไปก่อน", "Tanks/healers long ③ DPS go first",
     "กรณี Tank/Healer ได้ fuse ยาว (DPS ได้ fuse สั้น)\n" + n, "When tanks/healers have the long fuses (DPS short)\n" + n_en,
     strict=True, pic=25, scene=S.ff_first("DPS"), says=a, says_en=a_en,
     refs=[FR("final-fusedown-spread", 566, "Final Fusedown: กลุ่ม fuse สั้นยืนที่ระเบิด fuse ยาว อีกกลุ่มรอกลาง",
              "Final Fusedown: the short fuses stand by the long-fuse bombs, the others wait in the middle")])
n, n_en = ff_second_note("TH")
a, a_en = ff_second_says("TH")
step(P3, FF, "Tank/Healer fuse ยาว ④ Tank/Healer ออกไป", "Tanks/healers long ④ tanks/healers go",
     "กรณี Tank/Healer ได้ fuse ยาว\n" + n, "When tanks/healers have the long fuses\n" + n_en,
     strict=True, pic=26, scene=S.ff_second("TH"), says=a, says_en=a_en)
# DPS long: tanks/healers short go first
n, n_en = ff_first_note("TH")
a, a_en = ff_first_says("TH")
step(P3, FF, "DPS fuse ยาว ③ Tank/Healer ออกไปก่อน", "DPS long ③ tanks/healers go first",
     "กรณี DPS ได้ fuse ยาว (Tank/Healer ได้ fuse สั้น)\nระเบิด 8 ลูกวางแบบเดียวกัน\n" + n,
     "When the DPS have the long fuses (tanks/healers short)\nThe eight bombs stand the same way\n" + n_en,
     strict=True, pic=28, scene=S.ff_first("TH"), says=a, says_en=a_en)
n, n_en = ff_second_note("DPS")
a, a_en = ff_second_says("DPS")
step(P3, FF, "DPS fuse ยาว ④ DPS ออกไป", "DPS long ④ DPS go",
     "กรณี DPS ได้ fuse ยาว\n" + n, "When the DPS have the long fuses\n" + n_en,
     strict=True, pic=29, scene=S.ff_second("DPS"), says=a, says_en=a_en)

FFD = "Fusefield + Bombarian Flame"
ORD = {"MT": 1, "ST": 2, "H1": 3, "H2": 4, "D1": 1, "D2": 2, "D3": 3, "D4": 4}
EN_ORD = {1: "first", 2: "second", 3: "third", 4: "fourth"}
step(P3, FFD, "ดับไฟบนสาย fuse ตามลำดับ", "Put out the fuse fires in order",
     "Fusefield: กลางลานกลายเป็นพื้นตาย (เข้าไป = ตาย)\nสาย fuse วิ่งเข้ากลาง: ไฟถึงกลางลาน = wipe\nเหยียบไฟบนสาย = ดับ\n\n"
     "debuff 25 วินาที: รับสายสั้น\ndebuff 44 วินาที: รับสายยาว\n\n"
     "หาสายของตัวเอง: เริ่มจาก A วนตามเข็มนาฬิกา\nTank/Healer: MT > ST > H1 > H2\nDPS: D1 > D2 > D3 > D4\n\n"
     "ตัวอย่างในภาพ: H1 ได้สายสั้น = สายสั้นเส้นที่ 3 นับจาก A = ตะวันออกเฉียงใต้",
     "Fusefield: the middle becomes a deadly floor (step in = die)\nFuses burn in towards it: a fire that reaches the middle = a wipe\nStep on a fire to put it out\n\n"
     "A 25 s debuff: take a short fuse\nA 44 s debuff: take a long fuse\n\n"
     "Find yours: start at A and go clockwise\nTanks/healers: MT > ST > H1 > H2\nDPS: D1 > D2 > D3 > D4\n\n"
     "Example as drawn: H1 has a short one = the third short fuse from A = south-east",
     strict=True, pic=30, scene=S.fusefield(),
     says={k: f"จาก A ตามเข็มนาฬิกา: สายเส้นที่ {ORD[k]} ที่ยาวตรงกับ debuff ของตัวเอง" for k in ALL},
     says_en={k: f"From A clockwise: the {EN_ORD[ORD[k]]} fuse of your debuff's length" for k in ALL},
     refs=[FR("fusefield", 662, "Fusefield: ไฟวิ่งตามสาย fuse เข้ากลาง เหยียบดับตามลำดับ ห้ามเข้ากลาง",
              "Fusefield: fires run along the fuses to the middle; stomp them out in order, never step in the middle")])
step(P3, FFD, "รอ HP กลับมาและ debuff หาย ก่อนเหยียบ", "Wait for HP and the debuff before stepping on",
     "เหยียบไฟทุกครั้ง: raid-wide ทั้งปาร์ตี้ + debuff รับดาเมจเพิ่ม (vulnerability)\n"
     "คนถัดไปเหยียบตอน HP ยังไม่กลับ หรือ debuff ยังอยู่ = wipe\n"
     "รอ HP กลับมาและ debuff หายก่อน แล้วค่อยเหยียบ",
     "Every stomp: a raid-wide on the party + a vulnerability-up debuff\n"
     "The next stomp while HP is low or the debuff is still on = a wipe\n"
     "Wait until HP is back and the debuff has gone, then stomp",
     strict=False)

# ------------------------------------------------------------------ later part
BS = "Octoboom Bombarian Special / Quadroboom Bombarian Special"
step(P4, BS, "① raid-wide 5 ครั้ง แล้ววงกลม: ออกห่าง", "① 5 raid-wides, then a circle: step out",
     "Bombarian Special: raid-wide กายภาพ (physical) 10 ครั้งติดกัน (นับ Shock ตอนท้ายด้วย)\n"
     "ลำดับ: raid-wide 5 ครั้ง > วงกลมรอบบอส > โดนัท > raid-wide > knockback จาก Dive > 4 หรือ 8 Shock\n"
     "ระวังเป็นพิเศษ: ครั้งที่ 6–7 / knockback / Shock หลัง knockback\n\n"
     "① raid-wide 5 ครั้ง แล้วครั้งที่ 6 เป็นวงกลมรอบบอส: ออกห่างบอส",
     "Bombarian Special: 10 physical raid-wide hits in a row (counting the Shock at the end)\n"
     "Order: 5 raid-wides > a circle around the boss > a donut > a raid-wide > the Dive's knockback > 4 or 8 Shock\n"
     "Mind the 6th–7th hits / the knockback / the Shock after it\n\n"
     "① 5 raid-wides, then the 6th is a circle around the boss: step away from it",
     strict=False, pic=31, scene=S.bs_circle(),
     refs=[FR("bombarian-special", 970, "Bombarian Special: raid-wide 5 ครั้ง > วงกลม > โดนัท > knockback > Shock",
              "Bombarian Special: 5 raid-wides > circle > donut > knockback > Shock")])
step(P4, BS, "② โดนัททันที: เข้าในวงเป้าบอส", "② A donut at once: into the target circle",
     "② ครั้งที่ 7 เป็นโดนัททันที: เข้าไปในวงเป้า (target circle) ของบอส",
     "② The 7th is a donut right away: get inside the boss's target circle",
     strict=False, pic=32, scene=S.bs_donut())
xp, xp_en = lpair_says()
step(P4, BS, "③ วงเตือน knockback: ยืนเป็นรูป X", "③ The knockback telegraph: stand in an X",
     "③ วงเตือน knockback ขึ้นกลางลาน: ยืนแยกเป็นรูป X (4 ทิศเฉียง) ไว้ก่อน\n"
     "MT·D3 ตะวันตกเฉียงเหนือ\nH2·D4 ตะวันออกเฉียงเหนือ\nH1·D1 ตะวันตกเฉียงใต้\nST·D2 ตะวันออกเฉียงใต้",
     "③ The knockback telegraph appears in the middle: stand in an X (the 4 diagonals)\n"
     "MT·D3 north-west\nH2·D4 north-east\nH1·D1 south-west\nST·D2 south-east",
     strict=True, pic=33, scene=S.bs_kb_mark(), says=xp, says_en=xp_en)
step(P4, BS, "④ Dive: knockback ไปมุมลาน", "④ The Dive: knocked into the corners",
     "④ บอส Dive ลงกลางลาน: knockback จากกลาง\nยืนให้กระเด็นไปมุมลาน (ทิศเฉียง)\nทิศหลัก (เหนือ ใต้ ออก ตก) = กระเด็นออกนอกลาน",
     "④ The boss dives into the middle: knockback from the middle\nStand so you fly into a corner (a diagonal)\nNorth, south, east or west = off the floor",
     strict=True, pic=34, scene=S.bs_kb(),
     says={k: f"กระเด็นไปมุม{DIR[LPAIR[k][0]][0]}" for k in ALL},
     says_en={k: f"Fly into the {DIR[LPAIR[k][0]][1]} corner" for k in ALL},
     refs=[FR("bombarian-special-knockback", 980, "Bombarian Special: knockback จากกลาง ยืนเฉียงให้กระเด็นไปมุม",
              "Bombarian Special: knockback from the middle; stand on a diagonal to fly into a corner")])
step(P4, BS, "⑤ Quadroboom: stack คู่", "⑤ Quadroboom: pair stacks",
     "⑤ แล้ว Shock ลง\nQuadroboom Bombarian Special (4 Shock): stack คู่ ตามรูป X\n"
     "MT·D3 ตะวันตกเฉียงเหนือ\nH2·D4 ตะวันออกเฉียงเหนือ\nH1·D1 ตะวันตกเฉียงใต้\nST·D2 ตะวันออกเฉียงใต้",
     "⑤ Then the Shock\nQuadroboom Bombarian Special (4 Shock): pair stacks on the X\n"
     "MT·D3 north-west\nH2·D4 north-east\nH1·D1 south-west\nST·D2 south-east",
     strict=True, pic=35, scene=S.bs_pairs(), says=xp, says_en=xp_en, mech_en=BS)
step(P4, BS, "⑥ Octoboom: spread พื้นฐาน", "⑥ Octoboom: the basic spread",
     "⑥ Octoboom Bombarian Special (8 Shock): spread ตาม spread พื้นฐาน",
     "⑥ Octoboom Bombarian Special (8 Shock): the basic spread",
     strict=True, pic=36, scene=S.bs_spread(), says=bs, says_en=bs_en)

FOF = "Fuses of Fury + Tag Team + Chain Deathmatch"
step(P4, FOF, "① ระเบิดโผล่", "① Bombs appear",
     "ท่ารวม: ระเบิด Fuses of Fury + โซ่จากบอสและร่างแยก\nMurderous Mist ของบอส: ทุกคนต้องโดน\n"
     "Lariat ของร่างแยกที่ผูกโซ่กับเรา: ต้องโดน 1 ครั้ง\nร่างแยกใช้ Lariat 2 ครั้ง: ครั้งที่ 2 หลบ\n\n① ระเบิดโผล่ (fuse สั้น / fuse ยาว)",
     "All at once: Fuses of Fury's bombs + chains from the boss and a clone\nThe boss's Murderous Mist: everybody must be hit\n"
     "The Lariat of the clone chained to you: be hit once\nThe clones lariat twice: dodge the second\n\n① Bombs appear (short / long fuses)",
     strict=False, pic=37, scene=S.fof_bombs(),
     refs=[FR("fuses-of-fury", 1015, "Fuses of Fury: ระเบิดพร้อมร่างแยก fuse สั้นระเบิดก่อน",
              "Fuses of Fury: bombs with the clones; the short fuses blow first")])
step(P4, FOF, "② โซ่จากบอสและร่างแยก", "② Chains from the boss and a clone",
     "② ทุกคนโดนโซ่ 2 เส้น: จากตัวบอส และจากร่างแยก 1 ตัว",
     "② Everybody gets two chains: one from the boss, one from a clone",
     strict=False, pic=38, scene=S.fof_chains())
step(P4, FOF, "③ fuse สั้นระเบิด: ไปฝั่งระเบิด fuse ยาว", "③ Short fuses blow: to the long-fuse side",
     "③ ระเบิด fuse สั้นระเบิดก่อน: หลบไปฝั่งระเบิด fuse ยาว",
     "③ The short-fuse bombs blow first: get to the long-fuse side",
     strict=False, pic=39, scene=S.fof_short())
step(P4, FOF, "④ fuse ยาวระเบิด: ไปจุดที่โดน Mist และ Lariat ของตัวเอง", "④ Long fuses blow: to where the Mist and your Lariat hit",
     "④ แล้วระเบิด fuse ยาวระเบิด\nตอนนี้ร่างแยกเตรียม Lariat\n"
     "ไปยืนจุดที่โดน Murderous Mist ของบอส\nและโดน Lariat ของร่างแยกที่ผูกโซ่กับเรา",
     "④ Then the long-fuse bombs blow\nThe clones get ready to lariat\n"
     "Stand where the boss's Murderous Mist hits you\nand the Lariat of your own clone hits you",
     strict=False, pic=40, scene=S.fof_long())
step(P4, FOF, "⑤ Lariat + Murderous Mist", "⑤ Lariat + Murderous Mist",
     "⑤ Lariat ของร่างแยก + Murderous Mist (270 องศา) ลงพร้อมกัน\nโดนทั้งสอง: Mist และ Lariat ของร่างแยกตัวเอง 1 ครั้ง",
     "⑤ The clones' Lariat + Murderous Mist (270°) land together\nBe hit by both: the Mist and your own clone's Lariat, once",
     strict=False, pic=41, scene=S.fof_lariat(),
     refs=[FR("mist-clone-lariat", 1040, "Murderous Mist + Lariat: ยืนในหมอกบอส และในแนว Lariat ของร่างแยกตัวเอง",
              "Murderous Mist + Lariat: stand in the boss's mist and in your own clone's Lariat")])
step(P4, FOF, "⑥ Lariat ครั้งที่ 2: มุมทแยง", "⑥ The second Lariat: the diagonal corner",
     "⑥ Lariat ครั้งที่ 2: ที่ปลอดภัยคือมุมทแยงตรงข้ามกับที่ปลอดภัยครั้งแรก",
     "⑥ The second Lariat: safe in the corner diagonally across from the first safe spot",
     strict=False, pic=42, scene=S.fof_second())

SPIN = "Fuse or Foe + Infernal Spin"
step(P4, SPIN, "① หลบ Infernal Spin ก่อน", "① Dodge Infernal Spin first",
     "Fuse or Foe: ทุกคนติด fuse: 4 คนยาว / 4 คนสั้น\nแผนนี้ไม่ต้องดูว่าตัวเองได้ fuse สั้นหรือยาว\n\n"
     "Infernal Spin: บอสหมุนตัว ปล่อย AoE รูปพัดด้านหน้า\n+ AoE วงกลม หรือ โดนัท เตือนขึ้นต่อกันหลายครั้ง\n\n"
     "① หลบพัดที่หมุนให้จบก่อน",
     "Fuse or Foe: everybody gets a fuse: 4 long / 4 short\nWith this plan you needn't check which you have\n\n"
     "Infernal Spin: the boss spins with a cone in front\n+ circle or donut telegraphs one after another\n\n"
     "① Dodge the spinning cone first",
     strict=False,
     refs=[FR("infernal-spin", 1190, "Infernal Spin: พัดหมุนรอบบอส หลบให้จบก่อน แล้วไปที่ marker ของตัวเอง",
              "Infernal Spin: a cone spins round the boss; dodge it first, then go to your marker")])
END1 = {"D3": "4", "MT": "A", "D4": "1", "D1": "D", "D2": "B", "H1": "3", "ST": "C", "H2": "2"}
END2 = {"D3": "1", "MT": "A", "D4": "2", "D1": "D", "D2": "B", "H1": "4", "ST": "C", "H2": "3"}
END_DIR = {"D3": "NW", "MT": "N", "D4": "NE", "D1": "W", "D2": "E", "H1": "SW", "ST": "S", "H2": "SE"}


def end_says(m):
    return ({k: f"Marker {m[k]} ({DIR[END_DIR[k]][0]})" for k in ALL}, {k: f"Marker {m[k]} ({DIR[END_DIR[k]][1]})" for k in ALL})


# game8's first picture of the ends is drawn on the second marker set, its second on the first
e2, e2_en = end_says(END2)
step(P4, SPIN, "② ไปที่ marker ของตัวเอง: จุดยืนสุดท้าย (Marker แบบที่ 2)", "② To your marker: where you end (waymarks set 2)",
     "② หลบพัดเสร็จ: รีบไปใกล้ marker ของจุด spread พื้นฐานตัวเอง\nขยับหลบ AoE เตือนรอบๆ marker นั้นทีละนิด\n"
     "ทุกคนทำแบบนี้: fuse ของผู้เล่นระเบิดลงตัวเอง\n\n"
     "จุดยืนสุดท้ายหลังหลบเสร็จ (Marker แบบที่ 2):\nแถวเหนือ: D3 1 / MT A / D4 2\nกลาง: D1 D / D2 B\nแถวใต้: H1 4 / ST C / H2 3",
     "② Spin dodged: hurry to near your basic-spread marker\nDodge the telegraphs around it with small steps\n"
     "If everybody does this, the player fuses resolve themselves\n\n"
     "Where each ends up (waymarks set 2):\nNorth row: D3 1 / MT A / D4 2\nMiddle: D1 D / D2 B\nSouth row: H1 4 / ST C / H2 3",
     strict=True, pic=43, scene=S.fof_end(2), says=e2, says_en=e2_en)
e1, e1_en = end_says(END1)
step(P4, SPIN, "② จุดยืนสุดท้าย (Marker แบบที่ 1)", "② Where you end (waymarks set 1)",
     "จุดยืนสุดท้าย ถ้าใช้ Marker แบบที่ 1:\nแถวเหนือ: D3 4 / MT A / D4 1\nกลาง: D1 D / D2 B\nแถวใต้: H1 3 / ST C / H2 2",
     "Where each ends up with waymarks set 1:\nNorth row: D3 4 / MT A / D4 1\nMiddle: D1 D / D2 B\nSouth row: H1 3 / ST C / H2 2",
     strict=True, pic=44, scene=S.fof_end(1), says=e1, says_en=e1_en)

BBL = "Barbarous Barrage + Lariat Combo"
step(P4, BBL, "① tower สุดท้าย: บินไปฝั่งที่แขนบอสไม่เรือง", "① The last tower: fly to the side of the arm not glowing",
     "Barbarous Barrage รอบหลัง: ทำ tower เหมือนรอบแรก\nแต่ตอนจบเป็น Lariat Combo แทน Murderous Mist\n"
     "Lariat Combo: Lariat 2 ครั้งติดกัน ตีไปทางแขนบอสที่เรืองแสง\n\n"
     "① จาก tower กลางอันสุดท้าย: ให้ knockback พาไปทางทแยง ฝั่งที่แขนบอสไม่เรือง",
     "Barbarous Barrage, later: the towers as the first time\nbut it ends with Lariat Combo instead of Murderous Mist\n"
     "Lariat Combo: two lariats in a row, towards the boss's glowing arm\n\n"
     "① From the last middle tower: let the knockback take you diagonally to the side of the arm that is not glowing",
     strict=False,
     refs=[FR("barrage-lariat-combo", 1262, "Barbarous Barrage รอบหลัง: จบด้วย Lariat Combo หลบไปฝั่งแขนที่ไม่เรือง",
              "Barbarous Barrage, later: it ends with Lariat Combo; go to the side of the arm not glowing")])
step(P4, BBL, "② ดูแขนบอสอีกครั้ง", "② Check the arms again",
     "② หลบครั้งแรกได้แล้ว: ดูแขนบอส (ที่ขอบลาน) ทันที\nครั้งที่ 2 ไม่จำเป็นต้องตีฝั่งตรงข้าม\nอาจตีฝั่งเดิมซ้ำ: ดูแขนที่เรืองให้ชัด",
     "② First one dodged: look at the boss's arms (at the edge) at once\nThe second need not hit the other side\nIt may hit the same side again: read the glowing arm",
     strict=False)

# ------------------------------------------------------------------ last part
step(P5, "Special Bombarian Special", "หมดเวลา (enrage)", "Out of time (enrage)",
     "Special Bombarian Special: ท่าหมดเวลา (enrage)\nร่ายเสร็จแล้วยังไม่จบทันที\n"
     "บอสใช้ Bombarian Special อีกชุด: raid-wide 5 ครั้ง > วงกลมรอบบอส > โดนัท แล้วจึงหมดเวลา\n"
     "หลังร่ายเสร็จยังตีได้อีกราว 15 วินาที: ตีต่อจนวินาทีสุดท้าย",
     "Special Bombarian Special: the enrage\nThe fight is not over when the cast ends\n"
     "The boss does one more Bombarian Special: 5 raid-wides > a circle around it > a donut, and only then the enrage\n"
     "About 15 s of attacking are left after the cast: keep hitting to the end",
     strict=False,
     refs=[FRH("special-bombarian-special", 865, "Special Bombarian Special: ร่ายเสร็จแล้วยังตีได้อีกราว 15 วินาที",
               "Special Bombarian Special: about 15 s of attacking are left after the cast")])

# ------------------------------------------------------------------ guide
NOTE = ("แผนตาม game8: macro ตามวิดีโอของ Nukemaru\n"
        "Marker: ABCD บอกทิศ / 1234 ใช้ตอน Fuse or Foe (ดู 2 ขั้นแรก)\n\n"
        "spread พื้นฐาน:\nแถวเหนือ: D3 / MT / D4\nกลาง: H1 / H2\nแถวใต้: D1 / ST / D2\n\n"
        "คู่ Quadruple Lariat: MT·D3 ตะวันตกเฉียงเหนือ / H2·D4 ตะวันออกเฉียงเหนือ / H1·D1 ตะวันตกเฉียงใต้ / ST·D2 ตะวันออกเฉียงใต้\n\n"
        "คู่ Quadroboom Dive: MT·D1 / ST·D2 ใกล้บอส / H1·D3 / H2·D4 ไกลบอส\n\n"
        "Barbarous Barrage:\ntower แรก: Melee เหนือ หรือ ตะวันตก / Range ใต้ หรือ ตะวันออก\n"
        "tower ที่ 2: กลุ่ม MT (MT D1 H1 D3) ซ้าย / กลุ่ม ST (ST D2 H2 D4) ขวา\n\n"
        "Final Fusedown: ระเบิด fuse ยาวลูกเดี่ยว = เหนือ\n\n"
        "Fusefield: จาก A ตามเข็มนาฬิกา\nMT > ST > H1 > H2\nD1 > D2 > D3 > D4\n\n"
        "Bombarian Special: 8 Shock spread พื้นฐาน / 4 Shock คู่รูป X\n\n"
        "Fuse or Foe จุดยืนสุดท้าย:\nแถวเหนือ: D3 / MT / D4\nกลาง: D1 / D2\nแถวใต้: H1 / ST / H2")
NOTE_EN = ("Plan follows game8: the macro is from Nukemaru's video\n"
           "Waymarks: ABCD give the directions / 1234 are for Fuse or Foe (see the first two steps)\n\n"
           "Basic spread:\nNorth row: D3 / MT / D4\nMiddle: H1 / H2\nSouth row: D1 / ST / D2\n\n"
           "Quadruple Lariat pairs: MT·D3 north-west / H2·D4 north-east / H1·D1 south-west / ST·D2 south-east\n\n"
           "Quadroboom Dive pairs: MT·D1 / ST·D2 near the boss / H1·D3 / H2·D4 far from it\n\n"
           "Barbarous Barrage:\nFirst towers: Melee north or west / Range south or east\n"
           "Second towers: MT team (MT D1 H1 D3) left / ST team (ST D2 H2 D4) right\n\n"
           "Final Fusedown: the lone long-fuse bomb = north\n\n"
           "Fusefield: from A, clockwise\nMT > ST > H1 > H2\nD1 > D2 > D3 > D4\n\n"
           "Bombarian Special: 8 Shock the basic spread / 4 Shock pairs on the X\n\n"
           "Fuse or Foe, where each ends:\nNorth row: D3 / MT / D4\nMiddle: D1 / D2\nSouth row: H1 / ST / H2")

CHEST_LEGS = [  # (kind, jobs, [(piece, icon)])
    ("Fending", "PLD WAR DRK GNB", [("Coat", "057000/057093"), ("Breeches", "057000/057621")]),
    ("Maiming", "DRG RPR", [("Coat", "057000/057094"), ("Breeches", "057000/057622")]),
    ("Striking", "MNK SAM BST", [("Coat", "057000/057097"), ("Brais", "057000/057625")]),
    ("Scouting", "NIN VPR", [("Coat", "057000/057099"), ("Brais", "057000/057627")]),
    ("Aiming", "BRD MCH DNC", [("Jacket", "057000/057098"), ("Brais", "057000/057626")]),
    ("Healing", "WHM SCH AST SGE", [("Coat", "057000/057095"), ("Brais", "057000/057623")]),
    ("Casting", "BLM SMN RDM PCT", [("Coat", "057000/057096"), ("Brais", "057000/057624")]),
]
pieces = [{"name": f"Dark Horse Champion's {p} of {k}", "job": jobs, "icon_src": ICON(f"ui/icon/{i}_hr1.tex")}
          for k, jobs, ps in CHEST_LEGS for p, i in ps]
HHIHWI = {"map": {"map": "x6t1/00", "size": 180, "x": 8.7, "y": 13.4, "label": "Hhihwi"},
          "say": "จุดแลก: Hhihwi ใน Solution Nine (X: 8.7 Y: 13.4)", "say_en": "Where to exchange: Hhihwi in Solution Nine (X: 8.7 Y: 13.4)"}
rewards = [
    {"kind": "token", "name": "AAC Illustrated: LHW Edition III", "icon_src": ICON("ui/icon/026000/026459_hr1.tex"),
     "say": "ได้ 1 เล่มเมื่อเคลียร์ (การันตี)\n\nแลกที่ Hhihwi (Arcadion Relic Exchange) ใน Solution Nine (X: 8.7 Y: 13.4)\n"
            "ตัว / ขา Dark Horse Champion's IL730: 6 เล่ม ต่อชิ้น\nSurgelight Twine: 4 เล่ม\nSurgelight Solvent: 4 เล่ม\n"
            "AAC Illustrated: LHW Edition IV 1 เล่ม แลกเป็นเล่มนี้ได้ 1 เล่ม",
     "say_en": "Every clear gives 1 (guaranteed)\n\nExchange them with Hhihwi (Arcadion Relic Exchange) in Solution Nine (X: 8.7 Y: 13.4)\n"
               "Dark Horse Champion's body / legs, IL730: 6 per piece\nSurgelight Twine: 4\nSurgelight Solvent: 4\n"
               "One AAC Illustrated: LHW Edition IV can be traded for one of these",
     "pics": [HHIHWI]},
    {"kind": "other", "name": "Dark Horse Champion's Chest / Leg Gear Coffer (IL 730)", "ilvl": 730,
     "icon_src": ICON("ui/icon/026000/026559_hr1.tex"),
     "say": "หีบมีกล่องอุปกรณ์ ตัว 1 กล่อง / ขา 1 กล่อง (ทอยของ)\nเปิดแล้วได้ชิ้นของอาชีพตัวเอง IL730\n"
            "หรือแลกด้วย AAC Illustrated: LHW Edition III 6 เล่ม ต่อชิ้น\nแตะไอคอนเพื่อดูชื่อชิ้น",
     "say_en": "The chest holds one body and one leg gear coffer (rolled for)\nOpening one gives your job's IL730 piece\n"
               "Or exchange 6 AAC Illustrated: LHW Edition III per piece\nTap an icon for the piece's name",
     "pieces": pieces},
    {"kind": "other", "name": "Surgelight Twine", "icon_src": ICON("ui/icon/021000/021686_hr1.tex"),
     "say": "หีบมี 1 ชิ้น (ทอยของ) หรือแลกด้วย AAC Illustrated: LHW Edition III 4 เล่ม\n"
            "ใช้อัปเกรดชุด Quetzalli (หัว ตัว มือ ขา เท้า IL720) เป็น Augmented Quetzalli (IL730)",
     "say_en": "The chest holds 1 (rolled for), or exchange 4 AAC Illustrated: LHW Edition III\n"
               "Upgrades Quetzalli armour (head, body, hands, legs, feet, IL720) to Augmented Quetzalli (IL730)"},
    {"kind": "other", "name": "Surgelight Solvent", "icon_src": ICON("ui/icon/027000/027637_hr1.tex"),
     "say": "หีบมี 1 ชิ้น (ทอยของ) หรือแลกด้วย AAC Illustrated: LHW Edition III 4 เล่ม\n"
            "ใช้อัปเกรดอาวุธ Quetzalli (IL720) เป็น Augmented Quetzalli (IL730)",
     "say_en": "The chest holds 1 (rolled for), or exchange 4 AAC Illustrated: LHW Edition III\n"
               "Upgrades a Quetzalli weapon (IL720) to Augmented Quetzalli (IL730)"},
]

guide = {
    "slug": "m3s", "short": "M3S", "sort": 3,
    "name": "Brute Bomber · AAC Light-heavyweight M3 (Savage)",
    "category": "savage", "expansion": "Dawntrail", "patch": "7.05",
    "source_name": "game8", "source_url": "https://game8.jp/ff14/630870",
    "content_key": "leg:990",
    "note": NOTE, "en": {"note": NOTE_EN},
    "req": {"level": 100, "ilvl": 710, "party": 8, "minutes": 90,
            "unlock": "ปลดล็อก AAC Light-heavyweight (normal) ก่อน: เควสต์ A New Challenger Appears จาก stylish stranger ใน Solution Nine (X: 19.1 Y: 18.8)\n"
                      "เคลียร์ AAC Light-heavyweight (normal) ให้ครบ: เควสต์สุดท้าย The Neoteric Witch\n"
                      "แล้วคุยกับ Gabbro ที่ Solution Nine — Recreation Zone (X: 22.3 Y: 17.1) ใกล้ aethernet True Vue\n"
                      "M3S เข้าได้หลังเคลียร์ AAC Light-heavyweight M2 (Savage)",
            "unlock_en": "Unlock AAC Light-heavyweight (normal) first: the quest A New Challenger Appears from the stylish stranger in Solution Nine (X: 19.1 Y: 18.8)\n"
                         "Finish AAC Light-heavyweight (normal): the last quest is The Neoteric Witch\n"
                         "then talk to Gabbro in Solution Nine — Recreation Zone (X: 22.3 Y: 17.1), near the True Vue aethernet shard\n"
                         "M3S opens once AAC Light-heavyweight M2 (Savage) is cleared",
            "unlock_pics": [{"map": {"map": "x6t1/00", "size": 180, "x": 19.1, "y": 18.8, "label": "stylish stranger"},
                             "say": "Solution Nine (X: 19.1 Y: 18.8) — stylish stranger", "say_en": "Solution Nine (X: 19.1 Y: 18.8) — stylish stranger"},
                            {"map": {"map": "x6t1/00", "size": 180, "x": 22.3, "y": 17.1, "label": "Gabbro"},
                             "say": "Solution Nine (X: 22.3 Y: 17.1) — Gabbro", "say_en": "Solution Nine (X: 22.3 Y: 17.1) — Gabbro"}]},
    "macro_en": MACRO_EN, "macro_ja": MACRO_JA,
    "xref_name": "xivjpraids.com", "xref_url": "https://xivjpraids.com/7.0_dawntrail/savage_raids/m3s/",
}

defaults = {"frame": [1, 1], "bg": "#5b5c60", "arena": dict(S.ARENA), "waymarks": dict(S.WAYMARKS),
            "iconSize": 5.4, "markSize": 5.0, "bossSize": 7.5, "ring": 5.0}

data = {"guide": guide, "defaults": defaults, "steps": steps, "rewards": rewards}
json.dump(data, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("steps", len(steps), "scenes", sum(1 for s in steps if s["scene"]), "refs", sum(len(s.get("refs", [])) for s in steps))
