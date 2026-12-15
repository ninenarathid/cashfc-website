"""Every scene of the Cloud of Darkness (Chaotic) guide, redrawn from game8's strategy pictures (page 641317).

24 players, three alliances. Every seat that stands apart by alliance has exactly three points, in the
order [A, B, C] (game8's Aアラ, Bアラ, Cアラ); a seat where all three stand together has one point.

Coordinates are measured on game8's own pictures (5 % grid sheets in .work/cod-chaotic/sheets):
  - first half: the 440x440 diamond pictures, used as they are (frame 1:1);
  - second half: game8's 880x880 full-arena picture (21) as the "full" system; zoomed pictures (22, 23,
    43-50, 57-64) are brought into it with the factors measured from the island and the tiles.
    Steps show the arena's middle band (x -1.4..101.4, y 15.73..84.27, frame 3:2); cheatsheet panels show
    the whole arena (frame 1:1).
Where game8 draws only the west island (A), the east island (C) is the same plan turned 180 degrees
(game8: "外周を北として", the outer side as north), as game8's own full pictures (26, 28) show it.
"""
import math

R = lambda v: round(v, 2)

ORANGE = "#ff9b3d"
PURPLE = "#b45cd6"
PINK = "#ff4f9a"
YELLOW = "#ffd34d"
RED = "#e8423f"
WHITE = "#ffffff"
GREEN = "#3ddc84"
DARK = "#1d1a22"
PARTY = {"A": "#ff6b8a", "B": "#ffd34d", "C": "#6fb4ff"}
BG = "#8d8a95"          # the void (game8: white)
TAN = "#c8b893"         # first-half floor
TANLINE = "#4a3f2e"
RINGFLOOR = "#4a4350"   # the outer ring (walkable)
ISLAND = "#433a47"
TILE = "#2c2733"
TILEEDGE = "#7a6a9a"
SEATS = ["MT", "ST", "H1", "H2", "D1", "D2", "D3", "D4"]


# ------------------------------------------------------------------ views
class View:
    def __init__(self, x0, y0, w, h):
        self.x0, self.y0, self.w, self.h = x0, y0, w, h

    def p(self, q):
        return [R((q[0] - self.x0) / self.w * 100), R((q[1] - self.y0) / self.h * 100)]

    def s(self, v):
        return R(v / self.w * 100)


P1 = View(0, 0, 100, 100)                 # first half, game8's diamond pictures
BAND = View(-1.4, 15.73, 102.8, 68.54)    # second half, steps (frame 3:2)
FULL = View(0, 0, 100, 100)               # second half, cheatsheet panels (frame 1:1)


# ------------------------------------------------------------------ shapes, in full coordinates
def circle(c, r, col=ORANGE, o=0.4, wd=0.3):
    return {"t": "circle", "at": list(c), "r": r, "c": col, "o": o, "wd": wd}


def ring(c, r, col, wd=0.5, o=0.95):
    return {"t": "ring", "at": list(c), "r": r, "c": col, "wd": wd, "o": o}


def dot(c, r, col, o=1.0):
    return {"t": "dot", "at": list(c), "r": r, "c": col, "o": o}


def text(c, s, size=2.8, col=WHITE):
    return {"t": "text", "at": list(c), "s": s, "size": size, "c": col}


def line(p0, p1, c=DARK, wd=0.35, o=0.95, dash=False):
    d = {"t": "line", "from": list(p0), "to": list(p1), "c": c, "wd": wd, "o": o}
    if dash:
        d["dash"] = True
    return d


def arrow(p0, p1, c=WHITE, wd=0.7, o=0.98):
    return {"t": "arrow", "from": list(p0), "to": list(p1), "c": c, "wd": wd, "o": o}


def rect(at, w, h, rot=0, c=ORANGE, o=0.4, wd=0.01):
    return {"t": "rect", "at": list(at), "w": w, "h": h, "rot": rot, "c": c, "o": o, "wd": wd}


def donut(at, r, r2, c=ORANGE, o=0.4):
    return {"t": "donut", "at": list(at), "r": r, "r2": r2, "c": c, "o": o, "wd": 0.01}


def band(p0, p1, width, c=ORANGE, o=0.35):
    """A straight AoE band from p0 to p1 (a rotated rect)."""
    cx, cy = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2
    ln = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
    rot = math.degrees(math.atan2(p1[1] - p0[1], p1[0] - p0[0]))
    return rect((cx, cy), ln, width, rot, c, o)


def lab(c, party, size=2.6):
    return text(c, party, size, PARTY[party])


def box(x0, y0, x1, y1, c, wd=0.5):
    return [line((x0, y0), (x1, y0), c, wd), line((x1, y0), (x1, y1), c, wd),
            line((x1, y1), (x0, y1), c, wd), line((x0, y1), (x0, y0), c, wd)]


def conv(sh, v):
    d = dict(sh)
    for k in ("at", "from", "to"):
        if k in d:
            d[k] = v.p(d[k])
    for k in ("r", "r2", "w", "h", "len"):
        if k in d:
            d[k] = v.s(d[k])
    return d


def scene(v, frame, shapes, roles=None, boss=None, icon=3.4, bsize=7.0, bg=BG):
    sc = {"frame": frame, "bg": bg, "arena": None, "waymarks": None, "iconSize": icon, "markSize": 4, "bossSize": bsize,
          "shapes": [conv(s, v) for s in shapes]}
    if boss:
        sc["boss"] = [v.p(b[:2]) + list(b[2:]) for b in boss]
    if roles:
        out = {}
        for seat in SEATS:
            if seat not in roles:
                continue
            ps = roles[seat]
            if isinstance(ps[0], (int, float)):
                out[seat] = v.p(ps)
            else:
                assert len(ps) == 3, (seat, ps)
                out[seat] = [v.p(q) for q in ps]
        sc["roles"] = out
    return sc


def rot180(q, cy=49.85):
    return (100 - q[0], 2 * cy - q[1])


def mirror(q):
    return (100 - q[0], q[1])


# ================================================================== first half: the diamond
# game8's 440 pictures: left corner (3.5,48), right (96.5,48), bottom (50,94.5); the top cut at y 26.6;
# 5 tiles a side, 18.6 % apart along x-y and x+y.
TOPCUT = 26.6
BOSS1 = [[50, 21]]


def uv(u, v):
    """A point in tile units: u 0..5 from the lower-left edge, v 0..5 from the upper-left edge."""
    return ((18.6 * (u + v) + 7) / 2, (18.6 * (v - u) + 96) / 2)


def diamond():
    sh = [rect((50, 48), 65.76, 65.76, 45, TAN, 1.0, 0.2), rect((50, TOPCUT / 2 - 0.2), 100, TOPCUT - 0.4, 0, BG, 1.0, 0.01)]
    for k in range(1, 5):
        c = -44.5 + 18.6 * k
        p0, p1 = ((c + 51.5) / 2, (51.5 - c) / 2), ((c + 144.5) / 2, (144.5 - c) / 2)
        if p0[1] < TOPCUT:
            p0 = (c + TOPCUT, TOPCUT)
        sh.append(line(p0, p1, TANLINE, 0.3, 0.9))
        s = 51.5 + 18.6 * k
        q0, q1 = ((s - 44.5) / 2, (s + 44.5) / 2), ((s + 48.5) / 2, (s - 48.5) / 2)
        if q1[1] < TOPCUT:
            q1 = (s - TOPCUT, TOPCUT)
        sh.append(line(q0, q1, TANLINE, 0.3, 0.9))
    edge = [(3.5, 48), (24.9, TOPCUT), (75.1, TOPCUT), (96.5, 48), (50, 94.5), (3.5, 48)]
    sh += [line(edge[i], edge[i + 1], "#2a241b", 0.45, 1) for i in range(5)]
    return sh


def p1(shapes, roles=None, icon=4.2, boss=BOSS1):
    return scene(P1, [1, 1], diamond() + shapes, roles, boss, icon, 12)


def blade(kind):
    """Blade of Darkness: left stance (safe by its right hand), both hands (safe far out), right stance."""
    if kind == "both":
        sh = [circle((50, 26), 46.5, ORANGE, 0.42)]
    else:
        cx = 35.2 if kind == "left" else 64.8
        sx = 25.3 if kind == "left" else 74.7
        sh = [circle((cx, 35), 62.8, ORANGE, 0.42), circle((sx, 26), 18.9, WHITE, 0.5, 0.01), ring((sx, 26), 18.9, GREEN, 0.6)]
    return p1(sh)


def feet(party):
    """Eight seats of one alliance packed at the boss's feet (game8 11: A west, B middle, C east)."""
    cx = {"A": 37.0, "B": 50.0, "C": 63.0}[party]
    order = ["MT", "ST", "H1", "H2", "D1", "D2", "D3", "D4"]
    out = {}
    for i, s in enumerate(order):
        out[s] = (cx - 4.95 + (i % 4) * 3.3, 31.0 + (i // 4) * 3.6)
    return out


def flare():
    a, b, c = feet("A"), feet("B"), feet("C")
    roles = {s: [a[s], b[s], c[s]] for s in SEATS}
    corner = {"A": (11.5, 47.5), "B": (50, 85.5), "C": (88.5, 47.5)}
    sh = []
    for p, q in corner.items():
        sh += [circle(q, 5.2, ORANGE, 0.3), ring(q, 5.2, ORANGE, 0.5), lab(q, p, 3.4)]
    sh += [lab((37.0, 41.2), "A"), lab((50, 41.2), "B"), lab((63.0, 41.2), "C")]
    return p1(sh, roles, 3.2)


HOLY_COL = {"A": 28.5, "B": 48.7, "C": 70.0}
HOLY_ROW = (33.0, 49.0)
MT_GROUP = ("MT", "H1", "D1", "D3")
ST_GROUP = ("ST", "H2", "D2", "D4")


def holy():
    roles = {s: [] for s in SEATS}
    off = [(-1.9, -1.9), (1.9, -1.9), (-1.9, 1.9), (1.9, 1.9)]
    sh = []
    for p in "ABC":
        x = HOLY_COL[p]
        for gi, grp in enumerate((MT_GROUP, ST_GROUP)):
            y = HOLY_ROW[gi]
            sh.append(ring((x, y), 5.0, YELLOW, 0.6))
            for k, s in enumerate(grp):
                roles[s].append((x + off[k][0], y + off[k][1]))
        sh.append(lab((x, 41.0), p, 3.0))
    return p1(sh, roles, 3.0)


# Razing-volley: the ten cloudlets on the two lower edges, numbered in the order they glow (game8 13).
CLOUDLETS = [(95.5, 56.3, "1"), (86.0, 65.5, "1"), (77.7, 74.9, "3"), (67.5, 83.4, "3"), (58.1, 93.0, "3"),
             (4.7, 56.1, "2"), (13.8, 65.6, "2"), (22.4, 74.7, "2"), (31.5, 83.4, "4"), (41.5, 93.0, "4")]
VOLLEY = {1: ("u", 3, 5), 2: ("v", 0, 3), 3: ("u", 0, 3), 4: ("v", 3, 5)}


def volley(shot):
    sh = []
    if shot:
        kind, a, b = VOLLEY[shot]
        mid = (a + b) / 2
        w = (b - a) * 18.6 / math.sqrt(2)
        if kind == "u":   # fired from the lower-right edge towards the upper-left
            sh.append(band(uv(mid, 5.4), uv(mid, -1.6), w))
        else:             # fired from the lower-left edge towards the upper-right
            sh.append(band(uv(-0.4, mid), uv(6.6, mid), w))
    for x, y, n in CLOUDLETS:
        lit = shot == 0 or n == str(shot)
        sh += [dot((x, y), 3.0, "#2a2530", 1.0 if lit else 0.5), text((x, y), n, 3.0, PARTY["A"] if n == "1" else
                                                                         YELLOW if n == "2" else PARTY["C"] if n == "3" else "#d58cff")]
    return p1(sh)


def rapid():
    roles = {s: [] for s in SEATS}
    groups = {
        "A": {"MT": (21.6, 40.8), "ST": (24.8, 43.2), "H1": (14.2, 46.6), "H2": (17.6, 46.6),
              "D1": (12.6, 50.0), "D2": (16.0, 50.0), "D3": (19.4, 50.0), "D4": (16.0, 53.4)},
        "B": {"MT": (47.2, 51.8), "ST": (50.8, 51.8), "H1": (45.4, 59.4), "H2": (48.8, 59.4),
              "D1": (52.2, 59.4), "D2": (45.4, 62.8), "D3": (48.8, 62.8), "D4": (52.2, 62.8)},
    }
    groups["C"] = {s: (100 - q[0], q[1]) for s, q in groups["A"].items()}
    for p in "ABC":
        for s in SEATS:
            roles[s].append(groups[p][s])
    sh = [ring((50, 16), 40, PINK, 0.6, 0.9),
          band((50, 21), (15.5, 50.5), 7.0, YELLOW, 0.22), band((50, 21), (49.0, 61.0), 7.0, YELLOW, 0.22),
          band((50, 21), (84.5, 50.5), 7.0, YELLOW, 0.22),
          lab((29, 37.5), "A", 3.2), lab((56.5, 46.5), "B", 3.2), lab((71, 37.5), "C", 3.2)]
    return p1(sh, roles, 3.0)


def break4():
    eye = lambda q: [circle(q, 3.4, RED, 0.85, 0.2), dot(q, 1.3, WHITE)]
    sh = eye((49.1, 33.5)) + eye((82.6, 48.0)) + eye((50.0, 82.3))
    sh += [dot((92.3, 48.0), 2.8, "#7a2a8a"), dot((50.0, 94.0), 2.8, "#7a2a8a")]
    for p0, p1_ in [((65.9, 41.1), (76.9, 30.9)), ((46.6, 53.1), (31.8, 53.1)), ((67.7, 65.2), (78.4, 75.9))]:
        sh += [dot(p0, 1.6, "#5a2a2a"), arrow(p0, p1_, WHITE, 0.8)]
    return p1(sh)


# ================================================================== second half: the 井 field
TX = [20.35, 28.85, 37.35, 45.85, 54.35, 62.85, 71.35, 79.85]
TY = [20.15, 28.65, 37.15, 45.65, 54.15, 62.65, 71.15, 79.65]
T = lambda i, j: (TX[i], TY[j])


def tiles():
    out = set()
    for i in range(8):
        out.add((i, 1)); out.add((i, 6))
    for j in range(8):
        out.add((1, j)); out.add((6, j))
    return sorted(out)


def field(islands=True):
    sh = [donut((50, 50), 50, 45.6, RINGFLOOR, 1.0)]
    if islands:
        sh += [rect((14.15, 49.85), 19.5, 19.5, 0, ISLAND, 1.0, 0.2), rect((85.85, 49.85), 19.5, 19.5, 0, ISLAND, 1.0, 0.2)]
    for i, j in tiles():
        sh.append(rect(T(i, j), 8.2, 8.2, 0, TILE, 1.0, 0.25))
        sh.append(rect(T(i, j), 3.2, 3.2, 45, TILEEDGE, 0.35, 0.01))
    return sh


ADDSIZE = {"size": 4.4}
ADD_W, ADD_E = (13.6, 49.7), (86.4, 50.0)   # the two stygian shadows (one per island)
CENTRE = (50, 50)                           # the Cloud of Darkness in the middle


def p2(shapes, roles, boss, v=BAND, icon=3.2, bsize=6.0, islands=True):
    return scene(v, [3, 2] if v is BAND else [1, 1], field(islands) + shapes, roles, boss, icon, bsize)


def trio(a, b, c):
    return [a, b, c]


# ---- the base layout (game8 20/21)
BASE = {
    "A": {"MT": (11.1, 45.7), "H2": (17.4, 46.0), "D1": (11.1, 51.6), "D2": (17.4, 51.6), "D3": (11.0, 57.5),
          "D4": (17.0, 57.5), "ST": T(2, 1), "H1": T(1, 0)},
    "B": {"MT": T(2, 6), "ST": T(5, 6), "H1": T(1, 5), "H2": T(6, 5), "D1": T(1, 2), "D2": T(6, 2), "D3": T(1, 7),
          "D4": T(6, 7)},
    "C": {"MT": (83.3, 44.0), "H2": (89.5, 44.3), "D1": (83.3, 49.9), "D2": (89.5, 49.9), "D3": (83.3, 55.9),
          "D4": (89.2, 55.9), "ST": T(5, 1), "H1": T(6, 0)},
}
OUTER = ("MT", "H2", "D1", "D2", "D3", "D4")


def roles_of(pos):
    return {s: [pos["A"][s], pos["B"][s], pos["C"][s]] for s in SEATS}


def copy_base():
    return {p: dict(BASE[p]) for p in "ABC"}


def base_labels():
    sh = [lab((13.6, 40.6), "A"), lab((86.1, 39.0), "C"), lab((24.6, 18.0), "A"), lab((33.3, 25.0), "A"),
          lab((66.9, 25.0), "C"), lab((75.6, 18.0), "C")]
    for s, q in BASE["B"].items():
        sh.append(lab((q[0] + (-4.2 if q[0] < 50 else 4.2), q[1]), "B", 2.2))
    return sh


def base(v=BAND):
    return p2(base_labels(), roles_of(BASE), [list(CENTRE) + ["cloud-of-darkness-chaotic"], list(ADD_W) + ["stygian-shadow", ADDSIZE], list(ADD_E) + ["stygian-shadow", ADDSIZE]], v,
              icon=3.6 if v is BAND else 4.0)


# ---- diffusive spread (game8 26) and condensed stack (28)
DIFF = {
    "A": {"D3": (5.6, 28.3), "D1": (3.4, 42.6), "MT": (17.3, 42.6), "D2": (3.1, 56.1), "H2": (16.8, 57.5),
          "D4": (6.1, 69.5), "ST": (38.2, 28.6), "H1": (29.1, 19.5)},
    "B": {"D1": (28.6, 36.9), "D2": (71.3, 39.8), "H1": (29.3, 61.0), "H2": (71.8, 62.8), "MT": (37.5, 71.3),
          "ST": (61.0, 71.3), "D3": (28.0, 80.9), "D4": (71.8, 79.9)},
    "C": {"D4": (93.4, 28.1), "H2": (84.1, 42.6), "D2": (97.5, 42.7), "MT": (84.1, 57.4), "D1": (97.5, 58.9),
          "D3": (91.3, 75.9), "ST": (61.7, 28.3), "H1": (71.3, 19.9)},
}


def diffusive(v=BAND):
    sh = [lab((13.6, 35.0), "A"), lab((86.4, 35.0), "C"), lab((33.4, 16.8), "A"), lab((66.6, 16.8), "C"),
          lab((33.6, 61.0), "B"), lab((66.4, 62.8), "B")]
    return p2(sh, roles_of(DIFF), [list(CENTRE) + ["cloud-of-darkness-chaotic"], list(ADD_W) + ["stygian-shadow", ADDSIZE], list(ADD_E) + ["stygian-shadow", ADDSIZE]], v,
              icon=3.2 if v is BAND else 3.8)


COND = {
    "A": {"D2": (7.0, 47.0), "D1": (12.2, 47.0), "MT": (19.3, 48.3), "D4": (4.4, 52.3), "D3": (9.3, 50.8),
          "H2": (14.4, 52.0), "H1": (28.1, 21.0), "ST": (35.1, 30.9)},
    "B": {"D1": (29.8, 28.1), "D2": (70.9, 28.2), "MT": (35.1, 68.1), "H1": (29.8, 71.0), "D3": (26.6, 77.3),
          "ST": (65.2, 68.1), "H2": (70.1, 72.4), "D4": (73.3, 77.5)},
    "C": {"H2": (83.8, 45.7), "MT": (80.7, 48.5), "D1": (88.1, 46.3), "D3": (92.8, 47.0), "D2": (85.5, 50.9),
          "D4": (89.1, 50.9), "H1": (73.8, 21.8), "ST": (65.3, 31.7)},
}


def condensed(v=BAND):
    sh = [ring((31.0, 26.6), 6.4, YELLOW, 0.6), ring((69.6, 27.2), 6.4, YELLOW, 0.6), ring((30.5, 72.1), 6.4, YELLOW, 0.6),
          ring((69.5, 72.7), 6.4, YELLOW, 0.6), ring((11.2, 49.7), 9.0, YELLOW, 0.6), ring((86.6, 48.3), 9.0, YELLOW, 0.6),
          lab((11.5, 39.0), "A"), lab((86.4, 38.0), "C")]
    return p2(sh, roles_of(COND), [list(CENTRE) + ["cloud-of-darkness-chaotic"], list(ADD_W) + ["stygian-shadow", ADDSIZE], list(ADD_E) + ["stygian-shadow", ADDSIZE]], v,
              icon=3.0 if v is BAND else 3.6)


# ---- outer groups standing on the ring during the pivot (game8 30-35, 53-54: one T/H/D mark a group)
def ring_group(angle):
    """The six outer seats of one alliance in a row along the ring, MT at the top."""
    out = {}
    order = ["MT", "H2", "D1", "D2", "D3", "D4"]
    top_first = sorted([angle + (k - 2.5) * 4.1 for k in range(6)],
                       key=lambda a: 50 - 47.8 * math.cos(math.radians(a)))
    for s, a in zip(order, top_first):
        out[s] = (50 + 47.8 * math.sin(math.radians(a)), 50 - 47.8 * math.cos(math.radians(a)))
    return out


RING_CW = {"A": 250.5, "C": 69.6}     # clockwise: A south-west, C north-east
RING_CCW = {"A": 290.2, "C": 117.1}   # counter-clockwise: A north-west, C south-east


def turn_arrows(cw):
    """Little arrows around the boss saying which way the beam turns."""
    sh = []
    for a in (20, 110, 200, 290):
        a0, a1 = (a, a + 50) if cw else (a + 50, a)
        q0 = (50 + 13 * math.sin(math.radians(a0)), 50 - 13 * math.cos(math.radians(a0)))
        q1 = (50 + 13 * math.sin(math.radians(a1)), 50 - 13 * math.cos(math.radians(a1)))
        sh.append(arrow(q0, q1, ORANGE, 0.7))
    return sh


def pivot(step, cw, v=BAND):
    pos = copy_base()
    rg = RING_CW if cw else RING_CCW
    for p in "AC":
        pos[p].update(ring_group(rg[p]))
    sh = turn_arrows(cw)
    if cw:
        if step >= 2:
            pos["C"]["ST"] = T(7, 1); pos["B"]["MT"] = T(0, 6)
        if step == 2:
            sh += [arrow((63.5, 28.65), (75.5, 28.65)), arrow((36.7, 71.15), (24.7, 71.15))]
        if step == 3:
            pos["B"].update({"D1": T(4, 1), "ST": T(1, 6), "H2": T(2, 6), "D4": T(3, 6)})
            pos["A"].update({"ST": T(6, 1), "H1": T(5, 1)})
            sh.insert(0, rect((50, 48.7), 104, 22.4, 0, ORANGE, 0.35))
        if step == 4:
            pos["B"].update({"D1": T(5, 1), "D2": T(6, 3), "H2": T(1, 6), "D4": T(2, 6), "ST": T(1, 5), "H1": T(1, 4)})
            pos["A"].update({"H1": T(6, 1), "ST": T(6, 2)})
            sh.insert(0, rect((50.8, 50), 23.8, 104, 0, ORANGE, 0.35))
    else:
        if step >= 2:
            pos["A"]["ST"] = T(0, 1); pos["B"]["ST"] = T(7, 6)
        if step == 2:
            sh += [arrow((36.7, 28.65), (24.7, 28.65)), arrow((63.5, 71.15), (75.5, 71.15))]
        if step == 3:
            pos["C"].update({"ST": T(1, 1), "H1": T(2, 1)})
            pos["B"].update({"D2": T(3, 1), "D3": T(4, 6), "H1": T(5, 6), "MT": T(6, 6)})
            sh.insert(0, rect((50, 48.7), 104, 22.4, 0, ORANGE, 0.35))
        if step == 4:
            pos["C"].update({"H1": T(1, 1), "ST": T(1, 2)})
            pos["B"].update({"D2": T(2, 1), "D1": T(1, 3), "D3": T(5, 6), "H1": T(6, 6), "MT": T(6, 5), "H2": T(6, 4)})
            sh.insert(0, rect((50.45, 50), 23.7, 104, 0, ORANGE, 0.35))
    ga = ring_group(rg["A"])["D2"]
    gc = ring_group(rg["C"])["D2"]
    sh += [lab((ga[0] + 5.5, ga[1]), "A"), lab((gc[0] - 5.5, gc[1]), "C")]
    return p2(sh, roles_of(pos), [list(CENTRE) + ["cloud-of-darkness-chaotic"], list(ADD_W) + ["stygian-shadow", ADDSIZE], list(ADD_E) + ["stygian-shadow", ADDSIZE]], v, icon=3.0)


# ---- Looming Chaos (game8 36 before, 37 after)
LOOM_BEFORE = {
    "A": {"H1": T(1, 1), "ST": T(2, 1), "D1": (9.3, 43.4), "MT": (9.3, 49.9), "H2": (9.3, 55.9), "D2": (19.2, 44.2),
          "D3": (19.2, 50.7), "D4": (19.2, 56.7)},
    "B": {"D1": T(1, 2), "D2": T(6, 2), "H1": T(1, 5), "D3": T(1, 6), "MT": T(2, 6), "ST": T(5, 6), "D4": T(6, 6),
          "H2": T(6, 5)},
    "C": {"ST": T(5, 1), "H1": T(6, 1), "MT": (90.1, 43.8), "H2": (90.1, 50.0), "D1": (90.1, 56.1), "D2": (81.5, 44.0),
          "D3": (81.5, 49.9), "D4": (81.5, 55.9)},
}
LOOM_AFTER = {
    "A": {"MT": T(5, 1), "H2": T(6, 1), "D1": T(6, 2), "ST": (89.9, 43.8), "H1": (90.3, 50.3), "D2": (19.1, 44.1),
          "D3": (18.3, 50.6), "D4": (18.3, 56.9)},
    "B": {"D1": (90.3, 57.0), "D2": (11.0, 56.5), "H1": T(1, 5), "D3": T(1, 6), "MT": T(2, 6), "ST": T(5, 6),
          "D4": T(6, 6), "H2": T(6, 5)},
    "C": {"H2": T(1, 1), "MT": T(2, 1), "D1": T(1, 2), "ST": (10.6, 44.0), "H1": (11.0, 50.6), "D2": (81.6, 44.0),
          "D3": (81.6, 49.8), "D4": (81.6, 56.0)},
}
BLUE_SW = "#35a4ff"
PINK_SW = "#ff3d7f"


def looming(after, v=BAND):
    pos = LOOM_AFTER if after else LOOM_BEFORE
    sh = []
    if not after:
        sh += box(24.3, 19.9, 41.7, 41.4, PINK_SW) + box(58.4, 20.3, 75.8, 41.7, BLUE_SW)
        sh += box(4.2, 37.7, 14.4, 61.6, BLUE_SW) + box(85.5, 37.7, 95.5, 61.6, PINK_SW)
        sh += [arrow((14.6, 40.0), (57.8, 31.0), BLUE_SW, 0.6), arrow((57.8, 34.5), (14.6, 44.5), BLUE_SW, 0.6),
               arrow((85.3, 40.0), (42.2, 31.0), PINK_SW, 0.6), arrow((42.2, 34.5), (85.3, 44.5), PINK_SW, 0.6)]
        sh += [lab((5.6, 35.5), "A"), lab((94.4, 35.5), "C"), lab((33.0, 17.6), "A"), lab((67.1, 17.6), "C"),
               lab((24.6, 37.2), "B"), lab((75.6, 37.2), "B"), lab((19.2, 39.8), "A"), lab((81.5, 39.8), "C")]
    else:
        sh += [lab((33.0, 24.2), "C"), lab((24.6, 37.2), "C"), lab((67.1, 24.2), "A"), lab((75.6, 37.2), "A"),
               lab((5.6, 44.0), "C"), lab((5.6, 50.6), "C"), lab((5.6, 56.5), "B"), lab((94.6, 43.8), "A"),
               lab((94.6, 50.3), "A"), lab((94.6, 57.0), "B"), lab((22.9, 39.8), "A"), lab((77.2, 39.8), "C")]
    return p2(sh, roles_of(pos), [list(CENTRE) + ["cloud-of-darkness-chaotic"], list(ADD_W) + ["stygian-shadow", ADDSIZE], list(ADD_E) + ["stygian-shadow", ADDSIZE]], v,
              icon=3.0 if v is BAND else 3.6)


# ---- Ghastly Gloom: cross and donut (game8's cheatsheet, カンペ2)
def gloom(kind, v=BAND):
    pos = copy_base()
    if kind == "cross":
        corner = {"NW": {"T": T(1, 1), "H": T(1, 0), "D": T(0, 1)}, "NE": {"T": T(6, 1), "H": T(6, 0), "D": T(7, 1)},
                  "SW": {"T": T(1, 6), "H": T(0, 6), "D": T(1, 7)}, "SE": {"T": T(6, 6), "H": T(7, 6), "D": T(6, 7)}}
        # outer: the outer half of their own island (game8: the outer half of the island is safe)
        for p, xs in (("A", (6.9, 11.2)), ("C", (93.1, 88.8))):
            for k, s in enumerate(OUTER):
                pos[p][s] = (xs[k % 2], (45.7, 51.6, 57.5)[k // 2])
        # the cross: two arms 34 wide (to the inner edge of the columns and bars) reaching the middle of the islands
        sh = [rect((50, 50), 34.0, 71.7, 0, ORANGE, 0.42), rect((23.6, 50), 18.9, 34.0, 0, ORANGE, 0.42),
              rect((76.4, 50), 18.9, 34.0, 0, ORANGE, 0.42)]
    else:
        corner = {"NW": {"T": T(2, 1), "H": T(1, 1), "D": T(1, 2)}, "NE": {"T": T(5, 1), "H": T(6, 1), "D": T(6, 2)},
                  "SW": {"T": T(2, 6), "H": T(1, 5), "D": T(1, 6)}, "SE": {"T": T(5, 6), "H": T(6, 5), "D": T(6, 6)}}
        for p, xs in (("A", (19.6, 22.6)), ("C", (80.4, 77.4))):
            for k, s in enumerate(OUTER):
                pos[p][s] = (xs[k % 2], (45.0, 50.0, 55.0)[k // 2])
        sh = [donut((50, 50), 52, 31.4, ORANGE, 0.42)]
    who = {"NW": (("A", "ST"), ("A", "H1"), ("B", "D1")), "NE": (("C", "ST"), ("C", "H1"), ("B", "D2")),
           "SW": (("B", "MT"), ("B", "H1"), ("B", "D3")), "SE": (("B", "ST"), ("B", "H2"), ("B", "D4"))}
    for k, trio_ in who.items():
        for (p, s), r in zip(trio_, ("T", "H", "D")):
            pos[p][s] = corner[k][r]
    sh += [lab((14.0, 40.5), "A"), lab((86.0, 40.5), "C")]
    return p2(sh, roles_of(pos), [list(CENTRE) + ["cloud-of-darkness-chaotic"], list(ADD_W) + ["stygian-shadow", ADDSIZE], list(ADD_E) + ["stygian-shadow", ADDSIZE]], v,
              icon=3.0 if v is BAND else 3.6)


# ---- Evil Seed (game8 22 inner / 48 outer: one example drawn on the west, both pictures)
SEED_W = [(13.7, 41.4), (13.7, 58.3), (28.6, 43.2), (28.7, 56.3)]
SEED_R = 6.6


def seeds(pic):
    pos = copy_base()
    if pic == 22:
        pos["A"].update({"D2": (2.7, 47.5), "MT": (2.7, 51.4), "H2": (6.9, 47.8), "D1": (6.9, 51.9),
                         "D3": (13.4, 41.7), "D4": (13.3, 58.4), "H1": (31.5, 43.6)})
        add_w = (11.2, 49.8)
        pos["B"].update({"D3": (31.8, 56.0), "D1": T(0, 1), "H1": T(0, 6)})
    else:
        pos["A"].update({"D2": (2.2, 46.6), "MT": (2.2, 50.2), "H2": (5.6, 48.6), "D1": (6.0, 52.7),
                         "D3": (13.4, 41.5), "D4": (13.6, 58.2), "H1": (26.2, 43.4)})
        add_w = (9.2, 49.8)
        pos["B"].update({"D3": (26.4, 56.4), "D1": T(0, 1), "H1": T(0, 6)})
    sh = [circle(q, SEED_R, PURPLE, 0.45, 0.3) for q in SEED_W]
    sh += [ring(mirror(q) if i >= 2 else rot180(q), SEED_R, PURPLE, 0.45, 0.8) for i, q in enumerate(SEED_W)]
    sh += [lab((13.6, 33.0), "A"), lab((86.1, 39.0), "C"), lab((24.6, 18.0), "A"), lab((75.6, 18.0), "C")]
    return p2(sh, roles_of(pos), [list(CENTRE) + ["cloud-of-darkness-chaotic"], list(add_w) + ["stygian-shadow", ADDSIZE], list(ADD_E) + ["stygian-shadow", ADDSIZE]], icon=3.0)


# ---- Thorny Vine, inner (game8 23 then 24) and outer (49 then 50)
THORN_A = {1: {"MT": (0.9, 51.2), "D1": (2.1, 48.1), "H2": (5.8, 42.6), "D4": (5.1, 57.1), "D2": (20.5, 47.8), "D3": (20.5, 51.0)},
           2: {"MT": (0.9, 51.2), "D1": (2.1, 48.1), "D3": (7.2, 28.2), "D4": (4.6, 30.6), "D2": (6.2, 69.6), "H2": (7.2, 72.8)}}
THORN_SPOT = {"isl_n": (13.9, 41.2), "isl_s": (13.9, 58.4), "col_n": (26.3, 43.2), "col_s": (26.3, 56.4)}
THORN_OF = {"H2": "isl_n", "D4": "isl_s", "D2": "col_n", "D3": "col_s"}


def thorns(stage, inner_stage=None, v=BAND):
    """stage 1/2 = the outer pictures (49/50); inner_stage 1/2 = the inner example (23/24)."""
    pos = copy_base()
    out = THORN_A[1 if inner_stage else stage]
    for s, q in out.items():
        pos["A"][s] = q
        pos["C"][s] = rot180(q)
    pos["B"].update({"D1": T(0, 1), "D2": T(7, 1), "H1": T(0, 6), "H2": T(7, 6)})
    add_w = (5.5, 49.8)
    add_e = rot180(add_w)
    sh = []
    for q in THORN_SPOT.values():
        sh += [circle(q, 6.5, PURPLE, 0.45, 0.3), circle(rot180(q), 6.5, PURPLE, 0.45, 0.3)]
    if not inner_stage:
        for s, k in THORN_OF.items():
            sh += [line(pos["A"][s], THORN_SPOT[k], PINK, 0.5), line(pos["C"][s], rot180(THORN_SPOT[k]), PINK, 0.5)]
    if inner_stage:
        if inner_stage == 2:
            pos["A"]["ST"] = T(6, 1)
            pos["C"]["ST"] = (68.6, 35.8)
            sh.append(arrow((38.5, 28.65), (55.5, 28.65), "#ff5a3d", 0.9))
        sh.append(line(pos["B"]["D1"], pos["A"]["ST"], PINK, 0.5))
    sh += [lab((5.5, 36.0), "A"), lab((94.5, 63.7), "C")]
    return p2(sh, roles_of(pos), [list(CENTRE) + ["cloud-of-darkness-chaotic"], list(add_w) + ["stygian-shadow", ADDSIZE], list(add_e) + ["stygian-shadow", ADDSIZE]], v, icon=3.0)


# ---- Third Art of Darkness, outer (game8 43 spread, 45 pairs, 46 towers; 64 pairs after Looming)
def third_art(kind, v=BAND):
    pos = copy_base()
    sh = []
    inner_nw = {"B": {"D1": T(0, 1)}}
    if kind == "spread":
        a = {"D2": (13.9, 45.1), "D1": (13.6, 54.8), "D4": (10.7, 46.1), "H2": (8.1, 47.9), "MT": (7.9, 51.2), "D3": (10.2, 53.7)}
        add = (13.5, 49.7)
        for s, q in a.items():
            far = (add[0] + (q[0] - add[0]) * 9, add[1] + (q[1] - add[1]) * 9)
            sh += [band(add, far, 3.2, ORANGE, 0.28), band(rot180(add), rot180(far), 3.2, ORANGE, 0.28)]
    elif kind == "pairs":
        a = {"D4": (13.7, 42.7), "D2": (13.7, 46.7), "H2": (6.0, 49.9), "MT": (10.1, 49.9), "D1": (13.7, 53.5), "D3": (13.7, 57.2)}
        add = (13.6, 49.7)
        for q in ((13.7, 44.7), (8.05, 49.9), (13.7, 55.35)):
            sh += [ring(q, 3.4, YELLOW, 0.5), ring(rot180(q), 3.4, YELLOW, 0.5)]
    else:
        a = {"D4": (13.6, 42.6), "H2": (10.7, 44.8), "D2": (13.8, 46.7), "D1": (14.9, 54.1), "MT": (10.9, 55.4), "D3": (13.6, 57.2)}
        add = (13.5, 49.8)
        towers = [(13.7, 44.5), (13.6, 55.9)]
        sh += [circle(q, 3.05, RED, 0.3, 0.5) for q in towers] + [circle(rot180(q), 3.05, RED, 0.3, 0.5) for q in towers]
        # the inner towers game8 draws on the west (mirrored on the east)
        inner_t = [(20.4, 28.65), (33.3, 28.6), (24.6, 71.1), (37.4, 71.2)]
        sh += [circle(q, 2.9, RED, 0.3, 0.5) for q in inner_t] + [circle(mirror(q), 2.9, RED, 0.3, 0.5) for q in inner_t]
        inner_nw = {"A": {"H1": (31.6, 28.65), "ST": (35.1, 28.65)}, "B": {"D1": T(0, 1), "H1": (22.2, 71.15), "D3": (27.0, 71.15)}}
        inner_ne = {"C": {"H1": (68.4, 28.65), "ST": (64.9, 28.65)}, "B": {"D2": T(7, 1), "H2": (77.8, 71.15), "D4": (73.0, 71.15)}}
        for p, d in inner_ne.items():
            pos[p].update(d)
    for p, d in inner_nw.items():
        pos[p].update(d)
    if kind != "towers":
        pos["B"]["D2"] = T(7, 1)
    for s, q in a.items():
        pos["A"][s] = q
        pos["C"][s] = rot180(q)
    sh += [lab((5.0, 38.5), "A"), lab((95.0, 61.2), "C")]
    return p2(sh, roles_of(pos), [list(CENTRE) + ["cloud-of-darkness-chaotic"], list(add) + ["stygian-shadow", {"size": 4.6}], list(rot180(add)) + ["stygian-shadow", {"size": 4.6}]], v, icon=2.9)


def after_island(kind, v=BAND):
    """After Looming, outer (game8 57 Phaser towers, 64 pairs): the west island holds C-ST, C-H1, B-D2 and A's D2-D4."""
    pos = {p: dict(LOOM_AFTER[p]) for p in "ABC"}
    sh = []
    if kind == "towers":
        w = {("A", "D4"): (13.9, 42.7), ("A", "D3"): (10.8, 44.7), ("A", "D2"): (14.0, 46.6),
             ("C", "ST"): (11.1, 55.4), ("C", "H1"): (15.1, 54.0), ("B", "D2"): (13.7, 57.1)}
        pair = {("C", "D4"): ("A", "D4"), ("C", "D3"): ("A", "D3"), ("C", "D2"): ("A", "D2"),
                ("A", "ST"): ("C", "ST"), ("A", "H1"): ("C", "H1"), ("B", "D1"): ("B", "D2")}
        add = (13.5, 49.7)
        towers = [(13.9, 44.4), (13.9, 55.6)]
        sh += [circle(q, 3.05, RED, 0.3, 0.5) for q in towers] + [circle(rot180(q), 3.05, RED, 0.3, 0.5) for q in towers]
        inner = {("C", "D1"): (20.6, 28.65), ("C", "H2"): (31.9, 28.65), ("C", "MT"): (35.3, 28.65),
                 ("B", "H1"): (22.2, 71.15), ("B", "D3"): (27.0, 71.15), ("B", "MT"): (37.7, 71.15)}
        inner_e = {("A", "D1"): ("C", "D1"), ("A", "H2"): ("C", "H2"), ("A", "MT"): ("C", "MT"),
                   ("B", "H2"): ("B", "H1"), ("B", "D4"): ("B", "D3"), ("B", "ST"): ("B", "MT")}
        it = [(20.6, 28.65), (33.6, 28.65), (24.6, 71.1), (37.7, 71.2)]
        sh += [circle(q, 2.9, RED, 0.3, 0.5) for q in it] + [circle(mirror(q), 2.9, RED, 0.3, 0.5) for q in it]
        for (p, s), q in inner.items():
            pos[p][s] = q
        for (p, s), src in inner_e.items():
            pos[p][s] = mirror(inner[src])
    else:
        w = {("A", "D4"): (13.7, 42.6), ("B", "D2"): (13.8, 46.4), ("A", "D3"): (6.0, 49.9),
             ("C", "ST"): (10.1, 49.8), ("C", "H1"): (13.8, 53.2), ("A", "D2"): (13.7, 57.0)}
        pair = {("C", "D4"): ("A", "D4"), ("B", "D1"): ("B", "D2"), ("C", "D3"): ("A", "D3"),
                ("A", "ST"): ("C", "ST"), ("A", "H1"): ("C", "H1"), ("C", "D2"): ("A", "D2")}
        add = (13.6, 49.7)
        for q in ((13.75, 44.5), (8.05, 49.85), (13.75, 55.1)):
            sh += [ring(q, 3.4, YELLOW, 0.5), ring(rot180(q), 3.4, YELLOW, 0.5)]
        pos["C"]["D1"] = T(0, 1)
        pos["A"]["D1"] = T(7, 1)
    for (p, s), q in w.items():
        pos[p][s] = q
    for (p, s), src in pair.items():
        pos[p][s] = rot180(w[src])
    sh += [text((5.0, 38.5), "A+C", 2.4, WHITE), text((95.0, 61.2), "C+A", 2.4, WHITE)]
    return p2(sh, roles_of(pos), [list(CENTRE) + ["cloud-of-darkness-chaotic"], list(add) + ["stygian-shadow", {"size": 4.6}], list(rot180(add)) + ["stygian-shadow", {"size": 4.6}]], v, icon=2.9)


# ---- Feint Particle Beam (after Looming, inner; game8 58-63 show the south-west corner)
def rotcw(q):
    """A quarter turn clockwise about the middle, on the tile grid (column i of TX becomes row i of TY)."""
    i = min(range(8), key=lambda k: abs(TX[k] - q[0]))
    return (round(100 - q[1], 2), TY[i])


SW_LAY = {"H": T(0, 6), "T": T(2, 6), "D": T(1, 7)}


def feint(target=None):
    pos = {p: dict(LOOM_AFTER[p]) for p in "ABC"}
    lay = {"SW": SW_LAY}
    lay["NW"] = {k: rotcw(q) for k, q in lay["SW"].items()}
    lay["NE"] = {k: rotcw(q) for k, q in lay["NW"].items()}
    lay["SE"] = {k: rotcw(q) for k, q in lay["NE"].items()}
    who = {"SW": {"T": ("B", "MT"), "H": ("B", "H1"), "D": ("B", "D3")},
           "NW": {"T": ("C", "MT"), "H": ("C", "H2"), "D": ("C", "D1")},
           "NE": {"T": ("A", "MT"), "H": ("A", "H2"), "D": ("A", "D1")},
           "SE": {"T": ("B", "ST"), "H": ("B", "H2"), "D": ("B", "D4")}}
    for k, m in who.items():
        for r, (p, s) in m.items():
            pos[p][s] = lay[k][r]
    sh = []
    if target == "T":
        pos["B"]["MT"] = T(1, 4)
        trail = [(37.4, 71.1), (34.2, 70.6), (31.8, 68.4), (30.5, 64.9), (29.4, 61.5)]
        sh += [circle(q, 2.9, ORANGE, 0.45, 0.3) for q in trail]
    elif target == "D":
        pos["B"]["D3"] = T(1, 4)
        pos["B"]["MT"] = T(1, 7)
        trail = [(28.7, 68.6), (28.7, 65.3), (28.7, 62.1), (28.7, 59.4)]
        sh += [circle(q, 2.9, ORANGE, 0.45, 0.3) for q in trail]
        sh.append(arrow((35.3, 72.9), (30.2, 72.9), "#ff5a3d", 0.7))
        sh.append(arrow((30.2, 73.4), (30.2, 77.4), "#ff5a3d", 0.7))
    elif target == "H":
        pos["B"]["H1"] = (28.7, 52.6)
        pos["B"]["MT"] = T(0, 6)
        trail = [(28.7, 68.6), (28.7, 65.3), (28.7, 62.1), (28.7, 59.4)]
        sh += [circle(q, 2.9, ORANGE, 0.45, 0.3) for q in trail]
        sh.append(arrow((35.5, 72.7), (23.0, 72.7), "#ff5a3d", 0.7))
    sh += [lab((22.9, 39.8), "C"), lab((77.2, 39.8), "A"), text((6.0, 37.0), "C+A+B", 2.2, WHITE), text((94.0, 37.0), "A+C+B", 2.2, WHITE)]
    return p2(sh, roles_of(pos), [list(CENTRE) + ["cloud-of-darkness-chaotic"], list(ADD_W) + ["stygian-shadow", ADDSIZE], list(ADD_E) + ["stygian-shadow", ADDSIZE]], icon=3.0)
