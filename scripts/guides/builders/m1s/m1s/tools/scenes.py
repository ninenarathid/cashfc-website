"""Every scene of the M1S guide, redrawn from game8's strategy-board pictures (440x440, square).

x and y in % of the frame, sizes in % of the width. Measured by eye on 5 % grid sheets (.work/m1s/grid)
and checked on compare sheets.

The arena is game8's 4x4 board of blue floor tiles: x 4.5-95.5, y 5-96, a tile 22.75 across.
Black Cat is the boss point. Its clones (the soulshades of Nine Lives, the Copy Cat of Copycat) are
plain shapes (`clone`): a gold body, a red target ring and a red wedge for the way it faces.
"""
import math

R = lambda v: round(v, 2)

ORANGE = "#ff9f1a"
RED = "#e0453a"
PURPLE = "#a23fc0"
TETHER = "#c8963a"
TILE = "#3a72cc"
TILE_EDGE = "#a9dcff"
TILE_LINE = "#cfeeff"
CRACK = "#16305e"

XL = [4.5, 27.25, 50, 72.75, 95.5]
YL = [5, 27.75, 50.5, 73.25, 96]
ARENA = {"shape": "square", "at": [50, 50.5], "w": 91, "h": 91, "fill": TILE, "lines": False, "edge": TILE_EDGE}
MOUSER = {"shape": "square", "at": [50, 50.5], "w": 91, "h": 45.5, "fill": TILE, "lines": False, "edge": TILE_EDGE}
WAYMARKS = {"A": [50, 27.5], "B": [73, 51], "C": [50, 73.5], "D": [27.5, 51],
            "1": [73, 39.5], "2": [73, 62], "3": [27.5, 62], "4": [27.5, 39.5]}
BOSS = (50, 51)


def tile(c, r):
    """Centre of tile column c, row r (1-based, from the north-west)."""
    return ((XL[c - 1] + XL[c]) / 2, (YL[r - 1] + YL[r]) / 2)


def off(c, ang, r):
    t = math.radians(ang)
    return (c[0] + math.sin(t) * r, c[1] - math.cos(t) * r)


def ang(p0, p1):
    return math.degrees(math.atan2(p1[0] - p0[0], -(p1[1] - p0[1]))) % 360


def dist(p0, p1):
    return math.hypot(p1[0] - p0[0], p1[1] - p0[1])


def line(p0, p1, c="#000000", wd=0.45, o=0.95, dash=False):
    s = {"t": "line", "from": [R(p0[0]), R(p0[1])], "to": [R(p1[0]), R(p1[1])], "c": c, "wd": wd, "o": o}
    if dash:
        s["dash"] = True
    return s


def circle(c, r, col=ORANGE, o=0.4, wd=0.3):
    return {"t": "circle", "at": [R(c[0]), R(c[1])], "r": R(r), "c": col, "o": o, "wd": wd}


def ring(c, r, col, wd=0.5, o=0.95):
    return {"t": "ring", "at": [R(c[0]), R(c[1])], "r": R(r), "c": col, "wd": wd, "o": o}


def dot(c, r, col, o=1.0):
    return {"t": "dot", "at": [R(c[0]), R(c[1])], "r": R(r), "c": col, "o": o}


def text(c, s, size=3.2, col="#ffffff"):
    return {"t": "text", "at": [R(c[0]), R(c[1])], "s": s, "size": size, "c": col}


def arrow(p0, p1, c="#ffffff", wd=0.9, o=0.98):
    return {"t": "arrow", "from": [R(p0[0]), R(p0[1])], "to": [R(p1[0]), R(p1[1])], "c": c, "wd": wd, "o": o}


def cone(at, d, spread, ln, c=ORANGE, o=0.5, wd=0.25):
    return {"t": "cone", "at": [R(at[0]), R(at[1])], "dir": R(d % 360), "spread": R(spread), "len": R(ln), "c": c, "o": o, "wd": wd}


def rect(at, w, h, rot=0, c=ORANGE, o=0.4, wd=0.01):
    return {"t": "rect", "at": [R(at[0]), R(at[1])], "w": R(w), "h": R(h), "rot": R(rot), "c": c, "o": o, "wd": wd}


# ------------------------------------------------------------------ the board
def grid(rows=(1, 2, 3, 4)):
    """The light lines between the tiles, for the rows that are there."""
    y0, y1 = YL[min(rows) - 1], YL[max(rows)]
    out = [line((x, y0), (x, y1), TILE_LINE, 0.4, 0.8) for x in XL[1:4]]
    out += [line((XL[0], YL[r]), (XL[4], YL[r]), TILE_LINE, 0.4, 0.8) for r in rows[:-1]]
    return out


def cracked(c, r):
    """A tile that has been hit once (game8's cracked floor): paler, with cracks."""
    x0, x1, y0, y1 = XL[c - 1], XL[c], YL[r - 1], YL[r]
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    w = x1 - x0
    out = [rect((cx, cy), w - 0.6, w - 0.6, 0, "#b9a6d8", 0.42)]
    pts = [(x0 + 2, y0 + 5), (cx - 3, cy - 2), (cx + 1, cy + 1), (x1 - 3, y1 - 4)]
    pts2 = [(x1 - 4, y0 + 3), (cx + 2, cy - 4), (cx + 1, cy + 1), (x0 + 4, y1 - 3)]
    for ps in (pts, pts2):
        out += [line(ps[i], ps[i + 1], CRACK, 0.3, 0.8) for i in range(len(ps) - 1)]
    return out


def broken(c, r, dense):
    """A tile that has fallen and is coming back (game8's wire frame): more lines = back sooner."""
    x0, x1, y0, y1 = XL[c - 1], XL[c], YL[r - 1], YL[r]
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    w = x1 - x0
    out = [rect((cx, cy), w, w, 0, "#e8edf4", 1.0, 0.01)]
    col = "#2a6f9e"
    out += [line((x0, y0), (x1, y0), col, 0.5, 1), line((x1, y0), (x1, y1), col, 0.5, 1),
            line((x1, y1), (x0, y1), col, 0.5, 1), line((x0, y1), (x0, y0), col, 0.5, 1)]
    n = 4 if dense else 3
    for i in range(1, n + 1):
        y = y0 + w * i / (n + 1)
        out.append(line((x0, y), (x1, y), col, 0.4, 1))
    if dense:
        for i in range(1, 5):
            x = x0 + w * i / 5
            out.append(line((x, y0), (x, y1), col, 0.4, 1))
    return out


def half(p, a, c=ORANGE, o=0.38):
    """Everything on side `a` of the line through p (a big square, one edge on the line)."""
    L = 160
    return rect(off(p, a, L / 2), L, L, a, c, o)


def band_col(c, o=0.32):
    x0, x1 = XL[c - 1], XL[c]
    return rect(((x0 + x1) / 2, 50), x1 - x0, 100, 0, ORANGE, o)


def band_row(r, o=0.32):
    y0, y1 = YL[r - 1], YL[r]
    return rect((50, (y0 + y1) / 2), 100, y1 - y0, 0, ORANGE, o)


# ------------------------------------------------------------------ marks
def chevron(c, a, w=3.0, h=1.4, col="#ffb52e", wd=0.8, o=0.98):
    tip = off(c, a, h / 2)
    back = off(c, a + 180, h / 2)
    p = off(back, a + 90, w / 2)
    q = off(back, a - 90, w / 2)
    return [line(p, tip, col, wd, o), line(q, tip, col, wd, o)]


def chev2(c, a, w=3.2, h=1.5, edge="#f0a000", core="#fff6b0"):
    """game8's double chevron pointing towards a."""
    out = []
    for d in (0, 1.4):
        p = off(c, a + 180, d)
        out += chevron(p, a, w, h, edge, 1.3, 0.9)
        out += chevron(p, a, w, h, core, 0.5, 0.98)
    return out


def kb(c, a):
    """A knockback chevron (game8's cream arrow pointing away from the boss)."""
    return chev2(c, a, 3.4, 1.6, "#7a5530", "#fff2dc")


def linestack(p0, p1, n=3, side=3.6):
    """A line stack from p0 through p1: chevrons on both sides pointing at the line."""
    a = ang(p0, p1)
    L = dist(p0, p1)
    out = []
    for i in range(n):
        t = 0.3 + i * (0.6 / max(1, n - 1))
        m = off(p0, a, L * t)
        out += chev2(off(m, a + 90, side), a - 90)
        out += chev2(off(m, a - 90, side), a + 90)
    return out


def tether(p0, p1):
    return line(p0, p1, TETHER, 1.0, 0.95)


def leap(p0, p1):
    """Black Cat's line to where it will leap, with game8's pink pin at the end."""
    return [line(p0, p1, "#8a5a2a", 1.1, 0.95), circle(p1, 1.4, "#ff5fae", 0.95, 0.2), ring(p1, 2.2, "#ff9fd0", 0.3, 0.9)]


def target(c=BOSS, r=8.5):
    """The boss's red target ring."""
    return ring(c, r, RED, 0.45, 0.9)


def facing(c, d, r=4.0):
    """A red wedge for the way Black Cat faces."""
    return cone(off(c, d, r), d, 64, 2.8, "#e0302a", 0.95, 0.01)


def clone(c, d=None, r=7.0):
    """A clone (soulshade / Copy Cat): gold body, red target ring, red wedge for its facing."""
    out = [ring(c, r, RED, 0.45, 0.9), circle(c, 2.2, "#f3c24a", 1.0, 0.25)]
    if d is not None:
        out.append(cone(off(c, d, 2.3), d, 70, 3.0, "#e0302a", 0.95, 0.01))
    return out


TOKEN = {"T": "#3a62c2", "H": "#2f7d3b", "D": "#c2453c"}


def token(c, k, o=0.97):
    """game8's generic role chip (a Tank, a Healer, a DPS: anybody of that role)."""
    return [rect(c, 3.6, 3.6, 0, TOKEN[k], o, 0.2), text(c, k, 2.5)]


def paw(c):
    """The purple paw over the player Copy Cat will hit."""
    return [circle(c, 1.6, "#7b2fa8", 1.0, 0.2), ring(c, 1.6, "#f0d0ff", 0.3, 0.95)]


def ghost(c, k):
    """Where a player stood a moment ago (game8's faded chip)."""
    return token(c, k, 0.35)


def ghost_paw(c):
    return [circle(c, 1.6, "#7b2fa8", 0.35, 0.2)]


def chipper(c, aoe=True):
    """Nailchipper: the red marker over a head, and the small circle AoE."""
    out = [circle((c[0], c[1] - 4.4), 1.2, "#d0284f", 1.0, 0.2), ring((c[0], c[1] - 4.4), 1.2, "#ffd0dc", 0.3)]
    if aoe:
        out = [circle(c, 7.5, "#f2c27a", 0.3, 0.01), ring(c, 7.5, "#f6dcae", 0.3, 0.9)] + out
    return out


def roles(**kw):
    return {k: [R(v[0]), R(v[1])] for k, v in kw.items()}


def board(shapes=(), boss=BOSS, ring_=True, rows=(1, 2, 3, 4), **kw):
    """A scene on the full board; the boss gets its target ring."""
    sh = grid(rows) + list(shapes)
    if boss is not None and ring_:
        sh.append(target(boss))
    s = {"shapes": sh}
    if boss is not None:
        s["boss"] = [R(boss[0]), R(boss[1])]
    s.update(kw)
    return s


# ================================================================== setup
def waymarks():
    return board((), boss=None)


# ================================================================== Quadruple Crossing
def qc_cones(c=BOSS, dirs=(0, 90, 180, 270)):
    return [cone(c, d, 24, 75, ORANGE, 0.55) for d in dirs]


QC1 = dict(D3=(40.5, 41.5), MT=(50.5, 42), D4=(59.5, 41.5), H1=(43, 51.5), H2=(57, 51.5), ST=(50.5, 57.5), D1=(40.5, 60.5), D2=(59.5, 60.5))
QC3 = dict(MT=(39, 41), H2=(61.5, 40.5), D3=(50.5, 43.5), D1=(43, 51), D4=(57.5, 50.5), D2=(51, 57.5), H1=(40.5, 59.5), ST=(62, 59))
QC5 = dict(MT=(39, 41), D3=(44, 41), H2=(61.5, 40.5), D4=(60.5, 45), D1=(41, 56.5), H1=(41, 59.5), D2=(57.5, 58.5), ST=(62.5, 58.5))


def qc1():
    return board(roles=roles(**QC1))


def qc2():
    return board(qc_cones(), roles=roles(**QC1))


def qc3():
    return board(roles=roles(**QC3))


def qc4():
    return board(qc_cones(), roles=roles(**QC3))


def qc5():
    return board(qc_cones(), roles=roles(**QC5))


# ================================================================== Nine Lives: One-two Paw, soulshades, swipes
E_CL, SW_CL = (72.5, 50.5), (26.5, 74)
NW_CL, S_CL = (27.5, 27), (50, 74)


def nl1():
    return board([half((50, 50), 270)])


def nl2():
    return board([half((50, 50), 90)])


def nl_clones(a, da, b, db, tethered=False):
    return ([tether(BOSS, a), tether(BOSS, b)] if tethered else []) + clone(a, da, 8) + clone(b, db, 8)


def nl3():
    return board(nl_clones(E_CL, 270, SW_CL, 45, True))


def nl4():
    return board([half((50, 50.5), 180), half((50, 50), 315)] + nl_clones(E_CL, 270, SW_CL, 45))


def nl5():
    return board([half((50, 50.5), 0), half((50, 50), 135)] + nl_clones(E_CL, 270, SW_CL, 45))


def nl6():
    return board([half((50, 50), 90), half((50, 50), 225)] + nl_clones(NW_CL, 135, S_CL, 0))


def nl7():
    return board([half((50, 50), 270), half((50, 50), 45)] + nl_clones(NW_CL, 135, S_CL, 0))


def pair_chevs(c, a, d=4.6):
    """Chevrons on the outer and inner side of a pair standing along direction a from the boss."""
    return chev2(off(c, a, d), a + 180) + chev2(off(c, a + 180, d), a)


def quad():
    sh = []
    for c, a in (((49, 40), 0), ((39.5, 49.25), 270), ((61.5, 50.75), 90), ((49.25, 61), 180)):
        sh += pair_chevs(c, a)
    return board(sh, roles=roles(MT=(46, 40), D3=(52, 40), D1=(39, 47), H1=(40, 51.5), H2=(59, 51), D4=(64, 50.5),
                                 ST=(46.5, 61), D2=(52, 61)))


def group_chevs(c, w=6.4):
    return chev2((c[0] - w, c[1]), 90) + chev2((c[0] + w, c[1]), 270)


def double():
    sh = group_chevs((37.5, 50)) + group_chevs((62, 49.5))
    return board(sh, roles=roles(D1=(34.5, 48), MT=(40.5, 46.5), H1=(40.5, 52), D3=(35, 54),
                                 ST=(60.5, 45), D2=(65, 48.5), H2=(59, 51.5), D4=(64, 54)))


# ================================================================== Soulshade + Leaping Quadruple Crossing
N_CL = (50, 15)
LQ = (27.5, 51)


def lq_clone():
    return clone(N_CL, 180, 8)


def lq1():
    return board([tether(BOSS, N_CL)] + lq_clone())


def lq2():
    return board(leap(BOSS, (27.5, 47)) + lq_clone())


def lq3():
    return board(qc_cones(LQ) + lq_clone(), boss=LQ,
                 roles=roles(D3=(18.5, 40), MT=(28.5, 43.5), D4=(37.5, 41.5), H1=(20, 51), H2=(35, 51.5), ST=(27.5, 58.5),
                             D1=(17.5, 60), D2=(37, 60)))


def lq4():
    return board(qc_cones(LQ) + lq_clone(), boss=LQ,
                 roles=roles(MT=(16, 41), D3=(26.5, 44.5), H2=(39, 42), D1=(19.5, 51), D4=(34.5, 51.5), H1=(18.5, 60.5),
                             D2=(27.5, 59), ST=(38, 60)))


LQ5 = dict(MT=(16.5, 44.5), D3=(21, 46), D4=(35, 47.5), H2=(39.5, 45.5), H1=(15.5, 56), D1=(21, 56), D2=(35, 55), ST=(39.5, 56))


def lq5():
    return board(qc_cones(LQ) + lq_clone(), boss=LQ, roles=roles(**LQ5))


def lq6():
    sh = chev2((10.5, 50.5), 90) + chev2((26.5, 50.5), 270) + chev2((29, 50.5), 90) + chev2((45.5, 50.5), 270)
    return board(sh + lq_clone(), boss=LQ,
                 roles=roles(MT=(16.5, 44.5), D3=(21, 46), H1=(16, 56), D1=(21.5, 56), D4=(34.5, 47), H2=(39, 45.5),
                             D2=(35, 55), ST=(39.5, 56)))


def lq7():
    sh = []
    for c, up in (((18.5, 45.5), True), ((36, 46.25), True), ((18, 56), False), ((36.25, 55.5), False)):
        sh += chev2((c[0], c[1] - 5.2 if up else c[1] + 5.2), 180 if up else 0)
        sh += chev2((c[0] - 6.4, c[1]) if c[0] < 27 else (c[0] + 6.4, c[1]), 90 if c[0] < 27 else 270)
    return board(sh + lq_clone(), boss=LQ,
                 roles=roles(MT=(16, 45), D3=(21, 46), D4=(34, 47), H2=(38, 45.5), H1=(15.5, 56), D1=(20.5, 56),
                             D2=(34, 55), ST=(38.5, 56)))


# ================================================================== Mouser + Copycat
NEW1 = {(1, 2), (3, 2), (2, 3), (4, 3)}  # (column, row) of the new tiles in game8's first Mouser picture


def mouser_board(shapes=(), new=NEW1, boss=BOSS, ring_=True, **kw):
    sh = []
    for r in (2, 3):
        for c in (1, 2, 3, 4):
            if (c, r) not in new:
                sh += cracked(c, r)
    s = board(sh + list(shapes), boss=boss, ring_=ring_, rows=(2, 3), **kw)
    s["arena"] = dict(MOUSER)
    return s


def m1():
    return mouser_board()


def m2():
    return mouser_board(token((6, 32), "H") + paw((6, 27.5)) + [arrow((8.5, 34.5), (14.5, 40.5))]
                        + token((48.5, 57), "T") + token((53.5, 57), "D"))


def m3():
    sh = [band_col(1), band_row(2)] + clone((0.5, 27), 135, 6) + token((7, 33), "H", 0.4)
    sh += [arrow((9, 35), (22, 44.5), "#ff6a1a", 1.0)] + token((25, 47), "H") + paw((25, 42.5))
    sh += token((48.5, 57), "T") + token((53.5, 57), "D")
    return mouser_board(sh, new={(3, 2), (2, 3), (4, 3)})


def m4():
    return mouser_board(token((54, 47), "T") + paw((54, 42.5)) + [arrow((56, 45), (61, 40))]
                        + token((37.5, 55), "D") + token((44, 58), "H"), new={(3, 2)})


def m5():
    # game8 draws the Copy Cat over Black Cat here; the tank's old place stays as a ghost
    sh = [band_col(3), band_row(2)] + clone((50, 50.5), None, 7.0) + ghost((54.5, 46.5), "T") + ghost_paw((54, 41.5))
    sh += [arrow((56, 44.5), (67, 34), "#ff4a2a", 1.0)] + token((70, 31.5), "T") + paw((70, 27))
    sh += token((37.5, 55), "D") + token((44, 58), "H")
    return mouser_board(sh, new={(3, 2)}, boss=None, ring_=False)


def one_tile():
    """game8's one-tile way: stand in a corner of a tile facing the far corner."""
    sh = [line((4, 4 + 92 * i / 8), (96, 4 + 92 * i / 8), TILE_LINE, 0.2, 0.3) for i in range(1, 8)]
    sh += [line((4 + 92 * i / 8, 4), (4 + 92 * i / 8, 96), TILE_LINE, 0.2, 0.3) for i in range(1, 8)]
    sh += [circle((14, 13), 3.0, "#ff9a3a", 1.0, 0.2), circle((92, 93), 3.0, "#e8402a", 1.0, 0.2)]
    sh += [arrow((89, 90), (18, 17), "#e8402a", 2.2)] + paw((92, 86.5))
    return {"arena": {"shape": "square", "at": [50, 50], "w": 92, "h": 92, "fill": "#6f9fe0", "lines": False, "edge": "#d4ecff"},
            "waymarks": None, "shapes": sh}


# ================================================================== Shockwave
def sw_floor(revived=False):
    sh = []
    for r in (2, 3):
        for c in (1, 2, 3, 4):
            sh += cracked(c, r)
    # dense = comes back sooner: the north-east and south-west pairs
    for c, r, dense in ((1, 1, False), (2, 1, False), (3, 1, True), (4, 1, True),
                        (1, 4, True), (2, 4, True), (3, 4, False), (4, 4, False)):
        if revived and dense:
            continue
        sh += broken(c, r, dense)
    return sh


def sw_kb(r=17):
    out = []
    for a in range(0, 360, 45):
        out += kb(off(BOSS, a, r), a)
    return out


SW2 = dict(D2=(54.5, 43), D4=(59.5, 43), ST=(54.5, 48), H2=(59.5, 48), H1=(41, 53), MT=(47, 53.5), D1=(41, 58.5), D3=(46.5, 59))


def sw1():
    return board(sw_floor() + sw_kb())


def sw2():
    return board(sw_floor() + sw_kb(), roles=roles(**SW2))


def sw3():
    return board(sw_floor(True) + sw_kb(), roles=roles(**SW2))


def spread_circles(pts, r):
    out = []
    for p in pts:
        out += [circle(p, r, ORANGE, 0.32, 0.01), ring(p, r, "#ffc070", 0.35, 0.9)]
    return out


def sw4():
    rl = dict(D2=(78, 13), D4=(85, 12.5), ST=(79, 20), H2=(90, 19.5), H1=(10.5, 82), D3=(18, 79), MT=(12.5, 88.5), D1=(19.5, 87))
    sh = sw_floor(True) + spread_circles(rl.values(), 12)
    sh += [arrow((55, 46), (72, 28), "#e8402a", 1.1), arrow((45, 56), (28, 74), "#e8402a", 1.1)]
    return board(sh, roles=roles(**rl))


def sw5():
    rl = dict(H2=(71.5, 17), D4=(92, 18.5), MT=(40, 46.5), D2=(56, 41), D1=(46.5, 60), ST=(63, 57), D3=(8, 65), H1=(17.5, 79))
    return board(sw_floor(True) + spread_circles(rl.values(), 11.5), roles=roles(**rl))


# ================================================================== Leaping One-two Paw
LD = (72.5, 50.5)
S2 = (49.5, 60.5)


def ld1():
    return board([half((50, 50), 270, ORANGE, 0.16)] + leap(BOSS, (72.5, 46)))


def ld2():
    return board([half((72.5, 50), 270)] + token((72.5, 55.5), "T") + token((74.5, 58.5), "D") + token((72.5, 64), "H"), boss=LD)


def ld3():
    return board([half((72.5, 50), 90)] + token((68, 55), "T") + token((62.5, 58), "D") + token((67, 60.5), "H"), boss=LD)


def ld4():
    return board([tether(LD, S2)] + clone(S2, 0, 6) + token((73, 59), "T") + token((64.5, 58), "D") + token((68.5, 61), "H"),
                 boss=LD)


# ================================================================== Leaping Quadruple Crossing (second)
LQ2 = (72.5, 30)
S3 = (50, 60.5)
N3 = (50, 39)


def lr1():
    return board(leap(LD, (72.5, 17)) + [facing(LD, 270)] + clone(S3, 0, 6), boss=LD)


def lr_cones():
    return qc_cones(LQ2) + [facing(LQ2, 270)] + clone(S3, 0, 6)


def lr2():
    return board(lr_cones(), boss=LQ2,
                 roles=roles(D4=(60, 18), H2=(72.5, 21.5), D2=(82, 19), MT=(66, 28.5), ST=(79.5, 29), D3=(60, 37.5),
                             H1=(72, 36), D1=(81.5, 38.5)))


def lr3():
    return board(lr_cones(), boss=LQ2,
                 roles=roles(D3=(65.5, 29), D2=(80, 29), D4=(72.5, 23), D1=(72.5, 37), H2=(65, 16), ST=(82, 18.5),
                             MT=(64, 39.5), H1=(84, 38)))


def lr4():
    return board(lr_cones(), boss=LQ2,
                 roles=roles(H2=(58, 14), D4=(61, 18.5), ST=(82.5, 18.5), D2=(78.5, 23), D3=(66, 34), MT=(63, 38),
                             D1=(78.5, 34.5), H1=(83.5, 38)))


def lr5():
    return board([tether((72.5, 29.5), N3)] + clone(N3, 180, 6) + clone(S3, 0, 6), boss=(72.5, 29.5))


# ================================================================== Tempestuous Tear + One-two Paw (clone)
TT = (72.5, 61)
S4 = (50, 61)
TT_N = dict(D4=(72.5, 46.5), D2=(78, 46.5), ST=(72.5, 52), H2=(78, 52))
TT_S = dict(MT=(72.5, 70), D1=(78, 70), H1=(72.5, 75.5), D3=(78, 75.5))


def tt1():
    return board([tether(TT, S4)] + clone(S4, 0, 6) + clone(N3, 180, 6), boss=TT)


def tt_stacks():
    out = []
    for y in (49.25, 72.75):
        out += chev2((66.5, y), 90) + chev2((84, y), 270)
    return out


def tt2():
    sh = [half((72.75, 50), 270)] + clone(N3, 180, 6) + clone(TT, None, 3.4) + [facing(TT, 180)] + tt_stacks()
    return board(sh, boss=TT, ring_=False, roles=roles(**TT_N, **TT_S))


def tt3():
    sh = [half((72.75, 50), 90)] + clone(N3, 180, 6) + clone(TT, None, 3.4) + [facing(TT, 180)]
    return board(sh, boss=TT, ring_=False,
                 roles=roles(D4=(63.5, 46.5), D2=(69, 46.5), ST=(63.5, 52), H2=(69, 52), D1=(63.5, 70), MT=(69, 70),
                             H1=(63.5, 75.5), D3=(69, 75.5)))


# ================================================================== Nailchipper + Quadruple Crossing (clone)
NC = (27.5, 39.5)
N5 = (50, 39.5)


def nc1():
    return board([tether(NC, N5)] + clone(N5, 180, 6), boss=NC)


def nc_base():
    return qc_cones(NC) + clone(NC, None, 3.4)


def nc2():
    d = dict(D3=(13, 27), D4=(38, 28), D1=(14, 60.5), D2=(39, 59))
    sh = nc_base()
    for p in d.values():
        sh += chipper(p)
    return board(sh, boss=NC, ring_=False, roles=roles(MT=(27, 32.5), H1=(20, 39.5), H2=(34, 39.5), ST=(26.5, 46.5), **d))


def nc3():
    th = dict(MT=(12.5, 27), H2=(37, 29), H1=(17, 51), ST=(41.5, 54))
    sh = nc_base()
    for p in th.values():
        sh += chipper(p, False)
    return board(sh, boss=NC, ring_=False, roles=roles(D3=(27.5, 34), D1=(19, 41), D4=(34.5, 41), D2=(27.5, 48), **th))


def nc4():
    th = dict(MT=(10, 31.5), H2=(45.5, 23), H1=(11, 55.5), ST=(42, 52.5))
    sh = nc_base()
    for p in th.values():
        sh += chipper(p, False)
    return board(sh, boss=NC, ring_=False, roles=roles(D3=(20, 15), D4=(35.5, 32.5), D1=(20, 46), D2=(35, 45), **th))


def nc5():
    th = dict(MT=(9, 31), H2=(43.5, 25), H1=(10.5, 56), ST=(42, 53.5))
    sh = nc_base()
    for p in th.values():
        sh += chipper(p)
    return board(sh, boss=NC, ring_=False, roles=roles(D3=(21, 17.5), D4=(36, 32.5), D1=(20, 46), D2=(34.5, 45), **th))


# ================================================================== Mouser 2: Overshadow / Splintering Nails
def m2_overshadow():
    sh = [band_col(1), band_row(2)] + clone((2, 27), 135, 6) + paw((8, 26.5)) + [arrow((10.5, 34.5), (15.5, 40.5))]
    sh += linestack(BOSS, (53, 70), 3, 3.6) + token((54, 56), "T") + token((49, 60), "D") + token((54.5, 62), "H")
    return mouser_board(sh, new={(3, 2), (2, 3), (4, 3)}, roles=roles(D4=(8, 31.5)))


def m2_splinter():
    sh = [band_col(4), band_row(3)] + clone((98, 77), 315, 6) + paw((93.5, 66)) + [arrow((90, 67.5), (85, 62.5))]
    sh += [cone(BOSS, d, 11, 75, ORANGE, 0.6) for d in (302, 6, 49)]
    sh += token((39.5, 47.5), "H") + token((50, 44), "D") + token((58.5, 46), "T")
    return mouser_board(sh, new=set(), roles=roles(D4=(93.5, 70)))


def m2_overshadow_mid():
    sh = [band_col(3), band_row(2)] + clone((50, 50.5), None, 7.0) + paw((54.5, 41.5)) + [arrow((57.5, 44), (63, 38.5))]
    sh += linestack(BOSS, (37, 66), 3, 3.6) + token((42.5, 54), "T") + token((40.5, 58), "D") + token((46.5, 57), "H")
    return mouser_board(sh, new={(4, 3)}, boss=None, ring_=False, roles=roles(D2=(55, 47)))


def m2_splinter_mid():
    sh = [band_col(2), band_row(3)] + clone((50, 50.5), None, 7.0) + paw((45.5, 48.5)) + [arrow((42.5, 57.5), (38.5, 62))]
    sh += [cone((50, 50.5), d, 7, 75, ORANGE, 0.6) for d in (359, 35, 68)]
    sh += token((49.5, 43), "H") + token((55.5, 43), "D") + token((60, 47), "T")
    return mouser_board(sh, new={(3, 2), (4, 3)}, boss=None, ring_=False, roles=roles(D1=(46, 55)))


# ================================================================== Raining Cats
RC = dict(D1=(45, 59), H1=(50, 59), D2=(55, 59.5), D3=(44, 72.5), H2=(50, 72.5), D4=(56, 73))


def rc_stacks():
    out = chev2((40, 59), 90) + chev2((60, 59.5), 270)
    out += chev2((39, 72.75), 90) + chev2((61, 72.75), 270) + chev2((50, 66), 0) + chev2((50, 78.5), 0)
    return out


def rc1():
    rl = dict(RC, MT=(34, 35), ST=(65, 33.5))
    return board([tether(BOSS, rl["MT"]), tether(BOSS, rl["ST"])], roles=roles(**rl))


def rc2():
    rl = dict(RC, MT=(34, 35), ST=(65, 33.5))
    sh = [cone(BOSS, 318, 60, 75, PURPLE, 0.55), cone(BOSS, 42, 60, 75, PURPLE, 0.55)]
    sh += [tether(BOSS, rl["MT"]), tether(BOSS, rl["ST"])] + rc_stacks()
    return board(sh, roles=roles(**rl))


def rc4():
    rl = dict(D1=(34, 35), D2=(64.5, 33.5), MT=(45.5, 59), H1=(50, 59), ST=(55, 59.5), D3=(44, 72.5), H2=(50, 72.5), D4=(56, 73))
    sh = [cone(BOSS, 318, 60, 75, PURPLE, 0.55), cone(BOSS, 42, 60, 75, PURPLE, 0.55)]
    sh += [tether(BOSS, rl["D1"]), tether(BOSS, rl["D2"])] + rc_stacks()
    return board(sh, roles=roles(**rl))
