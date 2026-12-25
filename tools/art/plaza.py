"""The Plaza: a walled town square, the second place the player can walk around in.

Draws assets/plaza/*.png and writes js/data/plaza.js. It is built like the outpost (world.py) and with
its tools; the page shows it with the same code (js/ui/world.js). It is larger than a phone's screen:
the view follows the character there.

Everything follows the season (js/data/tuning.js, `season`). Normal: grass, green firs, a fountain in
the middle. Winter: snow on the ground, the roofs and the firs, a snowman, and in the fountain's place
a Christmas tree with presents, which is a place of its own (the advent calendar). Both are drawn
here every time; the game picks one.
"""
import json
import math
import os
import sys

from px import D, Img, blend, col, hx, lcg, load_png, sheet, text
from world import (CELL, GOLD, GOLD_D, GOLD_L, GRASS, GRASS_D, STEEL_D, STONE, STONE_D, STONE_DD, STONE_L, WATER, WATER_D,
                   WATER_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, canopy, cast, crop, darken, dither, edge, ell, fit, hero_sheet, lantern,
                   lawn, outline, over, paint, poly, rect, shade, shadow, strip)
from world import chest, lights, noise, path, stroke, wood_pic, WOOD_MIX
from world import OPEN_MIX as WOOD_OPEN_MIX
import winter
import xmas
import boardlights
import townlot

# The square as it was (400 x 360) sits in a wider picture: moved SX east, its paving grown out to both sides and DY
# further south (empty lots for houses to come), the wall and its gate moved down to the new edge, and round it all
# the grass and then the wood, its trees to walk round (as the outpost's: world.py).
SX, DY = 140, 72
OW = 400                               # (the old square's width: its rows of houses are set from it)
W, H = OW + 2 * SX, 360 + DY + 32      # 680 x 464
OX = SX + 40                           # the old square's left wall: its houses and things are set from here
VIEW = (124, 200)                      # what a screen shows of it at least: the scale is the outpost's
SPAWN = (OX + 160, 300 + DY)
# The square's things below the top row could be spread out over the grown paving: wider by KX round its middle,
# and taller by KY under the top row's foot. 0.47.44 spread them (1.2, 1.25) and they filled the whole paving; the
# owner asked for them back where they stood (2026-12-24), so the lots on both sides and toward the gate stay free
# for the buildings still to come.
KX, KY = 1, 1


def spread(x, y):
    return (round(OX + 160 + (x - OX - 160) * KX), round(y if y <= 100 else 100 + (y - 100) * KY))


def moved(at, foot):
    """A thing's canvas at, moved as its foot is spread."""
    fx, fy = spread(*foot)
    return (at[0] + fx - foot[0], at[1] + fy - foot[1])


MID = spread(OX + 160, 206)            # the middle of the square: the fountain's basin, or the foot of the tree
MID_R = (23, 10)                       # what it takes of the ground
SQUARE = (*spread(SX + 30, 99), *spread(SX + OW - 30, 318))                                   # the old square (its lamps and benches stand round it)
PAVE = (52, 60, W - 52, 318 + DY)                                            # the paving now: x0, y0, x1, y1
TOP = (SX + 20, SX + OW - 20)          # between these the top row stands on a strip of meadow (the paving starts at y 99)
PAVING = ((PAVE[0] + 8, PAVE[1]), (TOP[0], PAVE[1]), (TOP[0], 99), (TOP[1], 99), (TOP[1], PAVE[1]), (PAVE[2] - 8, PAVE[1]), (PAVE[2], PAVE[1] + 8),
          (PAVE[2], PAVE[3] - 8), (PAVE[2] - 8, PAVE[3]), (PAVE[0] + 8, PAVE[3]), (PAVE[0], PAVE[3] - 8), (PAVE[0], PAVE[1] + 8))
CORE = (PAVE[0], 34, PAVE[2], PAVE[3] + 8)   # every place is in here
OPEN = (30, 36, W - 30, H - 26, 26)    # the grass round the paving (walked on too): a box with round corners; past it the wood
WALL_Y = 322 + DY                      # the south wall's foot
GATE = (OX + 146, OX + 174)            # the gap in the south wall
MAT_AT = (OX + 148, 307 + DY)          # where the way out lies, in the gate

# under the left row's and the right row's last places (the Blacksmith, the Night market), in line with the rows above
# them (the owner, 2026-12-25: they stood a little out toward the side lots before): x of the middle, y of the base line
LOW_L, LOW_R = (SX + 56, 372), (SX + OW - 56, 372)
#        id        name            sprite      canvas at   stands at   faces    not built yet
PLACES = (
    # the Library and the Magic shop (a wizard's tower, magicshop.py): at the foot of the two side rows, down by the south
    # wall (the owner's pick, 2026-12-24: the top row's middle is the town's lot).
    ('library', 'Library', 'library', (LOW_L[0] - 27, LOW_L[1] - 52), (LOW_L[0], LOW_L[1] + 12), 'up', False),
    ('magic', 'Magic shop', 'magicshop', (LOW_R[0] - 31, LOW_R[1] - 87), (LOW_R[0] + 17, LOW_R[1] + 12), 'up', False),
    ('market', 'Market', 'stall', moved((OX + 68, 172), (OX + 90, 209)), moved((OX + 90, 222), (OX + 90, 209)), 'up', False),
    ('ranks', 'Leaderboards', 'board', moved((OX + 222, 170), (OX + 237, 210)), moved((OX + 237, 222), (OX + 237, 210)), 'up', False),
    # the way out: in the gap of the south wall, set in the paving like the Library's door mat; it opens the world map
    ('map', 'Way out', 'exitmat', MAT_AT, (OX + 160, 314 + DY), 'down', False),
)
TO = {'library': 'library', 'casino': 'casino', 'clothes': 'clothes', 'petshop': 'petshop', 'smithy': 'smithy', 'jeweler': 'jeweler', 'magic': 'magicroom', 'museum': 'museum'}   # a place that leads to another place to walk around in (js/data/library.js)
UNDER = {'map'}                        # a place that lies on the ground: walkers are drawn over it
ADVENT = ('advent', 'Advent', 'tree', (MID[0] - 23, MID[1] - 62), (MID[0], MID[1] + 22), 'up', False)
# In winter, the big present at the tree's right foot, in front of it (the owner's ask, 2026-12-25: it opens on Christmas
# Day only, js/game/present.js): where the box's foot stands (the middle of its bottom), and where one stands to open it
PRESENT_FOOT, PRESENT_SPOT = (MID[0] + 14, MID[1] + 13), (MID[0] + 16, MID[1] + 24)
# In winter the top row's right house is the event's shop (HOUSES[1]): the same house, a sign and lights on it.
EVENT = ('event', 'Event Shop', 'eventshop', (OX + 224, 42), (OX + 247, 110), 'up', False)
# The chest, as in the outpost, in both seasons: on the square by the bottom left lamp.
CHEST = ('chest', 'Chest', 'chest', moved((OX + 78, 282), (OX + 92, 305)), moved((OX + 92, 314), (OX + 92, 305)), 'up', False)
# (The post box that stood by the bottom right lamp, the chest's twin, is gone: players trade live now, a right click
# on another player: js/ui/livetrade.js.)
# The houses: canvas at, mirrored. Two at the ends of the top row, then a row down each side, at the paving's edge.
HOUSES = ((OX + 50, 42, False), (OX + 224, 42, True),
          *((*moved((x, y), (x + 23, y + 55)), m) for x, y, m in ((SX + 33, 104, False), (SX + 27, 168, True), (SX + 33, 232, False),
                                                              (SX + OW - 79, 104, True), (SX + OW - 73, 168, False), (SX + OW - 79, 232, True))))
# The shops to come, in the houses' places (by the house's number). Each has two pictures in tools/art/shops
# (drawn by hand, with a '-snow' twin): '<id>.png', the shop, and '<id>-cover.png', the building site it hid behind
# till 0.47.8 (not used now: every shop shows itself, open or not). One that is not in OPENED opens nothing yet (`soon`).
# HOUSES[1] stays a house: in winter it is the Event Shop.
SITES = {0: 'museum', 2: 'casino', 3: 'petshop', 4: 'smithy', 5: 'jeweler', 6: 'clothes', 7: 'nightshop'}
SHOP_NAMES = {'museum': 'Museum', 'casino': 'Casino', 'petshop': 'Pet shop', 'smithy': 'Blacksmith', 'jeweler': 'Jeweler',
              'clothes': 'Clothes shop', 'nightshop': 'Night market'}
OPENED = {'casino', 'nightshop', 'clothes', 'petshop', 'smithy', 'jeweler', 'museum'}
# a shop used from its door rather than its middle: the night market's is on its right, and the Magic shop's spire
# stands under its middle since the tower is in line with the row (the owner, 2026-12-25)
DOOR_DX = {'nightshop': 13}
# a shop with another picture for the night (js/game/night.js): <id>-open[-snow].png in shops/, as `night` in its place
AT_NIGHT = {'nightshop'}
SHOPS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shops')


def site_picture(sid, snow=False):
    tag = '-snow' if snow else ''
    return load_png(os.path.join(SHOPS_DIR, f'{sid}{tag}.png'))


def slot_box(i):
    """Where house i's picture stands, (x, y, w, h), and its base: a shop stands on the house's middle and its line."""
    x, y, _ = HOUSES[i]
    cx, base = x + 23, y + 55                               # (a house's picture, its margin cut, is 44x56 from x + 1)
    if i not in SITES:
        return (x + 1, y, 44, 56), base
    pic = site_picture(SITES[i])
    return (cx - pic.w // 2, base - pic.h + 1, pic.w, pic.h), base
BENCHES = tuple(moved((OX + x, y), (OX + x + 9, y + 9)) for x, y in ((98, 150), (204, 150), (98, 262), (204, 262)))
# four street lamps, where their posts meet the ground: beside each bench, on its outer side (two at the top,
# two at the bottom)
LAMPS = tuple(spread(OX + x, y + 9) for x in (92, 228) for y in (150, 262))
# and on the grown paving, light all over at night: in the side lots on the same two lines, at the paving's outer
# edge (the lots themselves left free for buildings to come), and a pair at the gate, either side of the way in
LAMPS += tuple((x, y) for x in (PAVE[0] + 10, PAVE[2] - 10) for y in (LAMPS[0][1], LAMPS[1][1])) + ((MID[0] - 44, PAVE[3] - 8), (MID[0] + 44, PAVE[3] - 8))
LAMP_FOOT = (8, 43)                     # in its picture (17 x 45: street_lamp)
# Christmas lights under the eaves in winter (tools/art/xmas.py): x0, x1, y in each house's picture
XMAS = {'library': [(2, 49, 14)], 'magic': [(2, 39, 43), (38, 54, 63)]}
XMAS_CASINO = [(3, 47, 30)]
# the town's lot (tools/art/townlot.py, js/game/town.js): the top row's middle, both the plots the Library and the Magic
# shop had (the owner's pick, 2026-12-24), its foot on the row's; used from in front of its give board (at its front left).
# (The row's feet cover it.)
TOWN_AT = (OX + 101, 97 - 95)
TOWN_SPOT = (TOWN_AT[0] + 12, 110)
SNOWMAN = moved((OX + 241, 136), (OX + 247, 155))              # (right of the top right street lamp)
# What may not be stepped on, as boxes (x0, y0, x1, y1) on the ground.
FEET = {
    'row': (OX + 54, 84, OX + 268, 100),
    'stall': (*spread(OX + 70, 196), *spread(OX + 110, 209)), 'board': (*spread(OX + 225, 204), *spread(OX + 249, 210)),
    'snowman': (SNOWMAN[0], SNOWMAN[1] + 12, SNOWMAN[0] + 13, SNOWMAN[1] + 19),
    'chest': (*spread(OX + 79, 299), *spread(OX + 104, 306)),
    'library': (LOW_L[0] - 24, LOW_L[1] - 9, LOW_L[0] + 22, LOW_L[1] + 1),
    'magic': (LOW_R[0] - 29, LOW_R[1] - 9, LOW_R[0] + 29, LOW_R[1] + 1),
    # the town's lot: nobody walks behind it nor on its plot, where the building would be drawn over them (the second
    # hunt, 2026-12-25)
    'town': (TOWN_AT[0] + 2, TOWN_AT[1] + 34, TOWN_AT[0] + townlot.W - 3, TOWN_AT[1] + townlot.H - 1),
}
for _i, (_x, _y) in enumerate(BENCHES):
    FEET[f'bench-{_i}'] = (_x + 1, _y + 4, _x + 16, _y + 9)
for _i, (_x, _y) in enumerate(LAMPS):
    FEET[f'lamp-{_i}'] = (_x - 3, _y - 3, _x + 3, _y)
# firs to be shaken: where the trunk meets the ground, how tall, the seed they are drawn from. Below the side rows
# (never on a house: check_firs), the right side the left one mirrored, and a clump in the top right corner.
_LEFT_FIRS = [(30, 319, 29), (58, 328, 34), (86, 328, 32)]
# (the six by the wall stand outside it now, on the grass in front of it; they keep their seeds)
SIDE_FIRS = tuple((SX + x, y + DY + 26, tall, 500 + x + y) for x, y, tall in _LEFT_FIRS + [(OW - x, y, tall) for x, y, tall in _LEFT_FIRS]) + \
    tuple((SX + x, y, tall, 500 + x) for x, y, tall in ((334, 80, 35), (356, 86, 31), (319, 94, 25), (368, 97, 23)))
# firs in round stone planters on the paving, beside the side rows (shaken too): where the planter's foot is
PLANTERS = tuple(spread(SX + x, y) for x, y in ((97, 162), (97, 274), (303, 162), (303, 274)))
TUFT = (SX + 340, 91)                                # a low bush at the clump's feet
BACK_FIRS = tuple((SX + x, 60 + (i * 5) % 9, 30 + (i * 3) % 8) for i, x in enumerate(range(30, OW - 26, 15)))
SNOW, SNOW_L, SNOW_D = '#e4ecf6', '#ffffff', '#b9c8dc'


# --------------------------------------------------------------- the ground
def cobbles(img, pts, warm=0.0, grassy=True):
    """Paving: rows of stones, every other row shifted, a few of them lighter or darker."""
    base = blend(col('#b7b0a2'), col('#d8c9a8'), warm)
    for x, y in pts:
        row = y // 4
        sx = (x + (row % 2) * 3) // 6
        if y % 4 == 3 or (x + (row % 2) * 3) % 6 == 5:
            c = blend(base, col('#5d5768'), .42)
        else:
            tone = ((sx * 73856093) ^ (row * 19349663)) % 9
            c = blend(base, col('#ffffff'), .16) if tone == 0 else blend(base, col('#5d5768'), .14) if tone in (1, 2) else base
            if y % 4 == 0 and tone != 0:
                c = blend(c, col('#ffffff'), .1)
        img.put(x, y, c)
    if grassy:
        paint(img, edge(pts, 0, 1) | edge(pts, 1, 0), blend(base, col('#3d384c'), .6))


def snowfield(img, pts, seed=7):
    """Snow lying deep: nearly one colour, with soft hollows and a few glints."""
    paint(img, pts, SNOW)
    rnd = lcg(seed)
    xs, ys = [x for x, _ in pts], [y for _, y in pts]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    for _ in range(46):
        cx, cy = x0 + next(rnd) * (x1 - x0), y0 + next(rnd) * (y1 - y0)
        blob = ell(cx, cy, 8 + next(rnd) * 12, 2.5 + next(rnd) * 4) & pts
        paint(img, blob, SNOW_L if next(rnd) < .6 else blend(col(SNOW), col(SNOW_D), .45))
    for _ in range(150):
        x, y = int(x0 + next(rnd) * (x1 - x0)), int(y0 + next(rnd) * (y1 - y0))
        if (x, y) in pts:
            img.put(x, y, SNOW_L if next(rnd) < .7 else SNOW_D)


def forest_tile(snow):
    """What lies round the Plaza and fills the page beyond it: tree tops, white in winter."""
    tile = canopy()
    if not snow:
        return tile
    swap = {col('#357c40'): col('#f6f9fd'), col('#2a6a3a'): col('#d3deec'), col('#215433'): col('#7f9ab0'), col('#17402a'): col('#2c4a52'), col('#143623'): col('#1f3640')}
    for y in range(tile.h):
        tile.p[y] = [swap.get(c, c) for c in tile.p[y]]
    return tile


def wall(g, snow):
    """A low stone wall along the square's south side, with a gate in it. (The sides are open: the meadow
    round the square and its houses can be walked to.)"""
    x0, y1 = PAVE[0] - 4, WALL_Y
    x1 = PAVE[2] + 3
    top = SNOW_L if snow else STONE_L
    for x in (x0, x1 - 4):                                                       # a post at each end
        shade(g, rect(x, y1 - 7, x + 4, y1 + 1), STONE, STONE_L, STONE_D)
        paint(g, rect(x - 1, y1 - 9, x + 5, y1 - 8), top)
    for x in range(x0, x1 + 1):                                                  # the south wall, seen from the front
        if GATE[0] <= x <= GATE[1]:
            continue
        g.put(x, y1 - 5, top)
        g.put(x, y1 - 4, top)
        for y in range(y1 - 3, y1 + 2):
            g.put(x, y, STONE_D if (x + (y % 2) * 4) % 8 == 0 or y == y1 + 1 else STONE)
        g.put(x, y1 + 2, STONE_DD)
    for x in (GATE[0] - 5, GATE[1] + 1):                                         # the gate's two posts
        shade(g, rect(x, y1 - 9, x + 4, y1 + 1), STONE, STONE_L, STONE_D)
        paint(g, rect(x - 1, y1 - 11, x + 5, y1 - 10), top)
        paint(g, rect(x - 1, y1 + 2, x + 5, y1 + 2), STONE_DD)


def depth(x, y):
    """How far a point is into the wood, past the grass's edge (0 or less: on the grass). The edge wanders."""
    x0, y0, x1, y1, r = OPEN
    dx = max(x0 + r - x, 0, x - (x1 - r))
    dy = max(y0 + r - y, 0, y - (y1 - r))
    return math.hypot(dx, dy) - r + (noise(x, y, 41, 5) - .5) * 22


WAY_X = OX + 160                       # the way out: through the gate, down through the grass and the wood to the foot
STRIP = rect(TOP[0] + 6, 0, TOP[1] - 6, 103)  # behind the top row: nobody goes there


def _wood():
    """The wood round the Plaza and a few things on its grass: [(name, (x, y) its foot, painted)]: `painted` ones stand
    behind the top row and go on the ground; every other one is a prop, drawn with the players by its foot."""
    rnd = lcg(919)

    def pick(weights):
        r, acc = next(rnd) * sum(w for _, w in weights), 0
        for name, w in weights:
            acc += w
            if r < acc:
                return name
        return weights[-1][0]

    pave = poly(PAVING) | rect(PAVE[0] - 4, PAVE[3], PAVE[2] + 4, WALL_Y + 3)
    boxes = [(x - 6, y - 4, x + 50, y + 60) for x, y, _ in HOUSES] + [(MID[0] - 30, MID[1] - 30, MID[0] + 30, MID[1] + 20)]
    stood = [(x, y, 14, tall, 6) for x, y, tall, _ in SIDE_FIRS] + [(x, y, 14, tall, 6) for x, y, tall in BACK_FIRS]
    spots = [sp for _, _, _, _, sp, _, _ in PLACES] + [SPAWN]
    out = []

    def trunk(name, h):
        return 0 if name.startswith(('bush', 'stump', 'log')) or name == 'rock' else max(8, int(h * .32))

    def fits(x, y, w, h, t):
        for sx, sy in spots:
            if abs(sx - x) < w / 2 + 4 and y - h < sy - 6 < y:
                return False
        for ox, oy, ow, oh, ot in stood:
            dx = abs(x - ox)
            if math.hypot(dx, (y - oy) * 1.4) < 10:
                return False
            if dx >= (w + ow) / 2 * .8:
                continue
            (fy, _, ft), (by, bw, bh) = ((y, h, t), (oy, ow, oh)) if y >= oy else ((oy, oh, ot), (y, w, h))
            if ft and dx < bw * .45 and fy - ft < by - bh * .22:
                return False
        return True

    for gy in range(2, H + 30, 11):
        for gx in range(-4 + (gy // 11 % 2) * 7, W + 8, 15):
            x, y = gx + int(next(rnd) * 11) - 5, gy + int(next(rnd) * 7) - 3
            if not (0 <= x < W and 0 <= y < H):
                continue
            behind = TOP[0] + 6 <= x <= TOP[1] - 6 and y < 104
            if behind and y > 46:                                          # (the back firs' row and the houses)
                continue
            if not behind and any((x + dx, y + dy) in pave for dx, dy in ((0, 0), (-12, 0), (12, 0), (0, -8), (0, 9), (-9, 6), (9, 6), (-9, -6), (9, -6))):
                continue
            if any(x0 <= x <= x1 and y0 <= y <= y1 for x0, y0, x1, y1 in boxes):
                continue
            if abs(x - WAY_X) < (18 if depth(x, y) > 0 else 13) and y > WALL_Y:   # (the way out goes between them)
                continue
            d, clump = depth(x, y), noise(x, y, 46, 7)
            if behind:
                name = pick(WOOD_MIX)
            elif d <= 0:
                if next(rnd) > .06 + .16 * clump:                           # the grass: a few things, to walk among
                    continue
                name = pick(WOOD_OPEN_MIX)
            elif d <= 15:
                if next(rnd) < .04:
                    continue
                name = pick(WOOD_MIX)
            else:
                if next(rnd) > .15 + .5 * clump ** 1.5:
                    continue
                name = pick(WOOD_MIX)
            im = wood_pic(name, False)
            t = trunk(name, im.h)
            if y > WALL_Y and y - max(t, 6) < WALL_Y + 8:                  # (south of the wall: no trunk up against it)
                continue
            if t and y > WALL_Y and y - im.h < WALL_Y - 10:                   # (nor a crown over it, onto the paving)
                continue
            if not fits(x, y, im.w, im.h, t):
                continue
            stood.append((x, y, im.w, im.h, t))
            out.append((name, (x, y), behind))
    return out


_WOODS = []


def woods():
    """The wood (`_wood`), made once: not on loading this file (forest.py, which draws its trees, loads this one)."""
    if not _WOODS:
        _WOODS.extend(_wood())
    return _WOODS


def wood_solid():
    """The feet of the wood's props, where nobody can stand."""
    solid = set()
    for name, (x, y), _ in woods():
        half = 6 if 'oak' in name or name.startswith('bush') else 2 if name == 'rock' else 5 if name.startswith('stump') else 4
        if name.startswith('log'):
            half = wood_pic(name, False).w // 2 - 2
        solid |= rect(x - half, y - 3, x + half, y + 1)
    return solid


def dress(g, snow, free):
    """Small things on the grass, in clusters: flowers, tufts, toadstools, pebbles, leaves; in winter dry grass, twigs."""
    rnd = lcg(4243)
    flowers = (('#fff4d6', '#ffd24a'), ('#ff9ac0', '#fff4d6'), ('#cfe6ff', '#fff4d6'), ('#ffd24a', '#e8913a'), ('#c89bff', '#fff4d6'))
    for _ in range(700):
        cx, cy = next(rnd) * W, next(rnd) * H
        if (int(cx), int(cy)) not in free or next(rnd) > .25 + .75 * noise(cx, cy, 30, 12):
            continue
        kind = next(rnd)
        for _ in range(4 + int(next(rnd) * 8)):
            x, y = int(cx + next(rnd) * 14 - 7), int(cy + next(rnd) * 8 - 4)
            if (x, y) not in free or (x, y - 2) not in free:
                continue
            if snow:
                if kind < .55:
                    g.put(x, y, '#9c7d48'); g.put(x, y - 1, '#c8a86a')
                elif kind < .8:
                    g.put(x, y, '#5a3820'); g.put(x + 1, y, '#5a3820')
                else:
                    g.put(x, y, '#7d8597'); g.put(x, y - 1, '#ffffff')
            elif kind < .4:
                a, b = flowers[int(cx) % len(flowers)]
                g.put(x, y + 1, LEAF_D); g.put(x, y, a if next(rnd) < .7 else b)
            elif kind < .62:
                for dx, dy in ((0, 0), (0, -1), (-1, -1), (1, -1), (0, -2)):
                    g.put(x + dx, y + dy, '#2c6b38' if dy > -2 else '#3f8f42')
            elif kind < .72:
                g.put(x, y, '#fff1c8'); g.put(x - 1, y - 1, '#d8402c'); g.put(x, y - 1, '#d8402c'); g.put(x + 1, y - 1, '#d8402c'); g.put(x - 1, y - 1, '#ffffff')
            elif kind < .86:
                g.put(x, y, '#9aa3b5'); g.put(x + 1, y, '#6b7385'); g.put(x, y - 1, '#c3cad8')
            else:
                g.put(x, y, ('#d89a3c', '#b8622c', '#e8c25a')[int(next(rnd) * 3)])


LEAF_D = '#2c6b38'


def land(snow):
    """The ground and the layer that goes over the walkers, in one season."""
    g = Img(W, H)
    tile = forest_tile(snow)
    front = Img(W, H)
    grass = set()
    for y in range(H):
        for x in range(W):
            d = depth(x, y)
            h = ((x * 73856093) ^ (y * 19349663)) & 1023
            if d <= 4:
                grass.add((x, y))
            elif snow:                                                     # the wood's floor: snow in the trees' shade
                g.p[y][x] = blend(col('#c9d3e2' if h < 150 else '#f2f6fb' if h > 1000 else '#dde5ef'), col('#8fa0b8'), min(.45, (d - 4) / 40))
            else:                                                          # moss, darker the deeper in
                g.p[y][x] = blend(blend(col(GRASS), col('#123a2a'), .32), col('#244a2c' if h < 170 else '#3c7040' if h > 985 else '#2f5e36'), min(1, (d - 4) / 14))
    if snow:
        snowfield(g, grass)
    else:
        lawn(g, grass, 23)
    near = {(x, y) for x, y in grass if depth(x, y) > -16}
    for x, y in near:                                                      # (darker towards the wood)
        g.p[y][x] = blend(g.p[y][x], col('#2c4a52' if snow else '#123a2a'), min(.3, max(0, (depth(x, y) + 16) / 20 * .3)))
    square = poly(PAVING)
    cobbles(g, square)
    ring = ell(MID[0], MID[1], 44, 25)                                           # round the middle, two paler rings
    cobbles(g, ring - ell(MID[0], MID[1], 37, 20), .75, grassy=False)
    cobbles(g, ell(MID[0], MID[1], 30, 15), .4, grassy=False)
    for cx in (OX + 127, OX + 204):                                                        # a paler band from each door down the square
        cobbles(g, rect(cx - 5, 102, cx + 5, 104), .5, grassy=False)
    way = rect(GATE[0], PAVE[3], GATE[1], WALL_Y + 14)                           # the way out, south
    cobbles(g, way, .35)
    trail = stroke([(WAY_X, WALL_Y + 12), (WAY_X - 2, WALL_Y + 36), (WAY_X + 1, H - 9)], 5.5) - way
    if snow:                                                                     # (in winter: trodden snow)
        for x, y in trail:
            h = ((x * 73856093) ^ (y * 19349663)) & 1023
            g.put(x, y, '#b9c4d6' if h < 160 else '#e6ecf5' if h > 960 else '#cdd6e4')
    else:
        path(g, trail, 9)
    rnd = lcg(515)                                                               # weeds between the new stones
    for _ in range(260):
        x, y = int(next(rnd) * W), int(next(rnd) * H)
        if (x, y) in square and not SQUARE[0] - 6 <= x <= SQUARE[2] + 6 and (x, y - 1) in square:
            for dx, dy in ((0, 0), (-1, -1), (1, -1), (0, -1)):
                g.put(x + dx, y + dy, ('#c9d3e2', '#f2f6fb') [dy] if snow else ('#3f8f42', '#5fb04e')[dy])
    if snow:                                                                     # snow blown onto the stones, thickest by the walls
        rnd = lcg(404)
        for x, y in sorted(square | way):
            d = min(x - PAVE[0], PAVE[2] - x, y - PAVE[1] if not TOP[0] <= x <= TOP[1] else y - 99, PAVE[3] - y) if (x, y) in square else 3
            if next(rnd) < (.5 if d < 2 else .2 if d < 5 else .03):
                g.put(x, y, SNOW if d < 5 else SNOW_L)
    free = {(x, y) for x, y in grass if (x, y) not in square and (x, y) not in trail and (x, y) not in way and depth(x, y) <= -2}
    dress(g, snow, free)
    wall(g, snow)
    for x, y, tall in BACK_FIRS:                                                 # (the firs behind the top row are props: scene)
        cast(g, x + 2, y - 1, 7, 2.5, .22)
    for name, (x, y), _ in woods():                                              # the wood's shade
        if depth(x, y) < 8:
            r = wood_pic(name, False).w * .38
            cast(g, x + 2, y, r, r * .32, .25)
    for x, y, tall, _ in SIDE_FIRS:                                              # (the firs themselves are props: scene)
        cast(g, x + 2, y - 1, 9 if tall > 28 else 7, 3, .22)
    cast(g, *spread(OX + 90, 208), 22, 5)
    cast(g, *spread(OX + 237, 210), 14, 3.5)
    for i in range(2, len(HOUSES)):                                              # the side houses' shade on the stones
        (x, _, w, _), base = slot_box(i)
        darken(g, rect(x + 5, base, x + w - 1, base + 3), .22)
    for (cx, base), half in ((LOW_L, 24), (LOW_R, 29)):                           # and the Library's and the tower's
        darken(g, rect(cx - half + 4, base + 1, cx + half, base + 4), .22)
    for x, y in LAMPS:
        cast(g, x, y, 6, 2)
    for x, y in BENCHES:
        cast(g, x + 9, y + 9, 9, 2.5)
    cast(g, MID[0] + 2, MID[1] + 3, MID_R[0] + 3, MID_R[1] + 1)
    for x in range(W):                                                           # the rim: the page's tile goes on from it
        for y in (0, H - 1):
            g.p[y][x] = tile.p[y % 32][x % 32]
    for y in range(H):
        for x in (0, W - 1):
            g.p[y][x] = tile.p[y % 32][x % 32]
    return g, front, tile


# ------------------------------------------------------------------- houses
def tiles(im, pts, top, c, light, dark, edge_c, lit_to=14, snow=False):
    for x, y in pts:
        if snow and y - top < 7 + ((x * 5) % 7 > 3) + ((x * 3) % 11 > 7) * 2:      # snow lies on the upper part, with a ragged hem
            im.put(x, y, SNOW_L if (x + y) % 5 else SNOW)
            if (x, y + 1) in pts and not (y + 1 - top < 7 + ((x * 5) % 7 > 3) + ((x * 3) % 11 > 7) * 2):
                im.put(x, y, SNOW_D)
            continue
        row, dy = (y - top) // 4, (y - top) % 4
        t = light if dy == 0 else dark if dy == 3 else c
        if dy and (x + (row % 2) * 3) % 6 == 0:
            t = dark
        if t == c and (x + y) % 2 == 0 and x < lit_to:
            t = light
        im.put(x, y, t)
    low = max(y for _, y in pts)
    paint(im, {(x, y) for x, y in pts if y >= low - 1}, edge_c)


def foundation(im, x0, x1, y):
    paint(im, rect(x0, y, x1, y + 4), STONE)
    paint(im, rect(x0, y, x1, y), STONE_L)
    paint(im, rect(x0, y + 4, x1, y + 4), STONE_D)
    for x in range(x0, x1 + 1):
        if x % 7 == 3:
            paint(im, {(x, y + 1), (x, y + 2)}, STONE_D)
        if x % 7 == 0:
            im.put(x, y + 3, STONE_D)


def signboard(im, x0, y0, word, wide=None):
    wide = wide or 4 * len(word) + 2
    paint(im, rect(x0, y0, x0 + wide + 1, y0 + 8), WOOD_DD)
    paint(im, rect(x0 + 1, y0 + 1, x0 + wide, y0 + 7), '#f6e2ae')
    paint(im, rect(x0 + 1, y0 + 7, x0 + wide, y0 + 7), '#dcc084')
    text(im, x0 + 2, y0 + 2, word, '#3a2416')


def library(snow=False):
    """Stone walls, a slate roof, a double door under a round arch and two windows full of books."""
    im = Img(54, 60)
    WL, WL_D, WL_L = '#cdc6d6', '#a59eb2', '#e4def0'
    paint(im, rect(5, 29, 48, 54), WL)
    for y in range(33, 51, 5):                                              # courses of stone
        for x in range(6, 48):
            if (x + (y // 5) * 4) % 9 == 0:
                paint(im, rect(x, y - 3, x, y), WL_D)
            im.put(x, y + 1, WL_D) if (x * 3 + y) % 4 else None
    paint(im, rect(5, 29, 48, 31), WL_D)
    dither(im, rect(5, 32, 48, 32), WL_D)
    for x in (5, 47):                                                        # corner stones
        paint(im, rect(x, 29, x + 1, 54), STONE_D)
        paint(im, rect(x, 32, x, 54), STONE_L)
    foundation(im, 4, 49, 51)
    # the door: two leaves under an arch
    arch = (ell(27, 41, 8, 6) | rect(19, 41, 34, 54))
    paint(im, arch, STONE_DD)
    leaf = (ell(27, 42, 6.6, 5) | rect(21, 42, 32, 54))
    paint(im, leaf, '#7a4a2c')
    paint(im, {(x, y) for x, y in leaf if x in (21, 22)}, WOOD_L)
    paint(im, {(x, y) for x, y in leaf if x in (26, 27)}, WOOD_DD)
    paint(im, {(x, y) for x, y in leaf if x in (24, 30) and y > 43}, WOOD_D)
    paint(im, {(25, 48), (28, 48)}, GOLD_L)
    paint(im, rect(17, 55, 36, 55), STONE_L)                                 # doorstep
    paint(im, rect(17, 56, 36, 56), STONE)
    # two windows, each a shelf of books
    for x0 in (8, 38):
        paint(im, rect(x0 - 1, 36, x0 + 8, 49), STONE_DD)
        paint(im, rect(x0, 37, x0 + 7, 48), '#3a2c3c')
        books = ('#c8382a', '#ffd24a', '#3f9cc0', '#7fd85a', '#d06aff', '#f0704a', '#e6ecf8', '#2f8a8a')
        for row, y0 in enumerate((37, 41, 45)):
            for i in range(8):
                c = books[(i * 3 + row * 5 + x0) % len(books)]
                paint(im, rect(x0 + i, y0 + (1 if (i + row) % 3 == 0 else 0), x0 + i, y0 + 2), c)
            paint(im, rect(x0, y0 + 3, x0 + 7, y0 + 3), WOOD)
        paint(im, rect(x0 - 2, 50, x0 + 9, 50), WL_L)                        # the sill
    # roof
    roof = poly([(1.5, 30), (52.5, 30), (47.5, 8), (6.5, 8)])
    tiles(im, roof, 8, '#4a6fa5', '#7399cc', '#34507c', '#22385a', 18, snow)
    paint(im, rect(6, 6, 47, 6), SNOW_L if snow else '#a9c4e8')
    paint(im, rect(6, 7, 47, 7), SNOW if snow else '#7399cc')
    # a small gable with a round window, over the door
    gable = poly([(17, 22), (37, 22), (27, 9.5)])
    paint(im, gable, WL)
    paint(im, edge(gable, -1, 0) | edge(gable, 1, 0) | edge(gable, 0, -1), SNOW_L if snow else '#22385a')
    paint(im, ell(27, 18, 2.6), '#22385a')
    paint(im, ell(27, 18, 1.7), '#86c8e4')
    im.put(26, 17, '#e2f6ff')
    signboard(im, 11, 23, 'LIBRARY')
    return outline(im)


def sellshop(snow=False):
    """Plaster walls and a green roof: a counter under a striped awning, coins on it, and a door."""
    im = Img(50, 60)
    PL, PL_D = '#eadcb6', '#c9b68a'
    paint(im, rect(5, 29, 44, 54), PL)
    paint(im, rect(5, 29, 44, 31), PL_D)
    dither(im, rect(5, 32, 44, 32), PL_D)
    for x in (5, 43):
        paint(im, rect(x, 29, x + 1, 54), WOOD_D)
        paint(im, rect(x, 32, x, 54), WOOD)
    foundation(im, 4, 45, 51)
    # the door, to the right
    paint(im, rect(28, 37, 41, 54), WOOD_DD)
    paint(im, rect(29, 38, 40, 54), WOOD)
    paint(im, rect(29, 39, 29, 54), WOOD_L)
    for x in (33, 37):
        paint(im, rect(x, 39, x, 54), WOOD_D)
    paint(im, {(31, 46), (31, 47)}, GOLD_L)
    paint(im, rect(26, 55, 43, 55), STONE_L)
    paint(im, rect(26, 56, 43, 56), STONE)
    # the counter window: where things are sold
    paint(im, rect(8, 39, 24, 50), WOOD_DD)
    paint(im, rect(9, 40, 23, 47), '#3a2c3c')
    paint(im, rect(7, 47, 25, 49), WOOD_L)
    paint(im, rect(7, 49, 25, 50), WOOD)
    for x, y in ((11, 46), (12, 45), (13, 46), (17, 46), (20, 46), (21, 45)):     # coins on it
        im.put(x, y, GOLD_L)
        im.put(x, y + 1, GOLD) if y == 45 else None
    paint(im, {(12, 46), (21, 46)}, GOLD)
    paint(im, {(15, 42), (16, 41), (17, 42), (16, 43), (16, 42)}, '#6fd0c8')     # something that glints, for sale
    for x in range(6, 27):                                                    # the awning
        c = '#ffd24a' if (x // 3) % 2 == 0 else '#fff6dc'
        paint(im, rect(x, 34, x, 38), c)
        im.put(x, 39 if (x % 3) != 1 else 40, c)
        im.put(x, 34, blend(col(c), col('#ffffff'), .5))
    paint(im, rect(6, 33, 26, 33), WOOD_D)
    # roof
    roof = poly([(1.5, 30), (48.5, 30), (44.5, 8), (5.5, 8)])
    tiles(im, roof, 8, '#4f9a5a', '#7cc584', '#357046', '#224a2e', 16, snow)
    paint(im, rect(5, 6, 44, 6), SNOW_L if snow else '#b4e2b0')
    paint(im, rect(5, 7, 44, 7), SNOW if snow else '#7cc584')
    shade(im, rect(9, 3, 14, 13), STONE, STONE_L, STONE_D)                    # chimney
    paint(im, rect(8, 1, 15, 3), STONE_D)
    paint(im, rect(8, 1, 15, 1), SNOW_L if snow else STONE_L)
    signboard(im, 26, 26, 'SELL')
    paint(im, ell(21, 21, 3.4), GOLD_D)                                        # a coin on the roof's front
    paint(im, ell(21, 21, 2.5), GOLD_L)
    paint(im, {(21, 20), (21, 21), (21, 22)}, GOLD_D)
    return outline(im)


def stall(snow=False):
    """The market: a counter under a red and white awning, with crates of goods."""
    im = Img(44, 40)
    for x in (3, 39):                                                         # posts
        paint(im, rect(x, 8, x + 1, 36), WOOD)
        paint(im, rect(x, 8, x, 36), WOOD_L)
    paint(im, rect(5, 12, 38, 24), '#5a4a6a')                                 # the cloth at the back
    dither(im, rect(5, 12, 38, 24), '#4a3c5a')
    for x in range(1, 43):                                                    # the awning
        red = (x // 4) % 2 == 0
        c, lit = ('#c8382a', '#f0704a') if red else ('#f6ecd8', '#ffffff')
        paint(im, rect(x, 3, x, 10), c)
        im.put(x, 3, lit)
        im.put(x, 10, '#8a2424' if red else '#cfc4ac')
        if x % 4 in (1, 2):
            im.put(x, 11, c)
            im.put(x, 12, '#8a2424' if red else '#cfc4ac')
    paint(im, rect(1, 2, 42, 2), SNOW_L if snow else WOOD_D)
    if snow:
        paint(im, {(x, 3) for x in range(2, 42) if x % 5 != 2}, SNOW)
    # the counter
    paint(im, rect(2, 25, 41, 36), WOOD)
    paint(im, rect(2, 25, 41, 26), WOOD_L)
    paint(im, rect(2, 36, 41, 36), WOOD_DD)
    for x in range(2, 42, 8):
        paint(im, rect(x, 27, x, 35), WOOD_D)
    # goods: cards on show, standing in three racks, and a pack on the counter
    for x0, cols in ((5, ('#8a94b0', '#5a9ad8', '#7fd85a')), (15, ('#c070e0', '#ffd24a', '#8a94b0')), (25, ('#5a9ad8', '#e0483a', '#ffd24a'))):
        paint(im, rect(x0, 22, x0 + 7, 24), '#b98a56')                        # a rack
        paint(im, rect(x0, 24, x0 + 7, 24), WOOD_D)
        for i, c in enumerate(cols):                                          # three cards in it, their borders by rarity
            x = x0 + i * 3 - (1 if i == 2 else 0)
            paint(im, rect(x, 16 + (i % 2), x + 2, 21), '#f6ecd8')
            paint(im, rect(x, 16 + (i % 2), x + 2, 16 + (i % 2)) | rect(x, 21, x + 2, 21), c)
            im.put(x + 1, 18 + (i % 2), c)
    paint(im, rect(34, 18, 38, 24), '#3a2c5c')                                # a pack
    paint(im, rect(34, 18, 38, 18) | rect(34, 24, 38, 24), '#ffd24a')
    im.put(36, 21, '#ffd24a')
    return outline(im)


def board(snow=False):
    """The leaderboards: a board on two posts with three rows, and a cup on top."""
    im = Img(30, 42)
    for x in (5, 23):
        paint(im, rect(x, 14, x + 1, 39), WOOD)
        paint(im, rect(x, 14, x, 39), WOOD_L)
    paint(im, rect(4, 39, 7, 40) | rect(22, 39, 25, 40), WOOD_D)
    paint(im, rect(2, 11, 27, 33), WOOD_DD)
    paint(im, rect(3, 12, 26, 32), '#f6e2ae')
    paint(im, rect(3, 12, 26, 15), '#c8382a')                                 # the heading
    paint(im, rect(3, 12, 26, 12), '#f0704a')
    for x in range(6, 24, 3):
        im.put(x, 14, '#fff1c8')
    for i, medal in enumerate((GOLD_L, '#d8dce8', '#d08a4a')):               # first, second, third
        y = 18 + i * 5
        paint(im, {(5, y), (6, y), (5, y + 1), (6, y + 1)}, medal)
        im.put(5, y, '#ffffff')
        paint(im, rect(9, y, 19 - i * 3, y), '#3a2416')
        paint(im, rect(9, y + 1, 15 - i * 2, y + 1), '#a08a60')
        paint(im, rect(22, y, 24, y + 1), '#6a5a40')
        paint(im, rect(3, y + 3, 26, y + 3), '#dcc084') if i < 2 else None
    # the cup
    paint(im, rect(11, 2, 18, 6) | rect(12, 7, 17, 7) | rect(14, 8, 15, 9) | rect(12, 10, 17, 10), GOLD)
    paint(im, rect(11, 2, 12, 6) | {(12, 7), (14, 8), (12, 10)}, GOLD_L)
    paint(im, rect(17, 3, 18, 6) | {(17, 7), (17, 10)}, GOLD_D)
    paint(im, {(9, 3), (9, 4), (10, 5), (10, 2), (20, 3), (20, 4), (19, 5), (19, 2)}, GOLD)       # its two ears
    if snow:
        paint(im, rect(2, 10, 9, 10) | rect(20, 10, 27, 10), SNOW_L)
    return outline(im)


IRON, IRON_L, IRON_D = '#3c4254', '#8a93ab', '#22262f'


def street_lamp(snow=False):
    """The square's street lamp, all iron: a stepped foot, a fluted post with a collar, a two-paned lantern
    with a wide lit glass under a pointed cap and a finial; in winter snow on the cap (17 x 45; its foot at
    LAMP_FOOT). At night its glass is lit and it lights the square well round it (js/ui/night.js)."""
    im = Img(17, 45)
    paint(im, rect(4, 40, 12, 43), IRON_D)                                   # the foot, in two steps
    paint(im, rect(5, 38, 11, 39), IRON)
    paint(im, rect(5, 38, 11, 38), IRON_L)
    paint(im, rect(4, 40, 12, 40), IRON)
    paint(im, rect(7, 17, 9, 37), IRON)                                      # the post, lit down its left
    paint(im, rect(7, 17, 7, 37), IRON_L)
    paint(im, rect(9, 17, 9, 37), IRON_D)
    paint(im, rect(6, 28, 10, 29), IRON)                                     # a collar halfway
    paint(im, rect(6, 28, 10, 28), IRON_L)
    paint(im, rect(5, 15, 11, 16), IRON)                                     # the lantern's bottom
    paint(im, rect(6, 16, 10, 16), IRON_D)
    paint(im, rect(3, 6, 13, 14), IRON_D)                                    # its frame ...
    paint(im, rect(4, 7, 7, 13), '#ffd24a')                                  # ... and its two panes, lit
    paint(im, rect(9, 7, 12, 13), '#ffd24a')
    paint(im, rect(5, 8, 7, 12) | rect(9, 8, 11, 12), '#ffe88a')
    paint(im, {(5, 8), (6, 8), (5, 9), (9, 8), (10, 8), (9, 9)}, '#fff6c8')
    paint(im, rect(3, 6, 3, 14), IRON_L)
    paint(im, rect(2, 5, 14, 5), IRON)                                       # the cap, pointed, and its finial
    paint(im, rect(3, 4, 13, 4), IRON_L)
    paint(im, rect(5, 3, 11, 3), IRON)
    paint(im, rect(7, 2, 9, 2), IRON)
    paint(im, {(8, 1), (8, 0)}, IRON_L)
    if snow:
        paint(im, rect(3, 3, 13, 3) | rect(5, 2, 11, 2), SNOW_L)
    return outline(im)


def bench(snow=False):
    im = Img(18, 11)
    paint(im, rect(1, 1, 16, 4), WOOD)
    paint(im, rect(1, 1, 16, 1), WOOD_L)
    paint(im, rect(1, 3, 16, 3), WOOD_D)
    paint(im, rect(1, 6, 16, 7), WOOD_L)
    paint(im, rect(1, 7, 16, 7), WOOD)
    for x in (2, 14):
        paint(im, rect(x, 4, x + 1, 9), WOOD_D)
    if snow:
        paint(im, rect(1, 0, 16, 0) | rect(2, 5, 15, 5), SNOW_L)
    return outline(im)


# ------------------------------------------------------ the middle of the square
def fountain_frame(i):
    im = Img(46, 40)
    cx = 23
    body = ell(cx, 27, 22, 9) | ell(cx, 31, 22, 9)                            # the basin's wall
    paint(im, body, STONE)
    paint(im, {(x, y) for x, y in body if y > 30 and x > cx + 6}, STONE_D)
    for x, y in body:
        if y > 30 and (x + (y // 3) * 3) % 7 == 0:
            im.put(x, y, STONE_D)
    paint(im, edge(body, 0, 1), STONE_DD)
    rim = ell(cx, 27, 22, 9)
    paint(im, rim, STONE_L)
    paint(im, {(x, y) for x, y in rim if (x + 1, y + 1) not in rim}, STONE)
    pool = ell(cx, 27, 18.5, 6.6)
    paint(im, pool, WATER)
    paint(im, edge(pool, 0, -1) | edge(pool, -1, 0), WATER_D)
    for k in range(7):                                                        # ripples, which move
        x = 7 + (k * 6 + i * 2) % 32
        y = 24 + (k * 5 + i) % 7
        if (x, y) in pool and (x + 1, y) in pool:
            paint(im, {(x, y), (x + 1, y)}, WATER_L)
    paint(im, rect(cx - 2, 12, cx + 1, 28), STONE)                            # the pillar
    paint(im, rect(cx - 2, 12, cx - 2, 28), STONE_L)
    paint(im, rect(cx + 1, 12, cx + 1, 28), STONE_D)
    bowl = ell(cx, 13, 9, 3.2)
    paint(im, bowl, STONE)
    paint(im, edge(bowl, 0, -1), STONE_L)
    paint(im, edge(bowl, 0, 1), STONE_D)
    paint(im, ell(cx, 12.4, 6.5, 1.6), WATER_L)
    paint(im, rect(cx - 1, 5, cx, 11), WATER_L)                               # the jet
    paint(im, {(cx - 1 - (i % 2), 4), (cx + (i % 2), 4), (cx - 2, 6 + i % 3), (cx + 1, 7 - i % 3)}, '#e2f6ff')
    for x in (cx - 9, cx - 8, cx + 7, cx + 8):                                # water falling from the bowl
        for y in range(14, 27):
            if (y + i + x) % 3:
                im.put(x, y, WATER_L if (y + i) % 3 == 1 else '#bfe8f4')
    for x in (cx - 9, cx + 8):                                                # where it lands
        paint(im, {(x - 1 - i % 2, 27), (x + 1 + i % 2, 27), (x, 26)}, '#e2f6ff')
    return outline(im)


def fountain():
    return strip([fountain_frame(i) for i in range(3)])


def present(im, x0, y0, w, h, c, ribbon):
    lit, dark = blend(col(c), col('#ffffff'), .35), blend(col(c), col('#141a2c'), .35)
    paint(im, rect(x0, y0, x0 + w - 1, y0 + h - 1), c)
    paint(im, rect(x0, y0, x0 + w - 1, y0), lit)
    paint(im, rect(x0 + w - 1, y0 + 1, x0 + w - 1, y0 + h - 1), dark)
    mid = x0 + w // 2 - 1
    paint(im, rect(mid, y0, mid + (1 if w > 6 else 0), y0 + h - 1), ribbon)
    paint(im, rect(x0, y0 + h // 2, x0 + w - 1, y0 + h // 2), ribbon) if h > 5 else None
    paint(im, {(mid - 1, y0 - 1), (mid + 2 if w > 6 else mid + 1, y0 - 1), (mid, y0 - 1)}, ribbon)       # the bow


def tree_frame(i):
    """A fir with snow on its boughs, lights that take turns, a star, and presents round its foot."""
    im = Img(46, 72)
    cx = 23
    FIR, FIR_L, FIR_D, FIR_DD = '#2a8a4a', '#49b060', '#1c6638', '#124526'
    paint(im, rect(cx - 2, 58, cx + 1, 66), WOOD)
    paint(im, rect(cx - 2, 58, cx - 2, 66), WOOD_L)
    paint(im, rect(cx + 1, 58, cx + 1, 66), WOOD_D)
    tiers = ((36, 61, 21), (25, 49, 17.5), (15, 37, 13.5), (6, 25, 9.5))      # top y, foot y, half the width at the foot
    lights = []
    for n, (top, foot, half) in enumerate(tiers):
        body = poly([(cx, top), (cx - half, foot), (cx + half, foot)])
        body |= {(x, foot + 1) for x in range(int(cx - half) + 1, int(cx + half)) if (x // 3) % 2 == 0}     # a ragged hem
        paint(im, body, FIR)
        paint(im, {(x, y) for x, y in body if x < cx - (y - top) * .18 and (x + y) % 2 == 0}, FIR_L)
        paint(im, {(x, y) for x, y in body if x > cx + (y - top) * .32}, FIR_D)
        paint(im, {(x, y) for x, y in body if y >= foot - 1}, FIR_DD)
        for x, y in sorted(body):                                              # snow lying on the bough's upper edge
            if (x, y - 1) not in body and (x - 1, y) not in body and x < cx + 2 and (x + y) % 3 != 0:
                im.put(x, y, SNOW_L)
                if (x + y) % 2:
                    im.put(x + 1, y, SNOW)
        k = 0
        for step in range(1, 8):                                               # a string of lights, sagging across the tier
            t = step / 8
            x = round(cx - half * .78 + t * half * 1.56)
            y = round(foot - 3 - math.sin(t * math.pi) * 2.5 - (foot - top) * .16)
            if (x, y) in body:
                lights.append((x, y, n + k))
                k += 1
    colours = ('#ff5a5a', '#ffe84a', '#6ad0ff', '#ff9ae0')
    for x, y, k in lights:
        c = colours[k % 4]
        if (k + i) % 2 == 0:
            im.put(x, y, '#ffffff')
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if im.get(x + dx, y + dy)[3]:
                    im.put(x + dx, y + dy, c)
        else:
            im.put(x, y, blend(col(c), col('#141a2c'), .3))
    for x, y in ((17, 31), (29, 43), (13, 55), (31, 57), (22, 46)):         # baubles
        paint(im, {(x, y), (x + 1, y), (x, y + 1), (x + 1, y + 1)}, ('#e0483a', '#ffd24a', '#6ad0ff')[(x + y) % 3])
        im.put(x, y, '#ffffff')
    star = {(cx - 1, y) for y in range(1, 8)} | {(cx, y) for y in range(1, 8)} | {(x, 4) for x in range(cx - 4, cx + 4)} | {(x, 3) for x in range(cx - 3, cx + 3)}
    star |= {(cx - 2, 5), (cx + 1, 5), (cx - 3, 6), (cx + 2, 6), (cx - 2, 2), (cx + 1, 2)}
    paint(im, star, GOLD_L)
    paint(im, {(cx - 1, 3), (cx, 3), (cx - 1, 4), (cx, 4)}, '#ffffff' if i == 0 else '#fff6c8')
    paint(im, {(x, y) for x, y in star if y >= 6 or x >= cx + 2}, GOLD)
    present(im, 3, 59, 11, 9, '#c8382a', '#ffd24a')
    present(im, 31, 61, 10, 7, '#2f6fc8', '#e6ecf8')
    present(im, 15, 63, 6, 5, '#3f8a3a', '#ff9ac0')
    present(im, 25, 64, 5, 4, '#8a4fc0', '#ffd24a')
    present(im, 40, 64, 5, 4, '#f0a03a', '#c8382a')
    return outline(im)


def tree():
    return strip([tree_frame(i) for i in range(2)])


def snowman():
    im = Img(14, 20)
    paint(im, ell(7, 13.5, 5.2, 4.8), SNOW_L)
    paint(im, ell(7, 6.5, 3.6, 3.4), SNOW_L)
    paint(im, {(x, y) for x, y in ell(7, 13.5, 5.2, 4.8) if x > 9 or y > 16}, SNOW_D)
    paint(im, {(x, y) for x, y in ell(7, 6.5, 3.6, 3.4) if x > 9}, SNOW_D)
    paint(im, {(5, 6), (8, 6), (7, 12), (7, 14)}, '#2a2434')
    paint(im, {(7, 8), (8, 8), (9, 8)}, '#f0803a')
    paint(im, rect(4, 9, 10, 9), '#c8382a')                                    # a scarf
    paint(im, {(10, 10), (10, 11)}, '#c8382a')
    paint(im, rect(4, 2, 10, 2) | rect(5, 0, 9, 1), '#2a2434')                 # a hat
    paint(im, rect(5, 1, 9, 1), '#c8382a')
    return outline(im)

def townhouse(wall, wall_d, roof, snow=False, mirror=False):
    """A house people live in: it is only there to make the square a square. A door, two lit windows, a chimney."""
    im = Img(46, 58)
    paint(im, rect(5, 27, 40, 52), wall)
    paint(im, rect(5, 27, 40, 29), wall_d)
    dither(im, rect(5, 30, 40, 30), wall_d)
    for x in (5, 39):
        paint(im, rect(x, 27, x + 1, 52), WOOD_D)
        paint(im, rect(x, 30, x, 52), WOOD)
    foundation(im, 4, 41, 49)
    paint(im, rect(17, 36, 28, 52), WOOD_DD)                                 # door
    paint(im, rect(18, 37, 27, 52), '#7a4a2c')
    paint(im, rect(18, 38, 18, 52), WOOD_L)
    paint(im, rect(23, 38, 23, 52), WOOD_D)
    paint(im, {(26, 45), (26, 46)}, GOLD_L)
    paint(im, rect(15, 53, 30, 53), STONE_L)
    paint(im, rect(15, 54, 30, 54), STONE)
    for x0 in (8, 31):                                                       # windows, with the lamp on inside
        paint(im, rect(x0 - 1, 34, x0 + 6, 43), WOOD_DD)
        paint(im, rect(x0, 35, x0 + 5, 42), '#ffd76b')
        paint(im, rect(x0, 35, x0 + 5, 36), '#fff1c8')
        paint(im, rect(x0 + 2, 35, x0 + 3, 42) & rect(x0 + 3, 35, x0 + 3, 42), WOOD_DD)
        paint(im, rect(x0, 39, x0 + 5, 39), WOOD_DD)
        paint(im, rect(x0 - 1, 44, x0 + 6, 44), SNOW_L if snow else WOOD_L)
    pts = poly([(1.5, 28), (44.5, 28), (40.5, 8), (5.5, 8)])
    tiles(im, pts, 8, *roof, 15, snow)
    paint(im, rect(5, 6, 40, 6), SNOW_L if snow else blend(col(roof[1]), col('#ffffff'), .4))
    paint(im, rect(5, 7, 40, 7), SNOW if snow else roof[1])
    shade(im, rect(30, 2, 35, 12), STONE, STONE_L, STONE_D)
    paint(im, rect(29, 0, 36, 2), STONE_D)
    paint(im, rect(29, 0, 36, 0), SNOW_L if snow else STONE_L)
    if mirror:
        im.p = [row[::-1] for row in im.p]
    return outline(im)


def fir(seed, tall=34, snow=False):
    """A fir: three skirts of boughs on a short trunk. In winter snow lies on each of them."""
    rnd = lcg(seed)
    half = tall * .34 + next(rnd) * 1.5
    w = int(half * 2) + 6
    im = Img(w, tall + 3)
    cx = w / 2
    FIR, FIR_L, FIR_D, FIR_DD = '#2f7f4c', '#4aa35f', '#1f5f3a', '#143f28'
    paint(im, rect(int(cx) - 1, tall - 4, int(cx), tall), WOOD)
    paint(im, rect(int(cx), tall - 4, int(cx), tall), WOOD_D)
    n = 3
    for k in range(n):
        foot = tall - 4 - k * (tall - 6) * .27
        top = foot - (tall - 4) * .5
        hw = half * (1 - k * .24)
        body = poly([(cx, top), (cx - hw, foot), (cx + hw, foot)])
        paint(im, body, FIR)
        paint(im, {(x, y) for x, y in body if x < cx - (y - top) * .2 and (x + y) % 2 == 0}, FIR_L)
        paint(im, {(x, y) for x, y in body if x > cx + (y - top) * .3}, FIR_D)
        paint(im, {(x, y) for x, y in body if y >= foot - 1}, FIR_DD)
        if snow:
            for x, y in sorted(body):
                up = (x, y - 1) not in body
                if (up or ((x, y - 2) not in body and x < cx + 1)) and (x * 7 + y) % 6 != 0:
                    im.put(x, y, SNOW_L if up else SNOW)
    return fit(outline(im))[0]


def planter_fir(seed, tall, snow=False):
    """A fir in a round stone planter, for the paving: the planter's foot is the picture's bottom."""
    f = fir(seed, tall, snow)
    im = Img(max(f.w, 22), f.h + 4)
    cx = im.w // 2
    im.paste(f, cx - f.w // 2, 0)
    shade(im, ell(cx - .5, im.h - 4, 10, 3.5), STONE, STONE_L, STONE_D)
    paint(im, ell(cx - .5, im.h - 5, 7.5, 2), '#eef4fa' if snow else '#5a3a22')       # the soil, or snow on it
    paint(im, rect(cx - 1, im.h - 8, cx, im.h - 5), '#6a4a2c')                          # the trunk going into it
    return im


def tuft(snow=False):
    """A low bush."""
    im = Img(12, 7)
    paint(im, ell(5.5, 4, 5.5, 3), '#2f7a3a')
    paint(im, ell(4.5, 3, 3.5, 2), '#4a9a4a')
    im.put(4, 2, '#6aba5a')
    if snow:
        paint(im, {(x, y) for x, y in ell(5.5, 4, 5.5, 3) if y <= 2}, '#eef4fa')
    return outline(im)


def gift(c, ribbon, state='shut'):
    """A present, 16x16, for a door of the advent calendar. Open: the lid is off and the box is empty."""
    im = Img(16, 16)
    lit, dark = blend(col(c), col('#ffffff'), .35), blend(col(c), col('#141a2c'), .35)
    if state == 'open':
        paint(im, rect(2, 7, 13, 14), c)
        paint(im, rect(13, 8, 13, 14), dark)
        paint(im, rect(2, 7, 13, 8), blend(col(c), col('#141a2c'), .7))        # the inside
        paint(im, rect(7, 9, 8, 14), ribbon)
        lid = poly([(1, 5.5), (9, 1.5), (11, 3.5), (3, 7.5)])                    # the lid, pushed up and aside
        paint(im, lid, lit)
        paint(im, edge(lid, 0, 1), c)
        return outline(im)
    paint(im, rect(2, 7, 13, 14), c)
    paint(im, rect(13, 8, 13, 14), dark)
    paint(im, rect(1, 5, 14, 7), lit)                                          # the lid
    paint(im, rect(1, 7, 14, 7), c)
    paint(im, rect(14, 6, 14, 7), dark)
    paint(im, rect(7, 5, 8, 14), ribbon)
    paint(im, rect(2, 10, 13, 10), ribbon)
    paint(im, {(5, 3), (6, 2), (6, 4), (5, 4), (7, 4), (8, 4), (9, 2), (10, 3), (10, 4), (9, 4), (6, 3), (9, 3)}, ribbon)     # the bow
    paint(im, {(7, 3), (8, 3)}, blend(col(ribbon), col('#141a2c'), .3))
    return outline(im)


def big_present(opened=False):
    """The big present in front of the Christmas tree, 28x27 (the owner's ask, 2026-12-25: it opens on Christmas Day,
    js/game/present.js): red paper with a pattern of little gold stars, a gold ribbon both ways and a big bow on its lid.
    Opened: the lid pushed up and back, leaning on it, the bow still on it, and the box empty. Both the same box, in the
    same place, so the page can swap one for the other."""
    im = Img(28, 27)
    RED, RED_L, RED_D, RED_DD = '#c8382a', '#e2604a', '#962a24', '#6a1c1c'
    RIB, RIB_L, RIB_D = '#ffd24a', '#fff1a0', '#c8962a'
    # the box: its front in the light, its right side in the shade
    paint(im, rect(2, 15, 25, 26), RED)
    paint(im, rect(2, 15, 3, 25), RED_L)
    paint(im, rect(21, 15, 25, 26), RED_D)
    paint(im, rect(2, 26, 25, 26), RED_DD)
    for y in range(17, 26, 4):                                                 # the paper's little stars
        for x in range(4 + (y // 4) % 2 * 2, 21, 4):
            if not 11 <= x <= 16 and not 19 <= y <= 21:
                im.put(x, y, '#f0b05a')
    paint(im, rect(12, 15, 15, 26), RIB)                                       # the ribbon down the front
    paint(im, rect(12, 15, 12, 26), RIB_L)
    paint(im, rect(15, 15, 15, 26), RIB_D)
    paint(im, rect(2, 19, 25, 21), RIB)                                        # and round it
    paint(im, rect(2, 19, 25, 19), RIB_L)
    paint(im, rect(2, 21, 25, 21), RIB_D)
    paint(im, rect(21, 19, 25, 21), RIB_D)
    if opened:
        paint(im, rect(2, 14, 25, 16), RED_DD)                                 # the box open: dark inside
        paint(im, rect(3, 14, 24, 14), '#3a1418')
        paint(im, rect(2, 16, 25, 16), RED_L)                                  # its front rim in the light
        paint(im, rect(21, 16, 25, 16), RED)
        lid = poly([(1, 9.5), (22, 1.5), (24.5, 6), (3.5, 14)])               # the lid, pushed up and leaning back
        paint(im, lid, RED)
        paint(im, {(x, y) for x, y in lid if (x, y - 1) not in lid}, RED_L)
        paint(im, {(x, y) for x, y in lid if (x, y + 1) not in lid}, RED_D)
        band = {(x, y) for x, y in lid if 11 <= x - (y - 6) * .15 <= 14}
        paint(im, band, RIB)
        paint(im, ell(12.5, 4.5, 2.6, 1.6), RIB)                               # what is left of the bow on it
        paint(im, {(12, 4), (13, 4)}, RIB_D)
        return outline(im)
    paint(im, rect(1, 10, 26, 14), RED)                                        # the lid, wider than the box
    paint(im, rect(1, 10, 26, 11), RED_L)
    paint(im, rect(22, 10, 26, 14), RED_D)
    paint(im, rect(1, 14, 26, 14), RED_DD)
    paint(im, rect(12, 10, 15, 14), RIB)
    paint(im, rect(12, 10, 12, 14), RIB_L)
    paint(im, rect(15, 10, 15, 14), RIB_D)
    for cx in (8, 19):                                                         # the bow: two big loops ...
        loop = ell(cx, 6, 4.6, 3.4)
        paint(im, loop, RIB)
        paint(im, {(x, y) for x, y in loop if y <= 4}, RIB_L)
        paint(im, {(x, y) for x, y in loop if y >= 8}, RIB_D)
        paint(im, ell(cx + (1 if cx < 13 else -1), 6, 1.8, 1.1), RIB_D)       # (the inside of the loop)
    paint(im, rect(12, 5, 15, 9), RIB)                                         # ... its knot ...
    paint(im, rect(12, 5, 15, 5), RIB_L)
    paint(im, rect(15, 6, 15, 9), RIB_D)
    paint(im, {(11, 10), (10, 11), (10, 12), (9, 13), (11, 11), (11, 12), (10, 13)}, RIB)    # ... and its two tails
    paint(im, {(16, 10), (17, 11), (17, 12), (18, 13), (16, 11), (16, 12), (17, 13)}, RIB)
    paint(im, {(9, 13), (18, 13)}, RIB_D)
    return outline(im)


def present_place():
    """The big present (big_present) as a place: shut, with its open picture for the page to swap in once it is opened
    (`opened`). The two are cut to the box they share, so that they stand in the same place. Snow on its lid's corners
    only (on the bow it looked untidy)."""
    shut = winter.snowy(big_present(), 2, where=lambda x, y: y >= 10)
    opened = winter.snowy(big_present(True), 2)
    solid = [(x, y) for im in (shut, opened) for y in range(im.h) for x in range(im.w) if im.p[y][x][3]]
    x0, x1 = min(x for x, _ in solid), max(x for x, _ in solid)
    y0, y1 = min(y for _, y in solid), max(y for _, y in solid)
    shut, opened = crop(shut, x0, y0, x1, y1), crop(opened, x0, y0, x1, y1)
    at = (PRESENT_FOOT[0] - 14 + x0, PRESENT_FOOT[1] - 26 + y0)
    top = next(y for y, r in enumerate(shut.p) if any(c[3] for c in r))
    return {'name': 'Christmas present', 'sprite': 'present', 'img': shut, 'at': at, 'size': (shut.w, shut.h), 'base': at[1] + shut.h - 1,
            'spot': PRESENT_SPOT, 'face': 'up', 'label': (at[0] + shut.w // 2, at[1] + top - 1), 'opened': 'present-open', 'opened_img': opened}


GIFTS = (('#c8382a', '#ffd24a'), ('#2f8f4a', '#f6ecd8'), ('#2f6fc8', '#e6ecf8'), ('#8a4fc0', '#ffd24a'), ('#e6ecf8', '#c8382a'), ('#f0a03a', '#2f8f4a'))


def eventshop():
    """The event's shop: the top row's right house under snow, EVENT on a board on its roof, and coloured
    lights along its eaves that blink (two frames)."""
    house = townhouse('#eadcb6', '#c9b68a', ('#4a6fa5', '#7399cc', '#34507c', '#22385a'), True, True)
    bulbs, w = lights([(0, 0), (39, 0)], sag=1.2, hook=8)
    frames = []
    for f in (0, 1):
        im = house.copy()
        signboard(im, 11, 14, 'EVENT')
        paint(im, rect(10, 13, 35, 13), SNOW_L)
        im.paste(crop(bulbs, f * w, 0, f * w + w - 1, bulbs.h - 1), 3, 27)
        frames.append(im)
    return strip(frames)


def exitmat(snow=False):
    """The way out of the Plaza: a patch of the square's own paving in the gate, its stones paler (as round
    the middle) and in line with those round it, with an arrow pointing out cut into them. In winter,
    snow lies on it as on the stones round it."""
    ax, ay = MAT_AT
    im = Img(24, 12)

    class Here:                                       # (the paving's pattern runs by the ground's own pixels)
        @staticmethod
        def put(x, y, c):
            im.put(x - ax, y - ay, c)

    cobbles(Here, [(ax + x, ay + y) for y in range(12) for x in range(24)], .75, grassy=False)
    base = blend(col('#b7b0a2'), col('#d8c9a8'), .75)
    cut, lit = blend(base, col('#3d384c'), .55), blend(base, col('#ffffff'), .45)
    frame = rect(0, 0, 23, 11) - rect(1, 1, 22, 10)
    paint(im, frame, blend(base, col('#5d5768'), .42))                       # set in the paving like one big stone
    arrow = rect(11, 1, 12, 5) | {(x, y) for y, (a, b) in enumerate(((7, 16), (8, 15), (9, 14), (10, 13), (11, 12)), 5) for x in range(a, b + 1)}
    for x, y in arrow:                                                       # cut in: dark, with light on its lower edge
        if (x, y + 1) not in arrow:
            im.put(x, y + 1, lit)
    paint(im, arrow, cut)
    if snow:
        rnd = lcg(808)
        for y in range(12):
            for x in range(24):
                if (x, y) not in arrow and next(rnd) < (.35 if x < 2 or x > 21 else .06):
                    im.put(x, y, SNOW if next(rnd) < .7 else SNOW_L)
    return im


# ------------------------------------------------------------- putting it down
STRIPS = {'tree': (2, 520), 'fountain': (3, 170), 'eventshop': (2, 700)}


def placed(row, img, sprite=None):
    pid, name, base_sprite, at, spot, face, soon = row
    sprite = sprite or base_sprite
    frames, ms = STRIPS.get(sprite, (1, 0))
    if frames == 1:
        img, at = fit(img, at)
    wide = img.w // frames
    top = next(y for y, r in enumerate(img.p) if any(c[3] for c in r))
    p = {'name': name, 'sprite': sprite, 'img': img, 'at': at, 'size': (wide, img.h), 'base': at[1] if pid in UNDER else at[1] + img.h - 1, 'spot': spot, 'face': face,
         'label': (at[0] + wide // 2, at[1] + top - 1)}
    if frames > 1:
        p.update(frames=frames, ms=ms)
    if soon:
        p['soon'] = True
    if pid in TO:
        p['to'] = TO[pid]
    return p


def scene(snow):
    """One season's places and props. A thing that looks different in winter has a picture of its own ('<name>-snow')."""
    tag = '-snow' if snow else ''
    from magicshop import magicshop                  # (its own file; it draws with this one's kit)
    draw = {'library': library, 'sellshop': sellshop, 'magicshop': magicshop, 'stall': stall, 'board': board}
    places = {}
    for row in PLACES:
        sprite = row[2]
        places[row[0]] = placed(row, exitmat(snow), sprite + tag) if sprite == 'exitmat' else placed(row, draw[sprite](snow), sprite + tag)
    if snow:                                          # (snow on its lid, as on the outpost's)
        c = placed(CHEST, winter.snowy(chest(), 2), 'chest-winter')
        c.update(open='chest-open-winter', open_img=winter.snowy(chest(True), 2))
    else:
        c = placed(CHEST, chest(), 'chest')
        c.update(open='chest-open', open_img=chest(True))
    places['chest'] = c
    places['ranks'].update(img=boardlights.gooseneck(places['ranks']['img'], 9))     # (a reading lamp over it)
    places['town'] = town_place(snow)
    props = []

    def prop(sprite, img, at, frames=1, ms=0):
        if frames == 1:
            img, at = fit(img, at)
        entry = {'sprite': sprite, 'img': img, 'at': at, 'size': (img.w // frames, img.h), 'base': at[1] + img.h - 1}
        if frames > 1:
            entry.update(frames=frames, ms=ms)
        props.append(entry)

    roofs = (('#b5523a', '#d9805c', '#8a3a2a', '#5f2620'), ('#7a5a9a', '#a184c4', '#573f72', '#3a2a50'), ('#3f7f8a', '#66aab4', '#2c5c66', '#1c3f48'),
             ('#b58a3a', '#dcb866', '#86642a', '#5a431c'), ('#8a4a4a', '#b87070', '#643434', '#442222'), ('#4a6fa5', '#7399cc', '#34507c', '#22385a'))
    walls = (('#eadcb6', '#c9b68a'), ('#e6d0c4', '#c4a898'), ('#dcd6c8', '#b4ac9c'), ('#e8d4b0', '#c8ae84'))
    for i, (x, y, mirrored) in enumerate(HOUSES):
        if snow and i == 1:
            places['event'] = placed(EVENT, eventshop())
            continue
        if i in SITES:
            sid = SITES[i]
            (ax, ay, w, h), base = slot_box(i)
            row = (sid, SHOP_NAMES[sid], sid, (ax, ay), (ax + w // 2 + DOOR_DX.get(sid, 0), base + (9 if i < 2 else 6)), 'up', sid not in OPENED)     # (a side shop's is just under its foot: the next one's roof is close)
            places[sid] = placed(row, site_picture(sid, snow), row[2] + tag)
            if snow and sid == 'casino':          # (Christmas lights under its eaves, painted in)
                base_img = places[sid]['img']           # (two frames, lit by turns, as the Event Shop's)
                places[sid].update(img=strip([xmas.paint_on(base_img, XMAS_CASINO, f) for f in (0, 1)]), frames=2, ms=700)
            if sid in OPENED and sid in AT_NIGHT:
                night_pic = load_png(os.path.join(SHOPS_DIR, f'{sid}-open{"-snow" if snow else ""}.png'))
                if (night_pic.w, night_pic.h) != tuple(places[sid]['size']):
                    sys.exit(f'plaza: {sid}: its night picture must be the size of its day one')
                places[sid].update(night=f'{sid}-open{tag}', night_img=night_pic)
            continue
        prop(f'house-{i}{tag}', townhouse(*walls[(i * 3) % len(walls)], roofs[(i * 5) % len(roofs)], snow, mirrored), (x, y))
    for x, y in LAMPS:
        prop(f'streetlamp{tag}', street_lamp(snow), (x - LAMP_FOOT[0], y - LAMP_FOOT[1]))
    for x, y, tall, seed in SIDE_FIRS:                # the firs round the square, to be shaken (js/game/forage.js)
        im = fir(seed, tall, snow)
        prop(f'fir-{x}-{y}{tag}', im, (x - im.w // 2, y - im.h))
        props[-1]['shake'] = 'tree'
    for x, y in PLANTERS:
        im = planter_fir(900 + x + y, 26, snow)
        prop(f'planter-{x}-{y}{tag}', im, (x - im.w // 2, y + 1 - im.h))
        props[-1]['shake'] = 'tree'
    prop(f'tuft{tag}', tuft(snow), TUFT)
    for x, y in BENCHES:
        prop(f'bench{tag}', bench(snow), (x, y))
    for name, (x, y), _ in woods():                      # the wood's trees and the things on the grass: all walked round
        im = wood_pic(name, snow)
        prop(f'wood-{name}{tag}', im, (x - im.w // 2, y - im.h + 1))
    for x, y, tall in BACK_FIRS:                         # the firs behind the top row (one can go round the back of the houses)
        im = fir(300 + x, tall, snow)
        prop(f'backfir-{x}{tag}', im, (x - im.w // 2, y - im.h))
    if snow:
        places['advent'] = placed(ADVENT, tree())
        places['present'] = present_place()
        prop('snowman', snowman(), SNOWMAN)
    else:
        prop('fountain', fountain(), (MID[0] - 23, MID[1] - 30), 3, 170)
    if snow:
        props += xmas.eaves(places, XMAS)
    return places, props


def town_place(snow):
    """The town's lot: its plot at stage 0, and every stage of every project (the page swaps them: `stages`). Not cut to
    its picture (fit): every stage must keep the same canvas."""
    pics = townlot.pictures(snow)
    first = townlot.sprite_name(None, 0, snow)
    return {'name': 'Town project', 'sprite': first, 'img': pics[first], 'at': TOWN_AT, 'size': (townlot.W, townlot.H),
            'base': TOWN_AT[1] + townlot.H - 1, 'spot': TOWN_SPOT, 'face': 'up', 'label': (TOWN_AT[0] + 12, TOWN_AT[1] + 62),
            'stages': townlot.stages(snow), 'stage_imgs': pics}


def walk_rows():
    """Open ground: the square and the meadow round it. Closed: the houses, the firs' trunks, the south wall
    (but its gate), and the foot of everything that stands in the square."""
    ground = poly(PAVING) | {(x, y) for y in range(H) for x in range(W) if depth(x, y) <= 0}
    ground |= rect(GATE[0], PAVE[3], GATE[1], WALL_Y + 14)
    solid = set()
    for x0, y0, x1, y1 in FEET.values():
        solid |= rect(x0, y0, x1, y1)
    solid |= ell(MID[0], MID[1], MID_R[0] + 2, MID_R[1] + 2)
    for i in range(len(HOUSES)):
        (x, _, w, _), base = slot_box(i)
        solid |= rect(x + 2, base - 11, x + w - 3, base + 2)
    for x, y, _, _ in SIDE_FIRS:
        solid |= rect(x - 3, y - 3, x + 3, y)
    for x, y, _ in BACK_FIRS:
        solid |= rect(x - 3, y - 3, x + 3, y)
    for x, y in PLANTERS:
        solid |= rect(x - 9, y - 6, x + 9, y)
    solid |= {(x, y) for x, y in rect(PAVE[0] - 5, WALL_Y - 5, PAVE[2] + 4, WALL_Y + 4) if not GATE[0] <= x <= GATE[1]}
    solid |= wood_solid()
    fx0, fy0, fx1, fy1 = 4, 4, W - 4, H - 6
    rows = []
    for cy in range(H // CELL):
        row = ''
        for cx in range(W // CELL):
            x0, y0 = cx * CELL, cy * CELL
            box = rect(x0 - 2, y0, x0 + CELL + 1, y0 + CELL - 1)
            ok = x0 - 2 >= fx0 and x0 + CELL + 1 <= fx1 and y0 >= fy0 and y0 + CELL - 1 <= fy1 and box <= ground and not (box & solid)
            row += '1' if ok else '0'
        rows.append(row)
    return rows


def check_firs():
    """Stops if a fir beside the houses would stand on one: the house is drawn over it, as if the tree grew out of it."""
    for x, y, tall, seed in SIDE_FIRS:
        im = fir(seed, tall, True)
        box = (x - im.w // 2, y - im.h, x - im.w // 2 + im.w, y)
        for i in range(len(HOUSES)):
            (hx_, hy, w, h), _ = slot_box(i)
            if box[0] < hx_ + w and hx_ < box[2] and box[1] < hy + h and hy < box[3]:
                sys.exit(f'plaza: the fir at {(x, y)} would stand on the house at {(hx_, hy)}')


def check_layout(rows, places, front):
    def is_open(x, y):
        return 0 <= y // CELL < len(rows) and 0 <= x // CELL < len(rows[0]) and rows[y // CELL][x // CELL] == '1'

    def hidden(x, y):
        return any(front.get(px_, py_)[3] for px_ in range(x - 8, x + 8) for py_ in range(y - 21, y + 1))

    if not is_open(*SPAWN) or hidden(*SPAWN):
        sys.exit(f'plaza: the start {SPAWN} is not on open ground in plain view')
    seen = {(SPAWN[0] // CELL, SPAWN[1] // CELL)}
    todo = list(seen)
    while todo:
        cx, cy = todo.pop()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (cx + dx, cy + dy)
            if q not in seen and is_open(q[0] * CELL, q[1] * CELL):
                seen.add(q)
                todo.append(q)
    x0, y0, x1, y1 = CORE
    ids = list(places)
    for pid in ids:
        p = places[pid]
        sx, sy = p['spot']
        if not is_open(sx, sy) or (sx // CELL, sy // CELL) not in seen:
            sys.exit(f'plaza: {pid} is used from {p["spot"]}, which cannot be walked to')
        if hidden(sx, sy):
            sys.exit(f'plaza: a tree top would cover the character standing at {pid}')
        if sy < p['base'] - 2:
            sys.exit(f'plaza: {pid} would be used from behind')
        corners = (p['spot'], p['label'], p['at'], (p['at'][0] + p['size'][0], p['at'][1] + p['size'][1]))
        # (a tall roof, the town hall's flag, may reach up into the trees behind the top row: still on the map)
        if not all(x0 - 2 <= x <= x1 + 2 and y0 - 32 <= y <= y1 + 4 for x, y in corners):
            sys.exit(f'plaza: {pid} does not fit inside the core {CORE}: {corners}')
        for other in ids:
            q = places[other]
            if other == pid:
                continue
            if q['at'][0] <= sx < q['at'][0] + q['size'][0] and q['at'][1] <= sy < q['at'][1] + q['size'][1]:
                # (inside its box: but on a pixel of it? a chimney's smoke over a doorstep is no harm)
                img = q.get('img')
                if img is None or img.p[sy - q['at'][1]][sx - q['at'][0]][3]:
                    sys.exit(f'plaza: the spot of {pid} is inside the picture of {other}')
            if other > pid:
                if math.hypot(sx - q['spot'][0], sy - q['spot'][1]) < 16:
                    sys.exit(f'plaza: {pid} and {other} are used from the same spot')
                if abs(p['label'][0] - q['label'][0]) < 34 and abs(p['label'][1] - q['label'][1]) < 14:
                    sys.exit(f'plaza: the name plates of {pid} and {other} would overlap')
    return len(seen)


HEADER = """\
// The Plaza: the town square, the second place the player walks around in. It is read like the outpost
// (js/data/outpost.js says what each part means), with these things more:
//
//   dir       the folder its pictures are in (assets/<dir>/<sprite>.png)
//   view      [width, height]: what a screen shows of it at least. The Plaza is larger than that, so
//             the view follows the character (the outpost is scaled to show all of its `core`)
//   soon      on a place: it is drawn and can be walked to, but opens nothing yet
//   to        on a place: it opens no menu, it leads to that place to walk around in (the Library's inside)
//   seasons   everything that depends on the season (by the date: js/game/season.js): the pictures of
//             the ground, of what goes over the walkers (`front`) and of the forest round it (`tile`),
//             and its places and props. In winter the Christmas tree in the middle is a place (the
//             advent calendar); otherwise a fountain stands there, as a prop. In winter the top row's right
//             house is the event's shop (`event`); the chest stands by the bottom left lamp in both.
//             The other houses are shops, each shown as itself; one not built inside yet is a `soon` place.
//
// Written by tools/art/build.py (tools/art/plaza.py), which also draws the pictures: change it there.
"""


def _flat(value):
    return json.dumps(value, separators=(', ', ': '))


def _place(p):
    entry = {'name': p['name'], 'sprite': p['sprite'], 'at': list(p['at']), 'size': list(p['size']), 'base': p['base'],
             'spot': list(p['spot']), 'face': p['face'], 'label': list(p['label'])}
    if 'frames' in p:
        entry.update(frames=p['frames'], ms=p['ms'])
    if p.get('soon'):
        entry['soon'] = True
    if p.get('to'):
        entry['to'] = p['to']
    if p.get('open'):
        entry['open'] = p['open']
    if p.get('night'):
        entry['night'] = p['night']
    if p.get('opened'):                        # (its picture once it has been opened: the Christmas present's)
        entry['opened'] = p['opened']
    if p.get('site'):
        entry['site'] = p['site']
    if p.get('stages'):
        entry['stages'] = p['stages']
    return entry


def _prop(p):
    entry = {'sprite': p['sprite'], 'at': list(p['at']), 'size': list(p['size']), 'base': p['base']}
    if p.get('shake'):
        entry['shake'] = p['shake']
    if 'frames' in p:
        entry.update(frames=p['frames'], ms=p['ms'])
    return entry


def compose(ground, front, places, props, hero, shade_):
    out = ground.copy()
    todo = [(p['base'], i, p['img'], p['at'], p.get('frames', 1)) for i, p in enumerate(list(places.values()) + list(props))]
    todo.append((SPAWN[1], len(todo), crop(hero, 0, 0, 15, 21), (SPAWN[0] - 8, SPAWN[1] - 21), 'hero'))
    for _, _, img, at, frames in sorted(todo, key=lambda t: t[:2]):
        if frames == 'hero':
            over(out, shade_, at[0] + 2, at[1] + 22 + 2 - shade_.h, .45)
        elif frames > 1:
            img = crop(img, 0, 0, img.w // frames - 1, img.h - 1)
        out.paste(img, at[0], at[1])
    out.paste(front)
    return out


def build(root, sheets):
    """Draws everything, writes js/data/plaza.js, and returns one line saying what was made."""
    out_dir = os.path.join(root, 'assets', 'plaza')
    os.makedirs(out_dir, exist_ok=True)
    check_firs()
    rows = walk_rows()
    hero, shade_ = hero_sheet('teal'), shadow()
    wanted, seasons, reached = {}, {}, 0
    for sid, snow in (('normal', False), ('winter', True)):
        tag = '-winter' if snow else ''
        places, props = scene(snow)
        ground, front, tile = land(snow)
        if not ground.opaque():
            sys.exit('plaza: the ground must be a full picture with no holes')
        rim = [(x, y) for x in range(W) for y in (0, H - 1)] + [(x, y) for y in range(H) for x in (0, W - 1)]
        for x, y in rim:
            if ground.p[y][x] != tile.p[y % 32][x % 32] or front.p[y][x][3]:
                sys.exit(f'plaza: something reaches the edge of the world at ({x}, {y})')
        reached = check_layout(rows, places, front)
        wanted[f'ground{tag}.png'], wanted[f'front{tag}.png'], wanted[f'tile{tag}.png'] = ground, front, tile
        for p in list(places.values()) + props:
            wanted[f'{p["sprite"]}.png'] = p['img']
            if p.get('open'):
                wanted[f'{p["open"]}.png'] = p['open_img']
            if p.get('night'):
                wanted[f'{p["night"]}.png'] = p['night_img']
            if p.get('opened'):
                wanted[f'{p["opened"]}.png'] = p['opened_img']
            if p.get('site'):
                wanted[f'{p["site"]}.png'] = p['site_img']
            for name, img in p.get('stage_imgs', {}).items():
                wanted[f'{name}.png'] = img
        seasons[sid] = {'ground': f'ground{tag}', 'front': f'front{tag}', 'tile': f'tile{tag}', 'places': places, 'props': props}
        compose(ground, front, places, props, hero, shade_).save(os.path.join(sheets, f'plaza-{sid}.png'), 2)
    for i, (c, ribbon) in enumerate(GIFTS):                 # the advent calendar's doors
        wanted[f'gift-{i}.png'] = gift(c, ribbon)
        wanted[f'gift-{i}-open.png'] = gift(c, ribbon, 'open')
    for name, img in wanted.items():
        img.save(os.path.join(out_dir, name))
    for name in os.listdir(out_dir):                        # a picture nothing uses any more
        if name.endswith('.png') and name not in wanted and name != 'firefly.png':   # (firefly.png: tools/art/nightlife.py)
            os.remove(os.path.join(out_dir, name))

    lines = [f'    "dir": "plaza"', f'    "size": {_flat([W, H])}', f'    "core": {_flat(list(CORE))}', f'    "view": {_flat(list(VIEW))}',
             f'    "spawn": {_flat(list(SPAWN))}', f'    "cell": {CELL}', f'    "gifts": {len(GIFTS)}',
             '    "walk": [\n' + ',\n'.join(f'        {_flat(v)}' for v in rows) + '\n    ]']
    parts = []
    for sid, s in seasons.items():
        inner = [f'            "ground": {json.dumps(s["ground"])}', f'            "front": {json.dumps(s["front"])}', f'            "tile": {json.dumps(s["tile"])}',
                 '            "places": {\n' + ',\n'.join(f'                {json.dumps(k)}: {_flat(_place(v))}' for k, v in s['places'].items()) + '\n            }',
                 '            "props": [\n' + ',\n'.join(f'                {_flat(_prop(v))}' for v in s['props']) + '\n            ]']
        parts.append(f'        {json.dumps(sid)}: {{\n' + ',\n'.join(inner) + '\n        }')
    lines.append('    "seasons": {\n' + ',\n'.join(parts) + '\n    }')
    with open(os.path.join(root, 'js', 'data', 'plaza.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const PLAZA = {\n' + ',\n'.join(lines) + '\n};\n')

    names = [n[:-4] for n in wanted if not n.startswith(('ground', 'front', 'tile'))]
    sheet([wanted[f'{n}.png'] for n in names], 6, pad=4, bg=GRASS, labels=[n[:10] for n in names]).save(os.path.join(sheets, 'plaza-things.png'), 3)
    return f'plaza {W}x{H}: {len(seasons["winter"]["places"])} places in winter, {len(seasons)} seasons, {reached} open squares'
