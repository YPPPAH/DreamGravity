"""Things found in the world, drawn as cards, like gear.py's: shaded from the upper left and outlined, on a backdrop.

    swift_boots  the Swift Boots (an Epic treasure card, js/data/cards.js; js/data/tuning/boots.js): a pair of red-brown
             leather boots, gold cuffs, a strap
             with a gold buckle round each ankle and a little white wing at the near one's, standing on the mine's
             floor (where the chest they lay in stood), a violet glow round them (an epic thing), wind streaking past
             behind them and dust at their heels (they walk faster)

Drawn pixel by pixel (BOOT, WING: one letter a pixel), the boot behind in its shadow's colours.

    python3 tools/art/relics.py             a preview only: build/preview/relics.png
    python3 tools/art/relics.py big out.png the pair alone zoomed (to draw them by), the card beside it, and the card
                                            at its size (and twice it) under them
(tools/art/build.py draws the card's picture and its silhouette with every other card's: assets/art/swift_boots.png,
assets/sil/swift_boots.png. Until 2026-12-25 the boots were an item, their picture assets/art/gear-boots.png.)
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from mine_gear import cave                       # noqa: E402
from px import Img, blend, check, col, hx, pal, sheet, sparkle  # noqa: E402

ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))

# o the outline; Y y g G the gold of the cuff and the buckle, light to dark; S a shine on the toe; L l m d D the
# leather, light to dark; h the heel; s the sole; W w v the feathers, white to grey (their lines)
COLOURS = dict(o='#1a1020', Y='#fff1a0', y='#ffd24a', g='#d9a52c', G='#9a6a10',
               S='#ffe2c0', L='#e9a46a', l='#c4743e', m='#9a4e26', d='#6e3218', D='#46200e',
               h='#5a3a2a', s='#3a2418', W='#ffffff', w='#e2e8f8', v='#b8c2dc')
NEAR = pal(**COLOURS)
# the boot behind: its leather and its gold a step darker, in the near one's shadow
FAR = pal(**{**COLOURS, 'Y': '#e6cf80', 'y': '#d9a52c', 'g': '#a8801c', 'G': '#7a5410', 'S': '#e9a46a',
             'L': '#b8683a', 'l': '#9a4e26', 'm': '#7a3a1c', 'd': '#562812', 'D': '#3a1a0a', 'h': '#46302a', 's': '#2a1a10'})
GLOW = '#b67cf0'                                 # the epic violet (its card's frame: T.rarities epic)

# a boot from the side, its toe to the right: a gold cuff folded over the top, the shaft (lit down its left, round to
# its right), a strap round the ankle with its buckle at the front, the foot out to a rounded toe (its cap's seam, a
# shine), the heel and the sole
BOOT = check('boot', [
    "..oooooooooooo.......",
    ".oYYYYYYYYYYYYo......",
    ".oyyyyyyyyyyyyo......",
    ".ogggggggggggGo......",
    "..oLlmmmmmmmddo......",
    "..oLlmmmmmmmmdo......",
    "..oLlmmmmmmmmdo......",
    "..oLlmmmmmmmmdo......",
    "..oDDDDDDDDDYgo......",
    "..oLlmmmdmmmmdo......",
    "..oLlmmmmdmmmmoo.....",
    "..oLlmmmmmmmmmLLoo...",
    "..oLlmmmmmmmmmmmLLoo.",
    "..oLlmmmmmmmmmmdmmLSo",
    "..oLlmmmmmmmmmmmdmmlo",
    "..oLlmmmmmmmmmmmmmmdo",
    "..ohhhhmmmmmmmmmmmddo",
    "..ossssssssssssssssso",
    "...ooooooooooooooooo.",
], 21)
# its little wing, rising back from the ankle: a long top feather, the others laid under it (their lines soft grey)
WING = check('wing', [
    "ooo.........",
    "oWWoo.......",
    ".oWWWoo.....",
    ".ovvWWWoo...",
    "ooWWWWWWWo..",
    "oWWvvvWWWwo.",
    ".ooWWWWWwwvo",
    ".oWvvvvWwwvo",
    "..ooWWWWwvvo",
    "...oovvvwvo.",
    ".....ooooo..",
], 12)


def pair(s, at=(13, 12)):
    """The pair onto a picture: the boot behind (up and to the right), then the near one, then its wing."""
    fx, fy = at
    s.blit(BOOT, FAR, fx + 10, fy - 3)
    s.blit(BOOT, NEAR, fx, fy)
    s.blit(WING, NEAR, fx - 9, fy + 1)
    return s


def boots():
    """The Swift Boots' card: the pair on the mine's floor, a violet glow round them, wind streaking past behind."""
    s = cave(4409, 29)
    # the violet glow round them, dithered at its edge (as the mine's lantern light is)
    gx, gy, gr = 27, 19, 24
    for y in range(36):
        for x in range(48):
            d = math.hypot((x + .5 - gx) * .85, y + .5 - gy) / gr
            if d < 1:
                k = .45 * (1 - d) ** 1.4
                if (x + y) % 2 and d > .66:
                    k *= .5
                s.p[y][x] = col(blend(s.p[y][x], GLOW, k))
    # wind streaking past behind them: light dashes, bright at their head, fading back
    for y, x0, x1 in ((6, 1, 9), (22, 0, 4), (26, 2, 9), (9, 38, 46)):
        for x in range(x0, x1 + 1):
            k = .6 * (x - x0 + 1) / (x1 - x0 + 1) if x0 < 24 else .6 * (x1 - x + 1) / (x1 - x0 + 1)
            s.put(x, y, blend(s.p[y][x], '#f4ecff', k))
    # their shadow on the floor, and dust kicked up at the heel
    for y in range(28, 33):
        for x in range(48):
            if ((x + .5 - 27) / 15) ** 2 + ((y + .5 - 30.4) / 1.8) ** 2 <= 1:
                s.put(x, y, blend(s.p[y][x], '#08060c', .5))
    for cx, cy, r in ((10.5, 28.5, 1.7), (7, 30, 1.3), (12.5, 31.5, 1)):
        for y in range(36):
            for x in range(48):
                if math.hypot(x + .5 - cx, y + .5 - cy) <= r:
                    s.put(x, y, blend(s.p[y][x], '#d8c8b8', .6 if math.hypot(x + .5 - cx, y + .5 - cy) < r - .6 else .35))
    pair(s)
    sparkle(s, 42, 4, hx('#ffffff'), hx('#d8b0ff'))
    sparkle(s, 3, 13, hx('#ffffff'), hx('#d8b0ff'))
    sparkle(s, 44, 22, hx('#fff6c8'), hx('#ffd24a'))
    for x, y in ((34, 2), (45, 15), (29, 6), (8, 2)):
        s.put(x, y, '#e8d0ff')
    return s


CARDS = {'swift_boots': boots}


def _zoom(img, k):
    out = Img(img.w * k, img.h * k)
    for y in range(img.h):
        for x in range(img.w):
            for dy in range(k):
                out.p[y * k + dy][x * k:(x + 1) * k] = [img.p[y][x]] * k
    return out


def big(path):
    """The pair alone, zoomed eight times on grey; the card beside it, zoomed too; the card at its size and twice it."""
    alone = pair(Img(48, 36, '#3a3f58'))
    card = boots()
    out = Img(48 * 16 + 24, 36 * 8 + 36 * 2 + 12, '#2a2a3a')
    out.paste(_zoom(alone, 8), 0, 0)
    out.paste(_zoom(card, 8), 48 * 8 + 24, 0)
    out.paste(_zoom(card, 2), 0, 36 * 8 + 6)
    out.paste(card, 48 * 2 + 12, 36 * 8 + 6)
    out.save(path)
    print(f'wrote {path}')


def main():
    if len(sys.argv) > 2 and sys.argv[1] == 'big':
        big(sys.argv[2])
        return
    pics = []
    for cid, fn in CARDS.items():
        img = fn()
        if (img.w, img.h) != (48, 36) or not img.opaque():
            sys.exit(f'{cid}: picture must be 48x36 and fully opaque')
        pics.append(img)
    out = os.path.join(ROOT, 'build', 'preview', 'relics.png')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    sheet(pics, 4, labels=list(CARDS)).save(out, 6)
    print(f'preview {out} (the cards themselves: python3 tools/art/build.py)')


if __name__ == '__main__':
    main()
