"""Every scene of the M3S guide, redrawn from game8's strategy-board pictures (440x440 / 880x880, square).

x and y in % of the frame, sizes in % of the width. Measured on 5 % grid sheets (.work/m3s/grid) and checked
by laying ours over game8's at half strength (overlay.mjs) and on build.mjs's compare sheets.

The arena is game8's square floor (brown, a pattern of eight overlapping circles): centre (49.9, 50.1), 90.8 wide.
Final Fusedown is drawn as game8 draws it, turned so the lone long-fuse bomb is at the top: the floor as a diamond.

Brute Bomber is the boss point. His two clones (brute distortion) of Tag Team are the m3s-clone picture.
Everything else players watch is a plain shape, to be replaced by pixel pictures later: the lit-fuse bombs
(a navy dot with a yellow fuse, long = a tall hook, short = a stub), Barbarous Barrage's knockback towers (an
orange disc with white chevrons), the dive's landing mark at the edge (light-blue chevrons), Chain Deathmatch's
chains (a dashed violet line), Fusefield's fuse lines (orange lines from the middle), and game8's generic
role chips T / H / D (anybody of that role).
"""
import math

R = lambda v: round(v, 2)

ORANGE = "#ff9f1a"
RED = "#e0453a"
PINK = "#ff5fa0"
GREEN = "#3fbf7f"
FLOOR = "#8f6a58"
PATTERN = "#efe2d2"
BLUE_KB = "#8fb4d8"
CHAIN = "#c46bd6"
FUSE = "#ffd84d"

C = (49.9, 50.0)  # the boss in the middle
ARENA = {"shape": "square", "at": [49.9, 50.1], "w": 90.8, "h": 90.8, "fill": FLOOR, "lines": False, "edge": "#d7b77c"}
CARD = {"A": [50.0, 29.6], "B": [70.8, 50.3], "C": [50.0, 70.4], "D": [29.2, 50.2]}
NE, SE, SW, NW = [75.1, 25.4], [75.3, 75.0], [24.8, 75.0], [24.8, 25.4]
# game8's two marker sets: only where the numbers stand differs
WAYMARKS = dict(CARD, **{"1": NE, "2": SE, "3": SW, "4": NW})       # game8's first picture
WAYMARKS2 = dict(CARD, **{"1": NW, "2": NE, "3": SE, "4": SW})      # game8's second picture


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


def arrow(p0, p1, c=RED, wd=0.9, o=0.98):
    return {"t": "arrow", "from": [R(p0[0]), R(p0[1])], "to": [R(p1[0]), R(p1[1])], "c": c, "wd": wd, "o": o}


def cone(at, d, spread, ln, c=ORANGE, o=0.5, wd=0.25):
    return {"t": "cone", "at": [R(at[0]), R(at[1])], "dir": R(d % 360), "spread": R(spread), "len": R(ln), "c": c, "o": o, "wd": wd}


def rect(at, w, h, rot=0, c=ORANGE, o=0.4, wd=0.25):
    return {"t": "rect", "at": [R(at[0]), R(at[1])], "w": R(w), "h": R(h), "rot": R(rot), "c": c, "o": o, "wd": wd}


def box(x0, y0, x1, y1, c=ORANGE, o=0.4, wd=0.25):
    """An axis-aligned area by its corners."""
    return rect(((x0 + x1) / 2, (y0 + y1) / 2), x1 - x0, y1 - y0, 0, c, o, wd)


def donut(at, r, r2, c=ORANGE, o=0.45):
    return {"t": "donut", "at": [R(at[0]), R(at[1])], "r": R(r), "r2": R(r2), "c": c, "o": o, "wd": 0.3}


# ------------------------------------------------------------------ the floor and the marks
PAT_R = 23.0


def pattern(c=(49.9, 50.1), scale=1.0, turn=0):
    """game8's floor pattern: eight circles, four centred a ring-radius out on the cardinals, four on the diagonals."""
    r = PAT_R * scale
    out = []
    for k in range(8):
        a = k * 45 + turn
        d = r if k % 2 == 0 else r * math.sqrt(2)
        out.append(ring(off(c, a, d), r, PATTERN, 0.32, 0.45))
    return out


def floor():
    return pattern() + [circle((50, 84), 11, "#fff3e6", 0.10, 0.01)]


DIAMOND_H = 49.0  # half its diagonal


def diamond_floor():
    """Final Fusedown's view: the floor turned 45° (game8 puts the lone long-fuse bomb at the top)."""
    side = DIAMOND_H * math.sqrt(2)
    sc = DIAMOND_H / (ARENA["w"] / 2 * math.sqrt(2))
    return [rect((50, 50), side, side, 45, FLOOR, 1.0, 0.5)] + pattern((50, 50), sc, 45)


def target(c=C, r=15.0):
    """The boss's red target ring."""
    return ring(c, r, RED, 0.6, 0.95)


def face(c, d, r0=15.5, r1=21.5):
    """Which way the boss faces: a short white arrow out of its ring."""
    return arrow(off(c, d, r0), off(c, d, r1), "#ffffff", 0.7, 0.9)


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


def kb_tower(c, r=12.0):
    """A Barbarous Barrage tower: an orange disc with white chevrons pointing out (it knocks back from its centre)."""
    out = [circle(c, r, "#f08a3c", 0.88, 0.01), ring(c, r, "#b8341f", 0.7)]
    for a in range(0, 360, 45):
        out += chevron(off(c, a, r * 0.68), a, 2.6, 1.2, "#ffffff", 0.55, 0.95)
        out += chevron(off(c, a + 22.5, r * 0.36), a + 22.5, 1.8, 0.9, "#ffffff", 0.45, 0.9)
    return out


def kb_mark(c, r=15.0):
    """A knockback telegraph on the boss as it lands (the knockback dive)."""
    out = [circle(c, r, "#f08a3c", 0.75, 0.01)]
    for a in range(0, 360, 45):
        out += chevron(off(c, a, r * 0.66), a, 2.8, 1.3, "#ffffff", 0.6, 0.95)
    return out


def dive_mark(c):
    """Where the boss will land at the edge (Quadroboom / Octoboom Dive): light-blue chevrons pointing in."""
    out = [ring(c, 2.2, "#cfe6ff", 0.45)]
    out += chev2(off(c, 180, 4.2), 180, 3.4, 1.6, "#6fa8dc", "#e8f3ff")
    return out


def art(id_, size, at):
    """A game picture (scripts/guides/field-art.json), its size the longer side in % of the width."""
    return {"t": "art", "id": id_, "size": size, "at": [R(at[0]), R(at[1])]}


def bomb(p, long):
    """A lit fuse, as the game's bomb: long fuse = a tall hook, short fuse = a stub. The pot sits on p (the
    picture's box is offset by where the pot is in it, measured on the cut: 0.1 % of the width an art pixel)."""
    x, y = p
    if long:
        return [art("m3s-bomb-long", 11.1, (x + 1.65, y - 2.6))]
    return [art("m3s-bomb-short", 7.8, (x + 0.27, y - 1.43))]


def chain(p0, p1):
    """Chain Deathmatch's chain."""
    return line(p0, p1, CHAIN, 0.9, 0.95, True)


TOKEN = {"T": "#3a62c2", "H": "#2f7d3b", "D": "#8a2c33"}


def token(c, k):
    """game8's generic role chip (a Tank, a Healer, a DPS: anybody of that role)."""
    return [rect(c, 4.2, 4.2, 0, TOKEN[k], 0.97, 0.2), text(c, k, 2.8)]


def roles(**kw):
    return {k: [R(v[0]), R(v[1])] for k, v in kw.items()}


CLONE_W, CLONE_H = 9 * 148 / 193, 9  # m3s-clone is 148x193 at size 9


def add(p):
    """A clone (brute distortion) at the edge: its picture, moved in until the whole figure is in the frame."""
    x = min(max(p[0], CLONE_W / 2 + 0.5), 100 - CLONE_W / 2 - 0.5)
    y = min(max(p[1], CLONE_H / 2 + 0.5), 100 - CLONE_H / 2 - 0.5)
    return art("m3s-clone", 9, (x, y))


def board(shapes=(), boss=C, ring_=True, adds=(), **kw):
    """A scene on the square floor; the boss gets its target ring."""
    sh = floor() + list(shapes)
    if boss is not None and ring_:
        sh.append(target(boss))
    sh += [add(a) for a in adds]
    s = {"shapes": sh, "waymarks": None}
    if boss is not None:
        s["boss"] = [R(boss[0]), R(boss[1])]
    s.update(kw)
    return s


def spread(rs, r=12, col=ORANGE, o=0.42):
    return [circle(p, r, col, o) for p in rs.values()]


# ================================================================== setup
def waymarks(which=1):
    s = board((), boss=None)
    s["waymarks"] = {k: list(v) for k, v in (WAYMARKS2 if which == 2 else WAYMARKS).items()}
    return s


# ================================================================== Quadruple / Octuple Lariat
BASIC = dict(MT=(50.0, 18.5), D3=(27.3, 27.4), D4=(72.3, 27.5), H1=(18.2, 49.7), H2=(82.6, 50.2),
             D1=(27.3, 72.4), D2=(73.9, 73.0), ST=(49.7, 81.6))
LARIAT_R = 28.2


def lariat_circle():
    """① a circle around the boss (no fire): the party on the basic spread, ready to step out."""
    return board([circle(C, LARIAT_R, ORANGE, 0.55)], roles=roles(**BASIC))


Q_PAIRS = dict(D3=(24.5, 23.5), MT=(22.5, 28.0), D4=(68.5, 24.0), H2=(71.5, 28.0),
               H1=(21.0, 70.5), D1=(20.0, 75.0), ST=(66.5, 73.0), D2=(71.0, 74.0))
Q_STACKS = [(23.5, 25.7), (70.0, 26.0), (20.5, 72.7), (68.7, 73.5)]


def lariat_cones(pairs_at):
    """Quadruple Lariat's four thin cones, each through one pair."""
    return [cone(C, math.degrees(math.atan2(p[0] - C[0], -(p[1] - C[1]))), 11, 74, PINK, 0.62, 0.2) for p in pairs_at]


def lariat_quad():
    sh = [circle(C, LARIAT_R, ORANGE, 0.55)] + lariat_cones(Q_STACKS)
    for p in Q_STACKS:
        sh += stack(p)
    return board(sh, roles=roles(**Q_PAIRS))


OCT = dict(MT=(50.4, 18.7), D3=(27.0, 27.3), D4=(72.0, 27.3), H1=(18.0, 49.4), H2=(82.0, 50.0),
           D1=(27.3, 72.0), D2=(73.8, 73.0), ST=(49.8, 81.0))


def eight_cones(inner=None):
    """Octuple Lariat: a cone on every player, eight of them filling the floor, white lines between."""
    sh = [cone(C, a, 45, 76, "#f07a2a", 0.55, 0.01) for a in range(0, 360, 45)]
    sh += [line(off(C, a + 22.5, inner or 2), off(C, a + 22.5, 74), "#ffffff", 0.35, 0.8) for a in range(0, 360, 45)]
    return sh


def lariat_oct():
    return board([circle(C, LARIAT_R, "#ffb84d", 0.55)] + eight_cones(LARIAT_R), roles=roles(**OCT))


# ================================================================== Quadroboom / Octoboom Dive
DIVE_1 = dict(D1=(36.7, 69.6), MT=(43.0, 69.6), ST=(56.0, 71.0), D2=(63.0, 67.0),
              D3=(15.8, 81.0), H1=(24.6, 82.5), H2=(78.0, 74.0), D4=(76.7, 82.7))


def dive_start():
    """① the boss will land at the edge it faces (north here): everybody behind it, a little away."""
    return board(dive_mark((50.5, 4.5)) + [face(C, 0)], roles=roles(**DIVE_1))


TOP = (50.0, 3.5)  # the boss after the dive, at the north edge
QB_PAIRS = dict(D1=(32.7, 15.2), MT=(37.5, 20.0), D2=(70.8, 13.7), ST=(65.4, 16.5),
                D3=(21.7, 73.0), H1=(26.0, 73.0), D4=(72.7, 77.0), H2=(78.0, 74.0))
QB_STACKS = [(35.0, 17.6), (68.0, 15.0), (24.0, 73.0), (75.4, 75.5)]


def dive_pairs(top=TOP):
    sh = []
    for p in QB_STACKS:
        sh += stack(p)
    return board(sh, boss=top, roles=roles(**QB_PAIRS))


OB = dict(MT=(29.4, 7.1), ST=(73.0, 7.0), D1=(41.3, 25.4), D2=(61.5, 26.0),
          D3=(12.0, 69.0), H1=(35.6, 70.0), H2=(67.0, 70.8), D4=(87.5, 72.7))


def dive_spread(top=TOP):
    return board(spread(OB, 17, "#ffb84d", 0.55), boss=top, roles=roles(**OB))


KB_1 = dict(D1=(36.5, 20.8), MT=(43.3, 23.0), ST=(62.5, 22.0), D2=(66.0, 17.7),
            D3=(18.0, 70.6), H1=(29.8, 76.0), H2=(65.2, 75.4), D4=(80.6, 70.8))


def kb_dive():
    """With fire on its arms: the boss lands at the edge it faces and knocks back from there."""
    return board(kb_mark(TOP), boss=TOP, roles=roles(**KB_1))


# ================================================================== Barbarous Barrage
TX = (16.8, 50.3, 83.0)
TY = (16.8, 50.0, 83.0)
NS_TOWERS = [(TX[0], TY[0]), (TX[1], TY[0]), (TX[2], TY[0]), (TX[0], TY[2]), (TX[1], TY[2]), (TX[2], TY[2])]
EW_TOWERS = [(TX[0], TY[0]), (TX[2], TY[0]), (TX[0], TY[1]), (TX[2], TY[1]), (TX[0], TY[2]), (TX[2], TY[2])]
CORNERS = [(TX[0], TY[0]), (TX[2], TY[0]), (TX[0], TY[2]), (TX[2], TY[2])]


def towers(ps):
    out = []
    for p in ps:
        out += kb_tower(p)
    return out


BB_NS = dict(D2=(47.3, 20.4), D1=(52.7, 20.4), ST=(44.2, 24.4), MT=(55.2, 24.4),
             H1=(44.8, 75.0), H2=(54.6, 75.0), D3=(47.5, 80.2), D4=(53.3, 80.2))


def bb_ns():
    """① towers north and south: Melee in the north 4-player tower, Range in the south one."""
    return board(towers(NS_TOWERS), boss=None, roles=roles(**BB_NS))


BB_EW = dict(MT=(25.4, 43.3), D1=(21.2, 47.0), D2=(20.2, 52.5), ST=(24.0, 55.4),
             H2=(74.4, 45.4), D4=(79.8, 47.0), D3=(79.8, 52.5), H1=(74.8, 55.2))


def bb_ew():
    """① towers west and east: Melee in the west one, Range in the east one."""
    return board(towers(EW_TOWERS), boss=None, roles=roles(**BB_EW))


BB_CORNER = dict(H2=(22.0, 20.6), D4=(27.0, 20.6), MT=(75.8, 21.5), D1=(79.6, 22.0),
                 D3=(25.0, 75.0), H1=(21.0, 78.8), D2=(73.0, 78.7), ST=(77.3, 80.2))


def bb_fly():
    """② from the west / east tower to the far corners (the picture: towers west and east)."""
    sh = towers(EW_TOWERS + [])
    sh += [arrow((21.5, 47.0), (70.6, 23.5)), arrow((20.8, 52.9), (69.2, 76.0)),
           arrow((78.3, 47.0), (31.0, 21.0)), arrow((77.3, 53.7), (31.5, 76.0))]
    return board(sh, boss=None, roles=roles(**BB_CORNER))


BB_CORNER2 = dict(H2=(22.0, 20.6), D4=(27.0, 20.6), MT=(75.2, 21.7), D1=(79.6, 22.3),
                  D3=(24.8, 75.0), H1=(20.6, 79.4), D2=(76.7, 74.0), ST=(77.3, 80.0))


def bb_middle():
    """③ from the corner 2-player towers in to the middle 8-player tower."""
    sh = towers(CORNERS + [(50.0, 50.0)])
    sh += [arrow((25.2, 25.4), (42.0, 42.7)), arrow((76.7, 25.4), (55.6, 43.3)),
           arrow((26.2, 72.0), (44.0, 54.2)), arrow((73.8, 72.5), (56.2, 55.6))]
    return board(sh, boss=None, roles=roles(**BB_CORNER2))


CORNER_BOSS = (24.2, 20.8)


def party(c, gap=4.6):
    """game8's three chips for the whole party: T and H side by side, D above."""
    return token((c[0] - gap / 2, c[1]), "T") + token((c[0] + gap / 2, c[1]), "H") + token((c[0], c[1] - gap * 0.85), "D")


def bb_to_boss():
    """④ the boss goes to a corner (north-west here): from the middle tower, fly towards it."""
    sh = kb_tower((50.0, 50.8)) + [arrow((39.4, 38.8), (15.0, 14.8))] + party((43.2, 45.0)) + [face(CORNER_BOSS, 135)]
    return board(sh, boss=CORNER_BOSS)


def bb_mist():
    """⑤ Murderous Mist: 270° in front of the boss; safe in the corner behind it."""
    sh = [cone(CORNER_BOSS, 135, 270, 110, ORANGE, 0.5, 0.2)] + party((10.0, 13.8))
    return board(sh, boss=CORNER_BOSS)


# ================================================================== Doping Draught: the fire versions
FIRE_IN = dict(MT=(49.2, 28.5), D3=(33.7, 35.6), D4=(67.5, 35.6), H1=(28.7, 49.0), H2=(72.0, 51.0),
               D1=(35.6, 65.8), D2=(65.8, 65.8), ST=(51.3, 72.5))


def donut_all(o=0.5):
    """With fire: a donut, everything outside the ring around the boss."""
    return donut(C, 78, LARIAT_R, ORANGE, o)


def fire_start():
    return board([donut_all()], roles=roles(**FIRE_IN))


FQ_PAIRS = dict(D3=(35.4, 35.0), MT=(33.5, 38.8), D4=(64.8, 33.3), H2=(67.5, 37.3),
                H1=(33.5, 61.7), D1=(32.3, 66.5), ST=(61.2, 67.0), D2=(65.6, 68.5))
FQ_STACKS = [(34.5, 37.0), (66.0, 35.3), (33.0, 64.0), (63.4, 67.7)]


def fire_quad():
    sh = [donut_all()] + lariat_cones(FQ_STACKS)
    for p in FQ_STACKS:
        sh += stack(p, 4.6)
    return board(sh, roles=roles(**FQ_PAIRS))


def fire_oct():
    return board([donut_all(0.35)] + eight_cones(LARIAT_R), roles=roles(**FIRE_IN))


# ================================================================== Tag Team + Chain Deathmatch + Lariat Combo
EAST, SOUTH, NORTH, WEST = (97.0, 49.5), (50.4, 97.0), (51.7, 2.5), (1.8, 48.0)


def tag_chain():
    """① two clones at the edge; each player chained to one of them (game8's T / H / D: anybody)."""
    sh = [chain((31.3, 48.5), EAST)] + token((31.3, 48.5), "T") + token((24.6, 55.2), "D") + token((33.8, 59.0), "H")
    return board(sh, adds=[EAST, SOUTH])


def tag_first():
    """② the clones' first Lariat Combo: take only your own clone's hit."""
    sh = [box(36.5, 4.6, 95.3, 95.5, ORANGE, 0.42), box(4.5, 37.4, 95.3, 95.5, ORANGE, 0.42),
          chain((29.8, 71.5), (98.0, 52.3))]
    sh += token((79.2, 30.6), "D") + token((29.8, 71.5), "T") + token((26.9, 78.3), "H")
    return board(sh, adds=[(98.0, 52.3), (48.3, 97.0)])


def tag_second():
    """③ the second: the corner across from the first safe corner."""
    sh = [box(4.5, 4.6, 95.3, 63.5, ORANGE, 0.42), box(4.5, 4.6, 62.7, 95.5, ORANGE, 0.42),
          arrow((30.2, 72.0), (54.6, 72.0)), arrow((73.8, 34.6), (73.8, 54.2))]
    sh += token((75.8, 68.0), "D") + token((70.8, 72.0), "T") + token((76.2, 75.0), "H")
    return board(sh, adds=[NORTH, WEST])


# ================================================================== Final Fusedown
# the bombs on the square floor (long fuse: True)
BOMBS = [((22.0, 20.6), False), ((50.6, 22.7), True), ((78.9, 20.4), True), ((24.4, 50.2), False),
         ((76.1, 49.7), True), ((21.7, 76.9), True), ((50.6, 74.7), False), ((78.9, 78.0), False)]
# the same bombs as game8 draws them turned, the lone long one at the top
D_LONG = [(50.4, 15.8), (36.0, 62.9), (63.5, 63.8), (49.4, 82.7)]
D_SHORT = [(36.0, 36.0), (63.5, 34.6), (17.7, 48.8), (81.5, 49.4)]


def bombs(ps=BOMBS):
    out = []
    for p, lg in ps:
        out += bomb(p, lg)
    return out


def ff_bombs():
    """① eight bombs appear (the same every time)."""
    return board(bombs(), ring_=True)


def d_board(shapes=(), **kw):
    s = {"arena": None, "waymarks": None, "shapes": diamond_floor() + list(shapes)}
    s.update(kw)
    return s


def d_bombs():
    out = []
    for p in D_LONG:
        out += bomb(p, True)
    for p in D_SHORT:
        out += bomb(p, False)
    return out


def ff_turned():
    """② the lone long-fuse bomb is north."""
    return d_board(d_bombs())


BLAST = 19.0
SELF = 13.0
FIRST = {"N": (50.0, 7.5), "L": (35.8, 67.7), "R": (65.2, 68.3), "S": (50.0, 95.0)}   # short fuses: by the long bombs
SECOND = {"N": (28.8, 39.2), "R": (74.0, 39.2), "L": (6.3, 49.8), "S": (92.5, 51.0)}  # long fuses: by the short bombs


def ff_first(who):
    """③ short fuses go out to the long bombs while the short bombs blow; the other four wait in the middle."""
    seats = {"TH": dict(N="H1", L="MT", R="ST", S="H2"), "DPS": dict(N="D3", L="D1", R="D2", S="D4")}[who]
    sh = [circle(p, BLAST, "#e8503a", 0.55) for p in D_SHORT] + d_bombs()
    sh += [circle(FIRST[k], SELF, ORANGE, 0.55) for k in FIRST]
    sh += (token((47.3, 54.6), "T") + token((52.7, 54.6), "H")) if who == "DPS" else (token((47.5, 54.6), "D") + token((52.9, 54.6), "D"))
    b = (48.6, 62.0) if who == "DPS" else (50.0, 59.0)
    sh.append(ring(b, 11.0, RED, 0.6, 0.45))
    return d_board(sh, roles=roles(**{seats[k]: FIRST[k] for k in FIRST}), boss=[b[0], b[1], None, {"o": 0.45}])


def ff_second(who):
    """④ long fuses go out to the short bombs' places while the long bombs blow; the other four wait in the middle."""
    seats = {"TH": dict(N="MT", R="ST", L="H1", S="H2"), "DPS": dict(N="D1", R="D2", L="D3", S="D4")}[who]
    sh = [circle(p, BLAST, "#e8503a", 0.55) for p in D_LONG] + d_bombs()
    sh += [circle(SECOND[k], SELF, ORANGE, 0.55) for k in SECOND]
    sh += (token((48.0, 41.7), "D") + token((53.0, 42.7), "D")) if who == "TH" else (token((47.9, 41.3), "T") + token((52.9, 41.3), "H"))
    return d_board(sh, roles=roles(**{seats[k]: SECOND[k] for k in SECOND}))


# ================================================================== Fusefield
FF_LINES = {0: ("long", "D1"), 45: ("short", "MT"), 90: ("short", "ST"), 135: ("short", "H1"),
            180: ("long", "D2"), 225: ("short", "H2"), 270: ("long", "D3"), 315: ("long", "D4")}


def fusefield():
    """game8's diagram (no floor): tanks/healers short, DPS long in its example; each role's line, clockwise from A."""
    c = (49.0, 45.0)
    sh = []
    for a, (kind, _) in FF_LINES.items():
        sh.append(line(c, off(c, a, 27), "#ff8a2a", 0.9, 0.98))
        sh.append(text(off(c, a, 32.5), kind, 3.6, "#ffe08a" if kind == "long" else "#9fe0ff"))
    rs = {seat: off(c, a, 15) for a, (_, seat) in FF_LINES.items()}
    sh += [text((19.0, 5.5), "TH: short", 4.0, "#ffe08a"), text((19.0, 11.0), "DPS: long", 4.0, "#ffe08a"),
           text((50.0, 84.0), "A, clockwise", 4.0), text((50.0, 89.5), "MT > ST > H1 > H2", 4.0), text((50.0, 95.0), "D1 > D2 > D3 > D4", 4.0)]
    return {"arena": None, "shapes": sh, "roles": roles(**rs),
            "waymarks": {"A": [49.0, 7.0], "B": None, "C": None, "D": None, "1": None, "2": None, "3": None, "4": None}}


# ================================================================== Octoboom / Quadroboom Bombarian Special
X_PAIRS = dict(MT=(31.0, 24.4), D3=(26.7, 28.7), D4=(75.0, 29.6), H2=(78.5, 36.0),
               H1=(25.8, 70.0), D1=(30.8, 73.5), D2=(74.2, 70.4), ST=(70.0, 74.4))


def bs_circle():
    return board([circle(C, LARIAT_R, ORANGE, 0.55)], roles=roles(**X_PAIRS))


BS_IN = dict(MT=(43.3, 39.2), D4=(57.0, 39.2), D3=(40.4, 43.5), H2=(60.4, 43.5),
             H1=(41.0, 57.7), D1=(45.6, 61.5), D2=(60.2, 55.8), ST=(57.5, 59.4))


def bs_donut():
    return board([donut(C, 78, 15.0, ORANGE, 0.5)], roles=roles(**BS_IN))


BS_X = dict(D3=(30.8, 32.3), MT=(36.3, 29.2), D4=(68.5, 32.7), H2=(71.0, 39.2),
            H1=(29.4, 65.4), D1=(33.5, 68.8), D2=(71.5, 67.1), ST=(66.3, 70.2))


def bs_kb_mark():
    return board([circle(C, 21.0, BLUE_KB, 0.55)], roles=roles(**BS_X))


BS_FLY = dict(MT=(13.7, 10.4), D3=(10.4, 15.2), D4=(85.4, 10.4), H2=(88.8, 16.0),
              H1=(13.0, 82.3), D1=(17.3, 87.9), D2=(87.9, 82.9), ST=(82.1, 87.9))


def bs_kb():
    sh = [arrow((35.4, 35.0), (18.0, 18.3)), arrow((64.8, 35.0), (82.3, 18.3)),
          arrow((36.3, 66.7), (20.0, 83.5)), arrow((64.2, 65.2), (81.2, 82.5))]
    return board(sh, roles=roles(**BS_FLY))


BS_PAIRS = dict(D3=(26.2, 31.3), MT=(31.3, 34.8), D4=(83.3, 16.2), H2=(90.4, 12.7),
                H1=(31.3, 64.6), D1=(34.6, 69.8), ST=(64.4, 70.0), D2=(68.8, 66.0))
BS_STACKS = [(28.6, 33.0), (86.8, 14.4), (33.0, 67.2), (66.6, 68.0)]


def bs_pairs():
    sh = []
    for p in BS_STACKS:
        sh += stack(p, 4.6)
    return board(sh, roles=roles(**BS_PAIRS))


BS_SPREAD = dict(D4=(83.3, 16.2), MT=(47.1, 22.3), D3=(26.0, 31.2), H1=(14.8, 52.0), H2=(87.3, 46.2),
                 D1=(33.5, 66.0), ST=(52.0, 71.5), D2=(69.0, 66.0))


def bs_spread():
    return board(spread(BS_SPREAD, 9.7, "#ffb84d", 0.6), roles=roles(**BS_SPREAD))


# ================================================================== Fuses of Fury + Tag Team + Chain Deathmatch
E2, S2 = (96.5, 51.5), (50.0, 96.8)


def fof_bombs():
    return board(bombs())


def fof_chains():
    sh = bombs() + [line((57.9, 33.8), C, "#3a2a40", 0.35, 0.9), chain((57.9, 33.8), E2)]
    sh += token((57.9, 33.8), "T") + token((81.5, 38.5), "H") + token((68.7, 44.2), "D")
    return board(sh, adds=[E2, S2])


SHORT_AT = [p for p, lg in BOMBS if not lg]
LONG_AT = [p for p, lg in BOMBS if lg]


def fof_short():
    sh = [circle(p, 19.5, "#e8503a", 0.55) for p in SHORT_AT] + bombs()
    sh += [line((57.7, 34.2), C, "#3a2a40", 0.35, 0.9), chain((57.7, 34.2), E2)]
    sh += token((57.7, 34.2), "T") + token((81.5, 38.7), "H") + token((68.8, 44.4), "D")
    return board(sh, adds=[E2, S2])


def fof_long():
    sh = [circle(p, 19.5, "#e8503a", 0.55) for p in LONG_AT] + bombs()
    sh += token((32.5, 46.0), "T") + token((44.6, 61.5), "D") + token((63.5, 71.5), "H")
    return board(sh, adds=[E2, S2])


def fof_lariat():
    """⑤ the clones' Lariat Combo + the boss's Murderous Mist (270° to the north): stand in your clone's hit, in the mist."""
    sh = [cone(C, 0, 270, 110, GREEN, 0.42, 0.01),
          box(4.5, 4.6, 95.3, 63.4, ORANGE, 0.42), box(4.5, 4.6, 62.5, 95.5, ORANGE, 0.42)]
    sh += token((77.5, 32.8), "H") + token((77.5, 40.0), "T") + token((16.3, 69.0), "D")
    return board(sh, adds=[(96.9, 50.9), (50.0, 97.0)])


def fof_second():
    sh = [box(36.9, 4.6, 95.3, 95.5, ORANGE, 0.42), box(4.5, 37.3, 95.3, 95.5, ORANGE, 0.42)]
    sh += token((31.5, 21.5), "H") + token((33.4, 31.8), "T") + token((17.8, 34.0), "D")
    return board(sh, adds=[(97.0, 50.9), (50.3, 97.0)])


# ================================================================== Fuse or Foe + Infernal Spin: where each ends
FOF_END = dict(D3=(24.4, 18.7), MT=(50.4, 22.1), D4=(75.0, 18.7), D1=(29.4, 43.3), D2=(70.2, 43.7),
               H1=(25.4, 68.3), ST=(49.6, 63.8), H2=(75.4, 68.3))


def fof_end(which):
    """game8's first picture of the ends uses the second marker set, its second picture the first."""
    s = board((), boss=None, roles=roles(**FOF_END))
    s["waymarks"] = {k: list(v) for k, v in (WAYMARKS2 if which == 2 else WAYMARKS).items()}
    return s
