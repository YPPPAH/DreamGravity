"""The casino's game tables as the player sees them up close, for their menus (js/ui/screens/casino.js).

Each table is one picture, 160 x 200, seen from the player's seat: a padded rail round green felt, the
game's lines and words printed on the felt, the dealer standing behind the far rail (a picture of their
own, by look, so that each table of the room has its own dealer). The menu lays what moves (cups, the
coin, chips) and what changes (numbers) over it, at the places named here (js/ui/screens/casino.js
keeps the same numbers).

Also: the chips (seen a little from above, to stack), the coin turning in the air, and the dealers.
"""
import math

import os

from px import Img, blend, load_png
from world import GOLD, GOLD_D, GOLD_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, crop, ell, hero_sheet, outline, paint, rect, shade, strip

PAPER, PAPER_D = '#4a2450', '#341838'

TW, TH = 160, 200
FELT, FELT_L, FELT_D, FELT_DD = '#2c7a48', '#36905a', '#22603a', '#184a2c'
INK = '#e9dca0'                      # what is printed on the felt
INK_D = '#a8b878'                    # printed, faded
RAIL, RAIL_L, RAIL_D = '#6a2e1e', '#9a4a2e', '#3e180e'
D = '#1a1020'

# a 3x5 font, drawn at any whole size
FONT = {
    'A': "010101111101101", 'B': "110101110101110", 'C': "011100100100011", 'D': "110101101101110",
    'E': "111100110100111", 'F': "111100110100100", 'G': "011100101101011", 'H': "101101111101101",
    'I': "111010010010111", 'J': "001001001101010", 'Q': "010101101110011", 'K': "101101110101101", 'L': "100100100100111", 'M': "101111111101101",
    'N': "110101101101101", 'O': "010101101101010", 'P': "110101110100100", 'R': "110101110101101",
    'S': "011100010001110", 'T': "111010010010010", 'U': "101101101101111", 'V': "101101101101010",
    'W': "101101111111101", 'X': "101101010101101", 'Y': "101101010010010", 'Z': "111001010100111",
    '0': "111101101101111", '1': "010110010010111", '2': "110001010100111", '3': "110001010001110",
    '4': "101101111001001", '5': "111100110001110", '6': "011100110101010", '7': "111001010010010",
    '8': "111101111101111", '9': "010101011001110", '.': "000000000000010", ':': "000010000010000", ' ': "000000000000000",
    '-': "000000111000000", '?': "110001010000010", '!': "010010010000010",
}


def text_w(s, k=1):
    return len(s) * 4 * k - k


def text(img, cx, y, s, c=INK, k=1):
    """Writes `s` centred on x `cx`, its top at `y`, each pixel of the font `k` pixels big."""
    x = cx - text_w(s, k) // 2
    for ch in s.upper():
        g = FONT.get(ch, FONT[' '])
        for i, bit in enumerate(g):
            if bit == '1':
                paint(img, rect(x + (i % 3) * k, y + (i // 3) * k, x + (i % 3) * k + k - 1, y + (i // 3) * k + k - 1), c)
        x += 4 * k


def ring(img, cx, cy, rx, ry, c=INK):
    """A printed oval: an unbroken line, one pixel wide, round it."""
    inside = ell(cx, cy, rx, ry)
    paint(img, {(x, y) for x, y in inside if any((x + dx, y + dy) not in inside for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))}, c)


def box(img, x0, y0, x1, y1, c=INK):
    paint(img, rect(x0 + 1, y0, x1 - 1, y0) | rect(x0 + 1, y1, x1 - 1, y1) | rect(x0, y0 + 1, x0, y1 - 1) | rect(x1, y0 + 1, x1, y1 - 1), c)


def table_base():
    """The rail and the felt, nothing printed yet."""
    im = Img(TW, TH)
    x0, y0, x1, y1 = 2, 22, TW - 3, TH - 3
    rr = 14

    def rounded(a, b, c, d, r):
        pts = set()
        for y in range(b, d + 1):
            for x in range(a, c + 1):
                cx = a + r if x < a + r else c - r if x > c - r else x
                cy = b + r if y < b + r else d - r if y > d - r else y
                if (x - cx) ** 2 + (y - cy) ** 2 <= r * r + r * .6:
                    pts.add((x, y))
        return pts

    outer = rounded(x0, y0, x1, y1, rr)
    inner = rounded(x0 + 7, y0 + 7, x1 - 7, y1 - 7, rr - 6)
    paint(im, outer, RAIL)
    for x, y in outer - inner:                                        # the padded rail: lit along its top, dark below
        if y < y0 + 3 or x < x0 + 3:
            im.put(x, y, RAIL_L)
        elif y > y1 - 3 or x > x1 - 3:
            im.put(x, y, RAIL_D)
    for k in range(x0 + 10, x1 - 8, 9):                               # the stitching round it
        im.put(k, y0 + 3, '#c07a4a')
        im.put(k, y1 - 3, '#5a2414')
    for k in range(y0 + 12, y1 - 8, 9):
        im.put(x0 + 3, k, '#c07a4a')
        im.put(x1 - 3, k, '#5a2414')
    # the felt: dithered, lighter in the middle, darker at its rim
    cx, cy = TW / 2, (y0 + y1) / 2
    for x, y in inner:
        d = math.hypot((x - cx) / (x1 - x0) * 2, (y - cy) / (y1 - y0) * 2)
        c = FELT_L if d < .45 and (x + y) % 2 == 0 else FELT if d < .8 or (d < .95 and (x + y) % 2) else FELT_D
        im.put(x, y, c)
    for x, y in inner - rounded(x0 + 8, y0 + 8, x1 - 8, y1 - 8, rr - 7):
        im.put(x, y, FELT_DD)                                          # the shadow under the rail
    paint(im, outer - rounded(x0 + 1, y0 + 1, x1 - 1, y1 - 1, rr - 1), D)
    # a printed line round the felt, inside the rail
    edge = rounded(x0 + 12, y0 + 12, x1 - 12, y1 - 12, rr - 10)
    paint(im, edge - rounded(x0 + 13, y0 + 13, x1 - 13, y1 - 13, rr - 11), INK_D)
    return im


def shell_table():
    im = table_base()
    text(im, 80, 40, 'SHELL GAME', INK, 2)
    paint(im, rect(36, 53, 124, 53), INK_D)
    text(im, 80, 56, 'FIND THE GEM', INK_D)
    for x in (40, 80, 120):                                            # where the cups stand
        ring(im, x, 104, 17, 6.5)
    ring(im, 50, 160, 17, 12)                                          # the bet
    text(im, 50, 141, 'BET', INK)
    paint(im, rect(84, 152, 136, 168) - rect(84, 152, 84, 152) - rect(136, 152, 136, 152) - rect(84, 168, 84, 168) - rect(136, 168, 136, 168), '#2a8a50')
    box(im, 84, 152, 136, 168)                                          # the button to shuffle
    text(im, 110, 158, 'SHUFFLE', INK)
    text(im, 110, 174, 'PAYS 2.85X', INK_D)
    return im


def coin_table():
    im = table_base()
    text(im, 80, 40, 'COIN FLIP', INK, 2)
    paint(im, rect(40, 53, 120, 53), INK_D)
    text(im, 80, 56, 'DOUBLE OR NOTHING', INK_D)
    ring(im, 80, 98, 20, 7)                                            # where the coin lands
    for cx, word in ((44, 'HEADS'), (116, 'TAILS')):                  # the two sides to call
        paint(im, ell(cx, 134, 27, 14), '#2a8a50')
        ring(im, cx, 134, 27, 14)
        text(im, cx, 138, word, INK)
    ring(im, 34, 168, 14, 9)                                           # the bet
    text(im, 34, 152, 'BET', INK)
    box(im, 60, 162, 140, 182)                                         # the pot
    text(im, 69, 165, 'POT', INK_D)                                    # (left of the chips, which stand from x 77)
    return im


# ------------------------------------------------------------------ chips, seen a little from above
CHIPS = {1: ('#e6ecf8', '#b8c0d0', '#8a94a8'), 5: ('#c8323e', '#8a1f2e', '#5a1020'), 10: ('#2f5fa8', '#1b3a70', '#10244a'),
         25: ('#2f8a4a', '#1f5c32', '#123a20'), 50: ('#e0a82a', '#a8741a', '#6a4810'), 100: ('#3a3448', '#201c2a', '#0c0a12'),
         500: ('#8a4fc8', '#5a2c8a', '#2e1648')}   # (500: never bet at once, it only piles: js/ui/screens/casino.js)


def chip(value):
    """A chip lying flat, 13 x 8: its face an oval with white marks round its edge, its side 2 pixels."""
    face, side, dark = CHIPS[value]
    im = Img(13, 8)
    paint(im, ell(6.5, 4.5, 6.5, 3.5) , side)                         # its side
    paint(im, ell(6.5, 3, 6.5, 3), face)                              # its face
    for x, y in ((1, 3), (6, 0), (12, 3), (6, 5), (3, 1), (10, 1), (3, 5), (10, 5)):
        if (x, y) in ell(6.5, 3, 6.5, 3):
            im.put(x, y, '#ffffff')
    paint(im, ell(6.5, 3, 3.2, 1.4), blend(face, '#ffffff', .25))      # the ring in its middle
    for x in (2, 6, 10):
        if (x, 5) in ell(6.5, 4.5, 6.5, 3.5):
            im.put(x, 6, '#ffffff')                                   # white marks on its side too
    return outline(im, dark)


# ------------------------------------------------------------------ the coin, turning in the air
CROWN = ["#....##....#", "##...##...##", "###.####.###", "############", "############", "#.##.##.##.#", "############", "............", "############"]
STAR = [".....#.....", "....###....", "....###....", "###########", ".#########.", "..#######..", "..#######..", ".####.####.", ".###...###.", "##.......##"]
COIN = 26


def coin_face(side):
    """The table's big gold coin, 26 x 26: heads shows a crown, tails a star, struck in it."""
    im = Img(COIN, COIN)
    c = COIN / 2
    shade(im, ell(c, c, c - .4, c - .4), GOLD, GOLD_L, GOLD_D, hd=2, ld=2)
    paint(im, ell(c, c, c - 3, c - 3) - ell(c, c, c - 4, c - 4), GOLD_D)     # the ring struck round its face
    grid = CROWN if side == 'heads' else STAR
    x0, y0 = round(c - len(grid[0]) / 2), round(c - len(grid) / 2)
    for y, row in enumerate(grid):
        for x, ch in enumerate(row):
            if ch == '#':
                im.put(x0 + x, y0 + y, '#a8641a')
                if y == 0 or grid[y - 1][x] != '#':
                    im.put(x0 + x, y0 + y, '#c88a2a')                         # lit along its top
    return outline(im, '#5a3410')


def squash(face, h):
    """The coin turned away: its face `h` pixels tall (rows taken from the whole face), in the middle."""
    im = Img(COIN, COIN)
    top = (COIN - h) // 2
    for y in range(h):
        sy = min(COIN - 1, int((y + .5) * COIN / h))
        for x in range(COIN):
            im.p[top + y][x] = face.p[sy][x]
    return im


def coin_edge():
    im = Img(COIN, COIN)
    m = COIN // 2
    paint(im, rect(1, m - 1, COIN - 2, m + 1), GOLD)
    paint(im, rect(1, m - 1, COIN - 2, m - 1), GOLD_L)
    paint(im, rect(1, m + 1, COIN - 2, m + 1), GOLD_D)
    return outline(im, '#5a3410')


def coin_spin():
    """12 frames of the coin turning over, top over bottom: heads (0), edge (3), tails (6), edge (9)."""
    heads, tails = coin_face('heads'), coin_face('tails')
    frames = [heads, squash(heads, 18), squash(heads, 9), coin_edge(), squash(tails, 9), squash(tails, 18),
              tails, squash(tails, 18), squash(tails, 9), coin_edge(), squash(heads, 9), squash(heads, 18)]
    return strip(frames)


# ------------------------------------------------------------------ the shell game's cups and gem
def cup():
    """A cup turned upside down, 24 x 22: turned wood, a darker band round it, its rim on the felt."""
    im = Img(24, 22)
    body = rect(5, 3, 18, 17) | rect(4, 12, 19, 18) | rect(6, 1, 17, 2) | rect(3, 16, 20, 19)
    shade(im, body, '#a8703e', '#d09a5c', '#6a4422')
    paint(im, rect(4, 11, 19, 13), '#7a4a26')                                 # the band
    paint(im, rect(4, 11, 19, 11), '#c08850')
    paint(im, rect(2, 19, 21, 20), '#4a2c14')                                 # its rim
    paint(im, rect(7, 4, 7, 9) | rect(8, 3, 8, 4), '#ecc08a')                 # the shine
    return outline(im)


def gem():
    """The gem the cups hide: a cut stone of sea green, 14 x 11."""
    im = Img(14, 11)
    body = rect(3, 1, 10, 2) | rect(1, 3, 12, 4) | rect(2, 5, 11, 5) | rect(3, 6, 10, 6) | rect(4, 7, 9, 7) | rect(5, 8, 8, 8) | rect(6, 9, 7, 9)
    paint(im, body, '#2fc0a8')
    paint(im, rect(3, 1, 10, 1) | {(1, 3), (2, 3), (3, 3)}, '#bff8ec')
    paint(im, rect(4, 2, 6, 4) | {(4, 5)}, '#7ff0e0')
    paint(im, rect(8, 5, 11, 5) | {(8, 6), (9, 6), (10, 6), (8, 7)}, '#1a8070')
    return outline(im)


# ------------------------------------------------------------------ a slot machine, its front filling the menu
ICONS = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'icon')
CABINET = {'purple': ('#7a4fb0', '#a87ad8', '#4a2c70'), 'red': ('#c8323e', '#e8606a', '#7a1626'),
           'blue': ('#2f5fa8', '#5a8ad8', '#1b3a70'), 'gold': ('#d8a02a', '#f8d060', '#8a6014')}
# where its parts are (js/ui/screens/casino.js lays the reels, numbers and chips over them at the same pixels)
REELS_X = (44, 80, 116)                   # each reel's middle; the reels run from y 44 to 80
BET_X = (24, 38, 52, 66, 80, 94)          # the bet buttons (1, 5, 10, 25, 50, 100), at y 166
PAY_ROWS = (109, 119, 129, 139)           # the paytable's rows (their tops), two columns at x 26 and 84
BULBS = [(x, 6) for x in range(30, 131, 10)] + [(24, y) for y in (14, 24)] + [(136, y) for y in (14, 24)]


def rounded(a, b, c, d, r):
    pts = set()
    for y in range(b, d + 1):
        for x in range(a, c + 1):
            cx = a + r if x < a + r else c - r if x > c - r else x
            cy = b + r if y < b + r else d - r if y > d - r else y
            if (x - cx) ** 2 + (y - cy) ** 2 <= r * r + r * .6:
                pts.add((x, y))
    return pts


def icon(name):
    return load_png(os.path.join(ICONS, f'{name}.png'))


def slot_machine(look):
    body, hi, lo = CABINET[look]
    im = Img(TW, TH)
    cab = rounded(14, 30, 145, 197, 6)
    paint(im, cab, body)
    paint(im, {(x, y) for x, y in cab if x < 19}, hi)
    paint(im, {(x, y) for x, y in cab if x > 140}, lo)
    paint(im, {(x, y) for x, y in cab if y > 193}, lo)
    # the marquee on top: dark glass, the name in gold, bulbs round it (lit by slot-lights)
    top = rounded(20, 0, 139, 34, 10)
    paint(im, top, GOLD_D)
    paint(im, rounded(22, 2, 137, 32, 9), '#2a1830')
    paint(im, rounded(26, 10, 133, 30, 6), '#1a1020')
    text(im, 80, 13, 'SLOTS', GOLD, 3)
    for x, y in BULBS:
        paint(im, {(x, y), (x + 1, y), (x, y + 1), (x + 1, y + 1)}, '#7a5a20')
    # the reels behind a chrome frame, a red line across their middle
    paint(im, rounded(24, 38, 136, 86, 4), '#c8ccd8')
    paint(im, rect(24, 38, 136, 39) & rounded(24, 38, 136, 86, 4), '#eef0f8')
    paint(im, rounded(27, 41, 133, 83, 3), '#1a1020')
    for cx in REELS_X:
        x0 = cx - 15
        paint(im, rect(x0, 44, x0 + 30, 80), '#f4f0e6')
        for k, c in enumerate(('#8a8478', '#a8a090', '#c8c0b0', '#e0d8c8')):
            paint(im, rect(x0, 44 + k, x0 + 30, 44 + k) | rect(x0, 80 - k, x0 + 30, 80 - k), c)
    for x in (28, 29, 30):
        im.put(x, 62, '#e0283a')
        im.put(160 - x, 62, '#e0283a')
    paint(im, {(28, 61), (28, 63), (132, 61), (132, 63)}, '#e0283a')
    # where the lever stands, on its right side
    paint(im, rect(145, 58, 150, 70), '#8a8c98')
    paint(im, rect(146, 59, 150, 60), '#eef0f8')
    paint(im, rect(145, 69, 150, 70), '#5a5c68')
    # the window that says what happened
    paint(im, rect(28, 89, 132, 101), GOLD_D)
    paint(im, rect(30, 91, 130, 99), '#200a10')
    # the glass with what pays: symbols printed, the numbers lit over them
    paint(im, rect(20, 104, 140, 151), GOLD_D)
    paint(im, rect(22, 106, 138, 149), '#142040')
    paint(im, rect(22, 106, 138, 106), '#2a3a70')
    paint(im, rect(80, 108, 80, 147), '#24305a')
    star, pack, fish = icon('star'), icon('pack'), icon('fish')
    fire, water = icon('el-fire'), icon('el-water')
    any_ = Img(7, 7)
    paint(any_, {(2, 3), (3, 3), (4, 3)}, '#5a6aa0')
    for col, lines in ((26, ((star, star, star), (pack, pack, pack), (fish, fish, fish), (fire, fire, fire))),
                       (84, ((star, star, any_), (water, water, any_), (star, any_, any_)))):
        for row, syms in zip(PAY_ROWS, lines):
            for i, sym in enumerate(syms):
                im.paste(sym, col + i * 8 + (7 - sym.w) // 2, row + (7 - sym.h) // 2)
    text(im, 110, 140, 'X BET', '#7a8ac0')
    # the deck: the bet buttons, SPIN, and the tray the chips go in and come out of
    paint(im, rect(16, 154, 143, 178), lo)
    paint(im, rect(16, 154, 143, 155), hi)
    for x in BET_X:
        paint(im, ell(x, 166.5, 6, 6), '#1a1020')
        paint(im, ell(x, 166, 5, 5), '#e8e0d0')
        paint(im, ell(x, 167.5, 4.2, 3.4) - ell(x, 165.5, 4.2, 3.4), '#a8a090')
    paint(im, rounded(104, 158, 139, 175, 4), '#1a1020')
    paint(im, rounded(105, 158, 138, 173, 4), '#e0283a')
    paint(im, rect(107, 159, 136, 159), '#ff7080')
    text(im, 122, 163, 'SPIN', '#fff6d0')
    paint(im, rect(24, 181, 136, 195), '#8a8c98')
    paint(im, rect(26, 183, 134, 194), '#2a2a34')
    paint(im, rect(26, 183, 134, 184), '#14141c')
    paint(im, rect(24, 181, 136, 181), '#eef0f8')
    return outline(im)


def slot_lights():
    """The marquee's bulbs, lit: two pictures, every other bulb in each, shown one after the other."""
    frames = []
    for k in (0, 1):
        f = Img(TW, 36)
        for n, (x, y) in enumerate(BULBS):
            if n % 2 == k:
                paint(f, {(x, y), (x + 1, y), (x, y + 1), (x + 1, y + 1)}, '#fff6d0')
                paint(f, {(x - 1, y), (x + 2, y + 1), (x, y - 1), (x + 1, y + 2)}, '#ffd24a')
        frames.append(f)
    return strip(frames)


def slot_lever():
    """The lever: a chrome rod with a red ball, 10 x 40, its foot at the bottom."""
    im = Img(10, 40)
    paint(im, rect(4, 8, 5, 39), '#c8ccd8')
    paint(im, rect(4, 8, 4, 39), '#eef0f8')
    shade(im, ell(5, 4.5, 4.4, 4.4), '#e0283a', '#ff7080', '#8a1626')
    return outline(im)


# ------------------------------------------------------------------ the cashier, across the counter
def cashier_desk():
    """The cashier behind a gilded grille, the chips stacked on shelves behind them, and a counter of dark wood
    with brass plates: what is held, buying in, cashing out. The numbers are laid over it (js/ui/screens/casino.js)."""
    im = Img(TW, TH)
    # the wall and the sign
    paint(im, rect(4, 0, 155, 92), PAPER)
    for x in range(4, 156, 6):
        paint(im, rect(x, 0, x, 92), PAPER_D)
    paint(im, rounded(34, 2, 125, 18, 3), GOLD_D)
    paint(im, rounded(36, 4, 123, 16, 2), '#1a1020')
    text(im, 80, 6, 'CASHIER', GOLD, 2)
    # the booth: shelves of chips behind the cashier
    paint(im, rect(16, 22, 143, 90), '#3a1e12')
    for y in (40, 62):
        paint(im, rect(16, y, 143, y + 1), WOOD_L)
        for i, x in enumerate(range(20, 140, 9)):
            face, side, dark = CHIPS[(1, 5, 10, 25, 50)[i % 5]]
            hgt = 4 + (i * 7) % 9
            paint(im, rect(x, y - hgt, x + 6, y - 1), side)
            for k in range(y - hgt, y, 2):
                paint(im, rect(x, k, x + 6, k), face)
    im.paste(dealer('gold'), 64, 46)
    # the grille: gilded bars, an arch on top, a gap to pass things under
    for x in range(18, 143, 8):
        paint(im, rect(x, 24, x + 1, 84), GOLD_D)
        paint(im, rect(x, 24, x, 84), GOLD)
    paint(im, rect(14, 20, 145, 23), GOLD)
    paint(im, rect(14, 23, 145, 23), GOLD_D)
    paint(im, rect(60, 80, 99, 90), '#2a140c')                               # the gap under the grille
    paint(im, rect(60, 80, 99, 80), GOLD)
    # the counter
    paint(im, rect(2, 88, 157, 199), WOOD_D)
    paint(im, rect(2, 88, 157, 93), WOOD_L)
    paint(im, rect(2, 94, 157, 95), WOOD_DD)
    paint(im, rect(2, 88, 157, 88), GOLD)
    for y in range(110, 199, 14):
        paint(im, rect(2, y, 157, y), WOOD_DD)

    def plate(x0, y0, x1, y1):
        paint(im, rounded(x0, y0, x1, y1, 2), GOLD_D)
        paint(im, rounded(x0 + 1, y0 + 1, x1 - 1, y1 - 1, 2), '#2a1830')
        paint(im, rect(x0 + 2, y0 + 1, x1 - 2, y0 + 1), GOLD)

    # what is held
    plate(10, 98, 150, 112)
    im.paste(icon('chip'), 18, 102)
    im.paste(icon('coin'), 86, 102)
    # buying in: four buttons, as many as the coins pay for
    plate(10, 116, 150, 150)
    text(im, 80, 119, 'BUY IN', GOLD)
    for i, x in enumerate((14, 49, 84, 119)):
        paint(im, rounded(x + 2, 128, x + 29, 145, 2), '#5a3a14')
        paint(im, rounded(x + 2, 128, x + 29, 144, 2), '#8a6020')
        paint(im, rect(x + 4, 128, x + 27, 128), GOLD)
    # cashing out: the meter of today (a day's cash-out has a cap), three buttons
    plate(10, 154, 150, 194)
    text(im, 80, 157, 'CASH OUT', GOLD)
    paint(im, rect(16, 164, 144, 168), '#140a10')
    for x in (14, 61, 108):
        paint(im, rounded(x + 2, 170, x + 39, 190, 2), '#5a3a14')
        paint(im, rounded(x + 2, 170, x + 39, 189, 2), '#8a6020')
        paint(im, rect(x + 4, 170, x + 37, 170), GOLD)
    return im


# ------------------------------------------------------------------ the dealers
HAIR = {'red': ('#c8323e', '#e8606a', '#7a1626'), 'blue': ('#2f5fa8', '#5a8ad8', '#1b3a70'), 'gold': ('#e0a82a', '#f8d060', '#8a6014'),
        'purple': ('#7a4fb0', '#a87ad8', '#4a2c70'), 'green': ('#2f8a4a', '#5ab070', '#1f5c32'), 'teal': ('#2a9a9a', '#5ad0c8', '#186060')}
SKIN, SKIN_D, SKIN_L = '#f0c8a0', '#d0a07a', '#fde0c0'


def dealer(look):
    """A dealer seen close, head and shoulders, 32 x 36: their hair in the table's colour, a white shirt,
    a dark waistcoat and a bow tie. The table's rail hides them from the chest down."""
    hair, hair_l, hair_d = HAIR[look]
    im = Img(32, 36)
    # shoulders: the waistcoat over a white shirt, its collar open in a V to the bow tie
    body = ell(16, 33, 14, 11) | rect(3, 28, 28, 35)
    paint(im, body, '#2a2030')
    paint(im, {(x, y) for x, y in body if x < 8}, '#3a3044')
    shirt = {(x, y) for y in range(21, 36) for x in range(16 - (y - 21) // 2 - 2, 16 + (y - 21) // 2 + 2)} & body
    paint(im, shirt | rect(13, 21, 18, 23), '#f4f0e6')
    paint(im, {(x, y) for x, y in shirt if x == 16 or x == 15}, '#d8d4ca')
    paint(im, rect(11, 23, 20, 25) - {(15, 23), (16, 23), (15, 25), (16, 25)}, '#c8323e')       # the bow tie
    paint(im, {(15, 24), (16, 24)}, '#8a1626')
    paint(im, {(11, 23), (20, 23)}, '#e8606a')
    # the neck and head
    paint(im, rect(13, 17, 18, 21), SKIN_D)
    face = ell(16, 11, 7.2, 8)
    shade(im, face, SKIN, SKIN_L, SKIN_D, hd=1, ld=2)
    paint(im, {(8, 11), (8, 12), (23, 11), (23, 12)}, SKIN_D)                                   # ears
    # hair: a cap over the head, down past the ears, a fringe over the forehead
    cap = (ell(16, 8, 8.6, 7.4) - ell(16, 12, 6.4, 6.8)) | rect(8, 4, 23, 6) | {(x, y) for x in (7, 8, 23, 24) for y in range(8, 15)}
    cap -= {(x, y) for x, y in cap if y > 14}
    shade(im, cap, hair, hair_l, hair_d, hd=1, ld=2)
    paint(im, {(10, 7), (11, 7), (12, 8), (19, 7), (20, 7), (14, 7)}, hair)                    # the fringe's points
    paint(im, {(11, 3), (12, 2), (13, 2), (14, 2)}, hair_l)
    # the face: eyes with a glint, cheeks, a smile
    for x in (12, 19):
        paint(im, {(x, 11), (x + 1, 11), (x, 12), (x + 1, 12)}, '#2a1830')
        im.put(x, 11, '#ffffff')
    paint(im, {(10, 14), (11, 14), (20, 14), (21, 14)}, '#f0a090')
    paint(im, {(14, 15), (15, 16), (16, 16), (17, 15)}, '#a0504a')
    return outline(im)


DEALERS = ('red', 'blue', 'gold', 'purple', 'green', 'teal')


def exit_sign():
    """The way out of a game: a red sign in a gold frame, EXIT and an arrow, 50 x 16."""
    im = Img(50, 16)
    paint(im, rounded(0, 0, 49, 15, 2), GOLD_D)
    paint(im, rounded(1, 1, 48, 14, 2), '#8a1626')
    paint(im, rect(2, 2, 47, 2), '#c8323e')
    paint(im, rect(1, 1, 1, 14) | rect(1, 1, 48, 1), GOLD)
    paint(im, {(5, 7), (6, 6), (6, 7), (6, 8), (7, 5), (7, 7), (7, 9), (8, 7), (9, 7), (10, 7)}, '#fff6d0')   # an arrow, out
    text(im, 31, 3, 'EXIT', '#fff6d0', 2)
    return im


def bet_lit():
    """A slot machine's bet button, pressed and lit: 14 x 14, its pixels where the printed one's are
    (slot_machine draws it at (x, 166); this picture stands at (x - 7, 159))."""
    im = Img(14, 14)
    paint(im, ell(7, 7.5, 6, 6), '#1a1020')
    shade(im, ell(7, 7, 5, 5), GOLD, '#fff6c8', GOLD_D, hd=1, ld=1)
    paint(im, ell(7, 8.5, 4.2, 3.4) - ell(7, 6.5, 4.2, 3.4), GOLD_D)
    paint(im, {(4, 4), (5, 4), (4, 5)}, '#ffffff')
    return im


RACK = (1, 5, 10, 25, 50, 100)
RACK_X = (10, 26, 42, 58, 74, 90)         # each chip's groove on the rack (js/ui/screens/casino.js), the rack 160 x 26
TRAY = (100, 3, 156, 18)                   # the tray on its right, where the chips held lie in piles (how many: under it)


def rack():
    """The player's rack in front of the table: a groove for each value of chip, its value printed under it,
    and a tray on the right (the page puts a chip in each groove the player can bet, and piles the chips
    held in the tray)."""
    im = Img(TW, 26)
    paint(im, rounded(2, 0, 157, 25, 4), WOOD_D)
    paint(im, rect(6, 0, 153, 1), WOOD_L)
    paint(im, rect(4, 23, 155, 25) & rounded(2, 0, 157, 25, 4), WOOD_DD)
    for v, cx in zip(RACK, RACK_X):
        paint(im, rounded(cx - 7, 3, cx + 7, 18, 3), '#2a1608')                        # its groove
        paint(im, rect(cx - 6, 3, cx + 6, 3), '#1a0c04')
        text(im, cx, 20, str(v), GOLD)
    x0, y0, x1, y1 = TRAY                                                              # the tray, lined in green felt
    paint(im, rounded(x0, y0, x1, y1, 3), '#1a0c04')
    shade(im, rounded(x0 + 1, y0 + 1, x1 - 1, y1 - 1, 2), '#22603a', '#2c7a48', '#184a2c')
    paint(im, rect(x0 + 2, y0 + 1, x1 - 2, y0 + 2), '#143a22')
    return outline(im)


def rack_lit():
    """The chip picked on the rack, framed in gold: 16 x 20, over its groove."""
    im = Img(16, 20)
    frame = rounded(0, 0, 15, 19, 3) - rounded(2, 2, 13, 17, 2)
    paint(im, frame, GOLD)
    paint(im, {(x, y) for x, y in frame if y <= 1 or x <= 1}, GOLD_L)
    paint(im, {(x, y) for x, y in frame if y >= 18 or x >= 14}, GOLD_D)
    for x, y in ((1, 1), (14, 1), (1, 18), (14, 18)):
        im.put(x, y, '#fff6c8')
    return im


def ring_lit():
    """The ring a cup stood on, lit in gold when it was the one picked: 36 x 14, like the printed one."""
    im = Img(36, 14)
    inside = ell(18, 7, 17.4, 6.6)
    edge = {(x, y) for x, y in inside if any((x + dx, y + dy) not in inside for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
    inner = inside - edge
    edge2 = {(x, y) for x, y in inner if any((x + dx, y + dy) not in inner for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
    paint(im, edge, GOLD)
    paint(im, edge2, GOLD_D)
    paint(im, {(x, y) for x, y in edge if y < 3}, GOLD_L)
    return im


def frame_lit(w, h):
    """A printed box of w x h, lit in gold (the pot when it can be taken, the duel's winner): over the box's own
    line and a pixel inside it. Two pictures side by side, the second brighter, shown by turns."""
    im = Img(w * 2, h)
    for k, (line, light, dark) in enumerate(((GOLD, GOLD_L, GOLD_D), (GOLD_L, '#fff6c8', GOLD))):
        x0, x1, y1 = k * w, k * w + w - 1, h - 1
        box(im, x0, 0, x1, y1, line)
        paint(im, rect(x0 + 1, 0, x1 - 1, 0) | rect(x0, 1, x0, y1 - 1), light)
        box(im, x0 + 1, 1, x1 - 1, y1 - 1, dark)
        for x, y in ((x0 + 1, 1), (x1 - 1, 1), (x0 + 1, y1 - 1), (x1 - 1, y1 - 1)):     # (its corners, full)
            im.put(x, y, light)
        if k:                                                                           # a shine on each corner
            for x, y in ((x0 + 2, 2), (x1 - 2, 2), (x0 + 2, y1 - 2), (x1 - 2, y1 - 2)):
                im.put(x, y, line)
    return im


def step(lit):
    """One of the pot's five steps, 5 x 5: a gold dot, or its empty ring."""
    im = Img(5, 5)
    dot = rect(1, 0, 3, 4) | rect(0, 1, 4, 3)
    if lit:
        paint(im, dot, GOLD)
        paint(im, {(1, 1), (2, 1), (1, 2)}, GOLD_L)
        paint(im, {(3, 3), (2, 4), (4, 2)}, GOLD_D)
    else:
        paint(im, dot - rect(1, 1, 3, 3), INK_D)
    return im


# ------------------------------------------------------------------ the Wheel of Fortune's stand and console
WHEEL_BET_X = (24, 46, 68)                 # its bet buttons (a spin bet 1, 2, 5 times over), at y 212


def wheel_console():
    """Under the wheel (a canvas laid over this, its middle at (80, 80), 156 across): its gold stand on a plinth,
    and a console of dark wood with a strip that says what was won, three bet buttons, SPIN and FREE."""
    im = Img(TW, 226)
    paint(im, rect(74, 140, 85, 176), GOLD)                                        # the stand
    paint(im, rect(74, 140, 75, 176), GOLD_L)
    paint(im, rect(84, 140, 85, 176), GOLD_D)
    shade(im, rounded(40, 168, 119, 181, 3), WOOD, WOOD_L, WOOD_DD)
    paint(im, rect(43, 168, 116, 168), GOLD)
    paint(im, rounded(4, 182, 155, 225, 4), GOLD_D)                                # the console
    paint(im, rounded(5, 183, 154, 224, 4), WOOD_D)
    paint(im, rect(8, 183, 151, 184), WOOD_L)
    paint(im, rect(12, 186, 147, 198), GOLD_D)
    paint(im, rect(14, 188, 145, 196), '#200a10')
    for x in WHEEL_BET_X:
        paint(im, ell(x, 212.5, 9.5, 9.5), '#1a1020')
        paint(im, ell(x, 212, 8.5, 8.5), '#e8e0d0')
        paint(im, ell(x, 214, 7, 5.6) - ell(x, 211, 7, 5.6), '#a8a090')
    for (x0, x1), (face, lit, word, ink) in zip(((84, 117), (121, 151)), (('#e0283a', '#ff7080', 'SPIN', '#fff6d0'), (GOLD, GOLD_L, 'FREE', '#5a3410'))):
        paint(im, rounded(x0, 203, x1, 223, 4), '#1a1020')
        paint(im, rounded(x0 + 1, 203, x1 - 1, 221, 4), face)
        paint(im, rect(x0 + 3, 204, x1 - 3, 204), lit)
        text(im, (x0 + x1 + 1) // 2, 209, word, ink)
    return outline(im)


def wheel_bet_lit():
    """A wheel bet button, pressed and lit: 20 x 20, standing at (x - 10, 202) over the printed one."""
    im = Img(20, 20)
    paint(im, ell(10, 10.5, 9.5, 9.5), '#1a1020')
    shade(im, ell(10, 10, 8.5, 8.5), GOLD, '#fff6c8', GOLD_D, hd=1, ld=1)
    paint(im, ell(10, 12, 7, 5.6) - ell(10, 9, 7, 5.6), GOLD_D)
    paint(im, {(5, 5), (6, 5), (5, 6), (6, 4)}, '#ffffff')
    return im


def pictures():
    """{file name without .png: Img} for assets/casino/."""
    out = {'table-shell': shell_table(), 'table-coin': coin_table(), 'coin-spin': coin_spin(), 'table-cup': cup(), 'table-gem': gem(),
           'slot-lights': slot_lights(), 'slot-lever': slot_lever(), 'cashier-desk': cashier_desk(),
           'exit': exit_sign(), 'rack': rack(), 'rack-lit': rack_lit(), 'wheel-console': wheel_console(), 'wheel-bet-lit': wheel_bet_lit(), 'slot-bet-lit': bet_lit(), 'ring-lit': ring_lit(),
           'pot-lit': frame_lit(81, 25), 'pot-lit-flip': frame_lit(81, 21), 'duel-lit': frame_lit(52, 38), 'step-on': step(True), 'step-off': step(False)}
    for look in CABINET:
        out[f'slot-{look}-front'] = slot_machine(look)
    for v in CHIPS:
        out[f'chip-{v}'] = chip(v)
    for look in DEALERS:
        out[f'dealer-{look}'] = dealer(look)
    return out
