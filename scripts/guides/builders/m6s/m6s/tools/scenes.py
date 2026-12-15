"""Every scene of the M6S guide (Sugar Riot), redrawn from game8's strategy-board pictures (440x440 and 880x880, square).

x and y in % of the frame, sizes in % of the width. Measured on 5 % grid sheets (.work/m6s/grid) and checked on
build.mjs's compare sheets. game8's square arena is 4-96 % of its picture, ours 4.2-95.8 %: points map one to one.

Floors, as Sugarscape changes them:
  graffiti   the painted floor of the first half and the adds (plain lavender)
  desert     sand; Layer 2 and 3 add quicksand (a pale disc, or the northern half)
  river      grass, with a river in a Y (a stem from the north, branches to the south-west and south-east) and three
             wooden bridges: the north-west, north-east and south islands
  magma      the same Y in magma (black islands, a red-to-cream stream)
No polygons in the renderer: the Y is a rect stem, a disc where it forks and two turned rects, with the bits
past the arena's edge covered in the background colour.

Waymarks: xivjpraids' preset (game8 draws none; its text names A and C): ABCD 8.625 yalms N/E/S/W of the centre,
1 north-west, 2 north-east, 3 south-east, 4 south-west at (+-8.625, +-8.625) yalms.

The boss is Sugar Riot's sprite (boss-phases.json: m6s -> sugar-riot), where game8 draws her (the middle, or the
south island in the magma). The paintings (succubus, morbol, paint bomb, heaven bomb), the adds (Yan, Mu, Gimme
Cat, Feather Ray, Jabberwock) and the tempest piece (thundercloud) are pixel art (field pictures m6s-*, cut from
guide-field-m6s-paint and guide-field-m6s-adds); cacti, quicksand, towers, puddles, wings and markers stay shapes.
"""
import math

R = lambda v: round(v, 2)

ORANGE = "#ff9f1a"
RED = "#e0453a"
PINK = "#e0559a"
YELLOW = "#f5d742"
BLUE = "#5aa8e8"
WHITE = "#ffffff"
BG = "#5b5c60"

FLOOR = "#6e6880"           # the graffiti floor
SAND = "#b89462"
QS = "#ead7a6"              # quicksand
QS_EDGE = "#7a5a30"
GRASS = "#3f6b34"
RIVER = "#4a3a2c"
BRIDGE = "#a5814f"
ROCK = "#201c1f"
MAGMA_TOP = "#e2502c"
MAGMA_MID = "#ee8a5c"
CREAM = "#f3dbb5"
WATER = "#4aa3df"           # Water III / Mousse Drip puddles
STORM = "#3d4fa0"           # lightning puddles
TOWER = "#e0606a"

C = (50.0, 50.0)
E0, E1 = 4.2, 95.8
ARENA = {"shape": "square", "at": [50, 50], "w": 91.6, "h": 91.6, "fill": FLOOR, "lines": False, "edge": "#c9a25a"}
_Y = 19.75                  # 8.625 yalms
WAYMARKS = {"A": [50, R(50 - _Y)], "B": [R(50 + _Y), 50], "C": [50, R(50 + _Y)], "D": [R(50 - _Y), 50],
            "1": [R(50 - _Y), R(50 - _Y)], "2": [R(50 + _Y), R(50 - _Y)], "3": [R(50 + _Y), R(50 + _Y)], "4": [R(50 - _Y), R(50 + _Y)]}


def off(c, ang, r):
    t = math.radians(ang)
    return (c[0] + math.sin(t) * r, c[1] - math.cos(t) * r)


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


def arrow(p0, p1, c="#ffffff", wd=0.9, o=0.98):
    return {"t": "arrow", "from": [R(p0[0]), R(p0[1])], "to": [R(p1[0]), R(p1[1])], "c": c, "wd": wd, "o": o}


def cone(at, d, spread, ln, c=ORANGE, o=0.42, wd=0.25):
    return {"t": "cone", "at": [R(at[0]), R(at[1])], "dir": R(d % 360), "spread": R(spread), "len": R(ln), "c": c, "o": o, "wd": wd}


def rect(at, w, h, rot=0, c=ORANGE, o=0.4, wd=0.25):
    return {"t": "rect", "at": [R(at[0]), R(at[1])], "w": R(w), "h": R(h), "rot": R(rot), "c": c, "o": o, "wd": wd}


def box(x0, y0, x1, y1, c=ORANGE, o=0.4, wd=0.25):
    return rect(((x0 + x1) / 2, (y0 + y1) / 2), x1 - x0, y1 - y0, 0, c, o, wd)


def chevron(c, a, w=3.0, h=1.4, col="#ffb52e", wd=0.8, o=0.98):
    tip = off(c, a, h / 2)
    back = off(c, a + 180, h / 2)
    return [line(off(back, a + 90, w / 2), tip, col, wd, o), line(off(back, a - 90, w / 2), tip, col, wd, o)]


def stack(c, d=5.6):
    """game8's stack marker: yellow chevrons on four sides, all pointing at the stack."""
    out = []
    for a in (0, 90, 180, 270):
        out += chevron(off(c, a, d), a + 180, 3.2, 1.6, "#ffd23a", 1.0)
    return out


def spread_mark(c, r=4.6):
    """An orange circle on a player (a puddle or spread that drops on them)."""
    return [circle(c, r, ORANGE, 0.3, 0.2), ring(c, r, "#e8731a", 0.7, 0.95)]


TOKEN = {"T": "#3a62c2", "H": "#2f7d3b", "D": "#8a2c33"}


def token(c, k):
    """game8's generic role chip (a Tank, a Healer, a DPS: anybody of that role)."""
    return [rect(c, 4.0, 4.0, 0, TOKEN[k], 0.97, 0.2), text(c, k, 2.7)]


def chips(lst):
    out = []
    for p, k in lst:
        out += token(p, k)
    return out


def dht(c):
    """game8's D / H / T chips: the whole party, together."""
    return chips([((c[0] - 2.2, c[1] - 2.2), "D"), ((c[0] + 2.2, c[1] - 2.2), "H"), ((c[0], c[1] + 2.2), "T")])


def word(c, s, size=2.6, col="#ffffff", plate="#1d2030"):
    """A short label on a plate."""
    w = 1.0 + 0.62 * size * len(s)
    return [rect(c, w, size * 1.5, 0, plate, 0.88, 0.2), text(c, s, size, col)]


def roles(**kw):
    out = {}
    for k, v in kw.items():
        if isinstance(v[0], (list, tuple)):
            out[k] = [[R(p[0]), R(p[1])] for p in v]
        else:
            out[k] = [R(v[0]), R(v[1])]
    return out


def target(c=C, r=8.0):
    return ring(c, r, RED, 0.6, 0.95)


# ------------------------------------------------------------------ the things to watch (pixel art, field pictures)
def art(id_, size, at, **kw):
    """A field picture (scripts/guides/field): size is its longer side in % of the width, at its centre."""
    return {"t": "art", "id": id_, "size": size, "at": [R(at[0]), R(at[1])], **kw}


def succubus(c):
    return [art("m6s-succubus", 8.5, c, shadow=0)]


def morbol(c):
    return [art("m6s-morbol", 8.5, c, shadow=0)]


def bomb(c):
    return [art("m6s-bomb", 7.0, c, shadow=0)]


def hbomb(c):
    return [art("m6s-hbomb", 8.0, c, shadow=0)]


def yan(c):
    return [art("m6s-yan", 8.0, c)]


def mu(c):
    return [art("m6s-mu", 5.6, c)]


def mus(lst):
    out = []
    for p in lst:
        out += mu(p)
    return out


def cat(c):
    return [art("m6s-cat", 7.5, c, shadow=0)]


def ray(c):
    return [art("m6s-ray", 8.5, c, shadow=0)]


def jabber(c):
    return [art("m6s-jabber", 9.5, c)]


def tether(a, b, col=BLUE, wd=0.6):
    return line(a, b, col, wd, 0.95)


def puddles(lst, r=23, col=WATER, o=0.45):
    """Water III (Feather Ray) or Mousse Drip puddles: blue discs that stay."""
    return [circle(p, r, col, o, 0.35) for p in lst]


def storm(lst, r=4.6):
    """Lightning left on the floor (the dark blue glow)."""
    return [circle(p, r, STORM, 0.75, 0.4) for p in lst] + [ring(p, r, "#8fb0ff", 0.35, 0.8) for p in lst]


def tower(c, r=4.4):
    return [circle(c, r, "#ff9a9a", 0.22, 0.2), ring(c, r, TOWER, 0.8, 0.95), circle(c, 1.5, "#ffe2e2", 0.9, 0.2)]


def towers(lst, r=4.4):
    out = []
    for p in lst:
        out += tower(p, r)
    return out


def wing(c):
    """The Wingmark over a player: a white wing (three feathers)."""
    o = (c[0] - 2.6, c[1] + 1.2)
    return [line(o, (c[0] + 2.4, c[1] - 2.0), "#ffffff", 1.0, 0.97), line(o, (c[0] + 2.0, c[1] - 0.2), "#ffffff", 0.9, 0.97),
            line(o, (c[0] + 1.4, c[1] + 1.4), "#f2a6d8", 0.8, 0.97)]


def wings(lst):
    out = []
    for p in lst:
        out += wing((p[0], p[1] - 4.6))
    return out


def marker(c, col="#b06ae0"):
    """A marker over a player's head (lightning: purple; Jabberwock's bind: red)."""
    return [dot((c[0], c[1] - 4.4), 1.3, col)]


def cloud(c, r=12):
    """The tempest piece: the thundercloud, as wide as game8 draws it."""
    return [art("m6s-cloud", R(2 * r), c, shadow=0)]


def cactus(c, r):
    return circle(c, r, ORANGE, 0.42, 0.3)


# ------------------------------------------------------------------ floors
def masks():
    """Cover what spills past the arena's edge."""
    return [rect((2.1, 50), 4.2, 100, 0, BG, 1, 0.1), rect((97.9, 50), 4.2, 100, 0, BG, 1, 0.1),
            rect((50, 97.9), 100, 4.2, 0, BG, 1, 0.1), rect((50, 2.1), 100, 4.2, 0, BG, 1, 0.1)]


STEM = (55.5, 28.6, 13, 48.8)            # x, y, w, h: from the north edge to the fork
FORK = ((55, 53), 8)
LEFT = ((27, 64.5), 56, 16, -22.8)       # centre, length, thickness, turn
RIGHT = ((78, 67.5), 50, 16, 34)


def river_floor(bridges=True):
    sh = [rect((STEM[0], STEM[1]), STEM[2], STEM[3], 0, RIVER, 1, 0.1), circle(FORK[0], FORK[1], RIVER, 1, 0.1),
          rect(LEFT[0], LEFT[1], LEFT[2], LEFT[3], RIVER, 1, 0.1), rect(RIGHT[0], RIGHT[1], RIGHT[2], RIGHT[3], RIVER, 1, 0.1)]
    if bridges:
        sh += [rect((55.5, 31), 17, 8, 0, BRIDGE, 0.95, 0.2), rect((28.5, 63), 7, 18, -22.8, BRIDGE, 0.95, 0.2),
               rect((65.5, 60.5), 7, 18, 34, BRIDGE, 0.95, 0.2)]
    return sh + masks()


def magma_floor():
    return [rect((STEM[0], 16.6), STEM[2], 24.8, 0, MAGMA_TOP, 1, 0.1), rect((STEM[0], 41), STEM[2], 24, 0, MAGMA_MID, 1, 0.1),
            circle(FORK[0], FORK[1], CREAM, 1, 0.1),
            rect(LEFT[0], LEFT[1], LEFT[2], LEFT[3], CREAM, 1, 0.1), rect(RIGHT[0], RIGHT[1], RIGHT[2], RIGHT[3], CREAM, 1, 0.1)] + masks()


FLOORS = {"graffiti": FLOOR, "desert": SAND, "river": GRASS, "magma": ROCK}


def board(shapes=(), boss=C, floor="graffiti", ring_=False, way=True, **kw):
    """A scene: the floor, then the shapes; the boss (Sugar Riot's sprite) where game8 draws her."""
    sh = []
    if floor == "river":
        sh += river_floor()
    elif floor == "magma":
        sh += magma_floor()
    sh += list(shapes)
    if boss is not None and ring_:
        sh.append(target(boss))
    s = {"shapes": sh}
    if floor != "graffiti":
        s["arena"] = {"fill": FLOORS[floor]}
    if not way:
        s["waymarks"] = None
    if boss is not None:
        s["boss"] = [R(boss[0]), R(boss[1])]
    s.update(kw)
    return s


# ================================================================== setup
def waymarks():
    return board((), boss=None)


# ================================================================== Color Riot
def color_riot():
    """game8's 2nd picture: the near tank at the boss's feet, the far tank as far as can be, everybody else
    behind the boss, outside her target ring."""
    sh = [target(C, 8.0)] + token((50, 42.5), "T") + token((50, 8.5), "T")
    sh += [arrow((56, 40), (52.5, 43.5), "#9be35a", 0.7), arrow((56, 14), (52.6, 10.5), "#5aa8ff", 0.7)]
    sh += word((63, 39), "near", 2.2) + word((63, 13), "far", 2.2)
    pos = dict(H1=(36, 66), H2=(64, 66), D1=(44, 64), D2=(56, 64), D3=(40, 72), D4=(60, 72))
    return board(sh, roles=roles(**pos))


# ================================================================== Wingmark + Color Clash + Double Style
NW_EDGE, W_EDGE, S_EDGE, N_EDGE = (4.2, 4.2), (4.2, 50), (48, 95.8), (51, 4.2)
COL_E = [(74, 4.2), (74, 50), (74, 95.8)]        # the bombs' column (a quarter in from the east)
COL_W = [(25, 4.2), (25, 50), (25, 95.8)]


def succ_aoe(src, r=68):
    return circle(src, r, ORANGE, 0.42, 0.3)


def morbol_aoe(src, d):
    return cone(src, d, 90, 110, ORANGE, 0.42, 0.3)


def bomb_aoe(col=COL_E, r=28):
    return [circle(p, r, ORANGE, 0.36, 0.3) for p in col]


def style(n):
    """Double Style, game8's six pictures: the two paintings, where they are tethered, what they hit, and the run
    to the safe corner (the whole party, D / H / T)."""
    if n == 1:      # succubus x2: north-east
        sh = [succ_aoe(W_EDGE), succ_aoe(S_EDGE), tether(W_EDGE, (36, 40)), tether(S_EDGE, (59, 40))]
        sh += succubus((36, 40)) + succubus((59, 40)) + [arrow((34, 66), (82, 20), WHITE, 1.1)] + dht((28, 74))
    elif n == 2:    # succubus + morbol: south-east
        sh = [succ_aoe(W_EDGE), morbol_aoe(S_EDGE, 0), tether(W_EDGE, (37, 43)), tether(S_EDGE, (65, 40))]
        sh += succubus((37, 43)) + morbol((65, 40)) + [arrow((31, 32), (79, 83), WHITE, 1.1)] + dht((25, 28))
    elif n == 3:    # morbol x2: south-west, between them
        sh = [morbol_aoe(W_EDGE, 90), morbol_aoe(S_EDGE, 0), tether(W_EDGE, (40, 41)), tether(S_EDGE, (68, 40))]
        sh += morbol((40, 41)) + morbol((68, 40)) + [arrow((70, 37), (18, 82), WHITE, 1.1)] + dht((78, 30))
    elif n == 4:    # succubus + bomb: south-west
        sh = [succ_aoe(N_EDGE)] + bomb_aoe() + [tether(N_EDGE, (36, 43)), tether((74, 4.2), (64, 41), PINK), tether((73, 95.8), (64, 41), PINK)]
        sh += succubus((36, 43)) + bomb((64, 41)) + [arrow((63, 46), (20, 82), WHITE, 1.1)] + dht((76, 30))
    elif n == 5:    # morbol + bomb: north-west
        sh = [morbol_aoe(N_EDGE, 180)] + bomb_aoe() + [tether(N_EDGE, (35, 44)), tether((75, 4.2), (68, 42), PINK), tether((75, 95.8), (68, 42), PINK)]
        sh += morbol((35, 44)) + bomb((68, 42)) + [arrow((68, 70), (17, 16), WHITE, 1.1)] + dht((76, 74))
    else:           # morbol + heaven bomb: north-west (the bombs fly to the other column)
        sh = [morbol_aoe(N_EDGE, 180)] + bomb_aoe() + [tether(N_EDGE, (35, 45))]
        sh += [tether(p, (67, 42), PINK) for p in ((24, 6), (25, 52), (26, 95.8))]
        sh += morbol((35, 45)) + hbomb((67, 42)) + [arrow((68, 70), (18, 21), WHITE, 1.1)] + dht((74, 76))
    return board(sh, boss=None)


CLASH_PAIRS = dict(D4=(6, 10), H2=(10.5, 15), D3=(34, 9), H1=(39, 11.5), MT=(25, 21), D1=(27, 26.5), ST=(7, 33), D2=(7, 39.5))
CLASH_44 = dict(MT=(25, 12), D3=(32, 8.5), H1=(38, 12), D1=(32, 16), ST=(5.5, 30), D4=(12, 27), H2=(12, 34), D2=(6, 37.5))


def clash(four=False):
    """Color Clash after the jump: game8's pattern (morbol from the west, succubus from the south): the safe
    north-west corner, pairs (2:2:2:2) or two groups (4:4)."""
    sh = [morbol_aoe(W_EDGE, 90), succ_aoe((49, 95.8), 66), tether(W_EDGE, (38, 43)), tether((49, 95.8), (70, 41))]
    sh += morbol((38, 43)) + succubus((70, 41))
    return board(sh, boss=None, roles=roles(**(CLASH_44 if four else CLASH_PAIRS)))


def paint(kind):
    """What each painting does, alone (game8's pictures with one painting)."""
    if kind == "succubus":
        sh = [succ_aoe((49, 95.8), 70), tether((49, 95.8), (66, 33))] + succubus((66, 33))
    elif kind == "morbol":
        sh = [morbol_aoe((48, 95.8), 0), tether((48, 95.8), (64, 40))] + morbol((64, 40))
    elif kind == "bomb":
        sh = bomb_aoe() + [tether((74, 4.2), (64, 44), PINK), tether((74, 95.8), (64, 44), PINK)] + bomb((64, 44))
    else:
        sh = bomb_aoe() + [tether(p, (68, 42), PINK) for p in ((24, 6), (26, 52), (26, 95.8))]
        sh += [arrow((38, y), (58, y), RED, 1.2) for y in (7, 50, 93.5)] + hbomb((68, 42))
    return board(sh, boss=None)


# ================================================================== Sticky Mousse
SPREAD = dict(D3=(41, 37), D4=(58, 37), H1=(35, 49), MT=(50, 45), ST=(50, 52), H2=(63, 49), D1=(42, 60), D2=(57, 60))
STACKS = dict(H1=(35, 50), MT=(40, 49), D3=(34, 56), D1=(40, 55), D2=(55, 61), H2=(61, 62), ST=(55, 67), D4=(61, 68))


def mousse(n):
    if n == 1:
        sh = spread_mark(SPREAD["H1"], 5.4) + spread_mark(SPREAD["D2"], 5.4)
        return board(sh, ring_=True, roles=roles(**SPREAD))
    sh = stack((37.5, 52.5), 6.5) + stack((58, 64.5), 6.5)
    return board(sh, ring_=True, roles=roles(**STACKS))


# ================================================================== Sugarscape: the desert
def quicksand_disc():
    return [circle(C, 48, QS, 0.55, 0.3), ring(C, 48, QS_EDGE, 0.5, 0.7)]


CACTI_1 = [((6, 28), 16), ((90, 28), 15), ((16, 84), 17), ((88, 72), 17)]
CACTI_2 = [((6, 28), 16), ((85, 15), 15), ((17, 70), 17), ((87, 71), 15)]


def sands(n):
    """Layer 2: quicksand in the middle, cacti on three corners at most. ① north-east open; ② north-east crushed;
    ③ the healers' Heating Up goes off (big circles on them)."""
    pos1 = dict(H1=(14, 9), H2=(89, 93), MT=(85, 8), ST=(91, 8), D1=(85, 13), D2=(91, 13), D3=(80, 8), D4=(80, 13))
    pos2 = dict(H1=(14, 9), H2=(89, 93), MT=(11, 92), ST=(16, 92), D1=(11, 87), D2=(16, 87), D3=(6, 92), D4=(6, 87))
    pos3 = dict(H1=(15, 8), H2=(81, 93), MT=(11, 92), ST=(16, 92), D1=(11, 87), D2=(16, 87), D3=(6, 92), D4=(6, 87))
    sh = quicksand_disc()
    if n == 1:
        sh += [cactus(c, r) for c, r in CACTI_1]
        return board(sh, boss=(80, 20), floor="desert", roles=roles(**pos1))
    if n == 2:
        sh += [cactus(c, r) for c, r in CACTI_2]
        return board(sh, boss=None, floor="desert", roles=roles(**pos2))
    sh += [cactus(c, r) for c, r in CACTI_2[:1] + [((88, 16), 14), ((90, 75), 14)]]
    sh += [circle((22, 18), 26, ORANGE, 0.38, 0.3), circle((75, 84), 28, ORANGE, 0.38, 0.3)]
    return board(sh, boss=None, floor="desert", roles=roles(**pos3))


def half_sand():
    return [circle((50, 0), 57, QS, 0.55, 0.3), ring((50, 0), 57, QS_EDGE, 0.5, 0.7)]


PUDDING = dict(D3=(16, 33), D1=(38, 43), D2=(64, 40), D4=(86, 33), H1=(14, 62), MT=(37, 64), ST=(63, 65), H2=(87, 62))


def pudding(n):
    """Layer 3: quicksand on the northern half; Double Style paints a bomb (4 players) and a heaven bomb (4).
    game8's pattern: DPS hold bombs, in the quicksand; tanks and healers hold heaven bombs on the sand, facing it."""
    sh = half_sand()
    if n in (1, 2):
        b, h = (66, 53), (32, 52)
        sh += [tether(b, PUDDING[k], "#2a3a9a", 0.6) for k in ("D3", "D1", "D2", "D4")]
        sh += [tether(h, PUDDING[k], PINK, 0.6) for k in ("H1", "MT", "ST", "H2")]
        if n == 2:
            sh += [circle(p, 12.5, ORANGE, 0.32, 0.25) for p in PUDDING.values()]
        sh += bomb(b) + hbomb(h)
        return board(sh, boss=None, floor="desert", roles=roles(**PUDDING))
    bombs = [(16, 34), (36, 47), (65, 44), (85, 34)]
    heav = [(16, 64), (38, 66), (64, 66), (87, 64)]
    for b in bombs:
        sh += bomb(b)
    for h in heav:
        sh += hbomb(h)
    sh += [arrow((16, 61), (31, 47), RED, 1.0), arrow((38, 63), (40, 50), RED, 1.0),
           arrow((62, 63), (58, 48), RED, 1.0), arrow((85, 61), (70, 47), RED, 1.0)]
    return board(sh, boss=None, floor="desert")


# ================================================================== the adds
WATER_2 = [(8, 9), (93, 10), (4, 33)]
WATER_46 = WATER_2 + [(4, 57), (93, 93)]
WATER_47 = WATER_46 + [(14, 84), (36, 95), (95, 46), (94, 26)]
WATER_48 = WATER_47 + [(58, 95), (80, 90), (95, 66)]


def wave(n):
    if n == 11:   # wave 1 ①: MT takes the Mu, ST the Yan in the west; the others gather on the Yan
        sh = yan((35, 47)) + cat((47, 27)) + mus([(61, 52), (73, 54)])
        pos = dict(ST=(24, 47), H1=(30, 40), H2=(33, 40), D1=(29, 54), D2=(32, 56), D3=(27, 41), D4=(26, 57), MT=(68, 60))
    elif n == 12:  # wave 1 ②: the cat's AoE is drawn onto the Yan
        sh = [circle((40, 46), 9, ORANGE, 0.42)] + yan((34, 47)) + cat((40, 44)) + mus([(58, 64), (72, 64)])
        pos = dict(ST=(24, 47), H1=(30, 40), H2=(33, 40), D1=(29, 54), D2=(32, 56), D3=(27, 41), D4=(26, 57), MT=(66, 70))
    elif n == 21:  # wave 2 ①: D3 and H2 wait where the rays are born
        sh = ray((27, 34)) + ray((75, 33)) + yan((25, 51)) + mus([(42, 74), (56, 76), (47, 83)])
        pos = dict(D3=(21, 35), H2=(80, 35), MT=(49, 74), D1=(33, 46), D2=(36, 47), D4=(33, 49), ST=(33, 55), H1=(36, 54))
    elif n == 22:  # wave 2 ②: first attack, Water III to the corners; MT brings the Mu to the east ray
        sh = puddles(WATER_2[:2]) + [tether((8, 8), (25, 36), "#e05a2a", 0.6), tether((93, 10), (73, 36), "#e05a2a", 0.6)]
        sh += ray((25, 36)) + ray((73, 36)) + mus([(68, 45), (74, 47), (71, 51)])
        pos = dict(D3=(8, 8), H2=(93, 10), MT=(68, 40), D1=(58, 36), D2=(61, 37), D4=(56, 39), ST=(55, 44), H1=(58, 45))
    elif n == 23:  # wave 2 ③: the east ray is down; everyone to the west ray
        sh = puddles(WATER_2[:2]) + [tether((8, 35), (26, 38), "#e05a2a", 0.6)] + ray((26, 38)) + mus([(17, 50), (24, 51), (30, 54), (22, 56)])
        pos = dict(D3=(8, 35), MT=(9, 52), H2=(40, 37), D1=(50, 35), D2=(53, 36), D4=(47, 38), ST=(46, 45), H1=(49, 45))
    elif n == 24:  # wave 2 ④: both rays down; burn the Mu until the Jabberwock
        sh = puddles(WATER_2) + ray((26, 38)) + mus([(18, 50), (25, 52), (31, 55), (22, 57)])
        pos = dict(D3=(8, 35), MT=(31, 45), H2=(40, 37), D1=(50, 35), D2=(53, 36), D4=(47, 38), ST=(46, 45), H1=(49, 46))
    elif n == 31:  # wave 3 ①: the Jabberwock in the west; ST keeps the Yan north
        sh = puddles(WATER_2) + yan((49, 24)) + jabber((7, 55)) + mus([(17, 65), (24, 67), (29, 70)]) + cat((57, 78))
        pos = dict(ST=(53, 20), D3=(8, 62), MT=(21, 61), D1=(29, 50), D2=(36, 46), D4=(49, 48), H1=(43, 53), H2=(54, 53))
    elif n == 32:  # wave 3 ②: the bound healer goes to the south-east edge
        sh = puddles(WATER_2) + yan((49, 24)) + jabber((38, 67)) + mus([(55, 75), (61, 79), (57, 81)]) + cat((59, 47)) + marker((72, 94), RED)
        pos = dict(ST=(53, 20), D3=(32, 54), H1=(42, 51), D4=(49, 48), MT=(48, 72), D1=(30, 80), D2=(39, 84), H2=(72, 94))
    elif n == 33:  # wave 3 ③: the Jabberwock is down; the Mu next, then the cat
        sh = puddles(WATER_2) + yan((49, 24)) + mus([(55, 75), (61, 79), (57, 81)]) + cat((60, 47))
        pos = dict(ST=(53, 20), D3=(32, 54), H1=(42, 51), D4=(49, 48), H2=(54, 62), MT=(48, 72), D1=(40, 79), D2=(46, 84))
    elif n == 41:  # wave 4 ①: the Jabberwock from the north; the bound healer to the south edge
        sh = puddles(WATER_2) + jabber((50, 5)) + yan((44, 25)) + yan((55, 26)) + ray((31, 55)) + ray((71, 55))
        sh += cat((50, 70)) + mus([(42, 73), (60, 73)]) + marker((54, 50), RED)
        pos = dict(ST=(50, 20), D1=(43, 35), D2=(55, 35), H1=(43, 52), H2=(54, 54), D3=(26, 68), D4=(73, 68), MT=(51, 78))
    elif n == 42:  # wave 4 ②: stun it before it reaches the healer; D3 / D4 take the rays to the edges
        sh = puddles(WATER_46) + yan((48, 26)) + jabber((50, 33)) + [tether((5, 57), (27, 56), "#e05a2a", 0.6), tether((69, 58), (95, 70), "#e05a2a", 0.6)]
        sh += ray((27, 56)) + ray((69, 58)) + cat((47, 68)) + mus([(62, 64), (63, 72)]) + marker((50, 92), RED)
        pos = dict(ST=(52, 20), D2=(63, 28), D1=(62, 37), H1=(44, 52), D3=(5, 57), D4=(95, 70), MT=(69, 68), H2=(50, 92))
    elif n == 43:  # wave 4 ③: the Jabberwock is down; the east ray first (D4's), then the west
        sh = puddles(WATER_47) + yan((45, 25)) + yan((49, 28)) + [tether((29, 58), (56, 95), "#e05a2a", 0.6), tether((68, 10), (69, 55), "#e05a2a", 0.6)]
        sh += ray((28, 56)) + ray((69, 56)) + cat((54, 42)) + mus([(62, 63), (64, 70)])
        pos = dict(ST=(51, 21), D4=(68, 10), H1=(43, 52), D2=(65, 49), D1=(61, 56), MT=(69, 65), H2=(51, 67), D3=(56, 95))
    elif n == 44:  # wave 4 ④: the west ray; the burst comes back here
        sh = puddles(WATER_48) + yan((37, 14)) + [tether((30, 57), (70, 62), "#e05a2a", 0.6)] + ray((27, 57)) + cat((52, 43)) + mus([(34, 63), (37, 68)])
        pos = dict(ST=(49, 12), D4=(45, 42), D2=(34, 51), H1=(44, 52), D1=(37, 56), H2=(52, 58), D3=(70, 62), MT=(28, 64))
    else:          # wave 4 ⑤: the Mu, then the Yan last
        sh = puddles(WATER_48) + yan((37, 14)) + mus([(34, 63), (37, 68)])
        pos = dict(ST=(49, 12), D4=(45, 42), H1=(44, 52), D3=(52, 49), D1=(37, 56), H2=(52, 58), MT=(28, 64), D2=(54, 68))
    return board(sh, boss=None, roles=roles(**pos))


# ================================================================== Single Style and the 6x6 arrows
G6 = [E0 + (E1 - E0) * k / 6 for k in range(7)]
CELL = (E1 - E0) / 6


def cell(c, r):
    return (E0 + CELL * (c + 0.5), E0 + CELL * (r + 0.5))


def bands(cols, rows, o=0.42):
    """Sweet shots: a column for every arrow on the north edge, a row for every arrow on the east edge."""
    sh = [box(G6[c], E0, G6[c + 1], E1, ORANGE, o, 0.2) for c in cols]
    sh += [box(E0, G6[r], E1, G6[r + 1], ORANGE, o, 0.2) for r in rows]
    sh += [arrow((cell(c, 0)[0], 0.2), (cell(c, 0)[0], 3.9), RED, 1.0) for c in cols]
    sh += [arrow((99.8, cell(0, r)[1]), (96.1, cell(0, r)[1]), RED, 1.0) for r in rows]
    return sh


def single_style():
    """Single Style at the end of the adds: arrows from the north and east edges; stand in a cell no band crosses."""
    sh = bands([1, 3, 5], [1, 3, 5]) + yan((38, 12))
    pos = dict(ST=(47, 8), MT=(47, 17), D3=(38, 18), D4=(42, 18), H1=(47, 43), H2=(43, 43), D1=(38, 48), D2=(42, 48))
    return board(sh, boss=None, roles=roles(**pos))


def arrows_fire(n):
    """Double Style, arrows + fire: two stacks on the healers, in the river (Fire Resistance Up)."""
    if n == 1:
        sh = bands([1, 3, 5], [1, 3, 5], 0.34) + stack((45, 44), 5.5) + stack((8.5, 72.5), 5.5)
        pos = dict(MT=(42, 41), H1=(47, 41), D1=(42, 47), D2=(48, 47), ST=(6, 70), H2=(11, 70), D3=(6, 75), D4=(11, 75))
    else:
        sh = bands([0, 2, 4], [0, 2, 4], 0.34) + stack((58, 57), 5.5) + stack((20.5, 63), 5.5)
        pos = dict(MT=(55, 54), H1=(60, 54), D1=(55, 60), D2=(61, 60), ST=(18, 60), H2=(23, 60), D3=(18, 66), D4=(23, 65))
    return board(sh, boss=None, floor="river", roles=roles(**pos))


def arrows_thunder(n):
    """Double Style, arrows + thunder: a circle on everyone, alone, on land (not in the river)."""
    if n == 1:
        sh = bands([0, 2, 4], [0, 2, 4], 0.34)
        pos = dict(D3=(22, 23), MT=(57, 29), D4=(90, 27), H1=(27, 59), H2=(91, 59), D1=(27, 90), ST=(59, 89), D2=(90, 92))
    else:
        sh = bands([1, 3, 5], [1, 3, 5], 0.34)
        pos = dict(D3=(11, 15), MT=(39, 16), D4=(71, 15), H1=(9, 47), H2=(72.5, 47), D1=(15, 79), ST=(40, 77), D2=(70, 80))
    sh += [circle(p, 10.5, STORM, 0.45, 0.35) for p in pos.values()]
    return board(sh, boss=None, floor="river", roles=roles(**pos))


# ================================================================== the thundercloud
def thundercloud(n):
    sh = []
    if n == 1:      # ① the cloud appears: go to the far side and stack up
        sh += cloud((25, 22), 14) + chips([((44, 66), "T"), ((49, 68), "H"), ((44, 71), "D")])
    elif n == 2:    # ② circles at the players' feet: move out of them
        sh += cloud((25, 22), 14) + [circle((48, 69), 6, STORM, 0.6)] + chips([((71, 62), "H"), ((64, 79), "T"), ((41, 90), "D")])
    elif n == 3:    # ③ the cloud's AoE
        sh += [circle((18, 25), 52, BLUE, 0.4, 0.35)] + cloud((25, 22), 14) + chips([((70, 62), "H"), ((64, 79), "T"), ((41, 90), "D")])
    elif n == 4:    # ④ it moves; lightning markers on two; dodge the circles on the floor
        sh += cloud((21, 36), 14) + [arrow((24, 46), (31, 62), RED, 1.2)]
        sh += [circle(p, 6.5, ORANGE, 0.75, 0.3) for p in ((33, 8), (40, 18), (66, 33), (75, 42), (50, 87), (60, 86))]
        sh += chips([((59, 68), "H"), ((67, 67), "T"), ((72, 60), "D")]) + marker((59, 68)) + marker((72, 60))
    else:           # ⑤ seen from where the cloud lands (south here): DPS east island (here north-west), tanks / healers west (here north-east)
        sh += [circle((48, 97), 48, BLUE, 0.4, 0.35)] + cloud((48, 88), 13)
        sh += [circle((21, 22), 18, STORM, 0.55, 0.35), circle((82, 29), 18, STORM, 0.55, 0.35)]
        sh += [circle(p, 6.5, ORANGE, 0.75, 0.3) for p in ((33, 7), (77, 11), (37, 40), (94, 34), (23, 82), (69, 92))]
        sh += chips([((21, 23), "D"), ((82, 29), "H")]) + marker((21, 23)) + marker((82, 29))
        sh += chips([((50, 26), "D"), ((55, 26), "H"), ((53, 31), "T")])
    return board(sh, boss=None, floor="river")


# ================================================================== the magma
BOSS_S = (46.5, 80.5)
T8 = [(12, 55), (35, 44), (70, 37), (91, 32), (31, 76), (61, 76), (32, 92), (58, 91)]
DRIP_1 = [(12, 4), (25, 7), (33, 18), (60, 56), (72, 63), (85, 68), (96, 60)]
DRIP_2 = DRIP_1 + [(10, 22), (24, 20), (73, 47), (86, 50)]


def magma(n):
    sh = []
    if n == 1:      # ① onto the islands before Layer
        pos = dict(H1=(36, 42), D3=(26, 50), H2=(58, 44), D4=(66, 51), D1=(25, 73), MT=(38, 71), ST=(50, 72), D2=(59, 80))
        return board(sh, boss=None, floor="magma", roles=roles(**pos))
    if n == 2:      # ② Mousse Drip: a stack on the two farthest from the boss
        sh += towers(T8) + stack((31, 31), 5.2) + stack((72, 27), 5.2)
        pos = dict(H1=(31, 31), H2=(72, 27), D3=(28, 50), D4=(69, 50), MT=(39, 74), ST=(55, 70), D1=(27, 86), D2=(64, 89))
    elif n == 3:    # ③ drop the puddles away from the towers: NW corner, east edge
        sh += towers(T8) + stack((9, 9), 5.2) + stack((89, 66), 5.2)
        pos = dict(H1=(7, 8), D3=(12, 11), D4=(85, 64), H2=(93, 68), MT=(34, 81), ST=(60, 81), D1=(37, 92), D2=(53, 92))
    elif n == 4:    # ④ Moussacre cast: melee and tanks spread round the boss
        sh += towers(T8) + puddles(DRIP_1, 12) + stack((16, 29), 5.2) + stack((85, 44), 5.2)
        pos = dict(H1=(14, 28), D3=(20, 31), H2=(83, 47), D4=(87, 40), MT=(34, 80), ST=(60, 80), D1=(38, 91), D2=(53, 92))
    elif n == 5:    # ⑤ the thin cones: at the four nearest, away from the range
        sh += towers(T8) + puddles(DRIP_1, 12)
        sh += [cone(BOSS_S, d, 20, 60, PINK, 0.4, 0.3) for d in (272, 88, 205, 155)]
        pos = dict(H1=(14, 28), D3=(20, 31), H2=(83, 47), D4=(87, 40), MT=(38, 81), ST=(55, 80), D1=(40, 87), D2=(52, 87))
    elif n == 6:    # ⑥ lightning before the towers: wait outside them
        sh += towers(T8) + puddles(DRIP_2, 12)
        pos = dict(D3=(16, 38), H1=(22, 43), D4=(80, 16), H2=(77, 21), MT=(43, 78), ST=(50, 78), D1=(44, 85), D2=(51, 85))
    else:           # ⑦ into the towers, as the macro says
        sh += towers(T8) + puddles(DRIP_2, 12) + storm([(17, 44), (74, 17), (44, 83)], 6.5)
        pos = dict(H1=(12, 56), D3=(35, 44), H2=(69, 36), D4=(91, 32), MT=(31, 76), ST=(62, 76), D1=(32, 93), D2=(59, 92))
    return board(sh, boss=BOSS_S, floor="magma", ring_=n in (2, 3, 4, 5), roles=roles(**pos))


# ================================================================== Wingmark + towers on the islands
T_NW4 = [(40, 15), (26, 29), (10, 47), (6, 62), (69, 13), (91, 46), (28, 76), (70, 92)]
T_S8 = dict(D3=(49, 64), H2=(25, 72), D4=(67, 77), H1=(12, 83), D2=(81, 86), D1=(24, 92), MT=(45, 94), ST=(63, 93))


def wing_towers(n):
    sh = []
    if n == 1:      # ① the wings
        pos = dict(D3=(19, 43), H1=(30, 47), D4=(64, 37), H2=(67, 48), D1=(24, 74), MT=(36, 72), ST=(49, 73), D2=(63, 76))
        sh += wings(pos.values())
        return board(sh, boss=None, floor="magma", roles=roles(**pos))
    sh += towers(T_NW4)
    if n == 2:      # ② four towers on the north-west island: everyone moves one island clockwise; wait at the edge
        sh += [arrow((21, 91), (21, 14), RED, 1.2), arrow((14, 30), (93, 30), RED, 1.2), arrow((82, 35), (40, 84), RED, 1.2)]
        pos = dict(H1=(8, 24), D3=(8, 32), D4=(79, 27), H2=(83, 33), D1=(12, 93), MT=(16, 93), ST=(20, 93), D2=(24, 93))
    elif n == 3:    # ③ landed; lightning before the towers: stay out
        pos = dict(D1=(26, 12), MT=(12, 20), ST=(5, 36), D2=(11, 57), H1=(59, 32), D3=(70, 47), D4=(37, 72), H2=(54, 88))
    else:           # ④ in the towers
        sh += storm([(19, 15), (32, 7), (8, 31), (16, 57), (60, 25), (73, 42), (40, 70), (57, 85)], 6.5)
        pos = dict(D1=(39, 16), MT=(24, 30), ST=(10, 44), D2=(7, 64), H1=(71, 13), D3=(92, 45), D4=(31, 74), H2=(71, 92))
    return board(sh, boss=None, floor="magma", roles=roles(**pos))


def south8(n):
    if n == 1:      # ⑤ eight towers on the south island: jump straight; melee and tanks across from the east / west edge
        sh = towers(T_S8.values()) + [arrow((21, 24), (40, 76), RED, 1.2), arrow((76, 27), (43, 76), RED, 1.2),
                                      arrow((92, 89), (7, 89), RED, 1.0), arrow((7, 94), (93, 94), RED, 1.0)]
        return board(sh, boss=None, floor="magma")
    sh = towers(T_S8.values()) + storm([(49, 79), (6, 94), (94, 94)], 7)
    return board(sh, boss=None, floor="magma", roles=roles(**T_S8))


# ================================================================== the cheatsheet's own panels
def cs_cactus():
    """The cheatsheet: cacti from the north; the six without Heating Up north, the tank and the DPS with it
    to the south corners."""
    sh = stack((50, 20), 6.5) + chips([((46, 18), "H"), ((54, 18), "D"), ((50, 22.5), "T")])
    sh += [circle((25, 80), 24, ORANGE, 0.35, 0.3), circle((75, 80), 24, ORANGE, 0.35, 0.3)] + token((25, 80), "T") + token((75, 80), "D")
    return board(sh, boss=C, floor="desert")


def cs_bombs():
    """The cheatsheet: the four pairs on the quicksand's edge; whoever holds a bomb steps north into it."""
    sh = half_sand()
    cols = [(16, "H1", "D3"), (38, "MT", "D1"), (62, "ST", "D2"), (84, "H2", "D4")]
    pos = {}
    for x, a, b in cols:
        pos[a] = (x, 64)
        pos[b] = (x, 82)
        sh.append(arrow((x, 70), (x, 46), WHITE, 0.6))
    return board(sh, boss=None, floor="desert", roles=roles(**pos))
