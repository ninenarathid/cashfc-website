"""Builds scripts/guides/data/m1s.json (M1S, Black Cat: game8's plan, Nukemaru's and Hamukatsu's videos).
usage (from the worktree root): python -I scripts/guides/builders/m1s/m1s/tools/gen.py"""
import sys, json, os, re, html
sys.stdout.reconfigure(encoding="utf-8")
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import scenes as S

WORK = r"scripts/guides/.work/m1s"
OUT = r"scripts/guides/data/m1s.json"
URLS = [l.strip() for l in open(WORK + "/imgs.txt", encoding="utf-8") if l.strip()]
G8 = lambda k: URLS[k - 1]          # game8 picture k = dl/img/kk
ICON = lambda p: f"https://v2.xivapi.com/api/asset?path={p}&format=png"
NUKE, HAM = "Txqnv1oBHG4", "zNQCr7QBUEw"
FR = lambda name, t, say, say_en: (f"frames/m1s/{name}.webp", say, say_en, "Nukemaru", f"https://youtu.be/{NUKE}?t={t}")
FRH = lambda name, t, say, say_en: (f"frames/m1s/{name}.webp", say, say_en, "Hamukatsu", f"https://youtu.be/{HAM}?t={t}")

# xivjpraids' macro blocks, as they are (English first, then Japanese)
_x = open(WORK + "/dl/xjr-m1s.html", encoding="utf-8").read()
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
P2 = ("ช่วง Mouser ครั้งที่ 1", "Mouser, first time")
P3 = ("ช่วงร่างแยกรอบสอง", "Clones, second round")
P4 = ("ช่วง Mouser ครั้งที่ 2", "Mouser, second time")
P5 = ("ช่วงท้าย", "Last part")

# ------------------------------------------------------------------ setup
step(P0, "Waymarks", "Marker ตามภาพของ game8", "Waymarks as game8 draws them",
     "Marker ตามภาพของ game8:\nA เหนือ\nB ตะวันออก\nC ใต้\nD ตะวันตก\n"
     "1 ตะวันออก ค่อนไปทางเหนือ\n2 ตะวันออก ค่อนไปทางใต้\n3 ตะวันตก ค่อนไปทางใต้\n4 ตะวันตก ค่อนไปทางเหนือ\n\n"
     "ABCD ใช้บอกทิศเหนือ ใต้ ออก ตก\n1234 ใช้ดูว่าร่างแยกจะเลื่อนไปที่ไหน",
     "Waymarks as game8 draws them:\nA north\nB east\nC south\nD west\n"
     "1 east, towards the north\n2 east, towards the south\n3 west, towards the south\n4 west, towards the north\n\n"
     "ABCD give north, south, east and west\n1234 show where the clones will move to",
     strict=False, pic=1, scene=S.waymarks())

# ------------------------------------------------------------------ first part: Quadruple Crossing
QC = "Quadruple Crossing"
step(P1, QC, "① Tank + Healer ล่อก่อน ยืนรูป +", "① Tanks and healers bait first, in a +",
     "Quadruple Crossing: AoE รูปพัด (cone) 4 ครั้งจากบอส\n"
     "ครั้งที่ 1–2: พัดไปหา 4 คนที่อยู่ใกล้บอสที่สุด\nครั้งที่ 3–4: พัดซ้ำที่เดิมของครั้งที่ 1 และครั้งที่ 2\n\n"
     "แผนของ game8: ยืนรูป + ประจำที่ ล่อพัดทีละ 4 คน\nครั้งที่ 1: Tank + Healer\nครั้งที่ 2: DPS\nครั้งที่ 3–4: ทุกคนหลบในช่องรูป X\n\n"
     "① Tank + Healer เข้าชิดบอส ยืนรูป + (หน้า หลัง ซ้าย ขวา ของบอส)\nDPS ยืนรูป X ห่างจากบอสออกมานิดหน่อย",
     "Quadruple Crossing: 4 cone AoEs from the boss\n"
     "Hits 1–2: cones at the 4 players nearest the boss\nHits 3–4: the same cones again, where hits 1 and 2 went\n\n"
     "game8's plan: a fixed +, 4 players baiting each time\nHit 1: tanks + healers\nHit 2: DPS\nHits 3–4: everybody waits in the X-shaped safe spots\n\n"
     "① Tanks + healers go close to the boss in a + (its front, back, left and right)\nDPS stand in an X, a little away from the boss",
     strict=True, pic=2, scene=S.qc1(),
     says={"MT": "หน้าบอส (เหนือ) ชิดบอส: ล่อพัดครั้งที่ 1", "ST": "หลังบอส (ใต้) ชิดบอส: ล่อพัดครั้งที่ 1",
           "H1": "ซ้ายของบอส (ตะวันตก) ชิดบอส: ล่อพัดครั้งที่ 1", "H2": "ขวาของบอส (ตะวันออก) ชิดบอส: ล่อพัดครั้งที่ 1",
           "D3": "ตะวันตกเฉียงเหนือ ห่างบอสนิดหน่อย", "D4": "ตะวันออกเฉียงเหนือ ห่างบอสนิดหน่อย",
           "D1": "ตะวันตกเฉียงใต้ ห่างบอสนิดหน่อย", "D2": "ตะวันออกเฉียงใต้ ห่างบอสนิดหน่อย"},
     says_en={"MT": "Boss's front (north), close: bait hit 1", "ST": "Boss's back (south), close: bait hit 1",
              "H1": "Boss's left (west), close: bait hit 1", "H2": "Boss's right (east), close: bait hit 1",
              "D3": "North-west, a little away from the boss", "D4": "North-east, a little away from the boss",
              "D1": "South-west, a little away from the boss", "D2": "South-east, a little away from the boss"},
     refs=[FR("quadruple-crossing", 50, "Quadruple Crossing: พัด 4 ครั้งจากบอส ครั้งที่ 1–2 ไปหา 4 คนที่ใกล้บอสที่สุด",
              "Quadruple Crossing: 4 cones from the boss; hits 1–2 go to the 4 players nearest it")])
step(P1, QC, "② พัดครั้งที่ 1 ลงที่ Tank + Healer", "② Hit 1 lands on the tanks and healers",
     "② พัดครั้งที่ 1: 4 อันไปที่ Tank + Healer (หน้า หลัง ซ้าย ขวา ของบอส)\nDPS ที่ยืนรูป X ไม่โดน",
     "② Hit 1: four cones at the tanks + healers (the boss's front, back, left and right)\nThe DPS in the X are not hit",
     strict=True, pic=3, scene=S.qc2())
step(P1, QC, "③ DPS เข้า ยืนรูป +", "③ DPS go in, in a +",
     "③ พอพัดครั้งที่ 1 ลง DPS เข้าชิดบอสทันที ยืนรูป + แทน\nTank + Healer ถอยออกจากบอส ไปยืนรูป X",
     "③ As soon as hit 1 lands, DPS go close to the boss in a +\nTanks + healers back away from the boss into an X",
     strict=True, pic=4, scene=S.qc3(),
     says={"D3": "หน้าบอส (เหนือ) ชิดบอส: ล่อพัดครั้งที่ 2", "D2": "หลังบอส (ใต้) ชิดบอส: ล่อพัดครั้งที่ 2",
           "D1": "ซ้ายของบอส (ตะวันตก) ชิดบอส: ล่อพัดครั้งที่ 2", "D4": "ขวาของบอส (ตะวันออก) ชิดบอส: ล่อพัดครั้งที่ 2",
           "MT": "ถอยไปตะวันตกเฉียงเหนือ", "H2": "ถอยไปตะวันออกเฉียงเหนือ", "H1": "ถอยไปตะวันตกเฉียงใต้", "ST": "ถอยไปตะวันออกเฉียงใต้"},
     says_en={"D3": "Boss's front (north), close: bait hit 2", "D2": "Boss's back (south), close: bait hit 2",
              "D1": "Boss's left (west), close: bait hit 2", "D4": "Boss's right (east), close: bait hit 2",
              "MT": "Back away to the north-west", "H2": "Back away to the north-east", "H1": "Back away to the south-west",
              "ST": "Back away to the south-east"})
step(P1, QC, "④ พัดครั้งที่ 2 ลงที่ DPS", "④ Hit 2 lands on the DPS",
     "④ พัดครั้งที่ 2: 4 อันไปที่ DPS (หน้า หลัง ซ้าย ขวา ของบอส อีกครั้ง)\nTank + Healer ในช่อง X ไม่โดน",
     "④ Hit 2: four cones at the DPS (the boss's front, back, left and right again)\nThe tanks + healers in the X are not hit",
     strict=True, pic=5, scene=S.qc4())
step(P1, QC, "⑤ ครั้งที่ 3–4: ทุกคนรอในช่อง X", "⑤ Hits 3–4: everybody waits in the X",
     "⑤ พัดครั้งที่ 3 และ 4 ลงที่เดิมของครั้งที่ 1 และ 2 (รูป + ทั้งคู่)\nทุกคนรอในช่องปลอดภัยรูป X จนจบ\n\n"
     "ยืนตามภาพ เป็นคู่ตามคู่ล่อพัด (คู่เดียวกับ stack คู่ใน macro: ขยับทวนเข็มจากจุดล่อพัด)\n"
     "MT·D3 ตะวันตกเฉียงเหนือ\nH2·D4 ตะวันออกเฉียงเหนือ\nH1·D1 ตะวันตกเฉียงใต้\nST·D2 ตะวันออกเฉียงใต้",
     "⑤ Hits 3 and 4 land where hits 1 and 2 went (both a +)\nEverybody waits in the X-shaped safe spots until it ends\n\n"
     "Stand as drawn, in your bait pair (the macro's pair stacks: each pair moves anticlockwise from where it baited)\n"
     "MT·D3 north-west\nH2·D4 north-east\nH1·D1 south-west\nST·D2 south-east",
     strict=True, pic=6, scene=S.qc5(),
     says={"MT": "ตะวันตกเฉียงเหนือ คู่กับ D3", "D3": "ตะวันตกเฉียงเหนือ คู่กับ MT", "H2": "ตะวันออกเฉียงเหนือ คู่กับ D4",
           "D4": "ตะวันออกเฉียงเหนือ คู่กับ H2", "H1": "ตะวันตกเฉียงใต้ คู่กับ D1", "D1": "ตะวันตกเฉียงใต้ คู่กับ H1",
           "ST": "ตะวันออกเฉียงใต้ คู่กับ D2", "D2": "ตะวันออกเฉียงใต้ คู่กับ ST"},
     says_en={"MT": "North-west, with D3", "D3": "North-west, with MT", "H2": "North-east, with D4", "D4": "North-east, with H2",
              "H1": "South-west, with D1", "D1": "South-west, with H1", "ST": "South-east, with D2", "D2": "South-east, with ST"})

step(P1, "Biscuit Maker", "tank buster 2 ครั้ง: สลับ Tank", "Two-hit tank buster: tank swap",
     "tank buster 2 ครั้งติดกัน\nครั้งที่ 1 ติด debuff รับดาเมจฟัน (slashing) แรงขึ้น: คนเดิมไม่ควรรับครั้งที่ 2\n\n"
     "ST: provoke ระหว่างบอสร่าย Biscuit Maker เพื่อรับครั้งที่ 2\nครั้งที่ 2 ลง ST แล้ว MT provoke กลับได้เลย\n\n"
     "โดนเป้าเดียว ไม่ใช่ AoE: Tank 2 คนยืนซ้อนกันได้\n\nมา 3 ครั้งในไฟต์ (ตาม timeline ของ game8) ทำแบบนี้ทุกครั้ง",
     "A tank buster that hits twice in a row\nHit 1 leaves a slashing-vulnerability debuff: the same tank shouldn't take hit 2\n\n"
     "ST: provoke during Biscuit Maker's cast to take hit 2\nOnce hit 2 lands on ST, MT may provoke back at once\n\n"
     "It hits one target, not an AoE: the two tanks may stand on each other\n\nIt comes 3 times (game8's timeline); the same each time",
     strict=False,
     says={"MT": "รับครั้งที่ 1\nครั้งที่ 2 ลง ST แล้ว provoke กลับ", "ST": "provoke ระหว่างบอสร่าย รับครั้งที่ 2"},
     says_en={"MT": "Take hit 1\nOnce hit 2 lands on ST, provoke back", "ST": "Provoke during the cast and take hit 2"},
     refs=[FR("biscuit-maker", 84, "Biscuit Maker: tank buster 2 ครั้งติดกัน ST provoke ระหว่างบอสร่าย",
              "Biscuit Maker: a two-hit tank buster; ST provokes during the cast")])

# ------------------------------------------------------------------ Nine Lives
NL = "Nine Lives + One-two Paw + Soulshade + Double Swipe / Quadruple Swipe"
step(P1, NL, "① One-two Paw: ครึ่งซ้ายก่อน (ตัวอย่าง)", "① One-two Paw: left half first (example)",
     "Nine Lives: บอสมีออร่าแดง แล้วสร้างร่างแยกของตัวเอง\nรอบนี้: บอสใช้ One-two Paw แล้วสร้างร่างแยก 2 ตัว\n\n"
     "One-two Paw: AoE ครึ่งห้อง 2 ครั้งติดกัน\nฝั่งแรก = ฝั่งของแขนที่บอสยกขึ้นก่อน\nครั้งที่ 2 = อีกครึ่ง\n\n"
     "Soulshade: บอสสั่งร่างแยกให้ทำท่าที่บอสเพิ่งทำ (One-two Paw): ท่าเดียวกัน ลำดับเดียวกัน\n"
     "หลังร่างแยกทำเสร็จ บอสร่าย Double Swipe หรือ Quadruple Swipe\n\n"
     "① บอสร่าย One-two Paw: ภาพนี้เริ่มจากครึ่งซ้าย (ตะวันตก)",
     "Nine Lives: the boss glows red and makes clones of itself\nThis time: the boss uses One-two Paw, then makes 2 clones\n\n"
     "One-two Paw: two half-room AoEs in a row\nThe first half = the side of the arm the boss raises first\nThe second = the other half\n\n"
     "Soulshade: the boss has the clones do what it just did (One-two Paw): the same move, in the same order\n"
     "When the clones are done, the boss casts Double Swipe or Quadruple Swipe\n\n"
     "① The boss casts One-two Paw: here it starts with the left half (west)",
     strict=False, pic=7, scene=S.nl1(),
     refs=[FR("one-two-paw", 109, "One-two Paw: AoE ครึ่งห้อง 2 ครั้ง ฝั่งแรกคือฝั่งแขนที่บอสยกก่อน",
              "One-two Paw: two half-room AoEs; the first is the side of the arm the boss raises first"),
           FR("soulshade", 121, "Soulshade: ร่างแยกสีแดงของบอส จะทำท่าที่บอสเพิ่งใช้ซ้ำ",
              "Soulshade: the boss's red clone repeats the move the boss just used")])
step(P1, NL, "② ครั้งที่ 2: ครึ่งขวา", "② Hit 2: the right half",
     "② One-two Paw ครั้งที่ 2: อีกครึ่ง ภาพนี้ครึ่งขวา (ตะวันออก)",
     "② One-two Paw, hit 2: the other half, here the right half (east)",
     strict=False, pic=8, scene=S.nl2())
step(P1, NL, "③ Soulshade: ร่างแยก 2 ตัว", "③ Soulshade: two clones",
     "③ Soulshade: ร่างแยก 2 ตัวโผล่ มีเส้นต่อกับบอส\nร่างแยกจะทำ One-two Paw แบบเดียวกับบอส ลำดับเดียวกัน\n"
     "ซ้าย-ขวาของร่างแยก นับจากทิศที่ร่างแยกหัน (ลิ่มแดงในภาพ)",
     "③ Soulshade: two clones appear, tethered to the boss\nThey will do One-two Paw as the boss did, in the same order\n"
     "A clone's left and right go by the way it faces (the red wedge)",
     strict=False, pic=9, scene=S.nl3())
step(P1, NL, "④ ร่างแยกฟาดครั้งที่ 1: ครึ่งซ้าย", "④ Clones' hit 1: left half",
     "④ ร่างแยกทำ One-two Paw ครั้งที่ 1: เหมือนบอส เริ่มจากครึ่งซ้าย (ซ้ายของร่างแยกแต่ละตัว)\nยืนในช่องที่ไม่โดนทั้ง 2 ตัว",
     "④ The clones' One-two Paw, hit 1: as the boss, the left half first (each clone's own left)\nStand where neither clone hits",
     strict=False, pic=10, scene=S.nl4())
step(P1, NL, "⑤ ร่างแยกฟาดครั้งที่ 2: ครึ่งขวา", "⑤ Clones' hit 2: right half",
     "⑤ ครั้งที่ 2: ครึ่งขวาของร่างแยก\nที่ปลอดภัยอยู่ฝั่งทแยงของที่ปลอดภัยครั้งแรก",
     "⑤ Hit 2: the clones' right halves\nThe safe spot is diagonally across from the first one",
     strict=False, pic=11, scene=S.nl5())
step(P1, NL, "⑥ ถ้าเริ่มจากขวา: ครั้งที่ 1", "⑥ If it starts on the right: hit 1",
     "⑥ ถ้าบอสฟาดขวาก่อน (ขวา → ซ้าย) ร่างแยกก็เริ่มจากครึ่งขวา\nภาพนี้: ครั้งที่ 1 (ร่างแยกโผล่คนละที่กับภาพก่อน)",
     "⑥ If the boss hit the right first (right → left), the clones start with their right half too\nHere: hit 1 (the clones stand elsewhere than before)",
     strict=False, pic=12, scene=S.nl6())
step(P1, NL, "⑦ ถ้าเริ่มจากขวา: ครั้งที่ 2", "⑦ If it starts on the right: hit 2",
     "⑦ ขวา → ซ้าย: ครั้งที่ 2 ครึ่งซ้ายของร่างแยก\nที่ปลอดภัยอยู่ฝั่งทแยงของครั้งแรกเหมือนกัน",
     "⑦ Right → left: hit 2, the clones' left halves\nAgain the safe spot is diagonally across from the first",
     strict=False, pic=13, scene=S.nl7())
step(P1, NL, "⑧ Quadruple Swipe: stack คู่", "⑧ Quadruple Swipe: pair stacks",
     "⑧ พอร่างแยกทำเสร็จ บอสร่าย Double Swipe หรือ Quadruple Swipe ทันที\nภาพนี้: Quadruple Swipe = stack คู่\n\n"
     "ยืนคู่ตามจุดล่อพัดใน macro:\nMT·D3 หน้าบอส (เหนือ)\nH1·D1 ซ้ายของบอส (ตะวันตก)\nH2·D4 ขวาของบอส (ตะวันออก)\nST·D2 หลังบอส (ใต้)",
     "⑧ As soon as the clones are done, the boss casts Double Swipe or Quadruple Swipe\nHere: Quadruple Swipe = pair stacks\n\n"
     "Pairs on the macro's bait spots:\nMT·D3 the boss's front (north)\nH1·D1 its left (west)\nH2·D4 its right (east)\nST·D2 its back (south)",
     strict=True, pic=14, scene=S.quad(),
     says={"MT": "หน้าบอส คู่กับ D3", "D3": "หน้าบอส คู่กับ MT", "H1": "ซ้ายของบอส คู่กับ D1", "D1": "ซ้ายของบอส คู่กับ H1",
           "H2": "ขวาของบอส คู่กับ D4", "D4": "ขวาของบอส คู่กับ H2", "ST": "หลังบอส คู่กับ D2", "D2": "หลังบอส คู่กับ ST"},
     says_en={"MT": "Boss's front, with D3", "D3": "Boss's front, with MT", "H1": "Boss's left, with D1", "D1": "Boss's left, with H1",
              "H2": "Boss's right, with D4", "D4": "Boss's right, with H2", "ST": "Boss's back, with D2", "D2": "Boss's back, with ST"},
     refs=[FR("quadruple-swipe", 148, "Quadruple Swipe: stack คู่ (ลูกศรเหลือง) / Double Swipe: stack 4:4 ที่ Healer",
              "Quadruple Swipe: pair stacks (yellow arrows) / Double Swipe: 4:4 stacks on the healers")])
step(P1, NL, "⑨ Double Swipe: stack 4:4", "⑨ Double Swipe: 4:4 stacks",
     "ถ้าเป็น Double Swipe: stack ที่ Healer 2 คน\nแบ่ง 2 กลุ่ม:\nกลุ่ม MT (MT H1 D1 D3) ตะวันตก\nกลุ่ม ST (ST H2 D2 D4) ตะวันออก",
     "If it is Double Swipe: stacks on the 2 healers\nTwo groups:\nMT group (MT H1 D1 D3) west\nST group (ST H2 D2 D4) east",
     strict=True, pic=15, scene=S.double(),
     says={k: "กลุ่ม MT: stack ฝั่งตะวันตก" for k in ("MT", "H1", "D1", "D3")} | {k: "กลุ่ม ST: stack ฝั่งตะวันออก" for k in ("ST", "H2", "D2", "D4")},
     says_en={k: "MT group: stack on the west" for k in ("MT", "H1", "D1", "D3")} | {k: "ST group: stack on the east" for k in ("ST", "H2", "D2", "D4")})

# ------------------------------------------------------------------ Soulshade + Leaping Quadruple Crossing
LQM = "Soulshade + Leaping Quadruple Crossing + Double Swipe / Quadruple Swipe"
step(P1, LQM, "① Soulshade: ร่างแยกจำ Swipe", "① Soulshade: the clone keeps the Swipe",
     "Leaping Quadruple Crossing: บอสกระโดดไปที่ marker โดยหันหน้าทางเดิม แล้วใช้ Quadruple Crossing จากตรงนั้น\n"
     "หลัง Quadruple Crossing จบ ร่างแยกใช้ Double Swipe หรือ Quadruple Swipe (ท่าเดียวกับที่บอสเพิ่งใช้)\n\n"
     "① Soulshade: ร่างแยก (เหนือ) จำท่า Double / Quadruple Swipe ที่บอสเพิ่งใช้",
     "Leaping Quadruple Crossing: the boss leaps to a marker, still facing the same way, and does Quadruple Crossing from there\n"
     "After the Quadruple Crossing, the clone uses Double Swipe or Quadruple Swipe (the one the boss just used)\n\n"
     "① Soulshade: the clone (north) keeps the Double / Quadruple Swipe the boss just used",
     strict=False, pic=16, scene=S.lq1())
step(P1, LQM, "② บอสจะกระโดดไปจุด marker", "② The boss will leap to the marker",
     "② บอสร่าย Leaping Quadruple Crossing: เส้นจากบอสชี้ไป marker ที่บอสจะลง\nTank + Healer ไปรอรอบจุดนั้น พร้อมยืนรูป + ตอนบอสลง",
     "② The boss casts Leaping Quadruple Crossing: its line points at the marker it will land on\nTanks + healers wait around that spot, ready to stand in a + as it lands",
     strict=False, pic=17, scene=S.lq2(),
     refs=[FR("leaping-quadruple-crossing", 176, "Leaping Quadruple Crossing: บอสกระโดดไปจุดใหม่ แล้วปล่อยพัด 4 ครั้งจากตรงนั้น",
              "Leaping Quadruple Crossing: the boss leaps to a new spot and fires 4 rounds of cones from there")])
LQ_SAYS = {"MT": "หน้าบอส ชิดบอส", "ST": "หลังบอส ชิดบอส", "H1": "ซ้ายของบอส ชิดบอส", "H2": "ขวาของบอส ชิดบอส",
           "D3": "หน้า-ซ้าย ห่างบอสนิดหน่อย", "D4": "หน้า-ขวา ห่างบอสนิดหน่อย", "D1": "หลัง-ซ้าย ห่างบอสนิดหน่อย",
           "D2": "หลัง-ขวา ห่างบอสนิดหน่อย"}
LQ_SAYS_EN = {"MT": "Boss's front, close", "ST": "Boss's back, close", "H1": "Boss's left, close", "H2": "Boss's right, close",
              "D3": "Front-left, a little away", "D4": "Front-right, a little away", "D1": "Back-left, a little away",
              "D2": "Back-right, a little away"}
step(P1, LQM, "③ ครั้งที่ 1: Tank + Healer ยืนรูป +", "③ Hit 1: tanks and healers in a +",
     "③ บอสลงแล้วปล่อยพัด: ครั้งที่ 1 Tank + Healer ยืนรูป + รับ\nDPS ยืนรูป X ห่างออกมานิดหน่อย",
     "③ The boss lands and fires: tanks + healers take hit 1 in a +\nDPS stand in an X a little away",
     strict=True, pic=18, scene=S.lq3(), says=LQ_SAYS, says_en=LQ_SAYS_EN)
step(P1, LQM, "④ ครั้งที่ 2: DPS ยืนรูป +", "④ Hit 2: DPS in a +",
     "④ ครั้งที่ 2: DPS เข้ายืนรูป + รับ\nTank + Healer ถอยไปรูป X",
     "④ Hit 2: DPS step in to a + and take it\nTanks + healers back away into an X",
     strict=True, pic=19, scene=S.lq4())
step(P1, LQM, "⑤ ครั้งที่ 3–4: ทุกคนรอในช่อง X", "⑤ Hits 3–4: everybody waits in the X",
     "⑤ ครั้งที่ 3–4 ลงที่เดิม: ทุกคนรอในช่อง X\nยืนคู่: MT·D3 / H2·D4 / H1·D1 / ST·D2",
     "⑤ Hits 3–4 land where the first two went: everybody waits in the X\nIn pairs: MT·D3 / H2·D4 / H1·D1 / ST·D2",
     strict=True, pic=20, scene=S.lq5())
step(P1, LQM, "⑥ ร่างแยกใช้ Double Swipe", "⑥ The clone uses Double Swipe",
     "⑥ ร่างแยกใช้ Swipe ที่จำไว้: ภาพนี้ Double Swipe\nstack 4:4 ที่ Healer:\nกลุ่ม MT (MT H1 D1 D3) ฝั่งตะวันตกของบอส\nกลุ่ม ST (ST H2 D2 D4) ฝั่งตะวันออกของบอส",
     "⑥ The clone uses the Swipe it kept: here Double Swipe\n4:4 stacks on the healers:\nMT group (MT H1 D1 D3) west of the boss\nST group (ST H2 D2 D4) east of the boss",
     strict=True, pic=21, scene=S.lq6(),
     says={k: "กลุ่ม MT: stack ฝั่งตะวันตก" for k in ("MT", "H1", "D1", "D3")} | {k: "กลุ่ม ST: stack ฝั่งตะวันออก" for k in ("ST", "H2", "D2", "D4")},
     says_en={k: "MT group: stack on the west" for k in ("MT", "H1", "D1", "D3")} | {k: "ST group: stack on the east" for k in ("ST", "H2", "D2", "D4")})
step(P1, LQM, "⑦ ถ้าเป็น Quadruple Swipe: stack คู่ในช่อง X", "⑦ If it is Quadruple Swipe: pairs in the X",
     "⑦ ถ้าร่างแยกใช้ Quadruple Swipe: stack คู่ในช่อง X ที่ยืนอยู่\nMT·D3 / H2·D4 / H1·D1 / ST·D2\n\nจบ",
     "⑦ If the clone uses Quadruple Swipe: pair stacks in the X spots you're in\nMT·D3 / H2·D4 / H1·D1 / ST·D2\n\nDone",
     strict=True, pic=22, scene=S.lq7())

step(P1, "Bloody Scratch", "raid-wide กายภาพ แรงมาก", "A very heavy physical raid-wide",
     "raid-wide แบบกายภาพ (physical) ดาเมจสูงมาก\nใช้ mitigate และ barrier\nเป็นดาเมจกายภาพ: Melee ใช้ Feint ตรงนี้\n\nมา 2 ครั้งในไฟต์ (ตาม timeline ของ game8)",
     "A physical raid-wide that hits very hard\nUse mitigate and barriers\nThe damage is physical: Melee, Feint here\n\nIt comes twice (game8's timeline)",
     strict=False,
     refs=[FR("bloody-scratch", 254, "Bloody Scratch: raid-wide กายภาพ แรงมาก Melee ใช้ Feint ทุกคนใช้ mitigate",
              "Bloody Scratch: a very heavy physical raid-wide; Melee Feint, everybody mitigates")])

# ------------------------------------------------------------------ Mouser + Copycat
MC = "Mouser + Copycat"
step(P2, MC, "① หลัง Mouser: เหลือพื้น 8 ช่อง", "① After Mouser: 8 tiles left",
     "Mouser: บอสทุบพื้น (AoE) ทีละจุด\nพื้นช่องที่โดน 2 ครั้งจะพัง\n"
     "ดูแค่ 4 ช่องตรงกลาง: 2 ช่องทางเหนือ หรือ 2 ช่องทางใต้\nดูว่าช่องไหนมี AoE ขึ้น 2 ครั้ง แล้วไปยืนช่องที่ไม่พัง\n\n"
     "① จบ Mouser พื้นกลับมา เหลือ 8 ช่อง (2 แถวกลาง)\n4 ช่องเป็นพื้นใหม่\n4 ช่องเป็นพื้นร้าว ใกล้พัง (สีซีด มีรอยแตก)",
     "Mouser: the boss slams the floor (AoEs) one spot at a time\nA tile hit twice breaks\n"
     "Watch only the 4 middle tiles: the north 2 or the south 2\nSee which tile gets an AoE twice, and stand on one that won't break\n\n"
     "① After Mouser the floor comes back: 8 tiles (the 2 middle rows)\n4 new tiles\n4 cracked tiles, close to breaking (pale, with cracks)",
     strict=False, pic=23, scene=S.m1(),
     refs=[FR("mouser", 272, "Mouser: AoE ทุบพื้นทีละจุด (สีแดง) พื้นช่องที่โดน 2 ครั้งจะพัง",
              "Mouser: slams one spot at a time (red); a tile hit twice breaks"),
           FR("mouser-floor", 298, "หลัง Mouser: แถวบนและล่างหายไป เหลือพื้นแค่ 2 แถวกลาง",
              "After Mouser: the north and south rows are gone, only the 2 middle rows are left")])
step(P2, MC, "② Copycat: ร่างแยกตีคนที่มี marker", "② Copycat: the clone hits the marked player",
     "Copycat: ร่างแยก (Copy Cat) ตีผู้เล่นทีละคน รวม 4 คน: Tank + Healer 4 คน หรือ DPS 4 คน\n"
     "คนที่จะโดนมี marker รูปอุ้งเท้าบนหัว\nท่าของร่างแยกมี 2 แบบ (สุ่ม): stun อยู่กับที่ หรือ ดีดลอย\nแล้วมี AoE รูป + ขึ้นตรงจุดที่คนนั้นยืน\n\n"
     "คนที่โดน: รับบนพื้นใหม่\n"
     "สายระยะไกล (Healer และ Range) ใช้ 2 ช่องใหม่ที่ไกล\nสายระยะประชิด (Tank และ Melee) ใช้ 2 ช่องใหม่ที่ใกล้\n\n"
     "② ภาพนี้: แบบดีดลอย ตี Healer: ใช้ช่องใหม่ด้านนอก",
     "Copycat: a clone (Copy Cat) hits players one at a time, 4 in all: the 4 tanks + healers or the 4 DPS\n"
     "The next one hit has a paw marker over their head\nThe clone does one of 2 things (random): a stun where you stand, or a knock-up\n"
     "Then a + AoE goes off where that player stood\n\n"
     "The one hit: take it on a new tile\n"
     "Ranged jobs (healers and Range) use the 2 far new tiles\nMelee jobs (tanks and Melee) use the 2 near new tiles\n\n"
     "② Here: a knock-up on a healer, who uses an outer new tile",
     strict=False, pic=24, scene=S.m2())
step(P2, MC, "③ ดีดลอย แล้ว + ขึ้น", "③ Knock-up, then the +",
     "③ ดีดลอย: คนนั้นปลิวไปทางที่หันหน้า\nAoE รูป + ขึ้นจากจุดที่คนนั้นยืน: คนอื่นอย่ายืนในแนว +",
     "③ Knock-up: that player flies the way they face\nThe + AoE goes off from where they stood: everybody else stays out of its lines",
     strict=False, pic=25, scene=S.m3())
step(P2, MC, "④ คนต่อไป: Tank ใช้ช่องด้านใน", "④ Next: a tank, on an inner tile",
     "④ คนต่อไป: Tank โดนแบบดีดลอย\nTank เป็นสายระยะประชิด: ใช้ช่องใหม่ด้านใน",
     "④ Next: a tank is knocked up\nTanks are melee jobs: they use an inner new tile",
     strict=False, pic=26, scene=S.m4())
step(P2, MC, "⑤ + ขึ้น: ร่างแยกตีครบ 4 คน", "⑤ The +; four players in all",
     "⑤ AoE รูป + ขึ้นอีกครั้ง\nดีดลอย หรือ stun อยู่กับที่ เป็นแบบสุ่มทุกครั้ง\nCopycat จบเมื่อร่างแยกตีครบ 4 คน",
     "⑤ The + AoE goes off again\nKnock-up or stun is random each time\nCopycat ends once the clone has hit 4 players",
     strict=False, pic=27, scene=S.m5())
step(P2, MC, "ดูท่าร่างแยก: ดีดลอย หรือ stun", "Read the clone: knock-up or stun",
     "ดูท่าของร่างแยกก่อนตี:\n\n"
     "แขนขวาเรือง + ย่อตัว: ร่างแยกไปอยู่หลังผู้เล่น แล้วชกเสยดีดลอย\nปลิวไปทางที่ผู้เล่นหันหน้า\n\n"
     "แขนซ้ายเรือง + ยืนตรง: ทุบลงตรงที่ผู้เล่นยืน\nstun อยู่กับที่",
     "Read the clone before it hits:\n\n"
     "Right arm glowing + crouching: it moves behind the player and uppercuts them into the air\nThey fly the way they face\n\n"
     "Left arm glowing + standing tall: it slams down where the player stands\nThey are stunned in place",
     strict=False,
     refs=[FRH("copycat-knock-up", 298, "แขนขวาเรือง + ย่อตัว = ดีดลอย ปลิวไปทางที่ตัวเองหันหน้า",
               "Right arm glowing + crouching = knock-up; you fly the way you face"),
           FRH("copycat-slam", 335, "แขนซ้ายเรือง + ยืนตรง = stun ทุบลงตรงจุดที่ผู้เล่นยืน",
               "Left arm glowing + standing tall = stun; it slams down where you stand")])
step(P2, MC, "วิธีจบใน 1 ช่อง", "The one-tile way",
     "มีวิธีรับท่าร่างแยกให้จบใน 1 ช่อง:\nยืนที่มุมของช่อง หันหน้าไปมุมตรงข้าม (ทแยง)\n"
     "ถ้า stun: stun อยู่กับที่\nถ้าดีดลอย: ปลิวไปแค่มุมตรงข้ามในช่องเดิม ไม่ตก\n\n"
     "ข้อดี:\nไม่ต้องดูว่าร่างแยกจะ stun หรือดีดลอย\nรู้ง่ายว่า + จะขึ้นตรงไหน",
     "There is a way to take the clone's hit inside one tile:\nStand in a corner of the tile, facing the opposite (diagonal) corner\n"
     "A stun: you stay where you are\nA knock-up: you only fly to the far corner of the same tile, and don't fall\n\n"
     "Why:\nNo need to read whether it is a stun or a knock-up\nEasy to tell where the + will go",
     strict=False, pic=30, scene=S.one_tile())

SW = "Shockwave"
step(P2, SW, "① ดูพื้นที่จะกลับมาก่อน", "① Find the tiles that come back first",
     "Shockwave: knockback จากบอส ใช้ Arm's Length / Surecast กันไม่ได้\nตามด้วย AoE วงกลมที่ทุกคน\n\n"
     "พื้นจะกลับมาทั้งหมด แต่มี 2 จุดที่กลับมาก่อน: knockback ให้ปลิวไป 2 จุดนั้น\n2 จุดนั้นอยู่ทแยงกันเสมอ\n\n"
     "① ช่องที่กลับมาก่อน = ช่องที่มีเส้นเรืองมากกว่า\nภาพนี้: ตะวันออกเฉียงเหนือ และ ตะวันตกเฉียงใต้\n\nมา 2 ครั้งในไฟต์ (ตาม timeline ของ game8)",
     "Shockwave: a knockback from the boss that Arm's Length / Surecast can't stop\nThen a circle AoE on everybody\n\n"
     "All the floor comes back, but 2 places come back first: be knocked onto those\nThe two are always diagonal from each other\n\n"
     "① The tiles that come back first = the ones with more glowing lines\nHere: north-east and south-west\n\nIt comes twice (game8's timeline)",
     strict=False, pic=31, scene=S.sw1(),
     refs=[FR("shockwave-floor", 421, "Shockwave: พื้นกลับมา ช่องที่เส้นเรืองถี่ (ซ้ายในภาพ) กลับมาก่อน",
              "Shockwave: the floor comes back; tiles with dense glowing lines (left) come back first")])
SW_SAYS = {k: "กลุ่ม MT: ฝั่งตะวันตก ให้ปลิวไปช่องตะวันตกที่กลับมาก่อน" for k in ("MT", "H1", "D1", "D3")} | \
          {k: "กลุ่ม ST: ฝั่งตะวันออก ให้ปลิวไปช่องตะวันออกที่กลับมาก่อน" for k in ("ST", "H2", "D2", "D4")}
SW_SAYS_EN = {k: "MT group: west side, to land on the west tiles that come back first" for k in ("MT", "H1", "D1", "D3")} | \
             {k: "ST group: east side, to land on the east tiles that come back first" for k in ("ST", "H2", "D2", "D4")}
step(P2, SW, "② แบ่ง 4:4 รอ knockback", "② Split 4:4 for the knockback",
     "② แบ่ง 4:4 ยืนรอให้ปลิวไปทางช่องที่กลับมาก่อน\nตาม macro:\nกลุ่ม MT (MT H1 D1 D3) ฝั่งตะวันตก\nกลุ่ม ST (ST H2 D2 D4) ฝั่งตะวันออก",
     "② Split 4:4 so each group is knocked onto the tiles that come back first\nBy the macro:\nMT group (MT H1 D1 D3) west\nST group (ST H2 D2 D4) east",
     strict=True, pic=32, scene=S.sw2(), says=SW_SAYS, says_en=SW_SAYS_EN)
step(P2, SW, "③ พื้นกลับมา", "③ The floor comes back",
     "③ พื้น 2 จุดนั้นกลับมาก่อน",
     "③ Those two places come back first",
     strict=True, pic=33, scene=S.sw3())
step(P2, SW, "④ knockback", "④ Knockback",
     "④ knockback: ปลิวไปลงพื้นที่กลับมาแล้ว",
     "④ Knockback: land on the floor that is back",
     strict=True, pic=34, scene=S.sw4())
step(P2, SW, "⑤ AoE วงกลม: spread", "⑤ Circle AoEs: spread",
     "⑤ AoE วงกลมที่ทุกคน: spread อย่าให้วงซ้อนกัน\nMelee ใช้สกิลพุ่งเข้าหาเป้า กลับมาใกล้บอส แยกกันไม่ให้ทับกับ Melee อีกคน\n\n"
     "ภาพนี้เป็นตัวอย่าง: ไม่ทับกันก็ยืนตรงไหนก็ได้",
     "⑤ A circle AoE on everybody: spread so none overlap\nMelee use their gap closers to get back near the boss, apart from the other Melee\n\n"
     "This is only an example: anywhere works as long as nothing overlaps",
     strict=False, pic=35, scene=S.sw5(),
     refs=[FR("shockwave-spread", 430, "Shockwave: knockback แล้ว AoE วงกลมที่ทุกคน spread อย่าให้วงซ้อนกัน",
              "Shockwave: after the knockback, a circle on everybody; spread so they don't overlap")])

# ------------------------------------------------------------------ clones, second round
LD = "Leaping One-two Paw + Soulshade"
step(P3, LD, "① เส้นจากบอส + แขนที่เรือง", "① The boss's line and the glowing arm",
     "Leaping One-two Paw: บอสเลื่อนไปตามเส้น (หันหน้าทางเดิม) พร้อม One-two Paw (ครึ่งห้อง 2 ครั้ง)\n"
     "รอในฝั่งปลอดภัยของจุดที่บอสจะไป พอครั้งแรกลง วิ่งเข้าฝั่งที่เพิ่งโดน\n\n"
     "① มีเส้นจากบอสไปซ้ายหรือขวา และแขนข้างหนึ่งเรือง (ภาพนี้: แขนซ้าย)",
     "Leaping One-two Paw: the boss slides along its line (still facing the same way) doing One-two Paw (two half-room hits)\n"
     "Wait on the safe side of where it is going; when hit 1 lands, run into where it hit\n\n"
     "① A line runs from the boss to its left or right, and one arm glows (here: the left)",
     strict=False, pic=36, scene=S.ld1(),
     refs=[FR("leaping-one-two-paw", 450, "Leaping One-two Paw: เส้นจากบอสชี้ทางที่บอสจะเลื่อนไป แล้วฟาดครึ่งห้อง 2 ครั้ง",
              "Leaping One-two Paw: the boss's line shows where it will slide, then it hits two halves")])
step(P3, LD, "② เลื่อนไป ฟาดครึ่งแรก", "② It slides and hits the first half",
     "② บอสเลื่อนไปตามเส้น พร้อมฟาดครึ่งห้องฝั่งแขนที่เรือง",
     "② The boss slides along the line, hitting the half on the glowing arm's side",
     strict=False, pic=37, scene=S.ld2())
step(P3, LD, "③ ครึ่งที่ 2: วิ่งเข้าฝั่งที่เพิ่งโดน", "③ The second half: run into where it hit",
     "③ ต่อด้วยครึ่งห้องจากแขนอีกข้าง: วิ่งเข้าฝั่งที่เพิ่งโดน",
     "③ Then the half from the other arm: run into where the first hit",
     strict=False, pic=38, scene=S.ld3())
step(P3, LD, "④ Soulshade: ร่างแยกจำทางเลื่อน + ลำดับ", "④ Soulshade: a clone keeps the slide and the order",
     "④ Soulshade: ร่างแยกทางเหนือหรือใต้ต่อเส้นกับบอส\nร่างแยกจำทางที่บอสเลื่อน และลำดับซ้าย-ขวา ไว้ใช้ทีหลัง: จำให้ดี",
     "④ Soulshade: a clone to the north or south is tethered to the boss\nIt keeps which way the boss slid and the left-right order for later: remember them",
     strict=False, pic=39, scene=S.ld4())

LR = "Leaping Quadruple Crossing + Soulshade"
LR_SAYS = dict(LQ_SAYS)
step(P3, LR, "① บอสหันเข้ากลาง เส้นชี้ทางเลื่อน", "① The boss faces the middle; its line shows the leap",
     "ทำแบบเดียวกับ Quadruple Crossing ช่วงแรก แต่ยืนรูป + / X อิงทิศที่บอสหัน (ไม่ใช่ร่างแยก)\n"
     "ดูทิศบอส และจุดยืนของตัวเองไว้ก่อน\nจำไว้ว่าบอสเลื่อนไปทางไหน: ใช้ทีหลัง\n\n"
     "① บอสหันเข้ากลางสนาม เส้นจากบอสชี้ไปซ้ายหรือขวา",
     "Played as the first Quadruple Crossing, but the + and the X go by where the boss faces (not the clone)\n"
     "Check the boss's facing and your own spot beforehand\nRemember which way the boss moved: it matters later\n\n"
     "① The boss faces the middle of the arena, and its line points to its left or right",
     strict=False, pic=40, scene=S.lr1())
step(P3, LR, "② ครั้งที่ 1: Tank + Healer ยืนรูป +", "② Hit 1: tanks and healers in a +",
     "② บอสเลื่อนไปตามเส้น แล้วใช้ Quadruple Crossing\nTank + Healer ยืนรูป + ล่อ (อิงทิศที่บอสหัน)\nภาพนี้: บอสหันไปทางตะวันตก",
     "② The boss moves along its line and does Quadruple Crossing\nTanks + healers bait in a + (by the boss's facing)\nHere: the boss faces west",
     strict=True, pic=41, scene=S.lr2(), says=LR_SAYS, says_en=LQ_SAYS_EN)
step(P3, LR, "③ ครั้งที่ 2: DPS ยืนรูป +", "③ Hit 2: DPS in a +",
     "③ สลับกัน: DPS ยืนรูป + ล่อครั้งที่ 2\nTank + Healer ถอยไปรูป X",
     "③ Swap: DPS bait hit 2 in a +\nTanks + healers back away into an X",
     strict=True, pic=42, scene=S.lr3())
step(P3, LR, "④ ครั้งที่ 3–4: หลบในช่องทแยง", "④ Hits 3–4: wait in the diagonals",
     "④ ครั้งที่ 3–4: หลบในช่องทแยง (X)\nยืนคู่: MT·D3 / H2·D4 / H1·D1 / ST·D2",
     "④ Hits 3–4: wait in the diagonal (X) spots\nIn pairs: MT·D3 / H2·D4 / H1·D1 / ST·D2",
     strict=True, pic=43, scene=S.lr4())
step(P3, LR, "⑤ Soulshade: ร่างแยกจำทางเลื่อน + Quadruple Crossing", "⑤ Soulshade: a clone keeps the leap and Quadruple Crossing",
     "⑤ ร่างแยกทางเหนือหรือใต้ต่อเส้นกับบอส: จำทางที่บอสเลื่อน และ Quadruple Crossing\nตอนนี้มีร่างแยก 2 ตัว: ตัวหนึ่งจำ One-two Paw อีกตัวจำ Quadruple Crossing",
     "⑤ A clone to the north or south is tethered to the boss: it keeps the way the boss moved and Quadruple Crossing\n"
     "There are now 2 clones: one keeps One-two Paw, the other Quadruple Crossing",
     strict=False, pic=44, scene=S.lr5(),
     refs=[FR("soulshade-two", 508, "Soulshade: ร่างแยก 2 ตัว (เหนือ / ใต้) แต่ละตัวจำทางที่บอสเลื่อนและท่าคนละท่า",
              "Soulshade: two clones (north / south), each keeping a slide and a different move")])

TT = "Tempestuous Tear + One-two Paw"
step(P3, TT, "① ร่างแยกต่อเส้น: MT ลากบอสไปจุดที่ร่างแยกจะไป", "① A clone is tethered: MT takes the boss where the clone will go",
     "ร่างแยกที่จำ One-two Paw ต่อเส้นกับบอส: บอสใช้ Tempestuous Tear / ร่างแยกใช้ One-two Paw\n"
     "ร่างแยกเลื่อนไปทางเดียวกับ Leaping One-two Paw และฟาดซ้าย-ขวาลำดับเดียวกัน\n"
     "ตัวอย่าง: บอสเลื่อนไปขวา ฟาดซ้าย → ขวา: ร่างแยกก็เลื่อนไปขวา ฟาดซ้าย → ขวา\nซ้าย-ขวาของร่างแยก นับจากทิศที่ร่างแยกหัน\n\n"
     "Tempestuous Tear: line stack ที่ Healer 2 คน\nหน้าบอส: กลุ่ม MT / หลังบอส: กลุ่ม ST\n"
     "ลงพร้อม One-two Paw ครั้งที่ 1: ขยับจากแนวหน้า-หลังบอส ไปทางฝั่งปลอดภัยนิดหน่อย\n\n"
     "ท่านี้กับ Nailchipper สลับลำดับกันได้ (สุ่ม)\n\n① ร่างแยกต่อเส้นกับบอส: MT ลากบอสไปที่ Marker ตัวเลขที่ร่างแยกจะเลื่อนไป",
     "The clone that kept One-two Paw is tethered to the boss: the boss casts Tempestuous Tear / the clone One-two Paw\n"
     "The clone slides the same way as in Leaping One-two Paw and hits left and right in the same order\n"
     "E.g. the boss slid right hitting left → right: the clone also slides right and hits left → right\nThe clone's left and right go by the way it faces\n\n"
     "Tempestuous Tear: line stacks on the 2 healers\nBoss's front: MT group / its back: ST group\n"
     "It lands with One-two Paw's hit 1: shift a little off the front-back line towards the safe side\n\n"
     "This and Nailchipper come in either order (random)\n\n① A clone is tethered to the boss: MT takes the boss to the number waymark the clone will move to",
     strict=False, pic=45, scene=S.tt1(),
     says={"MT": "ลากบอสไปที่ Marker ตัวเลขที่ร่างแยกจะเลื่อนไป"}, says_en={"MT": "Take the boss to the number waymark the clone will move to"},
     refs=[FR("tempestuous-tear", 526, "Tempestuous Tear: line stack ที่ Healer 2 คน หน้าบอส กลุ่ม MT / หลังบอส กลุ่ม ST",
              "Tempestuous Tear: line stacks on the 2 healers; boss's front MT group / its back ST group")])
TT_SAYS = {k: "กลุ่ม MT: line stack หน้าบอส" for k in ("MT", "H1", "D1", "D3")} | {k: "กลุ่ม ST: line stack หลังบอส" for k in ("ST", "H2", "D2", "D4")}
TT_SAYS_EN = {k: "MT group: line stack at the boss's front" for k in ("MT", "H1", "D1", "D3")} | \
             {k: "ST group: line stack at the boss's back" for k in ("ST", "H2", "D2", "D4")}
step(P3, TT, "② ครั้งที่ 1 + Tempestuous Tear", "② Hit 1 + Tempestuous Tear",
     "② ร่างแยกเลื่อนไปแล้ว: One-two Paw ครั้งที่ 1 กับ Tempestuous Tear ลงพร้อมกัน\n"
     "แบ่งตามทิศที่บอสหัน: หน้าบอส กลุ่ม MT / หลังบอส กลุ่ม ST\nภาพนี้: บอสหันไปทางใต้",
     "② The clone has moved: One-two Paw's hit 1 and Tempestuous Tear land together\n"
     "Split by the boss's facing: its front the MT group / its back the ST group\nHere: the boss faces south",
     strict=True, pic=46, scene=S.tt2(), says=TT_SAYS, says_en=TT_SAYS_EN)
step(P3, TT, "③ ครั้งที่ 2: วิ่งเข้าฝั่งที่เพิ่งโดน", "③ Hit 2: run into where hit 1 went",
     "③ One-two Paw ครั้งที่ 2: วิ่งเข้าฝั่งที่เพิ่งโดน",
     "③ One-two Paw's hit 2: run into where hit 1 went",
     strict=True, pic=47, scene=S.tt3())

NC = "Nailchipper + Quadruple Crossing"
step(P3, NC, "① ร่างแยกต่อเส้น: MT ลากบอสไปจุดที่ร่างแยกจะไป", "① A clone is tethered: MT takes the boss where the clone will go",
     "ร่างแยกที่จำ Quadruple Crossing ต่อเส้นกับบอส: บอสใช้ Nailchipper / ร่างแยกใช้ Quadruple Crossing\n"
     "ร่างแยกเลื่อนไปทางเดียวกับที่บอสเลื่อนตอน Leaping Quadruple Crossing\n"
     "ตัวอย่าง: บอสเลื่อนไปซ้าย: ร่างแยกก็เลื่อนไปซ้าย แล้วใช้ Quadruple Crossing\n\n"
     "Nailchipper: marker บนหัว แล้วเป็น AoE วงกลมเล็ก\nTank + Healer 4 คน กับ DPS 4 คน โดนสลับกัน\n\n"
     "① ร่างแยกต่อเส้นกับบอส: MT ลากบอสไปที่ Marker ตัวเลขที่ร่างแยกจะเลื่อนไปไว้ก่อน",
     "The clone that kept Quadruple Crossing is tethered to the boss: the boss casts Nailchipper / the clone Quadruple Crossing\n"
     "The clone moves the way the boss moved in Leaping Quadruple Crossing\n"
     "E.g. the boss moved left: the clone moves left too, then does Quadruple Crossing\n\n"
     "Nailchipper: a marker over the head, then a small circle AoE\nThe 4 tanks + healers and the 4 DPS take it in turn\n\n"
     "① A clone is tethered to the boss: MT takes the boss to the number waymark the clone will move to, ahead of time",
     strict=False, pic=48, scene=S.nc1(),
     says={"MT": "ลากบอสไปที่ Marker ตัวเลขที่ร่างแยกจะเลื่อนไป"}, says_en={"MT": "Take the boss to the number waymark the clone will move to"},
     refs=[FR("nailchipper", 550, "Nailchipper: marker บนหัว แล้ว AoE วงเล็ก Tank+Healer กับ DPS สลับกันโดน",
              "Nailchipper: a marker over the head, then a small circle; tanks + healers and DPS take turns")])
step(P3, NC, "② คนไม่มี marker ล่อพัดครั้งที่ 1", "② The unmarked four bait hit 1",
     "② 4 คนที่ไม่มี marker ล่อพัดครั้งที่ 1 ของร่างแยก (ยืนรูป +)\nพัดครั้งที่ 1 กับ Nailchipper ครั้งที่ 1 ลงพร้อมกัน\n"
     "ภาพนี้: DPS มี marker ก่อน / Tank + Healer ล่อพัด",
     "② The 4 without markers bait the clone's hit 1 (in a +)\nHit 1 and the first Nailchipper land together\n"
     "Here: the DPS are marked first / tanks + healers bait",
     strict=True, pic=49, scene=S.nc2(),
     says={k: "ไม่มี marker: ยืนรูป + ล่อพัดครั้งที่ 1" for k in ("MT", "ST", "H1", "H2")} | {k: "มี marker: ยืนห่างออกมา AoE วงกลมลง" for k in ("D1", "D2", "D3", "D4")},
     says_en={k: "No marker: bait hit 1 in the +" for k in ("MT", "ST", "H1", "H2")} | {k: "Marked: stand away; the circle goes off" for k in ("D1", "D2", "D3", "D4")})
step(P3, NC, "③ คนที่มี marker ก่อน ล่อพัดครั้งที่ 2", "③ The first-marked four bait hit 2",
     "③ 4 คนที่มี marker ก่อน (ภาพนี้ DPS) ล่อพัดครั้งที่ 2 (ยืนรูป +)\nอีก 4 คนได้ marker ต่อ: ถอยออกไป",
     "③ The 4 marked first (here the DPS) bait hit 2 (in a +)\nThe other 4 get the markers now: they back away",
     strict=True, pic=50, scene=S.nc3())
step(P3, NC, "④ ครั้งที่ 3: หลบในช่อง X", "④ Hit 3: wait in the X",
     "④ พัดครั้งที่ 3 ลง: หลบในช่อง X",
     "④ Hit 3: wait in the X",
     strict=True, pic=51, scene=S.nc4())
step(P3, NC, "⑤ ครั้งที่ 4 + Nailchipper ครั้งที่ 2", "⑤ Hit 4 + the second Nailchipper",
     "⑤ พัดครั้งที่ 4 ลงพร้อม Nailchipper ครั้งที่ 2 ที่ 4 คนที่ได้ marker ทีหลัง\n\nจบ",
     "⑤ Hit 4 lands with the second Nailchipper on the 4 marked later\n\nDone",
     strict=True, pic=52, scene=S.nc5())

# ------------------------------------------------------------------ Mouser 2
M2 = "Mouser + Copycat + Overshadow / Splintering Nails"
step(P4, M2, "① Overshadow: 7 คนรวม line stack", "① Overshadow: line stack with seven",
     "Mouser เหมือนครั้งแรก\nCopycat รอบนี้: ท่าทุบ / ดีดลอยของร่างแยก มาพร้อมท่าของบอส 1 ท่า: Overshadow หรือ Splintering Nails\n"
     "ดูจากที่บอสร่าย\nตามรายการท่าของ game8: Overshadow มากับท่าทุบ / Splintering Nails มากับท่าดีดลอย\n\n"
     "Overshadow: line stack จากบอส: 7 คนที่ไม่ใช่เป้าของร่างแยกรวมกันรับ\n"
     "Splintering Nails: AoE รูปพัดที่ Tank 1 / DPS 1 / Healer 1: แยกยืนตามหน้าที่\n"
     "มองไปที่บอส: Tank 2 คนซ้าย / DPS 4 คนกลาง / Healer 2 คนขวา\n\n"
     "① Overshadow: 7 คนรวม line stack (ภาพนี้: ร่างแยกตี D4 ที่ช่องมุม)",
     "Mouser as the first time\nCopycat this time: the clone's slam / knock-up comes with one move of the boss: Overshadow or Splintering Nails\n"
     "Read it from the boss's cast\nBy game8's list of moves: Overshadow comes with the slam / Splintering Nails with the knock-up\n\n"
     "Overshadow: a line stack from the boss: the 7 the clone is not hitting take it together\n"
     "Splintering Nails: cones on 1 tank / 1 DPS / 1 healer: stand apart by role\n"
     "Looking at the boss: 2 tanks left / 4 DPS middle / 2 healers right\n\n"
     "① Overshadow: line stack with seven (here the clone hits D4 on a corner tile)",
     strict=False, pic=53, scene=S.m2_overshadow(),
     refs=[FR("overshadow", 631, "Overshadow: line stack จากบอส 7 คนที่ไม่ใช่เป้าของร่างแยกรับด้วยกัน",
              "Overshadow: a line stack from the boss; the 7 the clone isn't hitting take it together"),
           FR("splintering-nails", 660, "Splintering Nails: พัดที่ Tank / DPS / Healer มองบอส Tank ซ้าย / DPS กลาง / Healer ขวา",
              "Splintering Nails: cones on a tank, a DPS and a healer; facing the boss, tanks left / DPS middle / healers right")])
step(P4, M2, "② Splintering Nails: แยกตามหน้าที่", "② Splintering Nails: apart by role",
     "② Splintering Nails: แยกตามหน้าที่ Tank / DPS / Healer\nมองไปที่บอส: Tank ซ้าย / DPS กลาง / Healer ขวา\n(ภาพนี้: ร่างแยกตี D4 ที่ช่องมุมอีกฝั่ง)",
     "② Splintering Nails: stand apart by role, tanks / DPS / healers\nLooking at the boss: tanks left / DPS middle / healers right\n(here the clone hits D4 on the far corner tile)",
     strict=False, pic=54, scene=S.m2_splinter())
step(P4, M2, "③ Overshadow ตอนร่างแยกตีช่องกลาง", "③ Overshadow with the clone on a middle tile",
     "③ ถ้าร่างแยกตีคนที่ช่องกลาง: Overshadow ก็ 7 คนรวม line stack เหมือนเดิม",
     "③ When the clone hits someone on a middle tile: Overshadow is the same 7-player line stack",
     strict=False, pic=55, scene=S.m2_overshadow_mid())
step(P4, M2, "④ Splintering Nails ตอนร่างแยกตีช่องกลาง", "④ Splintering Nails with the clone on a middle tile",
     "④ ถ้าร่างแยกตีคนที่ช่องกลาง: Splintering Nails ที่ปลอดภัยแคบลง ระวัง",
     "④ When the clone hits someone on a middle tile: Splintering Nails leaves less safe room: careful",
     strict=False, pic=56, scene=S.m2_splinter_mid())

# ------------------------------------------------------------------ Raining Cats
RCM = "Raining Cats"
step(P5, RCM, "① Tank รับเส้น 2 เส้น", "① Tanks take the two tethers",
     "Raining Cats: เส้น 2 เส้นจากบอส: AoE รูปพัดที่คนติดเส้น\nและ stack ที่คนใกล้บอสที่สุด กับคนไกลบอสที่สุด\nมา 4 ครั้งติดกัน\n\n"
     "แผนของ game8 (วิธีของ Golden Takeshi และ Inumaru): Tank ใช้ invuln\n\n"
     "① Tank รับเส้น ยืนทางเหนือ ไม่เหยียบวงเป้าของบอส:\nMT ตะวันตกเฉียงเหนือ / ST ตะวันออกเฉียงเหนือ\n"
     "H1 D1 D2: ในวงเป้าของบอส ทางใต้ (stack คนใกล้สุด)\nH2 D3 D4: ขอบสนามทางใต้ (stack คนไกลสุด)",
     "Raining Cats: two tethers from the boss: a cone on each tethered player\nand stacks on the player nearest the boss and the one farthest from it\n4 times in a row\n\n"
     "game8's plan (Golden Takeshi's and Inumaru's way): the tanks use invulns\n\n"
     "① The tanks take the tethers, north, not stepping into the boss's target circle:\nMT north-west / ST north-east\n"
     "H1 D1 D2: inside the boss's target circle, south (the nearest stack)\nH2 D3 D4: the south edge (the farthest stack)",
     strict=True, pic=57, scene=S.rc1(),
     says={"MT": "รับเส้น ตะวันตกเฉียงเหนือ", "ST": "รับเส้น ตะวันออกเฉียงเหนือ"} | {k: "ในวงเป้าของบอส ทางใต้ (stack คนใกล้สุด)" for k in ("H1", "D1", "D2")}
     | {k: "ขอบสนามทางใต้ (stack คนไกลสุด)" for k in ("H2", "D3", "D4")},
     says_en={"MT": "Take a tether, north-west", "ST": "Take a tether, north-east"} | {k: "Inside the boss's target circle, south (nearest stack)" for k in ("H1", "D1", "D2")}
     | {k: "South edge (farthest stack)" for k in ("H2", "D3", "D4")},
     refs=[FR("raining-cats", 730, "Raining Cats: เส้น 2 เส้นจากบอส Tank รับ พัดที่คนติดเส้น + stack ที่คนใกล้สุด / ไกลสุด",
              "Raining Cats: two tethers from the boss for the tanks; cones on them + stacks on the nearest / farthest")])
step(P5, RCM, "② พัด + stack 4 ครั้ง: Tank ใช้ invuln", "② Cones + stacks 4 times: tanks invuln",
     "② พัดที่ Tank ที่ติดเส้น / stack 3 คน 2 กลุ่ม มา 4 ครั้งติดกัน\nTank: รับครั้งที่ 1 แล้วใช้ invuln รับครั้งที่ 2 และ 3",
     "② Cones on the tethered tanks / two 3-player stacks, 4 times in a row\nTanks: take hit 1, then invuln hits 2 and 3",
     strict=True, pic=58, scene=S.rc2(),
     says={"MT": "รับครั้งที่ 1 แล้วใช้ invuln รับครั้งที่ 2–3", "ST": "รับครั้งที่ 1 แล้วใช้ invuln รับครั้งที่ 2–3"},
     says_en={"MT": "Take hit 1, then invuln hits 2–3", "ST": "Take hit 1, then invuln hits 2–3"})
step(P5, RCM, "③ ครั้งที่ 4: MT ↔ D1 / ST ↔ D2", "③ Hit 4: MT ↔ D1 / ST ↔ D2",
     "③ invuln หมดก่อนครั้งที่ 4: จบครั้งที่ 3 แล้วส่งเส้นให้ Melee\nMT ↔ D1 / ST ↔ D2 สลับที่กันรับครั้งที่ 4\n\n"
     "game8 เคลียร์ได้ตอนจบ Raining Cats: หน้า game8 ยังไม่มีท่าหลังจากนี้",
     "③ The invulns end before hit 4: after hit 3, hand the tethers to the melee\nMT ↔ D1 / ST ↔ D2 swap places for hit 4\n\n"
     "game8 cleared at the end of Raining Cats: its page has nothing after this",
     strict=True, pic=59, scene=S.rc4(),
     says={"D1": "ครั้งที่ 4: รับเส้นแทน MT (ตะวันตกเฉียงเหนือ)", "D2": "ครั้งที่ 4: รับเส้นแทน ST (ตะวันออกเฉียงเหนือ)",
           "MT": "ครั้งที่ 4: เข้าวงเป้าบอสทางใต้แทน D1", "ST": "ครั้งที่ 4: เข้าวงเป้าบอสทางใต้แทน D2"},
     says_en={"D1": "Hit 4: take MT's tether (north-west)", "D2": "Hit 4: take ST's tether (north-east)",
              "MT": "Hit 4: into the boss's target circle, south, in D1's place", "ST": "Hit 4: into the boss's target circle, south, in D2's place"})

# ------------------------------------------------------------------ guide
NOTE = ("แผนตาม game8: macro ตามวิดีโอของ Inumaru\nQuadruple Crossing ยืนรูป + ประจำที่\nRaining Cats ใช้ invuln ของ Tank (วิธีของ Golden Takeshi)\n"
        "Marker: ABCD บอกทิศ / 1234 ดูทางเลื่อนของร่างแยก (ดูขั้นแรก)\n\n"
        "spread พื้นฐาน (อิงบอส):\nแถวหน้า: D3 / MT / D4\nกลาง: H1 / H2\nแถวหลัง: D1 / ST / D2\n\n"
        "คู่ล่อพัด (อิงบอส): MT·D3 หน้า / H1·D1 ซ้าย / H2·D4 ขวา / ST·D2 หลัง\n"
        "Quadruple Crossing: Tank + Healer ล่อก่อน > DPS\nstack คู่: แต่ละคู่ขยับทวนเข็มจากจุดล่อพัด\n\n"
        "กลุ่ม 4:4 (stack 4:4 และ Shockwave)\nกลุ่ม MT: MT H1 D1 D3 (เหนือ / ตะวันตก)\nกลุ่ม ST: ST H2 D2 D4 (ใต้ / ตะวันออก)\n\n"
        "Splintering Nails (มองบอส): Tank ซ้าย / DPS กลาง / Healer ขวา\n\n"
        "Raining Cats:\nตะวันตกเฉียงเหนือ: MT > MT (invuln) > MT (invuln) > D1\nตะวันออกเฉียงเหนือ: ST > ST (invuln) > ST (invuln) > D2\n"
        "ใต้ ในวงเป้าบอส: H1 D1 D2\nใต้ ขอบสนาม: H2 D3 D4")
NOTE_EN = ("Plan follows game8: the macro is from Inumaru's video\nQuadruple Crossing with a fixed +\nRaining Cats with the tanks' invulns (Golden Takeshi's way)\n"
           "Waymarks: ABCD give the directions / 1234 show where the clones move (see the first step)\n\n"
           "Basic spread (by the boss):\nFront row: D3 / MT / D4\nMiddle: H1 / H2\nBack row: D1 / ST / D2\n\n"
           "Cone-bait pairs (by the boss): MT·D3 front / H1·D1 left / H2·D4 right / ST·D2 back\n"
           "Quadruple Crossing: tanks + healers bait first > DPS\nPair stacks: each pair moves anticlockwise from its bait spot\n\n"
           "4:4 groups (4:4 stacks and Shockwave)\nMT group: MT H1 D1 D3 (north / west)\nST group: ST H2 D2 D4 (south / east)\n\n"
           "Splintering Nails (facing the boss): tanks left / DPS middle / healers right\n\n"
           "Raining Cats:\nNorth-west: MT > MT (invuln) > MT (invuln) > D1\nNorth-east: ST > ST (invuln) > ST (invuln) > D2\n"
           "South, inside the target circle: H1 D1 D2\nSouth edge: H2 D3 D4")

ACC = [("Earring", "055000/055536", 43158), ("Choker", "055000/055088", 43163), ("Bangle", "055000/055887", 43168), ("Ring", "054000/054738", 43173)]
KINDS = ["Fending", "Slaying", "Aiming", "Healing", "Casting"]
pieces = [{"name": f"Dark Horse Champion's {a} of {k}", "job": k, "icon_src": ICON(f"ui/icon/{p}_hr1.tex")} for a, p, _ in ACC for k in KINDS]
COFFERS = [("Earring", "026564"), ("Necklace", "026565"), ("Bracelet", "026566"), ("Ring", "026567")]
HHIHWI = {"map": {"map": "x6t1/00", "size": 180, "x": 8.7, "y": 13.4, "label": "Hhihwi"},
          "say": "จุดแลก: Hhihwi ใน Solution Nine (X: 8.7 Y: 13.4)", "say_en": "Where to exchange: Hhihwi in Solution Nine (X: 8.7 Y: 13.4)"}
rewards = [
    {"kind": "token", "name": "AAC Illustrated: LHW Edition I", "icon_src": ICON("ui/icon/026000/026457_hr1.tex"),
     "say": "ได้ 1 เล่มเมื่อเคลียร์ (การันตี)\n\nแลกที่ Hhihwi (Arcadion Relic Exchange) ใน Solution Nine (X: 8.7 Y: 13.4)\n"
            "เครื่องประดับ Dark Horse Champion's IL730: 3 เล่ม ต่อ 1 ชิ้น\nAAC Illustrated: LHW Edition IV 1 เล่ม แลกเป็นเล่มนี้ได้ 1 เล่ม",
     "say_en": "Every clear gives 1 (guaranteed)\n\nExchange them with Hhihwi (Arcadion Relic Exchange) in Solution Nine (X: 8.7 Y: 13.4)\n"
               "Dark Horse Champion's IL730 accessory: 3 per piece\nOne AAC Illustrated: LHW Edition IV can be traded for one of these",
     "pics": [HHIHWI]},
    {"kind": "accessory", "name": "Dark Horse Champion's accessory coffers", "ilvl": 730, "icon_src": ICON("ui/icon/026000/026564_hr1.tex"),
     "say": "หีบสมบัติหลังเคลียร์มี Coffer อย่างละ 1 ใบ: Earring / Necklace / Bracelet / Ring\n"
            "เปิดแล้วได้เครื่องประดับ IL730 ตามอาชีพที่ใส่อยู่ตอนเปิด (เปิดในดันเจี้ยนไม่ได้)",
     "say_en": "The treasure coffer holds one of each: Earring / Necklace / Bracelet / Ring coffer\n"
               "Opening one gives the IL730 accessory for the job you are on at the time (they can't be opened inside duties)",
     "pieces": [{"name": f"Dark Horse Champion's {n} Coffer (IL 730)", "job": n, "icon_src": ICON(f"ui/icon/026000/{i}_hr1.tex")} for n, i in COFFERS]},
    {"kind": "accessory", "name": "Dark Horse Champion's accessories", "ilvl": 730, "icon_src": ICON("ui/icon/054000/054738_hr1.tex"),
     "say": "แลกด้วย AAC Illustrated: LHW Edition I 3 เล่ม ต่อ 1 ชิ้น หรือได้จาก Coffer ด้านบน\n"
            "Fending: PLD WAR DRK GNB\nSlaying: MNK DRG SAM RPR BST\nAiming: BRD NIN MCH DNC VPR\nHealing: WHM SCH AST SGE\nCasting: BLM SMN RDM PCT\nแตะไอคอนเพื่อดูชื่อ",
     "say_en": "3 AAC Illustrated: LHW Edition I per piece, or from the coffers above\n"
               "Fending: PLD WAR DRK GNB\nSlaying: MNK DRG SAM RPR BST\nAiming: BRD NIN MCH DNC VPR\nHealing: WHM SCH AST SGE\nCasting: BLM SMN RDM PCT\nTap an icon for its name",
     "pieces": pieces},
]

guide = {
    "slug": "m1s", "short": "M1S", "sort": 1,
    "name": "Black Cat · AAC Light-heavyweight M1 (Savage)",
    "category": "savage", "expansion": "Dawntrail", "patch": "7.05",
    "source_name": "game8", "source_url": "https://game8.jp/ff14/630292",
    "content_key": "leg:986",
    "note": NOTE, "en": {"note": NOTE_EN},
    "req": {"level": 100, "ilvl": 700, "party": 8, "minutes": 90,
            "unlock": "ปลดล็อก AAC Light-heavyweight (normal) ก่อน: เควสต์ A New Challenger Appears จาก stylish stranger ใน Solution Nine (X: 19.1 Y: 18.8)\n"
                      "เคลียร์ AAC Light-heavyweight (normal) ให้ครบ: เควสต์สุดท้าย The Neoteric Witch\n"
                      "แล้วคุยกับ Gabbro ที่ Solution Nine — Recreation Zone (X: 22.3 Y: 17.1) ใกล้ aethernet True Vue\n"
                      "Savage ของ Arcadion ทุกรุ่นปลดล็อกที่ NPC คนนี้",
            "unlock_en": "Unlock AAC Light-heavyweight (normal) first: the quest A New Challenger Appears from the stylish stranger in Solution Nine (X: 19.1 Y: 18.8)\n"
                         "Finish AAC Light-heavyweight (normal): the last quest is The Neoteric Witch\n"
                         "then talk to Gabbro in Solution Nine — Recreation Zone (X: 22.3 Y: 17.1), near the True Vue aethernet shard\n"
                         "Every Arcadion Savage tier is unlocked from this NPC",
            "unlock_pics": [{"map": {"map": "x6t1/00", "size": 180, "x": 19.1, "y": 18.8, "label": "stylish stranger"},
                             "say": "Solution Nine (X: 19.1 Y: 18.8) — stylish stranger", "say_en": "Solution Nine (X: 19.1 Y: 18.8) — stylish stranger"},
                            {"map": {"map": "x6t1/00", "size": 180, "x": 22.3, "y": 17.1, "label": "Gabbro"},
                             "say": "Solution Nine (X: 22.3 Y: 17.1) — Gabbro", "say_en": "Solution Nine (X: 22.3 Y: 17.1) — Gabbro"}]},
    "macro_en": MACRO_EN, "macro_ja": MACRO_JA,
    "xref_name": "xivjpraids.com", "xref_url": "https://xivjpraids.com/7.0_dawntrail/savage_raids/m1s/",
}

defaults = {"frame": [1, 1], "bg": "#5b5c60", "arena": dict(S.ARENA), "waymarks": dict(S.WAYMARKS),
            "iconSize": 5.4, "markSize": 5.0, "bossSize": 7.5, "ring": 5.0}

data = {"guide": guide, "defaults": defaults, "steps": steps, "rewards": rewards}
json.dump(data, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("steps", len(steps), "scenes", sum(1 for s in steps if s["scene"]), "refs", sum(len(s.get("refs", [])) for s in steps))
