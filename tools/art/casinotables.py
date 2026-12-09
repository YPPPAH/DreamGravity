"""The casino's game tables as the player sees them up close, for their menus (js/ui/screens/casino.js).

Each table is one picture, 160 x 200, seen from the player's seat: a padded rail round green felt, the
game's lines and words printed on the felt, the dealer standing behind the far rail (a picture of their
own, by look, so that each table of the room has its own dealer). The menu lays what moves (cups, the
coin, chips) and what changes (numbers) over it, at the places named here (js/ui/screens/casino.js
keeps the same numbers).

Also: the chips (seen a little from above, to stack), the coin turning in the air, and the dealers.
"""
import math

from px import Img, blend
from world import GOLD, GOLD_D, GOLD_L, crop, ell, hero_sheet, outline, paint, rect, shade, strip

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
    'I': "111010010010111", 'K': "101101110101101", 'L': "100100100100111", 'M': "101111111101101",
    'N': "110101101101101", 'O': "010101101101010", 'P': "110101110100100", 'R': "110101110101101",
    'S': "011100010001110", 'T': "111010010010010", 'U': "101101101101111", 'V': "101101101101010",
    'W': "101101111111101", 'X': "101101010101101", 'Y': "101101010010010", 'Z': "111001010100111",
    '0': "111101101101111", '1': "010110010010111", '2': "110001010100111", '3': "110001010001110",
    '4': "101101111001001", '5': "111100110001110", '6': "011100110101010", '7': "111001010010010",
    '8': "111101111101111", '9': "010101011001110", '.': "000000000000010", ' ': "000000000000000",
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
    text(im, 72, 165, 'POT', INK_D)
    return im


# ------------------------------------------------------------------ chips, seen a little from above
CHIPS = {1: ('#e6ecf8', '#b8c0d0', '#8a94a8'), 5: ('#c8323e', '#8a1f2e', '#5a1020'), 10: ('#2f5fa8', '#1b3a70', '#10244a'),
         25: ('#2f8a4a', '#1f5c32', '#123a20'), 50: ('#e0a82a', '#a8741a', '#6a4810')}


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


# ------------------------------------------------------------------ the dealers
def dealer(look):
    """A dealer, from the waist up, behind the far rail: the player's figure, a bow tie at the neck."""
    fig = crop(hero_sheet(look), 0, 0, 15, 21)
    paint(fig, {(6, 12), (9, 12), (7, 13), (8, 13), (6, 14), (9, 14)}, D)
    paint(fig, {(7, 13), (8, 13)}, GOLD)
    return fig


DEALERS = ('red', 'blue', 'gold', 'purple', 'green', 'teal')


def pictures():
    """{file name without .png: Img} for assets/casino/."""
    out = {'table-shell': shell_table(), 'table-coin': coin_table(), 'coin-spin': coin_spin(), 'table-cup': cup(), 'table-gem': gem()}
    for v in CHIPS:
        out[f'chip-{v}'] = chip(v)
    for look in DEALERS:
        out[f'dealer-{look}'] = dealer(look)
    return out
