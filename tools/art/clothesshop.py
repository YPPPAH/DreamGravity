"""The inside of the Plaza's clothes shop: a room the player walks around in, read like the Library.

One long room seen from above and a little from the front: a back wall of striped paper with bolts of cloth on
shelves, a floor of cream tiles and the door in the wall nearest to us. On the left the hats, each on its
stand; on the right the capes, each on a dummy seen from behind, and the tops on dummies facing us; nearest
the door the hairstyles on wooden heads, and a barber's chair. By the back wall the mirror and the counter
with the tailor. A stand whose thing the player has on is drawn empty (js/ui/clothes.js): the empty
pictures are the same size as the full ones.

The hats, the capes and the tailor are drawn from the player character's own layers (herodata.py), so what
is on a stand is what is worn. build() draws the pictures into assets/clothes/, writes js/data/clothes.js
and a picture of the whole room into build/sheets/.
"""
import json
import os
import sys

from px import Img, blend, lcg, text
from world import CELL, GOLD, GOLD_D, GOLD_L, WOOD, WOOD_D, WOOD_L, cast, crop, ell, fit, outline, paint, rect, shade, strip
from library import door, plant
import casinoroom as R
import herodata

W, H = 432, 464
MID = W // 2                           # the runner from the door goes up the middle
ROOM = (32, 28, 399, 449)              # the walls' outer edge: x0, y0, x1, y1
WALL = 6                               # how thick a wall's top is
BACK_TOP, BACK_FOOT = 32, 75           # the back wall, seen from the front
CORE = (ROOM[0], ROOM[1], ROOM[2] + 1, ROOM[3] + 1)
FLOOR = (44, 80, 388, 441)             # the character's feet stay inside this box
DOOR = (MID - 11, MID + 10)            # the gap in the wall nearest to us
SPAWN = (MID, ROOM[3] - 23)            # just inside the door
DARK = '#15121c'                       # what is outside the room

STAND = (22, 38)                       # a hat stand's picture, and a dummy's
ROWS = (148, 202, 256, 310, 364, 418)  # where the feet of each row's stands are (room to walk between them)
COLS = (84, 118, 152, 186, 246, 280, 314, 348)    # the middles of the stands of a row: four left of the runner, four right
#       what stands where, row by row, left to right (js/data/looks.js ids; None: nothing, or something of DECOR)
STANDS = (
    (('hat', 'beanie'), ('hat', 'cap'), ('hat', 'straw'), ('hat', 'flowers'), ('cape', 'striped'), ('cape', 'leafy'), ('cape', 'trimmed'), ('cape', 'starry')),
    (('hat', 'cowboy'), ('hat', 'tophat'), ('hat', 'wizard'), ('hat', 'viking'), ('cape', 'flame'), ('cape', 'royal'), None, None),
    (None, None, None, None, ('top', 'breton'), ('top', 'sailor'), ('top', 'tux'), None),
    (('hair', 'bob'), ('hair', 'long'), ('hair', 'buzz'), ('hair', 'hood'), ('hair', 'pony'), ('hair', 'spiky'), ('hair', 'curly'), ('hair', 'buns')),
    (('hair', 'braids'), ('hair', 'pigtails'), ('hair', 'topknot'), ('hair', 'afro'), ('hair', 'mohawk'), None, None, None),
    (None, None, None, None, None, None, None, None),
)
# the hair dyes: bottles on one low cabinet by the door, front left (each bottle a place of its own)
DYE_SHELF = ('white', 'pink', 'cherry', 'violet', 'sky', 'ocean', 'mint')
SHELF_AT, SHELF_TOP, DYE_GAP = (70, 398), 399, 16        # the cabinet's top left corner, where the bottles stand, and how far apart
WIG = 'brown'                          # the hair on the wooden heads (what is tried on comes in the player's own colour)
TAILOR = dict(hair='buns', hairc='white', skin='tan', top='purple')
# what stands about for the look of it, (sprite, at): along every wall, and where a row has no stand
DECOR = (
    ('palm', (46, 70)), ('palm', (364, 70)), ('palm', (46, 404)), ('palm', (364, 404)),          # a tall palm in each corner
    ('fern', (150, 74)), ('boxes', (110, 70)), ('fern', (276, 74)),                                # by the back wall
    ('lamp', (49, 146)), ('shoes', (45, 234)), ('lamp', (49, 300)), ('bolts', (46, 350)),        # along the left wall
    ('lamp', (373, 146)), ('shoes', (365, 234)), ('lamp', (373, 300)), ('bolts', (366, 350)),    # along the right wall
    ('rack', (296, 166)),                                                                       # a rail of shirts where the capes end
    ('dyeshelf', SHELF_AT), ('table', (73, 226)), ('ottoman', (138, 238)), ('boxes', (176, 230)), ('fern', (341, 234)),     # the middle row: folded clothes, a seat
    ('chair', (233, 386)), ('chair', (267, 386)), ('tray', (300, 400)), ('fern', (338, 396)),    # the barber's corner
)
STRIPS = {'counter': (2, 620)}
WINTER_HAT = 'antlers'
COUNTER_UP = 4                         # rows over the counter's picture for the antlers                 # what the tailor wears in winter (js/ui/clothes.js puts the counter-winter picture up)
TO = {'door': 'plaza', 'backroom': 'clothesback'}
UNDER = {'door', 'backroom'}
ARCH = (30, 41)                       # the arch into the back room (clothesback.py), in the middle of the back wall

TILE, TILE_B, TILE_L, TILE_D = '#e6d3b0', '#d6bd92', '#f2e4c8', '#b99e72'
PAPER, PAPER_B, PAPER_L = '#e9c9b4', '#dfb8a4', '#f4dccb'
TEAL, TEAL_L, TEAL_D, TEAL_DD = '#2f7f86', '#58a9ac', '#1f5a64', '#143e48'
TOP, TOP_L, TOP_D = '#3a5560', '#56757f', '#243a44'
LINEN, LINEN_L, LINEN_D = '#dcc8a0', '#f0e2c4', '#b59c70'
BOLTS = ('#c8382a', '#2f6fc8', '#e6b84a', '#7a4fb0', '#4a9a3a', '#ec74a8', '#f3ead8', '#2f8a8a', '#d0622a')


# ------------------------------------------------------------------ the room
def shelf(g, x0, x1, y, seed):
    """A board with bolts of cloth standing on it, their rolled ends to us."""
    rnd = lcg(seed)
    x = x0 + 1
    last = None
    while x + 5 <= x1:
        c = BOLTS[int(next(rnd) * len(BOLTS))]
        if c == last:
            continue
        last = c
        tall = 8 + int(next(rnd) * 3)
        light, dark = blend(c, '#ffffff', .35), blend(c, '#1a1020', .35)
        paint(g, rect(x, y - tall, x + 4, y - 1), c)
        paint(g, rect(x, y - tall, x, y - 1), light)
        paint(g, rect(x + 4, y - tall, x + 4, y - 1), dark)
        paint(g, rect(x, y - tall, x + 4, y - tall), light)
        paint(g, {(x + 2, y - tall + 2), (x + 2, y - tall + 4), (x + 2, y - tall + 6)}, dark)
        x += 6
    paint(g, rect(x0 - 1, y, x1 + 1, y + 1), WOOD_L)
    paint(g, rect(x0 - 1, y + 1, x1 + 1, y + 2), WOOD_D)


def land():
    """The floor and the walls: one full picture. Nothing in this room goes over the walkers."""
    g = Img(W, H, DARK)
    x0, y0, x1, y1 = ROOM
    for y in range(BACK_FOOT + 1, y1 + 1):                                        # the floor: tiles of two creams
        for x in range(x0, x1 + 1):
            u, v = (x - MID) % 24, (y - 80) % 16
            c = TILE if (u < 12) == (v < 8) else TILE_B
            if u % 12 == 0 and v % 8 == 0:
                c = TILE_D
            elif v % 8 == 0 and u % 12 < 4:
                c = TILE_L if c == TILE else TILE
            g.put(x, y, c)
    for (cx, cy, rx, ry, a, b) in ((134, 228, 74, 14, '#2f6f78', '#58a9ac'), (300, 392, 62, 16, '#7a4f2a', '#b07848')):     # rugs: under the middle row, under the chairs
        for x, y in ell(cx, cy, rx, ry):
            g.put(x, y, a if (abs(x - cx) / rx) ** 2 + (abs(y - cy) / ry) ** 2 > .72 else (b if (x // 4 + y // 4) % 2 else a))
        paint(g, {(x, y) for x, y in ell(cx, cy, rx - 3, ry - 2) if (abs(x - cx) / (rx - 3)) ** 2 + (abs(y - cy) / (ry - 2)) ** 2 > .86}, GOLD)
    rx0, rx1 = MID - 7, MID + 6                                                           # the runner from the door
    paint(g, rect(rx0, BACK_FOOT + 1, rx1, y1 - WALL), TEAL)                            # (on through the arch into the back room)
    for x in (rx0, rx1):
        paint(g, rect(x, BACK_FOOT + 1, x, y1 - WALL), GOLD)
    for x in (rx0 + 2, rx1 - 2):
        paint(g, {(x, y) for y in range(BACK_FOOT + 3, y1 - WALL, 3)}, TEAL_L)
    for y in range(99, y1 - WALL - 4, 12):
        paint(g, {(MID - 1, y), (MID, y), (MID - 2, y + 1), (MID + 1, y + 1), (MID - 1, y + 2), (MID, y + 2)}, TEAL_L)
    for (cx, cy, rx, ry) in ((86, 97, 20, 8),):                                  # a round rug before the mirror
        paint(g, ell(cx, cy, rx, ry), '#a83f62')
        paint(g, ell(cx, cy, rx - 1.6, ry - 1.2), '#d4688c')
        paint(g, ell(cx, cy, rx - 4, ry - 2.6), '#e88aa8')
        paint(g, ell(cx, cy, rx - 5.4, ry - 3.6), '#d4688c')
    for y in range(BACK_FOOT + 1, BACK_FOOT + 5):                                 # a soft shadow under the back wall
        for x in range(x0 + WALL, x1 - WALL + 1):
            if y < BACK_FOOT + 3 or (x + y) % 2 == 0:
                g.p[y][x] = blend(g.p[y][x], '#2a1c24', .3)

    # the back wall: rose paper in two stripes, teal panels under a gold rail
    paint(g, rect(x0, BACK_TOP, x1, BACK_FOOT), PAPER)
    for x in range(x0 + 2, x1 + 1, 8):
        paint(g, rect(x, BACK_TOP, x + 3, BACK_FOOT - 12), PAPER_B)
        paint(g, {(x + 5, y) for y in range(BACK_TOP + 3, BACK_FOOT - 13, 7)}, PAPER_L)
    paint(g, rect(x0, BACK_FOOT - 12, x1, BACK_FOOT - 12), GOLD_L)
    paint(g, rect(x0, BACK_FOOT - 11, x1, BACK_FOOT - 11), GOLD_D)
    paint(g, rect(x0, BACK_FOOT - 10, x1, BACK_FOOT), TEAL_D)
    for x in range(x0 + WALL + 2, x1 - WALL - 8, 12):
        paint(g, rect(x, BACK_FOOT - 8, x + 8, BACK_FOOT - 2), TEAL)
        paint(g, rect(x, BACK_FOOT - 8, x + 8, BACK_FOOT - 8), TEAL_L)
    # short shelves of cloth either side of the arch into the back room, pictures of hats, and a pattern pinned up by the counter
    for sx in (MID - 38, MID + 19):
        shelf(g, sx, sx + 19, 46, 7 + sx)
        shelf(g, sx, sx + 19, 60, 23 + sx)
    for fx, hat in ((104, 'tophat'), (124, 'straw'), (144, 'wizard')):
        frame_on_wall(g, fx, 37, hat)
    dx = 70
    paint(g, rect(192 + dx, 37, 209 + dx, 52), WOOD_D)
    paint(g, rect(193 + dx, 38, 208 + dx, 51), '#f7efdc')
    paint(g, {(x + dx, 41) for x in range(197, 205)} | {(197 + dx, y) for y in range(41, 45)} | {(204 + dx, y) for y in range(41, 45)} | {(199 + dx, y) for y in range(44, 50)}
          | {(202 + dx, y) for y in range(44, 50)} | {(x + dx, 49) for x in range(199, 203)}, '#4a86dc')          # (a shirt drawn in blue chalk)
    paint(g, {(195 + dx, 48), (206 + dx, 40)}, '#e0455a')
    for lx in (MID - 50, MID + 38, 288):                                           # lamps on the wall
        paint(g, rect(lx, 43, lx + 2, 46), GOLD_D)
        paint(g, rect(lx - 1, 38, lx + 3, 42), '#ffe7a0')
        paint(g, rect(lx, 37, lx + 2, 38), '#fff6d0')

    # the walls' tops
    for box in ((x0, y0, x1, BACK_TOP - 1), (x0, y0, x0 + WALL - 1, y1), (x1 - WALL + 1, y0, x1, y1), (x0, y1 - WALL + 1, x1, y1)):
        paint(g, rect(*box), TOP)
    paint(g, rect(x0, y0, x1, y0) | rect(x0, y0, x0, y1), TOP_L)
    paint(g, rect(x0 + WALL - 1, BACK_TOP, x0 + WALL - 1, y1 - WALL), TOP_D)
    paint(g, rect(x1 - WALL + 1, BACK_TOP, x1 - WALL + 1, y1 - WALL), TOP_L)
    paint(g, rect(x1, y0, x1, y1) | rect(x0, y1, x1, y1), TOP_D)
    paint(g, rect(x0 + WALL, y1 - WALL + 1, x1 - WALL, y1 - WALL + 1), TOP_L)
    paint(g, rect(x0, BACK_TOP - 1, x1, BACK_TOP - 1), GOLD_D)
    # the walls dressed: gold studs along their tops, and bunting under the back wall's top
    for y in range(BACK_TOP + 8, y1 - WALL, 16):
        for x in (x0 + 2, x1 - 3):
            paint(g, rect(x, y, x + 1, y + 1), GOLD)
            g.put(x, y, GOLD_L)
    for x in list(range(x0 + 12, DOOR[0] - 4, 16)) + list(range(DOOR[1] + 6, x1 - 8, 16)):
        paint(g, rect(x, y1 - 3, x + 1, y1 - 2), GOLD)
    flags = ('#e0455a', '#e6b84a', '#4a86dc', '#4a9a3a', '#d4688c')
    for k, x in enumerate(range(x0 + WALL + 1, x1 - WALL - 6, 8)):
        sag = round(2 * abs(((x - x0) % 64) - 32) / 32)
        paint(g, {(x + i, BACK_TOP + 1 + sag) for i in range(8)}, '#6a4a2a')
        paint(g, {(x + 1 + i, BACK_TOP + 2 + sag + j) for j in range(4) for i in range(j, 7 - j)}, flags[k % len(flags)])
    # the doorway: the light of the square lies on the step and fades into the dark outside
    paint(g, rect(DOOR[0], y1 - WALL + 1, DOOR[1], y1), '#e9d9a8')
    paint(g, rect(DOOR[0], y1 - WALL + 1, DOOR[0] + 1, y1) | rect(DOOR[1] - 1, y1 - WALL + 1, DOOR[1], y1), WOOD_D)
    paint(g, rect(DOOR[0] + 2, y1 - 1, DOOR[1] - 2, y1), '#cdb47c')
    for y in range(y1 + 1, y1 + 7):
        for x in range(DOOR[0] + 2 + (y - y1), DOOR[1] - 1 - (y - y1)):
            if y < y1 + 3 or (x + y) % 2 == 0:
                g.put(x, y, blend('#e9d9a8', DARK, (y - y1) / 8))
    return g, Img(W, H)


def frame_on_wall(g, x, y, hat):
    """A small framed picture of a hat, hung on the back wall."""
    paint(g, rect(x, y, x + 13, y + 13), GOLD_D)
    paint(g, rect(x, y, x + 13, y), GOLD_L)
    paint(g, rect(x + 1, y + 1, x + 12, y + 12), '#f7efdc')
    on = Img(*herodata.FRAME)
    herodata.hat_on(on, hat)
    box = [(px, py) for py in range(on.h) for px in range(on.w) if on.p[py][px][3]]
    bx0, by0 = min(p[0] for p in box), min(p[1] for p in box)
    bx1, by1 = max(p[0] for p in box), max(p[1] for p in box)
    ox, oy = x + 7 - (bx0 + bx1 + 1) // 2, y + 7 - (by0 + by1 + 1) // 2
    for px, py in box:
        if x + 1 <= px + ox <= x + 12 and y + 1 <= py + oy <= y + 12:
            g.p[py + oy][px + ox] = on.p[py][px]


# ------------------------------------------------------------- what stands in it
def foot(im, y0):
    """The post and the round foot of a stand, from row y0 down."""
    paint(im, rect(10, y0, 11, 33), WOOD)
    paint(im, rect(10, y0, 10, 33), WOOD_L)
    paint(im, rect(9, y0 + 5, 12, y0 + 6), GOLD)
    paint(im, rect(9, y0 + 6, 12, y0 + 6), GOLD_D)
    shade(im, rect(7, 34, 14, 34) | rect(5, 35, 16, 36), WOOD, WOOD_L, WOOD_D)


def hatstand(hat=None):
    """A wooden head on a post, with a hat on it (or none: the player has it on)."""
    im = Img(*STAND)
    foot(im, 20)
    shade(im, ell(10.5, 14, 4.6, 5.2), LINEN, LINEN_L, LINEN_D)
    paint(im, rect(8, 19, 13, 20), LINEN_D)
    if hat:
        on = Img(*herodata.FRAME)
        herodata.hat_on(on, hat)
        im.paste(on, 1, 5 if hat == 'crown' else 2)
    return outline(im)


# (a dummy's cape is three rows longer than one that is worn: these of its rows come twice)
TWICE = {'trimmed': (17, 18, 22), 'starry': (17, 18, 22), 'royal': (18, 18, 21)}


def wighead(hair=None):
    """A wooden head on a post with a hairstyle on it (or bald: the player has it on)."""
    im = Img(*STAND)
    foot(im, 20)
    on = Img(*herodata.FRAME)
    wood = {'s': LINEN, 'S': LINEN_D, 'o': LINEN, 'e': LINEN}
    if hair and 'back' in herodata.HERO['HAIR'].get(hair, {}):
        herodata.lay(on, herodata.HERO['HAIR'][hair]['back'], {**herodata.tones('hHd', herodata.LOOKS['HAIR_COLOURS'][WIG]), 'r': '#e0455a'})
    herodata.lay(on, herodata.HERO['HEAD']['down'], wood)
    if hair:
        herodata.hair_on(on, hair, WIG)
        for x, y in [(x, y) for y in range(on.h) for x in range(on.w)]:          # (a lock of the skin's colour is the wood's here)
            if on.p[y][x][3] and on.p[y][x][:3] == Img(1, 1, herodata.LOOKS['SKINS']['light'][0]).p[0][0][:3]:
                on.put(x, y, LINEN)
    paint(im, rect(9, 18, 12, 20), LINEN_D)                                        # the neck
    im.paste(on, 1, 3)
    return outline(im)


def topdummy(top):
    """A tailor's dummy facing us, in a top: the top's rows drawn three times as tall, for a body that has no arms."""
    im = Img(*STAND)
    foot(im, 20)
    paint(im, rect(9, 2, 12, 3), WOOD_L)
    paint(im, rect(9, 3, 12, 3), WOOD_D)
    shade(im, rect(9, 4, 12, 6), LINEN, LINEN_L, LINEN_D)
    on = Img(*herodata.FRAME)
    colours = herodata.top_colours(top, {'s': LINEN, 'S': LINEN_D})
    herodata.lay(on, (herodata.HERO['TOP_CUTS'].get(top) or herodata.HERO['TORSO'])['down'], colours)
    y = 6
    for row, times in ((16, 1), (17, 3), (18, 3), (19, 3), (20, 3)):
        for _ in range(times):
            for x in range(herodata.FRAME[0]):
                if on.p[row][x][3]:
                    im.put(x + 1, y, on.p[row][x])
            y += 1
    shade(im, rect(7, 19, 14, 20), LINEN, LINEN_L, LINEN_D)
    return outline(im)


BOTTLE = (14, 17)


def bottle(dye=None):
    """A round bottle of hair dye, corked (or empty: the player has it on), standing on the dye cabinet."""
    im = Img(*BOTTLE)
    glass = ell(6.5, 10.5, 5.2, 5.4) | rect(5, 3, 8, 6)
    paint(im, glass, '#dff2f8')
    paint(im, rect(5, 1, 8, 2), WOOD)                                             # the cork
    paint(im, rect(5, 1, 8, 1), WOOD_L)
    if dye:
        light, mid, dark = herodata.LOOKS['HAIR_COLOURS'][dye]
        liquid = {(x, y) for x, y in ell(6.5, 10.5, 4.2, 4.4) if y >= 7}
        paint(im, liquid, mid)
        paint(im, {(x, y) for x, y in liquid if y == 7}, light)
        paint(im, {(x, y) for x, y in liquid if x >= 9 or y >= 14}, dark)
    paint(im, {(3, 9), (3, 10), (4, 8)}, '#ffffff')                               # the shine on the glass
    return outline(im)


def dyecabinet():
    """A low teal cabinet the dye bottles stand on, a gold edge and little drawers, a comb and a brush at its end."""
    wide = 16 + len(DYE_SHELF) * DYE_GAP - (DYE_GAP - BOTTLE[0])
    im = Img(wide, 21)
    shade(im, rect(0, 1, wide - 1, 3), WOOD_L, '#e0b27a', WOOD)                    # the top
    paint(im, rect(0, 4, wide - 1, 4), GOLD_D)
    paint(im, rect(1, 5, wide - 2, 19), TEAL)
    for x in range(4, wide - 12, 20):                                             # drawers, a gold knob on each
        paint(im, rect(x, 7, x + 15, 16), TEAL_D)
        paint(im, rect(x + 1, 8, x + 14, 15), TEAL_L)
        paint(im, rect(x + 2, 9, x + 14, 15), TEAL)
        paint(im, {(x + 7, 11), (x + 8, 11), (x + 7, 12), (x + 8, 12)}, GOLD)
    paint(im, rect(1, 19, wide - 2, 19), TEAL_DD)
    paint(im, rect(2, 20, 4, 20) | rect(wide - 5, 20, wide - 3, 20), WOOD_D)      # its feet
    return outline(im)


def chair():
    """A barber's chair: red seat and back, a chrome foot."""
    im = Img(26, 34)
    red, red_l, red_d = '#c8382a', '#f0704a', '#7a1c1c'
    steel, steel_l, steel_d = '#a9aecb', '#eef1fa', '#5f6388'
    shade(im, rect(6, 1, 19, 14), red, red_l, red_d)                               # the back, with a head rest
    paint(im, rect(9, 3, 16, 3) | rect(9, 7, 16, 7) | rect(9, 11, 16, 11), red_d)
    shade(im, rect(2, 12, 5, 21) | rect(20, 12, 23, 21), steel, steel_l, steel_d)          # the arms
    shade(im, rect(4, 15, 21, 21), red, red_l, red_d)                              # the seat
    paint(im, rect(4, 22, 21, 22), red_d)
    shade(im, rect(11, 23, 14, 28), steel, steel_l, steel_d)                       # the post and the round foot
    shade(im, rect(5, 29, 20, 31), steel, steel_l, steel_d)
    paint(im, rect(7, 32, 18, 32), steel_d)
    return outline(im)


def dummy(cape=None):
    """A tailor's dummy with a cape over its shoulders, its back to us (or bare: the player has it on)."""
    im = Img(*STAND)
    foot(im, 20)
    paint(im, rect(9, 2, 12, 3), WOOD_L)                                          # the knob on its neck
    paint(im, rect(9, 3, 12, 3), WOOD_D)
    shade(im, rect(9, 4, 12, 6), LINEN, LINEN_L, LINEN_D)
    shade(im, rect(7, 6, 14, 6) | rect(6, 7, 15, 12) | rect(7, 13, 14, 15) | rect(6, 16, 15, 20), LINEN, LINEN_L, LINEN_D)
    paint(im, rect(10, 7, 10, 20), LINEN_D)
    if cape:
        on = Img(*herodata.FRAME)
        herodata.cape_on(on, cape, 'up')
        y = 5
        for row in range(16, 24):
            for _ in range(1 + TWICE.get(cape, (18, 19, 20)).count(row)):
                for x in range(herodata.FRAME[0]):
                    if on.p[row][x][3]:
                        im.put(x + 1, y, on.p[row][x])
                y += 1
    return outline(im)


def arch():
    """The way into the back room: an arch in the back wall, its curtains tied back, the back room's mint light in it, NEW over it."""
    w, h = ARCH
    im = Img(w, h)
    opening = ell(w / 2 - .5, 12, w / 2 - 4, 9) | rect(4, 12, w - 5, h - 1)
    paint(im, ell(w / 2 - .5, 12, w / 2 - 1, 11.5) | rect(1, 12, w - 2, h - 1), GOLD_D)
    paint(im, ell(w / 2 - .5, 12, w / 2 - 2, 10.5) | rect(2, 12, w - 3, h - 1), GOLD)
    paint(im, opening, '#9fd8c0')
    for y in range(h):                                                       # (lighter further in: the room beyond)
        for x in range(w):
            if (x, y) in opening and y > 18 and (x + y) % 2 == 0:
                im.put(x, y, '#bfe8d4')
    paint(im, {(x, y) for x, y in opening if y >= h - 4}, '#e6d3b0')        # its floor, the tiles going on
    for side in (0, 1):                                                      # the curtains, tied back with gold
        xs = range(4, 9) if side == 0 else range(w - 9, w - 4)
        for x in xs:
            k = x - 4 if side == 0 else w - 5 - x
            paint(im, {(x, y) for y in range(9, h - 1) if (x, y) in opening and (y < 24 or k < 3 - (y - 24) // 6)}, '#a83f62' if k % 2 else '#d4688c')
        paint(im, {(xs[0], 24), (xs[1], 24), (xs[2], 24)} if side == 0 else {(xs[-1], 24), (xs[-2], 24), (xs[-3], 24)}, GOLD_L)
    paint(im, rect(5, 2, w - 6, 8), WOOD_D)                                  # a plaque over it
    paint(im, rect(6, 3, w - 7, 7), '#fff1c8')
    text(im, w // 2 - 6, 3, 'NEW', '#a83f62')
    return outline(im)


def mirror():
    """A tall mirror in a gold frame, on two feet."""
    im = Img(28, 44)
    arch = ell(13.5, 12, 11, 10.5) | rect(3, 12, 24, 39)
    glass = ell(13.5, 12, 8.6, 8.2) | rect(5, 12, 22, 37)
    shade(im, arch, GOLD, GOLD_L, GOLD_D, hd=2, ld=2)
    paint(im, glass, '#a9d8e6')
    for x, y in glass:                                                            # the shine: two slanting bands
        k = (x + y) % 34
        if k in (14, 15, 16, 17, 18, 21, 22):
            im.put(x, y, '#e2f6ff')
        elif y > 30:
            im.put(x, y, '#86bfd2')
    paint(im, rect(4, 40, 8, 42) | rect(19, 40, 23, 42), GOLD_D)
    paint(im, rect(4, 40, 8, 40) | rect(19, 40, 23, 40), GOLD)
    paint(im, {(12, 1), (13, 0), (14, 0), (15, 1), (13, 1), (14, 1)}, '#e0455a')          # a red stone on top
    paint(im, {(13, 0)}, '#ffb3c0')
    return outline(im)


def counter_frame(i, hat=None):
    """The counter: the tailor behind it (in winter with reindeer antlers on: `hat`), a till, folded cloth and pins."""
    im = Img(64, 50)
    body = Img(20, 26)                                                            # (room over her head for the antlers' outline)
    body.paste(crop(herodata.figure(**TAILOR, hat=hat), 0, 0, 19, 23), 0, 2)
    who = outline(body)
    paint(who, {(6, 18), (6, 19), (7, 20), (7, 21), (13, 18), (13, 19), (12, 20), (12, 21), (12, 22)}, '#ffe14a')     # the tape round her neck
    paint(who, {(6, 19), (12, 21)}, '#b0801c')
    top = rect(1, 24, 62, 28)
    shade(im, top, WOOD_L, '#e0b27a', WOOD)
    paint(im, rect(1, 29, 62, 29), WOOD_D)
    paint(im, rect(2, 30, 61, 47), TEAL)                                          # the front: teal panels, gold edges
    paint(im, rect(2, 30, 61, 30), TEAL_DD)
    for x in (4, 24, 44):
        paint(im, rect(x, 33, x + 15, 45), TEAL_D)
        paint(im, rect(x + 1, 34, x + 14, 44), TEAL_L)
        paint(im, rect(x + 2, 35, x + 14, 44), TEAL)
        paint(im, {(x + 7, 39), (x + 8, 39), (x + 6, 40), (x + 9, 40), (x + 7, 41), (x + 8, 41)}, GOLD)
    paint(im, rect(2, 47, 61, 47), GOLD_D)
    # the till
    paint(im, rect(46, 13, 59, 25), '#b0453a')
    shade(im, rect(46, 18, 59, 25), '#c8584a', '#ea8a74', '#8a2f2a')
    paint(im, rect(48, 13, 57, 16), '#1a2c28')
    paint(im, {(50, 14), (50, 15), (52, 14), (53, 15), (55, 14), (55, 15)}, '#7df0a0')
    paint(im, {(x, y) for x in (48, 50, 52, 54, 56) for y in (19, 21)}, '#fff1c8')
    paint(im, rect(48, 23, 57, 24), GOLD)
    # folded cloth, and a pin cushion
    for k, c in enumerate(('#2f6fc8', '#e6b84a', '#d4688c')):
        paint(im, rect(5, 23 - k * 3, 17, 25 - k * 3), c)
        paint(im, rect(5, 23 - k * 3, 17, 23 - k * 3), blend(c, '#ffffff', .4))
        paint(im, rect(17, 24 - k * 3, 17, 25 - k * 3), blend(c, '#1a1020', .35))
    out = Img(64, 50 + COUNTER_UP)                                               # (the whole drawn COUNTER_UP rows lower: the antlers fit over her)
    out.paste(who, 22, i + COUNTER_UP - 2)
    out.paste(im, 0, COUNTER_UP)
    return outline(out)


def palm():
    """A tall palm in a big gold-banded pot, for a corner."""
    im = Img(26, 34)
    leaf, leaf_l, leaf_d = '#3f8f42', '#7ccf5e', '#2c6b38'
    fronds = (((13, 17), (9, 9), (4, 4), (0, 3)), ((13, 17), (17, 9), (22, 4), (25, 4)), ((13, 17), (12, 7), (13, 1)),
              ((13, 17), (7, 13), (2, 13), (0, 15)), ((13, 17), (19, 13), (24, 13), (25, 16)), ((13, 17), (10, 5), (7, 0)), ((13, 17), (16, 5), (19, 0)))
    for k, pts in enumerate(fronds):
        c = (leaf, leaf_l, leaf_d)[k % 3]
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            n = max(abs(bx - ax), abs(by - ay), 1)
            for j in range(n + 1):
                x, y = round(ax + (bx - ax) * j / n), round(ay + (by - ay) * j / n)
                paint(im, {(x, y), (x, y + 1)}, c)
    paint(im, rect(12, 16, 13, 22), '#8a5a2e')
    pot = rect(6, 22, 19, 24) | rect(7, 25, 18, 32)
    shade(im, pot, '#2f7f86', '#58a9ac', '#1f5a64')
    paint(im, rect(7, 27, 18, 28), GOLD)
    paint(im, rect(6, 22, 19, 22), '#58a9ac')
    return outline(im)


def floorlamp():
    """A standing lamp: a gold post and a warm shade."""
    im = Img(14, 36)
    shade(im, rect(3, 1, 10, 2) | rect(2, 3, 11, 6) | rect(1, 7, 12, 9), '#ffe7a0', '#fff6d0', '#e6b84a')
    paint(im, rect(1, 9, 12, 9), '#c8901a')
    paint(im, rect(6, 10, 7, 31), GOLD)
    paint(im, rect(6, 10, 6, 31), GOLD_L)
    shade(im, rect(3, 32, 10, 34), GOLD, GOLD_L, GOLD_D)
    return outline(im)


def shoes():
    """A low shelf of shoes and boots, two boards high."""
    im = Img(24, 22)
    shade(im, rect(0, 0, 23, 20), WOOD, WOOD_L, WOOD_D)
    paint(im, rect(2, 2, 21, 8) | rect(2, 11, 21, 18), '#5a3a22')
    paint(im, rect(1, 9, 22, 10), WOOD_L)
    for row, y in enumerate((8, 18)):
        for k, x in enumerate(range(3, 20, 6)):
            c = ('#c8382a', '#2a2834', '#e6b84a', '#4a86dc', '#f3ead8', '#7a4f2a')[(row * 3 + k) % 6]
            tall = 4 if (row + k) % 2 else 2                     # (a boot, or a shoe)
            paint(im, rect(x, y - tall, x + 1, y) | rect(x, y - 1, x + 4, y), c)
            paint(im, {(x, y - tall)}, blend(c, '#ffffff', .4))
    return outline(im)


def boltstand():
    """Rolls of cloth standing up in a basket."""
    im = Img(24, 30)
    for k, (x, tall) in enumerate(((3, 20), (8, 26), (13, 22), (18, 24))):
        c = BOLTS[(k * 3 + 1) % len(BOLTS)]
        paint(im, rect(x, 28 - tall, x + 3, 22), c)
        paint(im, rect(x, 28 - tall, x, 22), blend(c, '#ffffff', .35))
        paint(im, rect(x, 28 - tall, x + 3, 28 - tall), blend(c, '#ffffff', .5))
    shade(im, rect(1, 19, 22, 28), '#c89a5a', '#e6c088', '#8a5a2e')
    paint(im, {(x, y) for x in range(2, 22) for y in range(20, 28) if (x + y) % 4 == 0}, '#8a5a2e')
    return outline(im)


def rack():
    """A clothes rail on wheels with shirts on hangers."""
    im = Img(62, 36)
    paint(im, rect(2, 2, 59, 3), '#a9aecb')
    paint(im, rect(2, 2, 59, 2), '#eef1fa')
    for x in (2, 58):
        paint(im, rect(x, 2, x + 1, 31), '#a9aecb')
        paint(im, rect(x - 2, 32, x + 3, 33), '#5f6388')
    for k, x in enumerate(range(6, 54, 8)):
        c = ('#c8382a', '#f3ead8', '#2f6fc8', '#e6b84a', '#4a9a3a', '#2a2834')[k]
        paint(im, {(x + 3, 4), (x + 3, 5)}, '#5f6388')
        shirt = rect(x, 6, x + 7, 8) | rect(x + 1, 9, x + 6, 22)
        shade(im, shirt, c, blend(c, '#ffffff', .35), blend(c, '#1a1020', .3))
        paint(im, {(x + 3, 6), (x + 4, 6), (x + 3, 7)}, blend(c, '#1a1020', .45))
    return outline(im)


def foldtable():
    """A low table with piles of folded clothes on it."""
    im = Img(40, 30)
    shade(im, rect(0, 12, 39, 17), WOOD_L, '#e0b27a', WOOD)
    paint(im, rect(0, 18, 39, 19), WOOD_D)
    for x in (2, 35):
        paint(im, rect(x, 20, x + 2, 28), WOOD_D)
    for x, cols in ((3, ('#2f6fc8', '#f3ead8', '#c8382a')), (15, ('#e6b84a', '#4a9a3a', '#7a4fb0', '#ec74a8')), (27, ('#2a2834', '#2f8a8a'))):
        for k, c in enumerate(cols):
            y = 13 - k * 3
            paint(im, rect(x, y - 2, x + 9, y), c)
            paint(im, rect(x, y - 2, x + 9, y - 2), blend(c, '#ffffff', .4))
            paint(im, rect(x + 9, y - 1, x + 9, y), blend(c, '#1a1020', .35))
    return outline(im)


def ottoman():
    """A round seat in pink velvet, buttoned."""
    im = Img(22, 18)
    shade(im, ell(10.5, 6, 10, 5), '#d4688c', '#f0a0bc', '#a83f62')
    paint(im, rect(1, 7, 20, 13), '#a83f62')
    paint(im, rect(1, 7, 20, 8), '#d4688c')
    paint(im, {(10, 5), (6, 6), (15, 6)}, '#7a2a48')
    paint(im, rect(3, 14, 4, 16) | rect(17, 14, 18, 16), GOLD_D)
    return outline(im)


def tray():
    """A barber's trolley: combs, scissors and a bottle."""
    im = Img(18, 22)
    paint(im, rect(1, 6, 16, 7), '#a9aecb')
    paint(im, rect(1, 6, 16, 6), '#eef1fa')
    paint(im, rect(2, 8, 3, 19) | rect(14, 8, 15, 19), '#5f6388')
    paint(im, rect(1, 13, 16, 14), '#a9aecb')
    paint(im, rect(1, 20, 4, 20) | rect(13, 20, 16, 20), '#2a2834')
    paint(im, rect(3, 3, 8, 5), '#2a2834')                                       # a comb
    paint(im, {(x, 5) for x in range(3, 9, 2)}, '#5a5868')
    paint(im, rect(12, 0, 14, 5), '#4a86dc')                                     # a bottle
    paint(im, {(12, 1)}, '#bfe0ff')
    paint(im, {(9, 4), (10, 5), (10, 3), (11, 2)}, '#eef1fa')                    # scissors
    return outline(im)


def boxes():
    """Round hat boxes, piled."""
    im = Img(20, 26)
    for x0, x1, y, h, c, r in ((1, 17, 15, 8, '#58a9ac', GOLD), (3, 16, 7, 7, '#ec8aa8', '#fff6dd'), (5, 14, 1, 5, '#f0dca8', '#c8382a')):
        light, dark = blend(c, '#ffffff', .35), blend(c, '#1a1020', .3)
        paint(im, rect(x0, y + 1, x1, y + h), c)
        paint(im, rect(x1 - 1, y + 2, x1, y + h), dark)
        paint(im, rect(x0, y, x1, y + 1), light)
        paint(im, rect(x0, y + 2, x1, y + 2), dark)
        mid = (x0 + x1) // 2
        paint(im, rect(mid, y, mid + 1, y + h), r)
    return outline(im)


def scene():
    """Everything that stands in the room. Returns (places, props): each entry has its picture."""
    places = {}

    def place(pid, name, sprite, img, at, spot, face='up', whole=False):
        frames, ms = STRIPS.get(sprite, (1, 0))
        if frames == 1 and not whole:
            img, at = fit(img, at)
        wide = img.w // frames
        top = next(y for y, r in enumerate(img.p) if any(c[3] for c in r))
        p = {'name': name, 'sprite': sprite, 'img': img, 'at': at, 'size': (wide, img.h), 'base': at[1] if pid in UNDER else at[1] + img.h - 1,
             'spot': spot, 'face': face, 'label': (at[0] + wide // 2, at[1] + top - 1)}
        if frames > 1:
            p.update(frames=frames, ms=ms)
        if pid in TO:
            p['to'] = TO[pid]
        places[pid] = p

    draw = {'hat': hatstand, 'cape': dummy, 'top': topdummy, 'hair': wighead}
    for row, stands in enumerate(STANDS):
        for x, stand in zip(COLS, stands):
            if not stand:
                continue
            kind, cid = stand
            base = ROWS[row]
            place(f'{kind}_{cid}', name_of(kind, cid), f'{kind}-{cid}', draw[kind](cid), (x - STAND[0] // 2, base - STAND[1] + 1), (x, base + 8), whole=True)
            places[f'{kind}_{cid}']['label'] = (x, base - STAND[1] + 2)          # (the prices of a row in one line, whatever the hat's height)
    for k, dye in enumerate(DYE_SHELF):
        x = SHELF_AT[0] + 8 + k * DYE_GAP + BOTTLE[0] // 2
        place(f'hairc_{dye}', name_of('hairc', dye), f'hairc-{dye}', bottle(dye), (x - BOTTLE[0] // 2, SHELF_TOP - BOTTLE[1] + 1), (x, ROWS[-1] + 8), whole=True)
        places[f'hairc_{dye}']['label'] = (x, SHELF_TOP - BOTTLE[1] + 1)
    place('mirror', 'Mirror', 'mirror', mirror(), (72, 48), (86, 98))
    place('backroom', 'Back room', 'arch', arch(), (MID - ARCH[0] // 2, BACK_FOOT - ARCH[1] + 1), (MID, BACK_FOOT + 12), whole=True)
    place('tailor', 'Tailor', 'counter', strip([counter_frame(0), counter_frame(1)]), (300, 46 - COUNTER_UP), (332, 100))
    place('door', 'Door', 'door', door(), (MID - 12, ROOM[3] - 18), (MID, ROOM[3] - 11), 'down')
    props = []
    drawn = {'palm': palm(), 'fern': plant(), 'boxes': boxes(), 'lamp': floorlamp(), 'shoes': shoes(), 'bolts': boltstand(), 'rack': rack(),
             'table': foldtable(), 'dyeshelf': dyecabinet(), 'ottoman': ottoman(), 'chair': chair(), 'tray': tray()}
    for sprite, at in DECOR:
        img, at = fit(drawn[sprite], at)
        props.append({'sprite': sprite, 'img': img, 'at': at, 'size': (img.w, img.h), 'base': at[1] + img.h - 1, 'foot': R.PROP_FOOT})
    return places, props


def name_of(kind, cid):
    """What a thing of the shop is called (js/data/looks.js clothName)."""
    looks = herodata.LOOKS
    return {'hat': lambda: looks['HAT_NAMES'][cid], 'cape': lambda: looks['CAPES'][cid]['name'], 'top': lambda: looks['TOPS'][cid]['name'],
            'hair': lambda: f"{looks['HAIRS'][cid]} hair", 'hairc': lambda: f"{looks['DYES'][cid]} hair dye", 'boots': lambda: f"{cid[:-5].capitalize()} boots",
            'face': lambda: looks['ACCESSORIES']['face'][cid], 'neck': lambda: looks['ACCESSORIES']['neck'][cid], 'back': lambda: looks['ACCESSORIES']['back'][cid]}[kind]()


def feet(places):
    """What may not be stepped on, as boxes (x0, y0, x1, y1) on the floor: the foot of each place."""
    out = {'mirror': (74, 84, 98, 91), 'tailor': (301, 80, 362, 95)}
    for pid, p in places.items():
        if pid.startswith(('hat_', 'cape_', 'top_', 'hair_')):
            mid = p['at'][0] + STAND[0] // 2
            out[pid] = (mid - 6, p['base'] - 4, mid + 5, p['base'])
    return out


HEADER = """\
// The inside of the clothes shop: a room of the Plaza the player walks around in. It is read like the
// Library (js/data/library.js). A place "hat_<id>", "cape_<id>", "top_<id>" or "hair_<id>" is a stand: what is on it is tried on
// there (js/ui/clothes.js; the ids are those of js/data/looks.js).
//
// Written by tools/art/build.py (tools/art/clothesshop.py), which also draws the pictures: change it there.
"""


def build(root, sheets):
    """Draws everything, writes js/data/clothes.js, and returns one line saying what was made."""
    out_dir = os.path.join(root, 'assets', 'clothes')
    os.makedirs(out_dir, exist_ok=True)
    places, props = scene()
    rows = R.walk_rows(props, feet(places), FLOOR, (W, H))
    ground, front = land()
    for p in list(places.values()) + props:                 # what stands on the floor throws a little shadow on it
        if p['sprite'] != 'door':
            if p['sprite'].startswith('hairc-'):
                continue                                    # (a bottle on the cabinet: the cabinet throws the shadow)
            slim = p['sprite'].startswith(('hat-', 'cape-', 'top-', 'hair-'))
            cast(ground, p['at'][0] + p['size'][0] / 2, p['base'] + .5, 8 if slim else p['size'][0] / 2 + 1, 2.4, .26)
    if not ground.opaque() or (ground.w, ground.h) != (W, H):
        sys.exit('clothes: the floor must be a full picture with no holes')
    reached = R.check_layout(rows, places, SPAWN, CORE, UNDER, 'clothes')
    wanted = {'ground.png': ground, 'front.png': front, 'tile.png': Img(32, 32, DARK), 'hat-none.png': hatstand(), 'cape-none.png': dummy(), 'top-none.png': dummy(), 'hair-none.png': wighead(), 'hairc-none.png': bottle(),
              'counter-winter.png': strip([counter_frame(0, WINTER_HAT), counter_frame(1, WINTER_HAT)])}
    for p in list(places.values()) + props:
        wanted[f'{p["sprite"]}.png'] = p['img']
    for name, img in wanted.items():
        img.save(os.path.join(out_dir, name))
    for name in os.listdir(out_dir):                        # a picture nothing uses any more
        if name.endswith('.png') and name not in wanted:
            os.remove(os.path.join(out_dir, name))

    # the whole room, with somebody in it
    out = ground.copy()
    who = outline(herodata.figure(hair='pony', hairc='ginger', top='cream', cape='starry', hat='tophat'))
    todo = [(p['base'], i, crop(p['img'], 0, 0, p['size'][0] - 1, p['size'][1] - 1), p['at']) for i, p in enumerate(list(places.values()) + props)]
    todo.append((SPAWN[1], 99, who, (SPAWN[0] - 10, SPAWN[1] - 27)))
    for _, _, img, at in sorted(todo, key=lambda t: t[:2]):
        out.paste(img, *at)
    out.save(os.path.join(sheets, 'clothes.png'), 3)

    flat = R._flat
    lines = ['    "dir": "clothes"', f'    "size": {flat([W, H])}', f'    "core": {flat(list(CORE))}', f'    "spawn": {flat(list(SPAWN))}',
             f'    "cell": {CELL}', '    "ground": "ground"', '    "front": "front"', '    "tile": "tile"',
             '    "walk": [\n' + ',\n'.join(f'        {flat(v)}' for v in rows) + '\n    ]',
             '    "places": {\n' + ',\n'.join(f'        {json.dumps(k)}: {flat(R._place(v))}' for k, v in places.items()) + '\n    }',
             '    "props": [\n' + ',\n'.join(f'        {flat(R._prop(v))}' for v in props) + '\n    ]']
    with open(os.path.join(root, 'js', 'data', 'clothes.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const CLOTHES = {\n' + ',\n'.join(lines) + '\n};\n')
    return f'clothes shop {W}x{H}: {len(places)} places, {len(props)} props, {reached} squares to walk on'


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    root = os.path.dirname(os.path.dirname(here))
    sheets = os.path.join(root, 'build', 'sheets')
    os.makedirs(sheets, exist_ok=True)
    print(build(root, sheets))
