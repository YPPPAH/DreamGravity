"""The town's lot once the town hall stands on its plot (the owner's pick, 2026-12-25: a building built stands where it
was built). The hall takes the top row's middle for good (tools/art/townbuilt.py), and the lot goes on running each
week's project in the Plaza's right side lot, where the hall stood before: on the lot's first canvas (72 x 78, the size
it had at the Plaza's left side till 0.47.77), the board at its front left and what is built at its middle (CX).

The clock tower and the garden are drawn for this canvas already (tools/art/townlot.py keeps their numbers); the town
hall, drawn twice as big for the top row's plot, has its first, small drawing here (as 0.47.76 had it): cream walls
under a red roof, a bell cupola, the double door up three steps.

    python3 tools/art/townside.py       writes build/sheets/townside.png to look at (4x)
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from px import Img, blend, col, hx, sheet  # noqa: E402
from world import (DIRT, DIRT_D, DIRT_DD, DIRT_L, GOLD, GOLD_L, STONE, STONE_D, STONE_L, WOOD, WOOD_D, WOOD_DD, WOOD_L,  # noqa: E402
                   edge, ell, outline, paint, poly, rect)
import townlot  # noqa: E402
from townlot import (PROJECTS, RED, ROPE, STAGES, board, crate, lay, pennant, planks, sacks, scaffold, stones)  # noqa: E402
import winter  # noqa: E402

W, H = 72, 78                      # the canvas of every stage
FOOT = townlot.FOOT                # the plot's front edge, where things stand (72)
CX = townlot.CX                    # the middle of what is built (the board takes the left front corner)


# ------------------------------------------------------------------ the plot and its rope
def plot():
    """The plot of trodden earth, flat on the paving, its rim a little darker: drawn without an outline."""
    im = Img(W, H)
    area = poly([(5, 57), (68, 57), (70, 59), (70, 75), (68, 77), (5, 77), (3, 75), (3, 59)])
    paint(im, area, DIRT)
    for x, y in area:                                  # tread marks and small stones
        n = (x * 7 + y * 13) % 23
        if n == 0:
            im.put(x, y, DIRT_L)
        elif n in (5, 11) and (x + y) % 3:
            im.put(x, y, DIRT_D)
    paint(im, edge(area, 0, -1) | edge(area, -1, 0), DIRT_D)
    paint(im, edge(area, 0, 1) | edge(area, 1, 0), DIRT_DD)
    for x, y in ((14, 62), (30, 70), (52, 66), (61, 73), (22, 74)):
        paint(im, {(x, y), (x + 1, y)}, STONE_L)
        im.put(x, y + 1, STONE_D)
    return im


def stakes():
    """Stakes at the plot's back corners and its front right one, a rope between them, and along the front from the
    right front stake to the board's post."""
    im = Img(W, H)
    for x, y in ((7, 59), (66, 59), (66, 75)):
        paint(im, rect(x, y - 7, x + 1, y), WOOD)
        im.put(x, y - 7, WOOD_L)
        paint(im, rect(x + 1, y - 6, x + 1, y), WOOD_D)
    for (x0, y0), (x1, y1) in (((8, 54), (66, 54)), ((67, 54), (67, 70))):
        n = max(abs(x1 - x0), abs(y1 - y0))
        for i in range(n + 1):
            x, y = x0 + (x1 - x0) * i // n, y0 + (y1 - y0) * i // n
            sag = 0 if y1 != y0 else (1 if 0.2 < i / n < 0.8 else 0)
            im.put(x, y + sag, ROPE)
    for x in range(22, 66):
        im.put(x, 71 + (1 if 30 < x < 58 else 0), ROPE)
    return outline(im)


# ------------------------------------------------------------------ the small town hall: cream walls, a red roof, a bell cupola
HX0, HX1 = CX - 19, CX + 20                          # its front wall
WALL, WALL_D, WALL_DD = '#efe2c6', '#cdbc98', '#a8966e'
GLASS, GLASS_L = '#34588a', '#7fa8d8'
TILE, TILE_L, TILE_D = '#b8442e', '#d8664a', '#7a2a1e'


def hall_base():
    """Its plinth of grey stone the width of the hall, and three steps up to the door in front."""
    im = Img(W, H)
    paint(im, rect(HX0 - 2, 60, HX1 + 2, 66), STONE)
    paint(im, rect(HX0 - 2, 60, HX1 + 2, 60), STONE_L)
    for x in range(HX0 - 2, HX1 + 3):
        if (x - HX0) % 6 == 0:
            paint(im, rect(x, 61, x, 66), STONE_D)
    paint(im, rect(HX1 - 1, 61, HX1 + 2, 66), STONE_D)
    for k, (w, y) in enumerate(((7, 67), (9, 69), (11, 71))):         # the steps, wider as they come down
        paint(im, rect(CX - w, y, CX + w + 1, y + 1), STONE_L if k % 2 == 0 else STONE)
        paint(im, rect(CX - w, y + 1, CX + w + 1, y + 1), STONE_D)
    return outline(im)


def hall_window(im, x, y, h=6):
    """A tall window: blue panes in a cream frame, a sill under it, the glass lit at its top left."""
    paint(im, rect(x - 1, y - 1, x + 4, y + h), WALL_DD)
    paint(im, rect(x, y, x + 3, y + h - 1), GLASS)
    paint(im, rect(x, y, x, y + 1) | {(x + 1, y)}, GLASS_L)
    paint(im, rect(x + 2, y, x + 2, y + h - 1) | rect(x, y + h // 2, x + 3, y + h // 2), WALL)     # the glazing bars
    paint(im, rect(x - 2, y + h, x + 5, y + h), '#ffffff')


def hall_walls(top=28, done=True):
    """The front wall from the plinth up to `top`: cream plaster in courses, stone corners, its right side in
    shadow; done: two rows of windows and the double door under a fanlight."""
    im = Img(W, H)
    paint(im, rect(HX0, top, HX1, 59), WALL)
    for y in range(top, 60):
        if (y - top) % 5 == 4:
            paint(im, rect(HX0, y, HX1, y), WALL_D)
    for x in (HX0, HX1 - 2):                                       # the corner stones
        for y in range(top, 60):
            paint(im, rect(x, y, x + 2, y), STONE_L if (y - top) % 4 < 2 else STONE)
    paint(im, rect(HX1 - 4, top, HX1, 59), blend(col(WALL), col('#454053'), .22))
    paint(im, rect(HX0, 44, HX1, 45), WALL_D)                      # the band between the two floors
    paint(im, rect(HX0, 44, HX1, 44), '#ffffff')
    if not done:
        return outline(im)
    for x in (HX0 + 5, HX0 + 11, HX1 - 14, HX1 - 8):               # upstairs
        hall_window(im, x, top + 6 if top < 36 else 36)
    for x in (HX0 + 5, HX1 - 8):                                   # downstairs, beside the door
        hall_window(im, x, 49, 7)
    door = rect(CX - 4, 51, CX + 5, 59) | (ell(CX + .5, 51.5, 5, 3.5) & rect(CX - 4, 47, CX + 5, 51))
    paint(im, door, WALL_DD)
    paint(im, rect(CX - 3, 52, CX + 4, 59), WOOD)
    paint(im, rect(CX, 52, CX + 1, 59), WOOD_DD)                   # the two leaves
    paint(im, rect(CX - 3, 52, CX - 3, 59), WOOD_L)
    paint(im, {(CX - 1, 56), (CX + 2, 56)}, GOLD_L)                # their handles
    paint(im, ell(CX + .5, 51, 3.5, 2) & rect(CX - 3, 48, CX + 4, 51), GLASS)     # the fanlight
    im.put(CX - 1, 50, GLASS_L)
    return outline(im)


def hall_roof(top=28):
    """A roof of red tiles over the hall, low and wide, and the pediment over the door with a round window in it."""
    im = Img(W, H)
    roof = poly([(HX0 - 3, top + .5), (HX0 + 6, top - 10.5), (HX1 - 6, top - 10.5), (HX1 + 3, top + .5)])
    for x, y in roof:
        c = TILE if (y - top) % 3 else TILE_D
        if c == TILE and (x + (y // 3) * 2) % 4 == 0:
            c = TILE_L
        if x > HX1 - 6 + (y - (top - 10)) * .8:
            c = TILE_D
        im.put(x, y, c)
    paint(im, rect(HX0 - 3, top, HX1 + 3, top + 1), WALL_D)       # the eaves
    paint(im, rect(HX0 - 3, top, HX1 + 3, top), '#ffffff')
    ped = poly([(CX + .5, top - 9.5), (CX + 12.5, top + .5), (CX - 11.5, top + .5)])     # the pediment
    paint(im, ped, WALL)
    paint(im, edge(ped, 0, -1), '#ffffff')
    paint(im, ell(CX + .5, top - 3, 2.6), WALL_DD)
    paint(im, ell(CX + .5, top - 3, 1.8), GLASS)
    im.put(CX, top - 4, GLASS_L)
    return outline(im)


def hall_cupola(top=18):
    """The little bell tower on the ridge: white posts round a gold bell under a dome, a pole for the flag."""
    im = Img(W, H)
    paint(im, rect(CX - 4, top - 1, CX + 5, top), WALL_D)         # its base on the ridge
    paint(im, rect(CX - 3, top - 7, CX + 4, top - 2), '#2a2438')
    paint(im, rect(CX - 3, top - 7, CX - 3, top - 2) | rect(CX + 4, top - 7, CX + 4, top - 2) | rect(CX, top - 7, CX + 1, top - 2), '#ffffff')
    paint(im, ell(CX + .5, top - 3.5, 1.4, 1.2), GOLD)
    dome = ell(CX + .5, top - 8, 5, 3) & rect(CX - 5, top - 11, CX + 6, top - 8)
    paint(im, dome, TILE)
    paint(im, {(x, y) for x, y in dome if x > CX + 2}, TILE_D)
    paint(im, rect(CX - 5, top - 8, CX + 6, top - 8), WALL_D)
    return outline(im)


def hall_rafters(top=28):
    """The roof's frame before its tiles: a beam along the eaves and the ridge, the hips, and rafters between."""
    im = Img(W, H)

    def line(x0, y0, x1, y1, c=WOOD):
        n = max(abs(x1 - x0), abs(y1 - y0))
        for i in range(n + 1):
            im.put(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n), c)
    paint(im, rect(HX0 - 3, top, HX1 + 3, top + 1), WOOD)
    paint(im, rect(HX0 - 3, top, HX1 + 3, top), WOOD_L)
    paint(im, rect(HX0 + 6, top - 10, HX1 - 6, top - 9), WOOD_D)
    line(HX0 - 3, top, HX0 + 6, top - 10)
    line(HX1 + 3, top, HX1 - 6, top - 10)
    for x in range(HX0 + 4, HX1 - 3, 5):
        paint(im, rect(x, top - 9, x, top - 1), WOOD)
    return outline(im)


def townhall(stage):
    if stage == 1:
        return [hall_base(), stones(24, 75, 3), planks(55, 75, 3, 10), crate(14, 76)]
    if stage == 2:
        return [hall_base(), hall_walls(28, False), hall_rafters(), scaffold(HX1 - 10, HX1 + 2, 26, 60, 2, ladder=True), sacks(58, 76)]
    return [hall_base(), hall_walls(), hall_roof(), hall_cupola(), pennant(CX + 1, 2, RED, 6)]


# ------------------------------------------------------------------ the pictures
def stage_picture(project, stage, snow=False):
    """One stage of one project (stage 0 is the same for all): W x H, its foot on the plot's front edge. (The pieces
    of tools/art/townlot.py are drawn on its bigger canvas, at this one's numbers: laid here, they keep their place.)"""
    if stage == 0:
        parts = [planks(34, 70), crate(52, 69)]
    elif project == 'townhall':
        parts = townhall(stage)
    else:
        parts = townlot.BUILDS[project](stage)
    rope = [stakes()] if stage < 3 else []
    out = lay(plot(), *rope, *parts, board(stage))
    if snow:
        out = winter.snowy(out, 2, where=lambda x, y: not (4 <= x <= 19 and 49 <= y <= 62), dirt=True)     # (the plan stays blue)
    return out


def sprite_name(project, stage, snow=False):
    return ('townside-0' if stage == 0 else f'townside-{project}-{stage}') + ('-snow' if snow else '')


def pictures(snow=False):
    """Every picture of the lot in the side lot: { sprite name: Img } (stage 0 once, shared)."""
    out = {sprite_name(None, 0, snow): stage_picture(None, 0, snow)}
    for p in PROJECTS:
        for k in range(1, STAGES):
            out[sprite_name(p, k, snow)] = stage_picture(p, k, snow)
    return out


def stages():
    """What js/data/townbuilt.js says of them: { project: [sprite of stage 0, 1, 2, 3] } (`-snow` added in winter)."""
    return {p: [sprite_name(p, k) for k in range(STAGES)] for p in PROJECTS}


if __name__ == '__main__':
    root = os.path.normpath(os.path.join(HERE, '..', '..'))
    cobble = Img(W, H, '#b7b0a2')
    for y in range(H):
        for x in range(W):
            if y % 4 == 3 or (x + ((y // 4) % 2) * 3) % 6 == 5:
                cobble.p[y][x] = hx('#8f887e')
    items, labels = [], []
    for snow in (False, True):
        for name, img in pictures(snow).items():
            items.append(lay(cobble, img))
            labels.append(name.replace('townside-', '')[:16])
    out = os.path.join(root, 'build', 'sheets', 'townside.png')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    sheet(items, 10, pad=4, labels=labels).save(out, 4)
    print(out)
