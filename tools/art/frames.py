"""Card frames: one per rarity, plus the card back.

Each frame is drawn on a 72x94 canvas with the 56x78 card at (8,12), so crowns, wings and auras can
overflow the card. The 48x36 picture window (card x 4..51, y 11..46; image x 12..59, y 23..58) is
left fully transparent: the game puts the picture underneath. No text is baked in.

Card layout in card pixels: frame rings 0-2, header strip rows 4-9 (the box at x 46-51 holds the
element symbol), picture rows 11-46, bar rows 48-53, text panel rows 55-73, tag plate rows 73-79.
"""
import math

from px import D, FIRE, FLAME_ICON, SPARK, Img, T, check, col, hsv, hx, lcg, pal, sparkle

CW, CH, OX, OY = 72, 94, 8, 12
WIN = (4, 11, 51, 46)                       # picture window in card pixels, inclusive

# ---------------------------------------------------------------- frame pieces
CROWN = check('crown', [
    ".o.......o.......o.",
    "oyo.....oyo.....oyo",
    "oyyo...oyyyo...oyyo",
    "oyyyo.oyyyyyo.oyyyo",
    "oyyyyoyyyyyyyoyyyyo",
    "oyyryyyyrrryyyyryyo",
    "onnnnnnnnnnnnnnnnno",
    ".ooooooooooooooooo.",
], 19)
CROWN_PAL = pal(o='#1a1020', y='#ffd24a', n='#c8861e', r='#e0402a')
QMARK = check('qmark', [".www.", "w...w", "....w", "...w.", "..w..", ".....", "..w.."], 5)
HALO = check('halo', ["....yyyyyyy....", "..yyWWWWWWWyy..", ".yy.........yy.", "..yy.......yy..", "....yyyyyyy...."], 15)
WING = check('wing', [".....w..", "....wWw.", "...wWWw.", "..wWWWWw", ".wWWWWWw", "wWWWWWw.", "wWWWsWw.", "wWWsWWw.",
                      "wWsWWw..", "wWWWWw..", "wWWsw...", "wWsWw...", "wWWw....", "wWw.....", "ww......"], 8)
HORN = check('horn', ["......k", ".....kr", "....krk", "...krrk", "..krrk.", ".krrrk.", ".krrk..", "krrrk..", "krrk..."], 7)
SKULL = check('skull', ["..ooooo..", ".owwwwwo.", "owwwwwwwo", "owkkwkkwo", "owkkwkkwo", "owwwkwwwo", ".owwwwwo.", ".owkwkwo.", "..ooooo.."], 9)
MOON = check('moon', ["..oooo.", ".oyyo..", "oyyo...", "oyyo...", "oyyo...", ".oyyo..", "..oooo."], 7)
CHEV = check('chev', ["....ss....", "...sSSs...", "..sSssSs..", ".sSs..sSs.", "sSs....sSs"], 10)
SHIELD = check('shield', ["ooooooo", "oyyryyo", "oyyryyo", "orrrrro", "oyyryyo", ".oyryo.", "..oro..", "...o..."], 7)
SEAL = check('seal', ["..rrrrr..", ".rRRRRRr.", "rRRRwRRRr", "rRRwwRRRr", "rRRRwRRRr", "rRRRwRRRr", "rRRwwwRRr", ".rRRRRRr.", "..rrrrr.."], 9)
ROSETTE = check('rosette', ["..ooooo..", ".oyyyyyo.", "oyyWWyyyo", "oyWyyyyyo", "oyyyyyyyo", "oyyyyyyyo", ".oyyyyyo.", "..ooooo..",
                            "..oRoRo..", "..oRoRo..", "..oRoRo..", "..o.o.o.."], 9)
PRISM = check('prism', ["....o....", "...oWo...", "...oWo...", "..oWWWo..", "..oWWWo..", ".oWWWWWo.", "ooooooooo"], 9)
LEAF = check('leaf', ["..g..", ".gGg.", "gGmGg", ".gGg.", "..g.."], 5)
STUD = check('stud', ["LLm", "LmD", "mDD"], 3)

PEBBLE = check('pebble', [".ooo.", "obbbo", "obbbo", "obbbo", ".ooo."], 5)
GEM5 = check('gem5', ["..o..", ".oLo.", "oLmdo", ".odo.", "..o.."], 5)
STAR5 = check('star5', ["..y..", ".yyy.", "yyWyy", ".yyy.", "..y.."], 5)
CROWN5 = check('crown5', ["y.y.y", "yyyyy", "yryby", "yyyyy", "ooooo"], 5)
SKULL5 = check('skull5', [".www.", "wkwkw", "wwwww", ".wkw.", ".w.w."], 5)
KEY5 = check('key5', [".yy..", "y..y.", ".yy..", "..y..", "..yy."], 5)
HASH5 = check('hash5', [".w.w.", "wwwww", ".w.w.", "wwwww", ".w.w."], 5)
ROS5 = check('ros5', [".ppp.", "pyyyp", "pyWyp", "pyyyp", ".ppp."], 5)
GLITCH5 = check('glitch5', ["rr.cc", ".rrc.", "ww.rr", ".cc.w", "rr.cc"], 5)
SEAL5 = check('seal5', [".rrr.", "rrwrr", "rwwrr", "rrwrr", ".rrr."], 5)

CORNERS = ((-1, -1), (54, -1), (-1, 76), (54, 76))


class Card:
    """Draws in card pixels on the 72x94 canvas."""

    def __init__(self):
        self.img = Img(CW, CH)
        self.over = []                      # drawn last, over the picture window: (grid, palette, x, y)

    def put(self, x, y, c):
        self.img.put(x + OX, y + OY, col(c))

    def clear(self, x, y):
        self.img.clear(x + OX, y + OY)

    def rect(self, x0, y0, x1, y1, c):
        c = col(c)
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.img.put(x + OX, y + OY, c)

    def ring(self, i, c, x0=0, y0=0, x1=55, y1=77):
        for x, y in ring_pts(i, x0, y0, x1, y1):
            self.put(x, y, c)

    def bevel(self, i, hi, lo):
        for x, y in ring_pts(i):
            self.put(x, y, hi if (y == i or x == i) else lo)

    def blit(self, grid, p, x, y, flip=False):
        for gy, row in enumerate(grid):
            for gx, ch in enumerate(row[::-1] if flip else row):
                if ch != '.':
                    self.put(x + gx, y + gy, p[ch])


def ring_pts(i=1, x0=0, y0=0, x1=55, y1=77):
    a, b, c, d = x0 + i, y0 + i, x1 - i, y1 - i
    return ([(x, b) for x in range(a, c + 1)] + [(c, y) for y in range(b + 1, d + 1)]
            + [(x, d) for x in range(c - 1, a - 1, -1)] + [(a, y) for y in range(d - 1, b, -1)])


def costbox(c, hi, mid, lo):
    c.rect(46, 4, 51, 9, mid)
    c.rect(46, 4, 51, 4, hi)
    c.rect(46, 4, 46, 9, hi)
    c.rect(46, 9, 51, 9, lo)
    c.rect(51, 4, 51, 9, lo)


def base(c, hi, lo, panel, outer=D, inner=D, bar=D, text=('#f0e6d2', '#cdbb9c'), plate=None,
         cost=('#86c0ff', '#3f8cff', '#2a5cc8'), artline=None):
    c.rect(0, 0, 55, 77, outer)
    c.bevel(1, hi, lo)
    c.rect(2, 2, 53, 75, inner)
    c.rect(3, 3, 52, 74, panel)
    if plate:
        c.rect(4, 4, 51, 9, plate[1])
        c.rect(4, 4, 51, 4, plate[0])
        c.rect(4, 9, 51, 9, plate[2])
    if cost:
        costbox(c, *cost)
    if artline:
        c.rect(3, 10, 52, 47, artline)
    c.rect(4, 48, 51, 53, bar)
    c.rect(4, 55, 51, 73, text[0])
    c.rect(4, 73, 51, 73, text[1])
    c.rect(51, 55, 51, 73, text[1])
    for x, y in ((0, 0), (55, 0), (0, 77), (55, 77)):
        c.clear(x, y)


def tag(c, word, fill, border, icon, ipal):
    """The plate at the bottom that carries the rarity word; sized by the word, an icon at each end."""
    w = math.ceil((len(word) * 14 + 76) / 5)
    w = min(56, w + w % 2)
    x0 = 28 - w // 2
    x1 = x0 + w - 1
    c.rect(x0, 73, x1, 79, border)
    c.rect(x0 + 1, 74, x1 - 1, 78, fill)
    if icon:                                                      # (None: the ends left bare, for marks of the frame's own)
        c.blit(icon, ipal, x0 + 2, 74)
        c.blit(icon, ipal, x1 - 6, 74)
    return x0, x1


def studs(c, p, pts=CORNERS, back=D):
    for x, y in pts:
        c.rect(x - 1, y - 1, x + 3, y + 3, back)
        c.blit(STUD, p, x, y)


def gem(L, m, d, o=D):
    return pal(o=o, L=L, m=m, d=d)


def shift_rows(img, y0, y1, dx):
    for y in range(y0, y1 + 1):
        row = img.p[y]
        n = len(row)
        img.p[y] = [row[(i - dx) % n] for i in range(n)]


# ----------------------------------------------------------------------- tiers
def t_junk():
    c = Card()
    base(c, '#7a4a2a', '#7a4a2a', '#2a2622', bar='#1a1614', text=('#b8ad98', '#9c8f78'), cost=('#8a7a66', '#6a5a4a', '#4a3c30'))
    r = lcg(3)
    for x, y in ring_pts(1):
        v = next(r)
        if v < .28:
            c.put(x, y, '#5a3018')
        elif v < .38:
            c.put(x, y, '#a8642c')
    for x, y in ((6, 0), (7, 1), (7, 2), (8, 3), (9, 3), (10, 4), (10, 5), (11, 6), (8, 4), (7, 5), (1, 60), (2, 61), (2, 62),
                 (3, 63), (4, 63), (5, 64), (3, 30), (3, 31), (1, 30), (1, 31), (1, 32), (40, 1), (41, 1), (41, 2)):
        c.put(x, y, '#0c0a08')
    for x, y in ((12, 60), (13, 60), (13, 61), (30, 66), (31, 66), (31, 67), (32, 67), (40, 58), (41, 59), (20, 70), (21, 70)):
        c.put(x, y, '#a39680')
    for x in range(50, 56):
        for y in range(72, 78):
            if (x - 50) + (y - 72) > 6:
                c.clear(x, y)
    tag(c, 'MATERIAL', '#1a1614', '#5a3018', PEBBLE, pal(o='#0c0a08', b='#7a5a3a'))
    return c


def t_basic():
    c = Card()
    # sand yellow: Common beside it is a cold grey, and the two must not be mistaken for each other
    base(c, '#d8c070', '#d8c070', '#34301c', text=('#ebe4c8', '#ebe4c8'), cost=('#f6e6a8', '#d8c070', '#a08a40'))
    tag(c, 'BASIC', D, '#d8c070', GEM5, gem('#fff6d2', '#d8c070', '#a08a40'))
    return c


def t_worn():
    c = Card()
    base(c, '#aab0bb', '#7f8794', '#2c2e36', text=('#d6cfbc', '#b8b09c'), cost=('#a8b0bd', '#7d8798', '#5a6272'))
    r = lcg(11)
    for x, y in ring_pts(1):
        if next(r) < .16:
            c.put(x, y, '#2c2e36')
    for i in range(7):
        c.put(36 + i, 57 + i, '#bdb5a0')
    for i in range(4):
        c.put(10 + i, 67 - i, '#bdb5a0')
    for x, y in ((1, 0), (0, 1), (54, 0), (55, 1), (0, 76), (1, 77), (54, 77), (55, 76)):
        c.clear(x, y)
    tag(c, 'WORN', D, '#7f8794', GEM5, gem('#c8ccd4', '#8a8f9c', '#5a6070'))
    return c


def t_common():
    c = Card()
    base(c, '#8a8f9c', '#8a8f9c', '#2e3038', text=('#d9d3c5', '#b5ad9c'), cost=('#a8b0bd', '#7d8798', '#5a6272'))
    tag(c, 'COMMON', D, '#8a8f9c', GEM5, gem('#e6e9f0', '#a8aebb', '#6c7280'))
    return c


def t_superior():
    c = Card()
    base(c, '#8ae89a', '#2a8a44', '#16281c', artline='#2a8a44')
    tag(c, 'SUPERIOR', D, '#2a8a44', GEM5, gem('#c8ffd0', '#3fc35a', '#1f7a36'))
    return c


# The tier named Superior, above Rare. Its first border is the one Uncommon wears today (t_superior),
# so this is that border edited: a second, dotted line inside the first and a line round
# the picture, in colours no other tier has. `look` picks the colours.
SUPERIOR_LOOKS = {
    'ember': ('#ffb066', '#b8521a', '#2c1a10', '#ffe08a', ('#fff0c8', '#ff9a3a', '#a8441a')),
    'indigo': ('#a8a0ff', '#3a2f9a', '#181638', '#e6ecf8', ('#ecebff', '#7a6cf0', '#3a2f9a')),
    'green': ('#8ae89a', '#2a8a44', '#16281c', '#ffd24a', ('#fff3c0', '#ffd24a', '#b8861a')),
}
SUPERIOR_LOOK = 'ember'


def t_superior2(look=None):
    hi, lo, panel, line, (gl, gm, gd) = SUPERIOR_LOOKS[look or SUPERIOR_LOOK]
    c = Card()
    base(c, hi, lo, panel, artline=line)
    for i, (x, y) in enumerate(ring_pts(2)):
        c.put(x, y, line if i % 2 == 0 else lo)
    tag(c, 'SUPERIOR', D, lo, GEM5, gem(gl, gm, gd))
    return c


def t_rare():
    c = Card()
    base(c, '#86c0ff', '#2a5cc8', '#1c2748', artline='#2a5cc8')
    tag(c, 'RARE', D, '#2a5cc8', GEM5, gem('#bfe0ff', '#3f8cff', '#1f4fb0'))
    return c


def t_exotic():
    c = Card()
    base(c, '#7ff0e0', '#1f8a8a', '#0f2a30', artline='#ff5ab0')
    for i, (x, y) in enumerate(ring_pts(1)):
        if i % 4 == 0:
            c.put(x, y, '#ff5ab0')
    studs(c, pal(L='#ffd0ec', m='#ff5ab0', D='#b02a78'))
    lp = pal(g='#0f5a5e', G='#3fc8b0', m='#ff5ab0')
    c.blit(LEAF, lp, -6, -6)
    c.blit(LEAF, lp, 57, -6)
    tag(c, 'EXOTIC', D, '#1f8a8a', GEM5, gem('#d0fff6', '#3fc8b0', '#ff5ab0'))
    return c


# Amethysts growing out of the Epic frame's corners, each cluster pointing out along the diagonal
# (drawn for the top-left corner, its tip at 0,0; the user's pick of 2026-12-07, "A2").
AMETHYSTS = check('amethysts', [
    "oo..........",
    "oWoo........",
    "oLLmoo......",
    ".oLLmmo.....",
    ".omLLmmo.o..",
    "..ommLmmooLo",
    "..oommmdoLmo",
    "....odmddLmo",
    "...ooddddmo.",
    "..oLmooddo..",
    "..oLLmdoo...",
    "...ooooo....",
], 12)


def corners(c, grid, p, at=-5):
    """A picture on each corner of the card, turned to point out of it."""
    w, h = len(grid[0]), len(grid)
    c.blit(grid, p, at, at)
    c.blit(grid, p, 56 - w - at, at, flip=True)
    c.blit(grid[::-1], p, at, 78 - h - at)
    c.blit(grid[::-1], p, 56 - w - at, 78 - h - at, flip=True)


def t_epic():
    c = Card()
    base(c, '#e0a8ff', '#6a2fb0', '#2a1a44', artline='#c070ff')
    for i, (x, y) in enumerate(ring_pts(2)):                  # a dotted line inside the purple
        c.put(x, y, '#c070ff' if i % 2 == 0 else '#2a1a44')
    corners(c, AMETHYSTS, pal(o=D, W='#ffffff', L='#f4dcff', m='#c070ff', d='#6a2fb0'))
    tag(c, 'EPIC', D, '#6a2fb0', GEM5, gem('#f4dcff', '#c070ff', '#6a2fb0'))
    return c


def t_heroic():
    c = Card()
    base(c, '#ff8a7a', '#a81a22', '#3a1016', inner='#d9a43a', artline='#d9a43a', cost=None)
    c.rect(-5, 4, 60, 9, '#c8283a')
    c.rect(-5, 4, 60, 4, '#ff6a7a')
    c.rect(-5, 9, 60, 9, '#7a0f1a')
    for x in (-5, -4, 59, 60):
        for y in (6, 7):
            c.clear(x, y)
    c.rect(-1, 10, 0, 10, '#5a0812')
    c.rect(55, 10, 56, 10, '#5a0812')
    costbox(c, '#fff2a8', '#ffd24a', '#c8861e')
    c.blit(SHIELD, pal(o=D, y='#ffd24a', r='#c8283a'), 24, -6)
    studs(c, pal(L='#fff6c0', m='#ffd24a', D='#c8861e'), pts=((-1, 76), (54, 76)))
    tag(c, 'HEROIC', D, '#c8283a', STAR5, pal(y='#ff6a7a', W='#fff1c8'))
    return c


def t_elite():
    c = Card()
    base(c, '#e6ecf8', '#6a748c', '#0e1016', outer='#05060a', inner='#05060a', bar='#05060a', artline='#c8d0e0',
         cost=('#ff8a8a', '#e0202a', '#8a0f14'))
    c.rect(4, 9, 45, 9, '#e0202a')
    for x, y in ((-1, -1), (53, -1), (-1, 75), (53, 75)):
        c.rect(x - 1, y - 1, x + 4, y + 4, '#05060a')
        c.rect(x, y, x + 3, y + 3, '#9aa6c0')
        c.rect(x, y, x + 3, y, '#e6ecf8')
        c.rect(x, y, x, y + 3, '#e6ecf8')
        c.put(x + 2, y + 2, '#05060a')
    cp = pal(s='#05060a', S='#e6ecf8')
    c.blit(CHEV, cp, 23, -11)
    c.blit(CHEV, cp, 23, -6)
    tag(c, 'ELITE', '#05060a', '#c8d0e0', STAR5, pal(y='#c8d0e0', W='#ffffff'))
    return c


def t_legendary():
    c = Card()
    base(c, '#fff2a8', '#c8861e', '#3a2408', plate=('#fff2a8', '#ffd24a', '#c8861e'), cost=('#ff8a6a', '#e0402a', '#a82418'),
         artline='#ffd24a')
    c.ring(0, '#ffd24a', 4, 55, 51, 73)
    c.blit(CROWN, CROWN_PAL, 18, -7)
    studs(c, pal(L='#fff6c0', m='#ffd24a', D='#c8861e'))
    tag(c, 'LEGENDARY', D, '#ffd24a', CROWN5, pal(y='#ffd24a', r='#e0402a', b='#3f8cff', o='#c8861e'))
    return c


def t_mythic():
    c = Card()
    base(c, '#ff6a7a', '#8a0f1e', '#2a060c', outer='#14040a', inner='#b8782a', bar='#14040a', text=('#f0dcd2', '#cba89c'),
         plate=('#e0384a', '#a81426', '#5a0812'), cost=('#5a5060', '#2a2030', '#0c0810'), artline='#ff3d2a')
    hp = pal(k='#14040a', r='#f0e0c8')
    c.blit(HORN, hp, 49, -9)
    c.blit(HORN, hp, 0, -9, flip=True)
    c.blit(FLAME_ICON, FIRE, 23, -10)
    for x0 in (3, 48):
        c.rect(x0, 78, x0 + 4, 78, '#f0e0c8')
        c.rect(x0 + 1, 79, x0 + 3, 79, '#f0e0c8')
        c.put(x0 + 2, 80, '#c8b090')
    tag(c, 'MYTHIC', '#14040a', '#ff3d2a', STAR5, pal(y='#ff3d2a', W='#ffd76b'))
    return c


def t_ancient():
    c = Card()
    base(c, '#a8c8b8', '#4a6a5e', '#16241f', outer='#0c1614', inner='#0c1614', bar='#0c1614', text=('#d8d8c4', '#aeb09a'),
         plate=('#c4d4ca', '#8aa094', '#5a7468'), cost=('#c8ffe8', '#2fa888', '#1a6a58'), artline='#3f8a70')
    for y in range(8, 72, 7):
        c.put(1, y, '#7dffc8')
        c.put(1, y + 1, '#7dffc8')
        c.put(54, y + 2, '#7dffc8')
        c.put(54, y + 3, '#7dffc8')
    for x, y in ((30, 1), (31, 1), (12, 76), (13, 76), (44, 76)):
        c.put(x, y, '#0c1614')
    for r in range(7):
        w = 8 + 6 * r
        x0, y = 28 - w // 2, -7 + r
        c.rect(x0, y, x0 + w - 1, y, '#8aa094')
        c.rect(x0 + 1, y, x0 + 3, y, '#c4d4ca')
        c.put(x0, y, '#0c1614')
        c.put(x0 + w - 1, y, '#0c1614')
    c.rect(26, -8, 29, -8, '#0c1614')
    c.rect(27, -4, 28, -3, '#7dffc8')
    c.put(26, -3, '#2fa888')
    c.put(29, -3, '#2fa888')
    for x0 in (-1, 53):
        c.rect(x0, -1, x0 + 3, 1, '#c4d4ca')
        c.rect(x0, 1, x0 + 3, 1, '#5a7468')
        c.rect(x0, 76, x0 + 3, 78, '#8aa094')
        c.rect(x0, 78, x0 + 3, 78, '#0c1614')
    for x, y in ((0, 2), (1, 3), (55, 3), (54, 2), (2, -2), (53, -2), (10, -2), (45, -2), (-1, 75), (56, 75)):
        c.put(x, y, '#4a9a3a')
    tag(c, 'ANCIENT', '#0c1614', '#2fa888', STAR5, pal(y='#2fa888', W='#c8ffe8'))
    return c


def t_divine():
    c = Card()
    base(c, '#ffffff', '#d8d2c0', '#fff8e8', outer='#b8902e', inner='#ffd24a', bar='#8a6a1e', text=('#ffffff', '#e8dcc0'),
         plate=('#ffffff', '#fff0b8', '#e0b04a'), cost=('#ffffff', '#ffe07a', '#e0a020'), artline='#ffd24a')
    c.blit(HALO, pal(y='#ffd24a', W='#fff6c8'), 20, -9)
    wp = pal(w='#b8902e', W='#ffffff', s='#e8dcc0')
    c.blit(WING, wp, 56, 3)
    c.blit(WING, wp, -8, 3, flip=True)
    studs(c, pal(L='#ffffff', m='#ffe07a', D='#e0a020'), pts=((-1, 76), (54, 76)), back='#b8902e')
    tag(c, 'DIVINE', '#fff8e8', '#e0b04a', STAR5, pal(y='#e0a020', W='#ffffff'))
    return c


def t_celestial():
    c = Card()
    base(c, '#9fd8ff', '#2a3a8a', '#0a0f2a', outer='#05071a', inner='#05071a', bar='#05071a', text=('#e6ecff', '#b4bce0'),
         plate=('#4a5ab0', '#1a2460', '#0f1640'), cost=('#c8f0ff', '#6fb0ff', '#2a5cc8'), artline='#6fb0ff')
    for i, (x, y) in enumerate(ring_pts(1)):
        if i % 7 == 3:
            c.put(x, y, '#ffffff')
    for x, y in ((3, 5), (52, 7), (3, 50), (52, 52), (3, 66), (52, 70), (20, 6), (33, 7)):
        c.put(x, y, '#9fd8ff')
    c.blit(MOON, pal(o='#05071a', y='#fff6c8'), 24, -9)
    c.blit(SPARK, pal(W='#c8f0ff'), 14, -7)
    c.blit(SPARK, pal(W='#c8f0ff'), 37, -7)
    for x, y in ((-3, -3), (54, -3), (-3, 76), (54, 76)):
        c.blit(SPARK, pal(W='#ffffff'), x, y)
    tag(c, 'CELESTIAL', '#05071a', '#6fb0ff', STAR5, pal(y='#6fb0ff', W='#ffffff'))
    return c


def t_transcendent():
    c = Card()
    base(c, '#ffffff', '#ffffff', '#f4f0ff', outer='#c8d8ff', inner='#ffffff', bar='#5a5aa8', text=('#ffffff', '#e0e4f8'),
         plate=('#ffffff', '#f0f0ff', '#d0d4f4'), cost=('#ffffff', '#d8dcff', '#a8b0f0'), artline='#d8c8ff')
    pts = ring_pts(1)
    for i, (x, y) in enumerate(pts):
        c.put(x, y, hsv(i / len(pts), .28, 1))
    po = ring_pts(0)
    for i, (x, y) in enumerate(po):
        if i % 9 == 0:
            c.clear(x, y)
        else:
            c.put(x, y, hsv(i / len(po) + .5, .22, 1))
    r = lcg(5)
    for _ in range(36):
        side, t, d = int(next(r) * 4), next(r), 2 + int(next(r) * 5)
        if side == 0:
            x, y = int(t * 56), -d - 1
        elif side == 1:
            x, y = 55 + d, int(t * 78)
        elif side == 2:
            x, y = int(t * 56), 77 + min(d, 3)
        else:
            x, y = -d, int(t * 78)
        c.put(x, y, hsv(next(r), .3, 1))
    tag(c, 'TRANSCENDENT', '#ffffff', '#b8c0f8', STAR5, pal(y='#b8a8f0', W='#8fd8ff'))
    return c


def t_godly():
    c = Card()
    for Y in range(CH):
        for X in range(CW):
            x, y = X - OX, Y - OY
            d = max(-x, x - 55, -y, y - 77, 0)
            if d == 0:
                continue
            wedge = int((math.atan2(y - 38.5, x - 27.5) + math.pi) / (math.pi / 18))
            if d <= 1:
                c.put(x, y, '#fff6c8')
            elif d <= 3 and (wedge % 2 == 0 or (X + Y) % 2 == 0):
                c.put(x, y, '#ffe07a')
            elif d <= 8 and wedge % 2 == 0 and (X + Y) % 2 == 0:
                c.put(x, y, '#ffd24a')
            elif wedge % 4 == 0 and (X + Y) % 2 == 0 and d % 2 == 0:
                c.put(x, y, '#fff2a8')
    base(c, '#ffffff', '#ffd24a', '#2a1a04', outer='#b8782a', inner='#fff2a8', bar='#1a1002', text=('#fffdf0', '#f0d890'),
         plate=('#ffffff', '#ffe07a', '#e0a020'), cost=('#ffffff', '#ffe07a', '#e0a020'), artline='#ffffff')
    c.ring(0, '#ffd24a', 4, 55, 51, 73)
    wp = pal(w='#c8861e', W='#fffdf0', s='#ffe07a')
    for y0 in (1, 17):
        c.blit(WING, wp, 56, y0)
        c.blit(WING, wp, -8, y0, flip=True)
    c.blit(HALO, pal(y='#ffd24a', W='#ffffff'), 20, -12)
    c.blit(CROWN, CROWN_PAL, 18, -7)
    for (x, y), p in zip(CORNERS, (pal(L='#ffc0c0', m='#e0283a', D='#8a0f1e'), pal(L='#c0e0ff', m='#3f8cff', D='#1f4fb0'),
                                  pal(L='#c8ffd0', m='#3fc35a', D='#1f7a36'), pal(L='#ecc8ff', m='#b060f0', D='#6a2fb0'))):
        studs(c, p, pts=((x, y),), back='#b8782a')
    tag(c, 'GODLY', '#2a1a04', '#ffd24a', CROWN5, pal(y='#ffe07a', r='#e0402a', b='#3f8cff', o='#c8861e'))
    return c


def t_unique():
    c = Card()
    base(c, '#ffc08a', '#a85a1e', '#2a1810', text=('#eedcb8', '#c8ae84'), plate=('#ffe0a8', '#e0a04a', '#a86a1e'),
         cost=('#ffe0a8', '#e0a04a', '#a86a1e'), artline='#e0a04a')
    for x, y in ((9, 1), (23, 1), (41, 1), (54, 17), (54, 39), (54, 58), (12, 76), (33, 76), (1, 22), (1, 49)):
        c.put(x, y, '#3a1c0a')
    c.blit(SEAL, pal(r='#7a1410', R='#c8281e', w='#fff0d8'), 48, 64)
    tag(c, 'UNIQUE', '#2a1810', '#e0a04a', SEAL5, pal(r='#c8281e', w='#fff0d8'))
    return c


def t_secret():
    c = Card()
    base(c, '#3a3a4a', '#22222e', '#101018', outer='#000000', inner='#000000', bar='#000000', text=('#2a2a36', '#1c1c26'),
         cost=('#4a3a6a', '#2a2040', '#161024'), artline='#4a3a6a')
    for dy in range(-5, 6):
        half = 5 - abs(dy)
        for x in range(27 - half, 29 + half):
            edge = x in (27 - half, 28 + half) or abs(dy) == 5
            c.put(x, -1 + dy, '#6a4ab0' if edge else '#101018')
    c.blit(QMARK, pal(w='#d8c8ff'), 25, -4)
    tag(c, 'SECRET', '#000000', '#6a4ab0', KEY5, pal(y='#c9a0ff'))
    return c


def t_limited():
    c = Card()
    base(c, '#f0f4ff', '#8a94b0', '#141a2c', outer='#0c1020', inner='#0c1020', bar='#0c1020', artline='#c8d0e8')
    for i, (x, y) in enumerate(ring_pts(0)):
        if i % 2 == 0:
            c.clear(x, y)
    for dy in range(7):
        for dx in range(7):
            c.put(41 + dx, -3 + dy, '#ffffff' if dx in (0, 6) or dy in (0, 6) else hsv((dx + dy) / 9, .55, 1))
    tag(c, 'LIMITED', '#0c1020', '#c8d0e8', HASH5, pal(w='#f0f4ff'))
    return c


def t_event_old():
    """The event frame as it was up to 0.22: confetti round the card and the rosette over its corner."""
    c = Card()
    r = lcg(9)
    cc = ('#ffd24a', '#3df2ff', '#ff5ab0', '#7dff5a', '#ffffff')
    for k in range(60):
        c.img.put(int(next(r) * CW), int(next(r) * CH), hx(cc[k % 5]))
    base(c, '#ffffff', '#ffffff', '#2a1040', text=('#fff6e8', '#e8cdb0'), plate=('#fff6c0', '#ffd24a', '#e0a020'),
         cost=('#ffb0dc', '#ff5ab0', '#b02a78'), artline='#ff5ab0')
    for x, y in ring_pts(1):
        c.put(x, y, '#e8212e' if (x + y) % 4 < 2 else '#ffffff')
    c.blit(ROSETTE, pal(o=D, y='#ffd24a', W='#fff6c0', R='#e8212e'), -4, -5)
    tag(c, 'EVENT', '#2a1040', '#ff5ab0', ROS5, pal(p='#ff5ab0', y='#ffd24a', W='#ffffff'))
    return c


ROS_PAL = pal(o=D, y='#ffd24a', W='#fff6c0', R='#e8212e')
TAG_PAL = pal(p='#ff5ab0', y='#ffd24a', W='#ffffff')


def _event_base(c, panel='#2a1040'):
    # (no yellow plate under the name: the dark bar of every other frame, the user's wish of 2026-12-10)
    base(c, '#ffffff', '#ffffff', panel, text=('#fff6e8', '#e8cdb0'),
         cost=('#ffb0dc', '#ff5ab0', '#b02a78'), artline='#ff5ab0')


def _stripes(c, rings, width):
    """A candy stripe round the card: diagonal bands of red and white, `width` pixels each."""
    for i in rings:
        for x, y in ring_pts(i):
            c.put(x, y, '#e8212e' if (x + y) // width % 2 == 0 else '#ffffff')


CONFETTI_FRAMES = 8


def confetti_strip():
    """The confetti round an event card, moving: CONFETTI_FRAMES pictures of 72x94 side by side, which the
    page plays over and over behind the card (css/card.css). Each bit lives 5 of the 8 pictures: it shows,
    drifts down a pixel a picture, swaying, and is gone; each starts at a picture of its own, so the loop
    has no seam. Only the margin round the card shows: the card covers the rest."""
    n = CONFETTI_FRAMES
    img = Img(CW * n, CH, (0, 0, 0, 0))
    r = lcg(9)
    cc = ('#ffd24a', '#3df2ff', '#ff5ab0', '#7dff5a', '#ffffff')
    bits = []
    while len(bits) < 56:
        x, y = int(next(r) * CW), int(next(r) * (CH - 5))
        if OX - 1 <= x <= CW - OX and OY - 6 <= y <= CH - 5:     # under the card: never seen
            continue
        bits.append((x, y, int(next(r) * n), cc[len(bits) % 5]))
    sway = (0, 1, 1, 0, -1)
    for f in range(n):
        for x, y, start, colour in bits:
            age = (f - start) % n
            if age < len(sway):
                px, py = x + sway[age], y + age
                if 0 <= px < CW and 0 <= py < CH:
                    img.put(CW * f + px, py, hx(colour))
    return img


def t_event_a():
    """A thin candy stripe (the confetti round it moves: confetti_strip, drawn by the page behind the card). (Each card wears the rosette of its own edition over the
    picture's corner: the page draws it, from assets/icon/edition-<edition>.png.)"""
    c = Card()
    _event_base(c)
    _stripes(c, (1,), 2)
    tag(c, 'EVENT', '#2a1040', '#ff5ab0', ROS5, TAG_PAL)
    return c


def t_event_b():
    """Thick candy stripe with gold corners; the rosette inside the picture's top left corner."""
    c = Card()
    _event_base(c)
    c.rect(0, 0, 55, 77, D)
    _stripes(c, (0, 1, 2), 3)
    c.rect(3, 3, 52, 74, '#2a1040')
    base_inner(c)
    for x, y in ((0, 0), (51, 0), (0, 73), (51, 73)):
        c.rect(x, y, x + 4, y + 4, '#b8782a')
        c.rect(x + 1, y + 1, x + 3, y + 3, '#ffd24a')
        c.put(x + 1, y + 1, '#fff6c0')
    c.over.append((ROSETTE, ROS_PAL, 5, 11))
    tag(c, 'EVENT', '#2a1040', '#ffd24a', ROS5, TAG_PAL)
    return c


def t_event_c():
    """White, wrapped like a present: a red ribbon across the frame on each side and down from a bow at the top."""
    c = Card()
    _event_base(c)
    c.ring(0, '#9aa6c0')
    c.ring(1, '#ffffff')
    c.ring(2, '#dfe6f2')
    for y in range(47, 55):                        # the ribbon round the sides, at the height of the bar
        for x in (0, 1, 2):
            c.put(x, y, '#a01020' if y in (47, 54) else '#e8212e')
            c.put(55 - x, y, '#a01020' if y in (47, 54) else '#e8212e')
    for x in range(25, 31):                        # and over the top, under the bow
        for y in (0, 1, 2):
            c.put(x, y, '#a01020' if x in (25, 30) else '#e8212e')
    bow = check('bow', ["oo.......oo", "oRRo...oRRo", "oRrRo.oRrRo", "oRrrRoRrrRo", "oRrRokoRrRo", "oRRo.o.oRRo", "oo..oro..oo", "...oro.oro.", "...oo...oo."], 11)
    c.blit(bow, pal(o='#6a0812', R='#e8212e', r='#ff6a6a', k='#ffd24a'), 22, -6)
    c.over.append((ROSETTE, ROS_PAL, 5, 11))
    tag(c, 'EVENT', '#2a1040', '#e8212e', ROS5, TAG_PAL)
    return c


def base_inner(c):
    """What base() draws inside the frame, again (after a frame drawn over it)."""
    c.rect(4, 4, 51, 9, '#ffd24a')
    c.rect(4, 4, 51, 4, '#fff6c0')
    c.rect(4, 9, 51, 9, '#e0a020')
    costbox(c, '#ffb0dc', '#ff5ab0', '#b02a78')
    c.rect(3, 10, 52, 47, '#ff5ab0')
    c.rect(4, 48, 51, 53, D)
    c.rect(4, 55, 51, 73, '#fff6e8')
    c.rect(4, 73, 51, 73, '#e8cdb0')
    c.rect(51, 55, 51, 73, '#e8cdb0')


t_event = t_event_a


def t_cursed():
    c = Card()
    base(c, '#8a6ab0', '#33204a', '#140a22', outer='#050308', inner='#050308', bar='#050308', text=('#b8a8c8', '#8a78a0'),
         cost=('#c8ff9a', '#6ad24a', '#2f7a22'), artline='#3a7a2a')
    for y in range(2, 76, 2):
        c.put(-1, y, '#1f3a1c')
        c.put(56, y + 1, '#1f3a1c')
    for y in range(5, 74, 7):
        c.put(-2, y, '#3f7a2a')
        c.put(-3, y - 1, '#7dff5a')
        c.put(57, y + 3, '#3f7a2a')
        c.put(58, y + 2, '#7dff5a')
    for x in (6, 14, 38, 46):
        c.put(x, -1, '#1f3a1c')
        c.put(x + 1, -2, '#3f7a2a')
    c.blit(SKULL, pal(o='#050308', w='#e8e0d0', k='#050308'), 23, -5)
    c.put(25, -2, '#7dff5a')
    c.put(28, -2, '#7dff5a')
    for x0, n in ((9, 3), (22, 4), (23, 2), (38, 4), (47, 2)):
        for d in range(1, n + 1):
            c.put(x0, 77 + d, '#7dff5a' if d == n else '#2f7a22')
    tag(c, 'CURSED', '#050308', '#3f7a2a', SKULL5, pal(w='#c8ff9a', k='#050308'))
    return c


def _tear(img, Y, dx):
    """Glitch-shift one row. Rows that cross the picture window keep the window clean: only the
    frame's two side pieces move, the piece that would slide into the window is dropped (a notch),
    and the gap behind the piece that slides outwards is filled black."""
    wx0, wx1 = WIN[0] + OX, WIN[2] + OX
    red, cyan, black = hx('#ff2a4a'), hx('#3df2ff'), hx('#000000')
    if not (WIN[1] + OY <= Y <= WIN[3] + OY):
        shift_rows(img, Y, Y, dx)
        xs = [x for x in range(CW) if img.p[Y][x][3]]
        if xs and xs[0] > 0:
            img.p[Y][xs[0] - 1] = red
        if xs and xs[-1] < CW - 1:
            img.p[Y][xs[-1] + 1] = cyan
        return
    row = img.p[Y]
    new = [T] * CW
    for X in range(CW):
        nx = X + dx
        if row[X][3] and not (wx0 <= X <= wx1) and 0 <= nx < CW and not (wx0 <= nx <= wx1):
            new[nx] = row[X]
    if dx > 0:
        for X in range(wx1 + 1, wx1 + 1 + dx):
            new[X] = black
    else:
        for X in range(wx0 + dx, wx0):
            new[X] = black
    left = [x for x in range(wx0) if new[x][3]]
    right = [x for x in range(wx1 + 1, CW) if new[x][3]]
    if left and left[0] > 0:
        new[left[0] - 1] = red
    if right and right[-1] < CW - 1:
        new[right[-1] + 1] = cyan
    img.p[Y] = new


def t_corrupted():
    c = Card()
    base(c, '#ff5a6a', '#7a0a18', '#1a0508', outer='#000000', inner='#000000', bar='#000000', text=('#e8d8d8', '#b89a9a'),
         cost=('#ff8a8a', '#e0202a', '#6a0a10'), artline='#ff2a4a')
    tag(c, 'CORRUPTED', '#000000', '#ff2a4a', GLITCH5, pal(r='#ff2a4a', c='#3df2ff', w='#ffffff'))
    window(c)
    for y0, y1, dx in ((14, 16, 3), (33, 34, -4), (58, 60, 2), (69, 70, -3), (2, 2, 5)):
        for y in range(y0, y1 + 1):
            _tear(c.img, y + OY, dx)
    for x, y, w, cl in ((10, 0, 4, '#ffffff'), (40, 1, 3, '#3df2ff'), (0, 44, 2, '#ffffff'), (54, 25, 2, '#ff2a4a'),
                        (30, 77, 5, '#000000'), (18, 76, 3, '#3df2ff'), (-3, 62, 3, '#ff2a4a'), (56, 40, 3, '#3df2ff')):
        c.rect(x, y, x + w - 1, y, cl)
    for x, y in ((0, 20), (0, 21), (55, 50), (55, 51), (55, 52), (26, 0), (27, 0)):
        c.clear(x, y)
    return c


def t_prismatic():
    c = Card()
    base(c, '#ffffff', '#ffffff', '#22222a', outer='#101018', inner='#101018', bar='#101018', text=('#f2f2f2', '#c8c8c8'),
         cost=('#ffffff', '#d8d8e0', '#9a9aa8'), artline='#ffffff')
    pts = ring_pts(1)
    for i, (x, y) in enumerate(pts):
        c.put(x, y, hsv(i / len(pts) * 2, .75, 1))
    c.blit(PRISM, pal(o='#101018', W='#ffffff'), 23, -6)
    for i, h in enumerate((0, .08, .16, .33, .55, .75)):
        c.put(33 + i, -4 + i // 2, hsv(h, .8, 1))
        c.put(34 + i, -4 + i // 2, hsv(h, .8, 1))
    for x, y in ((-3, -3), (54, -3), (-3, 76), (54, 76)):
        c.blit(SPARK, pal(W='#ffffff'), x, y)
    tag(c, 'PRISMATIC', '#101018', '#ffffff', GEM5, pal(o='#ffffff', L='#ff8ad0', m='#7fe0ff', d='#b8ff9a'))
    return c


# The treasure frame (the user's pick of 2026-12-07: "D2" of the drafts, with round stones on its top
# corners, W1's sea-teal windows below the picture and the rarity's plate in sea teal, the top plate gold).
BIG7 = check('big7', ["..ooo..", ".oWLmo.", "oWLmmdo", "oLmmmdo", "ommmddo", ".omddo.", "..ooo.."], 7)
RUBY5 = check('ruby5', [".rrr.", "rWrrd", "rrrdd", ".rdd.", "..d.."], 5)
RUBY9 = check('ruby9', ["..ooooo..", ".oLLWmmo.", "oLLWmmmdo", "oLmmmmddo", ".ommmddo.", "..ommdo..", "...odo...", "....o...."], 9)
COINS = check('coins', [
    "....ooo..........",
    "...oyYyo.........",
    "...oYyno..ooo....",
    "ooooynnooyYyo....",
    "oyYyoooooYynoooo.",
    "oYynooyYyoynnoyYo",
    "oynnooYynoooooYyo",
    ".ooooynnoyYyo.ono",
    "......oooYynoooo.",
    "........oooo.....",
], 17)


def t_treasure():
    """A treasure from the Lake: gold set with stones, a ruby on top, round stones on the top corners,
    coins spilling over the bottom ones; sea teal inside."""
    c = Card()
    base(c, '#fff2a8', '#c8861e', '#0a2224', bar='#04201e', text=('#e0f0e8', '#a8c8c0'), plate=('#fff0a8', '#e0b03a', '#8a5a12'),
         cost=('#9ff0e0', '#2ab0a0', '#0e5a54'), artline='#ffd24a')
    stones = ('#ff5a5a', '#5aa8ff', '#5ae08a')
    dark = {'#ff5a5a': '#8a1010', '#5aa8ff': '#1f4fb0', '#5ae08a': '#1f7a36'}
    for k, (x, y) in enumerate([(x, 0) for x in (14, 41)] + [(0, y) for y in range(18, 60, 14)] + [(55, y) for y in range(18, 60, 14)]):
        c.blit(GEM5, gem('#ffffff', stones[k % 3], dark[stones[k % 3]], o='#5a3a08'), x - 2, y - 2)
    for x, m in ((-3, '#5aa8ff'), (52, '#5ae08a')):
        c.blit(BIG7, pal(o=D, W='#ffffff', L='#e8f4ff', m=m, d=dark[m]), x, -3)
    c.blit(RUBY9, pal(o=D, W='#ffffff', L='#ffb0b0', m='#e0302a', d='#8a1010'), 23, -6)
    cp = pal(o=D, y='#ffd24a', Y='#fff6c0', n='#c8861e')
    c.blit(COINS, cp, -7, 70)
    c.blit(COINS, cp, 46, 70, flip=True)
    tag(c, 'TREASURE', '#14807a', '#ffd24a', RUBY5, pal(r='#ff5a5a', W='#ffffff', d='#8a1010'))      # (a ruby at each end: the user's pick)
    return c


# The Material frame of the foraged materials' higher tiers (js/game/forage.js): the same chipped frame,
# its rim of a metal. hi, mid, lo, the darkest, and an accent (the tag's stones). Two looks to pick from:
# 'a' only the rim; 'b' the rim, rivets in the corners and a band of the metal round the picture.
MATERIAL_METALS = {
    'uncommon': ('#a8f0b0', '#4ab45a', '#2a7a3a', '#16401e', ('#d0ffd8', '#6ad07a', '#2a7a3a')),           # green, as an Uncommon card's
    'rare': ('#bcd8f4', '#7a9cc4', '#3e5c84', '#223450', ('#e6f2ff', '#8ab8ec', '#3a6aa8')),             # steel blue
    'epic': ('#ffe08a', '#9a5ad0', '#4e2478', '#2a1040', ('#fff3c0', '#ffd24a', '#b8861a')),             # violet and gold
}


MATERIAL_LOOK = 'a'                     # the one in the game (until the pick)


def t_material(tier, look='a'):
    hi, mid, lo, dark, stones = MATERIAL_METALS[tier]
    c = Card()
    base(c, hi, lo, '#2a2622', bar='#1a1614', text=('#b8ad98', '#9c8f78'), cost=(hi, mid, lo), artline=mid if look == 'b' else None)
    r = lcg(3)
    for x, y in ring_pts(1):                                   # the metal, worn: darker and lighter flecks
        v = next(r)
        if v < .22:
            c.put(x, y, dark)
        elif v < .34:
            c.put(x, y, mid)
    for x, y in ((6, 0), (7, 1), (7, 2), (8, 3), (1, 60), (2, 61), (2, 62), (3, 63), (1, 30), (1, 31), (1, 32), (40, 1), (41, 1)):
        c.put(x, y, '#0c0a08')                                 # chips, as on the plain Material frame
    if look == 'b':
        studs(c, pal(L=hi, m=mid, D=lo), CORNERS[:3])          # (not in the chipped corner)
    for x in range(50, 56):
        for y in range(72, 78):
            if (x - 50) + (y - 72) > 6:
                c.clear(x, y)
    tag(c, 'MATERIAL', '#1a1614', lo, GEM5 if look == 'b' else PEBBLE, gem(*stones) if look == 'b' else pal(o='#0c0a08', b=mid))
    return c


for _tier in MATERIAL_METALS:
    for _look in 'ab':
        globals()[f't_material_{_tier}_{_look}'] = (lambda t, l: lambda: t_material(t, l))(_tier, _look)


# ----------------------------------------------------------------------- the pickaxes' own frames
# The pickaxes of the top rarities wear a frame of their own (the owner's picks, 2026-12-26, after four rounds); the
# creature cards of those rarities keep theirs. js/ui/card.js frameOf: assets/frame/gear-<rarity>.png.
#   Heroic     flames on the two top corners, a gold anvil with a ruby on top, gold rivets down the sides
#   Elite      steel blades out of the four corners, red diamonds down the sides, a red diamond set in steel on top
#   Legendary  (for later) one pair of gold wings by the crown, a dark top bar, a red and a blue stone by the word: the
#              wings to grow with the rarity, Divine two pairs and Godly three (the owner)
# The line under the top bar stops a pixel short of the element mark (.card-el covers 46..51 x 4..9), not under it.
GEAR = (('gear-heroic', 'gear_heroic'), ('gear-elite', 'gear_elite'), ('gear-legendary', 'gear_legendary'))
GOLD_STUD = pal(L='#fff6c0', m='#ffd24a', D='#c8861e')
GOLDP = pal(o=D, W='#fff6c0', L='#fff2a8', l='#ffe07a', m='#ffd24a', d='#c8861e', k='#8a5f12')
STEEL_EDGE = pal(o='#05060a', W='#ffffff', L='#e6ecf8', l='#c8d0e0', m='#9aa6c0', d='#6a748c', k='#3a4050')
ELITE_RED = pal(o='#05060a', W='#ffffff', L='#ff8a8a', m='#e0202a', d='#8a0f14')
ANVIL = check('anvil', [
    "..ooooooooooooooo",
    "ooWWLLLLLLLLLLLLo",
    ".ooLmmmmmmmmmmmdo",
    "...oommmmmmmmddo.",
    ".....oodmmmddoo..",
    "......odmmmdo....",
    ".....oddmmmddo...",
    "....ommmmmmmmdo..",
    "....ooooooooooo..",
], 17)
BLADE = check('blade', [
    "oo.........",
    "oWoo.......",
    "oLlmoo.....",
    ".olmmmoo...",
    ".ommmmddo..",
    "..odmmmdo..",
    "..oddmddo.o",
    "...oddoooko",
    "....oo.okko",
    ".......oko.",
    "........o..",
], 11)
DIAMOND = check('diamond', ["..o..", ".oWo.", "oLmdo", ".odo.", "..o.."], 5)
GEAR_LINE_END = 44


def _rivet(c, x, y, hi='#fff6c0', mid='#ffd24a', lo='#8a5f12'):
    c.put(x, y, hi); c.put(x + 1, y, mid); c.put(x, y + 1, mid); c.put(x + 1, y + 1, lo)


def t_gear_heroic():
    c = Card()
    base(c, '#ff8a7a', '#a81a22', '#3a1016', inner='#d9a43a', artline='#d9a43a', cost=None)
    costbox(c, '#fff2a8', '#ffd24a', '#c8861e')
    for y in range(10, 70, 10):                                   # gold rivets down the sides, two along the top
        _rivet(c, 0, y); _rivet(c, 54, y)
    for x in (12, 42):
        _rivet(c, x, 0)
    c.blit(FLAME_ICON, FIRE, -6, -9, flip=True)                  # the forge's flames on the top corners, embers
    c.blit(FLAME_ICON, FIRE, 51, -9)
    for x, y, k in ((4, -11, '#ffd24a'), (50, -12, '#f68a2c'), (8, -7, '#f68a2c'), (46, -8, '#ffd24a'), (-3, -12, '#e0402a'), (57, -10, '#e0402a')):
        c.put(x, y, k)
    c.blit(ANVIL, GOLDP, 19, -9)                                  # the anvil, a ruby set in its side
    c.rect(27, -7, 29, -6, '#e0302a'); c.put(27, -7, '#ffb0b0'); c.put(29, -6, '#8a1010')
    studs(c, GOLD_STUD, pts=((-1, 76), (54, 76)))
    tag(c, 'HEROIC', D, '#c8283a', STAR5, pal(y='#ff6a7a', W='#fff1c8'))
    return c


def t_gear_elite():
    c = Card()
    base(c, '#e6ecf8', '#6a748c', '#0e1016', outer='#05060a', inner='#05060a', bar='#05060a', artline='#c8d0e0',
         cost=('#ff8a8a', '#e0202a', '#8a0f14'))
    c.rect(4, 9, GEAR_LINE_END, 9, '#e0202a')
    for flip, x in ((False, -7), (True, 52)):                     # steel blades out of the four corners
        c.blit(BLADE, STEEL_EDGE, x, -7, flip=flip)
        c.blit(BLADE[::-1], STEEL_EDGE, x, 74, flip=flip)
    for y in (20, 38, 56):                                        # red diamonds down the sides
        c.blit(DIAMOND, ELITE_RED, -3, y); c.blit(DIAMOND, ELITE_RED, 54, y)
    c.blit(BIG7, pal(o='#05060a', W='#ffffff', L='#e6ecf8', m='#9aa6c0', d='#6a748c'), 24, -5)   # the red diamond set in steel
    c.blit(DIAMOND, ELITE_RED, 25, -4)
    tag(c, 'ELITE', '#05060a', '#c8d0e0', STAR5, pal(y='#c8d0e0', W='#ffffff'))
    return c


def t_gear_legendary():
    c = Card()
    base(c, '#fff2a8', '#c8861e', '#3a2408', cost=('#ff8a6a', '#e0402a', '#a82418'), artline='#ffd24a')
    c.ring(0, '#ffd24a', 4, 55, 51, 73)
    c.rect(4, 9, GEAR_LINE_END, 9, '#ffd24a')
    wp = pal(w='#8a5f12', W='#fff6c0', s='#ffd24a')
    c.blit(WING, wp, 56, -2); c.blit(WING, wp, -8, -2, flip=True)
    c.blit(CROWN, CROWN_PAL, 18, -7)
    studs(c, GOLD_STUD)
    x0, x1 = tag(c, 'LEGENDARY', D, '#ffd24a', None, None)       # the plate bare, then a red and a blue stone at its ends
    c.blit(GEM5, gem('#ffc0b0', '#e0402a', '#8a1810', o='#c8861e'), x0 + 2, 74)
    c.blit(GEM5, gem('#c0dcff', '#3f8cff', '#1a3a8a', o='#c8861e'), x1 - 6, 74)
    return c


def laurel(c, side, kmax=90, leaf=('#fff2a8', '#ffd24a', '#c8861e'), stem='#8a5f12'):
    """A gold laurel branch from a top corner over to the middle of the top (side -1 the left, 1 the right), `kmax` steps
    along (90: to the middle). Drawn for the Heroic pickaxe frame and saved for another rarity (the owner, 2026-12-26)."""
    pts = {}
    cx0, cy0, R = 27.5, 30, 41
    for k in range(kmax):
        a = math.radians(200 + k * 0.78) if side < 0 else math.radians(340 - k * 0.78)
        x, y = cx0 + R * math.cos(a), cy0 + R * math.sin(a) * .95
        if y > 6:
            continue
        pts[(round(x), round(y))] = 's'
        if k % 7 == 3:                                            # a leaf each side of the stem, pointing along it
            for sgn in (1, -1):
                nx, ny = math.cos(a), math.sin(a)
                tx, ty = -math.sin(a) * side, math.cos(a) * side
                for j in range(1, 4):
                    pts[(round(x + sgn * nx * 1.2 * j + tx * j * .8), round(y + sgn * ny * 1.2 * j + ty * j * .8))] = 'L' if j == 1 else 'm'
    for (x, y), k in pts.items():
        c.put(x, y, stem if k == 's' else leaf[0] if k == 'L' else leaf[1])
    for (x, y) in list(pts):
        for ax, ay in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + ax, y + ay)
            if q not in pts and not (0 <= q[0] <= 55 and 0 <= q[1] <= 77):
                c.put(q[0], q[1], D)


TIERS = [('junk', t_junk), ('basic', t_basic), ('worn', t_worn), ('common', t_common),
         ('uncommon', t_superior), ('rare', t_rare), ('superior', t_superior2), ('exotic', t_exotic), ('epic', t_epic), ('heroic', t_heroic), ('elite', t_elite),
         ('legendary', t_legendary), ('mythic', t_mythic), ('ancient', t_ancient), ('divine', t_divine),
         ('celestial', t_celestial), ('transcendent', t_transcendent), ('godly', t_godly),
         ('unique', t_unique), ('secret', t_secret), ('limited', t_limited), ('event', t_event), ('cursed', t_cursed),
         ('corrupted', t_corrupted), ('prismatic', t_prismatic), ('treasure', t_treasure)]


def window(c):
    """Make the picture window fully transparent."""
    for y in range(WIN[1], WIN[3] + 1):
        for x in range(WIN[0], WIN[2] + 1):
            c.clear(x, y)


def frame(name):
    """The finished 72x94 frame for a rarity id."""
    c = (dict(TIERS).get(name) or globals()[f't_{name}'])()
    window(c)
    for grid, p, x, y in c.over:
        c.blit(grid, p, x, y)
    return c.img


def badge_pixels(name):
    """How many pixels of the picture window a frame covers on purpose (a badge over its corner)."""
    c = (dict(TIERS).get(name) or globals()[f't_{name}'])()
    return sum(1 for grid, _, x, y in c.over for gy, row in enumerate(grid) for gx, ch in enumerate(row)
               if ch != '.' and WIN[0] <= x + gx <= WIN[2] and WIN[1] <= y + gy <= WIN[3])


# ------------------------------------------------------------------ card back
def card_back():
    b = Img(56, 78, hx('#2b1b4e'))
    for y in range(78):
        for x in range(56):
            if (x + y) % 8 == 0 or (x - y) % 8 == 0:
                b.p[y][x] = hx('#3d2a6b')
            if (x % 8 == 4 and y % 8 == 0) or (x % 8 == 0 and y % 8 == 4):
                b.p[y][x] = hx('#6a4fb0')
    for inset, cl in ((0, '#120b22'), (1, '#f6c14a'), (2, '#b8782a'), (3, '#120b22')):
        c = hx(cl)
        for x in range(inset, 56 - inset):
            b.p[inset][x] = c
            b.p[77 - inset][x] = c
        for y in range(inset, 78 - inset):
            b.p[y][inset] = c
            b.p[y][55 - inset] = c
    for x, y in ((0, 0), (55, 0), (0, 77), (55, 77)):
        b.p[y][x] = T
    for x, y in ((1, 1), (54, 1), (1, 76), (54, 76)):
        b.p[y][x] = hx('#120b22')
    b.disc(27.5, 38.5, 17, hx('#f6c14a'))
    b.disc(27.5, 38.5, 15.5, hx('#b8782a'))
    b.disc(27.5, 38.5, 14.5, hx('#1c1236'))
    # four element pips around a small star, so the back belongs to no single element
    for (x, y), cl in (((27, 29), '#f68a2c'), ((36, 38), '#4fb8ff'), ((27, 47), '#6abf4b'), ((18, 38), '#d8ecff')):
        b.rect(x, y, x + 1, y + 1, hx(cl))
        for dx, dy in ((-1, 0), (2, 0), (-1, 1), (2, 1), (0, -1), (1, -1), (0, 2), (1, 2)):
            b.put(x + dx, y + dy, hx('#120b22'))
    for dx, dy, cl in ((0, 0, '#fff6c8'), (1, 0, '#fff6c8'), (0, 1, '#fff6c8'), (1, 1, '#fff6c8'),
                       (-1, 0, '#f6c14a'), (2, 0, '#f6c14a'), (-1, 1, '#f6c14a'), (2, 1, '#f6c14a'),
                       (0, -1, '#f6c14a'), (1, -1, '#f6c14a'), (0, 2, '#f6c14a'), (1, 2, '#f6c14a'),
                       (-2, 0, '#b8782a'), (3, 1, '#b8782a'), (0, -2, '#b8782a'), (1, 3, '#b8782a')):
        b.put(27 + dx, 38 + dy, hx(cl))
    for x, y in ((27, 12), (28, 12), (27, 65), (28, 65)):
        sparkle(b, x, y, hx('#f6c14a'), hx('#b8782a'))
    out = Img(CW, CH)
    out.paste(b, OX, OY)
    return out
