"""The town hall's bingo (js/game/bingo.js): a picture for each task the cards' own art does not show (packs opened, chips
bet, points given to the town, a merchant traded with, a card new to the Index). Each is 48 x 36 as a card's picture, so
the card's squares all look alike: what the game already draws (a pack, the casino's chips and die, the town's give
board, the peddler and his cart, the Library's lectern and crystal ball) set on a backdrop of its own place, lit from the
upper left, a faint vignette at the edges as the cards' pictures have.

    python3 tools/art/bingotiles.py     writes assets/bingo/<task>.png, and build/sheets/bingotiles.png (6x) to look at
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from px import Img, blend, col, hx, load_png, sheet, sparkle  # noqa: E402
from world import (GRASS, GRASS_D, GRASS_L, STONE, STONE_D, STONE_L, WOOD, WOOD_D, WOOD_L, fit, over)  # noqa: E402
import townlot  # noqa: E402

ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
W, H = 48, 36
ART = lambda name: load_png(os.path.join(ROOT, 'assets', name))  # noqa: E731


def backdrop(top, bottom, floor_at, floor, floor_d):
    """A wall or sky from `top` down to `bottom`, the floor from `floor_at` in two tones, a vignette at the corners."""
    im = Img(W, H)
    for y in range(H):
        for x in range(W):
            if y < floor_at:
                c = blend(col(top), col(bottom), y / max(1, floor_at - 1))
            else:
                c = col(floor if (x + (y - floor_at) * 3) % 9 else floor_d)
            # (darker towards the edges, as the cards' pictures)
            d = max(abs(x - W / 2) / (W / 2), abs(y - H / 2) / (H / 2))
            if d > .78:
                c = blend(c, col('#100c1c'), (d - .78) * 1.4)
            im.p[y][x] = tuple(round(v) for v in c[:3]) + (255,)
    return im


def shadow_under(im, x0, x1, y, k=.35):
    """A soft shadow on the floor under something standing from x0 to x1."""
    for x in range(x0, x1 + 1):
        for dy in (0, 1):
            if 0 <= x < W and 0 <= y + dy < H and (dy == 0 or x % 2):
                im.p[y + dy][x] = tuple(round(v) for v in blend(col(im.p[y + dy][x]), col('#100c1c'), k)[:3]) + (255,)


def packs():
    """A pack held up, its middle with the star in the frame, sparks round it: on the shop's purple."""
    im = backdrop('#3a2a5c', '#24183a', 30, '#4a3a6a', '#3a2c58')
    pack = ART('pack/beginner.png')
    over(im, pack, (W - pack.w) // 2 + 2, -9)
    for x, y in ((6, 8), (41, 6), (8, 27), (43, 24)):
        sparkle(im, x, y, hx('#fff6c8'), hx('#ffd24a'))
    return im


def chips():
    """Stacks of chips and a die on the green felt of a table, its wooden rim in front."""
    im = backdrop('#1e5a3c', '#164a30', 28, WOOD, WOOD_D)
    for x in range(W):
        im.p[28][x] = hx(WOOD_L)
    felt = ART('casino/chip-100.png'), ART('casino/chip-25.png'), ART('casino/chip-500.png')
    for (cx, n, chip) in ((3, 4, felt[2]), (15, 3, felt[1]), (24, 2, felt[0])):
        shadow_under(im, cx + 1, cx + chip.w, 26)
        for k in range(n):
            over(im, chip, cx, 19 - k * 3)
    die = ART('casino/die-5.png')
    shadow_under(im, 33, 32 + die.w, 26, .3)
    over(im, die, 31, 12)
    return im


def town():
    """The town's give board, its plan and its three lit sockets, standing on the lot's sand before the paving."""
    im = backdrop('#b7b0a2', '#9f9889', 27, '#cdb88a', '#b8a272')
    for y in range(27):
        for x in range(W):
            if y % 4 == 3 or (x + ((y // 4) % 2) * 3) % 6 == 5:
                im.p[y][x] = tuple(round(v) for v in blend(col(im.p[y][x]), col('#8f887e'), .7)[:3]) + (255,)
    board, _ = fit(townlot.board(3))
    shadow_under(im, 14, 14 + board.w, 34)
    over(im, board, (W - board.w) // 2, H - board.h - 1)
    return im


def merchant():
    """The peddler and his cart on the road, grass behind."""
    im = backdrop('#7ec8e8', '#bfe6f0', 20, '#c8a878', '#b09060')
    for y in range(14, 20):
        for x in range(W):
            im.p[y][x] = hx(GRASS if (x * 3 + y) % 7 else GRASS_D)
    for x in range(W):
        im.p[13][x] = hx(GRASS_L if x % 3 else GRASS)
    p = ART('merchant/peddler.png')
    shadow_under(im, 7, 6 + p.w, 32)
    over(im, p, (W - p.w) // 2, H - p.h - 4)
    return im


def found():
    """The Library's lectern with the Index open on it, the crystal ball beside: on its boards, its shelves dark behind."""
    im = backdrop('#3a2a24', '#2a1e1a', 27, WOOD, WOOD_D)
    lectern = ART('library/lectern.png')
    orb = ART('library/orb.png')
    ball = Img(22, orb.h)
    for y in range(orb.h):
        for x in range(22):
            ball.p[y][x] = orb.p[y][x]
    ball, _ = fit(ball)
    shadow_under(im, 7, 7 + lectern.w, 33)
    over(im, lectern, 6, H - lectern.h - 2)
    shadow_under(im, 28, 28 + ball.w, 34)
    over(im, ball, 27, H - ball.h - 1)
    sparkle(im, 25, 6, hx('#fff6c8'), hx('#b8a8ff'))
    return im


TILES = {'packs': packs, 'chips': chips, 'town': town, 'merchant': merchant, 'found': found}


def build(root=ROOT):
    folder = os.path.join(root, 'assets', 'bingo')
    os.makedirs(folder, exist_ok=True)
    out = {k: f() for k, f in TILES.items()}
    for k, im in out.items():
        im.save(os.path.join(folder, f'{k}.png'))
    return out


if __name__ == '__main__':
    tiles = build()
    items = list(tiles.values()) + [ART(f'art/{x}.png') for x in ('perch', 'geode', 'gear-compass')]
    out = os.path.join(ROOT, 'build', 'sheets', 'bingotiles.png')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    sheet(items, 4, pad=4, labels=list(tiles) + ['perch', 'geode', 'compass']).save(out, 6)
    print(out)
