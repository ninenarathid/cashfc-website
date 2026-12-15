"""Builds scripts/guides/data/m2s.json (M2S, Honey B. Lovely: game8's plan, Nukemaru's and Hamukatsu's videos).
usage (from the worktree root): python -I scripts/guides/builders/m2s/m2s/tools/gen.py"""
import sys, json, os, re, html
sys.stdout.reconfigure(encoding="utf-8")
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import scenes as S

WORK = r"scripts/guides/.work/m2s"
OUT = r"scripts/guides/data/m2s.json"
URLS = [l.strip() for l in open(WORK + "/imgs.txt", encoding="utf-8") if l.strip()]
G8 = lambda k: URLS[k - 1]          # game8 picture k = dl/img/kk
ICON = lambda p: f"https://v2.xivapi.com/api/asset?path={p}&format=png"
NUKE, HAM = "p9tE-x0XEC4", "G2NcWfpGNt0"
FR = lambda name, t, say, say_en: (f"frames/m2s/{name}.webp", say, say_en, "Nukemaru", f"https://youtu.be/{NUKE}?t={t}")
FRH = lambda name, t, say, say_en: (f"frames/m2s/{name}.webp", say, say_en, "Hamukatsu", f"https://youtu.be/{HAM}?t={t}")

# xivjpraids' macro blocks, as they are (English first, then Japanese)
_x = open(WORK + "/dl/xjr-m2s.html", encoding="utf-8").read()
PRES = [html.unescape(re.sub(r"<[^>]+>", "", p)) for p in re.findall(r"<pre[^>]*>(.*?)</pre>", _x, re.S)]
MACRO_EN, MACRO_JA = PRES[0].rstrip("\n"), PRES[1].rstrip("\n")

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
P2 = ("ช่วง 1st Beat", "1st Beat")
P3 = ("Alarm Pheromones ครั้งที่ 1", "Alarm Pheromones, first time")
P4 = ("ช่วง 2nd Beat", "2nd Beat")
P5 = ("Alarm Pheromones ครั้งที่ 2", "Alarm Pheromones, second time")
P6 = ("ช่วง 3rd Beat", "3rd Beat")
P7 = ("ช่วงท้าย", "Last part")

ALL = ["MT", "ST", "H1", "H2", "D1", "D2", "D3", "D4"]
TH = ["MT", "ST", "H1", "H2"]
DPS = ["D1", "D2", "D3", "D4"]

# the four pairs and where each stands (the macro's pair stacks)
PAIR_TH = {"MT": ("ตะวันตกเฉียงเหนือ", "north-west", "D3"), "ST": ("ตะวันออกเฉียงเหนือ", "north-east", "D4"),
           "H1": ("ตะวันตกเฉียงใต้", "south-west", "D1"), "H2": ("ตะวันออกเฉียงใต้", "south-east", "D2")}
PAIR = dict(PAIR_TH)
for k, (th, en, d) in PAIR_TH.items():
    PAIR[d] = (th, en, k)


def pair_says():
    return ({k: f"{PAIR[k][0]} คู่กับ {PAIR[k][2]}" for k in ALL},
            {k: f"{PAIR[k][1][0].upper() + PAIR[k][1][1:]}, with {PAIR[k][2]}" for k in ALL})


# ------------------------------------------------------------------ setup
step(P0, "Waymarks", "Marker ตามภาพของ game8", "Waymarks as game8 draws them",
     "Marker ตามภาพของ game8:\nA เหนือ\nB ตะวันออก\nC ใต้\nD ตะวันตก\n"
     "1 ตะวันออกเฉียงเหนือ\n2 ตะวันออกเฉียงใต้\n3 ตะวันตกเฉียงใต้\n4 ตะวันตกเฉียงเหนือ\n\n"
     "ABCD ใช้บอกทิศ เหนือ ใต้ ออก ตก\n1234 คือจุดหลบ AoE กากบาทใหญ่ของ Centerstage Combo / Outerstage Combo",
     "Waymarks as game8 draws them:\nA north\nB east\nC south\nD west\n"
     "1 north-east\n2 south-east\n3 south-west\n4 north-west\n\n"
     "ABCD give north, south, east and west\n1234 are where to dodge the big cross of Centerstage Combo / Outerstage Combo",
     strict=False, pic=1, scene=S.waymarks())

# ------------------------------------------------------------------ first part
step(P1, "Call Me Honey", "raid-wide เวทแรงมาก", "A very heavy magic raid-wide",
     "Call Me Honey: raid-wide เวท (magic) แรงมาก\nทุกคนใช้ mitigate และ barrier\nใช้สกิล mitigate เวทอย่าง Addle ด้วย",
     "Call Me Honey: a very heavy magic raid-wide\nEverybody uses mitigation and barriers\nUse magic mitigation such as Addle as well",
     strict=False)

VT = "Splash of Venom / Drop of Venom + Tempting Twist"
step(P1, VT, "① Tempting Twist: เข้าชิดบอส", "① Tempting Twist: in close to the boss",
     "บอสร่าย Splash of Venom หรือ Drop of Venom ก่อน: จำไว้ว่าอันไหน\nSplash of Venom = spread\nDrop of Venom = stack คู่ (2 คน)\n"
     "ลงตอนท้าย หลัง AoE วงกลม (ขั้น ③)\n\n"
     "แล้วบอสร่าย Tempting Twist หรือ Honey Beeline\nTempting Twist = AoE โดนัทรอบบอส (ขั้นนี้)\nHoney Beeline = AoE แนวตรงกว้าง (ขั้นถัดไป)\n\n"
     "① Tempting Twist: ทุกคนเข้าชิดบอส ในวงในของโดนัท\n\n"
     "รอบที่ 2 ของช่วงแรกเป็นแบบที่รอบแรกไม่ได้มา ทั้ง Venom และ Twist / Beeline (ตาม timeline ของ game8)\n"
     "หลังจากนี้บอสร่าย Splash / Drop อีกบ่อย: ดูทุกครั้งว่าอันไหน",
     "First the boss casts Splash of Venom or Drop of Venom: remember which\nSplash of Venom = spread\nDrop of Venom = pair stacks (2 players)\n"
     "It lands at the end, after the circle AoEs (step ③)\n\n"
     "Then it casts Tempting Twist or Honey Beeline\nTempting Twist = a donut AoE around the boss (this step)\nHoney Beeline = a wide line AoE (the next steps)\n\n"
     "① Tempting Twist: everybody in close to the boss, inside the donut's hole\n\n"
     "The second round of the first part brings the ones the first round didn't, both the Venom and Twist / Beeline (game8's timeline)\n"
     "The boss casts Splash / Drop often after this: check which every time",
     strict=False, pic=2, scene=S.twist(),
     refs=[FR("tempting-twist", 60, "Tempting Twist: AoE โดนัทรอบบอส ยืนชิดบอส วงในปลอดภัย",
              "Tempting Twist: a donut around the boss; stand close to it, the hole is safe")])
step(P1, VT, "② AoE วงกลมตก เหลือที่ปลอดภัย 4 จุด", "② Circle AoEs fall: 4 safe spots left",
     "② หลัง Tempting Twist: AoE วงกลมตกตามภาพ\nเหลือที่ปลอดภัย 4 จุด (4 ทิศเฉียง)\nใช้ 4 จุดนี้ทำ spread หรือ stack คู่ ตามที่บอสร่ายไว้",
     "② After Tempting Twist: circle AoEs fall as drawn\nFour safe spots are left (the four diagonals)\nUse them for the spread or the pair stacks the boss cast",
     strict=False, pic=3, scene=S.twist_after(),
     refs=[FR("twist-venom", 64, "หลัง Tempting Twist: พิษตกเป็น AoE วงกลมหลายจุด หลบไปที่ว่าง",
              "After Tempting Twist: the venom falls as circle AoEs; move to the gaps")])
step(P1, VT, "③ Splash of Venom: spread", "③ Splash of Venom: spread",
     "③ ถ้าบอสร่าย Splash of Venom: spread\nจุดปลอดภัยละ 2 คน ห่างกัน ตามภาพ\n"
     "ตะวันตกเฉียงเหนือ: D3 / MT\nตะวันออกเฉียงเหนือ: D4 / ST\nตะวันตกเฉียงใต้: D1 / H1\nตะวันออกเฉียงใต้: D2 / H2",
     "③ If the boss cast Splash of Venom: spread\nTwo to each safe spot, apart, as drawn\n"
     "North-west: D3 / MT\nNorth-east: D4 / ST\nSouth-west: D1 / H1\nSouth-east: D2 / H2",
     strict=True, pic=4, scene=S.twist_spread(),
     says={"D3": "ตะวันตกเฉียงเหนือ ด้านเหนือ", "MT": "ตะวันตกเฉียงเหนือ ด้านตะวันตก", "D4": "ตะวันออกเฉียงเหนือ ด้านเหนือ",
           "ST": "ตะวันออกเฉียงเหนือ ด้านตะวันออก", "D1": "ตะวันตกเฉียงใต้ ด้านตะวันตก", "H1": "ตะวันตกเฉียงใต้ ด้านใต้",
           "D2": "ตะวันออกเฉียงใต้ ด้านตะวันออก", "H2": "ตะวันออกเฉียงใต้ ด้านใต้"},
     says_en={"D3": "North-west, its north side", "MT": "North-west, its west side", "D4": "North-east, its north side",
              "ST": "North-east, its east side", "D1": "South-west, its west side", "H1": "South-west, its south side",
              "D2": "South-east, its east side", "H2": "South-east, its south side"})
ps, ps_en = pair_says()
step(P1, VT, "③ Drop of Venom: stack คู่", "③ Drop of Venom: pair stacks",
     "③ ถ้าบอสร่าย Drop of Venom: stack คู่ 2 คน ในที่ปลอดภัย 4 จุด\nMT·D3 ตะวันตกเฉียงเหนือ\nST·D4 ตะวันออกเฉียงเหนือ\nH1·D1 ตะวันตกเฉียงใต้\nH2·D2 ตะวันออกเฉียงใต้",
     "③ If the boss cast Drop of Venom: pair stacks in the 4 safe spots\nMT·D3 north-west\nST·D4 north-east\nH1·D1 south-west\nH2·D2 south-east",
     strict=True, pic=5, scene=S.twist_pairs(), says=ps, says_en=ps_en)

VB = "Splash of Venom / Drop of Venom + Honey Beeline"
step(P1, VB, "① Honey Beeline: หลบไปข้างบอส", "① Honey Beeline: to the boss's sides",
     "① Honey Beeline: AoE แนวตรงกว้าง หน้า-หลังบอส (เหนือ-ใต้)\nหลบไปข้างบอส (ตะวันออก หรือ ตะวันตก)\nAoE กว้าง: Melee ตีจากระยะไกลสุดที่ยังตีถึง",
     "① Honey Beeline: a wide line AoE through the boss's front and back (north–south)\nGet to the boss's sides (east or west)\nIt is wide: Melee hit from the edge of their reach",
     strict=False, pic=6, scene=S.beeline(),
     refs=[FRH("honey-beeline", 66, "Honey Beeline: AoE แนวตรงกว้าง หน้า-หลังบอส หลบไปข้างบอส",
               "Honey Beeline: a wide line through the boss's front and back; get to its sides")])
step(P1, VB, "② AoE วงกลมตก 2 แถว ตะวันออก / ตะวันตก", "② Circle AoEs fall in two rows, east and west",
     "② หลัง Honey Beeline: AoE วงกลมตกตามภาพ\nแถวฝั่งตะวันตก 1 แถว / ฝั่งตะวันออก 1 แถว\nที่ปลอดภัยคือแนวกลาง เหนือ-ใต้",
     "② After Honey Beeline: circle AoEs fall as drawn\nOne row down the west side, one down the east side\nThe safe area is the middle strip, north–south",
     strict=False, pic=7, scene=S.beeline_after())
step(P1, VB, "③ Splash of Venom: spread ในแนวกลาง", "③ Splash of Venom: spread down the middle",
     "③ Splash of Venom: spread ในแนวกลาง แถวละ 2 คน\nเหนือสุด: D3 / D4\nถัดมา: MT / ST\nถัดมา: D1 / D2\nใต้สุด: H1 / H2\n\nฝั่งตะวันตก: D3 MT D1 H1\nฝั่งตะวันออก: D4 ST D2 H2",
     "③ Splash of Venom: spread down the middle, two to a row\nNorthmost: D3 / D4\nNext: MT / ST\nNext: D1 / D2\nSouthmost: H1 / H2\n\nWest side: D3 MT D1 H1\nEast side: D4 ST D2 H2",
     strict=True, pic=8, scene=S.beeline_spread(),
     says={"D3": "แนวกลาง แถวเหนือสุด ฝั่งตะวันตก", "D4": "แนวกลาง แถวเหนือสุด ฝั่งตะวันออก",
           "MT": "แนวกลาง แถวที่ 2 ฝั่งตะวันตก", "ST": "แนวกลาง แถวที่ 2 ฝั่งตะวันออก",
           "D1": "แนวกลาง แถวที่ 3 ฝั่งตะวันตก", "D2": "แนวกลาง แถวที่ 3 ฝั่งตะวันออก",
           "H1": "แนวกลาง แถวใต้สุด ฝั่งตะวันตก", "H2": "แนวกลาง แถวใต้สุด ฝั่งตะวันออก"},
     says_en={"D3": "Middle strip, northmost row, west", "D4": "Middle strip, northmost row, east",
              "MT": "Middle strip, row 2, west", "ST": "Middle strip, row 2, east",
              "D1": "Middle strip, row 3, west", "D2": "Middle strip, row 3, east",
              "H1": "Middle strip, southmost row, west", "H2": "Middle strip, southmost row, east"})
step(P1, VB, "③ Drop of Venom: stack คู่ในแนวกลาง", "③ Drop of Venom: pair stacks down the middle",
     "③ Drop of Venom: stack คู่ 4 จุดในแนวกลาง\nแถวเหนือ: MT·D3 ฝั่งตะวันตก / ST·D4 ฝั่งตะวันออก\nแถวใต้: H1·D1 ฝั่งตะวันตก / H2·D2 ฝั่งตะวันออก",
     "③ Drop of Venom: four pair stacks down the middle\nNorth row: MT·D3 west / ST·D4 east\nSouth row: H1·D1 west / H2·D2 east",
     strict=True, pic=9, scene=S.beeline_pairs(),
     says={"MT": "แถวเหนือ ฝั่งตะวันตก คู่กับ D3", "D3": "แถวเหนือ ฝั่งตะวันตก คู่กับ MT",
           "ST": "แถวเหนือ ฝั่งตะวันออก คู่กับ D4", "D4": "แถวเหนือ ฝั่งตะวันออก คู่กับ ST",
           "H1": "แถวใต้ ฝั่งตะวันตก คู่กับ D1", "D1": "แถวใต้ ฝั่งตะวันตก คู่กับ H1",
           "H2": "แถวใต้ ฝั่งตะวันออก คู่กับ D2", "D2": "แถวใต้ ฝั่งตะวันออก คู่กับ H2"},
     says_en={"MT": "North row, west, with D3", "D3": "North row, west, with MT",
              "ST": "North row, east, with D4", "D4": "North row, east, with ST",
              "H1": "South row, west, with D1", "D1": "South row, west, with H1",
              "H2": "South row, east, with D2", "D2": "South row, east, with H2"})

step(P1, "Stinging Slash / Killer Sting", "tank buster: ดูว่าเป็นท่าไหน", "Tank buster: see which one",
     "tank buster กายภาพ (physical) สุ่มมาท่าใดท่าหนึ่ง\n"
     "Killer Sting: stack ที่ศัตรูอันดับ 1 (MT): Tank 2 คนรับด้วยกัน\nStinging Slash: AoE รูปพัดที่ศัตรูอันดับ 1 และ 2\n\n"
     "ST เปิด stance ให้อยู่อันดับ 2 ไว้ก่อนถึงท่านี้\n\n"
     "Stinging Slash: พัดกว้าง 90 องศาพอดี\nTank ยืนบนเส้นเฉียงตะวันออกเฉียงเหนือ / ตะวันตกเฉียงเหนือ คนละเส้น\nอีก 6 คนอยู่ฝั่งใต้ จะไม่โดน\n\n"
     "มา 3 ครั้งในไฟต์ (ตาม timeline ของ game8) ทำแบบนี้ทุกครั้ง",
     "A physical tank buster, one of two at random\n"
     "Killer Sting: a stack on the top of the enmity list (MT): both tanks take it together\nStinging Slash: cones at the first and second on the enmity list\n\n"
     "ST: keep your stance on and stay second on enmity before it comes\n\n"
     "Stinging Slash: each cone is exactly 90°\nThe tanks stand on the north-east and north-west diagonal lines, one each\nThe other six stay to the south and are not hit\n\n"
     "It comes 3 times (game8's timeline); the same each time",
     strict=False,
     says={"MT": "Killer Sting: รับกับ ST\nStinging Slash: ยืนบนเส้นเฉียงเหนือเส้นหนึ่ง",
           "ST": "เปิด stance อยู่อันดับ 2\nKiller Sting: รับกับ MT\nStinging Slash: ยืนบนเส้นเฉียงเหนืออีกเส้น",
           "H1": "Stinging Slash: อยู่ฝั่งใต้", "H2": "Stinging Slash: อยู่ฝั่งใต้", "D1": "Stinging Slash: อยู่ฝั่งใต้",
           "D2": "Stinging Slash: อยู่ฝั่งใต้", "D3": "Stinging Slash: อยู่ฝั่งใต้", "D4": "Stinging Slash: อยู่ฝั่งใต้"},
     says_en={"MT": "Killer Sting: take it with ST\nStinging Slash: stand on one northern diagonal",
              "ST": "Stance on, second on enmity\nKiller Sting: take it with MT\nStinging Slash: stand on the other northern diagonal",
              "H1": "Stinging Slash: stay to the south", "H2": "Stinging Slash: stay to the south", "D1": "Stinging Slash: stay to the south",
              "D2": "Stinging Slash: stay to the south", "D3": "Stinging Slash: stay to the south", "D4": "Stinging Slash: stay to the south"},
     refs=[FRH("killer-sting", 98, "Killer Sting: tank buster แบบ stack ที่ MT Tank 2 คนยืนรวมกันรับ",
               "Killer Sting: a stack tank buster on MT; both tanks take it together"),
           FRH("stinging-slash", 299, "Stinging Slash: AoE รูปพัดที่ศัตรูอันดับ 1 และ 2 ST เปิด stance ให้อยู่อันดับ 2",
               "Stinging Slash: cones at the first and second on enmity; ST keeps the stance on to stay second")])

# ------------------------------------------------------------------ 1st Beat
step(P2, "Honey B. Live: 1st Beat", "หัวใจบนหัว: ห้ามครบ 4 ดวง", "Hearts over heads: never 4",
     "Honey B. Live: 1st Beat: AoE เวทแรงมาก แล้วทุกคนเริ่มติดหัวใจ (stack)\nหลังจากนี้ โดน AoE = หัวใจ +1\n\n"
     "มีหัวใจ = โดน DoT\nหัวใจมาก DoT ยิ่งแรง: ใช้ barrier และ HoT ให้เต็มที่\n\n"
     "Savage: หัวใจสูงสุด 4 ดวง\nครบ 4 ดวง = ขยับไม่ได้ + บอสฟื้น HP\n\n"
     "แผนตาม macro:\nMelee (MT ST D1 D2) เก็บหัวใจ 2 ดวง แล้วไปรับ stack ตอนท้าย\nRange (H1 H2 D3 D4) เก็บหัวใจ 3 ดวง\n\n"
     "ช่วงนี้ Combo มา 2 ครั้ง: ก่อนและหลัง Love Me Tender (ตาม timeline ของ game8)",
     "Honey B. Live: 1st Beat: a very heavy magic AoE, then everybody starts collecting hearts (stacks)\nFrom now on, an AoE that hits you = one more heart\n\n"
     "Hearts bring a DoT\nThe more hearts, the harder it ticks: use barriers and HoTs freely\n\n"
     "Savage: 4 hearts at most\nAt 4 you can't act and the boss heals\n\n"
     "The macro's plan:\nMelee (MT ST D1 D2) collect 2 hearts, then take the stack at the end\nRange (H1 H2 D3 D4) collect 3\n\n"
     "The Combo comes twice in this part: before and after Love Me Tender (game8's timeline)",
     strict=False,
     says={k: "Melee: เก็บหัวใจ 2 ดวง" for k in ("MT", "ST", "D1", "D2")} | {k: "Range: เก็บหัวใจ 3 ดวง" for k in ("H1", "H2", "D3", "D4")},
     says_en={k: "Melee: collect 2 hearts" for k in ("MT", "ST", "D1", "D2")} | {k: "Range: collect 3 hearts" for k in ("H1", "H2", "D3", "D4")},
     refs=[FR("hearts", 116, "1st Beat: หัวใจบนหัว = stack ที่ติดตัว ครบ 4 ดวง ขยับไม่ได้ และบอสฟื้น HP",
              "1st Beat: the hearts over a head are its stacks; at 4 you can't act and the boss heals")])

CC, OC = "Centerstage Combo", "Outerstage Combo"
step(P2, CC, "① เข้าชิดบอส ในช่องเฉียง", "① In close to the boss, on the diagonals",
     "Centerstage Combo: AoE 3 ครั้งติดกัน\nครั้งที่ 1 และ 3: พัดตามทิศที่ส่องไว้ก่อน + AoE อีกแบบ\nครั้งที่ 2: AoE กากบาท (+) กว้าง\n\n"
     "① พัด (ในภาพ: 4 ทิศหลัก) + AoE โดนัท\nเข้าชิดบอส ในช่องเฉียง ระหว่างพัด",
     "Centerstage Combo: 3 AoEs in a row\nHits 1 and 3: cones where they were shown + one more AoE\nHit 2: a wide cross (+)\n\n"
     "① Cones (drawn: the four cardinals) + a donut\nIn close to the boss, on the diagonals between the cones",
     strict=False, pic=11, scene=S.combo_in(),
     refs=[FR("centerstage-combo", 152, "Centerstage Combo: พัดตามทิศที่ส่องไว้ + โดนัท ยืนชิดบอสในช่องที่ไม่มีพัด",
              "Centerstage Combo: cones where they were shown + a donut; stand close to the boss between the cones")])
step(P2, CC, "② AoE กากบาทใหญ่: ยืนบน marker ตัวเลข", "② The big cross: stand on the number markers",
     "② AoE กากบาท (+) กว้าง\nรอบน marker 1 2 3 4 (ปลอดภัยพอดี)",
     "② A wide cross (+)\nWait on markers 1 2 3 4 (they are just safe)",
     strict=False, pic=12, scene=S.combo_cross())
step(P2, CC, "③ ออกห่างบอส ในแนว 4 ทิศหลัก", "③ Out from the boss, on the cardinals",
     "③ พัด (ในภาพ: 4 ทิศเฉียง) + AoE วงกลมที่บอส\nออกห่างบอส ในแนว 4 ทิศหลัก (เหนือ ใต้ ออก ตก)\nจบ",
     "③ Cones (drawn: the four diagonals) + a circle on the boss\nOut from the boss, on the cardinals (north, south, east, west)\nDone",
     strict=False, pic=13, scene=S.combo_out())
step(P2, OC, "① ออกห่างบอส ในแนว 4 ทิศหลัก", "① Out from the boss, on the cardinals",
     "Outerstage Combo: เหมือน Centerstage แต่ลำดับกลับกัน\n\n"
     "① พัด + AoE วงกลมที่บอส\nออกห่างบอส ในแนว 4 ทิศหลัก",
     "Outerstage Combo: Centerstage's hits in the other order\n\n"
     "① Cones + a circle on the boss\nOut from the boss, on the cardinals",
     strict=False, pic=14, scene=S.combo_out())
step(P2, OC, "② AoE กากบาทใหญ่: ยืนบน marker ตัวเลข", "② The big cross: stand on the number markers",
     "② AoE กากบาท (+) กว้าง\nรอบน marker 1 2 3 4",
     "② A wide cross (+)\nWait on markers 1 2 3 4",
     strict=False, pic=15, scene=S.combo_cross())
step(P2, OC, "③ เข้าชิดบอส ในช่องเฉียง", "③ In close to the boss, on the diagonals",
     "③ พัด + AoE โดนัท\nเข้าชิดบอส ในช่องเฉียง\nจบ",
     "③ Cones + a donut\nIn close to the boss, on the diagonals\nDone",
     strict=False, pic=16, scene=S.combo_in())

LMT = "Love Me Tender + Loveseeker"
MEL = {"MT", "ST", "D1", "D2"}
step(P2, LMT, "① tower: Melee วงใน / Range วงนอก", "① Towers: Melee inside, Range outside",
     "Love Me Tender: tower ขึ้นต่อกันหลายรอบ\nเข้า tower 1 ครั้ง = หัวใจ +1\n\n"
     "Melee (MT ST D1 D2): เก็บให้ครบ 2 ดวง\nRange (H1 H2 D3 D4): เก็บให้ครบ 3 ดวง\n\n"
     "tower ขึ้นทั้งวงใน (ใกล้บอส) และวงนอก (ไกลบอส)\nวงใน: Melee เข้าก่อน\nวงนอก: Range",
     "Love Me Tender: towers, several rounds of them\nOne tower = one more heart\n\n"
     "Melee (MT ST D1 D2): get to 2 hearts\nRange (H1 H2 D3 D4): get to 3\n\n"
     "Towers come both inside (near the boss) and outside (far from it)\nInside: Melee first\nOutside: Range",
     strict=True, pic=17, scene=S.lmt_towers(),
     says={k: ("Melee: เข้า tower วงในก่อน ให้ได้หัวใจ 2 ดวง" if k in MEL else "Range: เข้า tower วงนอก ให้ได้หัวใจ 3 ดวง") for k in ALL},
     says_en={k: ("Melee: inside towers first, to 2 hearts" if k in MEL else "Range: outside towers, to 3 hearts") for k in ALL},
     refs=[FR("lmt-towers", 206, "Love Me Tender: tower (วงชมพู) เข้า tower = หัวใจ +1 Melee วงใน Range วงนอก",
              "Love Me Tender: the towers (pink); a tower = one more heart; Melee inside, Range outside")])
step(P2, LMT, "② Loveseeker: ออกห่างบอส แล้วหลบ sweetheart", "② Loveseeker: away from the boss, then dodge the sweethearts",
     "② Loveseeker: AoE วงกลมรอบบอส: ออกห่างบอส\nแล้ว sweetheart (หัวใจตัวเล็ก) ออกมาจากกลางและขอบสนาม เดินข้ามสนาม\nหลบอย่าให้ชน",
     "② Loveseeker: a circle AoE around the boss: get away from it\nThen sweethearts (little hearts) come out of the middle and the edge and cross the floor\nDon't touch them",
     strict=False, pic=18, scene=S.loveseeker(),
     refs=[FR("sweethearts", 230, "Loveseeker แล้ว sweetheart เดินออกจากกลางและขอบสนาม หลบอย่าให้ชน",
              "After Loveseeker, sweethearts walk out of the middle and the edge; don't touch them")])
step(P2, LMT, "③ Love Me Tender อีกครั้ง: Melee stack ข้างบอส", "③ Love Me Tender again: Melee stack beside the boss",
     "③ Love Me Tender ครั้งที่ 2: stack ที่คนหัวใจน้อยที่สุด (สุ่มในกลุ่มนั้น)\nโดน stack = หัวใจ +1\n\n"
     "Melee (หัวใจ 2 ดวง): รับ stack ด้วยกันข้างบอส\nRange (หัวใจ 3 ดวง): อยู่ห่างกลุ่ม stack\nทุกคนหลบ sweetheart ไปด้วย",
     "③ Love Me Tender, second cast: a stack on one of the players with the fewest hearts\nThe stack = one more heart\n\n"
     "Melee (2 hearts): take the stack together beside the boss\nRange (3 hearts): stay away from the stack\nEverybody keeps dodging the sweethearts",
     strict=["MT", "ST", "D1", "D2"], pic=19, scene=S.lmt_stack(),
     says={k: ("Melee: stack ด้วยกันข้างบอส หลบ sweetheart" if k in MEL else "Range: อยู่ห่างกลุ่ม stack หลบ sweetheart") for k in ALL},
     says_en={k: ("Melee: stack together beside the boss; dodge the sweethearts" if k in MEL else "Range: keep away from the stack; dodge the sweethearts") for k in ALL},
     refs=[FR("lmt-stack", 236, "Love Me Tender: stack ที่คนหัวใจน้อยที่สุด กลุ่ม Melee (2 ดวง) รับด้วยกัน",
              "Love Me Tender: a stack on the fewest hearts; the Melee group (2 hearts) takes it together")])
step(P2, "Honey B. Finale", "raid-wide เวท: จบ 1st Beat", "Magic raid-wide: 1st Beat ends",
     "Honey B. Finale: raid-wide เวท\nลงแล้วจบช่วง 1st Beat (หัวใจหายหมด)\nใช้ mitigate และ barrier",
     "Honey B. Finale: a magic raid-wide\nWhen it lands the 1st Beat is over (the hearts are gone)\nUse mitigation and barriers",
     strict=False)

# ------------------------------------------------------------------ Alarm Pheromones, first time
step(P3, "Alarm Pheromones", "ผึ้งที่ขอบยิงเส้นตรง: วิ่งหลบ", "Bees at the edge fire lines: run",
     "Alarm Pheromones ครั้งที่ 1 (มีใน normal ด้วย)\nผึ้ง (groupbee) ขึ้นที่ขอบสนาม\nผึ้งยิง AoE เส้นตรง (Blinding Love) ไปหาผู้เล่นแต่ละคน หลายครั้งต่อกัน\n\n"
     "ยังไม่มีวิธีตายตัว: หลบเอง\nจำลำดับที่ผึ้งยิง แล้ววิ่งเข้าจุดที่เส้นเพิ่งลงไป\nใช้ Sprint ช่วยหนีให้เร็วขึ้น\n\n"
     "ทีม game8 แนะนำ:\nMT โดน auto-attack ตลอดช่วงนี้: ใช้ mitigate ที่ไม่ใช่ตัว 120 วินาที\nST ใช้ mitigate สั้นใส่ MT\nHealer รักษา MT ให้ทัน auto-attack",
     "Alarm Pheromones, first time (it is in the normal mode too)\nGroupbees appear at the edge\nThey fire line AoEs (Blinding Love) at each player, many in a row\n\n"
     "There is no set answer: dodge them yourself\nLearn the order they fire in, and run into where a line has just landed\nSprint helps you get out faster\n\n"
     "game8's team adds:\nMT takes auto-attacks all through it: use mitigation other than the 120 s ones\nST puts short mitigation on MT\nHealers keep MT up through the auto-attacks",
     strict=False,
     says={"MT": "โดน auto-attack ตลอด: ใช้ mitigate ที่ไม่ใช่ตัว 120 วินาที", "ST": "ใช้ mitigate สั้นใส่ MT",
           "H1": "รักษา MT ให้ทัน auto-attack", "H2": "รักษา MT ให้ทัน auto-attack"},
     says_en={"MT": "Auto-attacks all through: use mitigation other than the 120 s ones", "ST": "Put short mitigation on MT",
              "H1": "Keep MT up through the auto-attacks", "H2": "Keep MT up through the auto-attacks"},
     refs=[FR("blinding-love", 306, "Alarm Pheromones: ผึ้งที่ขอบยิงเส้นตรง (เส้นเขียว) ดูทางผึ้งแล้ววิ่งหลบ",
              "Alarm Pheromones: the bees at the edge fire lines (green); watch them and run")])

# ------------------------------------------------------------------ 2nd Beat
B2 = "Honey B. Live: 2nd Beat"
step(P4, B2, "① หัวใจ 1: ไปใต้ / หัวใจ 0: ใต้เท้าบอส", "① 1 heart: south / 0 hearts: under the boss",
     "Honey B. Live: 2nd Beat: AoE เวท แล้วติดหัวใจ\nTank/Healer 2 คน และ DPS 2 คน ได้หัวใจ 1 ดวง\nอีก 4 คนไม่ได้ (0 ดวง)\nหัวใจ 1 กับหัวใจ 0 ทำคนละอย่าง\n\n"
     "แล้วบอสร่าย Spread Love หรือ Drop of Love ทันที: จำไว้ว่าอันไหน\nเหมือน Splash / Drop of Venom แต่โดนแล้วหัวใจ +1\n\n"
     "① หัวใจ 1: ไปรอฝั่งใต้\nหัวใจ 0: ไปรวมกันที่ใต้เท้าบอส",
     "Honey B. Live: 2nd Beat: a magic AoE, then hearts\nTwo tanks/healers and two DPS get 1 heart\nThe other four get none (0 hearts)\n1-heart and 0-heart players do different things\n\n"
     "Right after, the boss casts Spread Love or Drop of Love: remember which\nLike Splash / Drop of Venom, but it adds a heart\n\n"
     "① 1 heart: wait to the south\n0 hearts: gather under the boss",
     strict=False, pic=21, scene=S.b2_start())
step(P4, B2, "② หัวใจ 0: วาง AoE ขึ้นไปทางเหนือ", "② 0 hearts: drop the AoEs, moving north",
     "② หัวใจ 0 เริ่มวาง AoE (วงกลมใต้เท้า 5 ครั้ง)\nขยับขึ้นไปทางเหนือทีละก้าว",
     "② The 0-heart players start dropping AoEs (5 circles at their feet)\nStep north as they fall",
     strict=False, pic=22, scene=S.b2_north(),
     refs=[FR("beat-two-aoes", 368, "2nd Beat: คน 0 หัวใจ วาง AoE ใต้เท้า 5 ครั้ง ขยับไปทีละก้าว แล้ว stack",
              "2nd Beat: the 0-heart players drop 5 AoEs at their feet, a step at a time, then stack")])
step(P4, B2, "③ หัวใจ 0 แยกตะวันตก / ตะวันออก, tower ขึ้น", "③ 0 hearts split west / east; towers appear",
     "③ หัวใจ 0 แยกกัน วาง AoE ต่อ\nTank/Healer: ไปตะวันตก\nDPS: ไปตะวันออก\n\n"
     "หัวใจ 1: 2 คนได้ marker AoE\ntower ขึ้น 2 อัน (ในภาพ: เหนือ และ ใต้ / บางครั้งขึ้นตะวันออก และ ตะวันตก)",
     "③ The 0-heart players split and keep dropping AoEs\nTanks/healers: west\nDPS: east\n\n"
     "1 heart: two of them get an AoE marker\nTwo towers appear (drawn: north and south; sometimes east and west)",
     strict=False, pic=23, scene=S.b2_towers())
step(P4, B2, "④ stack คู่ลง ระหว่าง AoE ลูกที่ 4–5", "④ Pair stacks land between AoEs 4 and 5",
     "④ ระหว่าง AoE ลูกที่ 4 และ 5 ของหัวใจ 0: stack คู่ลง\nคู่ Tank/Healer ฝั่งตะวันตก\nคู่ DPS ฝั่งตะวันออก",
     "④ Between the 0-heart players' 4th and 5th AoEs, the pair stacks land\nThe tank/healer pair on the west\nThe DPS pair on the east",
     strict=False, pic=24, scene=S.b2_stacks())
step(P4, B2, "⑤ หัวใจ 1 ที่ไม่มี marker เข้า tower", "⑤ The 1-heart players without a marker take the towers",
     "⑤ หัวใจ 1 ที่ไม่ได้ marker ไปเข้า tower\nTank/Healer: tower ฝั่งเหนือ หรือ ตะวันตก\nDPS: tower ฝั่งใต้ หรือ ตะวันออก\n\nคนมี marker วาง AoE ห่างคนอื่น",
     "⑤ The 1-heart players without a marker take the towers\nTank/healer: the north or west tower\nDPS: the south or east tower\n\nThe marked players drop their AoEs away from the others",
     strict=False, pic=25, scene=S.b2_take(),
     refs=[FR("beat-two-towers", 396, "2nd Beat: คน 1 หัวใจ ที่ไม่มี marker เข้า tower (วงดำ) คนมี marker วาง AoE ห่างคนอื่น",
              "2nd Beat: 1-heart players without a marker take the towers (dark); the marked drop their AoEs away")])
step(P4, B2, "⑥ tower เสร็จ / AoE ของคนมี marker ลง", "⑥ Towers done; the marked players' AoEs land",
     "⑥ tower เสร็จ แล้ว AoE ของหัวใจ 1 ที่มี marker ลง\n\n"
     "ต่อด้วย Tempting Twist หรือ Honey Beeline: ทำเหมือนช่วงแรก\nแล้ว spread หรือ stack คู่ ตาม Spread Love / Drop of Love ที่ร่ายไว้ตอนต้น",
     "⑥ The towers are done, then the marked 1-heart players' AoEs land\n\n"
     "Next comes Tempting Twist or Honey Beeline: as in the first part\nThen spread or pair stacks, as Spread Love / Drop of Love said at the start",
     strict=False, pic=26, scene=S.b2_done())

# ------------------------------------------------------------------ Alarm Pheromones, second time
AP = "Alarm Pheromones + Poison Sting + Bee Sting"
step(P5, AP, "① Tank/Healer ไปเหนือ / DPS ไปใต้", "① Tanks/healers north, DPS south",
     "Alarm Pheromones ครั้งที่ 2:\nTank/Healer 1 คน และ DPS 1 คน ได้ marker (Poison Sting)\nmarker ลง = AoE ที่ทิ้งพิษไว้ที่พื้น\n"
     "ผึ้ง 4 ตัวที่ขอบยิง AoE เส้นตรง ไขว้กันเป็นรูป #\n"
     "คนได้ marker วางพิษในที่ปลอดภัยฝั่งขอบ ทำ 4 รอบ (ทุกคนในกลุ่มได้ marker คนละครั้ง)\n"
     "จบด้วย Bee Sting: stack ของ Tank/Healer กับ ของ DPS\n\n"
     "① Tank/Healer รวมกันฝั่งเหนือ\nDPS รวมกันฝั่งใต้",
     "Alarm Pheromones, second time:\nOne tank/healer and one DPS get a marker (Poison Sting)\nWhen it lands it leaves poison on the floor\n"
     "Four bees at the edge fire line AoEs that cross in a #\n"
     "The marked players drop the poison in the safe spots by the edge, 4 rounds (everybody in a group gets one)\n"
     "It ends with Bee Sting: one stack for the tanks/healers, one for the DPS\n\n"
     "① Tanks/healers gather to the north\nDPS gather to the south",
     strict=True, pic=27, scene=S.ap_start(),
     says={k: ("Tank/Healer: รวมฝั่งเหนือ" if k in TH else "DPS: รวมฝั่งใต้") for k in ALL},
     says_en={k: ("Tank/healer: gather north" if k in TH else "DPS: gather south") for k in ALL})
step(P5, AP, "② คนมี marker ไปวางพิษที่ขอบ", "② The marked players drop the poison at the edge",
     "② คนมี marker วิ่งไปที่ปลอดภัยฝั่งขอบ (ช่องที่เส้นผึ้งไม่ผ่าน)\nTank/Healer: ใช้ฝั่งเหนือ\nDPS: ใช้ฝั่งใต้\nคนอื่นรอในช่องปลอดภัยตรงกลาง\n\n"
     "macro: Tank/Healer ตะวันตกเฉียงเหนือ / DPS ตะวันออกเฉียงใต้",
     "② The marked players run to a safe spot by the edge (a gap the bee lines miss)\nTank/healer: the north side\nDPS: the south side\nThe rest wait in the safe square in the middle\n\n"
     "Macro: tank/healer north-west / DPS south-east",
     strict=False, pic=28, scene=S.ap_drop(),
     refs=[FR("poison-sting", 482, "Alarm Pheromones รอบ 2: พิษ (วงเขียว) วางชิดขอบ เส้นผึ้งเป็นรูป # กลางห้องปลอดภัย",
              "Alarm Pheromones, second time: poison (green) dropped by the edge; the bee lines make a #, the middle is safe")])
step(P5, AP, "③ พิษลง ทำซ้ำจนครบ 4 รอบ", "③ The poison lands; repeat for 4 rounds",
     "③ AoE ลงที่คนมี marker ทิ้งพิษ (วงเขียว) ไว้ที่พื้น\nห้ามเหยียบพิษ\nทำซ้ำจนครบ 4 รอบ",
     "③ The AoE lands on the marked players and leaves poison (green) on the floor\nDon't step in it\nRepeat until 4 rounds are done",
     strict=False, pic=29, scene=S.ap_land())
step(P5, AP, "④ Bee Sting: stack 2 กลุ่ม", "④ Bee Sting: two group stacks",
     "④ Bee Sting: stack 2 จุด\nTank/Healer stack ด้วยกัน\nDPS stack ด้วยกัน\n\nรวมกันที่มุมของช่องปลอดภัยตรงกลาง คนละมุม (มุมตรงข้าม)\nจะได้ไม่ทับ stack ของอีกกลุ่ม",
     "④ Bee Sting: two stacks\nTanks/healers stack together\nDPS stack together\n\nGather at a corner of the safe square in the middle, the groups at opposite corners\nso the two stacks don't overlap",
     strict=False, pic=30, scene=S.ap_stack(),
     refs=[FR("bee-sting", 488, "Bee Sting: stack 2 กลุ่ม Tank/Healer กลุ่มหนึ่ง DPS อีกกลุ่ม",
              "Bee Sting: two stacks, tanks/healers in one, DPS in the other")])

# ------------------------------------------------------------------ 3rd Beat
B3 = "Honey B. Live: 3rd Beat"
step(P6, B3, "① debuff Poison 'n' Pop: เร็ว / ช้า", "① Poison 'n' Pop: early / late",
     "Honey B. Live: 3rd Beat: ครั้งนี้ทุกคนหัวใจ 0\nTank/Healer และ DPS ได้ debuff Poison 'n' Pop\nหมดเวลา = AoE วงกลมใหญ่ระเบิดรอบตัว\n"
     "มี 2 แบบ: 45 วินาที (ช้า) / 25 วินาที (เร็ว)\nกลุ่มหนึ่งได้ช้า อีกกลุ่มได้เร็ว\n\n"
     "เข้า tower หลังระเบิดเสมอ (ทั้งกลุ่มช้าและกลุ่มเร็ว)\n\n"
     "① ในภาพ: Tank/Healer 45 วินาที (ช้า) / DPS 25 วินาที (เร็ว)\nแล้วบอสร่าย Spread Love หรือ Drop of Love: จำไว้ว่าอันไหน",
     "Honey B. Live: 3rd Beat: this time nobody has hearts\nTanks/healers and DPS get the Poison 'n' Pop debuff\nWhen it runs out, a big circle AoE goes off around you\n"
     "Two lengths: 45 s (late) / 25 s (early)\nOne group gets late, the other early\n\n"
     "Always take a tower after your blast (late and early alike)\n\n"
     "① Drawn: tanks/healers 45 s (late) / DPS 25 s (early)\nThen the boss casts Spread Love or Drop of Love: remember which",
     strict=False, pic=33, scene=S.b3_start())
step(P6, B3, "② Combo 3 ครั้ง", "② The Combo, 3 hits",
     "② Centerstage Combo หรือ Outerstage Combo: หลบเหมือนช่วง 1st Beat\nดูว่าเป็นแบบไหน (ภาพ: Centerstage ครั้งที่ 1)",
     "② Centerstage Combo or Outerstage Combo: dodge as in the 1st Beat\nSee which it is (drawn: Centerstage, hit 1)",
     strict=False, pic=34, scene=S.combo_in())
EARLY_D = {"D3": ("ตะวันตกเฉียงเหนือ", "north-west"), "D4": ("ตะวันออกเฉียงเหนือ", "north-east"),
           "D1": ("ตะวันตกเฉียงใต้", "south-west"), "D2": ("ตะวันออกเฉียงใต้", "south-east")}
step(P6, B3, "③ tower ขึ้น: กลุ่มเร็วออกขอบ / กลุ่มช้ารวมกลาง", "③ Towers: early group to the edge, late group in the middle",
     "③ tower ขึ้น 4 อัน (ครั้งนี้ ฝั่งตะวันออก 2 / ฝั่งตะวันตก 2)\nก่อนเข้า tower:\n"
     "กลุ่มช้า (ภาพ: Tank/Healer): รวมกันตรงกลาง\nกลุ่มเร็ว (ภาพ: DPS): ออกไปขอบสนาม\n\n"
     "macro: วาง AoE และเข้า tower ตามทิศของคู่ stack\nMT·D3 ตะวันตกเฉียงเหนือ / ST·D4 ตะวันออกเฉียงเหนือ / H1·D1 ตะวันตกเฉียงใต้ / H2·D2 ตะวันออกเฉียงใต้",
     "③ Four towers appear (this time two east, two west)\nBefore the towers:\n"
     "Late group (drawn: tanks/healers): together in the middle\nEarly group (drawn: DPS): out to the edge\n\n"
     "Macro: drop the AoE and take the tower by your pair's direction\nMT·D3 north-west / ST·D4 north-east / H1·D1 south-west / H2·D2 south-east",
     strict=DPS, pic=35, scene=S.b3_spots_early(),
     says={k: f"กลุ่มเร็ว (ภาพ): ออกขอบ{v[0]}" for k, v in EARLY_D.items()} | {k: "กลุ่มช้า (ภาพ): รวมกันตรงกลาง" for k in TH},
     says_en={k: f"Early group (drawn): out to the {v[1]} edge" for k, v in EARLY_D.items()} | {k: "Late group (drawn): together in the middle" for k in TH})
step(P6, B3, "④ กลุ่มเร็วระเบิด", "④ The early group goes off",
     "④ กลุ่มเร็วระเบิด (AoE วงใหญ่รอบตัว)\nกลุ่มช้าอยู่ตรงกลาง ไม่โดน",
     "④ The early group goes off (a big circle around each)\nThe late group in the middle isn't hit",
     strict=DPS, pic=36, scene=S.b3_pop_early(),
     refs=[FR("poison-n-pop", 584, "3rd Beat: Poison 'n' Pop ระเบิดรอบตัว (ชมพู) รอระเบิดก่อน แล้วค่อยเข้า tower (วงดำ)",
              "3rd Beat: Poison 'n' Pop goes off around you (pink); after the blast, take a tower (dark)")])
TOW_TH = {"MT": ("tower ฝั่งตะวันตก อันเหนือ", "the west tower, the northern one"), "ST": ("tower ฝั่งตะวันออก อันเหนือ", "the east tower, the northern one"),
          "H1": ("tower ฝั่งตะวันตก อันใต้", "the west tower, the southern one"), "H2": ("tower ฝั่งตะวันออก อันใต้", "the east tower, the southern one")}
step(P6, B3, "⑤ ระเบิดแล้ว กลุ่มช้าเข้า tower ทันที", "⑤ After the blasts, the late group takes the towers",
     "⑤ พอกลุ่มเร็วระเบิด กลุ่มช้าออกจากกลางเข้า tower ทันที\nเข้า tower ตามทิศของคู่ตัวเอง\nกลุ่มเร็วกลับมารวมตรงกลาง (ตามภาพ)",
     "⑤ As soon as the early group has gone off, the late group leaves the middle for the towers\nEach takes the tower on its pair's side\nThe early group comes back to the middle (as drawn)",
     strict=TH, pic=37, scene=S.b3_towers_late(),
     says={k: v[0] for k, v in TOW_TH.items()} | {k: "กลับมารวมตรงกลาง" for k in DPS},
     says_en={k: v[1][0].upper() + v[1][1:] for k, v in TOW_TH.items()} | {k: "Back to the middle" for k in DPS})
step(P6, B3, "⑥ Combo อีกครั้ง: แบบที่ยังไม่มา", "⑥ The Combo again: the other one",
     "⑥ Combo 3 ครั้งอีกรอบ: เป็นแบบที่ ② ไม่ได้มา\n(ภาพ: Outerstage ครั้งที่ 1)",
     "⑥ The 3-hit Combo again: the one ② wasn't\n(drawn: Outerstage, hit 1)",
     strict=False, pic=38, scene=S.combo_out())
LATE = {"MT": ("ตะวันตกเฉียงเหนือ", "north-west"), "ST": ("ตะวันออกเฉียงเหนือ", "north-east"),
        "H1": ("ตะวันตกเฉียงใต้", "south-west"), "H2": ("ตะวันออกเฉียงใต้", "south-east")}
step(P6, B3, "⑦ tower ขึ้นอีก: กลุ่มช้าออกขอบ / อีกกลุ่มรวมกลาง", "⑦ Towers again: late group to the edge, the other in the middle",
     "⑦ tower ขึ้นอีก 4 อัน (ครั้งนี้ ฝั่งเหนือ 2 / ฝั่งใต้ 2)\nกลุ่มช้าออกไปขอบสนาม ตามทิศของคู่ตัวเอง\nกลุ่มที่ระเบิดไปแล้วรวมกันตรงกลาง",
     "⑦ Four towers again (this time two north, two south)\nThe late group goes out to the edge, on its pair's side\nThe group that has gone off gathers in the middle",
     strict=TH, pic=39, scene=S.b3_spots_late(),
     says={k: f"กลุ่มช้า (ภาพ): ออกขอบ{v[0]}" for k, v in LATE.items()} | {k: "รวมกันตรงกลาง" for k in DPS},
     says_en={k: f"Late group (drawn): out to the {v[1]} edge" for k, v in LATE.items()} | {k: "Together in the middle" for k in DPS})
step(P6, B3, "⑧ กลุ่มช้าระเบิด", "⑧ The late group goes off",
     "⑧ กลุ่มช้าระเบิด\nอีกกลุ่มอยู่ตรงกลาง ไม่โดน",
     "⑧ The late group goes off\nThe other group in the middle isn't hit",
     strict=TH, pic=40, scene=S.b3_spots_late(True))
TOW_D = {"D3": ("tower ฝั่งเหนือ อันตะวันตก", "the north tower, the western one"), "D4": ("tower ฝั่งเหนือ อันตะวันออก", "the north tower, the eastern one"),
         "D1": ("tower ฝั่งใต้ อันตะวันตก", "the south tower, the western one"), "D2": ("tower ฝั่งใต้ อันตะวันออก", "the south tower, the eastern one")}
step(P6, B3, "⑨ ระเบิดแล้ว อีกกลุ่มเข้า tower ทันที", "⑨ After the blasts, the other group takes the towers",
     "⑨ พอกลุ่มช้าระเบิด อีกกลุ่มเข้า tower ทันที ตามทิศของคู่ตัวเอง",
     "⑨ As soon as the late group has gone off, the other group takes the towers, on its pair's side",
     strict=DPS, pic=41, scene=S.b3_towers_dps(),
     says={k: v[0] for k, v in TOW_D.items()},
     says_en={k: v[1][0].upper() + v[1][1:] for k, v in TOW_D.items()},
     refs=[FR("beat-three-towers", 608, "3rd Beat: tower 4 อัน (วงดำลายหัวใจ) เข้า tower ตามทิศของคู่ตัวเอง",
              "3rd Beat: four towers (dark, with a heart); take the one on your pair's side")])
step(P6, B3, "⑩ Tempting Twist หรือ Honey Beeline", "⑩ Tempting Twist or Honey Beeline",
     "⑩ Tempting Twist หรือ Honey Beeline (ภาพ: Twist)\nทำเหมือนช่วงแรก",
     "⑩ Tempting Twist or Honey Beeline (drawn: Twist)\nAs in the first part",
     strict=False, pic=42, scene=S.b3_twist())
ps, ps_en = pair_says()
step(P6, B3, "⑪ Spread Love / Drop of Love ที่ร่ายไว้ลง", "⑪ The Spread Love / Drop of Love cast at ① lands",
     "⑪ Spread Love หรือ Drop of Love ที่บอสร่ายไว้ตอน ① ลง\nภาพ: Drop of Love = stack คู่ ในที่ปลอดภัย 4 จุด\n"
     "MT·D3 ตะวันตกเฉียงเหนือ\nST·D4 ตะวันออกเฉียงเหนือ\nH1·D1 ตะวันตกเฉียงใต้\nH2·D2 ตะวันออกเฉียงใต้\n\nจบช่วง 3rd Beat",
     "⑪ The Spread Love or Drop of Love the boss cast at ① lands\nDrawn: Drop of Love = pair stacks in the 4 safe spots\n"
     "MT·D3 north-west\nST·D4 north-east\nH1·D1 south-west\nH2·D2 south-east\n\nThe 3rd Beat is over",
     strict=True, pic=43, scene=S.twist_pairs(S.PINK), says=ps, says_en=ps_en)

# ------------------------------------------------------------------ last part: Rotten Heart
RH = "Rotten Heart"
CLOCK_TH = {"MT": ("เหนือ", "north"), "D4": ("ตะวันออกเฉียงเหนือ", "north-east"), "H2": ("ตะวันออก", "east"),
            "D2": ("ตะวันออกเฉียงใต้", "south-east"), "ST": ("ใต้", "south"), "D1": ("ตะวันตกเฉียงใต้", "south-west"),
            "H1": ("ตะวันตก", "west"), "D3": ("ตะวันตกเฉียงเหนือ", "north-west")}
step(P7, RH, "① α / β: ยืน spread 8 ทิศ", "① α / β: spread to 8 directions",
     "Rotten Heart: raid-wide เวทแรงมาก: ใช้ mitigate และ barrier ให้หนา\nแล้วทุกคนได้ debuff α หรือ β\n"
     "เวลามี 4 แบบ: 1 นาที / 44 วินาที / 28 วินาที / 12 วินาที\n\n"
     "α กับ β ชนกัน = debuff หายทั้งคู่ (ล้าง)\nตอนล้าง: AoE โดนทั้งปาร์ตี้ + debuff รับดาเมจเวทเพิ่ม 7 วินาที\n\n"
     "ล้างตอน debuff ตัวเองเหลือ 5–6 วินาที\nทำแบบนี้แล้วไม่ต้องดูว่า α หรือ β / เร็วหรือช้า\n\n"
     "วนแบบนี้ 4 รอบ: ล้าง > debuff เวท 7 วินาทีหมด > Call Me Honey (raid-wide)\nอย่าให้ raid-wide ลงตอนยังติด debuff เวท\n\n"
     "① ยืน spread 8 ทิศ ตามจุด spread พื้นฐาน",
     "Rotten Heart: a very heavy magic raid-wide: stack your mitigation and barriers\nThen everybody gets an α or β debuff\n"
     "Four lengths: 1 min / 44 s / 28 s / 12 s\n\n"
     "An α and a β touching = both debuffs gone (cleansed)\nThe cleanse: a party-wide AoE + a 7 s magic-vulnerability debuff\n\n"
     "Cleanse when your own debuff has 5–6 s left\nDo that and you never need to check α or β, early or late\n\n"
     "It loops 4 times: cleanse > the 7 s magic vulnerability ends > Call Me Honey (raid-wide)\nNever let a raid-wide land while the vulnerability is up\n\n"
     "① Spread to 8 directions, on the basic spread spots",
     strict=True, pic=52, scene=S.rh_spread(),
     says={k: v[0] for k, v in CLOCK_TH.items()},
     says_en={k: v[1][0].upper() + v[1][1:] for k, v in CLOCK_TH.items()},
     refs=[FR("rotten-heart", 672, "Rotten Heart: ทุกคนได้ debuff α หรือ β α ชน β = ล้าง debuff ทั้งคู่",
              "Rotten Heart: everybody gets an α or β debuff; an α touching a β cleanses both")])
step(P7, RH, "② คู่ 12 วินาที เข้ากลางเมื่อ HP กลับมา", "② The 12 s pair meets in the middle once HP is back",
     "② คู่ที่ debuff เร็วสุด (12 วินาที) รอให้ HP ทุกคนกลับมาก่อน\nแล้วเดินเข้าไปชนกันตรงกลาง\n(ในภาพ: H1 กับ D1)\nคนอื่นอยู่ที่จุดตัวเอง",
     "② The pair with the earliest debuffs (12 s) waits for everybody's HP to come back\nthen meets in the middle\n(drawn: H1 and D1)\nEverybody else stays on their spot",
     strict=[k for k in ALL if k not in ("H1", "D1")], pic=53, scene=S.rh_first())
step(P7, RH, "③ Call Me Honey ลง", "③ Call Me Honey lands",
     "③ Call Me Honey (raid-wide) ลงระหว่างรอบ\nคู่ที่ล้างแล้วกลับไปที่จุดตัวเอง\nใช้ mitigate และ barrier",
     "③ Call Me Honey (raid-wide) lands between rounds\nThe cleansed pair goes back to its spots\nUse mitigation and barriers",
     strict=True, pic=54, scene=S.rh_raidwide(),
     says={k: v[0] for k, v in CLOCK_TH.items()},
     says_en={k: v[1][0].upper() + v[1][1:] for k, v in CLOCK_TH.items()})
step(P7, RH, "④ คู่ต่อไปเข้ากลางตอนเหลือ 6–7 วินาที", "④ The next pair goes in with 6–7 s left",
     "④ พอ HP กลับมา คู่ต่อไปเดินเข้าไปชนกันตอน debuff เหลือ 6–7 วินาที\n(ในภาพ: MT กับ ST คู่ 28 วินาที)\nทำแบบเดิมจนครบทุกคู่",
     "④ Once HP is back, the next pair goes in to meet with 6–7 s left on the debuff\n(drawn: MT and ST, the 28 s pair)\nRepeat until every pair is done",
     strict=[k for k in ALL if k not in ("MT", "ST")], pic=55, scene=S.rh_second())
step(P7, "Sheer Heart Attack", "หมดเวลา (enrage)", "Out of time (enrage)",
     "Sheer Heart Attack: ท่าหมดเวลา (enrage)\nต้องตีบอสให้ตายก่อนบอสร่ายเสร็จ",
     "Sheer Heart Attack: the enrage\nThe boss must die before the cast finishes",
     strict=False)

# ------------------------------------------------------------------ guide
NOTE = ("แผนตาม game8: macro ตามวิดีโอของ Nukemaru (game8 เพิ่มจุด tower ของ 2nd Beat)\n"
        "Marker: ABCD บอกทิศ / 1234 จุดหลบกากบาทของ Combo (ดูขั้นแรก)\n\n"
        "spread พื้นฐาน:\nแถวเหนือ: D3 / MT / D4\nกลาง: H1 / H2\nแถวใต้: D1 / ST / D2\n\n"
        "spread ช่วง Honey Beeline (แนวกลาง เหนือ > ใต้): D3 D4 > MT ST > D1 D2 > H1 H2\n\n"
        "คู่ stack: MT·D3 ตะวันตกเฉียงเหนือ / ST·D4 ตะวันออกเฉียงเหนือ / H1·D1 ตะวันตกเฉียงใต้ / H2·D2 ตะวันออกเฉียงใต้\n\n"
        "1st Beat: Melee (MT ST D1 D2) หัวใจ 2 รับ stack / Range (H1 H2 D3 D4) หัวใจ 3\n\n"
        "2nd Beat:\nหัวใจ 0: กลาง > เหนือ > stack Tank/Healer ตะวันตก / DPS ตะวันออก\n"
        "หัวใจ 1: รอใต้ > คนมี marker วาง AoE / tower: Tank/Healer เหนือ หรือ ตะวันตก / DPS ใต้ หรือ ตะวันออก\n\n"
        "Alarm Pheromones ครั้งที่ 2: วางพิษ Tank/Healer ตะวันตกเฉียงเหนือ / DPS ตะวันออกเฉียงใต้\n\n"
        "3rd Beat: วาง AoE และเข้า tower ตามทิศของคู่ stack\n\n"
        "Rotten Heart: spread 8 ทิศ / HP กลับมาแล้ว คู่ที่ debuff เร็วสุดเข้ากลาง")
NOTE_EN = ("Plan follows game8: the macro is from Nukemaru's video (game8 added the 2nd Beat towers)\n"
           "Waymarks: ABCD give the directions / 1234 are the Combo's cross dodges (see the first step)\n\n"
           "Basic spread:\nNorth row: D3 / MT / D4\nMiddle: H1 / H2\nSouth row: D1 / ST / D2\n\n"
           "Honey Beeline spread (middle strip, north > south): D3 D4 > MT ST > D1 D2 > H1 H2\n\n"
           "Pair stacks: MT·D3 north-west / ST·D4 north-east / H1·D1 south-west / H2·D2 south-east\n\n"
           "1st Beat: Melee (MT ST D1 D2) 2 hearts, take the stack / Range (H1 H2 D3 D4) 3 hearts\n\n"
           "2nd Beat:\n0 hearts: middle > north > stacks, tanks/healers west / DPS east\n"
           "1 heart: wait south > the marked drop their AoEs / towers: tanks/healers north or west / DPS south or east\n\n"
           "Alarm Pheromones, second time: poison, tanks/healers north-west / DPS south-east\n\n"
           "3rd Beat: drop the AoE and take the tower by your pair's direction\n\n"
           "Rotten Heart: spread to 8 directions / once HP is back, the earliest pair meets in the middle")

HEAD_HAND_FOOT = [  # (kind, jobs, [(piece, icon)])
    ("Fending", "PLD WAR DRK GNB", [("Bandana", "056000/056704"), ("Halfgloves", "056000/056218"), ("Greaves", "049000/049714")]),
    ("Maiming", "DRG RPR", [("Bandana", "056000/056705"), ("Halfgloves", "056000/056219"), ("Greaves", "049000/049715")]),
    ("Striking", "MNK SAM BST", [("Hood", "056000/056708"), ("Gloves", "056000/056222"), ("Boots", "049000/049718")]),
    ("Scouting", "NIN VPR", [("Hood", "056000/056710"), ("Gloves", "056000/056224"), ("Boots", "049000/049720")]),
    ("Aiming", "BRD MCH DNC", [("Mask", "056000/056709"), ("Gloves", "056000/056223"), ("Boots", "049000/049719")]),
    ("Healing", "WHM SCH AST SGE", [("Hat", "056000/056706"), ("Halfgloves", "056000/056220"), ("Shoes", "049000/049716")]),
    ("Casting", "BLM SMN RDM PCT", [("Hat", "056000/056707"), ("Halfgloves", "056000/056221"), ("Shoes", "049000/049717")]),
]
pieces = [{"name": f"Dark Horse Champion's {p} of {k}", "job": jobs, "icon_src": ICON(f"ui/icon/{i}_hr1.tex")}
          for k, jobs, ps in HEAD_HAND_FOOT for p, i in ps]
HHIHWI = {"map": {"map": "x6t1/00", "size": 180, "x": 8.7, "y": 13.4, "label": "Hhihwi"},
          "say": "จุดแลก: Hhihwi ใน Solution Nine (X: 8.7 Y: 13.4)", "say_en": "Where to exchange: Hhihwi in Solution Nine (X: 8.7 Y: 13.4)"}
rewards = [
    {"kind": "token", "name": "AAC Illustrated: LHW Edition II", "icon_src": ICON("ui/icon/026000/026458_hr1.tex"),
     "say": "ได้ 1 เล่มเมื่อเคลียร์ (การันตี)\n\nแลกที่ Hhihwi (Arcadion Relic Exchange) ใน Solution Nine (X: 8.7 Y: 13.4)\n"
            "หัว / มือ / เท้า Dark Horse Champion's IL730: 4 เล่ม ต่อชิ้น\nSurgelight Glaze: 3 เล่ม\n"
            "AAC Illustrated: LHW Edition IV 1 เล่ม แลกเป็นเล่มนี้ได้ 1 เล่ม",
     "say_en": "Every clear gives 1 (guaranteed)\n\nExchange them with Hhihwi (Arcadion Relic Exchange) in Solution Nine (X: 8.7 Y: 13.4)\n"
               "Dark Horse Champion's head / hands / feet, IL730: 4 per piece\nSurgelight Glaze: 3\n"
               "One AAC Illustrated: LHW Edition IV can be traded for one of these",
     "pics": [HHIHWI]},
    {"kind": "other", "name": "Dark Horse Champion's Head / Hand / Foot Gear Coffer (IL 730)", "ilvl": 730,
     "icon_src": ICON("ui/icon/026000/026558_hr1.tex"),
     "say": "หีบมีกล่องอุปกรณ์ หัว / มือ / เท้า อย่างละ 1 กล่อง (ทอยของ)\nเปิดแล้วได้ชิ้นของอาชีพตัวเอง IL730\n"
            "หรือแลกด้วย AAC Illustrated: LHW Edition II 4 เล่ม ต่อชิ้น\nแตะไอคอนเพื่อดูชื่อชิ้น",
     "say_en": "The chest holds one head, one hand and one foot gear coffer (rolled for)\nOpening one gives your job's IL730 piece\n"
               "Or exchange 4 AAC Illustrated: LHW Edition II per piece\nTap an icon for the piece's name",
     "pieces": pieces},
    {"kind": "other", "name": "Universal Tomestone", "icon_src": ICON("ui/icon/026000/026652_hr1.tex"),
     "say": "หีบมี 1 ชิ้น (ทอยของ)\nใช้คู่กับ Allagan Tomestone of Heliometry 500 แลกอาวุธ Quetzalli IL720",
     "say_en": "The chest holds 1 (rolled for)\nWith 500 Allagan Tomestones of Heliometry it buys a Quetzalli weapon, IL720"},
    {"kind": "other", "name": "Surgelight Glaze", "icon_src": ICON("ui/icon/027000/027636_hr1.tex"),
     "say": "หีบมี 1 ชิ้น (ทอยของ) หรือแลกด้วย AAC Illustrated: LHW Edition II 3 เล่ม\nใช้อัปเกรด accessory Quetzalli (IL720) เป็น Augmented Quetzalli (IL730)",
     "say_en": "The chest holds 1 (rolled for), or exchange 3 AAC Illustrated: LHW Edition II\nUpgrades Quetzalli accessories (IL720) to Augmented Quetzalli (IL730)"},
]

guide = {
    "slug": "m2s", "short": "M2S", "sort": 2,
    "name": "Honey B. Lovely · AAC Light-heavyweight M2 (Savage)",
    "category": "savage", "expansion": "Dawntrail", "patch": "7.05",
    "source_name": "game8", "source_url": "https://game8.jp/ff14/630353",
    "content_key": "leg:988",
    "note": NOTE, "en": {"note": NOTE_EN},
    "req": {"level": 100, "ilvl": 705, "party": 8, "minutes": 90,
            "unlock": "ปลดล็อก AAC Light-heavyweight (normal) ก่อน: เควสต์ A New Challenger Appears จาก stylish stranger ใน Solution Nine (X: 19.1 Y: 18.8)\n"
                      "เคลียร์ AAC Light-heavyweight (normal) ให้ครบ: เควสต์สุดท้าย The Neoteric Witch\n"
                      "แล้วคุยกับ Gabbro ที่ Solution Nine — Recreation Zone (X: 22.3 Y: 17.1) ใกล้ aethernet True Vue\n"
                      "M2S เข้าได้หลังเคลียร์ AAC Light-heavyweight M1 (Savage)",
            "unlock_en": "Unlock AAC Light-heavyweight (normal) first: the quest A New Challenger Appears from the stylish stranger in Solution Nine (X: 19.1 Y: 18.8)\n"
                         "Finish AAC Light-heavyweight (normal): the last quest is The Neoteric Witch\n"
                         "then talk to Gabbro in Solution Nine — Recreation Zone (X: 22.3 Y: 17.1), near the True Vue aethernet shard\n"
                         "M2S opens once AAC Light-heavyweight M1 (Savage) is cleared",
            "unlock_pics": [{"map": {"map": "x6t1/00", "size": 180, "x": 19.1, "y": 18.8, "label": "stylish stranger"},
                             "say": "Solution Nine (X: 19.1 Y: 18.8) — stylish stranger", "say_en": "Solution Nine (X: 19.1 Y: 18.8) — stylish stranger"},
                            {"map": {"map": "x6t1/00", "size": 180, "x": 22.3, "y": 17.1, "label": "Gabbro"},
                             "say": "Solution Nine (X: 22.3 Y: 17.1) — Gabbro", "say_en": "Solution Nine (X: 22.3 Y: 17.1) — Gabbro"}]},
    "macro_en": MACRO_EN, "macro_ja": MACRO_JA,
    "xref_name": "xivjpraids.com", "xref_url": "https://xivjpraids.com/7.0_dawntrail/savage_raids/m2s/",
}

defaults = {"frame": [1, 1], "bg": "#5b5c60", "arena": dict(S.ARENA), "waymarks": dict(S.WAYMARKS),
            "iconSize": 5.4, "markSize": 5.0, "bossSize": 7.5, "ring": 5.0}

data = {"guide": guide, "defaults": defaults, "steps": steps, "rewards": rewards}
json.dump(data, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("steps", len(steps), "scenes", sum(1 for s in steps if s["scene"]), "refs", sum(len(s.get("refs", [])) for s in steps))
