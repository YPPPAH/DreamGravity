"""The leaderboards' medals: a place badge for the first three of every board (css/boards.css).

A round medal on a ribbon folded in a V, its number struck in the middle:

    medal-1   gold on a red ribbon
    medal-2   silver on a blue ribbon
    medal-3   bronze on a green ribbon

All 18 x 22, clear round them (the game shows them at 2x, sharp; the rest of a board's places are plain CSS plates).

    python3 tools/art/medals.py [sheet.png]     writes assets/boards/<name>.png
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from px import D, Img, blend, sheet  # noqa: E402
from world import outline  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'assets', 'boards')
W, H = 18, 22
CX, CY, R = 8.5, 14, 7.3                    # the medal's middle and size

# metal: light, base, dark, deep (the number), shine
METALS = {
    1: ('#fff09a', '#f2c230', '#b07a10', '#6a4008', '#ffffff'),
    2: ('#ffffff', '#d4dcea', '#8a94aa', '#3e4658', '#ffffff'),
    3: ('#f6c08a', '#d4823e', '#8e4a1c', '#4e260c', '#ffe2c0'),
}
# ribbon: base, dark, stripe
RIBBONS = {
    1: ('#d83a3a', '#8a1c2a', '#ffd24a'),
    2: ('#3a6ad0', '#22408a', '#e8eef8'),
    3: ('#3a9a4a', '#21602a', '#f6c08a'),
}
# 3 x 5 numbers, struck big: 4 x 6
DIGITS = {
    1: ["..#.", ".##.", "..#.", "..#.", "..#.", ".###"],
    2: [".##.", "#..#", "...#", "..#.", ".#..", "####"],
    3: ["###.", "...#", ".##.", "...#", "...#", "###."],
}


def ribbon(im, place):
    base, dark, stripe = RIBBONS[place]
    # two bands from the top corners down to the medal, the right one over the left
    for side in (-1, 1):
        for y in range(0, 10):
            x0 = (1 + y // 2) if side < 0 else (13 - y // 2)
            for i in range(4):
                x = x0 + i
                c = stripe if i == 1 + (side > 0) else (dark if (i == 0) == (side < 0) else base)
                im.put(x, y, c)


def medal(place):
    light, base, dark, deep, shine = METALS[place]
    im = Img(W, H)
    ribbon(im, place)
    for y in range(H):
        for x in range(W):
            d = math.hypot(x - CX, y - CY)
            if d > R:
                continue
            k = (x - CX) + (y - CY)                          # (light from the top left)
            c = base
            if d > R - 1.1:                                   # the rim: lit above, dark below
                c = light if k < -1 else dark
            elif R - 2.3 < d <= R - 1.1:                      # a struck ring inside the rim
                c = dark if k < 0 else light
            elif k < -4:
                c = light
            elif k > 4:
                c = blend(base, dark, .5)
            im.put(x, y, c)
    # the number, struck: deep, with a lit edge under it
    rows = DIGITS[place]
    ox, oy = 7, 11
    for gy, row in enumerate(rows):
        for gx, ch in enumerate(row):
            if ch == '#':
                im.put(ox + gx, oy + gy, deep)
    for gy, row in enumerate(rows):
        for gx, ch in enumerate(row):
            below = rows[gy + 1][gx] if gy + 1 < len(rows) else '.'
            if ch == '#' and below != '#' and im.get(ox + gx, oy + gy + 1)[:3] != tuple(int(deep[i:i + 2], 16) for i in (1, 3, 5)):
                im.put(ox + gx, oy + gy + 1, light)
    im.put(4, 11, shine)
    im.put(5, 10, shine)
    return outline(im, D)


def main():
    os.makedirs(OUT, exist_ok=True)
    items = [medal(p) for p in (1, 2, 3)]
    names = ['medal-1', 'medal-2', 'medal-3']
    for im, name in zip(items, names):
        im.save(os.path.join(OUT, f'{name}.png'))
    if len(sys.argv) > 1:
        sheet(items, 3).save(sys.argv[1], scale=8)


if __name__ == '__main__':
    main()
