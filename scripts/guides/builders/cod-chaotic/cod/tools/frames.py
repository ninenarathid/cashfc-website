"""Footage pictures for the Cloud of Darkness (Chaotic), from Nukemaru's guide video (bY5QzWSGGrc): a wide crop,
every Japanese text and player name blurred, our own gold ring or arrow and a Thai label.
All coordinates below are in the full 1920x1080 frame; the crop's origin is taken off for the spec.
usage (repo root): python -I scripts/guides/builders/cod-chaotic/cod/tools/frames.py [name ...]
"""
import json
import os
import subprocess
import sys

VIDEO = "bY5QzWSGGrc"
BY = "Nukemaru"
HERE = os.path.dirname(os.path.abspath(__file__))
SPECS = os.path.join(HERE, "..", "specs")
WORK = "scripts/guides/.work/cod-chaotic"
OUT = "scripts/guides/data/frames/cod-chaotic"
FF = "scripts/guides/.work/ffm/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe"

L = lambda x, y, lines: {"t": "label", "at": [x, y], "lines": lines}
RG = lambda x, y, r: {"t": "ring", "at": [x, y], "r": r}
AR = lambda a, b: {"t": "arrow", "from": list(a), "to": list(b)}

# name: (second, crop [x, y, w, h], blur boxes, marks, caption th, caption en)
F = {
    "blade-stances": (45, (270, 0, 1590, 765), [
        (40, 20, 420, 70), (330, 110, 260, 170), (1400, 20, 160, 80), (1500, 120, 180, 120), (920, 380, 360, 65),
        (540, 400, 170, 60), (540, 490, 240, 140), (300, 640, 200, 125), (550, 685, 545, 75), (1300, 400, 170, 60),
        (1440, 505, 340, 50), (1420, 555, 300, 110), (1200, 725, 200, 40), (1105, 685, 550, 75), (1660, 700, 200, 70),
        (1780, 0, 140, 300)],
        [L(290, 15, ["สองมือไขว้กัน"]), L(560, 672, ["ยกมือซ้าย"]), L(1110, 672, ["ยกมือขวา"])],
        "Blade of Darkness: ท่าของบอส 3 แบบ สองมือไขว้ / ยกมือซ้าย / ยกมือขวา",
        "Blade of Darkness: the boss's three stances, hands crossed / left arm up / right arm up"),
    "blade-crescent": (60, (0, 0, 1560, 700), [
        (30, 400, 510, 80), (530, 415, 250, 50), (830, 400, 300, 150), (960, 20, 180, 45), (960, 190, 180, 80),
        (1190, 500, 370, 200), (660, 520, 160, 40)],
        [RG(450, 100, 80), L(600, 30, ["มือเดียว: AoE วงใหญ่", "เหลือช่องปลอดภัยข้างมืออีกข้าง"])],
        "Blade of Darkness มือเดียว: AoE วงใหญ่ เหลือช่องปลอดภัยข้างมืออีกข้าง (มีแบบกลับซ้ายขวา)",
        "Blade of Darkness, one arm: a huge AoE leaving a safe gap by the other hand (it also comes mirrored)"),
    "grim-poses": (120, (30, 0, 1840, 645), [
        (380, 30, 200, 80), (1300, 30, 220, 80), (540, 290, 180, 190), (320, 100, 180, 40), (1380, 140, 200, 290),
        (980, 455, 90, 40), (1460, 530, 180, 60)],
        [L(60, 25, ["มือซ้ายมาด้านหน้า", "AoE ออกด้านหลังเรา"]), L(1000, 25, ["มือซ้ายไปด้านหลัง", "AoE ออกด้านหน้าเรา"])],
        "Grim Embrace: ดูท่าบอสตอนให้ debuff มือซ้ายมาหน้า = AoE ออกหลังเรา / มือซ้ายไปหลัง = AoE ออกหน้าเรา",
        "Grim Embrace: read the pose as the debuff goes out; left hand forward = AoE to your back / left hand back = to your front"),
    "grim-edge": (210, (600, 0, 1200, 700), [
        (600, 430, 90, 50), (1040, 450, 140, 40), (930, 510, 90, 40), (1190, 510, 160, 190), (640, 640, 80, 40),
        (1720, 460, 80, 100), (1760, 20, 40, 200)],
        [RG(956, 474, 70), L(640, 30, ["ไปขอบนอกก่อน debuff หมด", "ทิ้ง AoE ออกนอกสนาม"])],
        "Grim Embrace: ไปขอบนอกก่อน debuff หมด แล้วทิ้ง AoE ออกไปนอกสนาม",
        "Grim Embrace: be at the edge before the debuff ends and send the AoE out of the arena"),
    "volley": (240, (0, 0, 1500, 600), [
        (860, 285, 380, 35), (520, 420, 120, 40), (780, 370, 340, 160), (1100, 0, 160, 50), (1190, 510, 180, 90),
        (1290, 460, 130, 70)],
        [RG(430, 200, 240), L(760, 20, ["cloudlet ที่ขอบสนาม", "ยิงลำแสงตรงตามลำดับที่สว่าง"])],
        "Razing-volley Particle Beam: cloudlet โผล่ที่ขอบสนาม แล้วยิงลำแสงตรง 4 นัดตามลำดับที่สว่าง",
        "Razing-volley Particle Beam: cloudlets on the edge fire four straight beams in the order they lit"),
    "aero4": (330, (440, 0, 1100, 760), [
        (870, 270, 200, 100), (530, 410, 140, 220), (1190, 500, 220, 260), (1370, 270, 130, 70), (570, 630, 110, 50),
        (710, 680, 110, 40)],
        [RG(956, 310, 130), L(470, 20, ["Aero IV: วงกลางสนาม", "อยู่ในวง = ตายทันที"])],
        "Aero IV: วงกลางสนามโผล่แป๊บเดียว อยู่ในวง = ตายทันที แล้ว knockback ออกจากกลาง",
        "Aero IV: the circle in the middle shows only briefly; inside it you die, then a knockback from the middle"),
    "death4": (360, (300, 0, 1260, 700), [
        (520, 410, 140, 230), (300, 250, 140, 60), (840, 190, 120, 70), (700, 0, 120, 50), (840, 460, 180, 80),
        (1190, 510, 180, 190), (1090, 510, 110, 40)],
        [RG(650, 400, 130), L(900, 20, ["Death IV: ดูดเข้ากลาง", "วงกลาง แล้วโดนัท"])],
        "Death IV: ดูดทุกคนเข้ากลางสนาม ตามด้วย AoE วงกลางที่กลาง แล้วโดนัท",
        "Death IV: everyone is pulled to the middle, then a circle there, then a donut"),
    "rapid": (450, (0, 0, 1560, 620), [
        (370, 340, 100, 40), (510, 320, 100, 40), (530, 410, 140, 60), (710, 450, 100, 40), (850, 400, 280, 60),
        (870, 470, 180, 50), (1050, 520, 80, 40), (1190, 500, 220, 120), (870, 60, 140, 40), (1370, 390, 80, 40)],
        [RG(200, 100, 140), L(440, 20, ["stack เส้นต่อ alliance", "MT ST ยืนหน้าสุด"])],
        "Rapid-sequence Particle Beam: stack เส้นลงแต่ละ alliance MT ST ยืนหน้าสุด (แผนผังมุมซ้ายบน)",
        "Rapid-sequence Particle Beam: a line stack on each alliance, MT and ST in front (the plan at the top left)"),
    "flare": (570, (380, 0, 1520, 760), [
        (510, 70, 170, 80), (1650, 200, 180, 80), (890, 420, 130, 80), (540, 400, 120, 230), (630, 400, 150, 50),
        (700, 460, 320, 50), (1190, 470, 170, 290), (1720, 430, 170, 140), (1040, 420, 100, 60), (1790, 20, 110, 120),
        (1060, 0, 140, 40)],
        [L(500, 60, ["A: มุมตะวันตก"]), L(1440, 190, ["C: มุมตะวันออก"]), L(860, 410, ["B: มุมใต้"])],
        "Flare: คนโดน A ไปมุมตะวันตก / B มุมใต้ / C มุมตะวันออก คนอื่นอยู่ที่เท้าบอส",
        "Flare: targets go A to the west corner / B south / C east; everyone else at the boss's feet"),
    "break4": (660, (40, 0, 1480, 640), [
        (750, 160, 380, 40), (530, 420, 200, 50), (830, 490, 120, 40), (910, 270, 300, 160), (1370, 260, 160, 80),
        (1190, 500, 330, 140), (1230, 10, 140, 40)],
        [AR((600, 180), (470, 220)), L(560, 20, ["ตาที่ขอบสนาม + บอส", "gaze พร้อมกัน หันไปขอบที่ว่าง"])],
        "Break IV: ตา (sinister eye) โผล่ที่ขอบ ใช้ gaze พร้อมบอส หันหน้าไปขอบที่ไม่มีอะไร",
        "Break IV: sinister eyes on the edge gaze together with the boss; face an empty edge"),
    "deluge2": (750, (300, 0, 1300, 700), [
        (530, 420, 240, 50), (700, 480, 240, 50), (880, 480, 240, 70), (420, 170, 180, 120), (920, 230, 180, 100),
        (560, 570, 140, 60), (700, 590, 200, 40), (1190, 510, 260, 190), (540, 0, 120, 40)],
        [AR((900, 150), (1250, 330)), L(330, 20, ["Deluge ครั้งที่ 2: พื้นเปลี่ยน", "เป็นทางเดิน # กับเกาะ"])],
        "Deluge of Darkness ครั้งที่ 2: raid-wide แล้วพื้นเปลี่ยนเป็นทางเดิน # (เส้นแดง) กับเกาะ 2 ข้าง",
        "Deluge of Darkness 2: a raid-wide, then the floor turns into the # of walkways (red outline) and two islands"),
    "towers-in": (1410, (140, 0, 1620, 720), [(1190, 590, 160, 130), (900, 30, 120, 40), (850, 610, 260, 110)],
        [RG(370, 490, 70), L(150, 620, ["Particle Concentration: tower 4 แบบ"])],
        "Particle Concentration: tower 1 คนกับ 2 คน ที่ 4 มุมของวงใน มี 4 แบบ (แผนผังของ Nukemaru)",
        "Particle Concentration: one- and two-player towers at the four inner corners, four layouts (Nukemaru's plan)"),
    "gloom-donut": (975, (300, 0, 1300, 700), [
        (740, 155, 400, 45), (830, 285, 280, 45), (300, 320, 70, 40), (530, 415, 180, 90), (1110, 435, 180, 50),
        (950, 485, 220, 55), (830, 610, 120, 45), (1190, 500, 260, 200), (790, 10, 100, 40), (1190, 225, 140, 50)],
        [AR((640, 130), (720, 250)), L(320, 20, ["Ghastly Gloom: หมอกเป็นวง", "รอบบอส = โดนัท"])],
        "Ghastly Gloom: หมอกเป็นวงรอบตัวบอสกลาง = โดนัท เข้าใกล้บอส",
        "Ghastly Gloom: a ring of mist round the Cloud of Darkness = the donut; get in close"),
    "third-art": (840, (60, 0, 1780, 770), [
        (70, 330, 500, 90), (330, 170, 230, 140), (950, 250, 220, 100), (1300, 280, 150, 60), (950, 330, 490, 90),
        (490, 580, 200, 130), (580, 640, 300, 60), (490, 720, 490, 50), (1390, 660, 200, 100), (1390, 730, 450, 40),
        (980, 430, 410, 340), (560, 180, 390, 140), (1760, 0, 80, 300)],
        [L(80, 50, ["มือเดียวเรือง"]), L(960, 50, ["ตัวเรือง"]), L(500, 430, ["มือเดียวเรือง"]), L(1400, 430, ["สองมือเรือง"])],
        "Third Art of Darkness: ดูเอฟเฟกต์บน stygian shadow มือเดียว = ครึ่งฝั่งนั้น / ตัว = spread / สองมือ = คู่",
        "Third Art of Darkness: read the glow on the stygian shadow; one hand = that half / body = spread / both hands = pairs"),
    "third-spread": (870, (90, 0, 1690, 720), [
        (1280, 40, 230, 120), (1280, 650, 230, 70), (380, 160, 260, 50), (100, 430, 260, 60), (400, 390, 260, 60),
        (710, 400, 190, 100), (340, 460, 240, 50), (380, 630, 460, 50), (580, 490, 120, 40), (960, 230, 100, 110),
        (950, 530, 80, 80)],
        [L(1300, 45, ["ด้านนอก"]), L(1300, 625, ["ด้านใน"]), L(110, 90, ["ตัวเรือง = spread 6 ทิศ"])],
        "Third Art: spread 6 ทิศ หันออกด้านนอก ลำแสงจะไม่โดนวงใน (แผนผังของ Nukemaru)",
        "Third Art: spread six ways towards the outside so the beams miss the inner group (Nukemaru's plan)"),
    "third-pairs": (900, (180, 0, 1630, 720), [
        (450, 40, 220, 130), (440, 650, 210, 70), (1270, 160, 220, 40), (990, 370, 180, 120), (1270, 460, 190, 40),
        (1590, 470, 200, 140), (1290, 630, 250, 40), (1510, 500, 100, 40), (1390, 570, 140, 40), (890, 290, 120, 60),
        (710, 480, 180, 50)],
        [L(450, 45, ["ด้านนอก"]), L(450, 625, ["ด้านใน"]), L(1010, 90, ["สองมือเรือง = คู่ 2 คน ×3"])],
        "Third Art: คู่ MT·H2 / D1·D3 / D2·D4 ถ้าคู่ยืนในวงเป้าทั้ง 2 คน จะโดน 2 ลำ",
        "Third Art: pairs MT·H2 / D1·D3 / D2·D4; if both of a pair stand in its circle, two beams come"),
    "atomos": (1065, (300, 0, 1300, 760), [
        (1020, 450, 190, 70), (790, 130, 330, 45), (530, 415, 160, 90), (970, 525, 90, 55), (1190, 505, 260, 220),
        (670, 235, 100, 45), (710, 345, 100, 45)],
        [AR((900, 300), (1060, 440)), L(320, 20, ["ซากของ Atomos (วงม่วงบนพื้น)", "อย่าแตะ"])],
        "ซากของ Atomos: วงม่วงบนพื้นตรงที่ Atomos ตาย อย่าแตะ (คนวงนอกใช้กลับเข้าวงในได้)",
        "Atomos remains: a purple patch where an Atomos died; don't touch it (the outer group can use it to get back in)"),
    "thorn-out": (1125, (300, 0, 1300, 760), [
        (530, 410, 240, 90), (700, 480, 260, 45), (1060, 170, 140, 50), (920, 350, 160, 60), (1280, 340, 180, 100),
        (1020, 490, 140, 60), (1190, 500, 180, 260)],
        [RG(620, 430, 170), L(820, 20, ["พื้นหนามจาก seed", "ดึงสายไปทางขอบนอก"])],
        "Thorny Vine: seed กลายเป็นพื้นหนาม สายเชื่อมคนที่ใกล้ที่สุด ดึงไปทางขอบนอกจนขาด",
        "Thorny Vine: seeds leave thorn patches that tether the closest player; stretch it towards the edge until it breaks"),
    "diffusive": (1170, (20, 0, 1880, 740), [
        (180, 150, 140, 80), (810, 280, 150, 90), (350, 200, 460, 45), (990, 460, 620, 45), (540, 240, 160, 50),
        (500, 310, 200, 50), (1440, 590, 300, 45), (800, 310, 360, 45), (530, 410, 240, 90), (60, 50, 120, 60),
        (1800, 0, 100, 140)],
        [L(170, 140, ["ลูกกลมดำหมุนรอบบอส", "= Diffusive-force: spread"]), L(1000, 540, ["แสงสีส้มคลุมบอส", "= Chaos-condensed: stack"])],
        "Diffusive-force / Chaos-condensed: ลูกกลมดำหมุนรอบบอส = spread / แสงสีส้มคลุมบอส = stack",
        "Diffusive-force / Chaos-condensed: black orbs circling the boss = spread / an orange glow over it = stack"),
    "pivot": (1680, (300, 0, 1260, 740), [(530, 410, 260, 80), (1190, 490, 180, 250), (1060, 0, 140, 40), (850, 680, 120, 50)],
        [RG(830, 200, 160), L(320, 20, ["เดินตามลำแสง", "ทีละช่อง T > H > D"])],
        "Active-pivot: ฝั่งที่ลำแสงหมุนเข้ามา เดินตามทีละช่อง T > H > D (แผนผังของ Nukemaru)",
        "Active-pivot: on the side the beam turns into, follow it one tile at a time, T > H > D (Nukemaru's plan)"),
    "looming": (1725, (0, 0, 1500, 690), [(740, 10, 760, 55), (530, 420, 200, 140), (690, 485, 290, 50), (990, 495, 140, 45),
        (750, 350, 140, 60), (1190, 505, 260, 185), (1380, 320, 120, 90)],
        [RG(580, 175, 180), L(800, 80, ["Looming Chaos: วงในกับวงนอก", "สลับที่ตามแผนผัง"])],
        "Looming Chaos: raid-wide แล้ววงในกับวงนอกสลับที่ (แผนผังของ Nukemaru ในวิดีโอยืนไม่ตรงแผน)",
        "Looming Chaos: a raid-wide, then inner and outer swap (Nukemaru's plan; the footage itself is off-plan)"),
    "excruciate": (1260, (300, 0, 1260, 700), [
        (600, 230, 240, 60), (530, 410, 240, 200), (700, 470, 200, 60), (820, 430, 200, 50), (960, 350, 200, 60),
        (1190, 500, 180, 200), (1340, 150, 140, 60), (1060, 430, 120, 50)],
        [RG(720, 330, 130), L(1000, 20, ["Excruciate:", "tank buster แรง"])],
        "Excruciate: tank buster แรงใส่ Tank ที่ enmity สูงสุด เปิด mitigate รับ",
        "Excruciate: a heavy tank buster on the top-enmity tank; mitigate it"),
    "feint": (1950, (60, 40, 1720, 640), [(1190, 490, 180, 150), (980, 170, 140, 50)],
        [RG(600, 520, 110), L(80, 50, ["ทิ้ง AoE แรกชิดขอบช่อง", "ให้ Tank เข้าแทนได้ง่าย"])],
        "Feint Particle Beam: คนเป็นเป้าวิ่งตามเข็ม ทิ้ง AoE แรกชิดขอบช่อง Tank จะเข้าแทนได้ง่าย (แผนผังของ Nukemaru)",
        "Feint Particle Beam: the target runs clockwise and drops the first AoE at a tile's edge so the tank can step in (Nukemaru's plan)"),
}

REFS = {k: {"src": f"frames/cod-chaotic/{k}.webp", "say": v[4], "say_en": v[5], "by": BY,
            "url": f"https://youtu.be/{VIDEO}?t={v[0]}"} for k, v in F.items()}


def build(names):
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(SPECS, exist_ok=True)
    os.makedirs(f"{WORK}/fr", exist_ok=True)
    for name in names:
        t, (cx, cy, cw, ch), blur, marks, _, _ = F[name]
        src = f"{WORK}/fr/n-{t}.png"
        if not os.path.exists(src):
            subprocess.run([FF, "-hide_banner", "-loglevel", "error", "-y", "-ss", str(t), "-i", f"{WORK}/vid/nuke.mp4",
                            "-frames:v", "1", src], check=True)
        size = round(34 * cw / 1100)
        mk = []
        for m in marks:
            m = dict(m)
            for k in ("at", "from", "to"):
                if k in m:
                    m[k] = [m[k][0] - cx, m[k][1] - cy]
            if m["t"] == "label":
                m["size"] = size
            mk.append(m)
        spec = {"src": src, "out": f"{OUT}/{name}.webp", "crop": [cx, cy, cw, ch],
                "blur": [[x - cx, y - cy, w, h] for x, y, w, h in blur], "marks": mk, "width": 1000}
        p = os.path.join(SPECS, f"{name}.json")
        json.dump(spec, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        r = subprocess.run(["node", "scripts/guides/annotate-frame.cjs", p], capture_output=True, text=True)
        print(name, (r.stdout.strip() or r.stderr.strip()[:300])[-70:])


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    build(sys.argv[1:] or list(F))
