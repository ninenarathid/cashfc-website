"""Every scene of the M5S guide, redrawn from game8's strategy-board pictures (440x440, square).

x and y in % of the frame, sizes in % of the width. Measured on 5 % grid sheets (.work/m5s/grid) and checked
by laying ours over game8's at half strength (overlay.mjs) and on build.mjs's compare sheets.

One floor all fight: the square dance floor, 40 yalms, 91.6 % wide at the centre, eight by eight tiles of 5 yalms
(11.45 %). The waymark preset of the macro: ABCD 15 yalms out on the tile lines, 1234 at (±7.5, ±7.5) yalms.
Dancing Green is the boss point, in the middle unless game8 draws him elsewhere.

Disco Infernal and Funky Floor turn the floor into a checkerboard of red (damage) and dark tiles; "odd" is the
pattern with the tile north-east of the centre red, "even" the other one. The spotlights are yellow discs at tile
centres. game8's three pictures that are cropped to the floor's edge (the debuff spots) are mapped onto ours.

The frogtourage is a pixel picture (m5s-frog in field-art.json). The other things players watch are plain shapes:
the spotlights (yellow discs, or a yellow ring round a player), the Wavelength alpha / beta debuffs
(an orange / blue tag), the boss's lit hand and the frogs' half-room tells (arcs), and game8's generic role chips
T / H / D (anybody of that role).
"""
import math

R = lambda v: round(v, 2)

ORANGE = "#ff9f1a"
RED = "#e0453a"
TILE_RED = "#b8473c"
PINK = "#e0559a"
YELLOW = "#f5d742"
BLUE = "#5aa8e8"
WHITE = "#ffffff"
FLOOR = "#3b3447"
GRID = "#c8963e"

# ------------------------------------------------------------------ the floor
C = (50.0, 50.0)
E0, E1 = 4.2, 95.8          # the floor's edges
T = (E1 - E0) / 8           # one tile, 11.45 %
LINES = [E0 + T * k for k in range(9)]
ARENA = {"shape": "square", "at": [50, 50], "w": 91.6, "h": 91.6, "fill": FLOOR, "lines": False, "edge": "#c9a25a"}
WAYMARKS = {"A": [50, 15.65], "B": [84.35, 50], "C": [50, 84.35], "D": [15.65, 50],
            "1": [67.2, 32.8], "2": [67.2, 67.2], "3": [32.8, 67.2], "4": [32.8, 32.8]}


def tc(r, c):
    """The centre of tile (row r, column c), both from 0 at the north-west."""
    return (E0 + T * (c + 0.5), E0 + T * (r + 0.5))


def g8crop(p):
    """A point of game8's pictures cropped to the floor's edge (the debuff spots) onto ours."""
    return (E0 + p[0] * (E1 - E0) / 100, E0 + p[1] * (E1 - E0) / 100)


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


def donut(at, r, r2, c=ORANGE, o=0.42):
    return {"t": "donut", "at": [R(at[0]), R(at[1])], "r": R(r), "r2": R(r2), "c": c, "o": o, "wd": 0.3}


def arc(c, r, a0, a1, col=ORANGE, wd=0.8, o=0.95, n=12):
    """An arc round c from angle a0 to a1 (clockwise), as short lines."""
    pts = [off(c, a0 + (a1 - a0) * k / n, r) for k in range(n + 1)]
    return [line(pts[k], pts[k + 1], col, wd, o) for k in range(n)]


def bearing(a, b):
    return math.degrees(math.atan2(b[0] - a[0], -(b[1] - a[1]))) % 360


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


def stack(c, d=5.6):
    """game8's stack marker: double chevrons on four sides, all pointing at the stack."""
    out = []
    for a in (0, 90, 180, 270):
        out += chev2(off(c, a, d), a + 180)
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


def word(c, s, size=2.6, col="#ffffff"):
    """A short label on a dark plate."""
    w = 1.0 + 0.62 * size * len(s)
    return [rect(c, w, size * 1.5, 0, "#1d2030", 0.85, 0.2), text(c, s, size, col)]


def roles(**kw):
    out = {}
    for k, v in kw.items():
        if isinstance(v[0], (list, tuple)):
            out[k] = [[R(p[0]), R(p[1])] for p in v]
        else:
            out[k] = [R(v[0]), R(v[1])]
    return out


def target(c=C, r=10.5):
    return ring(c, r, RED, 0.6, 0.95)


def grid():
    """The dance floor's tile lines."""
    out = []
    for v in LINES[1:-1]:
        out.append(line((v, E0), (v, E1), GRID, 0.25, 0.5))
        out.append(line((E0, v), (E1, v), GRID, 0.25, 0.5))
    return out


def disco(odd=True, o=0.85):
    """Funky Floor's checkerboard: odd = the tile north-east of the centre is red (game8's first picture)."""
    out = []
    for r in range(8):
        for c in range(8):
            if (r + c) % 2 == (1 if odd else 0):
                x, y = tc(r, c)
                out.append(rect((x, y), T - 0.9, T - 0.9, 0, TILE_RED, o, 0.3))
    return out


SPOTS = [(1, 1), (1, 6), (2, 3), (3, 5), (4, 2), (5, 4), (6, 1), (6, 6)]


def spotlights(cells=SPOTS, r=5.6):
    """The spotlights: a yellow disc at the centre of a tile."""
    return [circle(tc(*rc), r, YELLOW, 0.6, 0.45) for rc in cells]


def spot_ring(c, r=5.3):
    """A spotlight round a player (game8's yellow ring)."""
    return [circle(c, r, YELLOW, 0.25, 0.2), ring(c, r, YELLOW, 0.9, 0.95)]


def art(id_, size, at, **kw):
    """A field picture (scripts/guides/field-art.json), centred on `at`; the render keeps it inside the frame."""
    return {"t": "art", "id": id_, "size": size, "at": [R(at[0]), R(at[1])], **kw}


def frog(c):
    """A frogtourage: the afro'd frog dancer in his white disco shirt (pixel picture m5s-frog)."""
    return [art("m5s-frog", 7.5, c)]


def frogs(lst):
    out = []
    for p in lst:
        out += frog(p)
    return out


def hand(side, c=C, col=ORANGE):
    """The boss's lit hand: two arcs on the side that is hit first (W or E)."""
    mid = 270 if side == "W" else 90
    return arc(c, 9.0, mid - 60, mid + 60, col, 0.8) + arc(c, 11.5, mid - 55, mid + 55, col, 0.8)


def half(side, col=ORANGE, o=0.42):
    """Half of the room (to the floor's edge and a little past it, as game8 draws it)."""
    return {"W": box(0, 0, 50, 100, col, o), "E": box(50, 0, 100, 100, col, o),
            "N": box(0, 0, 100, 50, col, o), "S": box(0, 50, 100, 100, col, o)}[side]


def tri(side, c=C, col=ORANGE, o=0.42):
    """A quarter of the room from the centre to two corners (N, E, S, W)."""
    d = {"N": 0, "E": 90, "S": 180, "W": 270}[side]
    return cone(c, d, 90, 72, col, o)


def board(shapes=(), boss=C, ring_=True, way=True, floor=None, **kw):
    """A scene on the dance floor; the boss gets its target ring."""
    sh = []
    if floor is not None:
        sh += disco(floor)
    sh += grid() + list(shapes)
    if boss is not None and ring_:
        sh.append(target(boss))
    s = {"shapes": sh}
    if not way:
        s["waymarks"] = None
    if boss is not None:
        s["boss"] = [R(boss[0]), R(boss[1])]
    s.update(kw)
    return s


# ================================================================== setup
def waymarks():
    return board((), boss=None)


# ================================================================== Flip to A-side / B-side: the fixed spots
FIXED = dict(H1=(50.0, 36.8), MT=(42.4, 43.6), D3=(56.0, 43.9), D4=(60.6, 43.9),
             ST=(41.8, 55.7), D1=(56.0, 55.2), D2=(60.2, 55.0), H2=(50.0, 61.1))


def jingle_fixed():
    sh = word((75.0, 43.9), "Range D3/D4", 2.4, "#8fd3ff") + word((75.0, 55.2), "Melee D1/D2", 2.4, "#ffb08a")
    return board(sh, roles=roles(**FIXED))


SNAP_E = dict(H1=(53.0, 36.5), MT=(51.4, 43.4), D3=(56.4, 43.9), D4=(63.3, 44.1),
              ST=(52.0, 55.0), D1=(57.2, 55.0), D2=(63.3, 55.5), H2=(53.3, 62.5))
SNAP_W = dict(H1=(47.0, 36.0), MT=(36.6, 43.6), D3=(42.6, 44.0), D4=(48.8, 44.0),
              ST=(37.3, 55.5), D1=(43.0, 55.2), D2=(48.8, 55.5), H2=(47.3, 62.0))


def snap(hit, pos=None, floor=None, chips_=None, lit=True):
    """X-snap Twist: the half on the side of the lit hand is hit (orange); the party on the other half."""
    sh = [half(hit)] + (hand(hit) if lit else [])
    if chips_:
        sh += chips(chips_)
    if pos:
        return board(sh, floor=floor, roles=roles(**pos))
    return board(sh, floor=floor)


def play_a():
    """Play A-side: three cones from the boss, at the roles to the north (game8's picture)."""
    ap = (50.0, 46.0)
    sh = [cone(ap, 305, 39, 75), cone(ap, 2, 38.5, 75), cone(ap, 51, 39, 75)]
    return board(sh, roles=roles(**FIXED))


def play_b():
    """Play B-side: a wide band north-south through the boss; everybody in the fixed spots stands in it."""
    return board([box(38.8, 0, 61.6, 100)], roles=roles(**FIXED))


# ================================================================== Disco Infernal (first)
def disco_read():
    """① The floor turns to a checkerboard: read the four tiles at the boss's feet."""
    sh = spotlights()
    for a, b in (((38.3, 38.3), (61.7, 38.3)), ((61.7, 38.3), (61.7, 61.7)), ((61.7, 61.7), (38.3, 61.7)), ((38.3, 61.7), (38.3, 38.3))):
        sh.append(line(a, b, "#38e8ff", 1.2, 0.98))
    return board(sh, floor=True, boss=None)


def disco_shift():
    """② Funky Floor: the red tiles go off, then the red moves (here: the other half of the tiles)."""
    return board(spotlights(), floor=False, boss=None)


def disco_donut():
    """③ Outside In: the donut first; at the boss's feet, on a dark tile."""
    sh = spotlights() + [donut(C, 75, 11.0)] + chips([((45.6, 46.5), "T"), ((52.3, 56.6), "D"), ((56.8, 54.8), "H")])
    return board(sh, floor=True, ring_=False)


def disco_circle():
    """④ Then the circle at the boss: away from it, onto dark tiles."""
    sh = spotlights() + [circle((50.3, 49.5), 16.0)] + chips([((67.3, 31.2), "T"), ((68.8, 57.8), "D"), ((33.0, 65.7), "H")])
    return board(sh, floor=False, ring_=False)


def pair_tile(rc, a, b, crop=True):
    """A debuff spot: the tile lit pale, the first seat at its upper left, the second at its lower right."""
    x, y = tc(*rc)
    q = T * 0.22
    sh = [rect((x, y), T - 0.6, T - 0.6, 0, "#f3ecd6", 0.42, 0.35),
          line((x - T * 0.3, y + T * 0.3), (x + T * 0.3, y - T * 0.3), "#000000", 0.7, 0.95)]
    return sh, {a: (x - q, y - q), b: (x + q, y + q)}


def frame(x0, x1, col, label, ly, side_word, sy=50.0):
    """game8's coloured frame round one half of the floor, with its pairs and its side."""
    sh = [line((x0, E0), (x1, E0), col, 0.8), line((x1, E0), (x1, E1), col, 0.8), line((x1, E1), (x0, E1), col, 0.8),
          line((x0, E1), (x0, E0), col, 0.8)]
    sh += word(((x0 + x1) / 2, ly), label, 2.6, col)
    sh += word((x0 + 6.5 if side_word == "West" else x1 - 6.0, sy), side_word, 2.6, col)
    return sh


DEBUFF_SPOTS = {  # pattern: (red tiles at the boss's feet, {pair: [tiles]})
    1: ([(3, 4), (4, 3)], {("H1", "D3"): [(6, 1)], ("MT", "D1"): [(2, 3), (3, 2)],
                           ("ST", "D2"): [(4, 5), (5, 4)], ("H2", "D4"): [(1, 6)]}),
    2: ([(3, 3), (4, 4)], {("H1", "D3"): [(1, 1)], ("MT", "D1"): [(4, 2), (5, 3)],
                           ("ST", "D2"): [(2, 4), (3, 5)], ("H2", "D4"): [(6, 6)]}),
}


def debuff_spots(pattern):
    """⑤ / the simple way: where each pair stands when its Burn Baby Burn runs out (one of a pair at a time)."""
    red, pairs = DEBUFF_SPOTS[pattern]
    sh = [rect(tc(*rc), T - 0.9, T - 0.9, 0, TILE_RED, 0.88, 0.3) for rc in red]
    pos = {}
    for (a, b), tiles in pairs.items():
        for rc in tiles:
            s, p = pair_tile(rc, a, b)
            sh += s
            for k, v in p.items():
                pos.setdefault(k, []).append(v)
    sh += frame(E0 + 0.4, 49.6, "#ff3b3b", "H1/D3 | MT/D1", 9.0 if pattern == 1 else 91.0, "West")
    sh += frame(50.4, E1 - 0.4, "#2fe0ff", "ST/D2 | H2/D4", 91.0 if pattern == 1 else 9.0, "East")
    ps = {k: (v[0] if len(v) == 1 else v) for k, v in pos.items()}
    return board(sh, boss=None, roles=roles(**ps))


def disco_snap():
    """⑥ The X-snap Twist again (the west half here), the floor still red and dark."""
    return snap("W", floor=True, chips_=[((52.8, 34.6), "T"), ((53.3, 53.8), "H"), ((52.8, 58.3), "D")])


def floor_read(odd):
    """The simple way: the floor as it turns (pattern 1: north-east and south-west red at the boss's feet)."""
    return board(spotlights(), floor=odd, boss=None)


# ================================================================== Let's Dance! + Wavelength alpha / beta
def wavelength():
    """The pairs lined up north to south by their seconds at the start of Let's Dance! (8 / 13 / 18 / 23)."""
    sh = []
    for y, s in ((30.5, "8s"), (43.5, "13s"), (55.5, "18s"), (67.5, "23s")):
        sh += [rect((46.6, y), 3.6, 4.0, 0, "#e08a2a", 0.95, 0.25), text((46.6, y), "α", 2.6),
               rect((51.4, y), 3.6, 4.0, 0, "#3f7fd0", 0.95, 0.25), text((51.4, y), "β", 2.6)]
        sh += word((60.5, y), s, 3.0)
    return board(sh)


# ================================================================== Ride the Waves
def waves(beats):
    if beats == 8:
        sh = [box(E0, E0, LINES[1], 50), box(LINES[2], E0, LINES[4], 50), box(LINES[5], E0, E1, 50)]
        pos = dict(MT=(21.0, 29.5), D1=(22.0, 50.0), H1=(20.8, 66.0), D3=(21.0, 81.2),
                   ST=(56.0, 31.0), D2=(56.0, 46.5), H2=(56.0, 66.0), D4=(56.0, 81.0))
        sh += [circle(p, 10.2, PINK, 0.4) for p in pos.values()]
        return board(sh, boss=(38.5, 38.5), roles=roles(**pos))
    L = LINES
    sh = [box(L[0], L[0], L[1], L[7]), box(L[1], L[0], L[2], L[3]), box(L[2], 50, L[3], L[7]),
          box(L[3], L[0], L[4], L[7]), box(L[4], L[0], L[5], 50), box(L[5], 50, L[6], L[7]),
          box(L[6], L[0], L[8], L[7])]
    pos = dict(MT=(31.5, 33.0), D1=(33.5, 40.5), ST=(66.5, 33.0), D2=(66.5, 40.5),
               H1=(20.8, 66.5), D3=(20.8, 73.5), H2=(55.7, 66.5), D4=(55.7, 73.5))
    for a, b in (("MT", "D1"), ("ST", "D2"), ("H1", "D3"), ("H2", "D4")):
        m = ((pos[a][0] + pos[b][0]) / 2, (pos[a][1] + pos[b][1]) / 2)
        sh += stack(m, 6.2)
    return board(sh, boss=(47.5, 38.5), roles=roles(**pos))


# ================================================================== Frogtourage (first)
def frogs_ew():
    """East and west safe (8 beats): the MT group west, the ST group east."""
    sh = [box(E0, E0, E1, LINES[3]), box(E0, LINES[5], E1, E1), box(LINES[2], LINES[3], LINES[6], LINES[5])]
    pos = dict(H1=(7.7, 41.5), MT=(24.6, 41.6), D3=(7.6, 57.0), D1=(24.4, 56.7),
               D2=(76.3, 40.9), D4=(93.0, 41.8), ST=(75.2, 57.0), H2=(91.2, 56.7))
    sh += [circle(p, 9.4, PINK, 0.4) for p in pos.values()]
    return board(sh, boss=None, roles=roles(**pos))


def frogs_ns():
    """North and south safe (8 beats): the MT group north, the ST group south."""
    sh = [box(E0, LINES[2], E1, LINES[6]), box(E0, E0, LINES[3], LINES[2]), box(LINES[5], E0, E1, LINES[2]),
          box(E0, LINES[6], LINES[3], E1), box(LINES[5], LINES[6], E1, E1)]
    pos = dict(D3=(42.6, 7.0), H1=(59.1, 7.0), D1=(42.6, 23.4), MT=(59.1, 23.3),
               ST=(42.4, 75.9), D2=(59.1, 75.9), H2=(42.4, 92.3), D4=(59.1, 92.3))
    sh += [circle(p, 9.1, PINK, 0.4) for p in pos.values()]
    return board(sh, boss=None, roles=roles(**pos))


# ================================================================== Disco Infernal (second) + Back-up Dance
def frog_cone(f, who, spread=30, ln=70):
    return cone(f, bearing(f, who), spread, ln, BLUE, 0.45)


def disco2(step):
    if step == 1:
        pos = dict(MT=(49.5, 19.7), H1=(20.8, 49.2), H2=(78.8, 48.8), ST=(49.3, 76.5),
                   D3=(32.2, 31.2), D4=(67.8, 30.8), D1=(31.7, 66.2), D2=(67.8, 66.0))
        fr = {"D3": (39.2, 35.0), "D4": (61.7, 34.2), "D1": (39.5, 62.5), "D2": (62.2, 62.2)}
        lit = ["MT", "H1", "H2", "ST"]
    else:
        pos = dict(D3=(20.8, 20.0), D4=(78.7, 21.2), D1=(20.8, 76.7), D2=(78.2, 76.2),
                   MT=(49.0, 25.2), H1=(29.3, 48.0), H2=(71.5, 48.0), ST=(49.0, 68.7))
        fr = {"MT": (49.8, 35.5), "H1": (39.5, 45.5), "H2": (61.0, 45.5), "ST": (49.8, 58.0)}
        lit = ["D3", "D4", "D1", "D2"]
    sh = [frog_cone(f, pos[k]) for k, f in fr.items()]
    for k in lit:
        sh += spot_ring(pos[k])
    sh += frogs(fr.values())
    return board(sh, roles=roles(**pos))


# ================================================================== Frogtourage (second) + Do the Hustle
def frogs2(step):
    if step == 1:
        sh = [tri("N"), tri("W"), tri("E")] + frogs([(27.5, 71.3), (73.3, 71.3)])
        sh += chips([((45.3, 63.1), "D"), ((52.2, 62.6), "T"), ((58.7, 66.0), "H")])
        return board(sh)
    if step == 2:
        sh = [tri("N"), tri("W"), tri("S")] + frogs([(27.3, 25.4), (72.3, 25.4)])
        sh += chips([((63.5, 41.4), "D"), ((70.7, 48.3), "T"), ((63.5, 54.0), "H")])
        return board(sh)
    if step == 3:
        sh = [half("W")] + hand("W") + frogs([(72.8, 24.2)])
        sh += chips([((63.3, 40.5), "D"), ((70.5, 47.5), "T"), ((63.3, 53.3), "H")])
        return board(sh)
    if step == 4:
        sh = [box(0, 0, 100, LINES[3]), box(0, LINES[5], 100, 100)]
        pos = dict(MT=(30.2, 42.8), H1=(30.0, 54.5), H2=(69.5, 42.5), ST=(69.0, 54.3),
                   D4=(48.5, 44.2), D1=(55.2, 44.2), D3=(48.5, 50.8), D2=(54.7, 51.0))
        fr = {"MT": (39.0, 35.8), "H2": (62.3, 35.0), "H1": (39.0, 59.2), "ST": (61.5, 58.3)}
        sh += [frog_cone(f, pos[k], 28, 80) for k, f in fr.items()] + frogs(fr.values())
        return board(sh, roles=roles(**pos))
    if step == 5:
        sh = [box(LINES[2], 0, LINES[6], 100)]
        pos = dict(D3=(21.2, 20.8), D4=(76.8, 20.8), D1=(22.8, 76.1), D2=(76.8, 76.8),
                   H1=(16.7, 45.3), MT=(15.3, 50.1), ST=(82.8, 49.1), H2=(88.2, 47.6))
        fr = {"D3": (27.5, 25.4), "D4": (72.8, 25.4), "D1": (27.5, 70.4), "D2": (72.8, 70.4)}
        sh += [frog_cone(f, pos[k], 30, 60) for k, f in fr.items()] + frogs(fr.values())
        return board(sh, boss=(49.2, 48.4), roles=roles(**pos))
    # step 6: the boss's half and two frogs' halves at once; only the north-north-east wedge is left
    fl, fr_ = (27.5, 29.0), (72.5, 29.0)
    sh = [half("W"), tri("S"), tri("E")]
    sh += [cone(C, 270, 180, 7.5, BLUE, 0.55)] + arc(C, 8.5, 200, 340, WHITE, 0.8)
    sh += [cone(fl, 225, 180, 4.5, BLUE, 0.55)] + arc(fl, 5.0, 150, 300, WHITE, 0.7)
    sh += [cone(fr_, 135, 180, 4.5, BLUE, 0.55)] + arc(fr_, 5.0, 60, 210, WHITE, 0.7)
    sh += frogs([fl, fr_])
    return board(sh)


# ================================================================== Funky Floor (second) + beats + Outside In / Inside Out
FIELD2_PAIRS = dict(MT=(42.0, 39.2), D3=(47.5, 44.5), H2=(63.8, 39.7), D4=(69.3, 45.0),
                    D1=(47.5, 63.7), H1=(42.0, 68.5), D2=(69.3, 63.7), ST=(64.7, 67.7))


def field2(step):
    if step == 1:
        sh = []
        for a, b in (("MT", "D3"), ("H2", "D4"), ("H1", "D1"), ("ST", "D2")):
            m = ((FIELD2_PAIRS[a][0] + FIELD2_PAIRS[b][0]) / 2, (FIELD2_PAIRS[a][1] + FIELD2_PAIRS[b][1]) / 2)
            sh += stack(m, 7.0)
        return board(sh, floor=True, roles=roles(**FIELD2_PAIRS))
    if step == 2:
        sh = [donut((49.8, 50.5), 75, 10.8)] + chips([((54.3, 40.0), "T"), ((58.7, 46.0), "H"), ((43.3, 53.3), "D")])
        return board(sh, floor=False, ring_=False)
    if step == 3:
        sh = [circle((49.5, 48.8), 15.8)] + chips([((65.0, 28.4), "T"), ((72.3, 56.0), "H"), ((29.7, 65.5), "D")])
        return board(sh, floor=False, ring_=False)
    pos = dict(D3=(24.0, 24.3), H2=(70.2, 19.1), D4=(80.7, 32.9), MT=(42.3, 41.0),
               ST=(64.5, 46.8), D1=(35.7, 56.3), D2=(58.5, 57.9), H1=(29.8, 79.9))
    sh = [circle(p, 7.5, ORANGE, 0.42) for p in pos.values()]
    return board(sh, floor=True, roles=roles(**pos))
