"""Every scene of the M4S guide, redrawn from game8's strategy-board pictures (440x440 / 880x880, square).

x and y in % of the frame, sizes in % of the width. Measured on 5 % grid sheets (.work/m4s/grid) and checked
by laying ours over game8's at half strength (overlay.mjs) and on build.mjs's compare sheets.

First half: the square floor (40 y), 89 % wide at the centre; its four-by-four tiles and the waymark preset of
the macro (ABCD 10 y out on the tile lines, 1234 5 y out in the middle of the inner tiles). Wicked Thunder is the
boss point in the middle. Electrope Edge 2 lays a five-by-five Lightning Cage over it.
After Stampeding Thunder only the east column of the floor is left (Electron Stream).

Second half: a new floor, a rectangle (4 by 3 tiles) with Wicked Thunder, grown huge, beyond its north edge: the
boss point at the top. Azure Thunder leaves a round floor in it; Flame Slash leaves two strips, west and east.

The things players watch that game8 draws as pictures are our pixel pictures (field-art.json): the Gun Batteries
(a small clump of violet cubes at the edge), the Electromines (the same cubes, bigger, in the corners), the Wicked
Replicas (plain, gun-armed, winged) and Chain Lightning's swords. The rest are plain shapes: the boss's tell over her head
(pink diamonds close together / dark diamonds apart), the Electrical Condenser debuff (a violet tag with 22 / 42),
Positron / Negatron (a yellow / blue tag with 3), the Electron Stream debuffs (a violet orb, a green tag, a white
ring), the exaflares of Wicked Blaze (orange rings with white chevrons), Raining Swords' towers (red
rings) and game8's generic role chips T / H / D (anybody of that role).
"""
import math

R = lambda v: round(v, 2)

ORANGE = "#ff9f1a"
RED = "#e0453a"
PINK = "#d0459a"
VIOLET = "#7b4fd6"
YELLOW = "#ffd84d"
BLUE = "#4fa3e0"
GREEN = "#3fbf7f"
FLOOR1 = "#3d4863"
FLOOR2 = "#4a3a34"
DEAD = "#2f3f5e"

# ------------------------------------------------------------------ first-half floor
C = (50.0, 50.0)
K = 89 / 40  # % per yalm
ARENA = {"shape": "square", "at": [50, 50], "w": 89, "h": 89, "fill": FLOOR1, "lines": False, "edge": "#8ea2c8"}
WAYMARKS = {"A": [50, 27.75], "B": [72.25, 50], "C": [50, 72.25], "D": [27.75, 50],
            "1": [61.1, 38.9], "2": [61.1, 61.1], "3": [38.9, 61.1], "4": [38.9, 38.9]}
E0, E1 = 5.5, 94.5          # the floor's edges
TL = (27.75, 50.0, 72.25)   # the tile lines
CELL = [5.5 + 17.8 * k for k in range(6)]   # Lightning Cage's five-by-five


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


def cone(at, d, spread, ln, c=ORANGE, o=0.5, wd=0.25):
    return {"t": "cone", "at": [R(at[0]), R(at[1])], "dir": R(d % 360), "spread": R(spread), "len": R(ln), "c": c, "o": o, "wd": wd}


def rect(at, w, h, rot=0, c=ORANGE, o=0.4, wd=0.25):
    return {"t": "rect", "at": [R(at[0]), R(at[1])], "w": R(w), "h": R(h), "rot": R(rot), "c": c, "o": o, "wd": wd}


def box(x0, y0, x1, y1, c=ORANGE, o=0.4, wd=0.25):
    return rect(((x0 + x1) / 2, (y0 + y1) / 2), x1 - x0, y1 - y0, 0, c, o, wd)


def beam(p0, p1, w, c=ORANGE, o=0.45):
    """A straight band from p0 to p1, w wide."""
    ln = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
    ang = math.degrees(math.atan2(p1[0] - p0[0], -(p1[1] - p0[1])))
    return rect(((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2), w, ln, ang, c, o)


def donut(at, r, r2, c=ORANGE, o=0.45):
    return {"t": "donut", "at": [R(at[0]), R(at[1])], "r": R(r), "r2": R(r2), "c": c, "o": o, "wd": 0.3}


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


def stack(c, d=5.0):
    """game8's stack marker: double chevrons on four sides, all pointing at the stack."""
    out = []
    for a in (0, 90, 180, 270):
        out += chev2(off(c, a, d), a + 180)
    return out


TOKEN = {"T": "#3a62c2", "H": "#2f7d3b", "D": "#8a2c33"}


def token(c, k):
    """game8's generic role chip (a Tank, a Healer, a DPS: anybody of that role)."""
    return [rect(c, 4.0, 4.0, 0, TOKEN[k], 0.97, 0.2), text(c, k, 2.7)]


def word(c, s, size=2.6, col="#ffffff"):
    """A short label on a dark plate (role groups, ▲ more / ▼ fewer hits)."""
    w = 1.0 + 0.62 * size * len(s)
    return [rect(c, w, size * 1.5, 0, "#1d2030", 0.85, 0.2), text(c, s, size, col)]


def roles(**kw):
    return {k: [R(v[0]), R(v[1])] for k, v in kw.items()}


def spread(ps, r=11.5, col=ORANGE, o=0.36):
    return [circle(p, r, col, o) for p in ps]


def target(c=C, r=10.0):
    return ring(c, r, RED, 0.6, 0.95)


def tiles():
    out = []
    for v in TL:
        out.append(line((v, E0), (v, E1), "#c9d6f2", 0.25, 0.35))
        out.append(line((E0, v), (E1, v), "#c9d6f2", 0.25, 0.35))
    return out


def cage_lines():
    out = []
    for v in CELL[1:-1]:
        out.append(line((v, E0), (v, E1), "#5fb0ff", 0.4, 0.85))
        out.append(line((E0, v), (E1, v), "#5fb0ff", 0.4, 0.85))
    return out


def cell(r, c, col=ORANGE, o=0.42):
    return box(CELL[c - 1], CELL[r - 1], CELL[c], CELL[r], col, o)


def cell_at(r, c):
    return ((CELL[c - 1] + CELL[c]) / 2, (CELL[r - 1] + CELL[r]) / 2)


def art(id_, size, at, **kw):
    """A field picture (scripts/guides/field-art.json), centred on `at`; the render keeps it inside the frame."""
    return {"t": "art", "id": id_, "size": size, "at": [R(at[0]), R(at[1])], **kw}


def gun(c):
    """A Gun Battery: game8's small clump of violet cubes at the edge (it floats: no shadow)."""
    return [art("m4s-cubes", 5.4, c, shadow=0)]


def mine(c):
    """An Electromine in a corner: the same cubes, bigger."""
    return [art("m4s-cubes", 7.5, c, shadow=0)]


def condenser(c, n):
    """Electrical Condenser over a player: a violet tag with its seconds."""
    return [rect(c, 4.0, 3.4, 0, "#6a3fb8", 0.95, 0.25), text(c, str(n), 2.2)]


def tron(c, kind, n=3):
    """Positron (yellow) / Negatron (blue) over a player, with its stacks."""
    col = "#e9c23a" if kind == "pos" else "#4fb6e8"
    return [rect(c, 3.6, 3.2, 0, col, 0.95, 0.25), text(c, str(n), 2.1, "#1d2030")]


def board(shapes=(), boss=C, ring_=True, way=True, **kw):
    """A first-half scene on the square floor; the boss gets its target ring."""
    sh = tiles() + list(shapes)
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


# ================================================================== Electrifying Witch Hunt
GUNS_W = [(2.5, 21.5), (2.5, 46.0), (2.5, 69.0), (2.5, 89.5)]
GUNS_E = [(97.0, 10.0), (97.0, 33.5), (97.0, 56.5), (97.0, 78.0)]
GUN_N = (52.5, 3.0)
BANDS = [(5.5, 14.5), (30.5, 39.5), (52.5, 61.5), (74.5, 83.5)]


def gun_lines():
    """The Gun Batteries' lines: four across from the east, one down the middle from the north."""
    out = [box(E0, a, E1, b, PINK, 0.42) for a, b in BANDS]
    out.append(box(46.5, E0, 54.0, E1, VIOLET, 0.42))
    for g in GUNS_E + [GUN_N]:
        out += gun(g)
    return out


def ewh_tell():
    """① The floor lights: the inner three lines lit (the inner part goes first)."""
    sh = []
    for x in (31.0, 50.5, 70.0):
        sh.append(box(x - 1.2, E0, x + 1.2, E1, "#f3e6ff", 0.85, 0.1))
    for x in (16.5, 88.5):
        sh.append(box(x - 0.35, E0, x + 0.35, E1, "#a0309a", 0.9, 0.05))
    for g in GUNS_W + [GUN_N]:
        sh += gun(g)
    return board(sh)


EWH_OUT = dict(D3=(6.5, 23.5), D4=(93.0, 24.5), MT=(8.5, 43.5), ST=(92.5, 45.0),
               D1=(7.5, 66.0), D2=(92.5, 65.5), H1=(6.0, 88.5), H2=(92.5, 89.0))
EWH_IN = dict(D3=(32.0, 22.5), D4=(62.2, 21.9), MT=(32.3, 45.6), ST=(62.2, 45.6),
              D1=(32.7, 67.5), D2=(62.3, 67.8), H1=(33.6, 88.9), H2=(62.2, 88.9))


def glow(xs, w=2.4):
    """The floor's lit lines (white strips), still seen under the blast."""
    return [box(x - w / 2, E0, x + w / 2, E1, "#f3e6ff", 0.6, 0.05) for x in xs]


INNER, OUTER = (31.0, 50.5, 70.0), (11.5, 88.5)


def ewh_out():
    """②-A Outer safe: the inner part and the guns' lines; spread in the outer columns between the lines."""
    return board([box(11.5, E0, 88.5, E1, ORANGE, 0.42)] + glow(INNER) + gun_lines(), roles=roles(**EWH_OUT))


def ewh_in():
    """②-B Inner safe (not even: the line down the middle hits too)."""
    sh = [box(E0, E0, 27.2, E1, ORANGE, 0.42), box(66.3, E0, E1, E1, ORANGE, 0.42)] + glow(OUTER) + gun_lines()
    return board(sh, roles=roles(**EWH_IN))


EWH_TH = dict(D3=(8.5, 25.0), D4=(91.0, 25.0), MT=(8.5, 48.0), ST=(90.5, 47.5),
              D1=(8.0, 69.0), D2=(91.0, 69.5), H1=(8.0, 89.0), H2=(91.5, 90.0))
EWH_DPS = dict(D3=(8.6, 23.4), D4=(92.2, 23.4), MT=(8.6, 46.7), ST=(91.4, 45.9),
               D1=(8.6, 68.6), D2=(92.7, 67.8), H1=(8.1, 89.0), H2=(92.7, 89.7))


def ewh_circles(dps):
    """③ The circles land on the four tanks and healers, or the four DPS."""
    ps = EWH_DPS if dps else EWH_TH
    hit = ["D3", "D4", "D1", "D2"] if dps else ["MT", "ST", "H1", "H2"]
    sh = [box(11.5, E0, 88.5, E1, ORANGE, 0.42)] + glow(INNER) + gun_lines() + spread([ps[k] for k in hit], 8.5, ORANGE, 0.5)
    return board(sh, roles=roles(**ps))


def tell(close):
    """The tell over the boss: pink diamonds close together (the nearest four) or dark ones apart (the farthest)."""
    if close:
        return [rect((44.0, 50.5), 6.0, 6.0, 45, "#ff5fc8", 0.9, 0.3), rect((56.0, 50.5), 6.0, 6.0, 45, "#ff5fc8", 0.9, 0.3),
                rect((50.0, 50.5), 7.0, 7.0, 45, "#ffe0f6", 0.95, 0.3)]
    return [rect((39.0, 50.0), 3.0, 3.0, 45, "#20203a", 0.95, 0.3), rect((61.0, 50.0), 3.0, 3.0, 45, "#20203a", 0.95, 0.3),
            rect((50.0, 50.0), 6.0, 6.0, 45, "#20203a", 0.95, 0.3), dot((50.0, 50.0), 0.9, "#cfe0ff")]


def zap(c):
    """The mark the first circle left on a player (it goes off as a circle of its own)."""
    return [rect((c[0], c[1] - 4.6), 2.6, 2.6, 45, "#ff8fd6", 0.95, 0.2)]


EWH_NEAR = dict(MT=(40.2, 19.5), ST=(59.2, 19.2), D3=(39.0, 39.0), D4=(60.2, 39.4),
                D1=(38.8, 61.7), D2=(60.8, 61.7), H1=(39.7, 87.5), H2=(62.5, 88.6))
EWH_FAR = dict(D3=(41.0, 17.2), D4=(61.3, 16.3), MT=(38.3, 39.0), ST=(60.6, 39.4),
               H1=(39.0, 62.0), H2=(60.6, 61.7), D1=(38.6, 84.4), D2=(62.0, 86.0))


def ewh_bait(near):
    """④ The outer part goes off: into the middle; the four not hit before bait the next circles."""
    ps = EWH_NEAR if near else EWH_FAR
    sh = [box(E0, E0, 34.0, E1, ORANGE, 0.42), box(71.0, E0, E1, E1, ORANGE, 0.42)] + glow(OUTER)
    sh += spread([ps[k] for k in ("D3", "D4", "D1", "D2")], 10.0, ORANGE, 0.45)
    for k in ("MT", "ST", "H1", "H2"):
        sh += zap(ps[k])
    sh += tell(near)
    if not near:
        sh += gun(GUN_N)
    return board(sh, roles=roles(**ps))


# ================================================================== Widening / Narrowing Witch Hunt
WH = {
    "circle1": dict(MT=(49.7, 26.3), ST=(49.8, 75.3), D3=(31.3, 31.5), D4=(68.3, 31.5),
                    D1=(21.0, 50.3), D2=(78.3, 50.3), H1=(27.5, 72.3), H2=(72.2, 72.3)),
    "donut1": dict(MT=(49.6, 42.0), ST=(49.8, 61.5), D3=(36.3, 38.7), D4=(62.6, 38.7),
                   D1=(35.3, 51.3), D2=(63.5, 51.3), H1=(33.3, 66.5), H2=(64.7, 66.5)),
    "circle2": dict(MT=(49.5, 22.0), ST=(49.7, 78.5), D3=(27.5, 29.3), D4=(71.8, 29.3),
                    D1=(24.2, 50.2), D2=(75.2, 50.2), H1=(31.3, 69.0), H2=(68.8, 69.0)),
    "donut2": dict(MT=(49.6, 38.8), ST=(49.8, 64.5), D3=(35.8, 36.3), D4=(64.7, 36.3),
                   D1=(39.5, 51.3), D2=(60.0, 51.3), H1=(36.3, 65.5), H2=(63.7, 65.5)),
}
WH_BOSS = (50.0, 50.5)


def witch_hunt(which):
    if which.startswith("circle"):
        sh = [circle(WH_BOSS, 23.8, ORANGE, 0.36)]
    else:
        sh = [donut(WH_BOSS, 75.0, 23.8, ORANGE, 0.36)]
    return board(sh, boss=WH_BOSS, roles=roles(**WH[which]), iconSize=4.2)


# ================================================================== Electrope Edge 1
MINES = {"NW": (13.0, 16.5), "NE": (83.5, 16.5), "SW": (13.0, 85.5), "SE": (83.5, 85.5)}
QUAD = {"NW": (E0, E0, 50, 50), "NE": (50, E0, E1, 50), "SW": (E0, 50, 50, E1), "SE": (50, 50, E1, E1)}
CORNER = {"NW": (E0, E0, TL[0], TL[0]), "NE": (TL[2], E0, E1, TL[0]), "SW": (E0, TL[2], TL[0], E1), "SE": (TL[2], TL[2], E1, E1)}
HALF = {"N": (E0, E0, E1, 50), "S": (E0, 50, E1, E1), "W": (E0, E0, 50, E1), "E": (50, E0, E1, E1)}
PARTY = [((49.6, 63.6), "T"), ((47.3, 67.5), "D"), ((52.3, 67.8), "H")]


def mines():
    out = []
    for p in MINES.values():
        out += mine(p)
    return out


def party():
    out = []
    for p, k in PARTY:
        out += token(p, k)
    return out


def gleam(hits):
    """① Witchgleam: the boss's lines at the Electromines (each a pair of ends)."""
    sh = [beam(a, b, 7.5, "#a83fd0", 0.5) for a, b in hits] + mines() + party()
    return board(sh)


def edge1_blast(two, one):
    """①-D What goes off: a mine hit twice takes its 2x2 quarter, a mine hit once its own corner tile."""
    sh = [box(*QUAD[q], ORANGE, 0.42) for q in two] + [box(*CORNER[q], ORANGE, 0.42) for q in one]
    return board(sh + mines() + party())


def edge1(half, two, one, pos, pairs=None):
    """② Sidewise Spark's half (violet) over the mines' blasts (orange); spread or pairs in what is left."""
    sh = [box(*HALF[half], PINK, 0.45)] + [box(*QUAD[q], ORANGE, 0.4) for q in two]
    sh += [box(*CORNER[q], ORANGE, 0.4) for q in one] + mines()
    if pairs:
        for p in pairs:
            sh += stack(p, 4.6)
    else:
        sh += spread(pos.values(), 11.5, ORANGE, 0.34)
    return board(sh, roles=roles(**pos))


E1_SW = dict(D3=(7.0, 50.6), D1=(27.8, 51.6), MT=(47.2, 51.6), H1=(6.6, 70.6), ST=(29.7, 71.6),
             D2=(47.2, 72.5), H2=(29.7, 93.1), D4=(47.7, 93.4))
E1_SW_PAIRS = dict(D1=(30.0, 51.9), MT=(35.5, 51.9), D3=(6.9, 58.1), H1=(6.9, 64.4), ST=(43.1, 68.4),
                   D2=(48.4, 68.4), H2=(34.4, 92.5), D4=(39.7, 92.5))
E1_SE = dict(MT=(48.8, 53.0), D2=(71.9, 53.0), D4=(93.0, 52.2), D1=(48.4, 72.7), ST=(71.1, 70.3),
             H2=(93.0, 70.2), D3=(47.5, 93.0), H1=(70.3, 93.6))
E1_NE = dict(D4=(52.2, 6.9), H2=(70.2, 6.9), D2=(52.7, 27.7), ST=(69.8, 28.4), H1=(93.3, 29.7),
             MT=(52.7, 48.3), D1=(71.9, 48.8), D3=(92.5, 49.8))
E1_NW = dict(H1=(28.9, 6.6), D3=(49.2, 7.3), H2=(6.6, 30.0), ST=(27.8, 29.7), D1=(48.1, 27.7),
             D4=(6.6, 47.7), D2=(27.3, 47.2), MT=(48.1, 47.2))


# ================================================================== Electrope Edge 2
E2_BASIC = dict(MT=(50.4, 36.9), D3=(40.6, 39.7), D4=(60.6, 40.2), H1=(36.3, 50.8), H2=(63.1, 50.3),
                D1=(39.4, 60.9), D2=(60.5, 61.6), ST=(50.2, 64.4))
E2_SECS = dict(MT=22, ST=22, D4=22, D2=22, D3=42, H1=42, H2=42, D1=42)
CAGE = [(1, 2), (1, 3), (1, 4), (2, 1), (2, 3), (2, 5), (4, 3), (5, 1), (5, 2), (5, 4), (5, 5)]
CAGE_T = [(6 - c, r) for r, c in CAGE]    # the same cage turned a quarter (the safe cell east)
MORE = [(14.2, 15.3), (86.2, 15.3)]
LESS = [(14.7, 69.0), (86.2, 69.0)]
REST = [(45.8, 82.0), (54.2, 82.0), (46.7, 89.5), (53.7, 89.5)]


def edge2_basic(debuffs=False, lines=False):
    """① The basic spread round the boss; ② everybody's Electrical Condenser; ③ Witchgleam at four players."""
    sh = []
    if lines:
        sh += [beam((50, 50), (101, -1), 7.0, ORANGE, 0.45), box(-1, 47.0, 50, 54.0, ORANGE, 0.45),
               box(45.5, 50, 52.5, 101, ORANGE, 0.45)]
    if debuffs:
        for k, p in E2_BASIC.items():
            sh += condenser((p[0], p[1] - 4.6), E2_SECS[k])
    return board(sh, roles=roles(**E2_BASIC))


def cage(cells, col=ORANGE, o=0.42):
    return [cell(r, c, col, o) for r, c in cells]


def edge2_cage(fast=22):
    """④ Lightning Cage: the cells that go off (orange); the first group to its cells, the others wait south."""
    slow = 42 if fast == 22 else 22
    sh = cage(CAGE) + cage_lines()
    for p in MORE + LESS:
        sh += condenser(p, fast)
    for p in REST:
        sh += condenser(p, slow)
    return board(sh)


def edge2_blast(corner=22):
    """⑤ / ⑧ The cage and the condensers go off (game8's bands: what each part is hit by); `corner` is the debuff
    of those in the corners, the others wait south."""
    rest = 42 if corner == 22 else 22
    sh = [box(E0, E0, E1, CELL[2], "#9acd32", 0.45)]
    sh += [cell(r, c, "#2e9e5b", 0.4) for r, c in ((1, 1), (1, 5), (2, 2), (2, 4))]
    sh += [box(CELL[2], E0, CELL[3], CELL[3], "#4cd94c", 0.42)]
    sh += [box(E0, CELL[2], E1, CELL[3], "#1f9e8e", 0.5), box(E0, CELL[3], E1, CELL[4], "#2f4fbf", 0.5)]
    sh += [cell(4, 3, ORANGE, 0.55), box(E0, CELL[4], CELL[2], E1, "#7a3f9f", 0.5), box(CELL[3], CELL[4], E1, E1, "#7a3f9f", 0.5)]
    sh += cage_lines()
    for p in MORE + LESS:
        sh += condenser(p, corner)
    for p in REST:
        sh += condenser(p, rest)
    return board(sh)


def edge2_layout():
    """Where to stand for Lightning Cage: more hits to the corners at the top, fewer to those lower down;
    tanks and healers west, DPS east; the rest south in the middle."""
    sh = cage(CAGE) + cage_lines()
    sh += word(cell_at(1, 1), "TH ▲") + word(cell_at(1, 5), "DPS ▲") + word(cell_at(4, 1), "TH ▼") + word(cell_at(4, 5), "DPS ▼")
    for p in REST:
        sh += condenser(p, 42)
    return board(sh)


def edge2_turned():
    """The cage the other way round: take its lone safe cell (here east) as south, then west and east follow."""
    sh = cage(CAGE_T) + cage_lines()
    sh += word(cell_at(1, 1), "DPS ▲") + word(cell_at(1, 4), "DPS ▼") + word(cell_at(5, 1), "TH ▲") + word(cell_at(5, 4), "TH ▼")
    sh += [ring(cell_at(3, 5), 7.5, RED, 0.6)]
    return board(sh)


E2_SPREAD = dict(D3=(36.3, 10.3), H1=(15.8, 32.8), MT=(48.3, 32.8), ST=(34.2, 50.7), D1=(48.8, 50.7),
                 H2=(17.5, 73.2), D2=(48.8, 68.7), D4=(34.2, 88.7))
E2_PAIRS = [((44.8, 32.3), "T"), ((49.5, 32.3), "H"), ((23.7, 51.7), "H"), ((28.3, 51.7), "T"),
            ((45.3, 51.7), "D"), ((49.5, 51.7), "D"), ((45.3, 73.7), "D"), ((49.5, 73.7), "D")]


def edge2_side(pairs):
    """⑥ / ⑦ Sidewise Spark (here east): spread, or pairs, on the west half."""
    sh = [box(*HALF["E"], VIOLET, 0.5)] + cage_lines()
    if pairs:
        for c in ((47.2, 32.3), (26.0, 51.7), (47.4, 51.7), (47.4, 73.7)):
            sh += stack(c, 5.2)
        for p, k in E2_PAIRS:
            sh += token(p, k)
        return board(sh)
    sh += spread(E2_SPREAD.values(), 12.5, ORANGE, 0.36)
    return board(sh, roles=roles(**E2_SPREAD))


# ================================================================== Ion Cluster + Electron Stream
STRIP = {"shape": "square", "at": [83.4, 50], "w": 22.25, "h": 89}
S_BOSS = (72.5, 50.0)


def stream_start():
    """① Stampeding Thunder: three columns go; to the east column at once."""
    sh = [box(E0, E0, TL[2], E1, ORANGE, 0.45), arrow((59.5, 14.5), (77.3, 14.5), "#ffffff", 1.0),
          arrow((59.5, 35.0), (77.3, 35.0), "#ffffff", 1.0)]
    sh += token((48.2, 8.2), "D") + token((51.7, 8.2), "T") + token((43.7, 32.5), "D") + token((54.0, 32.5), "H")
    return board(sh, boss=(50.3, 4.5))


S_POS = [((82.9, 36.0), "H", "pos"), ((86.7, 40.5), "D", "pos"), ((77.2, 42.5), "D", "pos"), ((82.9, 46.0), "T", "pos"),
         ((82.9, 59.5), "T", "neg"), ((86.7, 67.0), "D", "neg"), ((77.2, 70.0), "D", "neg"), ((88.6, 73.0), "H", "neg")]


def strip(sh, boss=S_BOSS):
    s = {"shapes": list(sh) + [target(boss)], "boss": [R(boss[0]), R(boss[1])], "waymarks": None, "arena": dict(STRIP)}
    return s


def stream_line(beams=False):
    """② Positron (yellow) north, Negatron (blue) south, tanks in front; ③ the beams: blue north, yellow south."""
    sh = []
    if beams:
        sh += [box(TL[2], E0, E1, 50, BLUE, 0.45), box(TL[2], 50, E1, E1, YELLOW, 0.45)]
    for p, k, kind in S_POS:
        sh += token(p, k) + tron((p[0] + 1.6, p[1] - 3.9), kind)
    return strip(sh)


def collider(c):
    return [dot(c, 1.9, "#c03fd8"), ring(c, 1.9, "#f2c8ff", 0.35)]


def current(c):
    return [rect(c, 3.4, 2.4, 0, "#3fbf5f", 0.95, 0.25), line((c[0] - 1.2, c[1]), (c[0] + 1.2, c[1]), "#e8ffe8", 0.35)]


def conductor(c):
    return [ring(c, 1.3, "#ffffff", 0.45), dot(c, 0.5, "#cfe0ff")]


def stream_map():
    """game8 56: on the left the spots as marks (the ends, the Currents, DPS inner and TH outer), on the right the
    debuffs on them after a beam."""
    sh = [box(15.0, 11.0, 37.0, 94.0, FLOOR1, 1.0, 0.4), box(73.0, 11.0, 95.0, 94.0, FLOOR1, 1.0, 0.4)]
    sh += [ring(p, 1.8, RED, 0.5) for p in ((26.5, 44.5), (19.0, 52.0), (32.0, 52.0), (19.0, 61.5), (32.0, 61.5), (26.5, 69.5))]
    sh += [arrow((26.5, 28.0), (26.5, 41.0), RED, 0.9)]
    sh += word((19.0, 48.0), "D", 2.4) + word((32.0, 48.0), "TH", 2.4) + word((19.0, 57.5), "D", 2.4) + word((32.0, 57.5), "TH", 2.4)
    for c in ((84.0, 44.5), (84.0, 69.5)):
        sh += collider(c)
    for c in ((84.0, 48.5), (84.0, 65.5)):
        sh += current(c)
    for c in ((78.5, 52.0), (89.5, 52.0), (78.5, 61.5), (89.5, 61.5)):
        sh += conductor(c)
    return {"shapes": sh, "boss": [[15.5, 56.5], [73.5, 56.5]], "waymarks": None, "arena": None}


def stream_spots(chips=True):
    """④ After the beams: Collider Conductor at both ends, the Currents next in, the Conductors at the sides:
    DPS on the inner side (where the floor fell), tanks and healers on the outer (the wall)."""
    sh = collider((82.9, 40.0)) + collider((82.9, 65.5)) + current((82.9, 44.0)) + current((82.9, 61.5))
    for c in ((77.2, 50.5), (88.6, 50.5), (77.2, 55.0), (88.6, 55.0)):
        sh += conductor(c)
    if chips:
        sh += token((77.2, 46.5), "D") + token((88.6, 46.5), "T") + token((77.2, 59.0), "D") + token((88.6, 59.0), "H")
    else:
        sh += word((77.2, 46.0), "D", 2.2) + word((88.6, 46.0), "TH", 2.2) + word((77.2, 59.5), "D", 2.2) + word((88.6, 59.5), "TH", 2.2)
    return strip(sh)


# ================================================================== Electrope Transplant
TP = {
    "1": dict(H2=(36.8, 20.5), D2=(44.8, 36.5), H1=(80.8, 37.0), D1=(62.5, 45.0), ST=(36.0, 55.5),
              MT=(54.8, 64.3), D4=(20.8, 63.5), D3=(64.8, 83.8)),
    "2": dict(H2=(32.8, 32.0), D2=(40.8, 39.0), D1=(63.3, 38.3), H1=(74.5, 29.3), ST=(38.8, 60.8),
              D4=(27.5, 71.3), MT=(58.8, 57.8), D3=(68.3, 70.3)),
    "3": dict(H2=(36.8, 20.8), D2=(44.8, 36.3), D1=(62.8, 44.8), H1=(81.0, 37.0), ST=(36.0, 55.3),
              D4=(21.0, 63.3), MT=(54.8, 64.0), D3=(64.5, 83.8)),
    "4": dict(D2=(32.3, 29.8), H2=(39.3, 39.0), D1=(63.0, 38.5), H1=(74.5, 29.3), ST=(38.8, 60.8),
              D4=(27.5, 71.3), D3=(60.3, 59.5), MT=(73.5, 72.8)),
}


def fans(turn):
    return [cone(C, turn + 45 * k, 22.5, 75, "#5fb0e8", 0.45) for k in range(8)]


def transplant(step):
    turn = 0 if step in ("1", "3") else 22.5
    sh = fans(turn)
    ps = TP[step]
    if step == "3":
        sh += spread([ps[k] for k in ("D2", "H1", "D4", "MT")], 12.5, "#a83fd0", 0.5)
    if step == "4":
        for a in (45, 135, 225, 315):
            for d in (12, 21, 30):
                sh += chev2(off(C, a, d), a, 5.0, 2.2)
    return board(sh, roles=roles(**ps))


# ================================================================== second half: the new floor
B2 = (50.0, 7.0)                       # Wicked Thunder beyond the north edge
BOSS2 = 11.0                           # and drawn bigger: she has grown
ARENA2 = {"shape": "square", "at": [50, 51.5], "w": 97, "h": 75, "fill": FLOOR2, "lines": False, "edge": "#b08a6a"}
X0, X1, Y0, Y1 = 1.5, 98.5, 14.0, 89.0
TAIL = [(24.5, 50.0), (75.5, 50.0)]   # Tail Thrust's red marks


def big_ring(c=(50.0, 13.4), r=58.6):
    """The boss's huge target ring, an arc over the floor."""
    return ring(c, r, RED, 0.6, 0.9)


def floor2(round_=False):
    out = []
    for x in (26.0, 50.0, 74.5):
        out.append(line((x, Y0), (x, Y1), "#d9b89a", 0.2, 0.25))
    for y in (39.0, 64.0):
        out.append(line((X0, y), (X1, y), "#d9b89a", 0.2, 0.25))
    return out


SKY = "#7fa9d4"      # outside the floor once it is round (game8's light blue)
RC = (49.5, 51.5)   # the round floor after Azure Thunder
RR = 37.0


def board2(shapes=(), boss=B2, round_=False, arc=True, tail=True, **kw):
    sh = floor2()
    if round_:
        sh = [circle(RC, RR, "#5a4136", 1.0, 0.4)] + sh
    sh += list(shapes)
    if arc:
        sh.append(big_ring())
    if tail:
        sh += [dot(p, 1.1, "#ff3a2a", 0.95) for p in TAIL]
    s = {"shapes": sh, "waymarks": None}
    if round_:
        s["arena"] = dict(ARENA2, fill=DEAD)
        s["bg"] = SKY
    else:
        s["arena"] = dict(ARENA2)
    if boss is not None:
        s["boss"] = [R(boss[0]), R(boss[1])]
        s["bossSize"] = BOSS2
    s.update(kw)
    return s


def exa(c, d):
    """An exaflare of Wicked Blaze: an orange ring with white chevrons pointing where it runs."""
    out = [ring(c, 10.5, "#f08a1a", 0.9, 0.9)]
    for k in (-3.2, 0, 3.2):
        out += chevron(off(c, d, k), d, 7.0, 3.0, "#ffffff", 0.9, 0.95)
    return out


EXA_X = (13.0, 37.7, 62.3, 87.0)
EXA_Y = (24.3, 42.0, 59.7, 77.4)
EXA_DIR = [[90, 180, 180, 270], [270, 0, 0, 270], [90, 180, 180, 90], [90, 0, 0, 270]]


def wicked_blaze():
    sh = []
    for i, y in enumerate(EXA_Y):
        for j, x in enumerate(EXA_X):
            if (i, j) in ((1, 0), (2, 3)):
                sh.append(circle((x, y), 10.5, "#4fa3e0", 0.6))
            sh += exa((x, y), EXA_DIR[i][j])
    sh += stack((2.0, 52.0), 4.2) + stack((98.0, 52.0), 4.2)
    sh += [arrow((5.0, 55.0), (5.0, 63.5), RED, 0.9), arrow((95.0, 49.0), (95.0, 40.5), RED, 0.9)]
    s = board2(sh, boss=None, arc=False, tail=False, roles=roles(H1=(2.0, 52.0), H2=(98.0, 52.0)))
    return s


MB = dict(D1=(12.5, 26.5), MT=(37.5, 26.0), ST=(62.0, 27.0), D2=(87.5, 26.5),
          D3=(12.5, 49.5), H1=(37.5, 50.0), H2=(62.0, 50.0), D4=(87.5, 50.0))


def bomb_mark(c):
    """Mustard Bomb's debuff over a player (game8's flame): an orange tag."""
    return [rect((c[0], c[1] - 4.6), 3.0, 3.0, 0, "#ff7a1a", 0.95, 0.25), dot((c[0], c[1] - 4.6), 0.8, "#ffe27a")]


def mustard(step):
    sh = []
    if step == 1:
        sh += [line(B2, MB["MT"], "#ff7a1a", 0.6), line(B2, MB["ST"], "#ff7a1a", 0.6)]
        sh += spread([MB[k] for k in ("D1", "MT", "ST", "H1", "H2", "D4")], 12.5, ORANGE, 0.42)
        return board2(sh, roles=roles(**MB))
    if step == 2:
        sh += bomb_mark(MB["MT"]) + bomb_mark(MB["ST"])
        return board2(sh, roles=roles(**MB))
    if step == 3:
        ps = dict(MB, MT=(31.5, 26.0), D3=(29.5, 30.5), ST=(59.0, 27.5), D2=(64.0, 27.5), D1=(12.5, 27.0))
        sh += bomb_mark(ps["MT"]) + bomb_mark(ps["ST"])
        sh += [arrow((16.0, 55.0), (28.0, 34.0)), arrow((84.0, 27.0), (68.0, 27.0))]
        return board2(sh, roles=roles(**ps))
    ps = dict(D3=(31.0, 22.5), D2=(70.0, 21.0), H1=(36.0, 50.0), D1=(43.0, 51.5), MT=(49.5, 47.5),
              H2=(61.0, 50.0), ST=(68.0, 46.5), D4=(68.0, 53.0))
    sh += spread([ps["D3"], ps["D2"]], 12.0, ORANGE, 0.42) + bomb_mark(ps["D3"]) + bomb_mark(ps["D2"])
    return board2(sh, roles=roles(**ps))


# ------------------------------------------------------------------ Twilight Sabbath
def replica(c, kind="plain"):
    """A Wicked Replica: the pale copy leaping; the gun-armed one holds a huge cannon across her, the winged one
    spreads dark ragged wings."""
    pic, size = {"plain": ("m4s-replica", 9.0), "gun": ("m4s-replica-gun", 9.5), "wing": ("m4s-replica-wing", 10.5)}[kind]
    return [art(pic, size, c)]


def portal(c, r=7.5):
    """Where a replica is about to appear (game8's blue disc)."""
    return circle(c, r, "#4fa3e0", 0.7, 0.4)


TW_PARTY_NW = [((19.0, 35.0), "T"), ((22.0, 31.5), "H"), ((25.0, 28.0), "D")]
TW_PARTY_NE = [((78.0, 34.5), "T"), ((80.0, 40.0), "D"), ((82.5, 45.5), "H")]
TW_PARTY_IN = [((55.5, 28.5), "T"), ((59.0, 31.0), "H"), ((56.5, 33.5), "D")]


def chips(lst):
    out = []
    for p, k in lst:
        out += token(p, k)
    return out


def twilight(step):
    if step == 1:
        return board2(chips([((48.0, 49.5), "T"), ((50.5, 47.5), "D"), ((51.5, 51.0), "H")]), boss=None, round_=True, arc=False)
    if step == 2:
        sh = [circle((49.0, 55.0), 29.0, ORANGE, 0.75), portal((88.0, 52.0)), portal((48.5, 88.0))]
        sh += replica((48.0, 16.0)) + replica((13.0, 52.0)) + chips(TW_PARTY_NW)
        return board2(sh, boss=None, round_=True, arc=False)
    if step == 3:
        sh = [box(49.5, 0, 100, 100, "#c8a0b8", 0.35), box(0, 51.5, 49.5, 100, "#c8a0b8", 0.35)]
        sh += [portal((88.0, 52.0)), portal((48.5, 88.0))] + replica((48.0, 16.0)) + replica((13.0, 52.0)) + chips(TW_PARTY_NW)
        return board2(sh, boss=None, round_=True, arc=False)
    if step == 4:
        sh = [box(0, 0, 49.5, 100, ORANGE, 0.35), box(49.5, 51.5, 100, 100, ORANGE, 0.35), box(25.0, 0, 73.0, 100, ORANGE, 0.35)]
        sh += replica((86.0, 57.0)) + replica((47.0, 88.0)) + chips(TW_PARTY_NE)
        return board2(sh, round_=True)
    sh = [box(0, 0, 37.0, 100, "#e8d8c8", 0.55), box(62.0, 0, 100, 100, "#e8d8c8", 0.55),
          box(0, 0, 49.5, 100, ORANGE, 0.3), box(49.5, 51.5, 100, 100, ORANGE, 0.3)]
    sh += replica((86.0, 57.0)) + replica((47.0, 88.0)) + chips(TW_PARTY_IN)
    return board2(sh, round_=True)


# ------------------------------------------------------------------ Midnight Sabbath
RIM = {a: off(RC, a, 39.0) for a in range(0, 360, 45)}   # where the replicas come down, just over the edge
MS_BASE = dict(MT=(36.0, 22.5), D2=(62.0, 22.5), D1=(15.5, 40.5), ST=(81.5, 40.0),
               H1=(15.5, 63.5), D4=(81.5, 63.5), D3=(35.0, 82.0), H2=(61.5, 82.0))
GUNS_DIAG = [(16.0, 15.0), (84.0, 14.0), (15.0, 89.0), (84.0, 90.0)]
CARD_OUT = [(50.0, 8.0), (97.0, 54.0), (50.0, 95.0), (3.0, 54.0)]


def x_lines():
    return [rect(RC, 19.0, 84.0, 45, ORANGE, 0.42), rect(RC, 19.0, 84.0, -45, ORANGE, 0.42)]


def plus_lines():
    return [box(40.5, 10.0, 59.5, 96.0, ORANGE, 0.42), box(8.0, 42.0, 91.0, 62.0, ORANGE, 0.42)]


def midnight(step):
    if step == 1:
        sh = [portal(p, 11.5) for p in RIM.values()]
        return board2(sh, round_=True, roles=roles(**MS_BASE))
    if step == 2:
        sh = [portal(RIM[a], 11.5) for a in (0, 90, 180, 270)] + x_lines()
        for p in GUNS_DIAG:
            sh += replica(p, "gun")
        return board2(sh, round_=True, roles=roles(**MS_BASE))
    if step == 3:
        ps = dict(MT=(36.5, 21.5), D2=(60.0, 22.0), D1=(18.5, 41.5), ST=(80.5, 43.0),
                  H1=(17.5, 64.0), D4=(81.5, 67.0), D3=(37.0, 85.0), H2=(59.5, 86.0))
        sh = [portal(RIM[a], 11.5) for a in (0, 90, 180, 270)] + x_lines() + spread(ps.values(), 9.0, ORANGE, 0.36)
        for p in GUNS_DIAG:
            sh += replica(p, "gun")
        return board2(sh, round_=True, roles=roles(**ps))
    if step == 4:
        ps = dict(MT=(28.0, 25.5), D1=(25.0, 29.0), D2=(72.5, 26.0), ST=(75.0, 30.0),
                  H1=(21.5, 75.5), D3=(25.5, 80.5), D4=(74.5, 75.0), H2=(70.5, 80.5))
        sh = plus_lines()
        for c in ((26.5, 27.2), (73.7, 28.0), (23.5, 78.0), (72.5, 77.7)):
            sh += stack(c, 5.0)
        for p in CARD_OUT:
            sh += replica(p, "gun")
        return board2(sh, round_=True, roles=roles(**ps))
    if step == 5:
        ps = dict(MT=(47.3, 17.0), D2=(53.0, 17.0), D1=(16.0, 48.8), H1=(15.5, 54.0),
                  ST=(81.8, 49.8), D4=(82.0, 55.3), D3=(46.0, 84.5), H2=(51.5, 84.5))
        sh = [portal(RIM[a], 11.5) for a in (0, 90, 180, 270)] + x_lines()
        for c in ((50.1, 17.0), (15.8, 51.4), (81.9, 52.5), (48.8, 84.5)):
            sh += stack(c, 5.0)
        for p in GUNS_DIAG:
            sh += replica(p, "gun")
        return board2(sh, round_=True, roles=roles(**ps))
    if step == 6:
        ps = dict(MT=(36.2, 19.4), D2=(63.0, 20.4), D1=(16.7, 38.8), ST=(80.6, 38.8),
                  H1=(17.7, 65.6), D4=(80.6, 65.6), D3=(36.2, 83.8), H2=(61.0, 84.8))
        sh = plus_lines() + spread(ps.values(), 9.5, ORANGE, 0.36)
        for p in CARD_OUT:
            sh += replica(p, "gun")
        return board2(sh, round_=True, roles=roles(**ps))
    # the winged replicas: donuts, safe close to them
    wings = [RIM[0], RIM[90], RIM[180], RIM[270]]
    sh = [donut(p, 40.0, 11.5, ORANGE, 0.3) for p in wings] + [portal(p, 11.5) for p in wings]
    for p in wings:
        sh += replica(p, "wing")
    if step == 7:
        ps = dict(MT=(41.0, 17.5), D2=(59.0, 17.5), D1=(16.2, 44.2), H1=(17.0, 62.5),
                  ST=(83.0, 44.2), D4=(83.0, 63.5), D3=(40.4, 85.0), H2=(57.0, 85.0))
        sh += spread(ps.values(), 9.0, ORANGE, 0.36)
    else:
        ps = dict(MT=(47.5, 20.0), D2=(52.5, 20.0), D1=(14.0, 50.5), H1=(14.0, 56.0),
                  ST=(84.0, 52.5), D4=(84.0, 58.0), D3=(47.0, 86.0), H2=(51.5, 86.0))
        for c in ((50.0, 20.0), (14.0, 53.2), (84.0, 55.2), (49.2, 86.0)):
            sh += stack(c, 4.8)
    return board2(sh, round_=True, roles=roles(**ps))


# ------------------------------------------------------------------ Flame Slash, Raining Swords, Chain Lightning
LS = (X0, 24.5)   # the strips left after Flame Slash
RS = (75.5, X1)
TOW_Y = (23.8, 43.4, 61.5, 80.0)
TOW_L = [(12.8, y) for y in TOW_Y]
TOW_R = [(87.2, y) for y in TOW_Y]


def strips(sh, roles_=None):
    s = board2([box(LS[0], Y0, LS[1], Y1, FLOOR2, 1.0, 0.4), box(RS[0], Y0, RS[1], Y1, FLOOR2, 1.0, 0.4)] + sh, tail=False)
    s["arena"] = None
    if roles_:
        s["roles"] = roles_
    return s


def sword(c):
    """A sword left where a tower was (Chain Lightning), stuck point-down in the floor."""
    return [art("m4s-sword", 8.5, (c[0], c[1] - 1.5))]


def flame_slash():
    sh = [box(LS[1], 17.0, RS[0], 100.0, ORANGE, 0.5)]
    ps = dict(MT=(13.8, 31.9), H1=(16.0, 45.5), D1=(6.0, 57.4), D3=(18.7, 65.3),
              ST=(86.2, 31.9), H2=(83.0, 45.5), D2=(81.9, 59.4), D4=(84.0, 65.3))
    return board2(sh, roles=roles(**ps))


def raining_swords():
    sh = [ring(p, 5.5, RED, 0.6) for p in TOW_L + TOW_R]
    ps = dict(MT=TOW_L[0], D1=TOW_L[1], H1=TOW_L[2], D3=TOW_L[3], ST=TOW_R[0], D2=TOW_R[1], H2=TOW_R[2], D4=TOW_R[3])
    return strips(sh, roles(**ps))


def zigzag(p0, p1):
    """Chain Lightning's link: a pale-blue line with arrowheads along it."""
    out = [line(p0, p1, "#bfe6ff", 0.7, 0.9)]
    n = 5
    for k in range(1, n + 1):
        t = k / (n + 0.4)
        a = (p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t)
        b = (p0[0] + (p1[0] - p0[0]) * (t + 0.03), p0[1] + (p1[1] - p0[1]) * (t + 0.03))
        out.append(arrow(a, b, "#2f6fd8", 0.7, 0.95))
    return out


def chain(step):
    sh = []
    for p in TOW_L + TOW_R:
        sh += sword(p)
    if step == 1:
        for i in (0, 2, 3):
            sh += zigzag((49.0, 4.0), (TOW_L[i][0] - 1.0, TOW_L[i][1] + 1.5))
    elif step == 2:
        for a, b in ((0, 1), (3, 0), (2, 3)):
            sh += zigzag((TOW_L[a][0] + 1.5, TOW_L[a][1]), (TOW_R[b][0] - 1.0, TOW_R[b][1]))
    elif step == 3:
        sh += [circle(TOW_L[i], 15.0, "#8a3fb8", 0.5) for i in (0, 2, 3)]
    else:
        sh += [circle(TOW_R[i], 15.0, "#8a3fb8", 0.5) for i in (0, 1, 3)]
    return strips(sh)


# ------------------------------------------------------------------ Sunrise Sabbath
def chip_tron(p, k, secs, kind):
    return token(p, k) + tron((p[0] + 1.5, p[1] - 4.0), kind, secs)


def fan(apex, d, col, spread=44.0, ln=50.0):
    """A replica's beam as game8 draws it: a wide fan, over the player who baits it."""
    return cone(apex, d, spread, ln, col, 0.4)


# (where, role chip, seconds, yellow "pos" / blue "neg"), as game8 draws each picture
SR = {
    98: [((46.6, 35.3), "D", 38, "pos"), ((51.9, 35.3), "D", 38, "neg"), ((42.3, 46.8), "D", 23, "neg"),
         ((30.0, 51.0), "H", 23, "neg"), ((58.9, 51.0), "T", 23, "pos"), ((70.9, 57.9), "D", 23, "pos"),
         ((44.5, 63.0), "H", 38, "pos"), ((51.7, 64.3), "T", 38, "neg")],
    99: [((48.7, 32.8), "D", 38, "pos"), ((54.3, 32.8), "D", 38, "neg"), ((42.8, 44.7), "D", 23, "neg"),
         ((34.7, 52.3), "D", 23, "pos"), ((59.1, 49.8), "T", 23, "pos"), ((64.9, 56.8), "H", 23, "neg"),
         ((44.9, 62.6), "H", 38, "pos"), ((50.6, 63.2), "T", 38, "neg")],
    100: [((37.0, 41.3), "D", 23, "neg"), ((45.1, 46.0), "D", 38, "pos"), ((50.4, 46.0), "D", 38, "neg"),
          ((31.5, 52.8), "H", 23, "neg"), ((58.9, 38.7), "D", 23, "pos"), ((58.9, 51.5), "T", 23, "pos"),
          ((45.7, 62.0), "H", 38, "pos"), ((52.8, 61.3), "T", 38, "neg")],
    101: [((47.0, 12.5), "D", 38, "pos"), ((52.3, 12.5), "D", 38, "neg"), ((45.3, 86.0), "H", 38, "pos"),
          ((51.3, 86.0), "T", 38, "neg"), ((18.7, 31.7), "H", 23, "neg"), ((18.7, 72.0), "D", 23, "neg"),
          ((79.4, 29.6), "D", 23, "pos"), ((77.7, 74.3), "T", 23, "pos")],
    103: [((36.2, 20.0), "H", 38, "pos"), ((65.5, 20.0), "D", 38, "neg"), ((35.1, 82.8), "T", 38, "neg"),
          ((62.8, 81.7), "D", 38, "pos"), ((13.8, 51.5), "H", 23, "neg"), ((19.1, 51.5), "T", 23, "pos"),
          ((80.4, 51.5), "D", 23, "pos"), ((85.7, 51.5), "D", 23, "neg")],
}
SR_CLONES = [((21.0, 23.8), "gun"), ((73.0, 23.8), "gun"), ((11.0, 52.0), "wing"), ((90.9, 50.0), "wing"),
             ((21.0, 81.0), "gun"), ((73.0, 81.0), "gun")]


def sr_chips(k):
    out = []
    for p, r, n, kind in SR[k]:
        out += chip_tron(p, r, n, kind)
    return out


def sunrise(step):
    sh = []
    if step == 1:
        return board2(sr_chips(98), round_=True)
    if step in (2, 3):
        for p, kind in SR_CLONES:
            sh += replica(p, kind)
        if step == 3:
            sh += [circle((32.8, 26.0), 2.2, YELLOW, 0.9), circle((65.3, 26.0), 2.2, BLUE, 0.9),
                   circle((32.8, 79.1), 2.2, YELLOW, 0.9), circle((65.3, 79.1), 2.2, BLUE, 0.9)]
        return board2(sh + sr_chips(99 if step == 2 else 100), round_=True)
    if step == 4:
        nw, ne, sw, se = (22.0, 18.0), (72.0, 21.0), (22.0, 80.6), (73.0, 79.6)
        sh += [fan((8.0, 12.0), 168, YELLOW, 64, 52), fan((8.0, 90.0), 12, YELLOW, 64, 52),
               fan((92.0, 12.0), 192, BLUE, 64, 52), fan((92.0, 90.0), 348, BLUE, 64, 52)]
        sh += [ring((48.0, 14.7), 5.5, RED, 0.6), ring((48.3, 86.0), 5.5, RED, 0.6)]
        for p in (nw, ne, sw, se):
            sh += replica(p, "gun")
        sh += replica((51.0, 5.0), "wing") + replica((48.0, 93.0), "wing")
        return board2(sh + sr_chips(101), boss=None, round_=True, arc=False)
    if step == 5:
        sh += [box(0, 0, 37.0, 100, "#dcd8f0", 0.55), box(62.0, 0, 100, 100, "#dcd8f0", 0.55)]
        sh += chips([((43.0, 47.2), "D"), ((49.0, 53.2), "T"), ((56.8, 53.2), "H")])
        return board2(sh, round_=True)
    nw, ne, sw, se = (26.6, 23.0), (73.4, 23.0), (25.5, 79.6), (73.4, 79.6)
    sh += [fan((39.0, 33.0), 349, BLUE, 66, 36), fan((68.0, 32.4), 353, YELLOW, 66, 36),
           fan((37.0, 72.0), 191, YELLOW, 66, 36), fan((64.0, 72.0), 187, BLUE, 66, 36)]
    sh += [ring((13.8, 50.9), 5.5, RED, 0.6), ring((87.2, 50.9), 5.5, RED, 0.6)]
    for p in (nw, ne, sw, se):
        sh += replica(p, "gun")
    sh += replica((50.0, 8.3), "wing") + replica((50.0, 90.0), "wing")
    return board2(sh + sr_chips(103), boss=None, round_=True, arc=False)


# ------------------------------------------------------------------ Sword Quiver
ARENA3 = {"shape": "square", "at": [50, 54.25], "w": 97, "h": 75.5, "fill": FLOOR2, "lines": False, "edge": "#b08a6a"}
SQ_C = (50.0, 54.25)
SQ = {
    1: dict(D1=(3.2, 51.5), MT=(8.9, 51.5), D2=(89.8, 50.4), ST=(95.1, 50.4),
            D3=(26.2, 87.2), H1=(31.9, 87.2), H2=(67.7, 87.2), D4=(73.4, 87.2)),
    2: dict(D1=(26.0, 16.8), MT=(31.7, 16.8), D2=(67.7, 16.8), ST=(72.8, 16.8),
            D3=(26.0, 87.2), H1=(31.7, 87.2), H2=(67.7, 87.2), D4=(73.4, 87.2)),
    3: dict(D1=(26.0, 16.8), MT=(31.7, 16.8), D2=(67.4, 16.8), ST=(72.6, 16.8),
            D3=(3.0, 51.5), H1=(8.7, 51.5), H2=(90.2, 51.5), D4=(95.9, 51.5)),
}


def quiver(step):
    ang = math.degrees(math.atan2(97, 75.5))
    sh = [rect(SQ_C, 24.0, 135.0, -ang, ORANGE, 0.4), rect(SQ_C, 24.0, 135.0, ang, ORANGE, 0.4)]
    if step == 1:
        sh.append(box(34.7, 16.5, 64.7, 100.0, ORANGE, 0.4))
    elif step == 2:
        sh.append(box(0.0, 36.6, 100.0, 65.3, ORANGE, 0.4))
    else:
        sh.append(box(0.0, 62.6, 100.0, 100.0, ORANGE, 0.4))
    ps = SQ[step]
    for a, b in (("D1", "MT"), ("D2", "ST"), ("D3", "H1"), ("H2", "D4")):
        sh += stack(((ps[a][0] + ps[b][0]) / 2, ps[a][1]), 4.8)
    s = {"shapes": sh, "waymarks": None, "arena": dict(ARENA3), "boss": [B2[0], B2[1]], "bossSize": BOSS2, "roles": roles(**ps)}
    return s
