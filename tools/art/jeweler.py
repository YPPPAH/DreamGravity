"""The inside of the Plaza's jeweler: a room the player walks around in, read like the blacksmith.

One room seen from above and a little from the front: a back wall of deep teal wallpaper over dark panelling, lamps on it,
a parquet floor and a blue runner from the door. At the back on the left the polishing wheel, turning (gems are polished
there: js/ui/jeweler.js opens its panel); in the middle the jeweler behind a glass counter (pays and makes; puts the
bench-work picture up while making); on the right the crown on a gold pedestal. On the floor six cases, each with a
piece of jewellery in it (its card's own picture, assets/art/<id>.png). By the door a safe, a chair, plants. No menu:
one walks up to a thing.

build() draws the pictures into assets/jeweler/, writes js/data/jeweler.js and a picture of the whole room into build/sheets/.
"""
import json
import math
import os
import sys

from px import Img, blend, lcg, load_png, text
from world import CELL, GOLD, GOLD_D, GOLD_L, WOOD, WOOD_D, WOOD_L, cast, crop, ell, fit, outline, paint, rect, shade, strip
from library import door
import casinoroom as R
import herodata
import jewels

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))

W, H = 352, 400
MID = W // 2
ROOM = (24, 24, 327, 383)
WALL = 6
BACK_TOP, BACK_FOOT = 28, 72
CORE = (ROOM[0], ROOM[1], ROOM[2] + 1, ROOM[3] + 1)
FLOOR = (36, 78, 316, 375)
SPAWN = (MID, ROOM[3] - 23)
DARK = '#100e18'

ART = (48, 36)                          # a card's picture: what a case holds
CASE = (56, 54)                         # a case on its legs
CASES = (('quartz_bracelet', 72, 206), ('amber_amulet', 132, 206), ('ruby_ring', 220, 206), ('sapphire_pendant', 280, 206),
         ('emerald_brooch', 132, 296), ('amethyst_studs', 220, 296))
CROWN_AT = (262, 28)                    # the crown's pedestal (its case on top)
CROWN_SPOT = (290, 142)
JEWELER = dict(hair='buns', hairc='white', skin='fair', top='waistcoat', pants='black', face='roundglasses', neck='pearls')
BENCH_AT, BENCH_SPOT = (MID - 32, 30), (MID, 116)
WHEEL_AT, WHEEL_SPOT = (44, 38), (82, 116)
STRIPS = {'bench': (4, 650), 'bench-work': (4, 260), 'wheel': (4, 120)}
TO = {'door': 'plaza'}
UNDER = {'door'}
DECOR = (('safe', (40, 318)), ('chair', (276, 322)), ('plant', (58, 254)), ('plant', (280, 254)))

PAPER, PAPER_B, PAPER_L = '#24504f', '#1e4544', '#2f6564'
PANEL, PANEL_L, PANEL_D = '#3a2418', '#5a3a26', '#24140c'
OAK, OAK_L, OAK_D = '#9a6a3c', '#b8844e', '#6e4626'
TOP, TOP_L, TOP_D = '#2a1c22', '#46323a', '#160c12'
RUG, RUG_L, RUG_D = '#24407a', '#3a5ca0', '#162a54'
CREAM, CREAM_L, CREAM_D = '#e6dcc4', '#fff6e0', '#b0a488'
MARBLE, MARBLE_L, MARBLE_D = '#d8d4dc', '#f4f2f6', '#a09cac'
IRON, IRON_L, IRON_D = '#4a5060', '#7a8298', '#2a2e3a'


# ------------------------------------------------------------------ the room
def land():
    """The floor and the walls: one full picture."""
    g = Img(W, H, DARK)
    x0, y0, x1, y1 = ROOM
    for y in range(BACK_FOOT + 1, y1 + 1):                                       # the floor: oak parquet, squares of planks
        for x in range(x0, x1 + 1):
            cx, cy = (x - x0) // 12, (y - BACK_FOOT - 1) // 12
            u, v = (x - x0) % 12, (y - BACK_FOOT - 1) % 12
            across = (cx + cy) % 2 == 0
            line = (v % 4 == 3) if across else (u % 4 == 3)
            c = OAK_D if line else (OAK if ((cx * 3 + cy + (v // 4 if across else u // 4)) % 3) else OAK_L)
            if u == 11 or v == 11:
                c = OAK_D
            g.put(x, y, c)
    rx0, rx1 = MID - 12, MID + 11                                                   # the runner from the door: blue, gold edged
    paint(g, rect(rx0, BACK_FOOT + 56, rx1, y1 - WALL), RUG)
    for x in (rx0, rx1):
        paint(g, rect(x, BACK_FOOT + 56, x, y1 - WALL), GOLD_D)
    for x in (rx0 + 2, rx1 - 2):
        paint(g, rect(x, BACK_FOOT + 56, x, y1 - WALL), GOLD)
    paint(g, rect(rx0, BACK_FOOT + 56, rx1, BACK_FOOT + 56), GOLD)
    for y in range(BACK_FOOT + 64, y1 - WALL, 12):                                 # a diamond pattern down it
        paint(g, {(MID + d, y + abs(d) - 3) for d in range(-3, 4)} | {(MID + d, y - abs(d) + 3) for d in range(-3, 4)}, RUG_L)
    for y in range(BACK_FOOT + 1, BACK_FOOT + 5):                                  # a soft shadow under the back wall
        for x in range(x0 + WALL, x1 - WALL + 1):
            if y < BACK_FOOT + 3 or (x + y) % 2 == 0:
                g.p[y][x] = blend(g.p[y][x], '#100c10', .35)

    # the back wall: teal wallpaper with a small pattern, dark panelling below, a gold rail between
    for y in range(BACK_TOP, BACK_FOOT + 1):
        for x in range(x0, x1 + 1):
            c = PAPER_B if x % 8 == 0 else PAPER
            if (x % 8 == 4) and (y - BACK_TOP) % 6 == 3:
                c = PAPER_L
            g.put(x, y, c)
    paint(g, rect(x0, BACK_FOOT - 14, x1, BACK_FOOT), PANEL)
    for x in range(x0 + 4, x1, 20):
        paint(g, rect(x, BACK_FOOT - 11, x + 15, BACK_FOOT - 3), PANEL_D)
        paint(g, rect(x + 1, BACK_FOOT - 10, x + 14, BACK_FOOT - 4), PANEL_L)
        paint(g, rect(x + 2, BACK_FOOT - 9, x + 13, BACK_FOOT - 5), PANEL)
    paint(g, rect(x0, BACK_FOOT - 15, x1, BACK_FOOT - 15), GOLD_L)
    paint(g, rect(x0, BACK_FOOT - 14, x1, BACK_FOOT - 14), GOLD_D)
    # lamps on the wall, their light on the paper
    for lx in (120, 250):
        for y in range(BACK_TOP, BACK_FOOT - 15):
            for x in range(lx - 16, lx + 17):
                d = ((x - lx) / 16) ** 2 + ((y - 40) / 12) ** 2
                if d < 1:
                    g.p[y][x] = blend(g.p[y][x], '#ffd890', .3 * (1 - d))
        paint(g, rect(lx - 1, 42, lx, 47), GOLD_D)
        paint(g, rect(lx - 3, 36, lx + 2, 41), '#fff0c0')
        paint(g, rect(lx - 3, 36, lx + 2, 36) | rect(lx - 3, 41, lx + 2, 41), GOLD)
    # a sign: JEWELER in gold on a dark plaque
    paint(g, rect(192, 34, 239, 43), GOLD_D)
    paint(g, rect(193, 35, 238, 42), '#1a1020')
    text(g, 195, 37, 'JEWELER', '#ffd24a')

    # the walls' tops
    for box in ((x0, y0, x1, BACK_TOP - 1), (x0, y0, x0 + WALL - 1, y1), (x1 - WALL + 1, y0, x1, y1), (x0, y1 - WALL + 1, x1, y1)):
        paint(g, rect(*box), TOP)
    paint(g, rect(x0, y0, x1, y0) | rect(x0, y0, x0, y1), TOP_L)
    paint(g, rect(x0 + WALL - 1, BACK_TOP, x0 + WALL - 1, y1 - WALL), TOP_D)
    paint(g, rect(x1 - WALL + 1, BACK_TOP, x1 - WALL + 1, y1 - WALL), TOP_L)
    paint(g, rect(x1, y0, x1, y1) | rect(x0, y1, x1, y1), TOP_D)
    paint(g, rect(x0 + WALL, y1 - WALL + 1, x1 - WALL, y1 - WALL + 1), TOP_L)
    paint(g, rect(x0, BACK_TOP - 1, x1, BACK_TOP - 1), GOLD_D)
    # the doorway
    d0, d1 = MID - 11, MID + 10
    paint(g, rect(d0, y1 - WALL + 1, d1, y1), '#e9d9a8')
    paint(g, rect(d0, y1 - WALL + 1, d0 + 1, y1) | rect(d1 - 1, y1 - WALL + 1, d1, y1), WOOD_D)
    for y in range(y1 + 1, y1 + 7):
        for x in range(d0 + 2 + (y - y1), d1 - 1 - (y - y1)):
            if y < y1 + 3 or (x + y) % 2 == 0:
                g.put(x, y, blend('#e9d9a8', DARK, (y - y1) / 8))
    return g, Img(W, H)


# ------------------------------------------------------------- what stands in it
def jeweler_frame(pose):
    """The jeweler behind the glass counter, facing us. `pose`: 'rest' / 'breathe', 'up' (a little hammer raised), 'tap'
    (on the piece, a glint), 'shine' (the piece held up, sparkling)."""
    out = Img(64, 48)
    who = Img(20, 30)
    who.paste(herodata.figure(**JEWELER, view='down'), 0, 1 if pose == 'breathe' else 0)
    out.paste(outline(who), 22, 2)
    tool = Img(64, 48)
    if pose == 'up':
        paint(tool, rect(39, 12, 39, 20), WOOD)
        paint(tool, rect(37, 10, 42, 12), GOLD_L)
    elif pose == 'tap':
        paint(tool, {(38 + k, 22 + k // 2) for k in range(6)}, WOOD)
        paint(tool, rect(43, 24, 46, 27), GOLD_L)
    elif pose == 'shine':
        paint(tool, ell(31.5, 13, 3, 3), GOLD)
        paint(tool, ell(31.5, 13, 1.5, 1.5), '#f0506a')
    out.paste(outline(tool), 0, 0)
    # the counter: a dark wood base, a glass top with velvet and trays of stones under it
    counter = Img(64, 48)
    shade(counter, rect(0, 28, 63, 47), PANEL, PANEL_L, PANEL_D)
    paint(counter, rect(2, 30, 61, 37), '#3a1c44')
    for k, gc in enumerate(('#f0506a', '#5a90f4', '#4ad884', '#aa7ef0', '#ffbe4a', '#e8e8f6', '#f0506a', '#5a90f4')):
        paint(counter, rect(5 + k * 7, 32 + k % 2, 6 + k * 7, 33 + k % 2), gc)
    paint(counter, rect(1, 28, 62, 29), '#c8e8f0')
    paint(counter, {(4 + k, 30 + k // 2) for k in range(6)} | {(40 + k, 30 + k // 2) for k in range(5)}, '#e8f6ff')
    paint(counter, rect(0, 38, 63, 38), GOLD)
    for x in range(6, 60, 13):
        paint(counter, rect(x, 41, x + 8, 45), PANEL_D)
    out.paste(outline(counter), 0, 0)
    if pose in ('tap', 'shine'):                                                     # the glint off the piece
        gx, gy = (46, 22) if pose == 'tap' else (32, 8)
        paint(out, {(gx, gy - 2), (gx, gy + 2), (gx - 2, gy), (gx + 2, gy)}, '#fff6c0')
        paint(out, {(gx, gy)}, '#ffffff')
    return out


def wheel_frame(i):
    """The polishing wheel: a felt wheel on a spindle over a workbench, a stone held to it; it turns (`i` of 4)."""
    im = Img(56, 46)
    shade(im, rect(0, 26, 55, 31), WOOD, WOOD_L, WOOD_D)                           # the bench
    for x in (2, 49):
        shade(im, rect(x, 31, x + 4, 45), WOOD, WOOD_L, WOOD_D)
    paint(im, rect(4, 38, 51, 39), WOOD_D)
    shade(im, rect(30, 18, 50, 25), IRON, IRON_L, IRON_D)                         # the motor housing
    paint(im, rect(10, 14, 40, 15), IRON_L)                                        # the spindle
    wheel = ell(14, 14, 9, 11)
    shade(im, wheel, '#e8e0d0', '#fffaf0', '#b0a898')
    for k in range(6):                                                             # the felt's turning marks
        a = (k / 6 + i / 24) * 2 * math.pi
        x, y = round(14 + 6 * math.cos(a)), round(14 + 8 * math.sin(a))
        paint(im, {(x, y)}, '#a8a090')
    paint(im, ell(14, 14, 2, 2), IRON_D)
    paint(im, rect(1, 24, 9, 25), '#5a3a26')                                        # a tray of stones
    for k, c in enumerate(('#f0506a', '#5a90f4', '#4ad884')):
        paint(im, {(2 + k * 3, 23)}, c)
    if i % 2 == 0:                                                                  # a glint where the stone meets the wheel
        paint(im, {(22, 18), (24, 16), (23, 20)}, '#ffffff')
    else:
        paint(im, {(23, 17), (25, 19)}, '#fff6c0')
    return outline(im)


def case(gold=False):
    """A case on four legs: a frame (cream, or gold for the crown), velvet, the piece put in it as its place."""
    w, h = CASE
    face, hi, lo = (GOLD, GOLD_L, GOLD_D) if gold else (CREAM, CREAM_L, CREAM_D)
    im = Img(w, h)
    shade(im, rect(0, 0, w - 1, ART[1] + 5), face, hi, lo)
    paint(im, rect(0, ART[1] + 5, w - 1, ART[1] + 5), GOLD)
    paint(im, rect(3, 3, w - 4, ART[1] + 2), '#2a1830')
    for x in (3, w - 7):
        shade(im, rect(x, ART[1] + 6, x + 3, h - 2), face, hi, lo)
    paint(im, rect(2, ART[1] + 12, w - 3, ART[1] + 13), lo)
    paint(im, rect(1, h - 2, 6, h - 1) | rect(w - 7, h - 2, w - 2, h - 1), GOLD_D)
    return outline(im)


def pedestal():
    """The crown's pedestal: white marble, a gold band, under its gold case."""
    im = Img(56, 104)
    im.paste(case(gold=True), 0, 0)
    shade(im, rect(10, 54, 45, 96), MARBLE, MARBLE_L, MARBLE_D)
    for y in (60, 88):
        paint(im, rect(10, y, 45, y + 1), GOLD)
    paint(im, {(14 + k, 66 + (k * 7) % 18) for k in range(0, 28, 3)}, MARBLE_D)
    shade(im, rect(6, 96, 49, 103), MARBLE, MARBLE_L, MARBLE_D)
    shade(im, rect(6, 50, 49, 54), MARBLE, MARBLE_L, MARBLE_D)
    return outline(im)


def safe():
    """An iron safe with a gold dial."""
    im = Img(32, 36)
    shade(im, rect(1, 4, 30, 34), IRON, IRON_L, IRON_D)
    paint(im, rect(4, 7, 27, 31), IRON_D)
    paint(im, rect(5, 8, 26, 30), IRON)
    shade(im, ell(15.5, 18, 5, 5), GOLD, GOLD_L, GOLD_D)
    paint(im, {(15, 14), (16, 14)}, IRON_D)
    paint(im, rect(22, 16, 23, 21), GOLD_L)
    return outline(im)


def chair():
    """A velvet armchair for whoever waits."""
    im = Img(34, 38)
    shade(im, rect(4, 2, 29, 24), '#6a2a4a', '#8a4466', '#4a1a32')
    shade(im, rect(0, 14, 6, 30) | rect(27, 14, 33, 30), '#6a2a4a', '#8a4466', '#4a1a32')
    shade(im, rect(5, 20, 28, 30), '#7a3456', '#9a5476', '#4a1a32')
    for x in (3, 29):
        paint(im, rect(x, 31, x + 1, 37), GOLD_D)
    for x, y in ((10, 8), (16, 8), (22, 8), (13, 14), (19, 14)):
        paint(im, {(x, y)}, GOLD_L)
    return outline(im)


def plant():
    """A potted palm."""
    im = Img(30, 44)
    shade(im, rect(8, 30, 21, 43), '#c86a3a', '#e08a5a', '#8a4422')
    paint(im, rect(7, 30, 22, 31), GOLD)
    for k, (dx, dy) in enumerate(((-12, -10), (12, -10), (-9, -20), (9, -20), (0, -26), (-13, 0), (13, 0))):
        paint(im, {(15 + round(dx * t / 10), 30 + round(dy * t / 10) - (t * (10 - t)) // 12) for t in range(11)}, '#2a8a4a' if k % 2 else '#3aa85a')
        paint(im, {(15 + round(dx * t / 10) + 1, 30 + round(dy * t / 10) - (t * (10 - t)) // 12) for t in range(3, 11)}, '#1e6a38')
    return outline(im)


def scene():
    """Everything that stands in the room. Returns (places, props): each entry has its picture."""
    places = {}

    def place(pid, name, sprite, img, at, spot, face='up', whole=False, base=None):
        frames, ms = STRIPS.get(sprite, (1, 0))
        if frames == 1 and not whole:
            img, at = fit(img, at)
        wide = img.w // frames
        top = next(y for y, r in enumerate(img.p) if any(c[3] for c in r))
        p = {'name': name, 'sprite': sprite, 'img': img, 'at': at, 'size': (wide, img.h),
             'base': base if base is not None else at[1] if pid in UNDER else at[1] + img.h - 1,
             'spot': spot, 'face': face, 'label': (at[0] + wide // 2, at[1] + top - 1)}
        if frames > 1:
            p.update(frames=frames, ms=ms)
        if pid in TO:
            p['to'] = TO[pid]
        places[pid] = p

    props = []

    def prop(sprite, img, at, frames=1, ms=0):
        p = {'sprite': sprite, 'img': img, 'at': at, 'size': (img.w // frames, img.h), 'base': at[1] + img.h - 1, 'foot': R.PROP_FOOT}
        if frames > 1:
            p.update(frames=frames, ms=ms)
        props.append(p)

    def art(item):
        path = os.path.join(ROOT, 'assets', 'art', f'{item}.png')
        return load_png(path) if os.path.exists(path) else Img(*ART, '#2a1830')

    for item, x, base in CASES:
        at = (x - CASE[0] // 2, base - CASE[1] + 1)
        prop('case', case(), at)
        # the piece: its place over the case's velvet, its card's own picture
        place(f'case_{item}', 'Display case', f'../art/{item}', art(item), (at[0] + 4, at[1] + 3), (x, base + 10), whole=True, base=base + 1)
        places[f'case_{item}']['label'] = (x, at[1] - 1)
    prop('pedestal', pedestal(), CROWN_AT)
    place('case_jewel_crown', 'Crown', '../art/jewel_crown', art('jewel_crown'), (CROWN_AT[0] + 4, CROWN_AT[1] + 3), CROWN_SPOT,
          whole=True, base=CROWN_AT[1] + 104)
    places['case_jewel_crown']['label'] = (CROWN_AT[0] + 28, CROWN_AT[1] - 1)
    place('bench', 'Jeweler', 'bench', strip([jeweler_frame(p) for p in ('rest', 'rest', 'breathe', 'breathe')]), BENCH_AT, BENCH_SPOT)
    places['bench']['label'] = (BENCH_AT[0] + 32, BENCH_AT[1])
    place('wheel', 'Polishing wheel', 'wheel', strip([wheel_frame(i) for i in range(4)]), WHEEL_AT, WHEEL_SPOT)
    place('door', 'Door', 'door', door(), (MID - 12, ROOM[3] - 18), (MID, ROOM[3] - 11), 'down')
    drawn = {'safe': safe(), 'chair': chair(), 'plant': plant()}
    for sprite, at in DECOR:
        img, at = fit(drawn[sprite], at)
        prop(sprite, img, at)
    return places, props


def feet(places):
    """What may not be stepped on, as boxes (x0, y0, x1, y1) on the floor."""
    out = {'bench': (BENCH_AT[0] + 1, BENCH_AT[1] + 38, BENCH_AT[0] + 62, BENCH_AT[1] + 47),
           'wheel': (WHEEL_AT[0] + 1, WHEEL_AT[1] + 36, WHEEL_AT[0] + 54, WHEEL_AT[1] + 45),
           'pedestal': (CROWN_AT[0] + 6, CROWN_AT[1] + 94, CROWN_AT[0] + 49, CROWN_AT[1] + 103)}
    for item, x, base in CASES:
        out[f'case_{item}'] = (x - CASE[0] // 2 + 1, base - 8, x + CASE[0] // 2 - 2, base)
    return out


HEADER = """\
// The inside of the jeweler: a room of the Plaza the player walks around in. It is read like the blacksmith
// (js/data/smithy.js). A place "case_<id>" is a case holding a piece of jewellery (its card's picture); "bench" the jeweler
// at the counter (pays, makes), "wheel" the polishing wheel.
//
// Written by tools/art/build.py (tools/art/jeweler.py), which also draws the pictures: change it there.
"""


def build(root, sheets):
    """Draws everything, writes js/data/jeweler.js, and returns one line saying what was made."""
    out_dir = os.path.join(root, 'assets', 'jeweler')
    os.makedirs(out_dir, exist_ok=True)
    places, props = scene()
    rows = R.walk_rows([p for p in props if p['sprite'] not in ('case', 'pedestal')], feet(places), FLOOR, (W, H))
    ground, front = land()
    for p in list(places.values()) + props:
        if p['sprite'] in ('door',) or p['sprite'].startswith('../'):
            continue
        cast(ground, p['at'][0] + p['size'][0] / 2, p['base'] + .5, p['size'][0] / 2 + 1, 2.4, .3)
    if not ground.opaque() or (ground.w, ground.h) != (W, H):
        sys.exit('jeweler: the floor must be a full picture with no holes')
    reached = R.check_layout(rows, places, SPAWN, CORE, UNDER, 'jeweler')
    wanted = {'ground.png': ground, 'front.png': front, 'tile.png': Img(32, 32, DARK),
              'bench-work.png': strip([jeweler_frame(p) for p in ('up', 'tap', 'up', 'shine')]),
              'empty.png': jewels.velvet()}           # a case whose piece is ordered (js/ui/jeweler.js)
    for p in list(places.values()) + props:
        if not p['sprite'].startswith('../'):
            wanted[f'{p["sprite"]}.png'] = p['img']
    for name, img in wanted.items():
        img.save(os.path.join(out_dir, name))
    for name in os.listdir(out_dir):
        if name.endswith('.png') and name not in wanted:
            os.remove(os.path.join(out_dir, name))

    out = ground.copy()
    who = outline(herodata.figure(hair='pony', hairc='ginger', top='cream'))
    todo = [(p['base'], i, crop(p['img'], 0, 0, p['size'][0] - 1, p['size'][1] - 1), p['at']) for i, p in enumerate(list(places.values()) + props)]
    todo.append((SPAWN[1], 99, who, (SPAWN[0] - 10, SPAWN[1] - 27)))
    for _, _, img, at in sorted(todo, key=lambda t: t[:2]):
        out.paste(img, *at)
    out.save(os.path.join(sheets, 'jeweler.png'), 3)

    flat = R._flat
    lines = ['    "dir": "jeweler"', f'    "size": {flat([W, H])}', f'    "core": {flat(list(CORE))}', f'    "spawn": {flat(list(SPAWN))}',
             f'    "cell": {CELL}', '    "ground": "ground"', '    "front": "front"', '    "tile": "tile"',
             '    "walk": [\n' + ',\n'.join(f'        {flat(v)}' for v in rows) + '\n    ]',
             '    "places": {\n' + ',\n'.join(f'        {json.dumps(k)}: {flat(R._place(v))}' for k, v in places.items()) + '\n    }',
             '    "props": [\n' + ',\n'.join(f'        {flat(R._prop(v))}' for v in props) + '\n    ]']
    with open(os.path.join(root, 'js', 'data', 'jeweler.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const JEWELER = {\n' + ',\n'.join(lines) + '\n};\n')
    return f'jeweler {W}x{H}: {len(places)} places, {len(props)} props, {reached} squares to walk on'


if __name__ == '__main__':
    sheets = os.path.join(ROOT, 'build', 'sheets')
    os.makedirs(sheets, exist_ok=True)
    print(build(ROOT, sheets))
