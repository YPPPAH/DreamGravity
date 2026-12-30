"""A loading screen (css/loading-mine.css, tools/art/loading_mine.html): in the mine under the Mountains.

The mine cut open from the side: a tunnel through the rock, held up by timber (posts, caps with sawn ends, braces,
boards along its roof), its floor trodden earth with a track on it. At its end the rock face, veins of copper, iron
and a little gold running through it, glinting; the hero (the game's, from the side) swings a pickaxe at it. A
lantern hangs from a cap over the hero, its light round them, dust drifting in it; a minecart heaped with ore stands
on the track; further back the way down: a shaft in the floor, a ladder going down it into the dark, a torch on the
post beside it. Round the tunnel the rock as the mine's own (mine.py's tops): earth at the top, stone, harder rock
deep down with violet crystal veins glowing in it (minevein.py, the mine's night veins), a fossil in the stone. At the
second step the rock cracks (each hit sends chips flying); at the third a geode pops out of it with a sparkle, and the
hero stops to look.

Drawn at 1x into assets/loading/mine/; the page scales it up by whole numbers. Places are in art pixels from the middle
of the screen (x) and from the floor's near edge (y, the hero's boots' last row). The rock is in tiles that repeat
(each placed so they line up with the floor's line); the tunnel is a tile that repeats to the left from the rock face;
the rest are props. Everything is drawn in its own colours, as lit; the mine's dark lies over it all as the game's
does (js/ui/mine.js: a near black, the lamps cutting rings of light out of it, here in dithered steps), and what gives
light or glows is put over the dark.

    python3 tools/art/loading_mine.py [--preview DIR]      (DIR: zoomed sheets of the props, and the scene put together)
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import herodata  # noqa: E402
import mine  # noqa: E402
import minekit  # noqa: E402
import minevein  # noqa: E402
from mineart import RUST, RUST_D, log_h, log_v  # noqa: E402
from pickaxes import TIERS, Axis, _head_shape  # noqa: E402
from px import D, FIRE, Img, blend, hx, sheet  # noqa: E402
from world import (GOLD, GOLD_L, STEEL, STEEL_D, STEEL_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, crop, ell, outline, paint, poly,  # noqa: E402
                   rect, shade, strip)

ROOT = os.path.join(HERE, '..', '..')
LINE = D
RIM = '#141018'                          # the line round the mine's rock (mine.py nuggets)
BASES, ORES = mine.BASES, mine.ORES
BED, BED_L, BED_D = '#8d8796', '#aaa4b2', '#6a6474'      # the track's gravel (mineart's)
END, END_L, END_D = '#c99a5e', '#e3bf86', '#8a6236'      # a log's sawn end (mineart's)
DARK = (6, 4, 12)                        # the mine's dark (js/ui/mine.js), and how dark it is where no light reaches
DARK_A = .86


def _hash(x, y, s=0):
    return ((x * 73856093) ^ (y * 19349663) ^ (s * 83492791)) & 1023


BAYER = ((0, 8, 2, 10), (12, 4, 14, 6), (3, 11, 1, 9), (15, 7, 13, 5))


# ------------------------------------------------------------------ where things are (art pixels)
# x from the middle of the screen, y from the floor's near edge (0: the hero's boots' last row)
CEIL = -50                               # the tunnel's roof: the rock's edge over it (bumps up to 2 higher)
BACK = -7                                # the floor's far edge, where the back wall stands on it
FACE_CUT = 28                            # the tunnel's tile ends here (its right edge); the rock face's picture goes on
TW = 48                                  # the tunnel's tile: a timber set in each (its post at x -2, -50, -98 ...)
T_TOP = -56                              # the tunnel tile's first row
TT = 58                                  # its rows (to y 1: the floor's cut edge)
POST = 18                                # the post's first column in the tile (x = FACE_CUT - TW + POST + k TW: -2, -50 ...)
LAMP_X = 7                               # the lantern's hook, under the cap of the post at -2
LAMP_HOOK = -42
TORCH = (-55, -31)                       # the torch's flame on the post at -50 (its left side)
SHAFT = (-68, -55)                       # the shaft's hole in the floor: its walls' columns
CART_X = -42                             # the minecart's picture's left
RAILS = (-52, 10)                        # the track: from the shaft to short of the face (a stop at each end)


def face_x(y):
    """The rock face's first column of rock on row y (the tunnel's end): dug in round the middle, where the hero hits."""
    pts = ((CEIL - 3, 31), (-46, 32), (-40, 34), (-34, 33), (-28, 35), (-22, 37), (-17, 39), (-12, 39), (-8, 37),
           (-4, 35), (0, 34), (2, 34))
    for (y0, x0), (y1, x1) in zip(pts, pts[1:]):
        if y0 <= y <= y1:
            return round(x0 + (x1 - x0) * (y - y0) / max(1, y1 - y0) + (.6 if _hash(y, 7) < 300 else 0))
    return 34


HIT = (39, -15)                          # where the pickaxe's point strikes the face


def ceil_y(x):
    """The roof's rock edge over column x (bumps; repeats every TW)."""
    u = x / TW * 2 * math.pi
    return CEIL - round(1.0 + .9 * math.sin(u * 2 + .7) + .7 * math.sin(u * 5 + 2.1))


# ------------------------------------------------------------------ the rock
SIZE = 64                                # the rock's tiles: 64 square, repeating both ways
EARTH_Y = -100                           # the earth's lowest row (its wavy edge round it), the hard rock's first
DEEP_Y = 40
EDGE_H = 8


def earth_tile():
    """Earth at the top: packed, pebbles in it (mine.py dirt_top)."""
    return mine.dirt_top(41, size=SIZE)


def stone_tile():
    """The stone the tunnel is cut through (mine.py rock_top: chunks of stone)."""
    return mine.rock_top('stone', 23, size=SIZE, n=11)


def deep_tile():
    """The hard rock deep down, quartz flecks in it."""
    return mine.rock_top('hard', 31, size=SIZE, n=10, specks=8)


def band_edge(kind):
    """Where one band of rock gives way to the next (it repeats across): the upper band's foot (`kind` 'earth': the earth
    over the stone; 'deep': the stone over the hard rock) wavy, outlined, its last row a little darker; under it nothing
    (the lower band shows). EDGE_H rows; the line round EDGE_H // 2."""
    im = Img(SIZE, EDGE_H)
    tile = earth_tile() if kind == 'earth' else stone_tile()
    off = 0 if kind == 'earth' else (DEEP_Y - EDGE_H // 2) % SIZE    # (the tile's rows there: the earth's ends at
                                                                         # the edge's top, the stone's starts at y 0)
    for x in range(SIZE):
        u = x / SIZE * 2 * math.pi
        foot = EDGE_H // 2 + round(1.6 * math.sin(u * 2 + .4) + 1.1 * math.sin(u * 3 + 2.0) + .5 * math.sin(u * 7))
        foot = max(1, min(EDGE_H - 2, foot))
        for y in range(foot):
            c = tile.get(x, (off + y) % SIZE)
            im.p[y][x] = blend(c, BASES['dirt' if kind == 'earth' else 'stone'][3], .35) if y == foot - 1 else c
        im.p[foot][x] = hx(RIM)
    return im


FOSSIL = (-36, 3)                        # the fossil's picture's top left: in the stone under the floor, by the cart


def fossil():
    """A shell in the stone (mine.py find_pic: the hidden finds as they show in the rock)."""
    return mine.find_pic('fossil')


# ------------------------------------------------------------------ the tunnel
def wall_tile():
    """The back wall of the tunnel: the mine's darkest rock (mine.py 'wall'), TW wide."""
    return mine.rock_top('wall', 17, size=TW, n=7)


def floor_rows():
    """The floor seen from a little above: trodden earth (mine.py floor_tex), TW wide, its rows from the far edge."""
    return mine.floor_tex(13, size=TW)


def tunnel_tile():
    """The tunnel, TW wide (it repeats to the left from the rock face): over it the rock's edge (nothing above it: the
    stone shows), boards along the roof, a timber set (a post, its cap across with sawn ends, a knee brace each side);
    the back wall; the floor from its far edge to its near one, its cut edge under it (nothing below: the stone)."""
    im = Img(TW, TT)
    wall, flo = wall_tile(), floor_rows()
    Y = lambda y: y - T_TOP                                                  # noqa: E731  (the tile's row of y)
    for x in range(TW):
        top = ceil_y(x)
        im.put(x, Y(top), RIM)                                               # the rock's edge
        for y in range(top + 1, BACK):                                       # the back wall: darker under the roof
            c = wall.get(x, (y - T_TOP) % TW)
            k = y - top
            if k <= 2:
                c = blend(c, '#0c0a12', .55 if k == 1 else .3)
            elif y >= BACK - 2:
                c = blend(c, '#0c0a12', .35 if y == BACK - 1 else .15)     # (where it meets the floor)
            im.put(x, Y(y), c)
        for y in range(BACK, 1):                                             # the floor, lighter toward us
            c = flo.get(x, (y - BACK) * 3 % TW)
            if y == BACK:
                c = blend(c, '#0c0a12', .3)
            elif y == 0:
                c = blend(c, '#7a6650', .35)                                 # its near edge, lit
            im.put(x, Y(y), c)
        im.put(x, Y(1), RIM)                                                 # its cut edge
    # the boards along the roof: planks end to end, a seam every so often
    for x in range(TW):
        for y, c in ((CEIL + 1, WOOD_L), (CEIL + 2, WOOD_D)):
            im.put(x, Y(y), blend(c, WOOD_DD, .5) if x % 16 == 7 else c)
        im.put(x, Y(CEIL + 3), blend(WOOD_DD, '#0c0a12', .3))                # (their shadow on the wall)
    # the timber set: a post standing on the floor's far edge, its cap across under the boards, a brace each side
    cap0, cap1 = POST - 8, POST + 11
    log_v(im, POST, POST + 3, Y(CEIL + 7), Y(BACK) - 1, seed=4)
    log_h(im, cap0, cap1, Y(CEIL + 3), Y(CEIL + 6), seed=5)
    for k in range(5):                                                       # knee braces, 2 px, lit on top
        for x, y in ((POST - 1 - k, CEIL + 12 - k), (POST + 4 + k, CEIL + 12 - k)):
            im.put(x, Y(y), WOOD)
            im.put(x, Y(y) - 1, WOOD_L)
    paint(im, rect(POST - 1, Y(BACK) - 1, POST + 4, Y(BACK)), BED_D)       # the post's stone pad
    paint(im, rect(POST - 1, Y(BACK) - 1, POST + 4, Y(BACK) - 1), BED)
    for x, y in ((POST + 1, CEIL + 8), (POST + 2, CEIL + 8)):               # an iron cleat at the post's head
        im.put(x, Y(y), STEEL_D)
    # outlined where the wood stands against the wall (not where it meets the rock's edge or the floor)
    wood = Img(TW, TT)
    for x in range(TW):
        for y in range(TT):
            c = im.p[y][x]
            if c[3] and c[:3] in {hx(k)[:3] for k in (WOOD, WOOD_L, WOOD_D, WOOD_DD, END, END_L, END_D)}:
                wood.p[y][x] = c
    ring = outline(wood.copy(), RIM)
    for y in range(Y(CEIL + 3), Y(BACK) - 1):
        for x in range(TW):
            if ring.p[y][x][3] and not wood.p[y][x][3]:
                im.p[y][x] = hx(RIM)
    return im


TRACK_W = 6                              # the track's tile: a sleeper in each


def track_tile():
    """The track along the floor, seen from a little above (it repeats across): gravel between the sleepers, the far
    rail and the near one over them, each lit along its top."""
    im = Img(TRACK_W, 1 - BACK)
    Y = lambda y: y - BACK                                                   # noqa: E731
    for x in range(TRACK_W):
        for y in range(BACK + 1, 0):
            h = _hash(x, y, 2)
            im.put(x, Y(y), BED_D if h < 300 else BED_L if h > 880 else BED)
        if x in (2, 3):                                                      # a sleeper, lit on its top
            for y in range(BACK + 1, 0):
                im.put(x, Y(y), WOOD_L if y == BACK + 1 else WOOD if x == 2 else WOOD_D)
        for y, c in ((-6, STEEL_L), (-5, STEEL_D), (-2, STEEL_L), (-1, STEEL_D)):   # the rails
            im.put(x, Y(y), c)
    return im


def track_stop():
    """The end of the track: a block of timber across it, a lit top, an iron band (mineart's buffer)."""
    im = Img(6, 9)
    log_v(im, 1, 4, 1, 7, seed=9)
    paint(im, rect(1, 1, 4, 1), END_L)
    paint(im, rect(1, 4, 4, 4), STEEL_D)
    return outline(im)


# ------------------------------------------------------------------ the rock face and its veins
FACE_W = 20                              # the face's picture: from x FACE_X0, rows from FACE_Y0
FACE_X0, FACE_Y0 = FACE_CUT - 2, T_TOP


def face():
    """The tunnel's end: its back wall, floor and roof boards (the tunnel tile's, as they lie there) up to the rock's
    edge; the edge outlined, the rock's lip along it catching the light; nothing past it (the stone shows)."""
    tile = tunnel_tile()
    im = Img(FACE_W, TT)
    for y in range(T_TOP, 2):
        fx = face_x(y)
        for x in range(FACE_X0, FACE_X0 + FACE_W):
            c = tile.get((x - FACE_CUT) % TW, y - T_TOP)
            if not c[3]:
                continue
            if x < fx:
                im.put(x - FACE_X0, y - T_TOP, c)
            elif x == fx and CEIL - 3 <= y <= 1:
                im.put(x - FACE_X0, y - T_TOP, RIM)
    # the lip: the rock's first pixels past the edge, lit (the lantern is to the left)
    stone = BASES['stone']
    for y in range(CEIL - 1, 1):
        fx = face_x(y)
        im.put(fx + 1 - FACE_X0, y - T_TOP, stone[0] if _hash(y, 3) > 200 else blend(stone[0], stone[1], .5))
        if face_x(y - 1) > fx:                                               # (a ledge: its top lit too)
            for x in range(fx + 1, face_x(y - 1) + 1):
                im.put(x - FACE_X0, y - 1 - T_TOP, stone[0])
    return im


VEIN_X0, VEIN_Y0, VEIN_W, VEIN_H = -208, -76, 416, 108   # the veins' picture: x from VEIN_X0, rows from VEIN_Y0


def in_tunnel(x, y, pad=0):
    """Whether (x, y) is in the tunnel (or `pad` pixels round its edge): ore and cracks are only in the rock."""
    return ceil_y(x - FACE_CUT) - pad <= y <= 1 + pad and x <= face_x(y) + pad


def lump(im, cx, cy, r, kind, ox=0, oy=0):
    """A lump of ore in the rock (as mine.py nuggets): its middle colour, lit on its upper left, dark on its lower right;
    the line round it is put on after. Returns its pixels."""
    L, M, Dk = ORES[kind]
    pts = ell(cx - ox, cy - oy, r + .3, r * .85)
    for x, y in pts:
        c = M
        if (x - 1, y) not in pts and (x, y - 1) not in pts or (x - 1, y - 1) not in pts and r > 1.6 and (x, y - 1) not in pts:
            c = L
        elif (x + 1, y) not in pts or (x, y + 1) not in pts:
            c = Dk
        im.put(x, y, c)
    return pts


# the veins: what ore, the line it follows, how thick at most, the lumps along it (a fraction of its length, how big)
VEINS = (
    ('copper', ((35, -31), (46, -28), (58, -23), (72, -22), (88, -16), (104, -14), (122, -8), (140, -6), (164, 0)), 2.6,
     ((.03, 2.0), (.11, 1.6), (.24, 2.2), (.4, 1.7), (.55, 2.1), (.72, 1.6), (.88, 2.0))),
    ('iron', ((35, -4), (48, -1), (62, 4), (78, 5), (94, 11), (114, 13), (134, 19), (164, 21)), 2.8,
     ((.04, 2.1), (.2, 1.8), (.36, 2.3), (.55, 1.7), (.74, 2.2), (.9, 1.8))),
    ('gold', ((40, -12), (45, -11), (50, -9), (55, -10), (60, -13), (64, -12)), 1.4, ((.15, 1.4), (.55, 1.2), (.9, 1.1))),
    ('copper', ((-208, -63), (-180, -60), (-150, -63), (-124, -60), (-100, -62), (-76, -58), (-52, -60), (-26, -57), (-2, -60),
                (22, -61), (44, -66), (70, -70), (96, -66), (126, -68), (164, -62), (208, -60)), 1.8,
     ((.05, 1.5), (.13, 1.3), (.22, 1.6), (.31, 1.2), (.4, 1.5), (.48, 1.3), (.57, 1.6), (.66, 1.3), (.75, 1.5), (.85, 1.3), (.94, 1.5))),
    ('iron', ((-208, 20), (-180, 17), (-150, 21), (-120, 25), (-96, 20), (-80, 26)), 2.0, ((.15, 1.6), (.45, 1.9), (.8, 1.5))),
    ('iron', ((-40, 24), (-20, 28), (6, 24), (24, 30)), 1.8, ((.2, 1.6), (.6, 1.8))),
)
GOLD_FLECKS = ((44, -17), (51, -15), (47, -23), (58, -19), (56, -6), (62, -16), (86, -42), (104, -26), (-70, -56), (12, -57),
               (130, 28), (-120, 8))


def _path(pts, seed):
    """The points of a vein a pixel apart, wandering a little off its line; and how far along each is (0..1)."""
    line = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(abs(x1 - x0), abs(y1 - y0))
        for k in range(n):
            line.append((x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n))
    out = []
    for i, (x, y) in enumerate(line):
        w = 1.1 * math.sin(i * .17 + seed) + .6 * math.sin(i * .43 + seed * 2.3)
        out.append((x, y + w, i / max(1, len(line) - 1)))
    return out


def veins():
    """The ore in the rock: copper and iron in seams that swell and thin (now and then pinching out), lumps of it
    along them; a thin seam of gold where the hero digs, flecks of gold about. Each seam its ore's colours (mine.py
    ORES: lit along its top, dark along its foot), outlined in the rock's line. Only in the rock (never in the tunnel or
    the shaft). Returns the picture and the lumps' middles (for the glints)."""
    im = Img(VEIN_W, VEIN_H)
    ox, oy = VEIN_X0, VEIN_Y0
    spots = []
    for v, (kind, pts, thick, lumps_) in enumerate(VEINS):
        L, M, Dk = ORES[kind]
        path = _path(pts, v * 1.7 + .4)
        ore = set()
        for i, (x, y, t) in enumerate(path):
            th = thick * (.5 + .5 * math.sin(i * .09 + v * 2.1)) - .35 * (1 + math.sin(i * .31 + v))
            if th < .5:
                continue                                                     # (it pinches out)
            for dy in range(-2, 3):
                if abs(dy) <= th / 2 or dy == 0:
                    ore.add((round(x), round(y + dy)))
        n = len(path)
        for at, r in lumps_:
            x, y, _ = path[int(at * (n - 1))]
            ore |= ell(x, y, r + .3, r * .8)
            spots.append((round(x), round(y), kind))
        seam = Img(VEIN_W, VEIN_H)
        for x, y in ore:
            c = M
            if (x, y - 1) not in ore:
                c = L if (x - 1, y) in ore or (x - 1, y - 1) not in ore else M
            elif (x, y + 1) not in ore or (x + 1, y) not in ore and (x + 1, y + 1) not in ore:
                c = Dk
            seam.put(x - ox, y - oy, c)
        outline(seam, RIM)
        im.paste(seam)
    for x, y in GOLD_FLECKS:                                                 # gold flecks: a pixel, lit
        im.put(x - ox, y - oy, GOLD)
        im.put(x - ox - 1, y - oy, GOLD_L)
        spots.append((x, y, 'gold'))
    for y in range(VEIN_H):                                                  # nothing in the tunnel, nor the shaft
        for x in range(VEIN_W):
            X, Yy = x + ox, y + oy
            if in_tunnel(X, Yy, 1) or SHAFT[0] - 1 <= X <= SHAFT[1] + 1 and Yy >= -1:
                im.p[y][x] = (0, 0, 0, 0)
    return im, spots


GLINT_F = 4


def glints(spots):
    """The ore glinting: some of its lumps catching the light in turn (a cross of light, a smaller one, a dot), four
    frames one under another."""
    im = Img(VEIN_W, VEIN_H * GLINT_F)
    looks = ({(0, 0): '#ffffff', (1, 0): '#fff6c8', (-1, 0): '#fff6c8', (0, 1): '#fff6c8', (0, -1): '#fff6c8',
              (2, 0): '#ffd24a', (-2, 0): '#ffd24a', (0, 2): '#ffd24a', (0, -2): '#ffd24a'},
             {(0, 0): '#ffffff', (1, 0): '#ffd24a', (-1, 0): '#ffd24a', (0, 1): '#ffd24a', (0, -1): '#ffd24a'},
             {(0, 0): '#fff6c8'}, None)
    chosen = [s for i, s in enumerate(spots) if s[2] == 'gold' or i % 3 == 1]
    for f in range(GLINT_F):
        for i, (x, y, kind) in enumerate(chosen):
            look = looks[(f + i * 3 + (i // 4)) % 4]
            if not look:
                continue
            for (dx, dy), c in look.items():
                X, Yy = x + dx, y + dy
                if in_tunnel(X, Yy):
                    continue
                im.put(X - VEIN_X0, f * VEIN_H + Yy - VEIN_Y0, c)
    return im


NOTCH = (HIT[0] + 2.5, HIT[1] + .5, 4.4, 3.8)           # step 3: the hole the geode came out of (middle, radii)
# the cracks from the hit: (heading in degrees, length, where a branch leaves it and its turn)
CRACKS = ((-40, 9, (4, -45)), (4, 12, (6, 40)), (58, 8, None), (-95, 6, None))


def cracks(stage):
    """The face cracking round the hit (stage 1: step 2): cracks running from where the point bit into the rock, a lit
    lip under each, branching; broken open (stage 2: step 3): a hole there in the face where a lump came out (the
    tunnel's dark back in it, its rim outlined, its far side lit), the cracks round it longer. Over the face and the
    rock by it: CRACK_W x CRACK_H from (CRACK_X0, CRACK_Y0)."""
    im = Img(CRACK_W, CRACK_H)
    ox, oy = CRACK_X0, CRACK_Y0
    st = BASES['stone']

    def crack(x, y, a, n, seed):
        for k in range(n):
            a += math.radians(((_hash(seed, k, 3) % 37) - 18))
            x += math.cos(a)
            y += math.sin(a) * .9
            X, Yy = round(x), round(y)
            if in_tunnel(X, Yy) or not (0 <= X - ox < CRACK_W and 0 <= Yy - oy < CRACK_H):
                return
            im.put(X - ox, Yy - oy, RIM)
            if not im.get(X - ox, Yy - oy + 1)[3] and not in_tunnel(X, Yy + 1):
                im.put(X - ox, Yy - oy + 1, st[0])                          # a lit lip under it
            yield X, Yy, a

    nx, ny, rx, ry = NOTCH
    for i, (ang, ln, branch) in enumerate(CRACKS):
        a = math.radians(ang)
        start = (rx + .5) if stage == 2 else .6
        x0, y0 = HIT[0] + 1 + math.cos(a) * start, HIT[1] + math.sin(a) * start * .9
        steps = list(crack(x0, y0, a, ln + (3 if stage == 2 else 0), i))
        if branch and len(steps) > branch[0]:
            bx, by, ba = steps[branch[0]]
            list(crack(bx, by, ba + math.radians(branch[1]), ln // 2, i + 20))
    if stage == 2:
        wall = wall_tile()
        hole = {(x, y) for x, y in ell(nx, ny, rx, ry) if x >= face_x(y) - 1}
        for x, y in hole:
            c = blend(wall.get(x % TW, y % TW), '#0c0a12', .45)
            im.put(x - ox, y - oy, c)
        for x, y in hole:
            if (x, y + 1) not in hole and x > face_x(y):                     # its far side's foot, lit (a sill)
                im.put(x - ox, y - oy, st[1])
            elif (x - 1, y) not in hole and x > face_x(y) + 1:
                im.put(x - ox, y - oy, blend(st[2], '#0c0a12', .3))
        for x, y in hole:                                                    # its rim, in the rock
            for dx, dy in ((1, 0), (0, 1), (0, -1), (1, 1), (1, -1)):
                p = (x + dx, y + dy)
                if p not in hole and p[0] > face_x(p[1]) - 1:
                    im.put(p[0] - ox, p[1] - oy, RIM)
                    q = (p[0] + 1, p[1])
                    if q not in hole and not im.get(q[0] - ox, q[1] - oy)[3]:
                        im.put(q[0] - ox, q[1] - oy, st[0])                  # (the rock's lip round it, lit)
    return im


CRACK_X0, CRACK_Y0, CRACK_W, CRACK_H = HIT[0] - 6, HIT[1] - 16, 30, 30


# ------------------------------------------------------------------ the hero and the pickaxe
HW, HH = 46, 44                          # a frame of the hero swinging
FIG = (12, 15)                           # where the figure's 20 x 28 frame goes in it (its boots' last row: FIG[1] + 26)
FOOT_ROW = FIG[1] + 26                   # (that row is y 0)
PICK = TIERS['iron']                     # the pickaxe: the Iron one (a grey steel head, darker wood, a dark grip)


def body_colours():
    looks = herodata.LOOKS
    flesh = {**herodata.tones('sSo', looks['SKINS']['light']), 'e': herodata.LINE}
    cloth = looks['CLOTHS']
    return flesh, herodata.top_colours('cream', {**flesh, 'p': cloth['grey'][1], 'q': cloth['grey'][2],
                                                 **herodata.boot_colours('leather'), 'b': '#6b4424', 'g': '#ffd24a'})


def figure_armless(legs='left', dip=0):
    """The game's hero from the side (herodata.figure's layers, the default look, in js/ui/hero.js's order), standing
    with its feet apart (`legs`: the walk's stride), everything over the legs `dip` lower; its near arm taken off (it is
    drawn again where the swing puts it): the sleeve's light column made the top's, the hand on the belt made belt."""
    data, looks = herodata.HERO, herodata.LOOKS
    f = Img(*herodata.FRAME)
    flesh, body = body_colours()
    locks = {**herodata.tones('hHd', looks['HAIR_COLOURS']['brown']), 'r': '#e0455a', 's': flesh['s']}
    herodata.lay(f, data['LEGS']['side'][legs], body)
    herodata.lay(f, data['TORSO']['side'], body, dip)
    for y in (18, 19, 20):
        f.put(9, y + dip, body['t'])
    for x in (9, 10):
        f.put(x, 21 + dip, body['b'])
    herodata.lay(f, data['HEAD']['side'], flesh, dip)
    herodata.lay(f, data['HAIR']['short']['side'], locks, dip)
    return f


def pick_pts(hands, ang, length=12.0, span=5.6, droop=2.0, thick=1.15):
    """The pickaxe held at `hands`, its handle pointing `ang` degrees (0: to the right, -90: up): its handle's pixels,
    its head's pixels and how to shade the head. (pickaxes.py's shapes, drawn small.)"""
    a = math.radians(ang)
    base = (hands[0] - math.cos(a) * 3.0, hands[1] - math.sin(a) * 3.0)       # (the butt sticks out under the hands)
    top = (hands[0] + math.cos(a) * length, hands[1] + math.sin(a) * length)
    ax = Axis(base, top)
    handle = poly(ax.quad(.4, ax.L + thick + .6, .62, .55))
    polys, mid, half = _head_shape(ax, span, droop, thick, tip=.35)
    head = set()
    for p in polys:
        head |= poly(p)
    return ax, handle, head, mid, half


def draw_pick(im, hands, ang, span=5.6, **kw):
    """The Iron Pickaxe (pickaxes.py TIERS: its head's steels, its wood, its grip) held at `hands`."""
    ax, handle, head, mid, half = pick_pts(hands, ang, span=span, **kw)
    wl, wm, wd = PICK['wood']
    gl, gm, gd = PICK['grip']
    for x, y in handle:
        t, w = ax.at(x, y)
        c = wl if w < -.2 else wd if w > .35 else wm
        if t < 5.2:
            c = gl if int(t) % 2 == 0 else gm                                # the grip, wrapped
        im.put(x, y, c)
    LL, L, M, Dk, DD = PICK['head']
    for x, y in head:
        t, w = ax.at(x, y)
        r = (t - mid(w)) / max(.5, half(w))
        u = w / span
        c = M
        if r > .3:
            c = L if u < .5 else M
        elif r < -.3:
            c = Dk if u < .5 else DD
        if r > .3 and -.7 < u < .1:
            c = LL
        im.put(x, y, c)
    return head


def arm(im, shoulder, hand, sleeve, sleeve_d, skin, skin_d):
    """The near arm from its shoulder to the hand (a sleeve a pixel wide, its shade under it) and the hand (2 x 2)."""
    (x0, y0), (x1, y1) = shoulder, hand
    n = max(1, int(max(abs(x1 - x0), abs(y1 - y0)) * 2))
    pts = []
    for k in range(n + 1):
        p = (round(x0 + (x1 - x0) * k / n), round(y0 + (y1 - y0) * k / n))
        if p not in pts:
            pts.append(p)
    for x, y in pts:
        im.put(x, y, sleeve)
    for x, y in pts[1:-1]:
        if (x, y + 1) not in pts:
            im.put(x, y + 1, sleeve_d)
    hx_, hy = hand
    paint(im, {(hx_, hy), (hx_ + 1, hy), (hx_, hy + 1), (hx_ + 1, hy + 1)}, skin)
    im.put(hx_ + 1, hy + 1, skin_d)


# the swing, frame by frame: the hands (in the figure's frame), the handle's angle, how much the body dips
SWING = (
    ((7, 12), -125, 0),     # raised: the pickaxe up over the shoulder, its head behind
    ((11, 13), -60, 0),     # coming over
    ((14, 16), -40, 1),     # down and on
    ((15, 17), -24, 1),     # the hit: its point in the rock
    ((15, 17), -20, 0),     # held a moment, the rock shaken
)
REST = ((14, 18), 58, 0)    # step 3: stopped, the pickaxe down at its side, looking at what came out
SHOULDER = (9, 17)


def hero_frame(hand, ang, dip=0):
    """A frame of the hero swinging: the figure, the pickaxe in its hands, the near arm over both; outlined as one."""
    im = Img(HW, HH)
    fx, fy = FIG
    hand = (hand[0], hand[1] + dip)
    flesh, body = body_colours()
    pick = Img(HW, HH)
    draw_pick(pick, (fx + hand[0] + .5, fy + hand[1] + 1), ang)
    behind = ang < -100                                                  # (raised behind: the head goes behind the hero)
    if behind:
        im.paste(pick)
    im.paste(figure_armless(dip=dip), fx, fy)
    if not behind:
        im.paste(pick)
    arm(im, (fx + SHOULDER[0], fy + SHOULDER[1] + dip), (fx + hand[0], fy + hand[1]), body['u'], body['t'], flesh['s'], flesh['S'])
    return outline(im)


def hero_frames():
    return [hero_frame(h, a, d) for h, a, d in SWING]


def hero_left():
    """Where the hero's frame goes (x of its left) so that the pickaxe's point, at the hit, is in the face at HIT."""
    f = hero_frame(*SWING[3])
    row = HIT[1] + FOOT_ROW
    right = max(x for x in range(HW) if f.get(x, row)[3] or f.get(x, row - 1)[3] or f.get(x, row + 1)[3])
    return HIT[0] - right


# ------------------------------------------------------------------ the hit: dust, chips
FX_W, FX_H = 24, 22                      # a frame of what the hit sends off, its middle (the point) at FX_AT
FX_AT = (8, 11)
CHIP_C = (BASES['stone'][0], BASES['stone'][1], BASES['stone'][2], ORES['copper'][1], ORES['iron'][1])


def hit_frames(chips):
    """What a hit sends off, four frames (the first empty: the page shows it between hits): a puff of dust out of the
    face, back toward the hero, rising and thinning; with `chips` (step 2), chips of stone and ore flying off in arcs
    and a spark."""
    out = []
    for f in range(4):
        im = Img(FX_W, FX_H)
        cx, cy = FX_AT
        if f:
            k = f - 1
            for i, (dx, dy, r) in enumerate(((-2, 0, 1.6), (-4, -2, 1.4), (-1, -3, 1.2), (-5, 1, 1.1))[:2 + k]):
                rr = r + k * .7
                for x, y in ell(cx + dx - k * 1.5 + .5, cy + dy - k + .5, rr, rr * .85):
                    if k < 2 or (x + y) % 2:
                        a = (200, 150, 90)[k]
                        im.put(x, y, hx('#d8ccbc' if i % 2 == 0 else '#b8ac9c', a))
            if chips:
                for i, (vx, vy) in enumerate(((-2.2, -2.6), (-3.4, -1.2), (-1.2, -3.6), (-2.8, .4), (-.6, -2.2), (-4.0, -2.4))):
                    t = f * .9
                    x, y = cx + vx * t * 1.4, cy + vy * t * 1.4 + 1.1 * t * t
                    c = CHIP_C[i % len(CHIP_C)]
                    im.put(round(x), round(y), c)
                    if i % 3 == 0 and f < 3:
                        im.put(round(x) + 1, round(y), blend(c, '#000000', .3))
                if f == 1:                                               # a spark where the point bit
                    for dx, dy, c in ((0, 0, '#ffffff'), (1, -1, '#fff6c8'), (-1, 1, '#ffd24a'), (1, 1, '#ffd24a'), (-1, -1, '#fff6c8')):
                        im.put(cx + dx, cy + dy, c)
        out.append(im)
    return out


# ------------------------------------------------------------------ step 3: the geode
GEM_W, GEM_H = 14, 14                    # (its picture: 2 more each way, for the line round it)
GEM_AT = (28, -35)                       # where it hangs, sparkling, once out (its middle)


def geode():
    """The geode, broken open: its lower half a cup of rough grey stone (lit at its upper left, its broken rim a pale
    rind), violet crystals standing up out of it (minevein.py's points, the geode cutter's amethyst: lit on the left,
    white at the tips); outlined."""
    im = Img(GEM_W + 2, GEM_H + 2)
    cx = (GEM_W + 2) / 2
    base = 9
    for c, b_, top, w in ((cx - 3.2, base, 4.2, 1.6), (cx + 3.4, base, 3.6, 1.7), (cx + .1, base, 1.0, 2.3), (cx + 5.0, base, 6.2, 1.0)):
        minevein.shard(im, c, b_, top, w)
    cup = {(x, y) for x, y in ell(cx, base - .5, 6.3, 4.6) if y >= base - 1}
    shade(im, cup, '#7a7484', '#a49eb0', '#4a4556')
    for x, y in cup:
        if y == base - 1:
            im.put(x, y, '#e6e0ee' if 0 < x - min(xx for xx, _ in cup) < 12 else '#a49eb0')     # the rind along its rim
    for x, y in ((int(cx) - 3, base + 2), (int(cx) + 2, base + 3), (int(cx) + 4, base + 1)):
        if (x, y) in cup:
            im.put(x, y, '#5e5868')                                          # pits in it
    return outline(im, LINE)


POP_X0, POP_Y0, POP_W, POP_H = 14, -48, 32, 42           # the geode coming out: its frames' box
# where its middle is in each frame: out of the hole, up in an arc over the hero, down a little to where it hangs; then
# hanging there, bobbing (the last four, over and over)
POP = ((40, -15), (38, -23), (36, -30), (34, -35), (32, -39), (30, -41), (29, -41), (28, -39), (28, -36), (28, -35))
HANG = ((28, -35), (28, -36), (28, -36), (28, -35))


def pop_frames():
    """The geode popping out of the broken face and hanging over the hero, frames side by side: the pop (dust out of
    the hole, chips of stone flying, violet glints trailing it), then four of it hanging there, bobbing, a violet light
    round it (see-through: it glows in the mine's dark)."""
    gem = geode()
    out = []
    for f, at in enumerate(POP + HANG):
        im = Img(POP_W, POP_H)
        x, y = at[0] - POP_X0, at[1] - POP_Y0
        hang = f >= len(POP) - 1
        if hang:                                                         # its light: dithered rings, fainter going out
            for yy in range(POP_H):
                for xx in range(POP_W):
                    d = math.hypot(xx + .5 - x, (yy + .5 - y) * 1.1)
                    if 6.5 < d <= 8.5 and (xx + yy) % 2 == 0:
                        im.p[yy][xx] = hx('#b078ff', 70)
                    elif 8.5 < d <= 11.5 and xx % 2 == 0 and yy % 2 == 0:
                        im.p[yy][xx] = hx('#9a60f0', 42)
        if f < 4:                                                        # dust out of the hole
            hx_, hy = HIT[0] + 1 - POP_X0, HIT[1] - POP_Y0
            for i, (dx, dy, r) in enumerate(((-1, 0, 1.8), (-3, -2, 1.5), (0, -3, 1.3), (-4, 1, 1.2))[:1 + f]):
                rr = r + f * .6
                for px_, py_ in ell(hx_ + dx - f + .5, hy + dy - f * .7 + .5, rr, rr * .85):
                    if f < 2 or (px_ + py_) % 2:
                        im.put(px_, py_, hx('#d8ccbc' if i % 2 == 0 else '#b8ac9c', (210, 170, 120, 80)[f]))
            for i, (vx, vy) in enumerate(((-2.0, -2.4), (-3.0, -.8), (-.8, -3.2), (1.2, -2.2))):
                t = (f + 1) * .9
                px_, py_ = hx_ + vx * t * 1.3, hy + vy * t * 1.3 + 1.0 * t * t
                im.put(round(px_), round(py_), CHIP_C[i % len(CHIP_C)])
        if 0 < f < len(POP) - 1:                                         # glints trailing it
            px_, py_ = POP[f - 1]
            im.put(px_ - POP_X0 + 1, py_ - POP_Y0 + 1, '#e6d2ff')
            if f > 1:
                px_, py_ = POP[f - 2]
                im.put(px_ - POP_X0, py_ - POP_Y0 + 2, '#b08ae8')
        im.paste(gem, x - GEM_W // 2 - 1, y - GEM_H // 2 - 1)
        out.append(im)
    return out


SPARK_W = 21                             # the sparkle round it: frames side by side, the geode's middle in their middle


def sparkle_frames():
    """A star of light turning round the geode: four points at its corners in turn, each a cross that grows and goes."""
    looks = ({(0, 0): '#ffffff', (1, 0): '#e6d2ff', (-1, 0): '#e6d2ff', (0, 1): '#e6d2ff', (0, -1): '#e6d2ff',
              (2, 0): '#b08ae8', (-2, 0): '#b08ae8', (0, 2): '#b08ae8', (0, -2): '#b08ae8', (0, 3): '#8a62d0', (0, -3): '#8a62d0'},
             {(0, 0): '#ffffff', (1, 0): '#d8c0ff', (-1, 0): '#d8c0ff', (0, 1): '#d8c0ff', (0, -1): '#d8c0ff'},
             {(0, 0): '#f4e8ff'})
    spots = ((15, 4), (5, 3), (4, 15), (16, 14))
    out = []
    for f in range(8):
        im = Img(SPARK_W, SPARK_W)
        for i, (x, y) in enumerate(spots):
            k = (f - i * 2) % 8
            if k < 3:
                for (dx, dy), c in looks[k].items():
                    im.put(x + dx, y + dy, c)
        out.append(im)
    return out


# ------------------------------------------------------------------ the cart, the shaft, the lights
CART_W, CART_H = 30, 22


def cart():
    """The minecart from the side (mineart's, drawn bigger): a rusty iron tub, its rim lit, ribs and rivets, heaped with
    ore (stone with copper, iron and gold in it); its wheels spoked, on the near rail; outlined."""
    im = Img(CART_W, CART_H)
    body = poly([(2, 6), (28, 6), (26, 16), (4, 16)])
    paint(im, body, RUST)
    paint(im, {(x, y) for x, y in body if y >= 14}, RUST_D)
    paint(im, {(x, y) for x, y in body if y == 9}, blend(RUST, '#f0a070', .2))
    paint(im, rect(2, 6, 28, 7), STEEL_L)                                  # its iron rim
    paint(im, rect(3, 8, 27, 8), STEEL_D)
    for x in (9, 15, 21):                                                  # ribs, rivets on them
        for y in range(9, 15):
            im.put(x, y, RUST_D if y % 2 else '#a85e36')
    for x in (5, 25):
        paint(im, rect(x - 1, 9, x, 15), STEEL_D)
        im.put(x - 1, 9, STEEL)
    heap = ell(15, 6.5, 12.2, 4.8)
    heap = {(x, y) for x, y in heap if y <= 6}
    shade(im, heap, mine.ROCK if hasattr(mine, 'ROCK') else '#7b7488', '#a19bae', '#5a546a')
    for x, y, kind in ((7, 4, 'copper'), (12, 3, 'iron'), (17, 2, 'copper'), (21, 4, 'iron'), (24, 5, 'copper'), (14, 5, 'gold'),
                       (10, 5, 'iron')):
        L, M, Dk = ORES[kind]
        im.put(x, y, M)
        im.put(x - 1, y, L)
        im.put(x, y + 1, Dk) if (x, y + 1) in heap else None
    for x, y in ((5, 5), (19, 3), (23, 2), (9, 2)):
        im.put(x, y, '#5a546a')
    for cx in (8, 22):                                                     # wheels: a dark tyre, spokes, a hub
        wheel = ell(cx + .5, 18.5, 3.1, 3.1)
        paint(im, wheel, STEEL_D)
        for dx, dy in ((0, -2), (0, 2), (-2, 0), (2, 0)):
            im.put(cx + dx, 18 + dy, STEEL)
        im.put(cx, 18, STEEL_L)
        im.put(cx - 1, 17, STEEL)
    paint(im, rect(0, 10, 1, 11), STEEL_D)                                 # its coupling
    return outline(im)


SHAFT_W = SHAFT[1] - SHAFT[0] + 7        # the shaft's pictures: from x SHAFT[0] - 3
SHAFT_TOP_Y0, SHAFT_TOP_H = -16, 32      # its top: the ladder's head over the floor, the collar, the hole (to y 16)
SHAFT_TILE_H = 48                        # down from there: a tile that repeats (as the wall's rock does)


def _shaft_rows(im, y0, y1, oy):
    """The shaft's insides from row y0 to y1: its far wall (the mine's dark rock, darker deep), the ladder down it
    (two rails, a rung every 4), the rock's edge on each side (outlined, lit on the inside of its left)."""
    wall = wall_tile()
    x0, x1 = SHAFT
    l0, l1 = x0 + 3, x1 - 3                                                  # the ladder's rails
    for y in range(y0, y1):
        for x in range(x0 + 1, x1):
            c = blend(wall.get((x - x0 + 7) % TW, y % TW), '#0c0a12', .35)
            im.put(x - x0 + 3, y - oy, c)
        im.put(0 + 3, y - oy, RIM)
        im.put(x1 - x0 + 3, y - oy, RIM)
        im.put(-1 + 3, y - oy, BASES['stone'][1])                          # the rock's lip by the edge
        for x in (l0, l1):
            im.put(x - x0 + 3, y - oy, WOOD if x == l0 else WOOD_D)
            im.put(x - x0 + 2 if x == l0 else x - x0 + 4, y - oy, RIM)
        if y % 4 == 0:
            for x in range(l0 + 1, l1):
                im.put(x - x0 + 3, y - oy, WOOD_L)
            for x in range(l0 + 1, l1):
                im.put(x - x0 + 3, y + 1 - oy, RIM) if y + 1 < y1 else None


def shaft_top():
    """The way down: a hole in the floor framed in timber (a log each side on the floor, their sawn ends to us), the
    ladder's head standing up out of it, the shaft going down under the floor."""
    im = Img(SHAFT_W, SHAFT_TOP_H)
    oy = SHAFT_TOP_Y0
    x0, x1 = SHAFT
    _shaft_rows(im, BACK, SHAFT_TOP_Y0 + SHAFT_TOP_H, oy)
    # the hole's back: the far edge of the floor dark, the wall's foot
    for x in range(x0, x1 + 1):
        im.put(x - x0 + 3, BACK - oy, RIM)
    # the ladder's head over the floor: its rails and two rungs
    l0, l1 = x0 + 3, x1 - 3
    lad = Img(SHAFT_W, SHAFT_TOP_H)
    for y in range(-15, BACK + 1):
        lad.put(l0 - x0 + 3, y - oy, WOOD_L)
        lad.put(l1 - x0 + 3, y - oy, WOOD)
    for y in (-13, -9):
        for x in range(l0 + 1, l1):
            lad.put(x - x0 + 3, y - oy, WOOD_L)
            lad.put(x - x0 + 3, y + 1 - oy, WOOD_D)
    outline(lad, RIM)
    im.paste(lad)
    # the collar: a log each side of the hole, lying along the floor, their sawn ends toward us
    for lx in (x0 - 3, x1 - 1):
        paint(im, rect(lx - x0 + 3, BACK + 1 - oy, lx - x0 + 3 + 3, 0 - oy), WOOD)
        paint(im, rect(lx - x0 + 3, BACK + 1 - oy, lx - x0 + 3 + 3, BACK + 1 - oy), WOOD_L)
        end = ell(lx + 2 - x0 + 3, -1.5 - oy, 2.2, 2.0)
        paint(im, end, END)
        paint(im, {(x, y) for x, y in end if y == min(yy for _, yy in end)}, END_L)
        im.put(lx + 1 - x0 + 3, -2 - oy, END_D)
    return outline(im, RIM)


def shaft_tile():
    """The shaft on down from under its top, to the foot of the screen (it repeats down)."""
    y0 = SHAFT_TOP_Y0 + SHAFT_TOP_H
    im = Img(SHAFT_W, SHAFT_TILE_H)
    _shaft_rows(im, y0, y0 + SHAFT_TILE_H, y0)
    return im


LAMP_W, LAMP_H = 9, 18                   # the hanging lantern: its hook at the middle of its first row


def lantern():
    """The miner's lantern (minekit.lamp, the big one) on a short chain from a hook in the cap."""
    im = Img(LAMP_W, LAMP_H)
    cx = LAMP_W // 2
    im.put(cx, 0, STEEL_D)
    for y in range(1, 4):
        im.put(cx, y, STEEL if y % 2 else STEEL_D)
    minekit.lamp(im, cx, 4, big=True)
    return outline(im)


LAMP_GLASS = (LAMP_X, LAMP_HOOK + 11)    # the middle of its glass


TORCH_W, TORCH_H = 9, 16


def torch_frames():
    """A torch in an iron bracket on the post: its stick, a flame on it flickering (world.py's flame, four frames)."""
    out = []
    for h, lean, w in ((7.5, -.8, 2.6), (8.5, .4, 2.3), (7.0, 1.0, 2.7), (8.2, -.2, 2.4)):
        im = Img(TORCH_W, TORCH_H)
        paint(im, rect(4, 9, 4, 14), WOOD)                                   # the stick
        im.put(4, 9, WOOD_L)
        paint(im, rect(3, 8, 5, 9), '#3a2a24')                               # its pitch-soaked head
        paint(im, rect(5, 12, 7, 12), STEEL_D)                               # the bracket into the post
        im.put(3, 12, STEEL_D)
        for k, (c, kw, kh) in enumerate(((FIRE['r'], 1.0, 1.0), (FIRE['n'], .68, .74), (FIRE['y'], .4, .46), (FIRE['W'], .16, .2))):
            pts = poly([(4.5 - w * kw, 8.5), (4.5 - w * kw * .9, 8.5 - h * kh * .45), (4.5 + lean * kh, 8.5 - h * kh),
                        (4.5 + w * kw * .9, 8.5 - h * kh * .4), (4.5 + w * kw, 8.5)])
            paint(im, pts, c)
        out.append(outline(im))
    return out


TORCH_AT = (TORCH[0] - 4, TORCH[1] - 4)  # its picture's top left (the flame's middle at TORCH)


# ------------------------------------------------------------------ the dark and the light
DK_X0, DK_Y0, DK_W, DK_H = -208, -148, 416, 264         # the dark's picture (past it: the dark, as at its edges)
FAR_LAMP = (-139, LAMP_HOOK)                            # a lantern further back along the tunnel (the post at -146)
LIGHTS = (     # (x, y, all light within, none past, how far into the rock, how bright)
    (LAMP_GLASS[0], LAMP_GLASS[1], 18, 92, 13, 1.0),
    (TORCH[0], TORCH[1], 8, 50, 11, 1.0),
    (HIT[0] - 10, HIT[1] - 4, 14, 50, 40, 1.0),         # the hero's own light (js/ui/mine.js: the light is round the hero)
    (FAR_LAMP[0], FAR_LAMP[1] + 11, 6, 46, 10, .8),
)
LEVELS = 6


def is_open(x, y):
    """Whether (x, y) is open (the light goes on through it): the tunnel, its floor, the shaft."""
    return ceil_y(x - FACE_CUT) < y <= 0 and x < face_x(y) or SHAFT[0] < x < SHAFT[1] and y > 0


def rock_depth():
    """How far each pixel of the dark's picture is into the rock from what is open (0 where open): a chamfer distance."""
    big = 999
    d = [[0 if is_open(x + DK_X0, y + DK_Y0) else big for x in range(DK_W)] for y in range(DK_H)]
    for y in range(DK_H):
        for x in range(DK_W):
            if d[y][x]:
                for dx, dy, c in ((-1, 0, 3), (0, -1, 3), (-1, -1, 4), (1, -1, 4)):
                    if 0 <= x + dx < DK_W and 0 <= y + dy < DK_H:
                        d[y][x] = min(d[y][x], d[y + dy][x + dx] + c)
    for y in range(DK_H - 1, -1, -1):
        for x in range(DK_W - 1, -1, -1):
            if d[y][x]:
                for dx, dy, c in ((1, 0, 3), (0, 1, 3), (1, 1, 4), (-1, 1, 4)):
                    if 0 <= x + dx < DK_W and 0 <= y + dy < DK_H:
                        d[y][x] = min(d[y][x], d[y + dy][x + dx] + c)
    return [[v / 3 for v in row] for row in d]


def light_at(x, y, depth=0.0):
    """How much light falls at (x, y), 0..1: as the game's lamps (js/ui/mine.js light: all of it near, .55 a little past
    half way, none at the end), the brightest of them; in the rock, less the further in (`depth`)."""
    best = 0.0
    for lx, ly, r0, r1, into, k in LIGHTS:
        d = math.hypot(x + .5 - lx, (y + .5 - ly) * 1.08)
        t = max(0.0, (d - r0) / (r1 - r0))
        v = 0.0 if t >= 1 else 1 - .45 * t / .55 if t < .55 else .55 * (1 - (t - .55) / .45)
        best = max(best, v * k * max(0.0, 1 - depth / into) ** 1.2)
    return best


def dark():
    """The mine's dark over the scene: see-through where light falls, near black where none does, in steps (dithered
    where one gives way to the next, as the world's light rings are)."""
    im = Img(DK_W, DK_H)
    depth = rock_depth()
    for y in range(DK_H):
        for x in range(DK_W):
            v = light_at(x + DK_X0, y + DK_Y0, depth[y][x]) ** .8 * (LEVELS - 1)
            k = int(v)
            if v - k > (BAYER[y % 4][x % 4] + .5) / 16:
                k += 1
            a = round(DARK_A * 255 * (1 - k / (LEVELS - 1)))
            im.p[y][x] = DARK + (a,)
    return im


GLOW_W, GLOW_H = 60, 52                  # the lantern's warm light, round its glass at GLOW_AT
GLOW_AT = (30, 22)


def glow(r=(4, 8, 13, 19), a=(120, 70, 45, 26)):
    """A lamp's warm light over the dark: dithered rings round its glass, fainter going out."""
    im = Img(GLOW_W, GLOW_H)
    cx, cy = GLOW_AT
    for y in range(GLOW_H):
        for x in range(GLOW_W):
            d = math.hypot(x + .5 - cx, (y + .5 - cy) * 1.1)
            for i, rr in enumerate(r):
                if d <= rr and (i < 2 and (x + y) % 2 == 0 or i >= 2 and x % 2 == 0 and y % 2 == 0):
                    im.p[y][x] = hx('#ffd24a' if i == 0 else '#ffb84a', a[i])
                    break
    return im


TGLOW_W, TGLOW_H = 34, 34
TGLOW_AT = (17, 15)


def glow_torch():
    """The torch's warm light over the dark (smaller than the lantern's)."""
    im = Img(TGLOW_W, TGLOW_H)
    cx, cy = TGLOW_AT
    for y in range(TGLOW_H):
        for x in range(TGLOW_W):
            d = math.hypot(x + .5 - cx, (y + .5 - cy) * 1.1)
            if d <= 4 and (x + y) % 2 == 0:
                im.p[y][x] = hx('#ffb84a', 110)
            elif d <= 8 and (x + y) % 2 == 0:
                im.p[y][x] = hx('#ff9a3a', 60)
            elif d <= 13 and x % 2 == 0 and y % 2 == 0:
                im.p[y][x] = hx('#ff9a3a', 40)
    return im


MOTE_W, MOTE_H, MOTE_F = 96, 64, 8       # the dust in the lantern's light: frames one under another


def motes():
    """Dust drifting in the lantern's light: specks, warm and pale, sinking and wandering a pixel a frame, brighter
    near the lantern, gone where its light gives out."""
    im = Img(MOTE_W, MOTE_H * MOTE_F)
    cx, cy = MOTE_W // 2, 20
    specks = []
    for i in range(22):
        h = _hash(i, 5, 11)
        specks.append((_hash(i, 1, 3) % MOTE_W, _hash(i, 2, 7) % MOTE_H, (h % 3) - 1, 1 if h > 400 else 0, h))
    for f in range(MOTE_F):
        for x0, y0, vx, vy, h in specks:
            x = (x0 + vx * f + round(math.sin(f * .8 + h) * .8)) % MOTE_W
            y = (y0 + vy * f + (f // 2 if not vy else 0)) % MOTE_H
            d = math.hypot(x - cx, (y - cy) * 1.2)
            if d > 40:
                continue
            a = 230 if d < 14 else 160 if d < 26 else 90
            im.put(x, f * MOTE_H + y, hx('#fff0c8' if h % 2 else '#ffd9a0', a))
    return im


MOTE_AT = (LAMP_GLASS[0] - MOTE_W // 2, LAMP_GLASS[1] - 20)


# ------------------------------------------------------------------ the crystal veins
CRYSTALS = ((-44, 46, 0), (52, 66, 1), (-138, 60, 1), (128, 52, 0))


def crystal(v):
    """A violet crystal vein glowing in the rock (minevein.py's, as the mine's at night)."""
    return minevein.vein(v)


# ------------------------------------------------------------------ build and look
def pictures():
    vein_pic, spots = veins()
    return {
        'earth.png': earth_tile(),
        'earth-edge.png': band_edge('earth'),
        'stone.png': stone_tile(),
        'deep.png': deep_tile(),
        'deep-edge.png': band_edge('deep'),
        'fossil.png': fossil(),
        'tunnel.png': tunnel_tile(),
        'track.png': track_tile(),
        'stop.png': track_stop(),
        'face.png': face(),
        'veins.png': vein_pic,
        'glints.png': glints(spots),
        'cracks.png': strip([cracks(1), cracks(2)]),
        'shaft.png': shaft_top(),
        'shaft-down.png': shaft_tile(),
        'cart.png': cart(),
        'lantern.png': lantern(),
        'torch.png': strip(torch_frames()),
        'hero.png': strip(hero_frames() + [hero_frame(*REST)]),
        'dust.png': strip(hit_frames(False)),
        'chips.png': strip(hit_frames(True)),
        'geode.png': strip(pop_frames()),
        'sparkle.png': strip(sparkle_frames()),
        'crystal.png': strip([crystal(0), crystal(1)]),
        'dark.png': dark(),
        'glow.png': glow(),
        'glow-torch.png': glow_torch(),
        'motes.png': motes(),
    }


def build(root=ROOT):
    """Draws every picture of the scene into assets/loading/mine/."""
    out = os.path.join(root, 'assets', 'loading', 'mine')
    os.makedirs(out, exist_ok=True)
    pics = pictures()
    for name, im in pics.items():
        im.save(os.path.join(out, name))
    total = sum(os.path.getsize(os.path.join(out, n)) for n in pics)
    return f'loading/mine: {len(pics)} pictures, {total} bytes'


def onto(dst, src, ox=0, oy=0):
    """Paste with see-through pixels mixed in (as the page shows them)."""
    for y in range(src.h):
        for x in range(src.w):
            r, g, b, a = src.p[y][x]
            X, Y = ox + x, oy + y
            if not a or not (0 <= X < dst.w and 0 <= Y < dst.h):
                continue
            u = dst.p[Y][X]
            k = a / 255
            dst.p[Y][X] = tuple(round(u[i] + ((r, g, b)[i] - u[i]) * k) for i in range(3)) + (255,)
    return dst


def tiled(dst, tile, x0, y0, x1, y1, ax, ay):
    """A tile repeated over dst's box (x0..x1, y0..y1, in dst's pixels), lined up so that its corner is at (ax, ay)."""
    for y in range(max(0, y0), min(dst.h, y1)):
        for x in range(max(0, x0), min(dst.w, x1)):
            c = tile.p[(y - ay) % tile.h][(x - ax) % tile.w]
            if c[3]:
                onto(dst, Img(1, 1, c), x, y) if c[3] < 255 else dst.p[y].__setitem__(x, c)


def scene(w, h, fl, step=1, frame=3, dark_on=True):
    """The scene put together as the page shows it, w x h art pixels, the floor's line at row fl (to look at)."""
    pics = pictures()
    im = Img(w, h, '#000000')
    cx = w // 2
    X = lambda x: cx + x                                                   # noqa: E731
    Y = lambda y: fl + y                                                   # noqa: E731
    tiled(im, pics['stone.png'], 0, 0, w, h, X(0), Y(0))
    tiled(im, pics['earth.png'], 0, 0, w, Y(EARTH_Y - EDGE_H // 2), X(0), Y(EARTH_Y - EDGE_H // 2))  # (bottom-aligned)
    tiled(im, pics['earth-edge.png'], 0, Y(EARTH_Y - EDGE_H // 2), w, Y(EARTH_Y + EDGE_H // 2), X(0), Y(EARTH_Y - EDGE_H // 2))
    tiled(im, pics['deep.png'], 0, Y(DEEP_Y - EDGE_H // 2), w, h, X(0), Y(DEEP_Y - EDGE_H // 2))
    tiled(im, pics['deep-edge.png'], 0, Y(DEEP_Y - EDGE_H // 2), w, Y(DEEP_Y + EDGE_H // 2), X(0), Y(DEEP_Y - EDGE_H // 2))
    onto(im, pics['fossil.png'], X(FOSSIL[0]), Y(FOSSIL[1]))
    tiled(im, pics['tunnel.png'], 0, Y(T_TOP), X(FACE_CUT), Y(T_TOP + TT), X(FACE_CUT), Y(T_TOP))
    onto(im, pics['face.png'], X(FACE_X0), Y(FACE_Y0))
    onto(im, pics['veins.png'], X(VEIN_X0), Y(VEIN_Y0))
    if step >= 2:
        cr = pics['cracks.png']
        onto(im, crop(cr, (step - 2) * CRACK_W, 0, (step - 2) * CRACK_W + CRACK_W - 1, CRACK_H - 1), X(CRACK_X0), Y(CRACK_Y0))
    sh = pics['shaft-down.png']
    tiled(im, sh, X(SHAFT[0] - 3), Y(SHAFT_TOP_Y0 + SHAFT_TOP_H), X(SHAFT[0] - 3) + SHAFT_W, h, X(SHAFT[0] - 3), Y(SHAFT_TOP_Y0 + SHAFT_TOP_H))
    onto(im, pics['shaft.png'], X(SHAFT[0] - 3), Y(SHAFT_TOP_Y0))
    tiled(im, pics['track.png'], X(RAILS[0]), Y(BACK), X(RAILS[1]), Y(1), X(RAILS[0]), Y(BACK))
    onto(im, pics['stop.png'], X(RAILS[0] - 3), Y(-8))
    onto(im, pics['stop.png'], X(RAILS[1] - 2), Y(-8))
    onto(im, pics['cart.png'], X(CART_X), Y(-1 - CART_H + 1 - 1))
    onto(im, pics['lantern.png'], X(LAMP_X - LAMP_W // 2), Y(LAMP_HOOK))
    onto(im, pics['lantern.png'], X(FAR_LAMP[0] - LAMP_W // 2), Y(FAR_LAMP[1]))
    tf = pics['torch.png']
    onto(im, crop(tf, 0, 0, TORCH_W - 1, TORCH_H - 1), X(TORCH_AT[0]), Y(TORCH_AT[1]))
    hl = hero_left()
    hero = pics['hero.png']
    fi = frame if step < 3 else 5
    onto(im, crop(hero, fi * HW, 0, fi * HW + HW - 1, HH - 1), X(hl), Y(-FOOT_ROW))
    if dark_on:
        layer = Img(w, h, DARK + (round(DARK_A * 255),))
        dk = pics['dark.png']
        for y in range(dk.h):
            for x in range(dk.w):
                X_, Y_ = X(DK_X0) + x, Y(DK_Y0) + y
                if 0 <= X_ < w and 0 <= Y_ < h:
                    layer.p[Y_][X_] = dk.p[y][x]
        onto(im, layer)
        onto(im, pics['glow.png'], X(LAMP_GLASS[0] - GLOW_AT[0]), Y(LAMP_GLASS[1] - GLOW_AT[1]))
        tg = glow_torch()
        onto(im, tg, X(TORCH[0] - TGLOW_AT[0]), Y(TORCH[1] - TGLOW_AT[1]))
        onto(im, crop(tf, 0, 0, TORCH_W - 1, TORCH_H - 1), X(TORCH_AT[0]), Y(TORCH_AT[1]))
        cr = pics['crystal.png']
        for x, y, v in CRYSTALS:
            onto(im, crop(cr, v * 16, 0, v * 16 + 15, 13), X(x - 8), Y(y - 7))
        gl = pics['glints.png']
        onto(im, crop(gl, 0, 0, VEIN_W - 1, VEIN_H - 1), X(VEIN_X0), Y(VEIN_Y0))
        mo = pics['motes.png']
        onto(im, crop(mo, 0, 0, MOTE_W - 1, MOTE_H - 1), X(MOTE_AT[0]), Y(MOTE_AT[1]))
    if step == 3:
        gp = pics['geode.png']
        k = len(POP) + 1
        onto(im, crop(gp, k * POP_W, 0, k * POP_W + POP_W - 1, POP_H - 1), X(POP_X0), Y(POP_Y0))
        sp = pics['sparkle.png']
        onto(im, crop(sp, 0, 0, SPARK_W - 1, SPARK_W - 1), X(GEM_AT[0] - SPARK_W // 2), Y(GEM_AT[1] - SPARK_W // 2))
    return im, pics


def preview(out_dir):
    """Zoomed sheets of the props, and the scene put together (desktop, phone) without and with the dark."""
    os.makedirs(out_dir, exist_ok=True)
    pics = pictures()
    sheet(hero_frames() + [hero_frame(*REST)], 6, bg='#4a4458').save(os.path.join(out_dir, 'hero.png'), scale=8)
    sheet(pop_frames(), 7, bg='#4a4458').save(os.path.join(out_dir, 'pop.png'), scale=6)
    sheet([pics['cart.png'], pics['lantern.png'], geode(), pics['stop.png']] + torch_frames(), 8,
          bg='#4a4458').save(os.path.join(out_dir, 'props.png'), scale=8)
    sheet([pics['shaft.png'], pics['shaft-down.png'], pics['face.png']], 3, bg='#4a4458').save(os.path.join(out_dir, 'shaft-face.png'), scale=6)
    sheet([pics['tunnel.png'], pics['track.png']], 2, bg='#4a4458').save(os.path.join(out_dir, 'tunnel.png'), scale=6)
    sheet(hit_frames(False) + hit_frames(True), 4, bg='#4a4458').save(os.path.join(out_dir, 'hits.png'), scale=8)
    sheet([cracks(1), cracks(2)] + sparkle_frames()[:4], 6, bg='#4a4458').save(os.path.join(out_dir, 'cracks.png'), scale=8)
    for name, (w, h, fl) in {'desk': (320, 200, 120), 'phone': (130, 281, 163)}.items():
        for step in (1, 3):
            im, _ = scene(w, h, fl, step)
            im.save(os.path.join(out_dir, f'scene-{name}-{step}.png'), scale=3)
        im, _ = scene(w, h, fl, 2, dark_on=False)
        im.save(os.path.join(out_dir, f'scene-{name}-lit.png'), scale=3)
    crops = []
    for step, frame in ((1, 0), (1, 3), (2, 3), (3, 0)):
        im, _ = scene(320, 200, 120, step, frame)
        crops.append(crop(im, 160 - 80, 120 - 62, 160 + 76, 120 + 14))
    sheet(crops, 2, bg='#4a4458').save(os.path.join(out_dir, 'action.png'), scale=5)
    lit = [crop(scene(320, 200, 120, st, 3, dark_on=False)[0], 160 + 10, 120 - 56, 160 + 90, 120 + 8) for st in (2, 3)]
    sheet(lit, 2, bg='#4a4458').save(os.path.join(out_dir, 'face-lit.png'), scale=7)


if __name__ == '__main__':
    print(build())
    if '--preview' in sys.argv:
        preview(sys.argv[sys.argv.index('--preview') + 1])
