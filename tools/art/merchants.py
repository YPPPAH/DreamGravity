"""The travelling merchants (js/game/merchant.js): each a figure in a cloak of its colour beside a cart
under an awning, its goods on the cart. Drawn for every season alike; seen on any map.

Writes assets/merchant/<kind>.png. build.py runs it; it can also run alone:

    python3 tools/art/merchants.py
"""
import os
import sys

from px import Img, sheet
from world import (GOLD, GOLD_D, GOLD_L, STONE, STONE_D, STONE_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, crop, ell, hero_sheet,
                   outline, paint, rect, shade)

# kind: (cloak look, awning, awning's stripe)
KINDS = {
    'peddler': ('gold', '#c8382a', '#f6ecd8'),
    'fishmonger': ('blue', '#2f6fc8', '#e6ecf8'),
    'collector': ('green', '#4a7a3a', '#e8d4b0'),
    'curio': ('purple', '#3d2a6b', '#b08ae0'),
}


def wheel(im, cx, cy):
    paint(im, ell(cx, cy, 3.6, 3.6), WOOD_DD)
    paint(im, ell(cx, cy, 2.6, 2.6), WOOD)
    paint(im, {(int(cx), int(cy))}, WOOD_D)
    for dx, dy in ((0, -2), (0, 2), (-2, 0), (2, 0)):
        im.put(int(cx) + dx, int(cy) + dy, WOOD_D)


def goods(im, kind):
    """What lies on the cart's bed (its top at y 11), by merchant."""
    if kind == 'peddler':                                     # packs, stacked: purple and gold, white edged
        for x0, y0, c, e in ((4, 6, '#7a4fb0', '#f6ecd8'), (10, 5, GOLD, '#fff6c8'), (16, 6, '#2f8f4a', '#f6ecd8'), (13, 1, '#c8382a', '#ffd24a')):
            paint(im, rect(x0, y0, x0 + 5, y0 + 5 if y0 > 2 else y0 + 4), c)
            paint(im, rect(x0, y0, x0 + 5, y0), e)
            paint(im, rect(x0 + 2, y0 + 2, x0 + 3, y0 + 3), e)
    elif kind == 'fishmonger':                                # fish on a bed of ice
        paint(im, rect(3, 8, 22, 10), '#cfe6f6')
        for x0, c in ((4, '#7fa6c4'), (10, '#e0a060'), (16, '#9ab8a0')):
            paint(im, rect(x0, 6, x0 + 4, 7), c)
            paint(im, {(x0 + 5, 5), (x0 + 5, 8), (x0 + 5, 6), (x0 + 5, 7)}, c)
            im.put(x0 + 1, 6, '#1a1020')
        paint(im, {(x, 9) for x in range(3, 23, 3)}, '#ffffff')
    elif kind == 'collector':                                 # stones, and a crystal or two
        shade(im, ell(7, 8, 3.5, 2.6), STONE, STONE_L, STONE_D)
        shade(im, ell(14, 8.5, 3, 2.2), '#a08060', '#c8a880', '#705038')
        for x0, c, l in ((18, '#4ab0c8', '#a0f0ff'), (10, '#7dd06a', '#c8ffb0')):
            paint(im, {(x0, 4), (x0, 5), (x0 - 1, 6), (x0, 6), (x0 + 1, 6), (x0 - 1, 7), (x0, 7), (x0 + 1, 7), (x0 - 1, 8), (x0, 8), (x0 + 1, 8), (x0, 9)}, c)
            paint(im, {(x0, 4), (x0 - 1, 6)}, l)
    else:                                                     # bottles of strange colours, and a lamp
        for x0, c in ((4, '#c8382a'), (8, '#3fa86a'), (12, '#4a7ad8'), (16, '#d8a0ff')):
            paint(im, rect(x0, 6, x0 + 2, 10), c)
            paint(im, rect(x0 + 1, 4, x0 + 1, 5), '#e6ecf8')
            im.put(x0, 6, '#ffffff')
        paint(im, rect(20, 4, 22, 9), WOOD_DD)                # the lamp: lit (its colours are never dimmed)
        paint(im, rect(21, 5, 21, 8), '#ffd24a')
        im.put(21, 6, '#fff6c8')


def cart(kind):
    _, awn, stripe = KINDS[kind]
    im = Img(26, 26)
    for x in (1, 23):                                         # the awning's posts
        paint(im, rect(x, 3, x + 1, 16), WOOD_D)
    for x in range(0, 26):                                    # the awning, striped, with a scalloped edge
        c = awn if (x // 3) % 2 == 0 else stripe
        paint(im, rect(x, 0, x, 3), c)
        if x % 3 != 1:
            im.put(x, 4, c)
    paint(im, rect(0, 0, 25, 0), stripe if kind != 'curio' else '#b08ae0')
    goods(im, kind)
    paint(im, rect(1, 11, 24, 17), WOOD)                      # the bed, planks
    paint(im, rect(1, 11, 24, 11), WOOD_L)
    paint(im, rect(1, 14, 24, 14), WOOD_D)
    paint(im, rect(1, 17, 24, 17), WOOD_DD)
    for x in (1, 12, 24):
        paint(im, rect(x, 11, x, 17), WOOD_D)
    wheel(im, 6, 20)
    wheel(im, 19, 20)
    if kind == 'curio':                                       # gold trim: the rarest of them
        paint(im, rect(2, 12, 23, 12), GOLD_L)
        paint(im, rect(2, 16, 23, 16), GOLD_D)
    return outline(im)


HATS = {'peddler': ('#7a4a2c', '#a8703e', '#c8382a'), 'fishmonger': ('#2a3a5a', '#3e5680', '#e6ecf8'),
        'collector': ('#6a5a3a', '#8f7c52', '#4a7a3a'), 'curio': ('#26264a', '#3e3e74', '#ffd24a')}


def hat(im, kind):
    """A traveller's hat with a wide brim, over the hood: no player wears one, so a merchant is never taken for one."""
    c, l, band = HATS[kind]
    for x, y in rect(2, 0, 13, 4):                             # (what was there of the hood's top goes)
        im.put(x, y, (0, 0, 0, 0))
    paint(im, rect(4, 0, 11, 4), c)
    paint(im, rect(5, 0, 10, 0), l)
    paint(im, rect(4, 3, 11, 3), band)
    paint(im, rect(1, 5, 14, 5), c)
    paint(im, rect(2, 5, 13, 5), l)
    paint(im, rect(1, 6, 14, 6), '#1a1020')


def merchant(kind):
    look = KINDS[kind][0]
    hero = crop(hero_sheet(look), 0, 0, 15, 21)               # standing, facing down
    hero = _lower(hero)
    hat(hero, kind)
    hero = outline(hero)
    c = cart(kind)
    im = Img(13 + c.w, max(hero.h, c.h))
    im.paste(c, 13, im.h - c.h)
    im.paste(hero, 0, im.h - hero.h - 1)
    return im


def _lower(hero):
    """The figure a pixel lower, room over it for the hat."""
    im = Img(16, 23)
    im.paste(hero, 0, 1)
    return im


def build(root):
    out = os.path.join(root, 'assets', 'merchant')
    os.makedirs(out, exist_ok=True)
    made = {k: merchant(k) for k in KINDS}
    for k, im in made.items():
        im.save(os.path.join(out, f'{k}.png'))
    return made


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__))
    made = build(os.path.normpath(os.path.join(here, '..', '..')))
    if len(sys.argv) > 1:
        sheet(list(made.values()), 4, pad=4, bg='#4a9a3a').save(sys.argv[1], 5)
    print('merchants:', ', '.join(f'{k} {im.w}x{im.h}' for k, im in made.items()))
