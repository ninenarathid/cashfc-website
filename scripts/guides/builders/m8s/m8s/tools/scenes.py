"""Every scene of the M8S guide (Howling Blade), redrawn from game8's strategy-board pictures (440x440 squares, two
pages: k = 1-56 the first half, 57-97 the second; .work/m8s/dl/imgs.txt).

x and y in % of the frame, sizes in % of the width. Measured on 5 % grid sheets (.work/m8s/grid) and checked on the
overlay sheets (overlay.mjs). Two floors, as game8 draws them:
  P1  the round arena of the first half: a blue outer ring (r 48) round a stone floor (r 39.5), the waymarks at the
      floor's edge, Howling Blade in the middle
  P2  the five islands of the second half (r 16.4 each, round the boss in the middle): NW, NE, W, E and the base
      island S. game8 draws them on white with no waymarks; here they float on a dark void.
No polygons in the renderer: a donut AoE is a `donut` shape, a line AoE a turned rect, a burst a dot and a ring.

Waymarks: xivjpraids' preset (game8 places none and draws the game's own). A B C D and 1-4 on the P1 floor where game8
draws them; in P2 only C, on the base island (placeable only once the fight is cleared, xivjpraids).

The boss is Howling Blade's sprite (boss-phases.json: m8s -> howling-blade) where game8 draws him: the middle of P1
(or where he dashes), the middle of P2. The things to watch that are not the boss are plain shapes: the gleaming fangs
("bits", light-blue blades), the wolf heads (a disc: gold, or green for wind and amber for stone), the moonlit
shadows (the clones, violet), the two stone pillars, the wind / earth symbols (a green disc, an orange square), the
towers (a red ring), the Magic Vulnerability Up marks (a red X), the funnels behind the islands (P2), the twofold
tempest's tether and domes (green), the lone wolf's tethers (blue = keep apart, green = keep close).
"""
import math

R = lambda v: round(v, 2)

ORANGE = "#ff9f1a"
AOE = "#f39a2b"
PINK = "#e0559a"           # spread AoE markers (Terrestrial Rage, Beckon Moonlight)
PINKRIM = "#b03a78"
GREEN = "#25a865"          # Windfang's pair cones, the wind things
LBLUE = "#8fd3e6"          # tank cones (Reign)
HGREEN = "#3cc47a"         # healer cones (Reign)
PALE = "#fff3d6"           # the fangs' lines (cross / X), the clones' half-room telegraph
RED = "#e0453a"
YELLOW = "#f5d742"
WHITE = "#ffffff"
BLUEM = "#2f7fe0"           # Ultraviolent Ray markers
BG = "#4a4c55"
VOID = "#2b2a33"

C1 = (51, 50.2)             # P1 arena centre
B1 = (51.5, 50)             # Howling Blade in P1
P1_OUT = "#3f6f96"
P1_FLOOR = "#7d6d5e"
ARENA1 = {"shape": "circle", "at": [51, 50.2], "r": 48, "fill": P1_OUT, "lines": False, "edge": "#a9cbe2"}
WAY1 = {"A": [51, 10.8], "B": [90.8, 49.7], "C": [51, 89.4], "D": [11.3, 49.6],
        "1": [23.5, 23.6], "2": [79.3, 24.6], "3": [79, 77.9], "4": [23.5, 77.6]}

# P2: the islands and the boss
ISL = {"NW": (31.6, 22.5), "NE": (68.9, 22.5), "W": (18.2, 57), "E": (81.6, 57), "S": (50.3, 78)}
IR = 16.4
B2 = (50, 47)
ISLAND = "#6e655c"
WAY2 = {"C": [50.3, 78]}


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


def art(id_, size, c, shadow=True):
    """A picture of a thing in the arena (scripts/guides/field-art.json), drawn where it stands."""
    s = {"t": "art", "id": id_, "size": size, "at": [R(c[0]), R(c[1])]}
    if not shadow:
        s["shadow"] = 0
    return s


def arrow(p0, p1, c="#ffffff", wd=0.9, o=0.98):
    return {"t": "arrow", "from": [R(p0[0]), R(p0[1])], "to": [R(p1[0]), R(p1[1])], "c": c, "wd": wd, "o": o}


def cone(at, d, spread, ln, c=ORANGE, o=0.42, wd=0.25):
    return {"t": "cone", "at": [R(at[0]), R(at[1])], "dir": R(d % 360), "spread": R(spread), "len": R(ln), "c": c, "o": o, "wd": wd}


def rect(at, w, h, rot=0, c=ORANGE, o=0.4, wd=0.25):
    return {"t": "rect", "at": [R(at[0]), R(at[1])], "w": R(w), "h": R(h), "rot": R(rot % 360), "c": c, "o": o, "wd": wd}


def box(x0, y0, x1, y1, c=ORANGE, o=0.4, wd=0.25):
    return rect(((x0 + x1) / 2, (y0 + y1) / 2), x1 - x0, y1 - y0, 0, c, o, wd)


def donut(c, r2, r=160, col=ORANGE, o=0.42):
    """Everything outside a circle: a donut whose outer edge is off the picture."""
    return {"t": "donut", "at": [R(c[0]), R(c[1])], "r": R(r), "r2": R(r2), "c": col, "o": o}


def band(p, d, w, ln=220, c=ORANGE, o=0.4):
    """A line AoE through p, along bearing d, both ways."""
    return rect(p, w, ln, d, c, o, 0.2)


def ray(p, d, w, ln, c=ORANGE, o=0.4):
    """A line AoE that starts at p and runs ln along bearing d."""
    return rect(off(p, d, ln / 2), w, ln, d, c, o, 0.2)


def chevron(c, a, w=3.0, h=1.4, col="#ffd23a", wd=0.8, o=0.98):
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


def roles(**kw):
    out = {}
    for k, v in kw.items():
        if isinstance(v[0], (list, tuple)):
            out[k] = [[R(p[0]), R(p[1])] for p in v]
        else:
            out[k] = [R(v[0]), R(v[1])]
    return out


def target(c, r=13.0):
    return ring(c, r, RED, 0.6, 0.9)


# ------------------------------------------------------------------ the things to watch (plain shapes)
def fang(c, d, ln=6.0):
    """A gleaming fang (game8's "bit"): a light-blue blade pointing the way it fires."""
    tip = off(c, d, ln / 2)
    return [rect(c, 2.0, ln, d, "#cfe3ff", 0.97, 0.2), ring(c, 1.0, "#5a6fd6", 0.45, 0.95), dot(tip, 0.45, "#5a6fd6")]


def fangs(lst):
    out = []
    for c, d in lst:
        out += fang(c, d)
    return out


# A wolf head's picture: the wind head (green, as the game shows the heads of Millennial Decay, Terrestrial
# Rage's first lines and Tactical Pack's wind wolf) or the stone head (gold: Terrestrial Rage's lines after the
# Reign, Beckon Moonlight's X and Tactical Pack's stone wolf). "pale" and "gold" are the names the scenes use.
HEADART = {"pale": "m8s-head-wind", "wind": "m8s-head-wind", "gold": "m8s-head-stone", "stone": "m8s-head-stone"}
HEADEDGE = {"pale": "#1d6b3e", "wind": "#1d6b3e", "gold": "#7a4a10", "stone": "#7a4a10"}


def head(c, kind="gold", d=None):
    """A wolf head, floating (no shadow), facing us; a small chevron shows which way it fires, where game8 shows it."""
    out = [art(HEADART[kind], 6.5, c, shadow=False)]
    if d is not None:
        out += chevron(off(c, d, 4.4), d, 2.4, 1.1, HEADEDGE[kind], 0.7)
    return out


def heads(lst, kind="pale"):
    out = []
    for c in lst:
        out += head(c, kind)
    return out


def clone(c):
    """A moonlit shadow (one of Howling Blade's clones): the boss drawn again in violet, a little smaller."""
    return [art("m8s-shadow", 7, c)]


def clones(lst):
    out = []
    for c in lst:
        out += clone(c)
    return out


def pillar(c, cut, r=17.5):
    """Terrestrial Titans: a stone pillar and the line it is cut along."""
    return [circle(c, r, "#5c4a86", 0.92, 0.3), ring(c, r, "#2c5c6a", 0.45, 0.95),
            line(off(c, cut, r * 0.9), off(c, cut + 180, r * 0.9), "#5fb4e8", 0.7, 0.95)]


def wind_symbol(c, r=5.0):
    return [circle(c, r, "#1f9a4c", 0.95, 0.3), ring(c, r, "#0f4a25", 0.45, 0.95)]


def stone_symbol(c, s=8.0):
    return [rect(c, s, s, 0, "#e07a2a", 0.55, 0.2), rect(c, s, s, 0, "#e07a2a", 0.0, 0.5)]


def debuff(c, kind):
    """A player's Windborne / Earthborne End, as game8 marks it over them."""
    col = "#3cc46a" if kind == "wind" else "#e8b22c"
    return [rect(c, 3.2, 3.2, 45, col, 0.95, 0.2), rect(c, 3.2, 3.2, 45, "#3a2a10", 0.0, 0.3)]


def vuln(c):
    """Magic Vulnerability Up: a red X."""
    return [line((c[0] - 1.5, c[1] - 1.5), (c[0] + 1.5, c[1] + 1.5), RED, 0.8, 0.98),
            line((c[0] - 1.5, c[1] + 1.5), (c[0] + 1.5, c[1] - 1.5), RED, 0.8, 0.98)]


def tower(c, r=5.5, n=None):
    out = [circle(c, r, "#e05050", 0.18, 0.2), ring(c, r, "#e05050", 0.6, 0.95), dot(c, 1.2, "#f7b2b2", 0.95)]
    if n is not None:
        out = [circle(c, r, "#e05050", 0.18, 0.2), ring(c, r, "#e05050", 0.6, 0.95), text(c, str(n), 2.6, "#ffe0e0")]
    return out


def aoe(c, r=19.0):
    """A spread AoE marker's circle (game8's pink)."""
    return [circle(c, r, PINK, 0.38, 0.3), ring(c, r, PINKRIM, 0.45, 0.85)]


def aoes(lst, r=19.0):
    out = []
    for c in lst:
        out += aoe(c, r)
    return out


def tmark(c):
    """A pink marker over a player's head (Millennial Decay's first AoEs, Pack Predation's line, Elemental Purge)."""
    return [rect(c, 1.6, 2.6, 0, "#d1336e", 0.95, 0.2), dot((c[0], c[1] + 1.8), 0.6, "#d1336e")]


def tether(a, b, col="#b04ad0", wd=0.8):
    return line(a, b, col, wd, 0.95)


def ray_marker(c):
    """Ultraviolent Ray: a blue marker over a player."""
    return [dot(c, 1.6, BLUEM, 0.98), ring(c, 1.6, "#bfe0ff", 0.4, 0.95)]


def funnel(c, d):
    """A big fang (funnel) behind an island, pointing at it."""
    return fang(c, d, 8.0)


def dome(c, r=15.0):
    """Twofold Tempest: where a tether lands, a dome that grows."""
    return [circle(c, r, "#2e8b57", 0.55, 0.3), ring(c, r, "#123d25", 0.5, 0.95)]


def blue_tether(a, b):
    return line(a, b, "#2f6fd0", 1.0, 0.95)


def green_tether(a, b):
    return line(a, b, "#26b04a", 1.0, 0.95)


# ------------------------------------------------------------------ floors
def p1_floor():
    return [circle(C1, 39.5, P1_FLOOR, 1.0, 0.0), ring(C1, 39.5, "#bfae94", 0.3, 0.8)]


def p2_floor(gone=()):
    sh = []
    for k, c in ISL.items():
        if k in gone:
            continue
        sh += [circle(c, IR, ISLAND, 1.0, 0.0), ring(c, IR, "#9b9086", 0.35, 0.9)]
    return sh


def _fill(s):
    """An AoE's fill or rim (drawn under the mask): anything else is drawn over it."""
    t, o = s["t"], s.get("o", 0.45)
    return t in ("circle", "donut", "cone") or (t == "rect" and o < 0.8) or (t == "ring" and s["r"] >= 6)


def board(shapes=(), boss=B1, floor=1, ring_=True, way=None, gone=(), **kw):
    """A scene: the floor, the AoEs, (P1) the mask past the arena's edge, then the marks; Howling Blade where game8
    draws him."""
    shapes = list(shapes)
    s = {}
    if floor == 1:
        sh = p1_floor() + [x for x in shapes if _fill(x)] + [donut(C1, 48, 170, BG, 1.0)] + [x for x in shapes if not _fill(x)]
        if way is not None:
            s["waymarks"] = way
    else:
        sh = p2_floor(gone) + shapes
        s["arena"] = None
        s["bg"] = VOID
        s["waymarks"] = way if way is not None else None
        s["bossSize"] = 10
    if boss is not None and ring_:
        sh.append(target(boss, 13 if floor == 1 else 34))   # game8 rings Howling Blade at about 34 in the second half
    s["shapes"] = sh
    if boss is not None:
        s["boss"] = [R(boss[0]), R(boss[1])]
    s.update(kw)
    return s


# ================================================================== setup
def waymarks1():
    return board([], None)


def waymarks2():
    return board([text((50.3, 89), "base island", 2.2, "#ffe9a8")], None, 2, way=dict(WAY2))


# ================================================================== P1: Stonefang / Windfang (1-4)
def g01():   # Stonefang + cross
    pts = dict(MT=(36.5, 18), D4=(66.5, 19.5), D3=(19, 35.5), H2=(83.5, 36.5), H1=(19, 63.5), D2=(83, 63.5),
               D1=(37, 79.5), ST=(65.5, 80.5))
    sh = [circle(B1, 31, AOE, 0.35)] + [cone(B1, bearing(B1, p), 24, 54, AOE, 0.38) for p in pts.values()]
    sh += [band((51, 50.5), 0, 20, c=PALE, o=0.32), band((51, 50.5), 90, 20, c=PALE, o=0.32)]
    sh += fangs([((51, 43.5), 0), ((58, 50.5), 90), ((51, 57.5), 180), ((44, 50.5), 270)])
    return board(sh, roles=roles(**pts))


def g02():   # Stonefang + X
    pts = dict(MT=(36.5, 18), D4=(66.5, 19.5), D3=(19, 35.5), H2=(83.5, 36.5), H1=(19, 63.5), D2=(83, 63.5),
               D1=(37, 79.5), ST=(65.5, 80.5))
    sh = [circle(B1, 31, AOE, 0.35)] + [cone(B1, bearing(B1, p), 24, 54, AOE, 0.38) for p in pts.values()]
    sh += [band((51, 50.5), 45, 20, c=PALE, o=0.32), band((51, 50.5), 135, 20, c=PALE, o=0.32)]
    sh += fangs([((56, 45.5), 45), ((56, 55.5), 135), ((46, 55.5), 225), ((46, 45.5), 315)])
    return board(sh, roles=roles(**pts))


def g03():   # Windfang + cross
    sh = [donut(B1, 30, col=AOE, o=0.35)] + [cone(B1, d, 40, 62, GREEN, 0.5) for d in (315, 45, 135, 225)]
    sh += [band((51, 50.5), 0, 20, c=PALE, o=0.3), band((51, 50.5), 90, 20, c=PALE, o=0.3)]
    sh += fangs([((51, 43.5), 0), ((58, 50.5), 90), ((51, 57.5), 180), ((44, 50.5), 270)])
    return board(sh, roles=roles(MT=(36.5, 32), D3=(33.5, 37.5), D4=(67.5, 35.5), H2=(70.5, 39.5), H1=(32, 69),
                                 D1=(36.5, 74), D2=(70.5, 67), ST=(67, 71.5)))


def g04():   # Windfang + X
    sh = [donut(B1, 30, col=AOE, o=0.35)] + [cone(B1, d, 40, 62, GREEN, 0.5) for d in (0, 90, 180, 270)]
    sh += [band((51, 50.5), 45, 20, c=PALE, o=0.3), band((51, 50.5), 135, 20, c=PALE, o=0.3)]
    sh += fangs([((56, 45.5), 45), ((56, 55.5), 135), ((46, 55.5), 225), ((46, 45.5), 315)])
    return board(sh, roles=roles(D3=(48.5, 26), MT=(56, 25.5), H1=(28, 48.5), D1=(28, 56.5), D4=(75.5, 48.5),
                                 H2=(75.5, 56.5), ST=(48.5, 74), D2=(56, 74.5)))


# ================================================================== P1: Eminent / Revolutionary Reign (5-8)
def g05():   # Revolutionary 1: the circle round the boss, get away
    b = (50.5, 24)
    sh = [circle((50.5, -71.5), 132.5, AOE, 0.42)]
    return board(sh + chips([((36, 76.5), "D"), ((64.5, 76.5), "D")]), b,
                 roles=roles(MT=(11.5, 55.5), ST=(89, 55.5), H1=(36, 81.5), H2=(64.5, 81.5)))


def g06():   # Revolutionary 2: the tank cones and the healers' stacks
    b = (50.5, 25.5)
    sh = [circle((50.5, -71.5), 132.5, AOE, 0.3)]
    sh += [cone(b, 231, 54, 100, LBLUE, 0.4), cone(b, 129, 54, 100, LBLUE, 0.4),
           cone(b, 195, 22, 100, HGREEN, 0.45), cone(b, 165, 22, 100, HGREEN, 0.45), line(b, (50.5, 100), HGREEN, 0.6, 0.9)]
    return board(sh + chips([((36.5, 77), "D"), ((65, 77), "D")]), b,
                 roles=roles(MT=(11.5, 57), ST=(89.5, 57), H1=(36.5, 81.5), H2=(65, 81.5)))


def g07():   # Eminent 1: the cone, get close
    b = (51, 21)
    sh = [cone(b, 180, 120, 90, AOE, 0.42)]
    return board(sh + chips([((28, 29), "D"), ((72, 29.5), "D")]), b,
                 roles=roles(MT=(45, 14.5), ST=(55.5, 14.5), H1=(34, 29), H2=(66.5, 29)))


def g08():   # Eminent 2: the tank cones and the healers' stacks
    b = (51, 21)
    sh = [cone(b, 180, 120, 90, AOE, 0.25), cone(b, 315, 50, 60, LBLUE, 0.45), cone(b, 45, 50, 60, LBLUE, 0.45),
          cone(b, 258, 24, 60, HGREEN, 0.5), cone(b, 102, 24, 60, HGREEN, 0.5)]
    return board(sh + chips([((31.5, 28.5), "D"), ((68.5, 30), "D")]), b,
                 roles=roles(MT=(45.5, 15.5), ST=(56, 15), H1=(37, 27), H2=(63, 27.5)))


# ================================================================== P1: Millennial Decay (13-23)
def g13():
    return board([], roles=roles(H1=(32.5, 44), MT=(39, 49.5), D3=(30, 54), D1=(37, 61.5), D4=(68.5, 40.5),
                                 H2=(78.5, 49.5), ST=(66.5, 53.5), D2=(71.5, 61)))


def g14():
    return board(heads([(50.3, 5), (76, 9.5)]),
                 roles=roles(D3=(34.5, 38.5), MT=(32, 47), D1=(32, 54.5), H1=(34.5, 62), D4=(70, 38.5), H2=(72, 46),
                             D2=(72.5, 54), ST=(70, 62)))


def g15():
    th = dict(MT=(29.5, 47), H2=(71, 47.5), H1=(35, 67.5), ST=(70.5, 72.5))
    sh = aoes(th.values(), 14.5) + heads([(50.5, 5), (78, 13.5), (96, 34)])
    for p in th.values():
        sh += tmark((p[0], p[1] - 4.5))
    return board(sh, roles=roles(**th, D3=(34, 35), D1=(29, 58.5), D4=(69, 34.5), D2=(77.5, 59)))


def g16():   # the knockback: the first AoEs to the numbered markers
    th = dict(MT=(32, 21.5), H2=(70, 21.5), H1=(31, 78), ST=(70, 78.5))
    sh = [box(40, 0, 62, 100, AOE, 0.4)] + aoes(th.values(), 14.5) + heads([(50.5, 5), (78, 13.5), (96, 34)])
    sh += [arrow(off(C1, a, 6), off(C1, a, 15), RED, 0.9) for a in (315, 45, 270, 90, 225, 135)]
    return board(sh, roles=roles(**th, D3=(15.5, 49.5), D1=(21.5, 50.5), D2=(80, 49.5), D4=(88.5, 49.5)))


def g17():   # the same with the DPS first
    dp = dict(D3=(32, 25), D4=(68.5, 26.5), D1=(30, 81), D2=(69, 82.5))
    sh = [box(39, 0, 62, 100, AOE, 0.4)] + aoes(dp.values(), 14.5) + heads([(50.5, 5), (78.5, 13), (96, 34)])
    sh += [arrow(off(C1, a, 6), off(C1, a, 15), RED, 0.9) for a in (315, 45, 270, 90, 225, 135)]
    return board(sh, roles=roles(**dp, H1=(17.5, 49.5), MT=(12.5, 51.5), H2=(90.5, 49.5), ST=(85, 52)))


def g18():
    th = dict(H1=(49, 15), MT=(49, 34.5), ST=(57, 72.5), H2=(53, 89))
    sh = [band(C1, 45, 17, c=AOE, o=0.4)] + aoes(th.values(), 14.5) + heads([(97, 37), (97, 63), (84, 88)])
    sh += [arrow((19, 47), (28, 30), WHITE, 1.0), arrow((82, 59), (67, 71), WHITE, 1.0)]
    return board(sh, roles=roles(**th, D3=(24.5, 44.5), D1=(16, 50.5), D4=(84.5, 39), D2=(77.5, 46)))


def g19():
    th = dict(H1=(50.5, 15), MT=(77, 37.5), ST=(22, 67), H2=(51.5, 90.5))
    sh = [band(C1, 113, 22, c=AOE, o=0.4)] + aoes(th.values(), 14.5) + heads([(78, 11), (96.5, 37), (96, 66), (79, 90)])
    sh += [arrow((20, 37), (30, 23), WHITE, 1.0), arrow((83, 59), (68, 71), WHITE, 1.0)]
    return board(sh, roles=roles(**th, D3=(40, 29), D1=(49, 33), D2=(48.5, 67.5), D4=(57, 71.5)))


CROSS_HEADS = {"N": (50.5, 20), "W": (22.5, 51), "E": (82, 51), "S": (51.5, 80)}


def g20():   # the heads in a cross, tethers to the DPS
    p = dict(MT=(49.5, 34), H1=(62, 42.5), D3=(37.5, 44.5), D4=(49.5, 46), ST=(64, 51), D1=(37, 57), D2=(55.5, 58.5),
             H2=(49.5, 64.5))
    h = CROSS_HEADS
    sh = [tether(h["N"], p["D3"]), tether(h["S"], p["D4"]), tether(h["W"], p["D2"]), tether(h["E"], p["D1"])]
    sh += heads(h.values())
    return board(sh, roles=roles(**p))


def g21():   # the towers at the corners
    p = dict(MT=(42.5, 41), D4=(52, 39.5), H2=(62.5, 42.5), D1=(38.5, 52.5), D2=(62.5, 52.5), H1=(41.5, 62),
             D3=(52, 63.5), ST=(62.5, 60.5))
    h = {"N": (50.5, 19), "W": (19, 51), "E": (82, 51), "S": (51.5, 82)}
    sh = []
    for c in ((24.5, 26.5), (75.5, 26.5), (24.5, 76.5), (75.5, 77)):
        sh += tower(c)
    sh += [tether(h["N"], p["D3"]), tether(h["S"], p["D4"]), tether(h["W"], p["D2"]), tether(h["E"], p["D1"])]
    sh += heads(h.values())
    return board(sh, roles=roles(**p))


def g22():   # the heads fire at their tethers; the others in the towers
    p = dict(D4=(50.5, 13), MT=(25, 25), H2=(75, 26), D1=(14, 51), D2=(90, 51.5), H1=(25, 75), ST=(75.5, 74.5),
             D3=(50.5, 86.5))
    h = {"N": (50.5, 24), "W": (21, 51), "E": (80, 51), "S": (50.5, 78)}
    sh = [cone(h["S"], 0, 33, 90, GREEN, 0.42), cone(h["N"], 180, 33, 90, GREEN, 0.42),
          cone(h["E"], 270, 33, 90, GREEN, 0.42), cone(h["W"], 90, 33, 90, GREEN, 0.42)]
    for c in (p["MT"], p["H2"], p["H1"], p["ST"]):
        sh += tower(c)
    sh += heads(h.values())
    return board(sh, roles=roles(**p))


def g23():   # the other way round: heads in an X, towers in a cross
    p = dict(MT=(51, 15.5), H1=(13.5, 52.5), H2=(88, 52.5), ST=(50.5, 87.5), D1=(25.5, 25.5), D4=(78.5, 26.5),
             D3=(25.5, 78.5), D2=(77.5, 78.5))
    h = {"NW": (29.5, 32), "NE": (72, 32), "SW": (30, 69), "SE": (71, 70)}
    sh = [cone(h["SE"], 315, 33, 90, GREEN, 0.42), cone(h["SW"], 45, 33, 90, GREEN, 0.42),
          cone(h["NE"], 225, 33, 90, GREEN, 0.42), cone(h["NW"], 135, 33, 90, GREEN, 0.42)]
    for c in (p["MT"], p["H1"], p["H2"], p["ST"]):
        sh += tower(c)
    sh += heads(h.values())
    return board(sh, roles=roles(**p))


# ================================================================== P1: Terrestrial Titans (24-26)
PIL = [(29.5, 50), (71.5, 50)]


def g24():
    sh = [band(p, 45, 35, c=AOE, o=0.35) for p in PIL]
    sh += pillar(PIL[0], 315) + pillar(PIL[1], 315)
    return board(sh)


def g25():
    sh = [band(p, 315, 35, c=AOE, o=0.35) for p in PIL]
    sh += pillar(PIL[0], 45) + pillar(PIL[1], 45)
    return board(sh)


def g26():   # the fangs: a cross north, an X south; the X side is safe
    sh = [band(p, 45, 35, c=AOE, o=0.35) for p in PIL]
    cn, xs = (50.5, 24), (50.5, 78)
    sh += [band(cn, 0, 7, c=PALE, o=0.3), band(cn, 90, 7, c=PALE, o=0.3), band(xs, 45, 7, c=PALE, o=0.3),
           band(xs, 135, 7, c=PALE, o=0.3)]
    sh += pillar(PIL[0], 315) + pillar(PIL[1], 315)
    sh += fangs([((50.5, 17), 0), ((57.5, 24), 90), ((50.5, 31), 180), ((43.5, 24), 270),
                 ((55.5, 73), 45), ((55.5, 83), 135), ((45.5, 83), 225), ((45.5, 73), 315)])
    sh += chips([((75.5, 77.5), "T"), ((78, 80), "H"), ((75.5, 82.5), "D")])
    return board(sh)


# ================================================================== P1: Tactical Pack (27-32)
MID = circle((51.2, 51.2), 30.5, "#f0a23a", 0.55, 0.3)
WH, SH = (9, 50), (92, 50)


def g27():
    e = [((88.5, 56.5), "T"), ((87.5, 62.5), "H"), ((84, 67.5), "D"), ((79, 73), "D")]
    w = [((17.5, 33), "H"), ((18.5, 39), "D"), ((14, 43.5), "D"), ((18.5, 45), "T")]
    sh = [MID] + [line(WH, p, "#25b04f", 1.0, 0.95) for p, _ in e] + [line(SH, p, "#f2b134", 1.0, 0.95) for p, _ in w]
    sh += head(WH, "wind") + head(SH, "stone") + chips(e + w)
    return board(sh, None)


def g28():
    w = [((17, 41.5), "T"), ((12, 54.5), "H"), ((17.5, 55.5), "D"), ((15, 59), "D")]
    e = [((85, 37), "D"), ((82.5, 42), "D"), ((87, 42), "H"), ((87, 57.5), "T")]
    sh = [MID] + stone_symbol((51, 19.5)) + wind_symbol((51.5, 87.5)) + head(WH, "wind") + head(SH, "stone") + chips(w + e)
    return board(sh, None)


def g29():   # Pack Predation: lines at each party's tank and marked player
    w = [((17.5, 44.5), "T"), ((14, 57.5), "H"), ((19.5, 59.5), "D"), ((15.5, 61.5), "D")]
    e = [((86, 37.5), "D"), ((82.5, 42.5), "D"), ((87, 44), "H"), ((89, 58.5), "T")]
    sh = [MID, ray(WH, 355, 16, 60, GREEN, 0.5), ray(WH, 180, 17, 60, GREEN, 0.5),
          ray(SH, 350, 18, 60, AOE, 0.5), ray(SH, 160, 12, 60, AOE, 0.5)]
    sh += stone_symbol((51, 19.5)) + wind_symbol((51.5, 87.5)) + head(WH, "wind") + head(SH, "stone") + chips(w + e)
    sh += tmark((14, 53)) + tmark((85.5, 32.5))
    return board(sh, None)


NH, SH2 = (55, 16), (54.5, 82)


def g30():   # the wind (early) debuff touches the wind symbol first
    n = [((53.5, 9), "T"), ((36.5, 17), "H"), ((41, 18.5), "D")]
    s = [((47.5, 82), "T"), ((66, 81.5), "D"), ((68.5, 84), "H")]
    sh = [MID] + stone_symbol((68.5, 18.5)) + wind_symbol((28, 79), 5.5)
    sh += head(NH, "wind") + head(SH2, "stone") + chips(n + s + [((17.5, 64.5), "D"), ((84.5, 40), "D")])
    sh += debuff((17.5, 59.5), "wind") + debuff((84, 34), "stone")
    sh += [line((21, 69), (36, 82), WHITE, 1.0, 0.98), arrow((36, 82), (74, 77), WHITE, 1.0)]
    return board(sh, None)


def g31():   # Magic Vulnerability Up on whoever was hit; the stone debuff waits
    sh = [MID] + stone_symbol((68.5, 18.5)) + wind_symbol((29, 78.5), 5.5)
    sh += head((51, 17), "wind") + head((55, 82.5), "stone")
    sh += chips([((35.5, 19), "H"), ((41.5, 19.5), "D"), ((55.5, 13), "T"), ((85.5, 41.5), "D"),
                 ((47.5, 82.5), "T"), ((65, 81.5), "D"), ((68, 84.5), "H"), ((71.5, 78.5), "D")])
    sh += debuff((81.5, 34.5), "stone")
    for c in ((35.5, 12.5), (40.5, 13.5), (55.5, 8), (86.5, 34.5), (47.5, 77.5), (63.5, 76.5), (67, 74), (72, 74.5)):
        sh += vuln(c)
    return board(sh, None)


def g32():   # then the stone debuff touches the stone symbol
    sh = [MID] + stone_symbol((68.5, 18.5)) + wind_symbol((29, 79), 5.5)
    sh += head(NH, "wind") + head(SH2, "stone")
    sh += chips([((35.5, 18.5), "H"), ((40, 19), "D"), ((54.5, 12.5), "T"), ((85, 42), "D"),
                 ((47.5, 82.5), "T"), ((66, 79.5), "D"), ((69, 83.5), "H"), ((73, 77.5), "D")])
    sh += debuff((83.5, 35.5), "stone")
    sh += [line((85, 37), (68, 21), WHITE, 1.0, 0.98), arrow((68, 21), (35, 19.5), WHITE, 1.0)]
    return board(sh, None)


# ================================================================== P1: Terrestrial Rage (33-47)
def pair(a, b, d=135):
    return fangs([(a, d), (b, d)])


def g33():
    sh = pair((66.5, 22), (73, 29)) + pair((36, 50), (42, 57))
    return board(sh, roles=roles(D3=(34, 31.5), MT=(39, 36.5), D4=(69, 32.5), H2=(65.5, 36.5), H1=(37.5, 59.5),
                                 D1=(32, 65), ST=(65.5, 62.5), D2=(70.5, 66.5)))


def g34():
    dp = dict(D3=(35, 17), D1=(16.5, 57), D4=(83, 64.5), D2=(57, 88))
    sh = [band((69.5, 25.5), 135, 22, c=AOE, o=0.38), band((39, 53.5), 135, 22, c=AOE, o=0.38)] + aoes(dp.values())
    sh += pair((66.5, 22), (73, 29)) + pair((36, 50), (42, 57)) + pair((21, 61), (27, 69)) + stack((55.5, 43))
    return board(sh, roles=roles(**dp, MT=(52.5, 40), ST=(58.5, 39.5), H1=(54.5, 46), H2=(60.5, 42.5)))


def g35():
    sh = [band((55, 41.5), 135, 22, c=AOE, o=0.38), band((25.5, 69), 135, 22, c=AOE, o=0.38)]
    sh += pair((52, 38), (58.5, 45)) + pair((22.5, 65), (29, 73))
    return board(sh, roles=roles(D3=(49, 13.5), D1=(18.5, 40.5), MT=(40.5, 50.5), ST=(47.5, 49.5), H1=(42.5, 56.5),
                                 H2=(48.5, 56), D4=(86.5, 49.5), D2=(61, 81.5)))


CL5 = [(51, 21), (24, 44), (77, 44), (30, 75), (71, 75)]


def g36():   # the clones; DPS stack at A, T/H spread behind the clones
    return board(clones([(51, 22), (24, 44), (77, 44), (33, 77), (71, 77)]), B1,
                 roles=roles(D3=(48.5, 15), D1=(55, 15), D4=(48.5, 20), D2=(55, 20), MT=(17, 43), H2=(86, 43),
                             H1=(32, 80), ST=(71.5, 81)))


def g37():
    th = dict(MT=(17, 42), H2=(86, 42.5), H1=(31.5, 80), ST=(72, 79.5))
    sh = [ray(c, bearing(c, C1), 27, 140, AOE, 0.35) for c in CL5] + aoes(th.values()) + clones(CL5) + stack((51.5, 15.5))
    return board(sh, None, roles=roles(**th, D3=(48, 13), D1=(55.5, 13), D4=(48, 18), D2=(55.5, 18)))


CL5B = [(35.5, 31.5), (70.5, 28), (24, 57.5), (78, 56.5), (50.5, 81.5)]


def g38():   # the clones stand elsewhere: shift clockwise
    th = dict(MT=(27.5, 23.5), H1=(14.5, 59.5), H2=(85, 60), ST=(51.5, 85.5))
    sh = aoes(th.values()) + clones(CL5B) + stack((73, 19))
    return board(sh, B1, roles=roles(**th, D3=(70, 16.5), D1=(76, 16.5), D4=(70, 21.5), D2=(76, 21.5)))


def g39():   # the clones fire, then the heads come
    hs = [(37, 32), (66, 34), (27, 59.5), (74.5, 59.5), (51, 77)]
    sh = [ray(c, bearing(c, C1), 27, 140, AOE, 0.35) for c in hs] + heads(hs)
    return board(sh, None, roles=roles(MT=(28, 24), D3=(70, 20.5), D1=(77.5, 20.5), D4=(71, 25), D2=(77.5, 25.5),
                                       H1=(15, 64.5), H2=(85, 65), ST=(52, 88)))


def g40():   # the Reign starts: where the clones and the boss land
    sh = [circle(c, 16, AOE, 0.38) for c in ((51, 50), (24, 43), (77, 42), (51, 87))]
    return board(sh, (51, 50))


def g41():   # the dash
    return board([box(36, 0, 66, 100, AOE, 0.4)], (51, 88))


def g43():   # after the Reign: two heads fire straight lines
    sh = [box(12, 0, 33, 100, AOE, 0.4), box(52, 0, 74, 100, AOE, 0.4)] + heads([(23, 9), (59, 8)], "gold")
    return board(sh, (51, 22))


def g44():
    sh = [band((68, 26.5), 135, 22, c=AOE, o=0.38), band((40, 54), 135, 22, c=AOE, o=0.38)]
    sh += pair((65, 21.5), (71.5, 31.5)) + pair((37, 49.5), (43, 59))
    return board(sh, roles=roles(MT=(35.5, 20.5), D3=(41.5, 24.5), H1=(13.5, 49.5), D1=(17, 55), D4=(76, 61.5),
                                 H2=(81, 66.5), D2=(46, 82), ST=(51, 87)))


def g45():
    sh = [band((52.5, 40.5), 135, 22, c=AOE, o=0.38), band((23, 65.5), 135, 22, c=AOE, o=0.38)]
    sh += pair((49.5, 36), (55.5, 45)) + pair((19.5, 60), (26.5, 71))
    return board(sh, roles=roles(MT=(47, 13), D3=(53, 16), H1=(19, 37), D1=(23, 42), D4=(83, 49), H2=(87, 54),
                                 D2=(66, 81), ST=(70, 84)))


def g46():
    sh = [band((30, 29.5), 45, 22, c=AOE, o=0.38), band((60, 60.5), 45, 22, c=AOE, o=0.38)]
    sh += pair((33.5, 24.5), (26.5, 34.5), 225) + pair((63.5, 55.5), (56.5, 65.5), 225)
    return board(sh, roles=roles(MT=(58, 22), D3=(63, 26), H1=(15, 63), D1=(19, 69.5), D4=(83, 55.5), H2=(87, 60.5),
                                 D2=(50, 84), ST=(54, 88)))


def g47():
    sh = [band((43, 46.5), 45, 22, c=AOE, o=0.38), band((72.5, 75.5), 45, 22, c=AOE, o=0.38)]
    sh += pair((46, 42), (40, 51), 225) + pair((76, 71), (69, 80), 225)
    return board(sh, roles=roles(MT=(43, 16), D3=(49, 21), H1=(10, 50), D1=(14, 56), D4=(80, 40), H2=(84, 45),
                                 D2=(36, 82), ST=(40, 87)))


# ================================================================== P1: Beckon Moonlight (48-56)
CL4 = [(50.5, 9), (10.5, 51.5), (91.5, 52), (51, 89.5)]


def west_half(o=0.4, c=AOE):
    return box(-1, -1, 50.5, 101, c, o, 0.2)


def north_half(o=0.4, c=AOE):
    return box(-1, -1, 101, 52, c, o, 0.2)


def g48():
    return board(clones(CL4) + [arrow((33, 79), (21, 64), WHITE, 1.1)])


def g49():   # T/H spread (facing the cleaved side as north), DPS stack
    th = dict(H2=(63, 17.5), ST=(83, 40), H1=(82, 68.5), MT=(63.5, 85.5))
    sh = [west_half(0.3, PALE)] + aoes(th.values(), 19.5) + clones([(50.5, 92)]) + stack((62, 51), 5) + chips([((62, 51), "D")])
    return board(sh, roles=roles(**th))


def g50():   # the other way: DPS spread, T/H stack
    dp = dict(D4=(63, 20.5), D2=(84.5, 41.5), D1=(81, 70), D3=(60.5, 87.5))
    sh = [west_half(0.3, PALE)] + aoes(dp.values(), 19.5) + clones([(50.5, 90.5)]) + stack((60, 53), 5)
    sh += chips([((61, 51), "H"), ((59, 56.5), "T")])
    return board(sh, roles=roles(**dp))


def g51():
    sh = [west_half()] + clones([(50.5, 8.5), (10.5, 51), (92, 52), (50.5, 92.5)]) + [arrow((35, 79), (22, 64), WHITE, 1.1)]
    sh += chips([((60, 70.5), "H"), ((63.5, 72), "D"), ((59, 76.5), "T")])
    return board(sh)


def g52():
    sh = [north_half()] + clones([(50.5, 9), (10.5, 51.5), (91.5, 52)])
    sh += chips([((64.5, 63.5), "H"), ((68, 65), "D"), ((65, 70), "T")])
    return board(sh)


def g53():
    sh = [west_half()] + clones([(50.5, 9), (92, 51.5)])
    sh += chips([((64.5, 63.5), "H"), ((68, 65), "D"), ((65, 70), "T")])
    return board(sh)


def g54():   # the 4th clone + the second AoEs and stack (roles swapped)
    dp = dict(D3=(16, 60), D1=(33, 84), D2=(70, 83.5), D4=(85.5, 58.5))
    sh = [north_half()] + aoes(dp.values(), 19) + clones([(92, 51)]) + stack((53, 55), 5)
    sh += chips([((49.5, 55.5), "H"), ((56.5, 56.5), "T")])
    return board(sh, roles=roles(**dp))


def g55():   # the heads' X: the edges at A B C D are safe
    sh = [rect((36.6, 65.7), 46, 120, 45, AOE, 0.42), rect((65.2, 65.7), 46, 120, 315, AOE, 0.42)]
    sh += heads([(22, 9), (8, 24), (77, 9), (92, 26)], "gold")
    return board(sh)


# ================================================================== P2: the islands (57-97)
def g57():   # Quake III: the two healers' stacks on the west and east islands
    w = dict(MT=(21.5, 55), H1=(28, 55), D1=(22, 61), D3=(28, 61))
    e = dict(ST=(70, 56), H2=(76, 56), D2=(70, 62), D4=(76, 62))
    return board(stack((25, 58), 5.5) + stack((73, 59), 5.5), B2, 2, roles=roles(**w, **e))


RAY_POS = dict(MT=(13, 50), D3=(17, 56), D1=(21.5, 62), H1=(25, 67.5), ST=(87.5, 51), D4=(83.5, 57), D2=(80.5, 63),
               H2=(76, 68))
# Ultraviolent Ray's funnels, as game8 61 draws them: each fires a band one island-radius wide that runs along its own
# line, with an edge through the island's middle; the half it takes is to the funnel's right (+1) or left (-1).
FUN_D = {"NW": (128, 1), "NE": (222, -1), "W": (50, 1), "E": (288, 1), "S": (0, 1)}
FUN = [(off(off(ISL[k], d + 90 * sd, IR / 2), d + 180, 19), d) for k, (d, sd) in FUN_D.items()]


def g58():
    return board([], B2, 2, roles=roles(**RAY_POS))


def g59():   # the funnels, and the blue markers on five
    p = dict(MT=(12, 47), D3=(17, 57), D1=(22, 62), H1=(26, 69), ST=(87, 51), D4=(85, 57), D2=(81, 63), H2=(75, 68))
    sh = []
    for c, d in FUN:
        sh += funnel(c, d)
    for k in ("MT", "D3", "H1", "ST", "H2"):
        sh += ray_marker((p[k][0], p[k][1] - 4.8))
    return board(sh, B2, 2, roles=roles(**p))


def g60():   # one marker on each island
    p = dict(MT=(36, 22), ST=(62, 22), D1=(10, 54), D3=(17.5, 55), H1=(40, 86), H2=(75, 67), D2=(81, 65), D4=(88, 66))
    sh = []
    for c, d in FUN:
        sh += funnel(c, d)
    for k in ("MT", "ST", "D3", "H1", "H2"):
        sh += ray_marker((p[k][0], p[k][1] - 5))
    return board(sh, B2, 2, roles=roles(**p))


def half(isl, d, side=1, w=IR, h=36, o=0.5):
    """A funnel's half-room on an island: the half to the right (side 1) or left (side -1) of a line through its middle
    at bearing d."""
    c = ISL[isl]
    return rect(off(c, d + 90 * side, w / 2), w, h, d, AOE, o, 0.25)


def g61():   # the funnels' halves + the markers go off
    p = dict(MT=(36, 22), ST=(62, 22), D1=(10, 54), D3=(17.5, 55), H1=(40, 86), H2=(75, 67), D2=(81, 65), D4=(88, 66))
    sh = [half(k, d, sd) for k, (d, sd) in FUN_D.items()]
    for c, d in FUN:
        sh += funnel(c, d)
    for k in ("MT", "ST", "D3", "H1", "H2"):
        sh += ray_marker((p[k][0], p[k][1] - 5))
    return board(sh, B2, 2, roles=roles(**p))


def g62():   # reading the markers: 3 on a side (north up / middle stays / south down), 2 (north up / south stays)
    p = dict(MT=(13, 50), D3=(17, 56), D1=(21.5, 62), H1=(25, 67.5), ST=(87.5, 51), D4=(83.5, 57), D2=(80.5, 63),
             H2=(76, 68))
    sh = []
    for k in ("MT", "D3", "H1", "ST", "H2"):
        sh += ray_marker((p[k][0], p[k][1] - 4.8))
    sh += [arrow((15, 45), (26, 30), RED, 1.0), arrow((29, 70), (42, 80), RED, 1.0), arrow((86, 46), (76, 30), RED, 1.0)]
    sh += [text((12, 77), "3", 4.0, "#ffd27a"), text((90, 77), "2", 4.0, "#ffd27a")]
    return board(sh, B2, 2, roles=roles(**p))


def g63():   # Elemental Purge: in place after Mooncleaver
    return board([], (48, 49), 2, gone=("S",),
                 roles=roles(H1=(27.5, 22), D3=(33.5, 18), D1=(35, 26), H2=(69.5, 19), D2=(62, 25.5), D4=(70, 27.5),
                             MT=(17.5, 59), ST=(82, 59)))


def g64():   # the markers: a tank and a DPS
    sh = tmark((17.5, 52)) + tmark((33.5, 11.5))
    return board(sh, (48, 49), 2, gone=("S",),
                 roles=roles(H1=(27.5, 22), D3=(33.5, 18), D1=(35, 26), H2=(69.5, 19), D2=(62, 25.5), D4=(70, 27.5),
                             MT=(17.5, 59), ST=(82, 59)))


def g65():   # the marked tank's big circle, the stack beside him, the cone at the top of the list
    b = (47, 48)
    sh = [cone(b, 107, 200, 90, "#4aa3e0", 0.32), circle((20, 65), 30, "#2e8b57", 0.45, 0.3), ring((20, 65), 30, "#123d25", 0.5)]
    sh += stack((28.5, 19), 6) + tmark((17.5, 59)) + tmark((33, 6))
    return board(sh, b, 2, gone=("S",),
                 roles=roles(H2=(27.5, 12), D3=(33, 13), D2=(22, 16), D4=(24, 22), H1=(28.5, 19), D1=(34, 21),
                             MT=(17.5, 66), ST=(82, 59)))


GALE = dict(D1=(27.5, 27), D3=(34, 24.5), D2=(64, 25.5), D4=(70.5, 24.5), H1=(14, 59), MT=(21, 59), ST=(78, 59),
            H2=(84.5, 59))


def g66():   # after the purge: to the towers' spots
    return board([], (48, 49), 2, gone=("S",), roles=roles(**GALE))


def g67():   # Prowling Gale: a two-man tower on each island
    sh = []
    for c in ((31, 24.5), (67, 24), (18, 59), (81.5, 59)):
        sh += tower(c, 4.5)
    return board(sh, (48, 49), 2, gone=("S",), roles=roles(**GALE))


# ------------------------------------------------------------------ Twofold Tempest
TB = (48, 51)
SIDE = dict(MT=(30, 58.5), H1=(25, 55), D3=(17, 52.5), D1=(15, 58.5), ST=(67, 55.5), H2=(71, 61.5), D2=(77, 55),
            D4=(82, 50.5))
LINE_W = box(0, 41, 47, 73, AOE, 0.42)
LINE_E = box(50, 41, 100, 73, AOE, 0.42)


def line_nw():
    return ray(TB, 315, 24, 80, AOE, 0.42)


def line_ne():
    return ray(TB, 40, 25, 80, AOE, 0.42)


def tb(*shapes, gone=("S",), **r):
    """Twofold Tempest: Mooncleaver's south island is still gone (game8 68-77, 79-87); it is back for 78."""
    return board(list(shapes), TB, 2, gone=gone, roles=roles(**r))


def tline(p):
    return line(TB, p, "#a0703a", 1.0, 0.95)


def g68():
    return tb(**SIDE)


def g69():
    return tb(tline((69.5, 56.5)), MT=(27.5, 56), H1=(22.5, 60.5), D3=(17.5, 55), D1=(13, 59.5), ST=(69.5, 56.5),
              H2=(77, 53.5), D4=(84.5, 49.5), D2=(84, 54.5))


def g70():
    return tb(tline((69, 56.5)), D3=(32, 20.5), D1=(28, 26), D4=(63.5, 22.5), D2=(69, 26.5), MT=(27.5, 56),
              H1=(22, 60.5), ST=(69, 56.5), H2=(76.5, 53.5))


def g71():
    return tb(line_nw(), tline((89, 58.5)), *stack((91.5, 58.5), 5), D1=(33.5, 37), D3=(39.5, 34), D4=(64.5, 24.5),
              D2=(70, 26.5), MT=(16, 57), H1=(17.5, 62.5), ST=(91.5, 61), H2=(91.5, 56.5))


def g72():
    return tb(tline((64, 38)), D3=(33, 22.5), D1=(28, 28), D4=(64, 31), D2=(65, 36.5), H2=(74.5, 32.5), ST=(80, 32.5),
              MT=(29, 56), H1=(28, 61))


def g73():
    return tb(LINE_W, *dome((89.5, 58.5)), tline((75, 16)), *stack((76, 14.5), 5), D3=(32, 21), D1=(28, 26.5),
              D4=(73, 13.5), D2=(78, 15.5), H2=(75, 30), ST=(80, 31), MT=(30, 55.5), H1=(29, 59.5))


def g74():
    return tb(*dome((74, 16)), *dome((89.5, 58.5)), tline((43, 32)), D4=(39, 15.5), D2=(44, 17.5), D1=(42.5, 28),
              D3=(38, 31), MT=(18, 53.5), H1=(17.5, 59.5), H2=(67, 53), ST=(68, 59.5))


def g75():
    return tb(LINE_E, *dome((72, 15.5)), *dome((89.5, 58.5)), tline((27, 16)), *stack((26.5, 14), 5), D1=(28, 12),
              D3=(25, 15.5), D4=(59.5, 31.5), D2=(64, 33.5), MT=(18, 53.5), H1=(17, 59.5), H2=(69, 54), ST=(69.5, 58.5))


def g76():
    return tb(*dome((68, 15)), *dome((89.5, 58.5)), tline((30, 51)), D1=(18.5, 45), D3=(19.5, 49), MT=(28, 50.5),
              H1=(29, 55.5), D4=(59.5, 33), D2=(64, 35.5), H2=(73, 61), ST=(73.5, 65.5))


def g77():
    return tb(line_ne(), *dome((27, 17.5)), *dome((68, 17)), *dome((89.5, 58.5)), tline((9, 58)), *stack((7, 59), 5),
              D1=(18, 46), D3=(19.5, 50), MT=(6.5, 56), H1=(7, 61.5), D4=(59.5, 35.5), D2=(64, 37.5), H2=(74, 63.5),
              ST=(74, 67.5))


def g78():
    sh = []
    for c in ((27, 17), (68, 17), (8, 58.5), (90, 58.5)):
        sh += dome(c)
    sh += chips([((51, 78.5), "T"), ((45, 84), "D"), ((55, 84), "H")])
    return board(sh, TB, 2)


def g79():
    return tb(tline((28, 56)), MT=(28, 56), H1=(22, 61), D3=(18, 55), D1=(13, 59.5), ST=(69.5, 56.5), H2=(77, 53.5),
              D4=(84.5, 49.5), D2=(84, 54.5))


def g80():
    return tb(tline((28, 56)), D3=(32, 20.5), D1=(28, 26.5), D4=(63, 22.5), D2=(69, 26.5), MT=(27.5, 56), H1=(22, 60.5),
              ST=(69, 56.5), H2=(76.5, 53.5))


def g81():
    return tb(line_ne(), tline((12, 58)), *stack((7.5, 59), 5), D3=(32, 21), D1=(28, 26.5), D4=(59, 31), D2=(65, 35.5),
              MT=(8.5, 56), H1=(6.5, 61.5), H2=(80.5, 52.5), ST=(80.5, 58))


def g82():
    return tb(tline((36, 37)), MT=(25, 26), H1=(25.5, 32), D1=(34.5, 35), D3=(39.5, 33.5), D4=(64.5, 23), D2=(69.5, 24),
              H2=(67, 55.5), ST=(67, 60))


def g83():
    return tb(LINE_E, *dome((10, 59)), tline((26, 17)), *stack((24, 13.5), 5), D1=(21, 14.5), D3=(26.5, 12.5),
              MT=(21, 30), H1=(26, 31), D4=(65, 23), D2=(69.5, 25), H2=(67.5, 55), ST=(68, 59.5))


def g84():
    return tb(*dome((27.5, 17)), *dome((9.5, 58.5)), tline((60, 35)), D1=(55, 19.5), D3=(61, 19.5), D2=(59, 32.5),
              D4=(63, 35.5), MT=(32, 51), H1=(32, 57), H2=(78, 55), ST=(78, 59.5))


def g85():
    return tb(LINE_W, *dome((27, 17)), *dome((10, 59)), tline((75, 16)), *stack((75, 13), 5), D1=(56, 19.5),
              D3=(61, 19.5), D2=(72.5, 11.5), D4=(77.5, 14), MT=(32, 52.5), H1=(32, 58), H2=(77.5, 55.5), ST=(78, 60))


def g86():
    return tb(*dome((27, 17)), *dome((10, 59)), tline((68, 52)), D1=(36, 37), D3=(40.5, 34), D4=(76.5, 45), D2=(81, 50),
              ST=(70, 51.5), H2=(68, 56), MT=(27.5, 61.5), H1=(27.5, 67))


def g87():
    return tb(line_nw(), *dome((27.5, 17)), *dome((70, 17)), *dome((10, 59)), tline((90, 58)), *stack((92, 58), 5),
              D1=(36, 38.5), D3=(40.5, 35.5), D4=(77.5, 46), D2=(81, 50.5), ST=(92, 54.5), H2=(92, 61), MT=(27, 62),
              H1=(27.5, 68))


# ------------------------------------------------------------------ Champion's Circuit
def circuit_band(k):
    c = ISL[k]
    return rect(c, 24, 36, bearing(B2, c), AOE, 0.5, 0.25)


def circuit_donut(k):
    c = ISL[k]
    return {"t": "donut", "at": [R(c[0]), R(c[1])], "r": IR, "r2": 8, "c": AOE, "o": 0.55}


def circuit_near(k):
    """Everything but the part nearest the boss."""
    c = ISL[k]
    return circle(off(c, bearing(B2, c), 3.5), 14, AOE, 0.55, 0.3)


def circuit_far(k):
    """Everything but the part farthest from the boss."""
    c = ISL[k]
    return circle(off(c, bearing(B2, c), -3.5), 14, AOE, 0.55, 0.3)


def turn(cw):
    """Chevrons round the boss, the way the AoEs turn."""
    out = []
    for a in (330, 0, 30, 150, 180, 210):
        p = off(B2, a, 12)
        out += chevron(p, a + (90 if cw else -90), 2.6, 1.3, "#f08a24" if cw else "#5ab7e0", 0.9)
    return out


def g88():   # clockwise
    sh = [circuit_donut("NW"), circuit_band("NE"), circuit_near("E"), circuit_near("W"), circuit_far("S")] + turn(True)
    return board(sh, B2, 2)


def g89():   # counter-clockwise
    sh = [circuit_donut("W"), circuit_band("NW"), circuit_near("NE"), circuit_near("S"), circuit_far("E")] + turn(False)
    return board(sh, B2, 2)


# ------------------------------------------------------------------ Lone Wolf's Lament (Alice)
B3 = (50, 47)


def g90():
    return board([], B3, 2, roles=roles(MT=(28, 26), ST=(34.5, 24), D3=(78, 55.5), D4=(85, 55.5), D1=(78, 64),
                                        D2=(85, 64), H1=(46, 83), H2=(54, 83)))


def g91():   # the tethers: blue = keep apart, green = keep close
    p = dict(MT=(28.5, 26), ST=(35, 24), D4=(89, 53.5), D2=(86, 62), D3=(71.5, 59), D1=(78.5, 66), H1=(46.5, 84),
             H2=(54.5, 84))
    sh = [green_tether(p["MT"], p["D4"]), blue_tether(p["ST"], p["D2"]), blue_tether(p["D3"], p["H1"]),
          green_tether(p["D1"], p["H2"])]
    return board(sh, B3, 2, roles=roles(**p))


def g92():
    p = dict(MT=(61.5, 18), D4=(71, 18), D3=(66, 26), ST=(14, 57.5), D2=(86, 62), H1=(46, 83), H2=(54.5, 83), D1=(63, 82))
    sh = [green_tether(p["MT"], p["D4"]), blue_tether(p["ST"], p["D2"]), blue_tether(p["D3"], p["H1"]),
          green_tether(p["D1"], p["H2"])]
    return board(sh, B3, 2, roles=roles(**p))


TW = {"NW": (32, 23), "NE": (66.5, 24), "W": (16, 58), "E": (80, 57), "S": (50, 82.5)}


def lw_towers(nw, ne):
    sh = []
    for k, n in (("NW", nw), ("NE", ne), ("W", 1), ("E", 1), ("S", 3)):
        sh += tower(TW[k], 4.5, n)
    return sh


def g93():   # the towers (here: one-man tower north-west)
    p = dict(MT=(61.5, 17.5), D4=(71, 18.5), D3=(75, 26), ST=(13.5, 57), D2=(87.5, 60.5), H1=(44, 83), H2=(55, 83),
             D1=(62, 82.5))
    sh = lw_towers(1, 2) + [green_tether(p["MT"], p["D4"]), blue_tether(p["ST"], p["D2"]), blue_tether(p["D3"], p["H1"]),
                            green_tether(p["D1"], p["H2"])]
    return board(sh, B3, 2, roles=roles(**p))


def g94():   # α: north-west takes one: the blue DPS goes
    p = dict(D3=(34.5, 25), MT=(64, 24.5), D4=(68.5, 24.5), ST=(18, 57.5), D2=(82.5, 58.5), H1=(46, 83.5), H2=(55, 82.5),
             D1=(50, 86))
    sh = lw_towers(1, 2) + [green_tether(p["MT"], p["D4"]), blue_tether(p["ST"], p["D2"]), blue_tether(p["D3"], p["H1"]),
                            green_tether(p["D1"], p["H2"])]
    return board(sh, B3, 2, roles=roles(**p))


def g95():   # β: north-west takes two: the green pair goes
    p = dict(MT=(28, 25), D4=(34, 25), D3=(66, 26), ST=(18, 58.5), D2=(82, 58.5), H1=(46, 83.5), H2=(55, 82.5), D1=(50, 86))
    sh = lw_towers(2, 1) + [green_tether(p["MT"], p["D4"]), blue_tether(p["ST"], p["D2"]), blue_tether(p["D3"], p["H1"]),
                            green_tether(p["D1"], p["H2"])]
    return board(sh, B3, 2, roles=roles(**p))


def g96():   # Hero's Blow at once: the half from the sword, the donut from the fangs
    b = (50, 49)
    sh = [box(-1, -1, 50, 101, AOE, 0.42), donut(b, 27, 160, AOE, 0.42)]
    sh += fangs([((30, 22), 315), ((70, 20), 45), ((30, 74), 225), ((72, 74), 135)])
    return board(sh, b, 2, roles=roles(D4=(62, 25), D3=(67, 29.5), MT=(71, 34.5), D2=(70, 58.5), H1=(51, 66.5),
                                       H2=(57, 65.5), D1=(63, 69.5), ST=(55, 72)))


def g97():   # the Ray again after the second Hero's Blow
    return board([], B2, 2, roles=roles(MT=(12.5, 47.5), D3=(17.5, 54.5), D1=(21.5, 60.5), H1=(25.5, 66), ST=(87, 49),
                                        D4=(83, 55.5), D2=(80, 61), H2=(75.5, 66)))
