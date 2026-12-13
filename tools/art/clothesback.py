"""The clothes shop's back room: through the arch at the end of the shop's runner (clothesshop.py), a second room walked in.

Mint paper on the walls, the same cream tiles. On the left the season's corner: up to ten stands of what the shop has in
this season (js/data/looks.js SEASONAL), the season's own sign over them on the back wall, and something of the season
(a pot of tulips, a beach ball, pumpkins, a snowman) on a stand the season leaves empty. On the right the week's stands
(WEEKLY: four hats, two capes, two tops), then two glass cases, the face accessories on little busts and the neck ones, and
nearest the door the boots, a pair in each colour on two low shelves. The back accessories hang on the back wall: shown,
not sold yet (NOT_SOLD_YET).

What stands on the season's and the week's stands changes with the date (js/game/stock.js), so those stands are places
with a number ("season_3", "weekhat_2") and every hat, cape and top that can stand on one is drawn here; js/ui/clothes.js
puts the right picture on each. build() draws the pictures into assets/clothesback/, writes js/data/clothesback.js and a
picture of the whole room into build/sheets/.
"""
import json
import os
import sys

from px import Img, blend, text
from world import CELL, GOLD, GOLD_D, GOLD_L, WOOD, WOOD_D, WOOD_L, cast, crop, ell, fit, outline, paint, rect, shade
from library import door, plant
import casinoroom as R
import herodata
import clothesshop as S

W, H = 432, 420
MID = W // 2
ROOM = (32, 28, 399, 405)
WALL = 6
BACK_TOP, BACK_FOOT = 32, 75
CORE = (ROOM[0], ROOM[1], ROOM[2] + 1, ROOM[3] + 1)
FLOOR = (44, 80, 388, 397)
DOOR = (MID - 11, MID + 10)
SPAWN = (MID, ROOM[3] - 23)
DARK = S.DARK

STAND = S.STAND
ROWS = (140, 194, 248, 302, 356)
COLS = S.COLS
LOOKS = herodata.LOOKS
SEASONS = ('spring', 'summer', 'autumn', 'winter')
SEASON_SLOTS = 12                          # (js/data/tuning/clothes.js season)
WEEK = (('hat', 4), ('cape', 2), ('top', 2))
# the stands, row by row, left to right: ('season', n), ('week', kind, n), or None (DECOR stands there)
STANDS = (
    (('season', 1), ('season', 2), ('season', 3), ('season', 4), ('week', 'hat', 1), ('week', 'hat', 2), ('week', 'hat', 3), ('week', 'hat', 4)),
    (('season', 5), ('season', 6), ('season', 7), ('season', 8), ('week', 'cape', 1), ('week', 'cape', 2), ('week', 'top', 1), ('week', 'top', 2)),
    (('season', 9), ('season', 10), ('season', 11), ('season', 12), None, None, None, None),
)
FACE = tuple(LOOKS['ACCESSORIES']['face'])
NECK = tuple(LOOKS['ACCESSORIES']['neck'])
BACK = tuple(LOOKS['ACCESSORIES']['back'])
BOOTS = tuple(f'{c}boots' for c in LOOKS['CLOTHS'])
GAP = 18                                   # how far apart the things on a case or a shelf stand
BUST = (14, 17)
PAIR = (14, 11)
# the cases and shelves: (what is on it, its top left corner); the things on it stand on its top
CASES = (
    ('face', FACE, (240, ROWS[2] - 20)),
    ('neck', NECK, (240, ROWS[3] - 20)),
    ('boots', BOOTS[:5], (66, ROWS[4] - 20)),
    ('boots', BOOTS[5:], (240, ROWS[4] - 20)),
)
DECOR = (
    ('palm', (46, 70)), ('palm', (364, 70)), ('palm', (46, 368)), ('palm', (364, 368)),
    ('lamp', (49, 146)), ('lamp', (49, 262)), ('lamp', (373, 146)), ('lamp', (373, 262)),
    ('ottoman', (90, 292)), ('table', (130, 282)), ('fern', (178, 294)),
)
TO = {'door': 'clothes'}
UNDER = {'door'}

PAPER, PAPER_B, PAPER_L = '#bfe3cf', '#acd6bf', '#d9f0e2'
SEASON_LOOK = {                            # each season's sign: board colours, its word, and a little picture by the word
    'spring': ('#ffd0e0', '#e07aa0', 'SPRING'),
    'summer': ('#fff0a0', '#e0a020', 'SUMMER'),
    'autumn': ('#ffc890', '#c0602a', 'AUTUMN'),
    'winter': ('#dff2ff', '#4a86dc', 'WINTER'),
}
SIGN = (62, 22)
SIGN_AT = (60, 36)


# ------------------------------------------------------------------ the room
def land():
    """The floor and the walls, the back accessories hung up on the back wall, the week's board."""
    g = Img(W, H, DARK)
    x0, y0, x1, y1 = ROOM
    for y in range(BACK_FOOT + 1, y1 + 1):
        for x in range(x0, x1 + 1):
            u, v = (x - MID) % 24, (y - 80) % 16
            c = S.TILE if (u < 12) == (v < 8) else S.TILE_B
            if u % 12 == 0 and v % 8 == 0:
                c = S.TILE_D
            elif v % 8 == 0 and u % 12 < 4:
                c = S.TILE_L if c == S.TILE else S.TILE
            g.put(x, y, c)
    for (cx, cy, rx, ry, a, b) in ((135, 170, 78, 40, '#c86a8a', '#e88aa8'), (297, 170, 78, 40, '#2f6f78', '#58a9ac')):     # rugs: the season's, the week's
        for x, y in ell(cx, cy, rx, ry):
            g.put(x, y, a if (abs(x - cx) / rx) ** 2 + (abs(y - cy) / ry) ** 2 > .8 else (b if (x // 4 + y // 4) % 2 else a))
    rx0, rx1 = MID - 7, MID + 6                                                           # the runner, on from the shop's
    paint(g, rect(rx0, 80, rx1, y1 - WALL), S.TEAL)
    for x in (rx0, rx1):
        paint(g, rect(x, 80, x, y1 - WALL), GOLD)
    for y in range(87, y1 - WALL - 4, 12):
        paint(g, {(MID - 1, y), (MID, y), (MID - 2, y + 1), (MID + 1, y + 1), (MID - 1, y + 2), (MID, y + 2)}, S.TEAL_L)
    for y in range(BACK_FOOT + 1, BACK_FOOT + 5):
        for x in range(x0 + WALL, x1 - WALL + 1):
            if y < BACK_FOOT + 3 or (x + y) % 2 == 0:
                g.p[y][x] = blend(g.p[y][x], '#2a1c24', .3)

    # the back wall: mint paper in stripes, teal panels under a gold rail
    paint(g, rect(x0, BACK_TOP, x1, BACK_FOOT), PAPER)
    for x in range(x0 + 2, x1 + 1, 8):
        paint(g, rect(x, BACK_TOP, x + 3, BACK_FOOT - 12), PAPER_B)
        paint(g, {(x + 5, y) for y in range(BACK_TOP + 3, BACK_FOOT - 13, 7)}, PAPER_L)
    paint(g, rect(x0, BACK_FOOT - 12, x1, BACK_FOOT - 12), GOLD_L)
    paint(g, rect(x0, BACK_FOOT - 11, x1, BACK_FOOT - 11), GOLD_D)
    paint(g, rect(x0, BACK_FOOT - 10, x1, BACK_FOOT), S.TEAL_D)
    for x in range(x0 + WALL + 2, x1 - WALL - 8, 12):
        paint(g, rect(x, BACK_FOOT - 8, x + 8, BACK_FOOT - 2), S.TEAL)
        paint(g, rect(x, BACK_FOOT - 8, x + 8, BACK_FOOT - 8), S.TEAL_L)
    backs_on_wall(g)
    week_board(g, 288, 36)

    # the walls' tops, gold studs on them
    for box in ((x0, y0, x1, BACK_TOP - 1), (x0, y0, x0 + WALL - 1, y1), (x1 - WALL + 1, y0, x1, y1), (x0, y1 - WALL + 1, x1, y1)):
        paint(g, rect(*box), S.TOP)
    paint(g, rect(x0, y0, x1, y0) | rect(x0, y0, x0, y1), S.TOP_L)
    paint(g, rect(x0 + WALL - 1, BACK_TOP, x0 + WALL - 1, y1 - WALL), S.TOP_D)
    paint(g, rect(x1 - WALL + 1, BACK_TOP, x1 - WALL + 1, y1 - WALL), S.TOP_L)
    paint(g, rect(x1, y0, x1, y1) | rect(x0, y1, x1, y1), S.TOP_D)
    paint(g, rect(x0 + WALL, y1 - WALL + 1, x1 - WALL, y1 - WALL + 1), S.TOP_L)
    paint(g, rect(x0, BACK_TOP - 1, x1, BACK_TOP - 1), GOLD_D)
    for y in range(BACK_TOP + 8, y1 - WALL, 16):
        for x in (x0 + 2, x1 - 3):
            paint(g, rect(x, y, x + 1, y + 1), GOLD)
            g.put(x, y, GOLD_L)
    # the way back into the shop: an open arch, the shop's light coming through
    paint(g, rect(DOOR[0], y1 - WALL + 1, DOOR[1], y1), '#e9d9a8')
    paint(g, rect(DOOR[0], y1 - WALL + 1, DOOR[0] + 1, y1) | rect(DOOR[1] - 1, y1 - WALL + 1, DOOR[1], y1), WOOD_D)
    return g, Img(W, H)


def backs_on_wall(g):
    """The back accessories on pegs in the middle of the back wall, seen from behind, a SOON plate under them."""
    n = len(BACK)
    if not n:
        return
    room = (SIGN_AT[0] + SIGN[0] + 4, 286)                  # (between the season's sign and the week's board)
    gap = min(24, (room[1] - room[0]) // n)
    mid = (room[0] + room[1]) // 2
    left = mid - (n * gap) // 2
    for k, acc in enumerate(BACK):
        on = Img(*herodata.FRAME)
        for behind in (True, False):
            layer, colours = herodata.acc_layer(acc, 'up', behind)
            if layer:
                herodata.lay(on, layer, colours)
        on = outline(on)
        img, (ox, oy) = fit(on)
        x, y = left + k * gap + (gap - img.w) // 2, 38 + max(0, 24 - img.h) // 2
        paint(g, {(left + k * gap + gap // 2, 35), (left + k * gap + gap // 2, 36)}, WOOD_D)          # its peg
        g.paste(img, x, y)
    w = 4 * 4 + 5
    px0 = mid - w // 2
    paint(g, rect(px0, 54, px0 + w, 61), WOOD_D)
    paint(g, rect(px0 + 1, 55, px0 + w - 1, 60), '#fff1c8')
    text(g, px0 + 3, 56, 'SOON', '#7a1c1c')


def week_board(g, x, y):
    """A board on the back wall: THIS WEEK, in chalk."""
    paint(g, rect(x, y, x + 47, y + 16), WOOD_D)
    paint(g, rect(x + 1, y + 1, x + 46, y + 15), '#2f4a3a')
    text(g, x + 9, y + 3, 'THIS', '#f3ead8')
    text(g, x + 9, y + 9, 'WEEK', '#ffd24a')
    paint(g, {(x + 3, y + 4), (x + 4, y + 3), (x + 5, y + 4), (x + 4, y + 5)}, '#ffd24a')       # (a star either side)
    paint(g, {(x + 42, y + 10), (x + 43, y + 9), (x + 44, y + 10), (x + 43, y + 11)}, '#ffd24a')


# ------------------------------------------------------------- what stands in it
def season_sign(season):
    """The season's board, hung on the back wall over its corner."""
    light, dark, word = SEASON_LOOK[season]
    im = Img(*SIGN)
    shade(im, rect(0, 2, SIGN[0] - 1, SIGN[1] - 1), WOOD, WOOD_L, WOOD_D)
    paint(im, rect(2, 4, SIGN[0] - 3, SIGN[1] - 3), light)
    paint(im, rect(2, SIGN[1] - 3, SIGN[0] - 3, SIGN[1] - 3), blend(light, dark, .4))
    paint(im, {(14, 0), (14, 1), (47, 0), (47, 1)}, GOLD_D)                           # its two cords
    text(im, 21, 9, word, dark)
    icon = {
        'spring': lambda: (paint(im, ell(10, 11, 3, 3), '#ff8ab4'), paint(im, {(10, 11)}, '#ffd24a'), paint(im, rect(10, 14, 10, 17), '#4a9a3a')),
        'summer': lambda: (paint(im, ell(10, 12, 4, 4), '#ffc030'), paint(im, {(10, 6), (10, 18), (4, 12), (16, 12), (6, 8), (14, 8), (6, 16), (14, 16)}, '#ffc030')),
        'autumn': lambda: (paint(im, {(10, 7), (9, 8), (10, 8), (11, 8), (7, 9), (8, 9), (9, 9), (10, 9), (11, 9), (12, 9), (13, 9), (8, 10), (9, 10), (10, 10), (11, 10), (12, 10),
                                      (7, 11), (8, 11), (9, 11), (10, 11), (11, 11), (12, 11), (13, 11), (9, 12), (10, 12), (11, 12), (10, 13), (10, 14), (10, 15)}, '#d0622a')),
        'winter': lambda: paint(im, {(10, y) for y in range(7, 18)} | {(x, 12) for x in range(5, 16)} | {(6 + i, 8 + i) for i in range(9)} | {(14 - i, 8 + i) for i in range(9)}, '#4a86dc'),
    }[season]
    icon()
    return outline(im)


def season_prop(season):
    """Something of the season on a stand the season leaves empty (the size of a stand)."""
    im = Img(*STAND)
    if season == 'spring':                                 # a pot of tulips
        for x, c in ((6, '#f05a6a'), (10, '#ffd24a'), (14, '#ec74a8')):
            paint(im, rect(x + 1, 20, x + 1, 27), '#3f7f3a')
            shade(im, rect(x, 15, x + 3, 19), c, blend(c, '#ffffff', .4), blend(c, '#1a1020', .3))
            paint(im, {(x + 1, 14), (x + 3, 14)}, c)
        paint(im, {(5, 24), (6, 23), (17, 24), (16, 23)}, '#4a9a3a')
        shade(im, rect(4, 28, 17, 29) | rect(5, 30, 16, 36), '#c8683a', '#e8925a', '#8a4020')
    elif season == 'summer':                               # a beach ball on a towel, a bucket
        paint(im, rect(1, 33, 20, 36), '#4ab4e8')
        paint(im, {(x, y) for x in range(1, 21) for y in range(33, 37) if x % 4 < 2}, '#ffffff')
        ball = ell(10.5, 26, 6, 6)
        paint(im, ball, '#ffffff')
        paint(im, {(x, y) for x, y in ball if x < 8}, '#e0383a')
        paint(im, {(x, y) for x, y in ball if x > 13}, '#2f6fc8')
        paint(im, {(x, y) for x, y in ball if y < 23 and 8 <= x <= 13}, '#ffd24a')
        paint(im, {(8, 23), (9, 22)}, '#ffffff')
    elif season == 'autumn':                               # pumpkins piled
        for cx, cy, r in ((7, 31, 5), (15, 31, 5), (11, 24, 4.5)):
            shade(im, ell(cx, cy, r + 1, r), '#e8761e', '#ffb050', '#a84a14')
            paint(im, {(cx, y) for y in range(int(cy - r + 2), int(cy + r - 1))}, '#c85a14')
            paint(im, {(cx, int(cy - r) - 1), (cx + 1, int(cy - r) - 2)}, '#5a6a2a')
        paint(im, {(3, 36), (19, 36), (12, 36)}, '#c0602a')
    else:                                                  # a snowman with a scarf
        shade(im, ell(10.5, 30, 6.5, 6), '#ffffff', '#ffffff', '#c8d8f0')
        shade(im, ell(10.5, 19, 4.5, 4.5), '#ffffff', '#ffffff', '#c8d8f0')
        paint(im, {(9, 18), (12, 18)}, '#2a2834')
        paint(im, {(11, 20), (12, 20)}, '#f07a1a')
        paint(im, rect(6, 23, 15, 24) | rect(13, 25, 14, 28), '#e0383a')
        paint(im, {(10, 28), (10, 31), (10, 34)}, '#2a2834')
        paint(im, rect(7, 12, 14, 13) | rect(8, 8, 13, 12), '#2a2834')
    return outline(im)


def bust(place, acc=None):
    """A little wooden bust on a case, with an accessory on (or none: the player has it on)."""
    on = Img(*herodata.FRAME)
    wood = {'s': S.LINEN, 'S': S.LINEN_D, 'o': S.LINEN, 'e': S.LINEN_D, 'u': S.LINEN, 't': S.LINEN, 'T': S.LINEN_D}
    herodata.lay(on, herodata.HERO['HEAD']['down'], wood)
    paint(on, rect(6, 16, 13, 16) | rect(5, 17, 14, 19), S.LINEN)                     # its shoulders
    paint(on, rect(5, 19, 14, 19) | rect(13, 17, 14, 19), S.LINEN_D)
    if acc:
        for behind in (True, False):
            layer, colours = herodata.acc_layer(acc, 'down', behind)
            if layer:
                herodata.lay(on, layer, colours)
    im = Img(*BUST)
    im.paste(crop(on, 3, 4, 16, 19), 0, 0)
    paint(im, rect(4, 16, 9, 16), WOOD_D)                                             # its little foot
    return outline(im)


def boots_pair(boots=None):
    """A pair of boots on a shelf (or none: the player has them on)."""
    im = Img(*PAIR)
    if boots:
        light, mid, dark = herodata.boot_colours(boots).values()
        for x0 in (1, 7):
            paint(im, rect(x0, 1, x0 + 3, 6), mid)                                    # the leg of the boot
            paint(im, rect(x0, 1, x0, 6), light)
            paint(im, rect(x0, 1, x0 + 3, 1), light)
            paint(im, rect(x0, 7, x0 + 5, 9), mid)                                    # the foot
            paint(im, rect(x0, 9, x0 + 5, 9), dark)
            paint(im, rect(x0 + 3, 2, x0 + 3, 6), dark)
        return outline(im)
    paint(im, rect(2, 9, 11, 9), '#c9b48c')                                          # (the dust where they stood)
    return im


def case(kind, n):
    """A glass case (an accessory's) or a low shelf (boots) the things stand on."""
    wide = 16 + n * GAP - (GAP - BUST[0])
    im = Img(wide, 21)
    if kind == 'boots':
        shade(im, rect(0, 1, wide - 1, 3), WOOD_L, '#e0b27a', WOOD)
        paint(im, rect(1, 4, wide - 2, 18), WOOD_D)
        paint(im, rect(2, 5, wide - 3, 17), '#7a4f2a')
        for x in range(3, wide - 6, 9):
            paint(im, {(x, 9), (x + 1, 9), (x, 13), (x + 1, 13)}, '#5a3a22')
        paint(im, rect(2, 19, 4, 20) | rect(wide - 5, 19, wide - 3, 20), WOOD_D)
        return outline(im)
    shade(im, rect(0, 1, wide - 1, 2), GOLD_L, GOLD, GOLD_D)                         # a gold edge round a glass top
    paint(im, rect(1, 3, wide - 2, 12), '#bfe6f0')
    for x in range(4, wide - 4, 7):
        paint(im, {(x, 4), (x + 1, 5), (x + 2, 6)}, '#eaffff')                       # the shine on the glass
    paint(im, rect(1, 7, wide - 2, 12), '#9fd0de')
    paint(im, rect(1, 13, wide - 2, 18), S.TEAL)
    paint(im, rect(1, 13, wide - 2, 13), GOLD_D)
    paint(im, rect(1, 18, wide - 2, 18), S.TEAL_DD)
    paint(im, rect(2, 19, 4, 20) | rect(wide - 5, 19, wide - 3, 20), WOOD_D)
    return outline(im)


def scene():
    """Everything that stands in the room. Returns (places, props, sprites): sprites, the pictures stands may change to."""
    places = {}

    def place(pid, name, sprite, img, at, spot, face='up', whole=False):
        if not whole:
            img, at = fit(img, at)
        top = next(y for y, r in enumerate(img.p) if any(c[3] for c in r))
        places[pid] = {'name': name, 'sprite': sprite, 'img': img, 'at': at, 'size': (img.w, img.h), 'base': at[1] if pid in UNDER else at[1] + img.h - 1,
                       'spot': spot, 'face': face, 'label': (at[0] + img.w // 2, at[1] + top - 1)}
        if pid in TO:
            places[pid]['to'] = TO[pid]

    for row, stands in enumerate(STANDS):
        for x, stand in zip(COLS, stands):
            if not stand:
                continue
            base = ROWS[row]
            pid = f'season_{stand[1]}' if stand[0] == 'season' else f'week{stand[1]}_{stand[2]}'
            name = 'The season’s stand' if stand[0] == 'season' else 'This week’s stand'
            first = season_prop('winter') if stand[0] == 'season' else S.hatstand()
            place(pid, name, 'season-winter' if stand[0] == 'season' else f'{stand[1]}-none', first, (x - STAND[0] // 2, base - STAND[1] + 1), (x, base + 8), whole=True)
            places[pid]['label'] = (x, base - STAND[1] + 2)
    props = []
    for kind, ids, (cx, cy) in CASES:
        if not ids:
            continue                                       # (nothing of the kind drawn yet)
        img = case(kind, len(ids))
        props.append({'sprite': f'case-{kind}-{len(ids)}', 'img': img, 'at': (cx, cy), 'size': (img.w, img.h), 'base': cy + img.h - 1, 'foot': R.PROP_FOOT})
        size = PAIR if kind == 'boots' else BUST
        for k, cid in enumerate(ids):
            x = cx + 8 + k * GAP + size[0] // 2
            pic = boots_pair(cid) if kind == 'boots' else bust(kind, cid)
            place(f'{kind}_{cid}', S.name_of(kind, cid), f'{kind}-{cid}', pic, (x - size[0] // 2, cy - size[1] + 1), (x, cy + 28), whole=True)
            places[f'{kind}_{cid}']['label'] = (x, cy - size[1] + 1)
    place('seasonsign', 'The season', 'sign-winter', season_sign('winter'), SIGN_AT, (SIGN_AT[0] + SIGN[0] // 2, BACK_FOOT + 20), whole=True)
    place('door', 'Into the shop', 'door', door(), (MID - 12, ROOM[3] - 18), (MID, ROOM[3] - 11), 'down')
    drawn = {'palm': S.palm(), 'fern': plant(), 'boxes': S.boxes(), 'lamp': S.floorlamp(), 'table': S.foldtable(), 'ottoman': S.ottoman()}
    for sprite, at in DECOR:
        img, at = fit(drawn[sprite], at)
        props.append({'sprite': sprite, 'img': img, 'at': at, 'size': (img.w, img.h), 'base': at[1] + img.h - 1, 'foot': R.PROP_FOOT})

    # every picture a changing stand can show: the season's things and the week's, the empty stands, the seasons' own
    draw = {'hat': S.hatstand, 'cape': S.dummy, 'top': S.topdummy}
    sprites = {f'{kind}-none': S.hatstand() if kind == 'hat' else S.dummy() for kind in draw}
    for cid in [*sum(LOOKS['SEASONAL'].values(), []), *LOOKS['WEEKLY']]:
        kind = 'hat' if cid in LOOKS['HAT_NAMES'] else 'cape' if cid in LOOKS['CAPES'] else 'top'
        sprites[f'{kind}-{cid}'] = draw[kind](cid)
    for season in SEASONS:
        sprites[f'season-{season}'] = season_prop(season)
        sprites[f'sign-{season}'] = season_sign(season)
    sprites['face-none'] = bust('face')
    sprites['neck-none'] = bust('neck')
    sprites['boots-none'] = boots_pair()
    return places, props, sprites


def feet(places):
    out = {}
    for pid, p in places.items():
        if pid.startswith(('season_', 'weekhat_', 'weekcape_', 'weektop_')):
            mid = p['at'][0] + STAND[0] // 2
            out[pid] = (mid - 6, p['base'] - 4, mid + 5, p['base'])
    return out


HEADER = """\
// The clothes shop's back room: a room the player walks around in, through the arch at the end of the shop's runner
// (js/data/clothes.js). It is read like the Library (js/data/library.js). "season_<n>" and "week<kind>_<n>" are stands whose
// things change with the date (js/game/stock.js; js/ui/clothes.js puts them on); "face_<id>", "neck_<id>" and "boots_<id>"
// stand on cases and shelves (the ids are those of js/data/looks.js).
//
// Written by tools/art/build.py (tools/art/clothesback.py), which also draws the pictures: change it there.
"""


def build(root, sheets):
    """Draws everything, writes js/data/clothesback.js, and returns one line saying what was made."""
    out_dir = os.path.join(root, 'assets', 'clothesback')
    os.makedirs(out_dir, exist_ok=True)
    places, props, sprites = scene()
    rows = R.walk_rows(props, feet(places), FLOOR, (W, H))
    ground, front = land()
    for p in list(places.values()) + props:
        if p['sprite'] == 'door' or p['sprite'].startswith(('face-', 'neck-', 'boots-', 'sign-')):
            continue                                         # (on a case, a shelf or the wall: that throws the shadow, or none)
        slim = p['sprite'].startswith(('hat-', 'cape-', 'top-', 'season-'))
        cast(ground, p['at'][0] + p['size'][0] / 2, p['base'] + .5, 8 if slim else p['size'][0] / 2 + 1, 2.4, .26)
    if not ground.opaque() or (ground.w, ground.h) != (W, H):
        sys.exit('clothesback: the floor must be a full picture with no holes')
    reached = R.check_layout(rows, places, SPAWN, CORE, UNDER, 'clothesback')
    wanted = {'ground.png': ground, 'front.png': front, 'tile.png': Img(32, 32, DARK), **{f'{k}.png': v for k, v in sprites.items()}}
    for p in list(places.values()) + props:
        wanted.setdefault(f'{p["sprite"]}.png', p['img'])
    for name, img in wanted.items():
        img.save(os.path.join(out_dir, name))
    for name in os.listdir(out_dir):
        if name.endswith('.png') and name not in wanted:
            os.remove(os.path.join(out_dir, name))

    # the whole room, in winter, a week's things on its stands, somebody in it
    out = ground.copy()
    shown = dict(places)
    week = {'hat': LOOKS['WEEKLY'][:4], 'cape': [c for c in LOOKS['WEEKLY'] if c in LOOKS['CAPES']][:2], 'top': [c for c in LOOKS['WEEKLY'] if c in LOOKS['TOPS']][:2]}
    winter = LOOKS['SEASONAL']['winter']
    for pid, p in shown.items():
        if pid.startswith('season_'):
            n = int(pid.split('_')[1])
            cid = winter[n - 1] if n <= len(winter) else None
            kind = cid and ('hat' if cid in LOOKS['HAT_NAMES'] else 'cape' if cid in LOOKS['CAPES'] else 'top')
            shown[pid] = {**p, 'img': sprites[f'{kind}-{cid}'] if cid else sprites['season-winter']}
        elif pid.startswith('week'):
            kind, n = pid[4:].split('_')
            shown[pid] = {**p, 'img': sprites[f'{kind}-{week[kind][int(n) - 1]}']}
    who = outline(herodata.figure(hair='long', hairc='auburn', top='nordic', cape='aurora', hat='earmuffs', boots='redboots'))
    todo = [(p['base'], i, crop(p['img'], 0, 0, p['size'][0] - 1, p['size'][1] - 1), p['at']) for i, p in enumerate(list(shown.values()) + props)]
    todo.append((SPAWN[1], 999, who, (SPAWN[0] - 10, SPAWN[1] - 27)))
    for _, _, img, at in sorted(todo, key=lambda t: t[:2]):
        out.paste(img, *at)
    out.save(os.path.join(sheets, 'clothesback.png'), 3)

    flat = R._flat
    lines = ['    "dir": "clothesback"', f'    "size": {flat([W, H])}', f'    "core": {flat(list(CORE))}', f'    "spawn": {flat(list(SPAWN))}',
             f'    "cell": {CELL}', '    "ground": "ground"', '    "front": "front"', '    "tile": "tile"',
             '    "walk": [\n' + ',\n'.join(f'        {flat(v)}' for v in rows) + '\n    ]',
             '    "places": {\n' + ',\n'.join(f'        {json.dumps(k)}: {flat(R._place(v))}' for k, v in places.items()) + '\n    }',
             '    "props": [\n' + ',\n'.join(f'        {flat(R._prop(v))}' for v in props) + '\n    ]']
    with open(os.path.join(root, 'js', 'data', 'clothesback.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const CLOTHESBACK = {\n' + ',\n'.join(lines) + '\n};\n')
    return f'clothes shop back room {W}x{H}: {len(places)} places, {len(props)} props, {len(sprites)} pictures for its stands, {reached} squares to walk on'


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    root = os.path.dirname(os.path.dirname(here))
    sheets = os.path.join(root, 'build', 'sheets')
    os.makedirs(sheets, exist_ok=True)
    print(build(root, sheets))
