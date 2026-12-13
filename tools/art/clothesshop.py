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

from px import Img, blend, lcg
from world import CELL, GOLD, GOLD_D, GOLD_L, WOOD, WOOD_D, WOOD_L, cast, crop, ell, fit, outline, paint, rect, shade, strip
from library import door, plant
import casinoroom as R
import herodata

W, H = 320, 464
MID = W // 2                           # the runner from the door goes up the middle
ROOM = (32, 28, 287, 449)              # the walls' outer edge: x0, y0, x1, y1
WALL = 6                               # how thick a wall's top is
BACK_TOP, BACK_FOOT = 32, 75           # the back wall, seen from the front
CORE = (ROOM[0], ROOM[1], ROOM[2] + 1, ROOM[3] + 1)
FLOOR = (44, 80, 276, 441)             # the character's feet stay inside this box
DOOR = (MID - 11, MID + 10)            # the gap in the wall nearest to us
SPAWN = (MID, ROOM[3] - 23)            # just inside the door
DARK = '#15121c'                       # what is outside the room

STAND = (22, 38)                       # a hat stand's picture, and a dummy's
ROWS = (148, 202, 256, 310, 364, 418)  # where the feet of each row's stands are (room to walk between them)
COLS = (62, 96, 130, 190, 224, 258)    # the middles of the stands of a row: three left of the runner, three right
#       what stands where, row by row, left to right (js/data/looks.js ids; None: nothing)
STANDS = (
    (('hat', 'beanie'), ('hat', 'cap'), ('hat', 'straw'), ('cape', 'striped'), ('cape', 'leafy'), ('cape', 'trimmed')),
    (('hat', 'flowers'), ('hat', 'cowboy'), ('hat', 'tophat'), ('cape', 'starry'), ('cape', 'flame'), ('cape', 'royal')),
    (('hat', 'wizard'), ('hat', 'viking'), None, ('top', 'breton'), ('top', 'sailor'), ('top', 'tux')),
    (('hair', 'pony'), ('hair', 'spiky'), ('hair', 'curly'), ('hair', 'buns'), ('hair', 'braids'), ('hair', 'pigtails')),
    (('hair', 'topknot'), ('hair', 'afro'), ('hair', 'mohawk'), ('hairc', 'white'), ('hairc', 'ash'), ('hairc', 'pink')),
    (('hairc', 'cherry'), ('hairc', 'violet'), ('hairc', 'sky'), ('hairc', 'ocean'), ('hairc', 'mint'), None),
)
WIG = 'brown'                          # the hair on the wooden heads (what is tried on comes in the player's own colour)
TAILOR = dict(hair='buns', hairc='white', skin='tan', top='purple')
PLANTS = ((124, 74),)
CHAIR = (245, 386)                     # the barber's chair, where the last row has no stand
BOXES = ((96, 70), (120, 220))         # hat boxes: by the back wall, and where a hat stand would be
STRIPS = {'counter': (2, 620)}
TO = {'door': 'plaza'}
UNDER = {'door'}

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
    rx0, rx1 = MID - 7, MID + 6                                                           # the runner from the door
    paint(g, rect(rx0, 92, rx1, y1 - WALL), TEAL)
    for x in (rx0, rx1):
        paint(g, rect(x, 92, x, y1 - WALL), GOLD)
    paint(g, rect(rx0, 92, rx1, 92), GOLD)
    for x in (rx0 + 2, rx1 - 2):
        paint(g, {(x, y) for y in range(95, y1 - WALL, 3)}, TEAL_L)
    for y in range(99, y1 - WALL - 4, 12):
        paint(g, {(MID - 1, y), (MID, y), (MID - 2, y + 1), (MID + 1, y + 1), (MID - 1, y + 2), (MID, y + 2)}, TEAL_L)
    for (cx, cy, rx, ry) in ((64, 97, 20, 8),):                                  # a round rug before the mirror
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
    # two shelves of cloth in the middle, and a pattern pinned up by the counter
    shelf(g, 120, 181, 46, 7)
    shelf(g, 120, 181, 60, 23)
    dx = 60
    paint(g, rect(192 + dx, 37, 209 + dx, 52), WOOD_D)
    paint(g, rect(193 + dx, 38, 208 + dx, 51), '#f7efdc')
    paint(g, {(x + dx, 41) for x in range(197, 205)} | {(197 + dx, y) for y in range(41, 45)} | {(204 + dx, y) for y in range(41, 45)} | {(199 + dx, y) for y in range(44, 50)}
          | {(202 + dx, y) for y in range(44, 50)} | {(x + dx, 49) for x in range(199, 203)}, '#4a86dc')          # (a shirt drawn in blue chalk)
    paint(g, {(195 + dx, 48), (206 + dx, 40)}, '#e0455a')
    for lx in (110, 190):                                                          # lamps on the wall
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
    # the doorway: the light of the square lies on the step and fades into the dark outside
    paint(g, rect(DOOR[0], y1 - WALL + 1, DOOR[1], y1), '#e9d9a8')
    paint(g, rect(DOOR[0], y1 - WALL + 1, DOOR[0] + 1, y1) | rect(DOOR[1] - 1, y1 - WALL + 1, DOOR[1], y1), WOOD_D)
    paint(g, rect(DOOR[0] + 2, y1 - 1, DOOR[1] - 2, y1), '#cdb47c')
    for y in range(y1 + 1, y1 + 7):
        for x in range(DOOR[0] + 2 + (y - y1), DOOR[1] - 1 - (y - y1)):
            if y < y1 + 3 or (x + y) % 2 == 0:
                g.put(x, y, blend('#e9d9a8', DARK, (y - y1) / 8))
    return g, Img(W, H)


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
    if hair and 'back' in herodata.HERO['HAIR'][hair]:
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


def dyestand(dye=None):
    """A round bottle of hair dye on a post (or empty: the player has it on), corked."""
    im = Img(*STAND)
    foot(im, 20)
    paint(im, rect(7, 19, 14, 20), WOOD_L)                                        # the little shelf it stands on
    paint(im, rect(7, 20, 14, 20), WOOD_D)
    glass = ell(10.5, 13.5, 5.2, 5.4) | rect(9, 6, 12, 9)
    paint(im, glass, '#dff2f8')
    paint(im, rect(9, 3, 12, 5), WOOD)                                            # the cork
    paint(im, rect(9, 3, 12, 3), WOOD_L)
    if dye:
        light, mid, dark = herodata.LOOKS['HAIR_COLOURS'][dye]
        liquid = {(x, y) for x, y in ell(10.5, 13.5, 4.2, 4.4) if y >= 10}
        paint(im, liquid, mid)
        paint(im, {(x, y) for x, y in liquid if y == 10}, light)
        paint(im, {(x, y) for x, y in liquid if x >= 13 or y >= 17}, dark)
    paint(im, {(7, 12), (7, 13), (8, 11)}, '#ffffff')                              # the shine on the glass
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


def counter_frame(i):
    """The counter: the tailor behind it, a till, folded cloth and pins."""
    im = Img(64, 50)
    who = crop(herodata.figure(**TAILOR), 0, 0, 19, 23)
    who = outline(who)
    paint(who, {(6, 16), (6, 17), (7, 18), (7, 19), (13, 16), (13, 17), (12, 18), (12, 19), (12, 20)}, '#ffe14a')     # the tape round her neck
    paint(who, {(6, 17), (12, 19)}, '#b0801c')
    im.paste(who, 22, i)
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

    draw = {'hat': hatstand, 'cape': dummy, 'top': topdummy, 'hair': wighead, 'hairc': dyestand}
    for row, stands in enumerate(STANDS):
        for x, stand in zip(COLS, stands):
            if not stand:
                continue
            kind, cid = stand
            base = ROWS[row]
            place(f'{kind}_{cid}', name_of(kind, cid), f'{kind}-{cid}', draw[kind](cid), (x - STAND[0] // 2, base - STAND[1] + 1), (x, base + 8), whole=True)
            places[f'{kind}_{cid}']['label'] = (x, base - STAND[1] + 2)          # (the prices of a row in one line, whatever the hat's height)
    place('mirror', 'Mirror', 'mirror', mirror(), (50, 48), (64, 98))
    place('tailor', 'Tailor', 'counter', strip([counter_frame(0), counter_frame(1)]), (213, 46), (245, 100))
    place('door', 'Door', 'door', door(), (MID - 12, ROOM[3] - 18), (MID, ROOM[3] - 11), 'down')
    props = []
    for sprite, img, at in [('plant', plant(), at) for at in PLANTS] + [('boxes', boxes(), at) for at in BOXES] + [('chair', chair(), CHAIR)]:
        img, at = fit(img, at)
        props.append({'sprite': sprite, 'img': img, 'at': at, 'size': (img.w, img.h), 'base': at[1] + img.h - 1, 'foot': R.PROP_FOOT})
    return places, props


def name_of(kind, cid):
    """What a thing of the shop is called (js/data/looks.js clothName)."""
    looks = herodata.LOOKS
    return {'hat': lambda: looks['HAT_NAMES'][cid], 'cape': lambda: looks['CAPES'][cid]['name'], 'top': lambda: looks['TOPS'][cid]['name'],
            'hair': lambda: f"{looks['HAIRS'][cid]} hair", 'hairc': lambda: f"{looks['DYES'][cid]} hair dye"}[kind]()


def feet(places):
    """What may not be stepped on, as boxes (x0, y0, x1, y1) on the floor: the foot of each place."""
    out = {'mirror': (52, 84, 76, 91), 'tailor': (214, 80, 275, 95)}
    for pid, p in places.items():
        if pid.startswith(('hat_', 'cape_', 'top_', 'hair_', 'hairc_')):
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
            slim = p['sprite'].startswith(('hat-', 'cape-', 'top-', 'hair-', 'hairc-'))
            cast(ground, p['at'][0] + p['size'][0] / 2, p['base'] + .5, 8 if slim else p['size'][0] / 2 + 1, 2.4, .26)
    if not ground.opaque() or (ground.w, ground.h) != (W, H):
        sys.exit('clothes: the floor must be a full picture with no holes')
    reached = R.check_layout(rows, places, SPAWN, CORE, UNDER, 'clothes')
    wanted = {'ground.png': ground, 'front.png': front, 'tile.png': Img(32, 32, DARK), 'hat-none.png': hatstand(), 'cape-none.png': dummy(), 'top-none.png': dummy(), 'hair-none.png': wighead(), 'hairc-none.png': dyestand()}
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
