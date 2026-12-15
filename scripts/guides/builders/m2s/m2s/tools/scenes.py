"""Every scene of the M2S guide, redrawn from game8's strategy-board pictures (440x440, square).

x and y in % of the frame, sizes in % of the width. Measured on 5 % grid sheets (.work/m2s/grid) and checked
by laying ours over game8's at half strength (overlay.mjs) and on build.mjs's compare sheets.

The arena is game8's round floor (rose hexagons, a teal middle, eight white spokes): centre (49.8, 50), r 44.6.
Honey B. Lovely is the boss point. Everything else players watch is a plain shape, to be replaced by pixel
pictures later: hearts over heads (4 dots, pink = a heart, dark = none), the sweethearts of Loveseeker (pink
dots in a white ring), towers (red ring, salmon core), the groupbees of Alarm Pheromones (yellow dots in a red
ring), Poison Sting's marker (a crimson dot over a head), the debuff tags of Poison 'n' Pop ("25"/"45") and
Rotten Heart ("α12" ... "β1m").
"""
import math

R = lambda v: round(v, 2)

ORANGE = "#ff9f1a"
PINK = "#ff4fa3"
RED = "#e0453a"
GREEN = "#2f8f4a"
TEAL = "#7cc7c0"
SPOKE = "#f4eefa"
HEART_ON = "#ff6fb3"
HEART_OFF = "#1d1418"

C = (49.6, 50.2)  # the boss and the meeting of the spokes
ARENA = {"shape": "circle", "at": [49.8, 50], "r": 44.6, "fill": "#a8808a", "lines": False, "edge": "#f1dcef"}
WAYMARKS = {"A": [49.3, 24.0], "B": [81.0, 50.2], "C": [49.6, 76.5], "D": [18.8, 50.4],
            "1": [68.3, 32.2], "2": [67.8, 68.8], "3": [31.3, 67.8], "4": [31.0, 32.0]}


def off(c, ang, r):
    t = math.radians(ang)
    return (c[0] + math.sin(t) * r, c[1] - math.cos(t) * r)


def ang(p0, p1):
    return math.degrees(math.atan2(p1[0] - p0[0], -(p1[1] - p0[1]))) % 360


def line(p0, p1, c="#000000", wd=0.45, o=0.95, dash=False):
    s = {"t": "line", "from": [R(p0[0]), R(p0[1])], "to": [R(p1[0]), R(p1[1])], "c": c, "wd": wd, "o": o}
    if dash:
        s["dash"] = True
    return s


def circle(c, r, col=ORANGE, o=0.42, wd=0.3):
    return {"t": "circle", "at": [R(c[0]), R(c[1])], "r": R(r), "c": col, "o": o, "wd": wd}


def ring(c, r, col, wd=0.5, o=0.95):
    return {"t": "ring", "at": [R(c[0]), R(c[1])], "r": R(r), "c": col, "wd": wd, "o": o}


def dot(c, r, col, o=1.0):
    return {"t": "dot", "at": [R(c[0]), R(c[1])], "r": R(r), "c": col, "o": o}


def text(c, s, size=3.0, col="#ffffff"):
    return {"t": "text", "at": [R(c[0]), R(c[1])], "s": s, "size": size, "c": col}


def arrow(p0, p1, c="#ffffff", wd=0.8, o=0.98):
    return {"t": "arrow", "from": [R(p0[0]), R(p0[1])], "to": [R(p1[0]), R(p1[1])], "c": c, "wd": wd, "o": o}


def cone(at, d, spread, ln, c=ORANGE, o=0.5, wd=0.25):
    return {"t": "cone", "at": [R(at[0]), R(at[1])], "dir": R(d % 360), "spread": R(spread), "len": R(ln), "c": c, "o": o, "wd": wd}


def rect(at, w, h, rot=0, c=ORANGE, o=0.4, wd=0.25):
    return {"t": "rect", "at": [R(at[0]), R(at[1])], "w": R(w), "h": R(h), "rot": R(rot), "c": c, "o": o, "wd": wd}


def donut(at, r, r2, c=ORANGE, o=0.45):
    return {"t": "donut", "at": [R(at[0]), R(at[1])], "r": R(r), "r2": R(r2), "c": c, "o": o, "wd": 0.3}


# ------------------------------------------------------------------ the floor and the marks
def floor():
    """game8's floor: a teal middle and eight white spokes from the centre to the rim."""
    out = [circle(C, 17, TEAL, 0.55, 0.01)]
    for a in range(0, 360, 45):
        out.append(line(off(C, a, 4), off(C, a, 43.5), SPOKE, 0.3, 0.55))
    return out


def target(c=C, r=10):
    """The boss's red target ring."""
    return ring(c, r, RED, 0.55, 0.95)


def chevron(c, a, w=3.0, h=1.4, col="#ffb52e", wd=0.8, o=0.98):
    tip = off(c, a, h / 2)
    back = off(c, a + 180, h / 2)
    return [line(off(back, a + 90, w / 2), tip, col, wd, o), line(off(back, a - 90, w / 2), tip, col, wd, o)]


def chev2(c, a, w=3.0, h=1.4, edge="#f0a000", core="#fff6b0"):
    """game8's double yellow chevron pointing towards a."""
    out = []
    for d in (0, 1.3):
        p = off(c, a + 180, d)
        out += chevron(p, a, w, h, edge, 1.2, 0.9)
        out += chevron(p, a, w, h, core, 0.45, 0.98)
    return out


def stack(c, d=4.6):
    """game8's stack marker: double chevrons on four sides, all pointing at the stack."""
    out = []
    for a in (0, 90, 180, 270):
        out += chev2(off(c, a, d), a + 180)
    return out


def hearts(p, n, dy=-5.6, dx=0.0):
    """The four hearts over a head (or a group): n pink, the rest dark."""
    x0 = p[0] + dx - 1.5 * 3.4
    return [dot((x0 + i * 3.4, p[1] + dy), 1.25, HEART_ON if i < n else HEART_OFF) for i in range(4)]


def sweetheart(c):
    """A sweetheart crossing the floor in Loveseeker."""
    return [dot(c, 1.9, PINK), ring(c, 2.5, "#ffe3f1", 0.35, 0.95)]


def tower(c, r=6.0):
    """A tower: a red ring with a salmon core."""
    return [circle(c, r, "#d65a5a", 0.22, 0.01), ring(c, r, RED, 0.55), circle(c, r * 0.42, "#f2a48a", 0.85, 0.2), dot(c, r * 0.18, "#fff2e0")]


def bee(c):
    """A groupbee at the edge (Alarm Pheromones)."""
    return [dot(c, 1.9, "#ffd23f"), ring(c, 2.6, "#d0284f", 0.4, 0.95)]


def sting(c):
    """Poison Sting's marker over a head."""
    return [dot(c, 1.3, "#d0284f"), ring(c, 1.9, "#ffd0dc", 0.3, 0.95)]


def tag(c, s, col="#6a2a8a"):
    """A debuff tag over a head: Poison 'n' Pop's seconds, Rotten Heart's α/β and seconds."""
    w = 1.7 + 1.45 * len(s)
    return [rect(c, w, 3.2, 0, col, 0.95, 0.15), text(c, s, 2.3)]


def alpha(c, s):
    return tag(c, "α" + s, "#8a2f9e")


def beta(c, s):
    return tag(c, "β" + s, "#2a7a5a")


TOKEN = {"T": "#3a62c2", "H": "#2f7d3b", "D": "#c2453c"}


def token(c, k):
    """game8's generic role chip (a Tank, a Healer, a DPS: anybody of that role)."""
    return [rect(c, 4.2, 4.2, 0, TOKEN[k], 0.97, 0.2), text(c, k, 2.8)]


def roles(**kw):
    return {k: [R(v[0]), R(v[1])] for k, v in kw.items()}


def board(shapes=(), boss=C, ring_=True, **kw):
    """A scene on the round floor; the boss gets its target ring."""
    sh = floor() + list(shapes)
    if boss is not None and ring_:
        sh.append(target(boss))
    s = {"shapes": sh}
    if boss is not None:
        s["boss"] = [R(boss[0]), R(boss[1])]
    s.update(kw)
    return s


def spread(rs, r=12):
    return [circle(p, r, ORANGE, 0.42) for p in rs.values()]


# ================================================================== setup
def waymarks():
    return board((), boss=None)


# ================================================================== Venom + Tempting Twist / Honey Beeline
def twist():
    return board([donut(C, 56, 14, ORANGE, 0.5)])


TW_AOES = [(49.5, 15), (85, 50.2), (49.5, 85.5), (14.5, 50.2), (40, 43.5), (58.5, 43.5), (40, 57), (58.5, 57)]


def tw_aoes(col=ORANGE, o=0.42):
    return [circle(p, 16.5, col, o) for p in TW_AOES]


def twist_after():
    return board(tw_aoes(), boss=None)


TW_SPREAD = dict(D3=(28, 15.5), D4=(69, 13.5), MT=(23, 33), ST=(74.5, 32.5), D1=(20, 67.5), D2=(79.5, 67), H1=(29, 82.5), H2=(69, 85.5))


def twist_spread():
    return board(tw_aoes() + spread(TW_SPREAD), boss=None, roles=roles(**TW_SPREAD))


TW_PAIRS = dict(MT=(25, 32.5), D3=(28.5, 29), D4=(70, 29.5), ST=(73, 33), D1=(24, 70), H1=(29, 73.5), D2=(73, 71), H2=(70, 76.5))
TW_STACKS = [(27, 31), (71.5, 31.5), (26.5, 72), (71.5, 74)]


def twist_pairs(col=ORANGE):
    sh = tw_aoes(col)
    for p in TW_STACKS:
        sh += stack(p)
    return board(sh, boss=None, roles=roles(**TW_PAIRS))


def beeline():
    return board([rect((49.3, 50), 33.5, 110, 0, ORANGE, 0.45)])


BL_AOES = [(x, y) for x in (19, 80.5) for y in (19.5, 39.5, 59, 79)]


def bl_aoes():
    return [circle(p, 17, ORANGE, 0.42) for p in BL_AOES]


def beeline_after():
    return board(bl_aoes(), boss=None)


BL_SPREAD = dict(D3=(40.5, 13), D4=(56.5, 13.5), MT=(40.5, 34.5), ST=(57, 35.5), D1=(40.5, 61), D2=(57, 62), H1=(38.5, 85.5), H2=(56.5, 84.5))


def beeline_spread():
    return board(bl_aoes() + spread(BL_SPREAD), boss=None, roles=roles(**BL_SPREAD))


BL_PAIRS = dict(D3=(37.5, 31), MT=(41, 34.5), D4=(58, 31.5), ST=(57.5, 35), D1=(40, 60), H1=(38.5, 65.5), D2=(56.5, 60), H2=(59, 66))
BL_STACKS = [(39.5, 33), (57.5, 33.5), (39.5, 62.5), (57.5, 63)]


def beeline_pairs():
    sh = bl_aoes()
    for p in BL_STACKS:
        sh += stack(p)
    return board(sh, boss=None, roles=roles(**BL_PAIRS))


# ================================================================== Centerstage / Outerstage Combo
def combo_in():
    """Centerstage's first hit (Outerstage's last): a donut + cones to the cardinals: safe inside, on the diagonals."""
    sh = [donut(C, 56, 14, ORANGE, 0.42)] + [cone(C, d, 40, 75, ORANGE, 0.42) for d in (0, 90, 180, 270)]
    return board(sh)


def combo_cross():
    """The big cross: safe on the number markers."""
    return board([rect((48.75, 50), 29.5, 110, 0, ORANGE, 0.42), rect((50, 49.5), 110, 30, 0, ORANGE, 0.42)])


def combo_out():
    """Outerstage's first hit (Centerstage's last): a circle on the boss + cones to the diagonals: safe outside, on the cardinals."""
    sh = [circle(C, 13, ORANGE, 0.45)] + [cone(C, d, 40, 75, ORANGE, 0.42) for d in (45, 135, 225, 315)]
    return board(sh)


# ================================================================== Love Me Tender (1st Beat)
LMT_ROLES = dict(D3=(33, 20.5), ST=(34, 40), D1=(55, 38), MT=(32, 51.5), D4=(17, 60), H1=(86, 55.5), D2=(56, 71.5), H2=(40.5, 83.5))
LMT_HEARTS = dict(D3=3, ST=1, D1=1, MT=2, D4=2, H1=2, D2=1, H2=0)
LMT_TOWERS = [(35, 38.5), (55.5, 35), (16.5, 59), (83, 58), (55, 70), (35.5, 83)]


def lmt_towers():
    sh = []
    for p in LMT_TOWERS:
        sh += tower(p, 6.5)
    for k, p in LMT_ROLES.items():
        sh += hearts(p, LMT_HEARTS[k], -6.0, -1.5)
    return board(sh, roles=roles(**LMT_ROLES))


def loveseeker():
    return board([circle(C, 20.5, PINK, 0.42)])


SH19 = [(31.5, 14.5), (54.5, 23.5), (75.5, 33), (15, 41.5), (49.5, 44.5), (62, 46.5), (70.5, 54.5), (49.5, 59.5),
        (54.5, 68.5), (19.5, 70.5), (77, 73.5), (49.5, 78), (32, 82)]
LMT_STACK = dict(MT=(34.5, 52), ST=(39, 52), D1=(34.5, 57.5), D2=(39.5, 57.5))
LMT_FAR = dict(H2=(66.5, 21.5), H1=(86, 55.5), D4=(69, 67.5), D3=(30, 76.5))


def lmt_stack():
    sh = []
    for p in SH19:
        sh += sweetheart(p)
    sh += stack((37, 55), 5.2)
    sh += hearts((37.5, 52), 2, -3.6)
    for p in LMT_FAR.values():
        sh += hearts(p, 3, -5.6, -1.0)
    sh.append(arrow((38, 47.5), (43.5, 40.5), "#ffffff", 0.7))
    return board(sh, roles=roles(**LMT_STACK, **LMT_FAR))


# ================================================================== 2nd Beat
ZERO_21 = dict(MT=(45, 45.5), D4=(53, 46), H1=(43, 50.5), D2=(55, 52))
ONE_21 = dict(H2=(43.5, 72.5), D1=(52, 70.5), ST=(43.5, 77.5), D3=(53.5, 77.5))


def b2_start():
    sh = hearts((49.5, 45.5), 0, -6.0) + hearts((48, 72.5), 1, -6.0)
    return board(sh, roles=roles(**ZERO_21, **ONE_21))


def b2_north():
    sh = [circle(C, 12.5, PINK, 0.5), circle((49.5, 42), 12.5, PINK, 0.42), circle((49.5, 34.5), 12.5, PINK, 0.42)]
    sh += stack((45, 33.5), 4.4) + stack((54.5, 32.5), 4.4)
    sh += hearts((49.5, 23.5), 0, -5.6) + hearts((48, 72.5), 1, -6.0)
    rs = dict(MT=(45, 31), H1=(45, 36.5), D2=(54, 29.5), D4=(54.5, 35.5), **ONE_21)
    return board(sh, roles=roles(**rs))


def one_group(st=(24, 84.5), st_aoe=(24.5, 85.5), d3=(73.5, 85), d3_aoe=(74, 85), n=1):
    return [circle(st_aoe, 13, ORANGE, 0.45), circle(d3_aoe, 13, ORANGE, 0.45)] + hearts(st, n, -5.0) + hearts(d3, n, -5.0)


def b2_towers():
    sh = tower((48.5, 23), 5.5) + tower((48.5, 77), 5.5)
    sh += [circle((32.5, 44), 10.5, PINK, 0.5), circle((66.5, 43.5), 10.5, PINK, 0.5)]
    sh += stack((35.5, 44), 4.4) + stack((64, 43.5), 4.4)
    sh += hearts((35.5, 40.5), 0, -6.0) + hearts((63.5, 41), 0, -6.0)
    sh += one_group() + hearts((48.5, 73.5), 1, -5.5)
    rs = dict(MT=(35, 42), H1=(37, 46.5), D2=(64, 41), D4=(64, 46), H2=(43, 73), D1=(53.5, 74), ST=(24, 84.5), D3=(73.5, 85))
    return board(sh, roles=roles(**rs))


def b2_stacks():
    sh = tower((49, 23), 5.5) + tower((49, 77), 5.5)
    sh += [circle((31.5, 58.5), 10.5, PINK, 0.5), circle((65, 58.5), 10, PINK, 0.5)]
    sh += stack((33, 57.5), 4.4) + stack((63, 57.5), 4.4)
    sh += hearts((32.5, 56.5), 2, -5.5) + hearts((65.5, 56), 2, -5.5)
    sh += one_group() + hearts((47, 75.5), 1, -5.5)
    rs = dict(MT=(32, 55.5), H1=(34.5, 59.5), D2=(63, 54.5), D4=(63, 60), H2=(43, 76.5), D1=(49.5, 75.5), ST=(24, 84.5), D3=(74, 85))
    return board(sh, roles=roles(**rs))


def b2_take():
    sh = tower((48.5, 24.5), 6) + tower((49, 77), 6)
    sh += [circle((27, 40.5), 10, PINK, 0.5), circle((66, 42.5), 10, PINK, 0.5)]
    sh += hearts((20.5, 37), 2, -5.5) + hearts((64, 55), 2, -5.5)
    sh += one_group() + hearts((48, 74), 1, -5.5)
    rs = dict(MT=(16, 34.5), H1=(14.5, 39), D2=(63.5, 55), D4=(63.5, 60), H2=(47.5, 25), D1=(49, 75), ST=(24, 84.5), D3=(74, 85))
    return board(sh, roles=roles(**rs))


def b2_done():
    sh = tower((48.5, 24.5), 6) + tower((49.5, 77), 6)
    sh += [circle((34.5, 65.5), 13, ORANGE, 0.45), circle((74, 85.5), 13, ORANGE, 0.45)]
    sh += hearts((46.5, 24), 2, -5.5) + hearts((33.5, 42.5), 2, -5.5) + hearts((62.5, 42.5), 2, -5.5)
    sh += hearts((34.5, 61), 2, -5.5) + hearts((48.5, 73), 2, -5.5) + hearts((73.5, 85.5), 2, -5.5)
    rs = dict(H2=(47.5, 25.5), D1=(49.5, 75), MT=(29.5, 41.5), H1=(35, 42.5), D2=(61, 42), D4=(66, 42.5), ST=(35, 61.5), D3=(74, 86.5))
    return board(sh, roles=roles(**rs))


# ================================================================== Alarm Pheromones, second time
AP_LINE = dict(MT=(41.5, 44), H1=(46.5, 44), ST=(51.5, 44), H2=(56.5, 44), D1=(41.5, 55.5), D2=(47, 55.5), D3=(52.5, 55.5), D4=(58, 55.5))


def ap_start():
    return board([], roles=roles(**AP_LINE))


def hash_bands(rot, d=18.5, w=17, c=C):
    """Four groupbee lines in a #: two bands at `rot` (from north, clockwise) and two across them, d either side of c."""
    out = []
    for a in (rot, rot + 90):
        perp = a + 90
        for s in (-1, 1):
            out.append(rect(off(c, perp, s * d), w, 160, a, ORANGE, 0.42))
    return out


def safe_square(rot, half=9.6, c=C):
    pts = [off(c, rot + 45 + 90 * k, half * math.sqrt(2)) for k in range(4)]
    return [{"t": "rect", "at": [R(c[0]), R(c[1])], "w": R(2 * half), "h": R(2 * half), "rot": R(rot), "c": TEAL, "o": 0.5, "wd": 0.01}]


AP_BEES = [(47, 3), (99, 50), (50, 98.5), (1.5, 52)]


def ap_drop():
    sh = safe_square(25) + hash_bands(25)
    for p in AP_BEES:
        sh += bee(p)
    sh += sting((57, 5.5)) + sting((26.5, 79))
    rs = dict(H1=(57, 12), D1=(26, 85), MT=(40.5, 41.5), ST=(51.5, 41), H2=(56, 41.5), D2=(47.5, 56), D3=(53, 56), D4=(58, 56))
    return board(sh, roles=roles(**rs))


def ap_land():
    sh = safe_square(25) + hash_bands(25)
    sh += [circle((57, 12), 13.5, GREEN, 0.55), circle((39.5, 89.5), 13.5, GREEN, 0.55)]
    for p in AP_BEES:
        sh += bee(p)
    sh += sting((56.5, 5.5)) + sting((40.5, 83))
    rs = dict(H1=(56.5, 12.5), D1=(40.5, 89.5), MT=(41, 44), ST=(52, 43.5), H2=(56, 44), D2=(47.5, 56.5), D3=(53, 56.5), D4=(58, 56.5))
    return board(sh, roles=roles(**rs))


def ap_stack():
    sh = [rect((47.75, 48.5), 21.5, 21, 0, TEAL, 0.5, 0.01)]
    sh += [rect((27.25, 50), 19.5, 110, 0, ORANGE, 0.42), rect((68.25, 50), 19.5, 110, 0, ORANGE, 0.42),
           rect((50, 28.25), 110, 19.5, 0, ORANGE, 0.42), rect((50, 68.75), 110, 19.5, 0, ORANGE, 0.42)]
    for p in [(25, 12.5), (40.5, 9.5), (56.5, 9.5), (72.5, 12.5), (25.5, 87.5), (40.5, 91.5), (57, 91.5), (72.5, 87.5)]:
        sh.append(circle(p, 13, GREEN, 0.5))
    for p in [(30, 6), (95, 33), (5, 67), (70, 95)]:
        sh += bee(p)
    sh += stack((42.75, 42.5), 4.6) + stack((54.5, 57.75), 4.6)
    sh += token((40.5, 42.5), "T") + token((45, 42.5), "H") + token((52, 57.5), "D") + token((57, 58), "D")
    return board(sh)


# ================================================================== 3rd Beat
def b3_start():
    sh = tag((37.5, 47), "45") + tag((60.5, 47), "25")
    sh += hearts((37, 62.5), 0, 0) + hearts((61, 62.5), 0, 0)
    sh += token((33, 56.5), "T") + token((41.5, 56.5), "H") + token((56.5, 56.5), "D") + token((65, 56.5), "D")
    return board(sh)


EW_TOWERS = [(25.5, 40), (25.5, 60.5), (73.5, 40), (73.5, 60.5)]
NS_TOWERS = [(40, 26), (59.5, 26), (40, 74), (59.5, 74)]


def towers(ps, r=9.5):
    out = []
    for p in ps:
        out += tower(p, r)
    return out


DPS_OUT = dict(D3=(18, 21.5), D4=(79.5, 21), D1=(19.5, 81.5), D2=(79.5, 81.5))
TH_OUT = dict(MT=(19, 20.5), ST=(79.5, 20.5), H1=(20, 78.5), H2=(80, 81))


def b3_spots_early():
    sh = towers(EW_TOWERS)
    for p in DPS_OUT.values():
        sh += tag((p[0], p[1] - 6.5), "25")
    sh += tag((49.5, 43.5), "45") + token((46, 50.5), "T") + token((53, 50.5), "H")
    return board(sh, roles=roles(**DPS_OUT))


def blast(c, r=35.5):
    return circle(c, r, PINK, 0.35)


def b3_pop_early():
    rs = dict(D3=(19, 23.5), D4=(79.5, 22.5), D1=(20, 82), D2=(79.5, 83))
    sh = [blast(p) for p in rs.values()] + towers([(26, 41.5), (26, 62.5), (73.5, 41.5), (73.5, 62.5)])
    for p in rs.values():
        sh += tag((p[0], p[1] - 7), "25") + hearts(p, 1, 5.2)
    sh += tag((49.5, 44.5), "45") + hearts((49, 51), 0, 5.3) + token((45.5, 51), "T") + token((52, 51), "H")
    return board(sh, roles=roles(**rs))


def b3_towers_late():
    rs = dict(MT=(30.5, 40.5), ST=(68, 40.5), H1=(30, 60), H2=(66.5, 63))
    sh = towers([(26, 41), (73.5, 41), (26, 61.5), (73.5, 61.5)])
    for p in rs.values():
        sh += tag((p[0], p[1] - 7), "45") + hearts(p, 1, 5.5)
    sh += hearts((49.5, 51), 1, 5.5) + token((46, 50.5), "D") + token((52, 50.5), "D")
    return board(sh, roles=roles(**rs))


def b3_spots_late(pop=False):
    sh = []
    if pop:
        sh += [blast(p) for p in TH_OUT.values()]
    sh += towers(NS_TOWERS)
    for p in TH_OUT.values():
        sh += tag((p[0], p[1] - 7), "45")
    sh += token((46, 50.5), "D") + token((52.5, 50.5), "D")
    return board(sh, roles=roles(**TH_OUT))


def b3_towers_dps():
    rs = dict(D3=(36.5, 27), D4=(61.5, 27.5), D1=(36.5, 73.5), D2=(59, 74.5), MT=(36.5, 43), ST=(59.5, 44.5), H1=(20.5, 79.5), H2=(80, 81))
    sh = towers([(39.5, 26.5), (59.5, 26.5), (39.5, 74), (59.5, 74)])
    for k, p in rs.items():
        sh += hearts(p, 2, -5.8, -1.5)
    return board(sh, roles=roles(**rs))


def b3_twist():
    sh = [donut(C, 56, 14, ORANGE, 0.5)] + hearts((49, 56.5), 2, -7.0)
    sh += token((40, 56.5), "D") + token((49.5, 56.5), "T") + token((58.5, 56.5), "H")
    return board(sh)


# ================================================================== Rotten Heart
CLOCK = dict(MT=(49.5, 29.5), D4=(62.5, 35), H2=(69.5, 49.5), D2=(62.5, 64.5), ST=(49.5, 70.5), D1=(35, 64.5), H1=(29, 49.5), D3=(32.5, 35.5))
VENOM = dict(MT=("b", "28"), D3=("a", "44"), D4=("a", "1m"), H1=("a", "12"), H2=("b", "1m"), D1=("b", "12"), ST=("a", "28"), D2=("b", "44"))


def venom(p, k):
    ab, s = VENOM[k]
    return (alpha if ab == "a" else beta)((p[0], p[1] - 6.5), s)


def rotten(rs, tags_for):
    sh = []
    for k, p in rs.items():
        if k in tags_for:
            sh += venom(p, k)
    return board(sh, roles=roles(**rs))


def rh_spread():
    return rotten(CLOCK, CLOCK)


def rh_first():
    rs = dict(MT=(49.5, 32.5), D3=(33, 38), D4=(62, 38), H2=(68.5, 52), D2=(62, 66.5), ST=(49.5, 70.5), H1=(45.5, 51.5), D1=(52.5, 51.5))
    return rotten(rs, rs)


def rh_raidwide():
    rs = dict(CLOCK)
    return rotten(rs, [k for k in rs if k not in ("H1", "D1")])


def rh_second():
    rs = dict(MT=(45.5, 51.5), ST=(52.5, 51.5), D3=(33, 37.5), D4=(62, 37.5), H2=(68.5, 52), D2=(62, 66.5), H1=(23.5, 49.5), D1=(35, 64.5))
    return rotten(rs, ("MT", "ST", "D3", "D4", "H2", "D2"))
