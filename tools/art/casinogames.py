"""The casino's upper floor up close: its five tables as the player sees them, for their menus
(js/ui/screens/casinoup.js), drawn like the ground floor's (tools/art/casinotables.py): the felt with the
game's lines and words printed on it, the dealer behind it. What moves is laid over it at the pixels named
here: the cards, the dice, the creatures, the buttons, the chips.

Also: the 52 cards (a rank 1..13, 1 the Elder, and an element for a suit) and their back, the dice (the
player's white, the dealer's red), and the buttons (a word on a pixel button).
"""
import math

from px import Img
from world import GOLD, GOLD_D, GOLD_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, ell, outline, paint, rect, shade
from casinotables import D, INK, INK_D, box, icon, ring, rounded, table_base, text, text_w

ELEMENTS = ('fire', 'water', 'earth', 'air')               # (js/game/casino.js: a card's suit is ELEMENTS[n / 13])
SUIT_INK = {'fire': '#c0341e', 'water': '#2a5ab0', 'earth': '#7a4e22', 'air': '#4a7aa8'}
RANKS = ('E', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K')
PAPER, PAPER_L, PAPER_D = '#f4ecd8', '#fffaf0', '#d8ccb0'

# ------------------------------------------------------------------ where things lie on each table
# (js/ui/screens/casinoup.js keeps the same numbers)
ROULETTE_WHEEL = (118, 58, 54)             # the wheel's middle and how far across (a canvas over the felt)
# the layout, as on a real table seen from the end: the 0, then the numbers in three columns, twelve rows
# (1-2-3 nearest the 0), the columns' bets under them; down the left the dozens, and outside them the even
# chances (1-18, even, red, black, odd, 19-36)
GX, CW = 43, 14                            # the numbers' left edge, a column's width
ZY, RY, RH = 30, 41, 11                    # the 0's top, the first row's top, a row's height
COLS_Y = RY + 12 * RH                      # the columns' bets: y 173..183
DOZ_X, OUT_X = 29, 15                      # the dozens' column (14 across), the even chances' (14 across)
REDS = {1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36}
RED, BLACK, ZERO = '#c8283a', '#221c28', '#2a9a50'


# ------------------------------------------------------------------ cards, dice, buttons
def card(n):
    """A card, 20 x 28: its rank in the corner in its suit's ink, its element big in the middle."""
    suit, rank = ELEMENTS[n // 13], RANKS[n % 13]
    im = Img(20, 28)
    paint(im, rounded(0, 0, 19, 27, 2), D)
    paint(im, rounded(1, 1, 18, 26, 2), PAPER)
    paint(im, rect(2, 1, 17, 1), PAPER_L)
    paint(im, rect(2, 26, 17, 26) | rect(18, 2, 18, 25), PAPER_D)
    ink = SUIT_INK[suit]
    text_left(im, 2, 2, rank, ink)
    big = icon(f'el-{suit}-lg')
    im.paste(big, 4 + (12 - big.w) // 2, 8)
    text_left(im, 18 - (len(rank) * 4 - 1), 21, rank, ink)
    return im


def card_back():
    im = Img(20, 28)
    paint(im, rounded(0, 0, 19, 27, 2), D)
    paint(im, rounded(1, 1, 18, 26, 2), '#e8dcc0')
    paint(im, rect(3, 3, 16, 24), '#5a2a70')
    for y in range(3, 25):                                         # a lattice of gold
        for x in range(3, 17):
            if (x + y) % 4 == 0 or (x - y) % 4 == 0:
                im.put(x, y, '#8a4ea8' if (x + y) % 8 else GOLD_D)
    paint(im, rect(8, 11, 11, 16), GOLD)
    paint(im, {(9, 10), (10, 10), (9, 17), (10, 17), (7, 13), (7, 14), (12, 13), (12, 14)}, GOLD)
    paint(im, {(9, 12), (10, 12)}, GOLD_L)
    return im


def text_left(img, x, y, s, c):
    text(img, x + (len(s) * 4 - 1) // 2, y, s, c)


PIPS = {1: [(1, 1)], 2: [(0, 0), (2, 2)], 3: [(0, 0), (1, 1), (2, 2)], 4: [(0, 0), (2, 0), (0, 2), (2, 2)],
        5: [(0, 0), (2, 0), (1, 1), (0, 2), (2, 2)], 6: [(0, 0), (2, 0), (0, 1), (2, 1), (0, 2), (2, 2)]}


def die(n, red=False):
    """A die seen from above, 14 x 14: white with dark pips (the dealer's: red with white pips)."""
    face, lit, dark, pip = ('#d8283a', '#f06070', '#8a1626', '#fff6e8') if red else ('#f4f0e6', '#ffffff', '#c8c0b0', '#1a1020')
    im = Img(14, 14)
    paint(im, rounded(0, 0, 13, 13, 3), D)
    paint(im, rounded(1, 1, 12, 12, 3), face)
    paint(im, rect(3, 1, 10, 1) | rect(1, 3, 1, 10), lit)
    paint(im, rect(3, 12, 10, 12) | rect(12, 3, 12, 10), dark)
    for gx, gy in PIPS[n]:
        x, y = 3 + gx * 3, 3 + gy * 3
        paint(im, rect(x, y, x + 1, y + 1), pip)
    return im


BUTTONS = {'clear': ('CLEAR', 'blue'), 'deal': ('DEAL', 'gold'), 'hit': ('HIT', 'red'), 'stand': ('STAND', 'blue'), 'higher': ('HIGHER', 'red'), 'lower': ('LOWER', 'blue'),
           'take': ('TAKE', 'gold'), 'spin': ('SPIN', 'red'), 'duel': ('DUEL', 'red'), 'again': ('AGAIN', 'gold')}
FACES = {'red': ('#e0283a', '#ff7080', '#fff6d0'), 'blue': ('#2f5fa8', '#6a9ae0', '#fff6d0'), 'gold': (GOLD, GOLD_L, '#5a3410')}


def button(word, look):
    """A button on the felt, like the Wheel of Fortune's SPIN: a word on a raised pixel button, 17 high."""
    face, lit, ink = FACES[look]
    w = max(30, len(word) * 4 + 9)
    im = Img(w, 17)
    paint(im, rounded(0, 0, w - 1, 16, 4), D)
    paint(im, rounded(1, 0, w - 2, 14, 4), face)
    paint(im, rect(3, 1, w - 4, 1), lit)
    text(im, w // 2, 5, word, ink)
    return im


# ------------------------------------------------------------------ the tables
def frame(im, x0, y0, x1, y1):
    """A printed place for a card or a creature: a line round it, its corners cut."""
    box(im, x0, y0, x1, y1, INK_D)


def twentyone_table():
    im = table_base()
    text(im, 80, 38, 'TWENTY-ONE', INK, 2)
    paint(im, rect(34, 50, 126, 50), INK_D)
    text(im, 80, 53, 'DEALER STANDS ON 17', INK_D)
    # the shoe the cards come from, on the dealer's left
    paint(im, rounded(126, 60, 148, 82, 2), D)
    shade(im, rounded(127, 61, 147, 80, 2), WOOD, WOOD_L, WOOD_DD)
    paint(im, rect(130, 63, 144, 70), '#5a2a70')
    paint(im, rect(130, 63, 144, 63), '#8a4ea8')
    paint(im, rect(127, 80, 147, 81), WOOD_DD)
    # the line between the dealer's hand and the player's, what it pays printed on it
    text(im, 80, 101, 'WIN PAYS 2X', INK_D)
    text(im, 80, 108, '21 IN TWO PAYS 2.2X', INK_D)
    ring(im, 34, 170, 14, 9)
    return im


def hilo_table():
    im = table_base()
    text(im, 80, 38, 'HIGH OR LOW', INK, 2)
    paint(im, rect(34, 50, 126, 50), INK_D)
    text(im, 80, 53, 'THE SAME RANK LOSES', INK_D)
    for k in (3, 2, 1):                                            # the deck: its cards' edges under the top one
        paint(im, rounded(26 + k, 72 + k, 45 + k, 99 + k, 2), D if k == 3 else '#d8ccb0')
    im.paste(card_back(), 26, 72)
    frame(im, 69, 71, 91, 101)                                       # where the card turned up lies
    text(im, 36, 104, 'DECK', INK_D)
    ring(im, 34, 168, 14, 9)
    box(im, 60, 160, 140, 184)                                       # the pot
    return im


def dice_table():
    im = table_base()
    text(im, 80, 38, 'DICE', INK, 2)
    paint(im, rect(34, 50, 126, 50), INK_D)
    text(im, 80, 53, 'TIES GO TO THE HOUSE', INK_D)
    ring(im, 80, 68, 28, 11)                                         # the dealer's dice land here
    text(im, 80, 82, 'DEALER', INK_D)
    ring(im, 80, 100, 28, 11)                                         # the player's
    text(im, 80, 114, 'YOU', INK_D)
    for cx, word, pays in ((44, 'BEAT', '2.15X'), (116, 'DOUBLES', '5.5X')):   # the two bets: a press on one rolls
        paint(im, ell(cx, 133, 27, 12), '#2a8a50')
        ring(im, cx, 133, 27, 12)
        text(im, cx, 127, word, INK)
        text(im, cx, 135, pays, INK_D)
    ring(im, 34, 172, 14, 9)
    return im


def duel_table():
    im = table_base()
    text(im, 80, 38, 'CREATURE DUEL', INK, 2)
    paint(im, rect(28, 50, 132, 50), INK_D)
    text(im, 80, 53, 'THE STRONGER ELEMENT WINS', INK_D)
    frame(im, 54, 61, 105, 98)                                       # the dealer's creature
    frame(im, 54, 113, 105, 150)                                     # the player's
    text(im, 80, 103, 'VS', INK, 1)
    # which element beats which: fire beats air beats earth beats water beats fire, round a circle
    spots = {'fire': (33, 89), 'air': (48, 104), 'earth': (33, 119), 'water': (18, 104)}
    for name, (x, y) in spots.items():
        im.paste(icon(f'el-{name}-lg'), x - 6, y - 6)
    # an arrow round the circle from each to the one it beats (clockwise), its head at the far end
    for start in (-90, 0, 90, 180):
        pts = set()
        for k in range(28, 63, 2):
            t = math.radians(start + k)
            pts.add((round(33 + 15 * math.cos(t)), round(104 + 15 * math.sin(t))))
        paint(im, pts, INK)
        t = math.radians(start + 64)
        hx, hy = 33 + 15 * math.cos(t), 104 + 15 * math.sin(t)
        back = math.radians(start + 64 - 90)                         # (along the circle, backwards)
        for side in (-1, 1):
            for r in (1, 2):
                im.put(round(hx + r * math.cos(back) + side * r * math.cos(t)), round(hy + r * math.sin(back) + side * r * math.sin(t)), INK)
    text(im, 130, 98, 'PAYS', INK_D)
    text(im, 130, 106, '1.9X', INK)
    ring(im, 34, 172, 14, 9)
    return im


def text_up(img, cx, cy, s, c=INK):
    """Writes `s` turned to run up the felt (read with the head tilted left), centred on (cx, cy)."""
    tmp = Img(text_w(s) + 2, 7)
    text(tmp, tmp.w // 2, 1, s, c)
    x0, y0 = cx - 2, cy + text_w(s) // 2
    for y, row in enumerate(tmp.p):
        for x, px in enumerate(row):
            if px[3]:
                img.put(x0 + y - 1, y0 - x + 1, px)


def diamond(img, cx, cy, c):
    pts = {(x, y) for y in range(cy - 5, cy + 6) for x in range(cx - 3, cx + 4) if abs(x - cx) / 3.5 + abs(y - cy) / 5.5 <= 1}
    paint(img, pts, c)
    paint(img, {(x, y) for x, y in pts if abs(x - cx) / 3.5 + abs(y - cy) / 5.5 > .72}, '#e9dca0')


def roulette_table():
    im = table_base()
    cx, cy, d = ROULETTE_WHEEL
    paint(im, ell(cx, cy + 2, d / 2 + 2, d / 2 + 2), '#184a2c')      # the wheel's shadow on the felt
    x1 = GX + 3 * CW
    # the 0: green, over the three columns
    paint(im, rect(GX, ZY, x1, RY), ZERO)
    text(im, (GX + x1) // 2 + 1, ZY + 3, '0', '#fff6d0')
    # the numbers: each on its colour
    for n in range(1, 37):
        c, k = (n - 1) % 3, (n - 1) // 3
        x, y = GX + c * CW, RY + k * RH
        paint(im, rect(x + 1, y + 1, x + CW - 1, y + RH - 1), RED if n in REDS else BLACK)
        text(im, x + CW // 2 + 1, y + 3, str(n), '#fff6d0')
    # the columns' bets, the dozens, the even chances
    for c in range(3):
        x = GX + c * CW
        text(im, x + CW // 2 + 1, COLS_Y + 3, '2:1', INK)
    for k, word in enumerate(('1ST', '2ND', '3RD')):                  # (flat, in the middle of its box: 1ST over 12)
        mid = RY + k * 44 + 22
        text(im, DOZ_X + 7, mid - 6, word)
        text(im, DOZ_X + 7, mid + 2, '12')
    for k, word in enumerate(('1-18', 'EVEN', None, None, 'ODD', '19-36')):
        mid = RY + k * 22 + 11
        if word:
            text_up(im, OUT_X + 7, mid, word)
        else:
            diamond(im, OUT_X + 7, mid, RED if k == 2 else BLACK)
    # the lines between them all, printed in ink
    lines = set()
    for x in range(GX, x1 + 1, CW):
        lines |= rect(x, RY, x, COLS_Y + 10)
    lines |= rect(GX, ZY, GX, RY) | rect(x1, ZY, x1, RY) | rect(GX, ZY, x1, ZY)
    for k in range(13):
        lines |= rect(GX, RY + k * RH, x1, RY + k * RH)
    lines |= rect(GX, COLS_Y + 10, x1, COLS_Y + 10)
    for x0 in (OUT_X, DOZ_X):
        lines |= rect(x0, RY, x0, COLS_Y)
        for k in range(0, 13, 2 if x0 == OUT_X else 4):               # (each column's lines end at the next: a dozen's box is whole)
            lines |= rect(x0, RY + k * RH, DOZ_X if x0 == OUT_X else GX, RY + k * RH)
    paint(im, lines, INK)
    box(im, 92, 90, 144, 112)                                        # where the number that came up is shown
    return im


def pictures():
    """{file name without .png: Img} for assets/casino/."""
    out = {'table-twentyone': twentyone_table(), 'table-hilo': hilo_table(), 'table-dice': dice_table(), 'table-duel': duel_table(),
           'table-roulette': roulette_table(), 'card-back': card_back()}
    for n in range(52):
        out[f'card-{n}'] = card(n)
    for n in range(1, 7):
        out[f'die-{n}'] = die(n)
        out[f'die-red-{n}'] = die(n, True)
    for name, (word, look) in BUTTONS.items():
        out[f'btn-{name}'] = button(word, look)
    return out
