"""The inside of the Plaza's blacksmith: a room the player walks around in, read like the pet shop.

One room seen from above and a little from the front: a back wall of soot-dark brick with tools hung on it, a floor of
grey flagstones and the door in the wall nearest to us. At the back the furnace, its fire alive, and the smith at the
anvil (who swings the hammer when something is made or upgraded: js/ui/smithy.js puts the anvil-hit picture up); on the
right the grindstone, its wheel turning; between them the bellows and the quenching trough. On the floor eight stands,
four a side of the runner, each with one of the day's pieces of equipment on it in miniature (js/game/smithy.js stockOf;
js/ui/smithy.js puts the right picture up): a weapon on a rack, a cloak or armour on a dummy, a shield, a ring or a charm
on a stump. The miniatures are cut out of the cards' own pictures (tools/art/build.py: the pixels of the thing, not of its
backdrop) at half size. By the door the bins of the ores it is paid in, coal, a workbench with a vice, a chalk sign.
No menu: one walks up to a thing.

build() draws the pictures into assets/smithy/, writes js/data/smithy.js and a picture of the whole room into build/sheets/.
"""
import json
import os
import sys

from px import Img, blend, lcg, text
from world import CELL, GOLD, GOLD_D, GOLD_L, WOOD, WOOD_D, WOOD_L, cast, crop, ell, fit, outline, paint, rect, shade, strip
from library import door
import casinoroom as R
import herodata

HERE = os.path.dirname(os.path.abspath(__file__))

W, H = 352, 352
MID = W // 2
ROOM = (24, 24, 327, 335)
WALL = 6
BACK_TOP, BACK_FOOT = 28, 72
CORE = (ROOM[0], ROOM[1], ROOM[2] + 1, ROOM[3] + 1)
FLOOR = (36, 78, 316, 327)
DOOR = (MID - 11, MID + 10)
SPAWN = (MID, ROOM[3] - 23)
DARK = '#121016'

STAND = (28, 40)                        # a stand with its piece on it: every picture of one this size, so they swap
STAND_ROWS = (196,)                     # where the feet of the row of stands are
STAND_COLS = (60, 90, 120, 150, 202, 232, 262, 292)       # the middle of each stand: four a side of the runner
PLATFORMS = ((42, 167), (185, 310))     # the raised stone slab each four stand on (x from, to)
# what each piece stands on: a weapon on a rack, what is worn on a dummy (a helm on its head), the rest on a stump
DUMMY = {'ash_cloak', 'feather_cloak', 'cloud_cape', 'magma_plate', 'bark_vest', 'kelp_wrap', 'stone_helm'}
STUMP = {'coal_gauntlet', 'coral_shield', 'wave_buckler', 'ironbark_shield', 'pearl_ring', 'cloud_charm', 'storm_crown',
         'elemental_totem', 'phoenix_plume'}
SMITH = dict(hair='buzz', hairc='black', skin='brown', top='apron', pants='black', boots='leather')
ANVIL_AT, ANVIL_SPOT = (146, 40), (178, 112)
GRIND_AT, GRIND_SPOT = (258, 60), (276, 118)
FURNACE_AT = (40, 22)
STRIPS = {'anvil': (4, 650), 'anvil-hit': (4, 650), 'grind': (4, 160), 'furnace': (4, 180), 'bellows': (4, 260)}
TO = {'door': 'plaza'}
UNDER = {'door'}
# what stands about for the look of it, (sprite, at)
DECOR = (('trough', (212, 78)), ('ores', (42, 248)), ('coal', (124, 262)), ('workbench', (250, 244)), ('ingots', (212, 262)),
         ('chalk', (196, 290)), ('firewood', (40, 96)), ('sacks', (78, 94)), ('tools', (294, 108)))
BELLOWS_AT = (104, 56)

STONE, STONE_B, STONE_L, STONE_D = '#7c7a86', '#6e6c78', '#97949f', '#4e4c58'
BRICK, BRICK_B, BRICK_L, MORTAR = '#5a3a34', '#4c302c', '#74504a', '#2e2024'
TOP, TOP_L, TOP_D = '#3a2a24', '#56403a', '#22160f'
IRON, IRON_L, IRON_D = '#5f6070', '#9aa0b4', '#33343f'
FIRE = ('#ffe48a', '#ffb43a', '#f0662a', '#b8321e')
CLOTH, CLOTH_L, CLOTH_D = '#8a2a2a', '#b04a3a', '#5a1a1a'


# ------------------------------------------------------------------ the room
def land():
    """The floor and the walls: one full picture."""
    g = Img(W, H, DARK)
    x0, y0, x1, y1 = ROOM
    for y in range(BACK_FOOT + 1, y1 + 1):                                       # the floor: big grey flagstones
        row = (y - BACK_FOOT - 1) // 14
        for x in range(x0, x1 + 1):
            col = (x + (row % 2) * 11) // 22
            c = STONE if (row + col) % 3 else STONE_B
            if (y - BACK_FOOT - 1) % 14 == 13 or (x + (row % 2) * 11) % 22 == 0:
                c = STONE_D
            elif (y - BACK_FOOT - 1) % 14 == 0:
                c = STONE_L
            g.put(x, y, c)
    rnd = lcg(9)
    for _ in range(260):                                                          # soot and chips on the stones
        x, y = x0 + int(next(rnd) * (x1 - x0)), BACK_FOOT + 2 + int(next(rnd) * (y1 - BACK_FOOT - 3))
        if g.p[y][x][:3] != tuple(int(STONE_D[i:i + 2], 16) for i in (1, 3, 5)):
            g.p[y][x] = blend(g.p[y][x], '#2a2630', .25)
    rx0, rx1 = MID - 8, MID + 7                                                    # the runner from the door: a worn red cloth
    paint(g, rect(rx0, BACK_FOOT + 40, rx1, y1 - WALL), CLOTH)
    for x in (rx0, rx1):
        paint(g, rect(x, BACK_FOOT + 40, x, y1 - WALL), CLOTH_D)
    for y in range(BACK_FOOT + 44, y1 - WALL, 8):
        paint(g, rect(rx0 + 3, y, rx1 - 3, y), CLOTH_L)
    # the raised slabs the stands are on: darker stone, a lit front edge
    base = STAND_ROWS[0]
    for px0, px1 in PLATFORMS:
        paint(g, rect(px0, base - 14, px1, base + 4), STONE_D)
        paint(g, rect(px0 + 1, base - 13, px1 - 1, base + 2), '#5c5a66')
        for x in range(px0 + 1, px1, 10):
            paint(g, rect(x, base - 13, x, base + 2), STONE_D)
        paint(g, rect(px0, base + 3, px1, base + 4), STONE_L)
        paint(g, rect(px0, base + 5, px1, base + 6), '#3a3844')
    # the glow of the furnace on the floor in front of it
    fx, fy = FURNACE_AT[0] + 30, BACK_FOOT + 6
    for y in range(BACK_FOOT + 1, BACK_FOOT + 40):
        for x in range(x0 + WALL, x0 + 120):
            d = ((x - fx) / 60) ** 2 + ((y - fy) / 30) ** 2
            if d < 1:
                g.p[y][x] = blend(g.p[y][x], '#ff9a3a', .22 * (1 - d))
    for y in range(BACK_FOOT + 1, BACK_FOOT + 5):                                  # a soft shadow under the back wall
        for x in range(x0 + WALL, x1 - WALL + 1):
            if y < BACK_FOOT + 3 or (x + y) % 2 == 0:
                g.p[y][x] = blend(g.p[y][x], '#100c10', .35)

    # the back wall: soot-dark brick, a stone footing
    for y in range(BACK_TOP, BACK_FOOT + 1):
        row = (y - BACK_TOP) // 5
        for x in range(x0, x1 + 1):
            c = BRICK if (x // 11 + row) % 3 else BRICK_B
            if (y - BACK_TOP) % 5 == 4 or (x + (row % 2) * 5) % 11 == 0:
                c = MORTAR
            elif (y - BACK_TOP) % 5 == 0:
                c = BRICK_L
            g.put(x, y, c)
    paint(g, rect(x0, BACK_FOOT - 6, x1, BACK_FOOT), STONE_D)
    paint(g, rect(x0, BACK_FOOT - 6, x1, BACK_FOOT - 6), STONE)
    # tools on the wall: tongs, hammers, a saw, horseshoes
    for k, tx in enumerate(range(112, 146, 8)):
        paint(g, rect(tx, 36, tx + 1, 54), WOOD_D if k % 2 else WOOD)               # handles
        paint(g, rect(tx - 2, 34, tx + 3, 37), IRON_L if k % 2 else IRON)          # heads
        paint(g, {(tx, 33)}, '#2a2630')
    for k, hx in enumerate((206, 220, 234)):                                       # horseshoes
        paint(g, {(hx + i, 40) for i in range(1, 5)} | {(hx, 41 + i) for i in range(5)} | {(hx + 5, 41 + i) for i in range(5)}, IRON_L)
        paint(g, {(hx + 2, 39)}, '#2a2630')
    # a plaque: two swords crossed behind a round shield
    shade(g, rect(286, 32, 318, 58), WOOD_D, WOOD, '#24160e')
    for k in range(22):
        paint(g, {(290 + k, 35 + k), (291 + k, 35 + k)}, IRON_L)
        paint(g, {(313 - k, 35 + k), (314 - k, 35 + k)}, IRON_L)
    paint(g, rect(288, 52, 294, 53) | rect(310, 52, 316, 53), GOLD_D)
    shade(g, ell(302, 45, 7, 7), CLOTH, CLOTH_L, CLOTH_D)
    paint(g, ell(302, 45, 7, 7) - ell(302, 45, 5.8, 5.8), GOLD)
    paint(g, ell(302, 45, 2, 2), GOLD_L)
    # a lantern hung by the sign, its light on the bricks
    for y in range(BACK_TOP, BACK_FOOT - 6):
        for x in range(250, 282):
            d = ((x - 266) / 16) ** 2 + ((y - 46) / 14) ** 2
            if d < 1:
                g.p[y][x] = blend(g.p[y][x], '#ffb45a', .28 * (1 - d))
    paint(g, rect(265, 34, 266, 39), IRON_D)
    paint(g, rect(263, 40, 268, 48), IRON_D)
    paint(g, rect(264, 41, 267, 47), '#ffd27a')
    paint(g, rect(264, 41, 265, 43), '#fff2c0')
    # a sign: SMITHY on a plank
    paint(g, rect(204, 52, 246, 62), WOOD_D)
    paint(g, rect(205, 53, 245, 61), WOOD_L)
    text(g, 213, 55, 'SMITHY', '#3a2416')

    # the walls' tops
    for box in ((x0, y0, x1, BACK_TOP - 1), (x0, y0, x0 + WALL - 1, y1), (x1 - WALL + 1, y0, x1, y1), (x0, y1 - WALL + 1, x1, y1)):
        paint(g, rect(*box), TOP)
    paint(g, rect(x0, y0, x1, y0) | rect(x0, y0, x0, y1), TOP_L)
    paint(g, rect(x0 + WALL - 1, BACK_TOP, x0 + WALL - 1, y1 - WALL), TOP_D)
    paint(g, rect(x1 - WALL + 1, BACK_TOP, x1 - WALL + 1, y1 - WALL), TOP_L)
    paint(g, rect(x1, y0, x1, y1) | rect(x0, y1, x1, y1), TOP_D)
    paint(g, rect(x0 + WALL, y1 - WALL + 1, x1 - WALL, y1 - WALL + 1), TOP_L)
    paint(g, rect(x0, BACK_TOP - 1, x1, BACK_TOP - 1), WOOD_D)
    for y in range(BACK_TOP + 8, y1 - WALL, 18):                                 # iron studs along the side walls' tops
        for x in (x0 + 2, x1 - 3):
            paint(g, rect(x, y, x + 1, y + 1), IRON_L)
    # the doorway
    paint(g, rect(DOOR[0], y1 - WALL + 1, DOOR[1], y1), '#e9d9a8')
    paint(g, rect(DOOR[0], y1 - WALL + 1, DOOR[0] + 1, y1) | rect(DOOR[1] - 1, y1 - WALL + 1, DOOR[1], y1), WOOD_D)
    for y in range(y1 + 1, y1 + 7):
        for x in range(DOOR[0] + 2 + (y - y1), DOOR[1] - 1 - (y - y1)):
            if y < y1 + 3 or (x + y) % 2 == 0:
                g.put(x, y, blend('#e9d9a8', DARK, (y - y1) / 8))
    return g, Img(W, H)


# ------------------------------------------------------------- what stands in it
def furnace_frame(i):
    """The furnace: a brick hood up to the ceiling, a mouth of fire (it moves: `i` of 4), coals glowing, bellows by it."""
    im = Img(64, 58)
    hood = {(x, y) for y in range(0, 26) for x in range(14 - y // 3, 50 + y // 3)}
    for x, y in hood:
        c = BRICK if (x // 6 + y // 4) % 3 else BRICK_B
        if y % 4 == 3 or (x + (y // 4) * 3) % 6 == 0:
            c = MORTAR
        im.put(x, y, c)
    shade(im, rect(4, 26, 59, 54), STONE, STONE_L, STONE_D)                     # the stone hearth
    paint(im, rect(4, 26, 59, 27), STONE_L)
    mouth = ell(31.5, 40, 17, 11) & rect(10, 30, 53, 50)
    paint(im, mouth, '#2a1014')
    rnd = lcg(31 + i * 17)
    for x, y in sorted(mouth):                                                     # the fire, from white-hot at its heart out
        d = ((x - 31.5) / 16) ** 2 + ((y - 46) / 12) ** 2
        flick = next(rnd) * .35
        k = 0 if d + flick < .35 else 1 if d + flick < .7 else 2 if d + flick < 1.05 else 3
        if y < 34 + (i + x) % 3 and k < 2:
            k += 1
        im.put(x, y, FIRE[k])
    for x in range(12, 52, 3):                                                     # coals along its foot
        paint(im, {(x, 50), (x + 1, 50)}, '#ffb43a' if (x + i) % 2 else '#b8321e')
    paint(im, rect(6, 54, 57, 57), STONE_D)
    for k, (sx, sy) in enumerate(((24, 20), (36, 14), (30, 8))):                   # sparks going up the flue
        if (k + i) % 2 == 0:
            paint(im, {(sx + (i % 2), sy - i)}, '#ffe48a')
    return outline(im)


def smith_frame(pose):
    """The smith at the anvil, seen from the side (the anvil on the right). `pose`: 'rest' / 'breathe' (the hammer down by the
    side), 'up' (raised over the head), 'hit' (on the hot iron, sparks flying), 'after'."""
    out = Img(64, 46)
    body = herodata.figure(**SMITH, view='side')
    by = 16 if pose != 'breathe' else 17
    who = Img(20, 30)
    who.paste(body, 0, 1 if pose != 'breathe' else 2)
    out.paste(outline(who), 2, 14)
    hx, hy = 13, 36                                                               # the hand
    ham = Img(64, 46)                                                             # the hammer, outlined on its own so it reads
    if pose == 'up':
        paint(ham, {(hx + k // 4, hy - k) for k in range(0, 13)} | {(hx + 1 + k // 4, hy - k) for k in range(0, 13)}, WOOD)
        paint(ham, rect(hx + 1, hy - 19, hx + 9, hy - 13), IRON_L)
        paint(ham, rect(hx + 1, hy - 13, hx + 9, hy - 13), IRON_D)
    elif pose in ('hit', 'after'):
        paint(ham, {(hx + k, hy - k // 3) for k in range(0, 11)} | {(hx + k, hy + 1 - k // 3) for k in range(0, 11)}, WOOD)
        paint(ham, rect(hx + 10, hy - 10, hx + 16, hy - 3), IRON_L)
        paint(ham, rect(hx + 10, hy - 3, hx + 16, hy - 3), IRON_D)
    else:
        paint(ham, rect(hx, hy, hx + 1, hy + 4), WOOD)
        paint(ham, rect(hx - 3, hy + 5, hx + 4, hy + 8), IRON_L)
    # the anvil: dark iron, its horn towards the smith, on a squat foot; a bar on it, glowing while it is worked
    anvil = Img(64, 46)
    paint(anvil, rect(24, 34, 50, 37) | rect(18, 35, 24, 36) | {(17, 35)}, IRON)
    paint(anvil, rect(24, 34, 50, 34) | rect(18, 35, 24, 35), IRON_L)
    paint(anvil, rect(30, 38, 44, 40), IRON_D)
    paint(anvil, rect(26, 41, 48, 44), IRON)
    paint(anvil, rect(26, 41, 48, 41), IRON_L)
    hot = pose in ('up', 'hit', 'after')
    paint(anvil, rect(23, 32, 34, 33), '#ffb43a' if hot else '#8a8f9e')
    paint(anvil, rect(24, 32, 33, 32), '#ffe48a' if hot else IRON_L)
    out.paste(outline(anvil), 0, 0)
    out.paste(outline(ham), 0, 0)
    if pose == 'hit':                                                              # sparks off the strike
        for sx, sy in ((20, 27), (34, 24), (38, 28), (18, 31), (40, 31), (22, 22), (36, 20), (43, 26)):
            paint(out, {(sx, sy)}, '#ffe48a')
        paint(out, {(35, 26), (21, 25), (39, 23)}, '#fff6d0')
    elif pose == 'after':
        for sx, sy in ((19, 24), (41, 22), (37, 17)):
            paint(out, {(sx, sy)}, '#ffb43a')
    return out


def grind_frame(i):
    """The grindstone: a round stone wheel on a wooden frame, a treadle; the wheel turns (`i` of 4)."""
    im = Img(36, 46)
    shade(im, rect(4, 26, 31, 30), WOOD, WOOD_L, WOOD_D)                          # the frame
    for x in (6, 27):
        shade(im, rect(x, 30, x + 2, 44), WOOD, WOOD_L, WOOD_D)
    paint(im, rect(6, 40, 29, 41), WOOD_D)                                         # the treadle bar
    wheel = ell(17.5, 16, 12.5, 12.5)
    shade(im, wheel, '#b9b4a8', '#dcd8cc', '#86827a')
    paint(im, ell(17.5, 16, 12.5, 12.5) - ell(17.5, 16, 11, 11), '#6e6a62')
    for k in range(4):                                                             # marks on its face, where the turn puts them
        import math
        a = (k / 4 + i / 16) * 2 * math.pi
        px_, py_ = round(17.5 + 7 * math.cos(a)), round(16 + 7 * math.sin(a))
        paint(im, {(px_, py_), (px_ + 1, py_)}, '#86827a')
    paint(im, ell(17.5, 16, 2, 2), IRON_D)
    paint(im, rect(2, 22, 33, 24), '#4a86a8')                                     # a trough of water under it
    paint(im, rect(3, 22, 32, 22), '#8fd0ea')
    if i % 2 == 0:
        paint(im, {(30, 6), (32, 4)}, '#ffe48a')                                    # a spark off the edge
    return outline(im)


def stand(kind):
    """An empty stand (STAND): an oak pole on a round iron foot, and what holds the piece on top of it: 'rack' an iron
    fork (a weapon), 'dummy' a shoulder bar and a knob of a head (what is worn), 'stump' a little round plate (the rest)."""
    w, h = STAND
    im = Img(w, h)
    cx = w // 2
    shade(im, ell(cx - .5, h - 3, 9, 2.5), IRON, IRON_L, IRON_D)
    shade(im, rect(cx - 1, 20, cx, h - 4), WOOD, WOOD_L, WOOD_D)
    if kind == 'rack':
        paint(im, rect(cx - 5, 20, cx + 4, 21) | rect(cx - 5, 16, cx - 4, 21) | rect(cx + 3, 16, cx + 4, 21), IRON_L)
    elif kind == 'dummy':
        shade(im, rect(cx - 8, 12, cx + 7, 14), WOOD, WOOD_L, WOOD_D)
        shade(im, rect(cx - 1, 6, cx, 12), WOOD, WOOD_L, WOOD_D)
        shade(im, ell(cx - .5, 5, 3, 3), '#c8a070', '#e0c090', '#8a6a44')
    else:
        shade(im, ell(cx - .5, 20, 7, 2), WOOD, WOOD_L, WOOD_D)
        paint(im, ell(cx - .5, 19.5, 5, 1.2), CLOTH)
    return outline(im)


def kind_of(item):
    return 'dummy' if item in DUMMY else 'stump' if item in STUMP else 'rack'


def display(item, mini):
    """A stand with a piece on it, its miniature (a cut-out of the card at half size): a weapon in the fork, what is worn
    hung from the shoulders (a helm on the head), the rest standing on the plate."""
    kind = kind_of(item)
    im = stand(kind)
    x = (STAND[0] - mini.w) // 2
    if kind == 'rack':
        y = 19 - mini.h * 2 // 3
    elif kind == 'dummy':
        y = 6 - mini.h // 2 if item == 'stone_helm' else 10
    else:
        y = 21 - mini.h
    im.paste(mini, x, max(0, y))
    return im


def miniatures():
    """Each piece of equipment the racks may hold, cut out of its card picture at half size: {id: Img}."""
    import build
    from world import cut_out, halve
    cards = build.all_cards()
    out = {}
    for item in sorted(c['id'] for c in _equipment()):
        art, _, subject = build.draw(item, cards[item])
        out[item] = halve(cut_out(art, subject))
    return out


def _equipment():
    """The equipment the racks sell (js/data/cards.js: of the rarities of js/data/tuning/smithy.js mix), read from the
    game's own data by node."""
    import subprocess
    root = os.path.dirname(os.path.dirname(HERE))
    code = ("import('./js/data/cards.js').then(async ({ CARDS }) => { const { T } = await import('./js/data/tuning.js');"
            " console.log(JSON.stringify(Object.values(CARDS).filter((c) => c.kind === 'equipment' && c.rarity in T.smithy.mix)"
            ".map((c) => ({ id: c.id })))); })")
    node = os.environ.get('DG_NODE', os.path.join(os.path.dirname(root), '.tools', 'node', 'bin', 'node'))
    return json.loads(subprocess.run([node, '-e', code], cwd=root, capture_output=True, text=True, check=True).stdout)


def bellows_frame(i):
    """The bellows by the furnace: a leather wedge between two boards, its nozzle in the fire on the left, its handles on the
    right; it pumps (`i` of 4: the boards close and open)."""
    im = Img(36, 24)
    gap = (5, 3, 1, 3)[i]
    mid = 13
    for x in range(8, 33):                                                         # the bag: wider towards the handles
        half = 1 + (x - 8) * gap / 24
        for y in range(round(mid - half), round(mid + half) + 1):
            im.put(x, y, '#9a6a3e' if y < mid else '#7a4a2a')
        if x % 4 == 0:
            paint(im, {(x, round(mid - half)), (x, round(mid + half))}, '#4e2c18')
    top = {(x, round(mid - 1 - (x - 8) * gap / 24) - 1) for x in range(8, 34)}
    bottom = {(x, round(mid + 1 + (x - 8) * gap / 24) + 1) for x in range(8, 34)}
    paint(im, top | {(x, y + 1) for x, y in top}, WOOD_L)                          # the boards
    paint(im, bottom | {(x, y - 1) for x, y in bottom}, WOOD_D)
    paint(im, rect(1, mid - 1, 8, mid + 1), IRON)                                  # the nozzle
    paint(im, rect(1, mid - 1, 8, mid - 1), IRON_L)
    for (x, y) in (max(top), max(bottom)):                                         # the handles
        paint(im, rect(x, y - 1, x + 2, y + 1), WOOD)
    shade(im, rect(14, 20, 16, 23) | rect(27, 20, 29, 23), WOOD, WOOD_L, WOOD_D)    # a little trestle under it
    paint(im, rect(13, 19, 30, 19), WOOD_D)
    return outline(im)


def tools():
    """A stand of tools: tongs, hammers and a poker hung on an iron frame."""
    im = Img(26, 40)
    paint(im, rect(2, 6, 23, 7), IRON_D)
    for x in (3, 22):
        paint(im, rect(x, 6, x + 1, 37), IRON_D)
    paint(im, rect(0, 37, 25, 39), IRON)
    for k, x in enumerate((6, 11, 16)):
        paint(im, rect(x, 8, x, 24 + k * 3), WOOD if k != 1 else IRON_L)
        if k == 1:                                                                  # tongs: two arms
            paint(im, rect(x + 1, 8, x + 1, 26), IRON_L)
        else:
            paint(im, rect(x - 2, 24 + k * 3, x + 2, 27 + k * 3), IRON_L)            # a hammer's head
    paint(im, rect(20, 8, 20, 30), IRON_L)                                           # a poker
    paint(im, {(19, 30), (19, 31)}, IRON_L)
    return outline(im)


def trough():
    """The quenching trough: water in a long wooden box, steam off it."""
    im = Img(36, 22)
    shade(im, rect(1, 8, 34, 20), WOOD, WOOD_L, WOOD_D)
    paint(im, rect(1, 12, 34, 12) | rect(1, 18, 34, 18), IRON_D)
    paint(im, rect(3, 8, 32, 10), '#3a6e8a')
    paint(im, rect(5, 8, 20, 8), '#8fd0ea')
    paint(im, {(9, 5), (10, 4), (10, 2), (18, 6), (19, 4), (26, 5), (25, 3)}, '#dfe6ee')
    paint(im, rect(28, 4, 29, 9), IRON_L)                                           # tongs left in it
    paint(im, rect(31, 3, 32, 9), IRON_L)
    return outline(im)


def ores():
    """Bins of the ores the smith is paid in: copper, iron, tin, gold; a scoop in one."""
    im = Img(80, 30)
    for k, (ore, hi) in enumerate((('#c8783a', '#e8a060'), ('#7a8090', '#b4bac8'), ('#b8c0cc', '#eef2f8'), (GOLD, GOLD_L))):
        x = 1 + k * 20
        shade(im, rect(x, 12, x + 17, 28), WOOD, WOOD_L, WOOD_D)
        paint(im, rect(x + 2, 14, x + 15, 26), WOOD_D)
        heap = ell(x + 8.5, 13, 7.5, 4) & rect(x + 1, 8, x + 16, 14)
        rnd = lcg(5 + k)
        for px_, py_ in sorted(heap):
            im.put(px_, py_, hi if next(rnd) < .35 else ore if next(rnd) < .8 else blend(ore, '#000000', .35))
        paint(im, rect(x + 2, 20, x + 15, 21), IRON_D)
    paint(im, {(50 + k, 9 - k // 2) for k in range(8)}, WOOD_L)                     # a scoop
    paint(im, rect(46, 9, 50, 11), IRON_L)
    return outline(im)


def workbench():
    """A workbench: a vice at one end, tongs and a file, a half-made blade, a horseshoe."""
    im = Img(62, 38)
    shade(im, rect(0, 14, 61, 19), WOOD, WOOD_L, WOOD_D)
    for x in (2, 55):
        shade(im, rect(x, 20, x + 4, 37), WOOD, WOOD_L, WOOD_D)
    paint(im, rect(4, 30, 57, 31), WOOD_D)
    shade(im, rect(48, 6, 57, 13), IRON, IRON_L, IRON_D)                            # the vice
    paint(im, rect(44, 9, 48, 10), IRON_L)
    paint(im, rect(52, 2, 53, 6), IRON_L)
    paint(im, rect(8, 12, 30, 13), '#b8bcc8')                                       # a blade, not finished
    paint(im, rect(8, 12, 30, 12), '#e8ecf4')
    paint(im, {(31, 12), (31, 13), (32, 13)}, '#b8bcc8')
    paint(im, rect(4, 12, 7, 13), WOOD_D)
    paint(im, {(36 + k, 12) for k in range(3)} | {(35, 11), (39, 11), (35, 10), (39, 10)}, IRON_L)       # a horseshoe
    paint(im, rect(14, 22, 30, 23), IRON_D)                                         # tongs on a hook under it
    paint(im, rect(12, 33, 38, 37), '#2a2830')                                      # scraps on the floor
    paint(im, {(14, 33), (20, 34), (27, 33), (33, 35)}, '#8a8f9e')
    return outline(im)


def chalk():
    """A chalk sign on legs: what is new today."""
    im = Img(26, 32)
    shade(im, rect(1, 0, 24, 21), WOOD, WOOD_L, WOOD_D)
    paint(im, rect(3, 2, 22, 19), '#26302a')
    text(im, 5, 4, 'NEW', '#e8e8e0')
    text(im, 3, 11, 'TODAY', '#ffd24a')
    for x in (3, 20):
        shade(im, rect(x, 22, x + 2, 31), WOOD, WOOD_L, WOOD_D)
    return outline(im)


def firewood():
    """Logs stacked for the furnace, their cut ends to us."""
    im = Img(34, 20)
    for k, (cx, cy) in enumerate(((6, 15), (14, 15), (22, 15), (30, 15), (10, 9), (18, 9), (26, 9), (14, 3), (22, 3))):
        shade(im, ell(cx, cy, 4, 3.5), WOOD, WOOD_L, WOOD_D)
        paint(im, ell(cx, cy, 2.2, 1.8), '#c8a070')
        paint(im, {(cx, cy)}, '#8a6a44')
    return outline(im)


def sacks():
    """Sacks of charcoal against the wall, one open."""
    im = Img(24, 30)
    for k, (x, y) in enumerate(((1, 8), (11, 10))):
        shade(im, rect(x, y + 4, x + 11, y + 19), '#a08a62', '#c0aa80', '#6e5a3c')
        paint(im, rect(x + 2, y, x + 9, y + 4), '#a08a62')
        paint(im, rect(x + 3, y + 3, x + 8, y + 3), '#6e5a3c')
    paint(im, ell(16.5, 10, 4, 2), '#2a2830')
    paint(im, {(15, 9), (17, 10)}, '#4a4856')
    return outline(im)


def ingots():
    """Bars of iron and copper stacked crosswise, ready to be worked."""
    im = Img(34, 22)
    for row, (y, colour, hi) in enumerate(((16, '#7a8090', '#b4bac8'), (11, '#c8783a', '#e8a060'), (6, '#7a8090', '#b4bac8'))):
        for k in range(3 - row % 2):
            x = 2 + k * 10 + (5 if row % 2 else 0)
            shade(im, rect(x, y, x + 8, y + 4), colour, hi, blend(colour, '#000000', .4))
    return outline(im)


def coal():
    """A heap of coal with a shovel in it."""
    im = Img(36, 22)
    heap = ell(17.5, 16, 16, 7) & rect(0, 9, 35, 21)
    paint(im, heap, '#2a2830')
    rnd = lcg(4)
    for _ in range(40):
        im.put(3 + int(next(rnd) * 29), 11 + int(next(rnd) * 9), '#4a4856' if next(rnd) < .6 else '#1a1820')
    paint(im, {(25 + k, 13 - k) for k in range(8)}, WOOD)
    paint(im, rect(20, 13, 25, 16), IRON_L)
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

    k = 0
    for base in STAND_ROWS:
        for x in STAND_COLS:
            # a stand: the piece on it is put up by the game (an empty rack till then)
            at = (x - STAND[0] // 2, base - STAND[1] + 1)
            place(f'rack_{k}', 'Stand', 'stand-rack', stand('rack'), at, (x, base + 10), whole=True)
            places[f'rack_{k}']['label'] = (x, at[1] - 2)
            k += 1
    place('anvil', 'Smith', 'anvil', strip([smith_frame(p) for p in ('rest', 'rest', 'breathe', 'breathe')]), ANVIL_AT, ANVIL_SPOT)
    places['anvil']['label'] = (ANVIL_AT[0] + 32, ANVIL_AT[1] + 12)
    place('grind', 'Grindstone', 'grind', strip([grind_frame(i) for i in range(4)]), GRIND_AT, GRIND_SPOT)
    place('door', 'Door', 'door', door(), (MID - 12, ROOM[3] - 18), (MID, ROOM[3] - 11), 'down')
    prop('furnace', strip([furnace_frame(i) for i in range(4)]), FURNACE_AT, 4, 180)
    prop('bellows', strip([bellows_frame(i) for i in range(4)]), BELLOWS_AT, 4, STRIPS['bellows'][1])
    drawn = {'trough': trough(), 'ores': ores(), 'coal': coal(), 'workbench': workbench(), 'chalk': chalk(),
             'firewood': firewood(), 'sacks': sacks(), 'ingots': ingots(), 'tools': tools()}
    for sprite, at in DECOR:
        img, at = fit(drawn[sprite], at)
        prop(sprite, img, at)
    return places, props


def feet(places):
    """What may not be stepped on, as boxes (x0, y0, x1, y1) on the floor: the foot of each case, the anvil, the grindstone."""
    out = {'anvil': (ANVIL_AT[0] + 2, ANVIL_AT[1] + 36, ANVIL_AT[0] + 58, ANVIL_AT[1] + 45),
           'grind': (GRIND_AT[0] + 2, GRIND_AT[1] + 36, GRIND_AT[0] + 33, GRIND_AT[1] + 45),
           'furnace': (FURNACE_AT[0] + 2, BACK_FOOT, FURNACE_AT[0] + 61, FURNACE_AT[1] + 57)}
    for base in STAND_ROWS:
        for x in STAND_COLS:
            out[f'stand_{x}_{base}'] = (x - 9, base - 4, x + 8, base)
    return out


HEADER = """\
// The inside of the blacksmith: a room of the Plaza the player walks around in. It is read like the Library
// (js/data/library.js). A place "rack_<n>" is a stand holding the day's n-th piece (js/game/smithy.js stockOf; js/ui/smithy.js
// puts up "gear-<id>", or "stand-<kind>" once it is taken: `gear` says each piece's kind); "anvil" the smith at the anvil
// (pays, makes, upgrades), "grind" the grindstone.
//
// Written by tools/art/build.py (tools/art/smithy.py), which also draws the pictures: change it there.
"""


def build(root, sheets):
    """Draws everything, writes js/data/smithy.js, and returns one line saying what was made."""
    out_dir = os.path.join(root, 'assets', 'smithy')
    os.makedirs(out_dir, exist_ok=True)
    places, props = scene()
    rows = R.walk_rows([p for p in props if p['sprite'] not in ('furnace', 'bellows')], feet(places), FLOOR, (W, H))
    ground, front = land()
    for p in list(places.values()) + props:
        if p['sprite'] in ('door', 'furnace'):
            continue
        cast(ground, p['at'][0] + p['size'][0] / 2, p['base'] + .5, p['size'][0] / 2 + 1, 2.4, .3)
    if not ground.opaque() or (ground.w, ground.h) != (W, H):
        sys.exit('smithy: the floor must be a full picture with no holes')
    reached = R.check_layout(rows, places, SPAWN, CORE, UNDER, 'smithy')
    wanted = {'ground.png': ground, 'front.png': front, 'tile.png': Img(32, 32, DARK),
              'anvil-hit.png': strip([smith_frame(p) for p in ('up', 'hit', 'after', 'rest')])}
    minis = miniatures()
    for kind in ('rack', 'dummy', 'stump'):
        wanted[f'stand-{kind}.png'] = stand(kind)
    for item, mini in minis.items():
        wanted[f'gear-{item}.png'] = display(item, mini)
    for p in list(places.values()) + props:
        wanted[f'{p["sprite"]}.png'] = p['img']
    for name, img in wanted.items():
        img.save(os.path.join(out_dir, name))
    for name in os.listdir(out_dir):
        if name.endswith('.png') and name not in wanted:
            os.remove(os.path.join(out_dir, name))

    out = ground.copy()
    who = outline(herodata.figure(hair='pony', hairc='ginger', top='cream'))
    sample = sorted(minis)[::max(1, len(minis) // 8)]
    todo = [(p['base'], i, crop(p['img'], 0, 0, p['size'][0] - 1, p['size'][1] - 1), p['at']) for i, p in enumerate(list(places.values()) + props)
            if p['sprite'] != 'stand-rack']
    for k, (pid, p) in enumerate(sorted((i, q) for i, q in places.items() if i.startswith('rack_'))):
        todo.append((p['base'], 50 + k, wanted[f'gear-{sample[k % len(sample)]}.png'], p['at']))
    todo.append((SPAWN[1], 99, who, (SPAWN[0] - 10, SPAWN[1] - 27)))
    for _, _, img, at in sorted(todo, key=lambda t: t[:2]):
        out.paste(img, *at)
    out.save(os.path.join(sheets, 'smithy.png'), 3)

    flat = R._flat
    lines = ['    "dir": "smithy"', f'    "size": {flat([W, H])}', f'    "core": {flat(list(CORE))}', f'    "spawn": {flat(list(SPAWN))}',
             f'    "cell": {CELL}', '    "ground": "ground"', '    "front": "front"', '    "tile": "tile"',
             '    "walk": [\n' + ',\n'.join(f'        {flat(v)}' for v in rows) + '\n    ]',
             '    "places": {\n' + ',\n'.join(f'        {json.dumps(k)}: {flat(R._place(v))}' for k, v in places.items()) + '\n    }',
             '    "props": [\n' + ',\n'.join(f'        {flat(R._prop(v))}' for v in props) + '\n    ]',
             '    "gear": ' + json.dumps({item: kind_of(item) for item in sorted(minis)}, separators=(', ', ': '))]
    with open(os.path.join(root, 'js', 'data', 'smithy.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const SMITHY = {\n' + ',\n'.join(lines) + '\n};\n')
    return f'blacksmith {W}x{H}: {len(places)} places, {len(props)} props, {reached} squares to walk on'


if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(HERE))
    sheets = os.path.join(root, 'build', 'sheets')
    os.makedirs(sheets, exist_ok=True)
    print(build(root, sheets))
