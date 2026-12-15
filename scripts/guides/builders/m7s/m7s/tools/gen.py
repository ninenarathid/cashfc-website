"""Builds scripts/guides/data/m7s.json (M7S, Brute Abombinator: game8's plan, Nukemaru's video for the footage).
usage (from the worktree root): python -I scripts/guides/builders/m7s/m7s/tools/gen.py"""
import sys, json, os, re, html
sys.stdout.reconfigure(encoding="utf-8")
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import scenes as S

WORK = r"scripts/guides/.work/m7s"
OUT = r"scripts/guides/data/m7s.json"
FRAMES = r"scripts/guides/data/frames/m7s"
URLS = [l.strip() for l in open(WORK + "/imgs.txt", encoding="utf-8") if l.strip()]
G8 = lambda k: URLS[k - 1]          # game8 picture k = dl/img/kk
ICON = lambda p: f"https://v2.xivapi.com/api/asset?path={p}&format=png"
NUKE = "EvPn0UHMevk"                # Nukemaru: M7S guide with the Sari strat (game8 links it)
MISSING = []


def F(name, t, say, say_en):
    """A footage picture from Nukemaru's video (left out, and listed, while its file is not made yet)."""
    if not os.path.exists(f"{FRAMES}/{name}.webp"):
        MISSING.append(name)
        return None
    return (f"frames/m7s/{name}.webp", say, say_en, "Nukemaru", f"https://youtu.be/{NUKE}?t={t}")


# xivjpraids' macro blocks (English, Japanese, then the waymark preset)
_x = open(WORK + "/dl/xjr-m7s.html", encoding="utf-8").read()
PRES = [html.unescape(re.sub(r"<[^>]+>", "", p)) for p in re.findall(r"<pre[^>]*>(.*?)</pre>", _x, re.S)]
MACRO_EN, MACRO_JA = PRES[0].rstrip("\n"), PRES[1].rstrip("\n")
MACRO_EN = MACRO_EN.replace("ー", "─").replace("：", ":")  # no kana where readers see English

steps = []


def step(phase, mech, name, name_en, note, note_en, strict=False, pic=None, scene=None, says=None, says_en=None, refs=None,
         mech_en=None, plan=None):
    refs = [r for r in (refs or []) if r]
    s = {"phase": phase[0], "mech": mech, "name": name, "note": note, "strict": strict}
    if plan:
        s["plan"] = plan[0]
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
    if plan:
        en["plan"] = plan[1]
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
P1 = ("ช่วงแรก", "Phase 1")
P2 = ("ช่วงกลาง", "Phase 2")
P3 = ("ช่วงหลัง", "Phase 3")
SARI = ("แบบ Sari", "Sari")
ISHIA = ("แบบ Ishia", "Ishia")

# ------------------------------------------------------------------ setup
step(P0, "Waymarks", "Marker ลานที่ 2: B D", "Waymarks on the second arena: B D",
     "game8 ไม่ได้วาง marker ไว้\nใช้ preset \"M7S (Sari)\" ของ xivjpraids\n\n"
     "ลานที่ 2 (สี่เหลี่ยมผืนผ้า) มีแค่ B กับ D\nB กับ D: จุดทิ้งครั้งที่ 2 และ 4 ของ T/H ใน Demolition Deathmatch (แบบ Sari)\n"
     "ภาพนี้วางผนังฝั่งบอสไว้ด้านบนตามภาพของ game8\n\nลานแรกไม่ใช้ marker",
     "game8 places no waymarks\nThis uses xivjpraids' preset \"M7S (Sari)\"\n\n"
     "The second arena (the rectangle) has only B and D\nB and D: the tanks' and healers' 2nd and 4th drops in Demolition Deathmatch (Sari)\n"
     "The picture puts the boss's wall at the top, as game8 does\n\nThe first arena has none",
     strict=False, scene=S.waymarks(2))
step(P0, "Waymarks", "Marker ลานที่ 3: A C 1 2 3 4", "Waymarks on the third arena: A C 1 2 3 4",
     "ลานที่ 3 (ใต้ดิน): A C 1 2 3 4\nทุกอันห่างกลางลาน 10 yalm\n\n"
     "A C: เอาไว้ดูทิศ\n1 2 3 4: ใช้กับ Strange Seeds ครั้งแรก (อิงทิศเหนือของลาน)\n\n"
     "ลานที่ 3 วาง marker เองได้หลังเคลียร์แล้วเท่านั้น (xivjpraids)",
     "The third arena (underground): A C 1 2 3 4\nAll of them 10 yalms from the middle\n\n"
     "A C: for directions\n1 2 3 4: for the first Strange Seeds (north of the arena)\n\n"
     "Markers on the third arena can only be placed by hand once the fight is cleared (xivjpraids)",
     strict=False, scene=S.waymarks(3))

# ------------------------------------------------------------------ phase 1
step(P1, "Brutal Impact", "raid-wide หลายครั้ง", "A multi-hit raid-wide",
     "Brutal Impact: raid-wide กายภาพ (physical) ตีหลายครั้งติดกัน\nครั้งแรก 6 ครั้ง ใช้ครั้งต่อไปเพิ่มขึ้นจนถึง 8 ครั้ง\n"
     "ใช้ mitigate\nMelee ใช้ Feint ทุกครั้ง (ใช้ซ้ำอีกในช่วงหลัง)",
     "Brutal Impact: a physical raid-wide, several hits in a row\n6 hits the first time, more each time up to 8\n"
     "Use mitigation\nMelee: Feint every time (it comes back in phase 3)",
     strict=False)

SR = "Stoneringer + Smash Here / There"
SR_NOTE = ("Stoneringer: บอสถืออาวุธ 1 อย่าง แล้วทำท่าตามอาวุธ\nBlade (ดาบ): donut รอบบอส: เข้าชิดบอส\nClub (กระบอง): วงกลมรอบบอส: ออกห่าง\n\n"
           "หลบแล้วตามด้วย Smash ทันที (Tank buster แบ่ง 2 Tank)\nSmash There: ลงคนที่ไกลบอสที่สุด 2 คน\nSmash Here: ลงคนที่ใกล้บอสที่สุด 2 คน\n\n")
SR_NOTE_EN = ("Stoneringer: the boss takes up one weapon and attacks by it\nBlade: a donut around him: get in close\nClub: a circle around him: get out\n\n"
              "Straight after the dodge comes Smash (a tank buster shared by the two tanks)\nSmash There: hits the two farthest from the boss\nSmash Here: hits the two nearest\n\n")
step(P1, SR, "Blade: เข้าชิดบอส", "Blade: get in close",
     SR_NOTE + "ภาพนี้: Blade: ทุกคนเข้าในวงเป้าบอส",
     SR_NOTE_EN + "Here: the blade: everyone inside the boss's target ring",
     strict=["MT", "ST"], pic=1, scene=S.g01())
step(P1, SR, "Club: ออกห่างบอส", "Club: get out",
     "Club: วงกลมใหญ่รอบบอส: ทุกคนออกนอกวง",
     "Club: a big circle around the boss: everyone out of it",
     strict=["MT", "ST"], pic=4, scene=S.g04(),
     refs=[F("stoneringer", 68, "Stoneringer: บอสถือ Club = วงกลมรอบตัวบอส: ออกห่าง", "Stoneringer: the club means a circle around the boss: get out")])
step(P1, SR, "Smash There: Tank ออกไกล", "Smash There: tanks go far",
     "Smash There: Tank 2 คนออกไปไกลบอส ยืนชิดกันรับร่วมกัน\nHealer + DPS: เข้าในวงเป้าบอส อย่าออกไกลกว่า Tank",
     "Smash There: both tanks go far from the boss and stand together to share it\nHealers + DPS: inside the boss's target ring, never farther than the tanks",
     strict=["MT", "ST"], pic=2, scene=S.g02())
step(P1, SR, "Smash Here: Tank เข้าใกล้", "Smash Here: tanks stay close",
     "Smash Here: Tank 2 คนยืนในวงเป้าบอส ชิดกันรับร่วมกัน\nHealer + DPS: ออกห่างบอส อย่าเข้าใกล้กว่า Tank\n\n"
     "ท่านี้ในช่วงแรก: Tank ใช้ invuln ได้\nเก็บ invuln ไว้ช่วงหลัง: Slaminator ต้องใช้ invuln",
     "Smash Here: both tanks stand inside the target ring, together, to share it\nHealers + DPS: away from the boss, never nearer than the tanks\n\n"
     "In phase 1 the tanks may take these with invulns\nKeep invulns ready for phase 3: Slaminator needs them",
     strict=["MT", "ST"], pic=3, scene=S.g03(),
     refs=[F("smash-here", 92, "Smash Here: Tank 2 คนเข้าชิดบอส คนอื่นออกห่าง", "Smash Here: both tanks at the boss, everyone else away")])

SS = "Spore Sac + Sinister Seeds"
step(P1, SS, "① เมล็ดตก 4 จุด", "① Four seeds land",
     "Spore Sac: วงกลมตก 4 จุดพร้อมเมล็ด\nหลบวงกลม (วงส้ม)",
     "Spore Sac: four circles land, each with a seed\nDodge the circles (orange)",
     strict=False, pic=7, scene=S.g07(),
     refs=[F("spore-sac", 201, "Spore Sac: เมล็ดตก 4 จุด แล้วรากงอกเป็นวงกลมรอบ ๆ", "Spore Sac: four seeds land, then roots grow circles around them")])
step(P1, SS, "② รากงอก: หา safe", "② Roots grow: find the safe spots",
     "เมล็ดงอกรากเป็นวงกลมเพิ่ม\nsafe เสมอ: มุมลาน 2 มุม + กลางลาน 2 จุด\nดูว่ารากงอกไปทางไหน แล้วไปที่ safe ของตัวเอง",
     "The seeds grow roots: more circles\nAlways safe: two corners + two spots in the middle\nWatch where the roots grow, then go to your safe spot",
     strict=False, pic=8, scene=S.g08())

SS_GATHER = says({"MT": ("กลาง ฝั่งใต้ (กลุ่ม Melee)", "Middle, south side (melee group)"),
                  "ST": ("กลาง ฝั่งใต้ (กลุ่ม Melee)", "Middle, south side (melee group)"),
                  "D1": ("กลาง ฝั่งใต้ (กลุ่ม Melee)", "Middle, south side (melee group)"),
                  "D2": ("กลาง ฝั่งใต้ (กลุ่ม Melee)", "Middle, south side (melee group)"),
                  "D3": ("มุมเหนือที่ safe", "The safe north corner"), "D4": ("มุมเหนือที่ safe", "The safe north corner"),
                  "H1": ("มุมใต้ที่ safe", "The safe south corner"), "H2": ("มุมใต้ที่ safe", "The safe south corner")})
step(P1, SS, "③ แยกกลุ่ม รอ marker", "③ Split up, wait for the markers",
     "Sinister Seeds: 4 คนติด marker (เมล็ดบนหัว) อีก 4 คนโดนวงไล่ (AoE ตามตัว)\nกลุ่ม Melee (MT ST D1 D2): safe กลางลาน ฝั่งใต้\n"
     "กลุ่ม Range (D3 D4 H1 H2): มุมที่ safe\nD3 D4 มุมเหนือ / H1 H2 มุมใต้\n\nภาพนี้: Range โดนวงไล่ Melee ติด marker",
     "Sinister Seeds: four get a marker (a seed over the head), the other four get chasing circles\nMelee group (MT ST D1 D2): the middle safe spot, south side\n"
     "Ranged group (D3 D4 H1 H2): the safe corners\nD3 D4 the north one / H1 H2 the south one\n\nHere: circles on the ranged, markers on the melee",
     strict=True, pic=9, scene=S.g09(), says=SS_GATHER[0], says_en=SS_GATHER[1],
     refs=[F("sinister-seeds", 265, "Sinister Seeds: 4 คนติด marker (สีชมพู) อีก 4 คนโดนวงไล่", "Sinister Seeds: four get markers (pink), the other four get chasing circles")])
SS_DROP = says({"MT": ("ทิ้ง marker มุมลายพื้นตะวันตกเฉียงเหนือ", "Drop the marker at the floor pattern's north-west corner"),
                "ST": ("ทิ้ง marker มุมลายพื้นตะวันออกเฉียงเหนือ", "Drop the marker at the floor pattern's north-east corner"),
                "D1": ("ทิ้ง marker มุมลายพื้นตะวันตกเฉียงใต้", "Drop the marker at the floor pattern's south-west corner"),
                "D2": ("ทิ้ง marker มุมลายพื้นตะวันออกเฉียงใต้", "Drop the marker at the floor pattern's south-east corner"),
                "D3": ("วงไล่ 4 ลูก: เหนือ เป็นรูปตัว L จบกลางลาน", "Four circles in an L along the north edge, ending in the middle"),
                "D4": ("วงไล่ 4 ลูก: เหนือ เป็นรูปตัว L จบกลางลาน", "Four circles in an L along the north edge, ending in the middle"),
                "H1": ("วงไล่ 4 ลูก: ใต้ เป็นรูปตัว L จบกลางลาน", "Four circles in an L along the south edge, ending in the middle"),
                "H2": ("วงไล่ 4 ลูก: ใต้ เป็นรูปตัว L จบกลางลาน", "Four circles in an L along the south edge, ending in the middle")})
step(P1, SS, "④ ทิ้ง marker และวงไล่", "④ Drop the markers and the circles",
     "Range (วงไล่): ทิ้งซ้อนกันเป็นรูปตัว L 4 ลูก\nเริ่มที่มุม เดินตามขอบลาน แล้วจบที่กลางลาน\nทิ้งให้ชิดขอบลานที่สุด\n\n"
     "Melee (marker): ทิ้งที่มุมของลายพื้น (ลายสีทอง) ตามที่ macro กำหนด\nMT ตะวันตกเฉียงเหนือ / ST ตะวันออกเฉียงเหนือ\nD1 ตะวันตกเฉียงใต้ / D2 ตะวันออกเฉียงใต้",
     "Ranged (circles): drop four, overlapping, in an L\nStart at the corner, walk along the edge, finish in the middle\nKeep them as near the edge as you can\n\n"
     "Melee (markers): drop them at the corners of the floor pattern (the gold lines), as the macro says\nMT north-west / ST north-east\nD1 south-west / D2 south-east",
     strict=True, pic=10, scene=S.g10(), says=SS_DROP[0], says_en=SS_DROP[1])
SS_STACK = says({**same("stack ฝั่งตะวันตก (กลุ่ม MT)", "Stack west (MT's group)", ["MT", "D3", "H1", "D1"]),
                 **same("stack ฝั่งตะวันออก (กลุ่ม ST)", "Stack east (ST's group)", ["ST", "D4", "H2", "D2"])})
step(P1, SS, "⑤ stack 4:4 กลางลาน", "⑤ 4:4 stacks in the middle",
     "marker ที่ทิ้งยิงเส้นตรง 8 ทาง (Tendrils of Terror) จากจุดที่ทิ้ง\nแล้ว stack 4:4 ทันที ในช่อง safe กลางลาน\n"
     "กลุ่ม MT (MT D3 H1 D1): ตะวันตก\nกลุ่ม ST (ST D4 H2 D2): ตะวันออก",
     "The dropped markers fire lines eight ways (Tendrils of Terror) from where they lie\nRight after, 4:4 stacks in the safe gap in the middle\n"
     "MT's group (MT D3 H1 D1): west\nST's group (ST D4 H2 D2): east",
     strict=True, pic=11, scene=S.g11(), says=SS_STACK[0], says_en=SS_STACK[1])
step(P1, SS, "⑥ รวม add ไว้ตะวันตก", "⑥ Gather the adds west",
     "add 4 ตัว (blooming abomination) เกิดที่ 4 ทิศ\nMT ดึง add ฝั่งตะวันตก / ST ดึงฝั่งตะวันออก แล้วพามารวมฝั่งตะวันตก\n"
     "ST ดึง add ฝั่งตะวันออกก่อนเดินมา\n\nวงไล่ที่ Range ทิ้งไว้ขยายใหญ่แล้วลงอีกรอบ\nST กับกลุ่มที่เดินมาจากตะวันออก: ระวังวง",
     "Four adds (blooming abomination) appear at the four sides\nMT takes the west ones, ST the east ones and brings them west\n"
     "ST picks up the east adds before moving\n\nThe circles the ranged dropped grow and go off again\nST and the group coming from the east: mind the circles",
     strict=False, pic=12, scene=S.g12(),
     refs=[F("adds", 457, "add 4 ตัว: MT ดึงฝั่งตะวันตก ST ดึงฝั่งตะวันออก แล้วพามารวมตะวันตก", "Four adds: MT takes the west ones, ST the east ones and brings them west")])
step(P1, SS, "⑦ หยุดร่ายของ add", "⑦ Stop the adds' casts",
     "add ร่าย 2 แบบ อย่างละ 2 ตัว:\nWinding Wildwinds: donut\nCrossing Crosswinds: กากบาท\nใช้ interrupt หยุดได้ ฆ่าให้ทันก่อน Hurricane Force\n\n"
     "Tank 2 คนหยุด Winding Wildwinds ก่อน:\nMT ไล่จากบนรายชื่อศัตรู (enmity list) / ST ไล่จากล่าง\n"
     "ถ้าหยุดซ้ำตัวเดียวกัน: Range หยุด Winding Wildwinds ที่เหลือ\nหยุดครบ 2 ตัวแล้ว: Range หยุด Crossing Crosswinds อีก 1 ตัว\nยืนในช่อง safe ที่เหลือ",
     "The adds cast two things, two adds each:\nWinding Wildwinds: a donut\nCrossing Crosswinds: a cross\nInterrupts stop them; kill the adds before Hurricane Force\n\n"
     "The two tanks stop the Winding Wildwinds first:\nMT from the top of the enmity list / ST from the bottom\n"
     "If both hit the same one, a ranged stops the other Winding Wildwinds\nOnce both are stopped, a ranged stops one Crossing Crosswinds too\nStand in the safe gap that is left",
     strict=False, pic=13, scene=S.g13(),
     refs=[F("adds-casts", 529, "add ร่าย donut / กากบาท: MT หยุดจากบนรายชื่อ ST จากล่าง", "The adds cast donuts and crosses: MT stops from the top of the list, ST from the bottom")])
step(P1, SS, "⑧ Quarry Swamp: ซ่อนหลังซาก add", "⑧ Quarry Swamp: hide behind the dead adds",
     "Quarry Swamp: บอสทำให้ทั้งลานเป็นหิน (Petrification)\nยืนหลังซาก add ที่ตายแล้ว (บังจากบอส) ก่อนร่ายจบ",
     "Quarry Swamp: the boss petrifies the whole arena\nStand behind a dead add (hidden from the boss) before the cast ends",
     strict=False, pic=14, scene=S.g14(),
     refs=[F("quarry-swamp", 547, "Quarry Swamp: ยืนหลังซาก add (มองจากบอส)", "Quarry Swamp: stand behind a dead add, as seen from the boss")])
step(P1, SS, "อีกแบบ ②: รากงอกอีกฝั่ง", "The other pattern ②: the roots the other way",
     "อีกแบบ: Melee โดนวงไล่ / Range ติด marker\nดูรากที่งอกเพื่อหา safe\nMelee ยังรวมกลางลานฝั่งใต้ Range ยังไปมุมของตัวเอง",
     "The other pattern: circles on the melee / markers on the ranged\nRead the roots to find the safe spots\nMelee still gather in the middle, south side; ranged still go to their corners",
     strict=False, pic=15, scene=S.g15())
SS_B3 = says({**same("กลาง ฝั่งใต้ (กลุ่ม Melee)", "Middle, south side (melee group)", ["MT", "ST", "D1", "D2"]),
              "D3": ("มุมเหนือที่ safe", "The safe north corner"), "D4": ("มุมเหนือที่ safe", "The safe north corner"),
              "H1": ("มุมใต้ที่ safe", "The safe south corner"), "H2": ("มุมใต้ที่ safe", "The safe south corner")})
step(P1, SS, "อีกแบบ ③: Range ติด marker", "The other pattern ③: markers on the ranged",
     "Melee โดนวงไล่ / Range ติด marker",
     "Circles on the melee / markers on the ranged",
     strict=True, pic=16, scene=S.g16(), says=SS_B3[0], says_en=SS_B3[1])
SS_B4 = says({**same("วงไล่: เริ่มกลางฝั่งใต้ > ขึ้นบน > กลาง > ลงล่าง", "Circles: start middle-south > up > middle > down", ["MT", "ST", "D1", "D2"]),
              "D3": ("ทิ้ง marker มุมลายพื้นตะวันตกเฉียงเหนือ", "Drop the marker at the floor pattern's north-west corner"),
              "D4": ("ทิ้ง marker มุมลายพื้นตะวันออกเฉียงเหนือ", "Drop the marker at the floor pattern's north-east corner"),
              "H1": ("ทิ้ง marker มุมลายพื้นตะวันตกเฉียงใต้", "Drop the marker at the floor pattern's south-west corner"),
              "H2": ("ทิ้ง marker มุมลายพื้นตะวันออกเฉียงใต้", "Drop the marker at the floor pattern's south-east corner")})
step(P1, SS, "อีกแบบ ④: ทิ้งวงไล่กลางลาน", "The other pattern ④: circles in the middle",
     "Range: ทิ้ง marker ที่มุมลายพื้นของตัวเอง\nMelee: ทิ้งวงไล่ซ้อนกันเข้าหากลาง\nเริ่มที่จุดเริ่ม > ขึ้นบน > กลาง > ลงล่าง\n\n"
     "ภาพนี้: ทิ้งวงที่ 3 แล้ว\nวงที่ 3 ทิ้งเข้าหากลาง อย่าให้โดน H2",
     "Ranged: drop the markers at your corner of the floor pattern\nMelee: drop the circles overlapping, towards the middle\nStart spot > up > middle > down\n\n"
     "Here: the third circle is down\nDrop the third towards the middle so it misses H2",
     strict=True, pic=17, scene=S.g17(), says=SS_B4[0], says_en=SS_B4[1])
step(P1, SS, "อีกแบบ: ฝั่งตะวันตกแคบ", "The other pattern: the west is narrow",
     "ถ้า Melee โดนวงไล่: ตอนรวม add ไว้ตะวันตก ช่อง safe ฝั่งตะวันตกแคบมาก\nเดินไปตะวันตกอย่างระวัง\nไม่มั่นใจ: ใช้ช่อง safe ตะวันตกเฉียงเหนือที่กว้างกว่า",
     "If the melee had the circles, the west safe gap is very narrow when the adds are gathered there\nMove west carefully\nUnsure? Use the wider north-west gap",
     strict=False, pic=18)

step(P1, "Explosion", "วงตก 3 ลูก หนีตามลำดับ", "Three blasts: move away in order",
     "หลัง Quarry Swamp: Explosion วงลดแรงตามระยะ (ยิ่งไกลยิ่งเบา) 3 ลูก ตกทีละลูก\n"
     "รอใกล้วงลูกที่ 3\nลูกแรกตกแล้ว: ออกห่างลูกที่ 2 ไปยืนจุดที่ลูกแรกตกไปแล้ว",
     "After Quarry Swamp: three Explosions, proximity blasts (the farther, the less they hurt), one at a time\n"
     "Wait near the third one\nOnce the first goes off, get away from the second by walking onto where the first fell",
     strict=False,
     refs=[F("explosion", 565, "Explosion: ตกทีละลูก ①②③ ออกห่างตามลำดับ", "Explosion: they land one by one, ①②③: move away in order")])

PS = "Pulp Smash"
step(P1, PS, "① stack ที่ Healer", "① Stack on a healer",
     "Pulp Smash: stack ลง Healer 1 คน\nทุกคนรวมกันกลางลาน",
     "Pulp Smash: a stack on one healer\nEveryone together in the middle",
     strict=False, pic=19, scene=S.g19(),
     refs=[F("pulp-smash", 589, "Pulp Smash: stack ที่ Healer ก่อน แล้วพัดใส่ทุกคน", "Pulp Smash: a stack on a healer first, then a cone at everyone")])
PS_SAYS = says({"MT": ("หน้าบอส", "In front of the boss"), "ST": ("หลังบอส", "Behind the boss"),
                "D3": ("หน้า-ซ้ายของบอส", "Front-left of the boss"), "D4": ("หน้า-ขวาของบอส", "Front-right of the boss"),
                "H1": ("ซ้ายของบอส", "Left of the boss"), "H2": ("ขวาของบอส", "Right of the boss"),
                "D1": ("หลัง-ซ้ายของบอส", "Back-left of the boss"), "D2": ("หลัง-ขวาของบอส", "Back-right of the boss")})
step(P1, PS, "② spread 8 ทางตามหน้าบอส", "② Spread eight ways by the boss's facing",
     "stack ลงแล้ว บอสยิงพัดใส่ทุกคน: spread 8 ทาง พัดห้ามซ้อนกัน\nอิงทางที่บอสหันหน้าตอน stack ลง (game8 เปลี่ยนจากอิงแผนที่ 10 เม.ย.)\n\n"
     "macro: หน้า D3 MT D4 / กลาง H1 ★ H2 / หลัง D1 ST D2\nซ้าย/ขวา = ซ้ายขวาของบอสเอง\n\nภาพนี้: บอสหันไปทางตะวันออกเฉียงใต้",
     "After the stack the boss fires a cone at everyone: spread eight ways, no two cones overlapping\nBased on the way the boss faces when the stack lands (game8 changed from map-based on 10 April)\n\n"
     "The macro: front D3 MT D4 / middle H1 ★ H2 / back D1 ST D2\nLeft / right = the boss's own left and right\n\nHere: the boss faces south-east",
     strict=True, pic=20, scene=S.g20(), says=PS_SAYS[0], says_en=PS_SAYS[1])

step(P1, "Neo Bombarian Special", "ยืนขอบเหนือ", "Stand at the north edge",
     "Neo Bombarian Special: raid-wide + พาทุกคนไปอีกลาน\nต้องยืนที่ขอบเหนือของลาน ไม่อย่างนั้นตกลาน",
     "Neo Bombarian Special: a raid-wide that throws everyone to another arena\nStand at the north edge or you fall",
     strict=False,
     refs=[F("neo-bombarian", 620, "Neo Bombarian Special: ยืนขอบเหนือ ถูกพาไปลานที่ 2", "Neo Bombarian Special: stand at the north edge to be thrown to the second arena")])

# ------------------------------------------------------------------ phase 2
BS = "Stoneringer + Brutish Swing + Glower Power"
BS_NOTE = ("Stoneringer: บอสถืออาวุธ\nBrutish Swing: บอสกระโดดไปผนังที่มีเส้นต่ออยู่ แล้วทำท่าตามอาวุธ\nClub: วงกลม: ออกห่าง / Blade: donut: เข้าชิด\n"
           "ตามด้วย Glower Power ทันที\n\n")
BS_NOTE_EN = ("Stoneringer: the boss takes up a weapon\nBrutish Swing: he leaps to the wall his tether reaches and attacks by the weapon\nClub: a circle: get out / Blade: a donut: get in\n"
              "Glower Power follows straight away\n\n")
step(P2, BS, "①-1 Club: ออกห่าง", "①-1 Club: get out",
     BS_NOTE + "ภาพนี้: Club: ออกนอกวง ไปยืนใกล้จุด spread ของ Glower Power",
     BS_NOTE_EN + "Here: the club: get out of the circle, near your Glower Power spot",
     strict=False, pic=21, scene=S.g21())
step(P2, BS, "①-2 Blade: เข้าชิด", "①-2 Blade: get in",
     "Blade: donut: เข้าชิดบอส",
     "Blade: a donut: get in close to the boss",
     strict=False, pic=22, scene=S.g22(),
     refs=[F("p2-swing", 648, "Brutish Swing: บอสกระโดดไปผนังที่เส้นต่อ ถือ Blade = donut: เข้าชิด", "Brutish Swing: he leaps to the tethered wall; the blade means a donut: get in")])
GP_SAYS = says({"D1": ("กลุ่ม MT แถว 1 (ชิดผนังบอส)", "MT's group, row 1 (by the boss's wall)"),
                "MT": ("กลุ่ม MT แถว 2", "MT's group, row 2"), "H1": ("กลุ่ม MT แถว 3", "MT's group, row 3"),
                "D3": ("กลุ่ม MT แถว 4 (ไกลสุด)", "MT's group, row 4 (farthest)"),
                "D2": ("กลุ่ม ST แถว 1 (ชิดผนังบอส)", "ST's group, row 1 (by the boss's wall)"),
                "ST": ("กลุ่ม ST แถว 2", "ST's group, row 2"), "H2": ("กลุ่ม ST แถว 3", "ST's group, row 3"),
                "D4": ("กลุ่ม ST แถว 4 (ไกลสุด)", "ST's group, row 4 (farthest)")})
step(P2, BS, "② Glower Power: spread 2 ฝั่งเส้น", "② Glower Power: spread both sides of the line",
     "Glower Power: เส้นตรงหน้าบอส + วงกลมลงทุกคน (Electrogenetic Force)\nออกนอกเส้น แล้ว spread ไม่ให้วงซ้อนกัน\n\n"
     "macro: D1 ★ D2 / MT ST / H1 H2 / D3 D4\n\nภาพนี้ (บอสตะวันตกเฉียงเหนือ): กลุ่ม MT ระหว่างเส้นกับขอบลาน / กลุ่ม ST ฝั่งกลางลาน",
     "Glower Power: a line in front of the boss + a circle on everyone (Electrogenetic Force)\nGet out of the line, then spread so no circles overlap\n\n"
     "The macro: D1 ★ D2 / MT ST / H1 H2 / D3 D4\n\nHere (the boss north-west): MT's group between the line and the edge / ST's group on the middle side",
     strict=True, pic=23, scene=S.g23(), says=GP_SAYS[0], says_en=GP_SAYS[1],
     refs=[F("glower-power", 676, "Glower Power: เส้นตรงหน้าบอส + วงกลมสีน้ำเงินทุกคน", "Glower Power: a line in front of the boss + a blue circle on everyone")])

step(P2, "Revenge of the Vines", "raid-wide เวท", "A magic raid-wide",
     "Revenge of the Vines: raid-wide เวท (magic)\nมาติดกับ Glower Power: ใช้ mitigate ตอน Glower Power ให้คลุมทั้ง 2 ท่า",
     "Revenge of the Vines: a magic raid-wide\nIt comes right after Glower Power: mitigate at Glower Power so it covers both",
     strict=False)
step(P2, "Thorny Deathmatch + Abominable Blink", "เส้นหนามที่ Tank + วงที่ Tank", "A thorn tether and a blast on the tanks",
     "Thorny Deathmatch: เส้นหนามต่อ Tank ที่ enmity สูงสุด\nคนต่อเส้นห้ามออกห่างบอส\n\n"
     "Abominable Blink: วงลดแรงตามระยะ ลง Tank 1 คน\nลง MT (คนต่อเส้น): สลับ Tank (Provoke / Shirk) แล้วคนติดวงออกห่างทุกคน\n"
     "Tank ที่ติดวง: เดินกลับหาบอสอย่าใช้ท่าพุ่ง อาจตกลาน",
     "Thorny Deathmatch: a thorn tether on the top-enmity tank\nThe tethered tank cannot move away from the boss\n\n"
     "Abominable Blink: a proximity blast on one tank\nIf it is on MT (the tethered one): swap tanks (Provoke / Shirk), then the blast's tank moves away from everyone\n"
     "The blast's tank: walk back to the boss; a gap closer can throw you off the arena",
     strict=False,
     refs=[F("thorny-deathmatch", 711, "Thorny Deathmatch: เส้นหนาม (สีเขียว) ต่อ Tank ที่ enmity สูงสุด", "Thorny Deathmatch: the thorn tether (green) on the top-enmity tank"),
           F("blink", 739, "Abominable Blink: วงบน Tank (วงแดง) ออกห่างคนอื่น", "Abominable Blink: the blast on a tank (red ring): away from everyone")])
step(P2, "Sporesplosion", "วงตก 3 ชุด", "Circles in three waves",
     "Sporesplosion: วงกลมตกทั่วลาน 3 ชุด\nตกช้า: ยืนชุดที่ 2 ไว้ แล้วไปยืนจุดชุดแรกที่ลงไปแล้ว\n\n"
     "ระหว่างหลบ บอสร่าย Brutish Swing ต่อด้วย Glower Power\nหลบแบบต้นช่วงกลาง: ไปใกล้จุด spread ของ Glower Power ไว้ก่อน",
     "Sporesplosion: circles fall over the arena in three waves\nThey are slow: wait in the second wave's spots, then step into where the first went off\n\n"
     "While you dodge, the boss casts Brutish Swing, then Glower Power\nPlay it as at the start of the phase: get near your Glower Power spot early",
     strict=False,
     refs=[F("sporesplosion", 774, "Sporesplosion: วงกลมตก 3 ชุด ไปยืนจุดชุดแรกที่ลงไปแล้ว", "Sporesplosion: three waves of circles: step into where the first went off")])

DD = "Demolition Deathmatch"
step(P2, DD, "เส้นจากตึก + Strange Seeds", "Building tethers + Strange Seeds",
     "Demolition Deathmatch: ตึก 3 หลังต่อเส้นหนาม\nตึกหน้าบอส: ต่อคน enmity สูงสุด / อีก 2 หลัง: เส้นที่รับได้ DPS 2 คนรับ\n"
     "คนต่อเส้นติด Thorns of Death: ยิ่งออกห่างตึก debuff ยิ่งขึ้น (I > IV) ยิ่งเจ็บ: อย่าเดินไกล\n\n"
     "ต่อด้วย Abominable Blink ลง Tank 1 คน (ออกห่างคนอื่น)\n"
     "Strange Seeds: marker ลง 2 คน ติดกัน 4 รอบ\nทิ้งแล้วยิงเส้น 8 ทางจากจุดที่ทิ้ง\nจบด้วย Killer Seeds: stack คู่ 4 จุด\n\n"
     "แผนมี 2 แบบ: Sari (game8 แนะนำ ใช้ใน PF มากสุด) / Ishia",
     "Demolition Deathmatch: three buildings put out thorn tethers\nThe one in front of the boss: on the top-enmity player / the other two: tethers to take; two DPS take them\n"
     "A tethered player gets Thorns of Death: the farther from the building, the higher it stacks (I > IV) and the harder it hurts: don't wander\n\n"
     "Then Abominable Blink on one tank (away from everyone)\n"
     "Strange Seeds: markers on two players, four rounds in a row\nEach dropped seed fires lines eight ways\nIt ends with Killer Seeds: four pair stacks\n\n"
     "Two ways to play it: Sari (game8's pick, the most used in PF) / Ishia",
     strict=False,
     refs=[F("demolition", 848, "Demolition Deathmatch: เส้นจากตึก (วงแดง) DPS 2 คนรับเส้นจากผนัง 2 ด้าน", "Demolition Deathmatch: a building's tether (red ring); two DPS take the tethers from two walls"),
           F("strange-seeds", 932, "Strange Seeds: marker บน 2 คน (วงแดง) ทิ้งแล้วยิงเส้น 8 ทาง", "Strange Seeds: markers on two players (red rings); each drop fires lines eight ways")])

SARI_SAYS = says({
    "MT": ("safe 1 หรือ 2 / ทิ้งครั้งที่ 1,3: ขอบบนตรงกลาง (2) / 2,4: B (b)", "Safe 1 or 2 / drops 1 and 3: top edge, middle (2) / 2 and 4: B (b)"),
    "ST": ("safe 1 หรือ 2 / ทิ้งครั้งที่ 1,3: ขอบบนตรงกลาง (2) / 2,4: B (b)", "Safe 1 or 2 / drops 1 and 3: top edge, middle (2) / 2 and 4: B (b)"),
    "H2": ("safe 1 หรือ 2 / ทิ้งครั้งที่ 1,3: ขอบบนตรงกลาง (2) / 2,4: B (b)", "Safe 1 or 2 / drops 1 and 3: top edge, middle (2) / 2 and 4: B (b)"),
    "H1": ("D3 สายตะวันตก: safe 1 / สายตะวันออก: safe 2 / ทิ้ง 1,3: (2) / 2,4: B (b)", "D3 on the west tether: safe 1 / east: safe 2 / drops 1, 3: (2) / 2, 4: B (b)"),
    "D1": ("ตีบอสต่อ / ทิ้งครั้งที่ 1,3: มุมตะวันตกเฉียงเหนือ (1) / 2,4: ขอบตะวันตก (a)", "Keep hitting / drops 1 and 3: the north-west corner (1) / 2 and 4: the west edge (a)"),
    "D2": ("ตีบอสต่อ / ทิ้งครั้งที่ 1,3: มุมตะวันตกเฉียงเหนือ (1) / 2,4: ขอบตะวันตก (a)", "Keep hitting / drops 1 and 3: the north-west corner (1) / 2 and 4: the west edge (a)"),
    "D3": ("สายผนังด้านสั้น / ตะวันออก: ทิ้ง 1,3 ที่ (3) / 2,4 ที่ (c) / ตะวันตก: (4) / (a) รอที่ (d)", "A short-wall tether / east: drops 1, 3 at (3), 2, 4 at (c) / west: (4) / (a), wait at (d)"),
    "D4": ("สายผนังด้านยาว (ใต้) / ทิ้ง 1,3: ขอบใต้ตรงกลาง (5) / 2,4: (e) เหนือจุดกลมบนพื้น", "The long-wall tether (south) / drops 1, 3: bottom edge, middle (5) / 2, 4: (e), above the floor dot")})
step(P2, DD, "Sari: จุดทิ้งและจุด safe", "Sari: drop spots and safe spots",
     "เส้นจากผนัง: D3 รับเส้นผนังด้านสั้น (ตะวันออก / ตะวันตก) / D4 รับเส้นผนังด้านยาว (ใต้)\n"
     "ใครไม่มี marker: ยืนจุด safe 1 หรือ 2 / ติด marker: ไปจุดทิ้งของตัวเอง\n\n"
     "ตัวเลข 1-5 = ทิ้งครั้งที่ 1 และ 3 / ตัวอักษร a-e = ครั้งที่ 2 และ 4 (ตาม macro)\n"
     "Melee (D1 D2): ใช้ safe และตีบอสได้ตลอด\nT/H: 1,3 ที่ขอบบนตรงกลาง / 2,4 ที่ B\n"
     "D3 สายตะวันออก: (3) กับ (c) / สายตะวันตก: (4) กับ (a) จุดเดียวกับ Melee\nD4: (5) กับ (e)\n\n"
     "ภาพนี้: บอสอยู่ตะวันตกเฉียงเหนือ (ผนังด้านบน)\nแบบนี้ D4 ไม่ขึ้นถึง Thorns of Death III ตอนทิ้งรอบคู่",
     "Wall tethers: D3 takes the short walls' (east / west) / D4 the long wall's (south)\n"
     "No marker: stand on safe spot 1 or 2 / a marker: go to your drop spot\n\n"
     "Numbers 1-5 = drops 1 and 3 / letters a-e = drops 2 and 4 (as in the macro)\n"
     "Melee (D1 D2): use the safe spots and keep hitting the boss\nT/H: 1 and 3 at the top edge, middle / 2 and 4 on B\n"
     "D3 on the east tether: (3) and (c) / on the west: (4) and (a), the melee's spot\nD4: (5) and (e)\n\n"
     "Here: the boss is north-west (the top wall)\nThis way D4 never reaches Thorns of Death III on the even drops",
     strict=False, pic=24, scene=S.g24(), says=SARI_SAYS[0], says_en=SARI_SAYS[1], plan=SARI,
     refs=[F("sari-drop", 1208, "แบบ Sari: D1 ทิ้งที่มุมหน้าบอส แล้วตีบอสต่อได้เลย", "Sari: D1 drops at the corner by the boss and keeps hitting")])
step(P2, DD, "Sari: D4 ทิ้งครั้งที่ 2,4 (e)", "Sari: D4's 2nd and 4th drops (e)",
     "D4 เดินกลับไปมาระหว่างจุดทิ้ง 1,3 (5) กับ 2,4 (e)\n(e): บนจุดกลมบนพื้น ในช่องสีเข้มตะวันออกเฉียงใต้",
     "D4 walks between the 1st/3rd drop (5) and the 2nd/4th (e)\n(e): just above the round dot on the floor, in the dark south-east tile",
     strict=True, pic=26, scene=S.g26(), plan=SARI)
PAIR_SAYS = says({"MT": ("stack คู่กับ D1: มุมตะวันตกเฉียงเหนือ (1)", "Pair stack with D1: the north-west corner (1)"),
                  "D1": ("stack คู่กับ MT: มุมตะวันตกเฉียงเหนือ (1)", "Pair stack with MT: the north-west corner (1)"),
                  "ST": ("stack คู่กับ D2: ขอบบนตรงกลาง (2)", "Pair stack with D2: the top edge, middle (2)"),
                  "D2": ("stack คู่กับ ST: ขอบบนตรงกลาง (2)", "Pair stack with ST: the top edge, middle (2)"),
                  "H1": ("stack คู่กับ D3: มุมของสาย D3 (3) หรือ (4)", "Pair stack with D3: D3's tether corner, (3) or (4)"),
                  "D3": ("stack คู่กับ H1: สายตะวันออก (3) / ตะวันตก (4)", "Pair stack with H1: east tether (3) / west (4)"),
                  "H2": ("stack คู่กับ D4: ขอบใต้ตรงกลาง (5)", "Pair stack with D4: the bottom edge, middle (5)"),
                  "D4": ("stack คู่กับ H2: ขอบใต้ตรงกลาง (5)", "Pair stack with H2: the bottom edge, middle (5)")})
step(P2, DD, "Sari: Killer Seeds stack คู่", "Sari: Killer Seeds pair stacks",
     "หลังทิ้งครั้งที่ 4: Killer Seeds stack คู่ลง Tank + Healer หรือ DPS 4 คน\n"
     "MT·D1 (1) / ST·D2 (2) / H1·D3 (3) หรือ (4) / H2·D4 (5)\nH1 ไปตามฝั่งที่ D3 ต่อเส้น\n\n"
     "stack ลงแล้วยิงเส้นจากจุดนั้น: หลบ\nเส้นหนามหายตอนนี้ เดินไกลได้",
     "After the 4th drop: Killer Seeds, pair stacks on the tanks and healers or on the four DPS\n"
     "MT·D1 (1) / ST·D2 (2) / H1·D3 (3) or (4) / H2·D4 (5)\nH1 goes to D3's tether side\n\n"
     "The stacks fire lines from where they land: dodge them\nThe thorn tethers are gone by now: you may move far",
     strict=True, pic=25, scene=S.g25(), says=PAIR_SAYS[0], says_en=PAIR_SAYS[1], plan=SARI)

step(P2, DD, "Ishia ①-1: เส้นแบบที่ 1", "Ishia ①-1: tethers, pattern 1",
     "แบบที่ 1: ตึกหน้าบอส + ตึกฝั่งบอส\nDPS 2 คนรับเส้นจากตึก: D1 ฝั่งบอส (ตะวันตก) / D4 ด้านใต้\nเส้นหน้าบอส: MT",
     "Pattern 1: the building in front of the boss + one on the boss's side\nTwo DPS take the building tethers: D1 the boss's side (west) / D4 the south\nThe one in front of the boss: MT",
     strict=True, pic=27, scene=S.g27(), plan=ISHIA)
step(P2, DD, "Ishia ②-1: Abominable Blink", "Ishia ②-1: Abominable Blink",
     "Abominable Blink ลง Tank: Tank คนนั้นออกห่างคนอื่น\nลง MT (คนต่อเส้น): สลับ Tank ก่อน\n\nภาพนี้: ลง ST: ไปมุมตะวันออกเฉียงเหนือ",
     "Abominable Blink on a tank: that tank moves away from everyone\nOn MT (the tethered one): swap tanks first\n\nHere: on ST: off to the north-east corner",
     strict=True, pic=28, scene=S.g28(), plan=ISHIA)
step(P2, DD, "Ishia ①-2: เส้นแบบที่ 2", "Ishia ①-2: tethers, pattern 2",
     "แบบที่ 2: ตึกหน้าบอส + ตึกไกลบอส\nบอสอยู่ตรงไหน ตัดสินว่าใครรับ: แบบนี้ D3 (ตะวันออก) กับ D4 (ใต้)",
     "Pattern 2: the building in front of the boss + one far from him\nThe boss's place decides who takes them: here D3 (east) and D4 (south)",
     strict=True, pic=29, scene=S.g29(), plan=ISHIA)
step(P2, DD, "Ishia ②-2: Blink แบบที่ 2", "Ishia ②-2: Blink, pattern 2",
     "Tank ที่ติด Blink ไปมุมตะวันตกเฉียงใต้\nแบบนี้ D4 โดนแรง: ใช้ mitigate เดี่ยวให้ D4\n\nคนต่อเส้น: อย่าเดินไกล",
     "The Blink tank goes to the south-west corner\nThis way D4 takes a lot: give D4 single-target mitigation\n\nTethered players: don't go far",
     strict=True, pic=30, scene=S.g30(), plan=ISHIA)
step(P2, DD, "Ishia ③: Strange Seeds ครั้งที่ 1", "Ishia ③: Strange Seeds, the 1st",
     "ทุกคนยืนจุดของตัวเองตาม macro\nทิ้งครั้งที่ 1 และ 3: Melee มุมตะวันตกเฉียงใต้ (4) / T/H ขอบบนตรงกลาง (2) / Range มุมตะวันออกเฉียงใต้ (6)\n\nภาพนี้: H2 กับ D1",
     "Everyone stands on their own spot from the macro\n1st and 3rd drops: melee the south-west corner (4) / T/H the top edge, middle (2) / ranged the south-east corner (6)\n\nHere: H2 and D1",
     strict=True, pic=31, scene=S.g31(), plan=ISHIA)
step(P2, DD, "Ishia ④: ครั้งที่ 2", "Ishia ④: the 2nd",
     "เส้นจากเมล็ดที่ทิ้งยิงพร้อมกับ marker รอบใหม่\nทิ้งครั้งที่ 2 และ 4: ทิ้งที่จุดของตัวเอง หลบเส้น\n\nภาพนี้: MT กับ D3",
     "The dropped seeds' lines fire as the next markers come\n2nd and 4th drops: drop on your own spot, dodging the lines\n\nHere: MT and D3",
     strict=True, pic=32, scene=S.g32(), plan=ISHIA)
step(P2, DD, "Ishia ⑤: ครั้งที่ 3", "Ishia ⑤: the 3rd",
     "หลบเส้นจากครั้งที่ 2 แล้วทิ้งที่จุดครั้งที่ 1 และ 3\n\nภาพนี้: H1 กับ D2",
     "Dodge the 2nd round's lines and drop at the 1st/3rd spots\n\nHere: H1 and D2",
     strict=True, pic=33, scene=S.g33(), plan=ISHIA)
step(P2, DD, "Ishia ⑥: ครั้งที่ 4", "Ishia ⑥: the 4th",
     "หลบเส้นจากครั้งที่ 3 แล้วทิ้งที่จุดของตัวเอง\n\nภาพนี้: ST กับ D4",
     "Dodge the 3rd round's lines and drop on your own spot\n\nHere: ST and D4",
     strict=True, pic=34, scene=S.g34(), plan=ISHIA)
step(P2, DD, "Ishia ⑦: หลบเส้นครั้งที่ 4", "Ishia ⑦: dodge the 4th lines",
     "หลบเส้นจากเมล็ดครั้งที่ 4\nเดินไปจุด stack คู่ระหว่างหลบ",
     "Dodge the lines of the 4th seeds\nMove to your pair-stack spot while you dodge",
     strict=True, pic=35, scene=S.g35(), plan=ISHIA)
ISHIA_PAIR = says({"MT": ("stack คู่กับ D1: มุมตะวันตกเฉียงเหนือ (1)", "Pair stack with D1: the north-west corner (1)"),
                   "D1": ("stack คู่กับ MT: มุมตะวันตกเฉียงเหนือ (1)", "Pair stack with MT: the north-west corner (1)"),
                   "ST": ("stack คู่กับ D2: ขอบบนตรงกลาง (2)", "Pair stack with D2: the top edge, middle (2)"),
                   "D2": ("stack คู่กับ ST: ขอบบนตรงกลาง (2)", "Pair stack with ST: the top edge, middle (2)"),
                   "H1": ("stack คู่กับ D3: มุมตะวันออกเฉียงเหนือ (3)", "Pair stack with D3: the north-east corner (3)"),
                   "D3": ("stack คู่กับ H1: มุมตะวันออกเฉียงเหนือ (3)", "Pair stack with H1: the north-east corner (3)"),
                   "H2": ("stack คู่กับ D4: ขอบใต้ตรงกลาง (5)", "Pair stack with D4: the bottom edge, middle (5)"),
                   "D4": ("stack คู่กับ H2: ขอบใต้ตรงกลาง (5)", "Pair stack with H2: the bottom edge, middle (5)")})
step(P2, DD, "Ishia ⑧: Killer Seeds stack คู่", "Ishia ⑧: Killer Seeds pair stacks",
     "stack คู่ 4 จุด ตาม macro\nMT·D1 (1) / ST·D2 (2) / H1·D3 (3) / H2·D4 (5)",
     "Four pair stacks, as in the macro\nMT·D1 (1) / ST·D2 (2) / H1·D3 (3) / H2·D4 (5)",
     strict=True, pic=36, scene=S.g36(), says=ISHIA_PAIR[0], says_en=ISHIA_PAIR[1], plan=ISHIA)
step(P2, DD, "Ishia ⑨: หลบเส้นจาก stack", "Ishia ⑨: dodge the stacks' lines",
     "stack ลงแล้วยิงเส้นจากจุดนั้น: หลบ\nเส้นหนามของ Tank และ DPS หายตอนนี้ ออกไกลได้",
     "The stacks fire lines from where they land: dodge them\nThe tanks' and DPS's thorn tethers are gone now: you may go far",
     strict=True, pic=37, scene=S.g37(), plan=ISHIA)
ISHIA_SUM = says({"MT": ("จุดของตัวเอง: บนซ้าย / ทิ้ง 1,3: ขอบบนตรงกลาง", "Your spot: top left / drops 1, 3: top edge, middle"),
                  "H1": ("จุดของตัวเอง: บนขวา / ทิ้ง 1,3: ขอบบนตรงกลาง", "Your spot: top right / drops 1, 3: top edge, middle"),
                  "ST": ("จุดของตัวเอง: กลางซ้าย / ทิ้ง 1,3: ขอบบนตรงกลาง", "Your spot: middle left / drops 1, 3: top edge, middle"),
                  "H2": ("จุดของตัวเอง: กลางขวา / ทิ้ง 1,3: ขอบบนตรงกลาง", "Your spot: middle right / drops 1, 3: top edge, middle"),
                  "D1": ("จุดของตัวเอง: ซ้ายสุด / ทิ้ง 1,3: มุมตะวันตกเฉียงใต้", "Your spot: far left / drops 1, 3: the south-west corner"),
                  "D2": ("จุดของตัวเอง: ล่างซ้าย / ทิ้ง 1,3: มุมตะวันตกเฉียงใต้", "Your spot: bottom left / drops 1, 3: the south-west corner"),
                  "D3": ("จุดของตัวเอง: ขวาสุด / ทิ้ง 1,3: มุมตะวันออกเฉียงใต้", "Your spot: far right / drops 1, 3: the south-east corner"),
                  "D4": ("จุดของตัวเอง: ล่างขวา / ทิ้ง 1,3: มุมตะวันออกเฉียงใต้", "Your spot: bottom right / drops 1, 3: the south-east corner")})
step(P2, DD, "Ishia: สรุป", "Ishia: summary",
     "จุดของแต่ละคน + จุดทิ้ง + จุด stack คู่ ในภาพเดียว\nทิ้งครั้งที่ 2 และ 4: ทิ้งที่จุดของตัวเอง\n\n"
     "macro: (1) MT (2) H1 (3) / D1 ST H2 D3 / (4) D2 (5) D4 (6)",
     "Everyone's spot, the drop spots and the pair stacks in one picture\n2nd and 4th drops: on your own spot\n\n"
     "The macro: (1) MT (2) H1 (3) / D1 ST H2 D3 / (4) D2 (5) D4 (6)",
     strict=True, pic=38, scene=S.g38(), says=ISHIA_SUM[0], says_en=ISHIA_SUM[1], plan=ISHIA)

step(P2, "Powerslam", "raid-wide แรง ไปลานที่ 3", "A heavy raid-wide, on to the third arena",
     "Powerslam: raid-wide กายภาพ (physical) แรงมาก พื้นพัง ทุกคนลงไปลานที่ 3 (ใต้ดิน)\n"
     "ลงไปแล้วตามด้วย Brutal Impact ทันที: อย่าใช้ mitigate หมดในท่านี้",
     "Powerslam: a very heavy physical raid-wide; the floor breaks and everyone drops to the third arena (underground)\n"
     "Brutal Impact follows straight away: don't spend all your mitigation on this one",
     strict=False,
     refs=[F("powerslam", 1279, "Powerslam: raid-wide แรง พื้นพัง ลงไปลานที่ 3", "Powerslam: a heavy raid-wide; the floor breaks to the third arena")])

# ------------------------------------------------------------------ phase 3
TW = "Stoneringer 2: Stoneringers"
step(P3, TW, "① 2 อาวุธ + เส้นไปผนัง", "① Two weapons + a vine to a wall",
     "Stoneringer 2: Stoneringers: บอสถือ Club และ Blade พร้อมกัน\nบอสต่อเส้นเถาไปผนังด้านหนึ่ง\n"
     "อาวุธที่เรืองแสงคือท่าที่จะใช้ ที่ปลายเส้น\n\nลำดับเร็วมาก: Brutish Swing > Lashing Lariat > Brutish Swing > Glower Power > Slaminator",
     "Stoneringer 2: Stoneringers: the boss takes up a club and a blade at once\nHe sends a vine to one wall\n"
     "The glowing weapon is the attack he uses, at the vine's end\n\nIt goes fast: Brutish Swing > Lashing Lariat > Brutish Swing > Glower Power > Slaminator",
     strict=False, pic=39, scene=S.g39(),
     refs=[F("stoneringers", 1315, "Stoneringer 2: ถือ 2 อาวุธ ดูว่าอันไหนเรืองแสง", "Stoneringer 2: two weapons; watch which one glows")])
step(P3, TW, "② Brutish Swing ที่ปลายเส้น", "② Brutish Swing at the vine's end",
     "บอสกระโดดไปปลายเส้น ใช้อาวุธที่เรืองแสง\nBlade: donut: เข้าชิด / Club: วงกลม: ออกห่าง\n\nภาพนี้: Blade",
     "He leaps to the vine's end and uses the glowing weapon\nBlade: a donut: get in / Club: a circle: get out\n\nHere: the blade",
     strict=False, pic=40, scene=S.g40())
step(P3, TW, "③ Lashing Lariat: หลบฝั่งที่ตัวบอสเรืองแสง", "③ Lashing Lariat: away from the glowing side",
     "บอสกวาดครึ่งลาน จากฝั่งที่ตัวบอสเรืองแสง\nไปยืนอีกครึ่งหนึ่ง\n\n"
     "Melee: ช่วง Lariat > Swing > Glower ต้องเดินไกล อาจกลับจุด spread ไม่ทัน\nใช้ Sprint หรือออกเร็ว",
     "He sweeps half the arena, from the side where his body glows\nStand in the other half\n\n"
     "Melee: Lariat > Swing > Glower can mean long runs, too far to reach your Glower spot\nUse Sprint or leave early",
     strict=False, pic=41, scene=S.g41(),
     refs=[F("lariat", 1351, "Lashing Lariat: กวาดครึ่งลานจากฝั่งที่ตัวบอสเรืองแสง", "Lashing Lariat: half the arena, from the side where his body glows")])
step(P3, TW, "④ เส้นใหม่ + อาวุธที่เหลือ", "④ A new vine + the other weapon",
     "บอสต่อเส้นไปผนังใหม่ อาวุธที่เหลือเรืองแสง\nดูปลายเส้นกับอาวุธ",
     "He sends a vine to a new wall; the weapon left glows\nWatch the vine's end and the weapon",
     strict=False, pic=42, scene=S.g42())
step(P3, TW, "⑤ Swing ครั้งที่ 2: แล้วไปจุด spread", "⑤ The 2nd Swing, then to your spread spot",
     "บอสไปปลายเส้นใช้อาวุธที่เหลือ\nGlower Power ตามมาทันที: หลบแล้วไปจุด spread เลย\n\nภาพนี้: Club",
     "He goes to the vine's end and uses the other weapon\nGlower Power comes at once: dodge and go straight to your spread spot\n\nHere: the club",
     strict=True, pic=43, scene=S.g43())
GP3 = says({"D1": ("กลุ่ม MT แถว 1 (ชิดผนังบอส)", "MT's group, row 1 (by the boss's wall)"),
            "MT": ("กลุ่ม MT แถว 2", "MT's group, row 2"), "H1": ("กลุ่ม MT แถว 3", "MT's group, row 3"),
            "D3": ("กลุ่ม MT แถว 4 (ไกลสุด)", "MT's group, row 4 (farthest)"),
            "D2": ("กลุ่ม ST แถว 1 (ชิดผนังบอส)", "ST's group, row 1 (by the boss's wall)"),
            "ST": ("กลุ่ม ST แถว 2", "ST's group, row 2"), "H2": ("กลุ่ม ST แถว 3", "ST's group, row 3"),
            "D4": ("กลุ่ม ST แถว 4 (ไกลสุด)", "ST's group, row 4 (farthest)")})
step(P3, TW, "⑥ Glower Power: spread 2 ฝั่งเส้น", "⑥ Glower Power: spread both sides of the line",
     "Glower Power: เส้นตรงหน้าบอส + วงกลมลงทุกคน\nspread 2 ฝั่งเส้นตาม macro: D1 ★ D2 / MT ST / H1 H2 / D3 D4\n\nภาพนี้ (บอสอยู่เหนือ): กลุ่ม MT ตะวันตก / กลุ่ม ST ตะวันออก",
     "Glower Power: a line in front of the boss + a circle on everyone\nSpread both sides of the line, as the macro says: D1 ★ D2 / MT ST / H1 H2 / D3 D4\n\nHere (the boss north): MT's group west / ST's group east",
     strict=True, pic=44, scene=S.g44(), says=GP3[0], says_en=GP3[1])
step(P3, TW, "⑦ Slaminator: MT รับ tower คนเดียว", "⑦ Slaminator: MT takes the tower alone",
     "Slaminator: tower (stack) กลางลาน\nMT ใช้ invuln เข้า tower คนเดียว\nคนอื่นอยู่นอก tower",
     "Slaminator: a tower (a stack) in the middle\nMT uses an invuln and takes it alone\nEveryone else stays out",
     strict=["MT"], pic=45, scene=S.g45(),
     refs=[F("slaminator", 1374, "Slaminator: tower กลางลาน Tank 1 คนเข้า ใช้ invuln", "Slaminator: a tower in the middle; one tank takes it with an invuln")])

DB = "Debris Deathmatch + Spore Sac + Sinister Seeds"
DB46 = says({"D3": ("รับเส้นผนังเหนือ", "Take the north wall's tether"), "H1": ("รับเส้นผนังตะวันตก", "Take the west wall's tether"),
             "H2": ("รับเส้นผนังตะวันออก", "Take the east wall's tether"), "D4": ("รับเส้นผนังใต้", "Take the south wall's tether"),
             **same("อยู่ใกล้บอส", "Near the boss", ["MT", "ST", "D1", "D2"])})
step(P3, DB, "① Range รับเส้นจากผนัง 4 ทิศ", "① The ranged take the four wall tethers",
     "Debris Deathmatch: เส้นหนามจากผนัง 4 ทิศ\nHealer + Range DPS 4 คนรับ: D3 เหนือ / H1 ตะวันตก / H2 ตะวันออก / D4 ใต้\n\n"
     "ห้ามออกห่างผนังของตัวเองมาก: Thorns of Death ขึ้นเร็ว\nขึ้นถึง 2 ยังทนได้ / ถึง 3 รอดยาก",
     "Debris Deathmatch: thorn tethers from the four walls\nThe healers and ranged DPS take them: D3 north / H1 west / H2 east / D4 south\n\n"
     "Stay near your wall: Thorns of Death stacks up fast\n2 stacks you can take / 3 is hard to survive",
     strict=True, pic=46, scene=S.g46(), says=DB46[0], says_en=DB46[1],
     refs=[F("debris", 1466, "Debris Deathmatch + Spore Sac: เส้นหนามจากผนัง + วงกลมจากเมล็ด", "Debris Deathmatch + Spore Sac: wall tethers + the seeds' circles")])
step(P3, DB, "② เมล็ดตก 4 จุด", "② Four seeds land",
     "Spore Sac: วงกลมตก 4 จุดพร้อมเมล็ด\nหลบวงกลม",
     "Spore Sac: four circles land, each with a seed\nDodge them",
     strict=True, pic=47, scene=S.g47())
step(P3, DB, "③ รากงอก: Range เดินตามขอบ", "③ Roots: the ranged walk the edge",
     "รากงอกเป็นวงกลมเพิ่ม: safe เสมอที่มุม 2 มุม + กลางลาน 2 จุด\nRange: เดินตามขอบลาน อย่าดึงเส้นยาว",
     "The roots grow more circles: always safe at two corners + two spots in the middle\nRanged: walk along the edge; don't stretch your tether",
     strict=True, pic=48, scene=S.g48())
DB49 = says({"MT": ("stack เหนือ กับ D3", "Stack north with D3"), "D3": ("stack เหนือ กับ MT", "Stack north with MT"),
             "H1": ("stack ตะวันตก กับ D1", "Stack west with D1"), "D1": ("stack ตะวันตก กับ H1", "Stack west with H1"),
             "H2": ("stack ตะวันออก กับ D2", "Stack east with D2"), "D2": ("stack ตะวันออก กับ H2", "Stack east with H2"),
             "ST": ("stack ใต้ กับ D4", "Stack south with D4"), "D4": ("stack ใต้ กับ ST", "Stack south with ST")})
step(P3, DB, "④ Killer Seeds: stack คู่ 4 ทิศ", "④ Killer Seeds: pair stacks at the four sides",
     "stack ลง 4 คน: stack คู่ที่ขอบลาน 4 ทิศ\nmacro: MT/D3 เหนือ / H1/D1 ตะวันตก / H2/D2 ตะวันออก / ST/D4 ใต้",
     "Stacks on four players: pair stacks at the four edges\nThe macro: MT/D3 north / H1/D1 west / H2/D2 east / ST/D4 south",
     strict=True, pic=49, scene=S.g49(), says=DB49[0], says_en=DB49[1])
step(P3, DB, "⑤ หลบเส้นจาก stack + Tank ดึง add", "⑤ Dodge the stacks' lines + tanks take the adds",
     "stack ยิงเส้นจากจุดที่ลง: หลบ\nRange อย่าออกห่างผนังมาก\nTank: ดึง add ตอนนี้",
     "The stacks fire lines from where they land: dodge them\nRanged: don't go far from your wall\nTanks: pick up the adds now",
     strict=True, pic=50, scene=S.g50())
step(P3, DB, "⑥ พา add ไปจุดที่เหมาะ", "⑥ Bring the adds into place",
     "Tank พา add ไปยืนจุดที่ Melee ตีบอสได้ และ Range ซ่อนหลัง add ได้ (ในระยะเส้น)\n"
     "add ไม่ต้องฆ่า: Quarry Swamp จัดการให้\nอย่าขยับ add ตอนบอสใกล้ร่ายจบ",
     "Tanks bring the adds where the melee can still hit the boss and the ranged can hide behind them (within tether range)\n"
     "No need to kill the adds: Quarry Swamp does it\nDon't move them just before the cast ends",
     strict=True, pic=51, scene=S.g51())
step(P3, DB, "⑦ Quarry Swamp: ซ่อนหลัง add", "⑦ Quarry Swamp: hide behind the adds",
     "บอสร่าย Quarry Swamp: ยืนหลัง add (บังจากบอส)\nRange: ไม่ต้องออกมาหน้า เดินตามขอบลาน Thorns of Death ขึ้นช้ากว่า",
     "The boss casts Quarry Swamp: stand behind an add (hidden from him)\nRanged: no need to come forward; walk the outer edge so Thorns of Death stacks slower",
     strict=True, pic=52, scene=S.g52(),
     refs=[F("p3-adds", 1529, "Quarry Swamp: ซ่อนหลัง add (ไม่ต้องฆ่า add)", "Quarry Swamp: hide behind the adds (no need to kill them)")])
step(P3, DB, "⑧ Sinister Seeds: แยกกลุ่ม", "⑧ Sinister Seeds: split up",
     "marker 4 คน + วงไล่ 4 คน อีกครั้ง\nMelee: รวมใกล้บอส ฝั่งตะวันตกเฉียงเหนือ\nRange: ไปใกล้มุมลาน",
     "Markers on four, chasing circles on four, once more\nMelee: together by the boss, north-west\nRanged: near the corners",
     strict=True, pic=53, scene=S.g53())
step(P3, DB, "⑨ Melee ติด marker / Range โดนวงไล่", "⑨ Markers on the melee / circles on the ranged",
     "ภาพนี้: Range โดนวงไล่ Melee ติด marker",
     "Here: circles on the ranged, markers on the melee",
     strict=True, pic=54, scene=S.g54())
step(P3, DB, "⑩ ทิ้ง: marker 4 ทิศ / วงไล่ตามขอบ", "⑩ Drop: markers at the four sides / circles along the edge",
     "Melee: ทิ้ง marker 4 ทิศ ห่างขอบลาน 2 ช่อง\nRange: ทิ้งวงไล่ตามขอบลาน",
     "Melee: drop the markers at the four sides, two tiles in from the edge\nRanged: drop the circles along the edge",
     strict=True, pic=55, scene=S.g55(),
     refs=[F("p3-sinister", 1579, "Sinister Seeds ช่วงหลัง: Range ทิ้งวงไล่ตามขอบ (วงทอง) Melee ทิ้ง marker 4 ทิศ", "Sinister Seeds in phase 3: the ranged drop their circles along the edge (gold ring), the melee their markers at four sides")])
step(P3, DB, "⑪ หลบที่กลางลาน", "⑪ Dodge in the middle",
     "วงไล่ขยายใหญ่ + เส้นจาก marker ยิงพร้อมกัน\nsafe: ใกล้กลางลาน",
     "The circles grow and the markers' lines fire together\nSafe: near the middle",
     strict=False, pic=56, scene=S.g56())
step(P3, DB, "⑫ stack กลางลาน", "⑫ Stack in the middle",
     "Pulp Smash: stack ที่ Healer ใกล้กลางลาน",
     "Pulp Smash: stack on the healer near the middle",
     strict=False, pic=57, scene=S.g57())
step(P3, DB, "⑬ spread 8 ทางตามหน้าบอส", "⑬ Spread eight ways by the boss's facing",
     "spread 8 ทางตามทางที่บอสหันตอน stack ลง (เหมือนช่วงแรก)\nmacro: หน้า D3 MT D4 / กลาง H1 ★ H2 / หลัง D1 ST D2",
     "Spread eight ways by the boss's facing when the stack lands (as in phase 1)\nThe macro: front D3 MT D4 / middle H1 ★ H2 / back D1 ST D2",
     strict=True, pic=58, scene=S.g58(), says=PS_SAYS[0], says_en=PS_SAYS[1])
step(P3, DB, "อีกแบบ ⑨: Melee โดนวงไล่ / Range ติด marker", "The other pattern ⑨: circles on the melee / markers on the ranged",
     "Range: ทิ้ง marker ที่ขอบลาน 4 ทิศ\nMelee: เริ่มที่ตะวันตกเฉียงเหนือ",
     "Ranged: drop the markers at the edge, the four sides\nMelee: start north-west",
     strict=True, pic=59, scene=S.g59())
step(P3, DB, "อีกแบบ ⑩: Melee ทิ้งวงตามเข็ม", "The other pattern ⑩: melee drop clockwise",
     "Melee: ทิ้งวงไล่จากตะวันตกเฉียงเหนือ ไปตามเข็มนาฬิกา จบที่ตะวันตกเฉียงใต้\nRange: ทิ้ง marker ที่ขอบลาน",
     "Melee: drop the circles from the north-west, clockwise, ending south-west\nRanged: drop the markers at the edge",
     strict=True, pic=60, scene=S.g60())
step(P3, DB, "อีกแบบ ⑪: หลบที่ตะวันตกเฉียงใต้", "The other pattern ⑪: dodge in the south-west",
     "วงขยายใหญ่ + เส้นยิง: safe ตะวันตกเฉียงใต้",
     "The circles grow and the lines fire: safe in the south-west",
     strict=False, pic=61, scene=S.g61())
step(P3, DB, "อีกแบบ ⑫: stack ตะวันตกเฉียงใต้", "The other pattern ⑫: stack south-west",
     "stack ที่จุดที่หลบวง (ตะวันตกเฉียงใต้)",
     "Stack where you dodged the circles (south-west)",
     strict=False, pic=62, scene=S.g62())
step(P3, DB, "อีกแบบ ⑬: spread 8 ทาง", "The other pattern ⑬: spread eight ways",
     "spread 8 ทางตามทางที่บอสหันตอน stack ลง\n\nภาพนี้: บอสหันไปทางตะวันตกเฉียงใต้",
     "Spread eight ways by the boss's facing when the stack lands\n\nHere: the boss faces south-west",
     strict=True, pic=63, scene=S.g63(), says=PS_SAYS[0], says_en=PS_SAYS[1])
step(P3, DB, "Range: Thorns of Death ไม่เกิน 2", "Ranged: keep Thorns of Death at 2",
     "Range: ห่างผนังมาก debuff ขึ้นและเจ็บขึ้น\nขึ้นถึง 2 ยังทนได้ / ถึง 3 รอดยาก\nตอน Quarry Swamp ไม่ต้องออกมาข้างหน้า: เดินตามขอบลานด้านนอกสุด",
     "Ranged: far from the wall the debuff stacks and hurts more\n2 stacks you can take / 3 is hard to survive\nAt Quarry Swamp you need not come forward: walk the very outer edge",
     strict=False, pic=64)
step(P3, DB, "Tank: วาง add", "Tanks: placing the adds",
     "หลัง stack: Tank ดึง add ให้เร็ว\nวางให้ Melee ยังตีบอสได้ และ Range ซ่อนได้ในระยะเส้น\nอย่าขยับ add ตอน Quarry Swamp ใกล้ลง",
     "After the stacks: tanks take the adds fast\nPark them where the melee can hit the boss and the ranged can hide within tether range\nDon't move them just before Quarry Swamp",
     strict=False, pic=65)

TS = "Stoneringer 2 + Strange Seeds"
TS66 = says({"MT": ("ตะวันตกเฉียงเหนือ คู่กับ D3", "North-west with D3"), "D3": ("ตะวันตกเฉียงเหนือ คู่กับ MT", "North-west with MT"),
             "ST": ("ตะวันออกเฉียงเหนือ คู่กับ D4", "North-east with D4"), "D4": ("ตะวันออกเฉียงเหนือ คู่กับ ST", "North-east with ST"),
             "H1": ("ตะวันตกเฉียงใต้ คู่กับ D1", "South-west with D1"), "D1": ("ตะวันตกเฉียงใต้ คู่กับ H1", "South-west with H1"),
             "H2": ("ตะวันออกเฉียงใต้ คู่กับ D2", "South-east with D2"), "D2": ("ตะวันออกเฉียงใต้ คู่กับ H2", "South-east with H2")})
step(P3, TS, "① Strange Seeds 1: อิงเหนือของลาน", "① Strange Seeds 1: by the arena's north",
     "Stoneringer 2 + Strange Seeds: วงลง DPS 4 คน หรือ T/H 4 คน\nspread ทิ้งวงตามทิศของลาน (เหนือของแผนที่: marker ใต้ดินช่วยได้)\n"
     "macro: MT/D3 ตะวันตกเฉียงเหนือ / ST/D4 ตะวันออกเฉียงเหนือ / H1/D1 ตะวันตกเฉียงใต้ / H2/D2 ตะวันออกเฉียงใต้",
     "Stoneringer 2 + Strange Seeds: circles on the four DPS or on the four T/H\nSpread and drop them by the arena's directions (map north: the underground markers help)\n"
     "The macro: MT/D3 north-west / ST/D4 north-east / H1/D1 south-west / H2/D2 south-east",
     strict=True, pic=66, scene=S.g66(), says=TS66[0], says_en=TS66[1])
step(P3, TS, "② Swing + เส้นจากเมล็ด", "② The Swing + the seeds' lines",
     "วงลงแล้วยิงเส้น 8 ทาง พร้อมกับ Brutish Swing\nภาพนี้: Blade: วิ่งเข้าช่อง safe ในวงเป้าบอส\n\n"
     "Blade + ทิ้งไกล: วิ่งเข้าไม่ทันง่าย: เตรียม Sprint ไว้",
     "The circles land and fire lines eight ways, together with Brutish Swing\nHere: the blade: run into the safe gap inside the target ring\n\n"
     "Blade + a far drop: easy to be late: have Sprint ready",
     strict=False, pic=67, scene=S.g67(),
     refs=[F("strange-swing", 1719, "Strange Seeds + Brutish Swing: เส้น 8 ทาง + ท่าของอาวุธพร้อมกัน", "Strange Seeds + Brutish Swing: eight-way lines and the weapon's attack together")])
step(P3, TS, "③ Lashing Lariat + Strange Seeds 2", "③ Lashing Lariat + Strange Seeds 2",
     "Lashing Lariat ทันที + วงรอบที่ 2 ลงอีก 4 คน (คนที่รอบแรกไม่โดน)",
     "Lashing Lariat at once + the second circles on the other four (those without one the first time)",
     strict=True, pic=68, scene=S.g68())
TS69 = says({"MT": ("หน้าบอส ซ้าย", "Front of the boss, left"), "D1": ("หน้าบอส ซ้าย", "Front of the boss, left"),
             "ST": ("หน้าบอส ขวา", "Front of the boss, right"), "D2": ("หน้าบอส ขวา", "Front of the boss, right"),
             "H1": ("ไกลบอส ซ้าย", "Far from the boss, left"), "D3": ("ไกลบอส ซ้าย", "Far from the boss, left"),
             "H2": ("ไกลบอส ขวา", "Far from the boss, right"), "D4": ("ไกลบอส ขวา", "Far from the boss, right")})
step(P3, TS, "④ Strange Seeds 2: บอสเป็นเหนือ", "④ Strange Seeds 2: the boss as north",
     "Lariat ลงแล้ว: นับที่ที่บอสอยู่เป็นทิศเหนือ แล้ว spread ทิ้งวง\nmacro: MT/D1 ST/D2 (ฝั่งบอส) / H1/D3 H2/D4 (ฝั่งไกล)",
     "After the Lariat: take the boss's place as north, then spread and drop\nThe macro: MT/D1 ST/D2 (the boss's side) / H1/D3 H2/D4 (the far side)",
     strict=True, pic=69, scene=S.g69(), says=TS69[0], says_en=TS69[1])
step(P3, TS, "⑤ Swing ครั้งที่ 2", "⑤ The second Swing",
     "อาวุธที่เหลือ: ท่าที่รอบแรกไม่ได้ใช้\nภาพนี้: Club: ออกนอกวง (safe ด้านนอก)",
     "The other weapon: the attack not used the first time\nHere: the club: out of the circle (safe outside)",
     strict=False, pic=70, scene=S.g70())
step(P3, TS, "⑥ Slaminator: Tank รับ tower", "⑥ Slaminator: a tank takes the tower",
     "Slaminator อีกครั้ง: Tank ที่ได้รับหน้าที่ใช้ invuln เข้า tower คนเดียว\nภาพนี้: ST เข้า",
     "Slaminator again: the tank on duty takes the tower alone with an invuln\nHere: ST goes in",
     strict=["ST"], pic=71, scene=S.g71())

step(P3, "Special Bombarian Special", "enrage", "The enrage",
     "Special Bombarian Special: ร่ายหมดเวลา (enrage)\nฆ่าบอสให้ได้ก่อนร่ายจบ\n\n"
     "ถ้าใช้ LB2 ช่วงกลางแล้ว: LB3 เต็มราว Brutal Impact ก่อน enrage ใช้ได้เลย",
     "Special Bombarian Special: the enrage cast\nKill the boss before it ends\n\n"
     "If LB2 was used in phase 2, LB3 is full around the Brutal Impact before the enrage: fire it there",
     strict=False)
step(P3, "DPS check", "HP บอสและ LB", "Boss HP and LB",
     "เกณฑ์ผ่าน: ตอน Powerslam (จบช่วงกลาง) HP บอสเหลือไม่เกิน 47-48%\nอย่าโดน Damage Down หรือตายในช่วงแรกและช่วงกลาง\n\n"
     "LB ใช้ 2 ครั้ง (Melee LB):\nLB2: ช่วงกลาง ราว Abominable Blink ของ Demolition Deathmatch\nLB3: ช่วงหลัง ราว Brutal Impact ก่อน enrage\n"
     "LB2 ราว 720,000 / LB3 ราว 1,150,000: รวมราว 1,800,000\n\nบอสร่าย enrage แล้ว: หยุด combo ยิง LB3 เลย",
     "The pass mark: at Powerslam (the end of phase 2) the boss is at 47-48% HP or less\nNo Damage Down and no deaths in phases 1 and 2\n\n"
     "Two LBs (melee LB):\nLB2: phase 2, around Abominable Blink in Demolition Deathmatch\nLB3: phase 3, around the Brutal Impact before the enrage\n"
     "LB2 about 720,000 / LB3 about 1,150,000: about 1,800,000 in all\n\nIf the enrage is already casting, break your combo and fire LB3",
     strict=False)

# ------------------------------------------------------------------ guide
# NOTE is held under 1000 characters (the guides table's check), in both languages.
NOTE = ('แผนตาม game8 (macro แบบ Sari) / footage จากวิดีโอ Nukemaru\n'
        'Marker: preset ของ xivjpraids (ดู 2 ขั้นแรก)\n'
        '\n'
        'Sinister Seeds: marker MT/D3 ตะวันตกเฉียงเหนือ · ST/D4 ตะวันออกเฉียงเหนือ · H1/D1 ตะวันตกเฉียงใต้ · D2/H2 ตะวันออกเฉียงใต้\n'
        'stack 4:4: กลุ่ม MT ตะวันตก / กลุ่ม ST ตะวันออก\n'
        'Glower Power: D1 ★ D2 / MT ST / H1 H2 / D3 D4\n'
        'Pulp Smash (ตามหน้าบอส): D3 MT D4 / H1 ★ H2 / D1 ST D2\n'
        '\n'
        'Demolition (Sari): เส้นผนังด้านสั้น D3 / ด้านยาว D4\n'
        'ทิ้ง 1,3 | 2,4: T/H (2) | b · D1 D2 (1) | a · D3 (3) | c หรือ (4) | a · D4 (5) | e\n'
        'stack คู่: MT·D1 (1) · ST·D2 (2) · H1·D3 (3) หรือ (4) · H2·D4 (5)\n'
        '\n'
        'Debris: เส้น D3 เหนือ · H1 ตะวันตก · H2 ตะวันออก · D4 ใต้\n'
        'stack คู่: MT/D3 เหนือ · H1/D1 ตะวันตก · H2/D2 ตะวันออก · ST/D4 ใต้\n'
        'Strange Seeds 1 (เหนือของลาน): MT/D3 ST/D4 / H1/D1 H2/D2\n'
        'Strange Seeds 2 (บอสเป็นเหนือ): MT/D1 ST/D2 / H1/D3 H2/D4\n'
        'Slaminator: Tank ใช้ invuln รับคนเดียว (ครั้งแรก MT)')
NOTE_EN = ("Plan: game8 (the Sari macro); footage: Nukemaru's video\n"
           "Waymarks: xivjpraids' preset (the first two steps)\n"
           '\n'
           'Sinister Seeds markers: MT/D3 NW · ST/D4 NE · H1/D1 SW · D2/H2 SE\n'
           '4:4 stacks: MT group west / ST group east\n'
           'Glower Power: D1 ★ D2 / MT ST / H1 H2 / D3 D4\n'
           "Pulp Smash (by the boss's facing): D3 MT D4 / H1 ★ H2 / D1 ST D2\n"
           '\n'
           'Demolition (Sari): short-wall tether D3 / long-wall D4\n'
           'Drops 1,3 | 2,4: T/H (2) | b · D1 D2 (1) | a · D3 (3) | c or (4) | a · D4 (5) | e\n'
           'Pairs: MT·D1 (1) · ST·D2 (2) · H1·D3 (3) or (4) · H2·D4 (5)\n'
           '\n'
           'Debris tethers: D3 north · H1 west · H2 east · D4 south\n'
           'Pairs: MT/D3 north · H1/D1 west · H2/D2 east · ST/D4 south\n'
           'Strange Seeds 1 (arena north): MT/D3 ST/D4 / H1/D1 H2/D2\n'
           'Strange Seeds 2 (boss as north): MT/D1 ST/D2 / H1/D3 H2/D4\n'
           'Slaminator: one tank alone with an invuln (MT the first time)')

BODY = [("Fending", "PLD WAR DRK GNB", ("Jacket", "057229"), ("Brais", "057753")),
        ("Maiming", "DRG RPR", ("Jacket", "057230"), ("Brais", "057754")),
        ("Striking", "MNK SAM BST", ("Vest", "057233"), ("Breeches", "057757")),
        ("Aiming", "BRD MCH DNC", ("Jerkin", "057231"), ("Brais", "057755")),
        ("Scouting", "NIN VPR", ("Vest", "057232"), ("Breeches", "057756")),
        ("Healing", "WHM SCH AST SGE", ("Coat", "057228"), ("Brais", "057752")),
        ("Casting", "BLM SMN RDM PCT", ("Coat", "057227"), ("Brais", "057751"))]
pieces = []
for kind, jobs, *slots in BODY:
    for nm, ic in slots:
        pieces.append({"name": f"Babyface Champion's {nm} of {kind}", "job": jobs, "icon_src": ICON(f"ui/icon/{ic[:3]}000/{ic}_hr1.tex")})
HHIHWI = {"map": {"map": "x6t1/00", "size": 180, "x": 8.7, "y": 13.4, "label": "Hhihwi"},
          "say": "จุดแลก: Hhihwi ใน Solution Nine (X: 8.7 Y: 13.4)", "say_en": "Where to exchange: Hhihwi in Solution Nine (X: 8.7 Y: 13.4)"}
rewards = [
    {"kind": "token", "name": "AAC Illustrated: CW Edition III", "icon_src": ICON("ui/icon/026000/026459_hr1.tex"),
     "say": "ได้ 1 เล่มเมื่อเคลียร์ (การันตี)\n\nแลกที่ Hhihwi (Arcadion Relic Exchange) ใน Solution Nine (X: 8.7 Y: 13.4)\n"
            "ตัว / ขา Babyface Champion's IL760: 6 เล่ม ต่อชิ้น\nEvercharged Twine: 4 เล่ม\nEvercharged Ester: 4 เล่ม\nAAC Illustrated: CW Edition IV 1 เล่ม แลกเป็นเล่มนี้ได้ 1 เล่ม",
     "say_en": "Every clear gives 1 (guaranteed)\n\nExchange them with Hhihwi (Arcadion Relic Exchange) in Solution Nine (X: 8.7 Y: 13.4)\n"
               "Babyface Champion's body / legs, IL760: 6 per piece\nEvercharged Twine: 4\nEvercharged Ester: 4\nOne AAC Illustrated: CW Edition IV can be traded for one of these",
     "pics": [HHIHWI]},
    {"kind": "other", "name": "Babyface Champion's Chest / Leg Gear Coffer (IL 760)", "ilvl": 760,
     "icon_src": ICON("ui/icon/026000/026559_hr1.tex"),
     "say": "หีบมีกล่องอุปกรณ์ ตัว 1 กล่อง / ขา 1 กล่อง (ทอยของ)\nเปิดแล้วได้ชิ้นของอาชีพตัวเอง IL760\nหรือแลกด้วย AAC Illustrated: CW Edition III 6 เล่ม ต่อชิ้น\nแตะไอคอนเพื่อดูชื่อชิ้น",
     "say_en": "The chest holds one body and one leg gear coffer (rolled for)\nOpening one gives your job's IL760 piece\nOr exchange 6 AAC Illustrated: CW Edition III per piece\nTap an icon for the piece's name",
     "pieces": pieces},
    {"kind": "other", "name": "Evercharged Twine", "icon_src": ICON("ui/icon/021000/021691_hr1.tex"),
     "say": "หีบมี 1 ชิ้น (ทอยของ) หรือแลกด้วย AAC Illustrated: CW Edition III 4 เล่ม\nใช้อัปเกรดชุด Historia (หัว ตัว มือ ขา เท้า IL750) เป็น Augmented Historia (IL760)",
     "say_en": "The chest holds 1 (rolled for), or exchange 4 AAC Illustrated: CW Edition III\nUpgrades Historia armour (head, body, hands, legs, feet, IL750) to Augmented Historia (IL760)"},
    {"kind": "other", "name": "Evercharged Ester", "icon_src": ICON("ui/icon/027000/027639_hr1.tex"),
     "say": "หีบมี 1 ชิ้น (ทอยของ) หรือแลกด้วย AAC Illustrated: CW Edition III 4 เล่ม\nใช้อัปเกรดอาวุธ Historia (IL750) เป็น Augmented Historia (IL760)",
     "say_en": "The chest holds 1 (rolled for), or exchange 4 AAC Illustrated: CW Edition III\nUpgrades a Historia weapon (IL750) to Augmented Historia (IL760)"},
]

MAP = lambda x, y, label: {"map": "x6t1/00", "size": 180, "x": x, "y": y, "label": label}
guide = {
    "slug": "m7s", "short": "M7S", "sort": 7,
    "name": "Brute Abombinator · AAC Cruiserweight M3 (Savage)",
    "category": "savage", "expansion": "Dawntrail", "patch": "7.2",
    "source_name": "game8", "source_url": "https://game8.jp/ff14/681274",
    "content_key": "leg:1024",
    "note": NOTE, "en": {"note": NOTE_EN},
    "req": {"level": 100, "ilvl": 740, "party": 8, "minutes": 90,
            "unlock": "ทำเควสต์ชุด AAC Light-heavyweight (normal) ให้จบก่อน\n"
                      "เริ่มที่ A New Challenger Appears จาก stylish stranger ใน Solution Nine (X: 19.1 Y: 18.8)\n"
                      "จบที่ The Neoteric Witch\n"
                      "ปลดล็อก AAC Cruiserweight (normal): เควสต์ Souls under Siege จาก Yaana ใน Solution Nine (X: 22.2 Y: 16.6)\n"
                      "เคลียร์ AAC Cruiserweight (normal) ให้ครบ: เควสต์สุดท้าย The Lone Wolf\n"
                      "แล้วคุยกับ Gabbro ที่ Solution Nine (X: 22.3 Y: 17.1)\n"
                      "M7S เข้าได้หลังเคลียร์ AAC Cruiserweight M2 (Savage)",
            "unlock_en": "Finish the AAC Light-heavyweight (normal) quests first\n"
                         "They start with A New Challenger Appears from the stylish stranger in Solution Nine (X: 19.1 Y: 18.8)\n"
                         "and end with The Neoteric Witch\n"
                         "Unlock AAC Cruiserweight (normal): the quest Souls under Siege from Yaana in Solution Nine (X: 22.2 Y: 16.6)\n"
                         "Finish AAC Cruiserweight (normal): the last quest is The Lone Wolf\n"
                         "then talk to Gabbro in Solution Nine (X: 22.3 Y: 17.1)\n"
                         "M7S opens once AAC Cruiserweight M2 (Savage) is cleared",
            "unlock_pics": [{"map": MAP(19.1, 18.8, "stylish stranger"),
                             "say": "Solution Nine (X: 19.1 Y: 18.8) — stylish stranger", "say_en": "Solution Nine (X: 19.1 Y: 18.8) — stylish stranger"},
                            {"map": MAP(22.2, 16.6, "Yaana"),
                             "say": "Solution Nine (X: 22.2 Y: 16.6) — Yaana", "say_en": "Solution Nine (X: 22.2 Y: 16.6) — Yaana"},
                            {"map": MAP(22.3, 17.1, "Gabbro"),
                             "say": "Solution Nine (X: 22.3 Y: 17.1) — Gabbro", "say_en": "Solution Nine (X: 22.3 Y: 17.1) — Gabbro"}]},
    "macro_en": MACRO_EN, "macro_ja": MACRO_JA,
    "xref_name": "xivjpraids.com", "xref_url": "https://xivjpraids.com/7.0_dawntrail/savage_raids/m7s/",
}

defaults = {"frame": [1, 1], "bg": S.BG, "arena": dict(S.ARENA1),
            "iconSize": 5.4, "markSize": 5.0, "bossSize": 7.5, "ring": 5.0}

data = {"guide": guide, "defaults": defaults, "steps": steps, "rewards": rewards}
json.dump(data, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("steps", len(steps), "scenes", sum(1 for s in steps if s["scene"]), "refs", sum(len(s.get("refs", [])) for s in steps))
print("note", len(NOTE), len(NOTE_EN))
if MISSING:
    print("footage not made yet:", ", ".join(MISSING))
