"""Every scene of the M7S guide (Brute Abombinator), redrawn from game8's strategy-board pictures (440x440 squares;
24 and 38 are crops of the same square board, 26 a close-up of the floor).

x and y in % of the frame, sizes in % of the width. Measured on 5 % grid sheets (.work/m7s/grid) and checked on the
overlay sheets (overlay.mjs). Three arenas, as game8 draws them:
  P1  the first square (93.4 % wide), dark blue with a gold cross-shaped maze and four gold corner brackets
      (game8's "floor pattern corners", where the seed markers are dropped)
  P2  the rectangle after Neo Bombarian Special: 96 x 48.5 % of a square board, the boss on the wall above it
      (game8 draws the boss's wall at the top); four darker tiles, each with a round floor dot (D4's mark)
  P3  the last square (94 %), a dark floor with thorn patterns
No polygons in the renderer: a donut AoE is a `donut` shape, a line AoE a turned rect, a burst a dot and a ring.

Waymarks: xivjpraids' preset (game8 places none). B and D are in P2 (B = the T/H 2nd/4th drop of Sari's strat), A, C
and 1-4 in P3, 10 yalms from the middle. P1 has none.

The boss is Brute Abombinator's sprite (boss-phases.json: m7s -> brute-abombinator) where game8 draws him. The things
to watch that are not the boss are plain shapes for now (to be replaced with pixel pictures): the blooming
abomination adds (pixel art, wilted grey when dead), the thorn tethers from the walls (green lines), the seed markers on
players (a magenta disc), the Slaminator tower (a red ring), the dropped seeds' bursts (magenta dots) and the lines
they fire (magenta bands).
"""
import math

R = lambda v: round(v, 2)

ORANGE = "#ff9f1a"
SEEDC = "#e8873c"           # Spore Sac / Roots: orange discs with a dark red rim
SEEDRIM = "#a8442a"
DARK = "#2b2456"            # the weapon's AoE (Stoneringer): game8's dark purple
MAG = "#c0399a"             # seed markers and the lines they fire
MAGRIM = "#e070c0"
RED = "#e0453a"
YELLOW = "#f5d742"
BLUE = "#3d8fd6"            # Electrogenetic Force (the 8 circles of Glower Power)
VINE = "#6fbf4a"
WHITE = "#ffffff"
BG = "#5b5c60"

P1_FILL = "#47506e"
P2_FILL = "#7d779c"
P3_FILL = "#3a2e2c"
GOLD = "#c9b04a"

ARENA1 = {"shape": "square", "at": [50, 50], "w": 93.4, "h": 93.4, "fill": P1_FILL, "lines": False, "edge": "#c9a25a"}
ARENA2 = {"shape": "square", "at": [49.5, 48.25], "w": 96, "h": 48.5, "fill": P2_FILL, "lines": False, "edge": "#c8d64a"}
ARENA3 = {"shape": "square", "at": [50, 50], "w": 94, "h": 94, "fill": P3_FILL, "lines": False, "edge": "#a8744c"}

# xivjpraids' preset: B (103.4, 1.6) and D (96.6, 8.4) on the P2 platform, drawn as game8 / Nukemaru place them
# (the boss's wall up); A C 1 2 3 4 at 10 yalms on the P3 square (40 yalms, 2.35 % a yalm)
WAY2 = {"B": [42.8, 41.6], "D": [56.2, 54.9]}
_Q = 23.5
WAY3 = {"A": [50, R(50 - _Q)], "C": [50, R(50 + _Q)], "1": [R(50 - _Q), R(50 - _Q)], "2": [R(50 + _Q), R(50 - _Q)],
        "3": [R(50 + _Q), R(50 + _Q)], "4": [R(50 - _Q), R(50 + _Q)]}


def off(c, ang, r):
    t = math.radians(ang)
    return (c[0] + math.sin(t) * r, c[1] - math.cos(t) * r)


def bearing(a, b):
    """Angle from a to b, 0 = up, clockwise."""
    return math.degrees(math.atan2(b[0] - a[0], -(b[1] - a[1]))) % 360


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


def donut(c, r2, r=150, col=DARK, o=0.5):
    """Everything outside a circle: a donut whose outer edge is off the picture."""
    return {"t": "donut", "at": [R(c[0]), R(c[1])], "r": R(r), "r2": R(r2), "c": col, "o": o}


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


TOKEN = {"T": "#3a62c2", "H": "#2f7d3b", "D": "#8a2c33"}


def token(c, k):
    """game8's generic role chip (a Tank, a Healer, a DPS: anybody of that role)."""
    return [rect(c, 4.0, 4.0, 0, TOKEN[k], 0.97, 0.2), text(c, k, 2.7)]


def chips(lst):
    out = []
    for p, k in lst:
        out += token(p, k)
    return out


def word(c, s, size=2.4, col="#ffffff", plate="#1d2030"):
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


def target(c, r=15.0):
    return ring(c, r, RED, 0.6, 0.9)


def facing(boss, d, ln=13):
    """Which way the boss faces when the stack lands (the spread is read from it)."""
    return [arrow(off(boss, d, 4), off(boss, d, ln), WHITE, 1.0, 0.98)]


# ------------------------------------------------------------------ the things to watch
def art(id_, size, at, **kw):
    """A field picture (scripts/guides/field): size is its longer side in % of the width, at its centre."""
    return {"t": "art", "id": id_, "size": size, "at": [R(at[0]), R(at[1])], **kw}


def add(c, dead=False):
    """A blooming abomination (the adds), pixel art from the game's look; wilted grey when it is dead (a wall
    against Quarry Swamp). Field pictures m7s-abom / m7s-abom-dead, sheet guide-field-m7s-things."""
    return [art("m7s-abom-dead" if dead else "m7s-abom", 5.5, c)]


def adds(lst, dead=False):
    out = []
    for p in lst:
        out += add(p, dead)
    return out


def vine(a, b, wd=1.1):
    """A thorn tether (Thorny Deathmatch, or a wall's line)."""
    return line(a, b, VINE, wd, 0.95)


def seed_marker(c, r=13.5):
    """game8's seed marker on a player: a magenta disc around them, the seed above their head."""
    return [circle(c, r, MAG, 0.32, 0.3), ring(c, r, MAGRIM, 0.55, 0.9), dot((c[0], c[1] - 5.2), 1.1, RED)]


def small_marker(c, r=7.0, col=MAG):
    """Strange Seeds on a player (game8's small disc)."""
    return [circle(c, r, col, 0.3, 0.25), ring(c, r, MAGRIM if col == MAG else "#ff9a3a", 0.5, 0.9)]


def blink(c):
    """Abominable Blink's proximity marker on a tank."""
    return [ring(c, 5.0, "#bfe3ff", 0.8, 0.95), ring(c, 6.4, "#6fb0e8", 0.45, 0.8)]


def puddle(c, r=15.5):
    """A dropped chasing AoE (or a seed's circle): orange with a dark rim."""
    return [circle(c, r, SEEDC, 0.5, 0.3), ring(c, r, SEEDRIM, 0.45, 0.85)]


def puddles(lst, r=15.5):
    out = []
    for p in lst:
        out += puddle(p, r)
    return out


def burst(c, r=3.0):
    """Where a seed was dropped and bursts."""
    return [dot(c, r, "#9c1478", 0.95), ring(c, r + 1.4, MAGRIM, 0.55, 0.9)]


def tendrils(c, dirs=(0, 45, 90, 135), wd=7.5, o=0.38):
    """The lines a dropped seed fires (game8 draws 8 ways: a vertical, a horizontal and two diagonals)."""
    return [rect(c, wd, 260, a, MAG, o, 0.2) for a in dirs]


def tower(c, r=23):
    """Slaminator: the tower a tank takes alone."""
    return [circle(c, r, "#e05050", 0.16, 0.2), ring(c, r, "#e05050", 0.6, 0.9), circle(c, 9, "#e05050", 0.35, 0.2),
            dot(c, 4.5, "#f3d6c8", 0.95)] + stack(c, 7.5)


def glower(boss, x0, x1, y_end=100):
    """Glower Power: the line in front of the boss."""
    return [box(x0, boss[1] + 6, x1, y_end, ORANGE, 0.42, 0.25)]


def shocks(pts, r=9.5):
    """Electrogenetic Force: a blue circle on everyone."""
    return [circle(p, r, BLUE, 0.42, 0.3) for p in pts] + [ring(p, r, "#1e4f80", 0.45, 0.9) for p in pts]


def cones8(boss, pts, spread=28, ln=80):
    return [cone(boss, bearing(boss, p), spread, ln, ORANGE, 0.4, 0.25) for p in pts]


# ------------------------------------------------------------------ floors
def p1_floor():
    """The cross-shaped maze and the four gold corner brackets."""
    sh = [rect((50, 50), 25, 70, 0, GOLD, 0.16, 0.1), rect((50, 50), 70, 25, 0, GOLD, 0.16, 0.1)]
    for sx, sy in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
        cx, cy = 50 + sx * 24.5, 50 + sy * 24.5
        sh += [line((cx, cy), (cx - sx * 9, cy), GOLD, 0.9, 0.9), line((cx, cy), (cx, cy - sy * 9), GOLD, 0.9, 0.9)]
    return sh


TILES2 = [(24, 33), (74.5, 32), (24, 64), (74.5, 64)]
DOTS2 = [(21.5, 31.5), (77, 31.5), (21.5, 66), (76.5, 66)]


def p2_floor():
    """The maze (a pale cross), the four darker tiles and their round dots."""
    sh = [rect((49.5, 48.5), 78, 26, 0, "#d8d35a", 0.13, 0.1), rect((49.5, 48.5), 40, 44, 0, "#d8d35a", 0.13, 0.1)]
    sh += [rect(t, 11, 11, 0, "#4a4566", 0.45, 0.1) for t in TILES2]
    sh += [ring(d, 0.8, "#d9d2b8", 0.35, 0.85) for d in DOTS2]
    return sh


def p3_floor():
    return [circle((50, 50), 36, "#55708a", 0.28, 0.1)]


EDGES = {1: (3.3, 3.3, 96.7, 96.7), 2: (1.5, 24, 97.5, 72.5), 3: (3, 3, 97, 97)}


def masks(floor):
    """Cover what spills past the arena's edge (the floor around it is the background)."""
    x0, y0, x1, y1 = EDGES[floor]
    return [box(-1, -1, x0, 101, BG, 1, 0), box(x1, -1, 101, 101, BG, 1, 0),
            box(-1, -1, 101, y0, BG, 1, 0), box(-1, y1, 101, 101, BG, 1, 0)]


def _fill(s):
    """An AoE's fill or rim (drawn under the masks): anything else is drawn over them."""
    t, o = s["t"], s.get("o", 0.45)
    return t in ("circle", "donut", "cone") or (t == "rect" and o < 0.8) or (t == "ring" and s["r"] >= 6)


def board(shapes=(), boss=None, floor=1, ring_=True, way=None, ring_r=None, **kw):
    """A scene: the floor, the AoEs, the masks past the arena's edge, then the marks; the boss (Brute
    Abombinator's sprite) where game8 draws him."""
    sh = []
    if floor == 1:
        sh += p1_floor()
    elif floor == 2:
        sh += p2_floor()
    elif floor == 3:
        sh += p3_floor()
    shapes = list(shapes)
    sh += [x for x in shapes if _fill(x)] + masks(floor) + [x for x in shapes if not _fill(x)]
    if boss is not None and ring_:
        sh.append(target(boss, ring_r or (15 if floor == 1 else 12)))
    s = {"shapes": sh}
    if floor == 2:
        s["arena"] = dict(ARENA2)
        s["waymarks"] = dict(WAY2) if way is None else way
    elif floor == 3:
        s["arena"] = dict(ARENA3)
        s["waymarks"] = dict(WAY3) if way is None else way
    else:
        s["waymarks"] = way
    if boss is not None:
        s["boss"] = [R(boss[0]), R(boss[1])]
    s.update(kw)
    return s


# ================================================================== setup
def waymarks(floor):
    if floor == 2:
        return board([text((42.8, 47.6), "T/H 2/4 (Sari)", 2.2, "#ffe9a8")], None, 2, way=dict(WAY2))
    return board([], None, 3)


# ================================================================== P1: Stoneringer + Smash Here / There
B1 = (50, 52)


def g01():   # Blade: in close (donut)
    return board([donut((49, 52), 21)] + chips([((44.5, 66), "D"), ((51.5, 66), "H")]), B1,
                 roles=roles(MT=(45, 37), ST=(52, 37)))


def g04():   # Club: out (circle)
    return board([circle((49, 52), 24.5, DARK, 0.55, 0.3), ring((49, 52), 24.5, "#e8d36a", 0.35, 0.9)]
                 + chips([((44.5, 79), "D"), ((51.5, 80), "H")]), B1, roles=roles(MT=(45.5, 23.5), ST=(52, 23.5)))


def g02():   # Smash There: tanks far, the rest at the boss
    return board(stack((48, 30), 4.6) + chips([((44, 56), "D"), ((52, 56), "H")]), B1,
                 roles=roles(MT=(44.5, 30), ST=(51, 30)))


def g03():   # Smash Here: tanks at the boss, the rest far
    return board(stack((49, 41), 4.6) + chips([((45.5, 80.5), "D"), ((53, 80.5), "H")]), B1,
                 roles=roles(MT=(46, 41), ST=(52.5, 41)))


# ================================================================== P1: Spore Sac + Sinister Seeds
LX = [10.5, 36, 62, 88.5]
LY = [10, 36.5, 63, 89.5]
SAFE_A = {(3, 0), (0, 3), (1, 1), (2, 2)}      # game8's main picture: NE + SW corners, the inner NW and SE
SAFE_B = {(0, 0), (3, 3), (2, 1), (1, 2)}      # the other pattern: NW + SE corners, the inner NE and SW


def roots(safe, r=18.5):
    pts = [(LX[i], LY[j]) for j in range(4) for i in range(4) if (i, j) not in safe]
    return puddles(pts, r)


SEEDS1 = [(36, 10), (89, 36), (10, 66), (61, 90)]


def g07():
    return board(puddles(SEEDS1, 18.5), B1)


def g08():
    return board(roots(SAFE_A), B1)


def g09():
    return board(roots(SAFE_A) + seed_marker((62, 63), 13.5), B1,
                 roles=roles(D4=(86, 12), D3=(90, 12), H2=(10, 89.5), H1=(14, 89.5),
                             MT=(59, 61), ST=(65, 61), D1=(59.5, 67.5), D2=(65.5, 67.5)))


MK1 = [(27, 28), (72, 28), (27, 74), (72, 74)]           # the floor pattern's corners: where seeds are dropped
ERUPT_N = [(80, 13), (64, 5), (47, 5), (50, 23)]          # D3 D4's four AoEs: the NE corner, the north edge, the middle
ERUPT_S = [(14, 87), (28, 94), (41, 95), (52, 76)]        # H1 H2's: the SW corner, the south edge, the middle


def g10():
    sh = puddles(ERUPT_N + ERUPT_S, 15.5)
    for p in MK1:
        sh += seed_marker(p, 14)
    return board(sh, (50, 50), roles=roles(MT=MK1[0], ST=MK1[1], D1=MK1[2], D2=MK1[3],
                                            D4=(47, 29), D3=(51, 29), H2=(48, 71), H1=(51.5, 71)))


def g11():
    sh = []
    for p in MK1:
        sh += tendrils(p)
    for p in MK1:
        sh += burst(p)
    sh += stack((35.8, 51), 5.2) + stack((64.5, 51), 5.2)
    return board(sh, (50, 50), roles=roles(MT=(33, 48), D3=(38.5, 48.5), H1=(33, 54), D1=(38.5, 54),
                                            D4=(61.5, 48.5), H2=(67.5, 48), ST=(61.5, 54.5), D2=(67.5, 54.5)))


ADDS1 = [(15.5, 32.5), (19.7, 38), (20, 47), (16.3, 53.4)]
B1W = (38, 45)


def g12():
    return board(puddles(ERUPT_N + ERUPT_S, 24) + adds(ADDS1)
                 + chips([((6, 39.5), "D"), ((6, 47), "H"), ((13.5, 43.5), "T")]), B1W)


def g13():
    sh = [box(3.3, 3.3, 96.7, 96.7, YELLOW, 0.3, 0.1),
          circle((17, 33.4), 7.2, "#7d7a78", 0.55, 0.2), circle((19.7, 38), 7.2, "#7d7a78", 0.4, 0.2),
          rect((18, 50), 12, 94, 0, YELLOW, 0.25, 0.15), rect((50, 47.5), 94, 13, 0, YELLOW, 0.25, 0.15)]
    return board(sh + adds(ADDS1) + chips([((6.4, 29.5), "H"), ((5.2, 36), "T"), ((31, 35.6), "D")]), B1W)


def g14():
    return board(adds(ADDS1, dead=True) + chips([((10.5, 33.7), "D"), ((10.5, 39.5), "T"), ((10.5, 47.7), "H")]), B1W)


def g15():
    return board(roots(SAFE_B), B1)


def g16():
    return board(roots(SAFE_B) + seed_marker((11, 10), 14) + seed_marker((89, 91), 14), B1,
                 roles=roles(D3=(8, 12), D4=(14.5, 12), H1=(86.5, 92.5), H2=(91.5, 92.5),
                             ST=(33.5, 59.5), MT=(40, 59.5), D1=(33.5, 66), D2=(40, 66)))


def g17():
    mk = [(27, 28), (72, 28), (25, 73), (72, 73)]
    sh = puddles([(40, 62), (41, 43), (61, 44)], 17)
    for p in mk:
        sh += seed_marker(p, 14)
    return board(sh, (50, 50), roles=roles(D3=(27, 28), D4=(72, 28), H1=(25, 74), H2=(72, 75),
                                            ST=(59, 64), MT=(65, 64), D1=(59.5, 70), D2=(65.5, 70)))


# ================================================================== P1: Pulp Smash
def g19():
    return board(stack((49.5, 50), 5.4) + chips([((43.5, 48), "D"), ((55, 48), "T"), ((49.5, 52.5), "H")]), (26, 31))


SPREAD20 = dict(D1=(49, 29), H1=(68, 32), D3=(78, 51), MT=(68, 70), D4=(49, 74), H2=(31, 71), D2=(24.5, 51), ST=(31, 33))


def g20():
    b = (50, 50)
    return board(cones8(b, SPREAD20.values()) + facing(b, 135), b, roles=roles(**SPREAD20))


# ================================================================== P2: Brutish Swing + Glower Power
B2 = (25, 15)
GLOW21 = dict(D1=(7, 48.5), MT=(13, 48), H1=(5, 58), D3=(7, 67), D2=(50, 43.5), ST=(58.5, 37.5), H2=(53.5, 52.5), D4=(44.5, 67))
GLOW23 = dict(D1=(4.5, 27), MT=(8.5, 40), H1=(3.5, 55.5), D3=(5.5, 69.5), D2=(51.5, 27.5), ST=(41.5, 36), H2=(49.5, 49.5), D4=(44, 67))


def g21():
    return board([circle((28, 21), 25, SEEDC, 0.5, 0.3), ring((28, 21), 25, SEEDRIM, 0.45, 0.85)], (24, 16), 2,
                 roles=roles(**GLOW21))


def g22():
    return board([donut((27, 17), 24, col=SEEDC, o=0.55)] + chips([((19.5, 30.5), "T"), ((27.5, 32), "D"), ((36.5, 30), "H")]),
                 (25, 16), 2)


def g23():
    return board(glower((24.5, 18), 10.5, 38.5) + shocks(GLOW23.values()), (24.5, 18), 2, roles=roles(**GLOW23))


# ================================================================== P2: Demolition Deathmatch, Sari's strat
# the drop spots of xivjpraids' macro: 1-5 on the odd drops, a-e on the even ones (d: D3's safe spot)
S1 = {"1": (3.5, 26.9), "2": (50, 27.3), "3": (96, 25.4), "4": (3, 70), "5": (50, 69.5)}
S2 = {"a": (8, 42.6), "b": (43.5, 41.1), "c": (90.5, 41.9), "e": (76.5, 60.8)}
SAFE2 = [(28, 33.2), (66, 33.2)]
D3SAFE = (8.5, 57.2)


def pod(c, label, dx=0, dy=-4.2, col="#e05a9a"):
    """A drop spot of Sari's strat: a pink seed, its macro symbol and who drops there."""
    return [rect(c, 2.4, 3.4, 0, col, 0.95, 0.2)] + word((c[0] + dx, c[1] + dy), label, 2.1, "#ffe0ef")


def g24():
    sh = pod(S1["1"], "1 melee", 6.5, 3.6) + pod(S1["3"], "3 D3", -4.8, 3.6) + pod(S1["4"], "4 D3", 5.2, -3.4) \
        + pod(S1["5"], "5 D4", 0, -3.8) + pod(S2["a"], "a melee/D3", 8.2, -3.4) + pod(S2["c"], "c D3", -5.2, -3.4) \
        + pod(S2["e"], "e D4", 0, -3.8)
    sh += word((50, 32.4), "2 T H", 2.1, "#ffe0ef") + word((43.5, 46.3), "b T H", 2.1, "#ffe0ef")
    for i, p in enumerate(SAFE2):
        sh += [dot(p, 1.7, "#3aa0ff")] + word((p[0], p[1] + 3.8), f"safe {i + 1}", 2.1, "#bfe3ff")
    sh += [dot(D3SAFE, 1.7, "#3a9a4a")] + word((D3SAFE[0] + 6.2, D3SAFE[1]), "d D3", 2.1, "#c8f0c8")
    sh += chips([((48, 27.3), "T"), ((52, 27.3), "H")])
    return board(sh, B2, 2, ring_=False)


PAIRS_S = dict(D1=(4, 27), MT=(9, 33.5), ST=(42.5, 25), D2=(49, 25), H2=(45.5, 70.5), D4=(51.5, 70.5))


def g25():
    sh = [vine(B2, (9, 33.5)), vine((99, 40), (95.5, 27.5)), vine((64, 77), (51.5, 70.5))]
    sh += stack((6.5, 30), 4.6) + stack((46, 25), 4.6) + stack((93, 26), 4.6) + stack((5.8, 68.5), 4.6) + stack((48.5, 70.5), 4.6)
    return board(sh, B2, 2, way=dict(WAY2),
                 roles=roles(H1=[(90, 25), (4, 66.5)], D3=[(95.5, 27.5), (7.5, 70.5)], **PAIRS_S))


def g26():
    """game8's close-up of the floor's south-east tile: D4's even drop is just above its round dot."""
    return {"frame": [440, 372], "waymarks": None,
            "arena": {"shape": "square", "at": [50, 50], "w": 100, "h": 84.6, "fill": P2_FILL, "lines": False, "edge": P2_FILL},
            "shapes": [box(0, 18, 100, 30, "#d8d35a", 0.16, 0.1), box(14, 30, 26, 100, "#d8d35a", 0.13, 0.1),
                       box(40, 30, 52, 90, "#d8d35a", 0.13, 0.1),
                       box(57, 52, 95, 95, "#4a4566", 0.55, 0.1),
                       line((90, 57), (90, 92), "#d8d35a", 1.2, 0.9), line((61, 92), (90, 92), "#d8d35a", 1.2, 0.9),
                       ring((81.5, 85.5), 2.0, "#d9d2b8", 0.5, 0.9),
                       arrow((31, 58), (77, 71), "#ff3b2a", 2.0)] + word((30, 48), "D4: 2/4", 3.0, "#ffffff"),
            "roles": roles(D4=(84, 72))}


# ================================================================== P2: Demolition Deathmatch, Ishia's strat
def g27():
    sh = [vine((0, 30), (11, 31)), vine(B2, (27.5, 35.5)), vine((60, 79), (60, 67))]
    return board(sh, B2, 2, roles=roles(D1=(11, 31), MT=(27.5, 35.5), D4=(60, 67)))


def g28():
    sh = [vine((0, 30), (6, 33.5)), vine(B2, (12, 31)), vine((63, 79), (50, 69))] + blink((92.5, 30))
    sh += chips([((14, 37.5), "H"), ((10, 45), "D")])
    return board(sh, B2, 2, roles=roles(MT=(12, 31), D1=(6, 33.5), ST=(92.5, 30), D4=(50, 69)))


def g29():
    sh = [vine(B2, (27.5, 35.5)), vine((99, 49), (88.5, 47.5)), vine((60, 79), (60, 67.5))]
    return board(sh, B2, 2, roles=roles(MT=(27.5, 35.5), D3=(88.5, 47.5), D4=(60, 67.5)))


def g30():
    sh = [vine(B2, (43, 33.5)), vine((99, 49), (88.5, 47.5)), vine((63, 80), (70, 68.5))] + blink((6, 70.5))
    return board(sh, B2, 2, roles=roles(ST=(6, 70.5), MT=(43, 33.5), H1=(48, 30), D1=(55, 27.5), H2=(53, 33), D2=(59, 31),
                                        D3=(88.5, 47.5), D4=(70, 68.5)))


ISHIA_HOME = dict(MT=(21, 36), H1=(73.5, 36.5), ST=(35, 50), D3=(85.5, 50), D2=(23, 62), D4=(73.5, 62))


def ishia_vines(d3=(85.5, 50), d4=(73.5, 62), mt=(21, 36)):
    return [vine(B2, mt), vine((99, 49), d3), vine((65, 80), d4)]


def g31():
    sh = ishia_vines() + small_marker((49.5, 26.5)) + small_marker((3.5, 71.5))
    return board(sh, B2, 2, roles=roles(H2=(49.5, 26.5), D1=(3.5, 71.5), **ISHIA_HOME))


def lines_from(pts, wd=9, o=0.36):
    sh = []
    for p in pts:
        sh += tendrils(p, wd=wd, o=o)
    for p in pts:
        sh += burst(p, 3.2)
    return sh


def g32():
    sh = lines_from([(50, 28), (5, 73)]) + ishia_vines((88, 49.5), (74, 62), (24.5, 36.5))
    sh += small_marker((24.5, 36.5), 6, "#ff9a3a") + small_marker((88, 49.5), 6, "#ff9a3a")
    return board(sh, B2, 2, roles=roles(MT=(24.5, 36.5), D3=(88, 49.5), D1=(12, 49.5), ST=(40, 49.5), H2=(59.5, 49.5),
                                        H1=(74, 36.5), D2=(25, 62), D4=(74, 62)))


def g33():
    sh = lines_from([(21, 37), (87, 50)]) + [vine(B2, (5, 29)), vine((99, 49), (90, 28.5)), vine((65, 80), (44, 73))]
    sh += small_marker((51, 28.5)) + small_marker((3, 72))
    return board(sh, B2, 2, roles=roles(ST=(3, 25.5), MT=(6.5, 29), H1=(51, 28.5), D2=(3, 72), D3=(90, 28.5), H2=(41, 69.5),
                                        D4=(44, 73)))


def g34():
    sh = lines_from([(50, 28), (5, 73)]) + ishia_vines((88, 49.5), (74, 62), (24.5, 36.5))
    sh += small_marker((40, 49.5), 6, "#ff9a3a") + small_marker((74, 62), 6, "#ff9a3a")
    return board(sh, B2, 2, roles=roles(MT=(24.5, 36.5), D3=(88, 49.5), D1=(12, 49.5), ST=(40, 49.5), H2=(59.5, 49.5),
                                        H1=(74, 36.5), D2=(25, 62), D4=(74, 62)))


def g35():
    sh = lines_from([(35, 54), (72, 61)]) + [vine(B2, (6.5, 33.5)), vine((99, 40), (94, 26.5)), vine((65, 80), (46, 72))]
    return board(sh, B2, 2, roles=roles(D1=(3, 28), MT=(6.5, 33.5), ST=(49, 26.5), D2=(54.5, 26.5), H1=(88.5, 26), D3=(94, 26.5),
                                        H2=(42, 69.5), D4=(46, 72)))


PAIRS_I = dict(D1=(4, 27), MT=(6.5, 33.5), ST=(42.5, 25), D2=(49, 25), H1=(90, 25), D3=(95.5, 27.5), H2=(45.5, 70.5), D4=(51.5, 70.5))


def g36():
    sh = [vine(B2, (6.5, 33.5)), vine((99, 40), (95.5, 27.5)), vine((64, 77), (51.5, 70.5))]
    sh += stack((5.5, 30), 4.6) + stack((46, 25), 4.6) + stack((93, 26), 4.6) + stack((48.5, 70.5), 4.6)
    return board(sh, B2, 2, roles=roles(**PAIRS_I))


def g37():
    sh = lines_from([(5, 30), (50, 25), (95, 30), (50, 70)], 9, 0.3) + [vine((0, 31), (6, 33)), vine((99, 32), (96, 34)),
                                                                        vine((60, 72), (70, 75))]
    return board(sh, B2, 2, roles=roles(MT=(25, 35), ST=(29.5, 34.5), D1=(26, 38.5), D2=(31, 38.5), D4=(40.5, 47), H2=(60.5, 48.5),
                                        H1=(70, 36), D3=(74, 38.5)))


ISHIA_SUM = dict(MT=(24.4, 34.5), H1=(74, 34.1), D1=(12.1, 47.4), ST=(40, 47.4), H2=(59.6, 47.4), D3=(87.8, 47.4),
                 D2=(25.4, 60.2), D4=(74.2, 60.2))


def g38():
    sh = [rect((5.5, 26.2), 2.6, 3.6, 0, "#e05a9a", 0.95, 0.2), rect((94.5, 26.2), 2.6, 3.6, 0, "#e05a9a", 0.95, 0.2),
          rect((50, 71.9), 2.6, 3.6, 0, "#e05a9a", 0.95, 0.2)]
    sh += burst((50, 25.5), 3.4) + burst((3, 69.6), 3.4) + burst((97, 69.6), 3.4)
    sh += word((15, 29), "MT·D1") + word((85, 29), "H1·D3") + word((50, 20), "ST·D2") + word((50, 66.5), "H2·D4")
    sh += word((50, 31.5), "1/3: T/H", 2.2, "#bfe3ff") + word((16, 65.5), "1/3: D1 D2", 2.2, "#bfe3ff") \
        + word((84, 65.5), "1/3: D3 D4", 2.2, "#bfe3ff")
    sh += word((25.5, 47.4), "2/4", 2.4, "#ffb0a0") + word((74.5, 47.4), "2/4", 2.4, "#ffb0a0")
    return board(sh, B2, 2, ring_=False, roles=roles(**ISHIA_SUM))


# ================================================================== P3: Stoneringer 2: Stoneringers (the first)
def g39():
    return board([vine((56, 50), (99, 50), 1.6)], (50, 50), 3)


def g40():
    b = (97, 52)
    return board([donut(b, 16, col=SEEDC, o=0.5)] + chips([((86, 45), "D"), ((86, 52), "T"), ((86, 59), "H")]), b, 3)


def g41():
    return board([box(3, 36.5, 97, 97, SEEDC, 0.5, 0.3)] + chips([((26, 32), "D"), ((33, 29), "T"), ((40, 34), "H")]), (97, 55), 3)


def g42():
    return board([vine((8, 46), (50, 2), 1.6)] + chips([((15.5, 42), "D"), ((23, 43.5), "T"), ((37, 40), "H")]), (3, 52), 3)


GLOW43 = dict(D1=(20, 18.5), MT=(26, 24), D2=(75, 9), ST=(70, 24), H1=(16.5, 41), H2=(84.5, 38), D3=(15.5, 56.5), D4=(80, 58.5))
GLOW44 = dict(D1=(23, 8), MT=(30, 18), H1=(15.5, 36), D3=(26, 55.5), D2=(73, 7.5), ST=(68, 18.5), H2=(85.5, 38), D4=(75.5, 56))


def g43():
    b = (50, 3)
    return board([circle(b, 25, DARK, 0.55, 0.3), ring(b, 25, "#e8d36a", 0.35, 0.9)], b, 3, roles=roles(**GLOW43))


def g44():
    b = (50, 5)
    return board(glower(b, 34, 65) + shocks(GLOW44.values()), b, 3, roles=roles(**GLOW44))


def g45():
    return board(tower((50, 50)) + chips([((40, 24), "D"), ((50, 23), "T"), ((62, 24), "H")]), (50, 5), 3,
                 roles=roles(MT=(50, 34)))


# ================================================================== P3: Debris Deathmatch + Spore Sac + Sinister Seeds
B3 = (50, 52)
HOME46 = dict(MT=(50, 35), D1=(33.5, 49.5), D2=(66.5, 51.5), ST=(52.5, 67))


def g46():
    sh = [vine((50, 0), (50, 13)), vine((0, 50.5), (9.5, 51)), vine((100, 51), (89.5, 51)), vine((50, 100), (50, 88.5))]
    return board(sh, B3, 3, roles=roles(D3=(50, 13), H1=(9.5, 51), H2=(89.5, 51), D4=(50, 88.5), **HOME46))


def g47():
    sh = puddles([(62, 12), (11.5, 35.5), (87, 62.5), (36.5, 89.5)], 18)
    sh += [vine((45, 1), (40.5, 10)), vine((1, 52), (6.5, 58)), vine((99, 46), (88, 41.5)), vine((52, 99), (59.5, 88.5))]
    return board(sh, B3, 3, roles=roles(D3=(40.5, 10), H1=(6.5, 58), H2=(88, 41.5), D4=(59.5, 88.5), MT=(50, 35), D1=(33.5, 49.5),
                                        D2=(66.5, 51.5), ST=(50, 67)))


LX3 = [10.5, 36, 62, 88]
LY3 = [10, 36, 62, 88.5]


def roots3(safe, r=18.5):
    pts = [(LX3[i], LY3[j]) for j in range(4) for i in range(4) if (i, j) not in safe]
    return puddles(pts, r)


def g48():
    sh = roots3(SAFE_B) + [vine((46, 2), (15, 8.5)), vine((2, 46), (8.5, 13.5)), vine((98, 50), (91, 85.5)), vine((50, 98), (85, 89.5))]
    return board(sh, B3, 3, roles=roles(D3=(15, 8.5), H1=(8.5, 13.5), H2=(91, 85.5), D4=(85, 89.5), MT=(56, 35), D2=(63, 40),
                                        D1=(32.5, 59.5), ST=(38.5, 63.5)))


STK49 = [(48, 6.5), (6, 51.2), (92, 51.2), (48.5, 94)]


def g49():
    sh = []
    for p in STK49:
        sh += stack(p, 5.0)
    return board(sh, B3, 3, roles=roles(MT=(45.5, 6.5), D3=(51, 6.5), H1=(6, 48.5), D1=(6, 54), H2=(92, 48.5), D2=(92, 54),
                                        D4=(45.5, 94), ST=(51.5, 94)))


def diamond_lines(pts, wd=8, o=0.38):
    """The lines from four stacks or markers at the middle of each edge: along the edge, across the middle, and the
    diagonals joining the neighbours."""
    n, w, e, s = pts
    sh = [rect(n, wd, 260, 90, MAG, o, 0.2), rect(s, wd, 260, 90, MAG, o, 0.2), rect(w, wd, 260, 0, MAG, o, 0.2),
          rect(e, wd, 260, 0, MAG, o, 0.2), rect(n, wd, 260, 0, MAG, o, 0.2), rect(w, wd, 260, 90, MAG, o, 0.2)]
    for a, b in ((n, w), (n, e), (s, w), (s, e)):
        mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        sh.append(rect(mid, wd, 200, bearing(a, b), MAG, o, 0.2))
    return sh


ADDS50 = [(56, 5), (7, 38), (93, 60), (33, 93)]


def g50():
    sh = diamond_lines([(48, 6.5), (6, 51), (92, 51), (48.5, 94)]) + adds(ADDS50)
    sh += [vine((40, 1), (26.5, 17.5)), vine((1, 45), (13, 30)), vine((99, 56), (84, 74)), vine((60, 99), (73, 87.5))]
    return board(sh, B3, 3, roles=roles(D3=(26.5, 17.5), H1=(13, 30), MT=(40, 34.5), D1=(29, 43), D2=(61, 42.5), ST=(40.5, 66),
                                        H2=(84, 74), D4=(73, 87.5)))


def g51():
    sh = adds([(46, 26), (31, 41), (64.5, 57), (49.5, 70)])
    sh += [vine((55, 1), (47.5, 11)), vine((1, 45), (12, 33)), vine((99, 48), (85, 70)), vine((47, 99), (51, 91.5))]
    return board(sh, B3, 3, roles=roles(D3=(47.5, 11), H1=(12, 33), D1=(26.5, 35), MT=(40, 34.5), D2=(71, 59), ST=(57.5, 64.5),
                                        H2=(85, 70), D4=(51, 91.5)))


def g52():
    sh = adds([(33, 38.5), (42, 34), (56.5, 65), (61.5, 61.5)])
    sh += [vine((55, 1), (41.5, 11)), vine((1, 45), (12, 33)), vine((99, 48), (79.5, 70)), vine((47, 99), (51, 91.5))]
    return board(sh, B3, 3, roles=roles(D3=(41.5, 11), MT=(37.5, 29.5), D1=(26.5, 35), H1=(12, 33), D2=(66, 66.5), ST=(53.5, 71.5),
                                        H2=(79.5, 70), D4=(51, 91.5)))


def g53():
    sh = [vine((47, 1), (35, 10)), vine((1, 55), (8, 66)), vine((99, 50), (90.5, 64.5)), vine((40, 99), (33.5, 93.5))]
    return board(sh, B3, 3, roles=roles(D1=(32, 31), MT=(38, 31), ST=(32, 38.5), D2=(38, 39), D3=(35, 10), H1=(8, 66),
                                        H2=(90.5, 64.5), D4=(33.5, 93.5)))


def g54():
    sh = puddles([(33, 7), (3, 65), (96, 68), (29.5, 93)], 17) + seed_marker((30.5, 33), 14)
    return board(sh, B3, 3, roles=roles(MT=(27.5, 30), ST=(33.5, 30), D2=(27.5, 36), D1=(33.5, 36), D3=(33, 7), H1=(4, 65),
                                        H2=(94.5, 70), D4=(29.5, 93)))


MK55 = [(50, 27), (26.5, 51), (72.5, 51), (50, 75)]
ERUPT55 = [(31, 8), (52, 5), (4, 41), (4, 59), (96, 43), (96, 63), (34, 94), (51, 96)]


def g55():
    sh = puddles(ERUPT55, 17)
    for p in MK55:
        sh += seed_marker(p, 14)
    return board(sh, B3, 3, roles=roles(MT=(50, 28), D1=(26.5, 51), D2=(72.5, 51), ST=(50, 75), D3=(73, 7), H1=(5, 27),
                                        H2=(94, 28), D4=(73, 95)))


def g56():
    sh = puddles(ERUPT55, 26)
    for p in MK55:
        sh += tendrils(p, wd=7.5, o=0.32)
    for p in MK55:
        sh += burst(p)
    sh += stack((56, 58.5), 4.8)
    return board(sh + chips([((41, 43), "T"), ((56, 42.5), "D"), ((56, 58.5), "H")]), None, 3)


def g57():
    return board(stack((54, 60), 5.4) + chips([((51, 57.5), "D"), ((58, 60), "H"), ((51.5, 63), "T")]), (50, 49), 3)


SPREAD58 = dict(D1=(49, 31.5), H1=(66.5, 35), D3=(75, 54), MT=(64, 68.5), D4=(49, 71.5), H2=(34.5, 67), D2=(29.5, 53), ST=(32.5, 37.5))


def g58():
    b = (50, 51)
    return board(cones8(b, SPREAD58.values()) + facing(b, 135), b, 3, roles=roles(**SPREAD58))


MK59 = [(50, 6), (2, 52), (97, 52), (50, 96)]


def g59():
    sh = []
    for p in MK59:
        sh += seed_marker(p, 14)
    sh += puddle((31, 33), 17)
    return board(sh, B3, 3, roles=roles(D3=(50, 6), H1=(3.5, 52), H2=(95, 52), D4=(49, 95), D1=(28, 30), MT=(34, 29.5),
                                        ST=(28, 35.5), D2=(34, 36.5)))


ERUPT60 = [(31, 33), (48.5, 33), (66, 35), (66, 53)]


def g60():
    sh = []
    for p in MK59:
        sh += seed_marker(p, 14)
    sh += puddles(ERUPT60, 17)
    sh += [arrow((31, 34), (66, 34), "#ff5a2a", 1.4), arrow((66, 37), (66, 64), "#ff5a2a", 1.4), arrow((65, 67), (44, 67), "#ff5a2a", 1.4)]
    return board(sh, B3, 3, roles=roles(MT=(27.5, 64), ST=(34.5, 64), D2=(27.5, 71), D1=(34.5, 71), D3=(49.5, 5.5), H1=(5, 50.5),
                                        H2=(95, 49.5), D4=(49, 96)))


def g61():
    sh = puddles(ERUPT60, 26) + diamond_lines([(50, 5), (3, 52), (97, 52), (50, 96)], 7.5, 0.34) + burst((50, 96), 3.4)
    sh += stack((20, 79), 5.2)
    return board(sh + chips([((15, 73.5), "D"), ((21, 80), "H"), ((25.5, 84), "T")]), None, 3)


def g62():
    return board(stack((20.5, 79.5), 5.2) + chips([((15, 74.5), "D"), ((21, 80.5), "H"), ((25.5, 84.5), "T")]), (28, 72), 3)


SPREAD63 = dict(D2=(26, 53.5), ST=(44.5, 57.5), H2=(10, 59.5), D4=(7.5, 76), D1=(52, 76.5), MT=(12, 89.5), D3=(26, 93.5), H1=(41.5, 91))


def g63():
    b = (26, 76)
    return board(cones8(b, SPREAD63.values()) + facing(b, 225), b, 3, roles=roles(**SPREAD63))


# ================================================================== P3: Stoneringer 2 + Strange Seeds
def slash(a, b):
    mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    return [line((a[0] - 1, b[1] - 2), (b[0] + 1, a[1] + 2), "#111111", 0.7, 0.95), dot(mid, 1.0, "#e05050")]


PAIRS66 = [((22, 24), (29, 32)), ((68, 24), (75, 32)), ((21, 71), (29, 79)), ((68, 71), (75, 79))]


def g66():
    sh = [vine((50, 58), (50, 99), 1.6)]
    for a, b in PAIRS66:
        sh += slash(a, b)
    return board(sh, (50, 51), 3, roles=roles(MT=(22, 24), D3=(29, 32), ST=(68, 24), D4=(75, 32), D1=(21, 71), H1=(29, 79),
                                              D2=(68, 71), H2=(75, 79)))


DROP67 = [(26, 28), (72, 28), (26, 74), (72, 75)]


def g67():
    b = (50, 97)
    sh = [donut(b, 16, col=SEEDC, o=0.45)] + lines_from(DROP67, 8, 0.36)
    return board(sh + chips([((47, 84), "D"), ((52, 85), "H"), ((47.5, 88.5), "T")]), b, 3)


def g68():
    b = (50, 96)
    sh = [box(3, 3, 63.5, 97, SEEDC, 0.5, 0.3)]
    for p in [(69, 31), (80.5, 40), (81, 50), (69.5, 61)]:
        sh += small_marker(p, 10.5)
    return board(sh + chips([((69.5, 49), "H"), ((75.5, 56), "T")]), b, 3,
                 roles=roles(D1=(69, 31), D2=(80.5, 40), D3=(81, 50), D4=(69.5, 61)))


def g69():
    b = (50, 3)
    sh = [vine((56, 6), (99, 40), 1.6)]
    for p in [(26, 27.5), (73, 27.5), (26, 73), (73.5, 74)]:
        sh += small_marker(p, 10)
    return board(sh, b, 3, roles=roles(D1=(26, 27.5), D2=(73, 27.5), D3=(26, 73), D4=(73.5, 74), MT=(46.5, 31), ST=(52.5, 28.5),
                                       H1=(43.5, 41.5), H2=(53, 43)))


def g70():
    b = (97, 50)
    sh = lines_from([(26, 27), (72, 27), (26, 74), (72, 74)], 8, 0.36) + [circle(b, 26, SEEDC, 0.5, 0.3), ring(b, 26, SEEDRIM, 0.45, 0.85)]
    return board(sh + chips([((59, 51), "H"), ((65, 48), "T"), ((64.5, 57), "D")]), b, 3)


def g71():
    return board(tower((50, 50)) + chips([((78, 44), "D"), ((81, 51), "T"), ((78, 59.5), "H")]), (97, 50), 3, roles=roles(ST=(68, 51)))
