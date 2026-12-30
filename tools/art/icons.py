"""Small icons. Everything has a transparent background except the 6x6 element icons,
which carry a dark backing because they sit in the box at the top right of a card frame."""
from px import FIRE, FLAME_ICON, Img, check, hx, pal

O = '#1a1020'


def _icon(grid, p, w, back=None):
    check('icon', grid, w)
    img = Img(w, len(grid), hx(back) if back else (0, 0, 0, 0))
    img.blit(grid, p, 0, 0)
    return img


# ------------------------------------------------- elements, 6x6 with backing
EL_SMALL = {
    'fire': (["..r...", ".rr...", ".rnr.r", "rnynrr", "rnyynr", ".rnnr."],
             pal(r='#e0402a', n='#f68a2c', y='#ffd24a'), '#2a1018'),
    'water': (["..b...", "..bb..", ".bBBb.", "bBWBBb", "bBBBBb", ".bbbb."],
              pal(b='#2f7fd0', B='#6fc3ff', W='#ffffff'), '#0e1c36'),
    # earth: a mountain (a leaf read as a plant)
    'earth': (["..W...", ".WBb..", ".BBbW.", "BBbBBb", "BbbBbb", "bbdbbd"],
              pal(B='#c8905a', b='#8a5a30', d='#5a3820', W='#f4e6c8'), '#24180e'),
    'air': ([".www..", "w...w.", "..w..w", ".w.c.w", ".w...c", "..wcc."],
            pal(w='#ffffff', c='#a8d8ff'), '#1c2c4a'),
    # every element at once (what the Forge makes): a gem cut in four, a quarter each
    'any': (["..rb..", ".rrbb.", "rrrbbb", "gggwww", ".ggww.", "..gw.."],
            pal(r='#f0562c', b='#6fc3ff', g='#7fd85a', w='#ffffff'), '#241d3a'),
}

# ------------------- what a foraged material is (T.materialTypes), 6x6 with backing: its badge on the card
TYPE_SMALL = {
    'stone': (["......", "..LG..", ".LGGd.", "LGGGdd", "GGGddd", ".dddd."],
              pal(L='#e2e6ee', G='#a6acba', d='#6a7080'), '#1c1e26'),
    # a mound of earth, specks of sand in it
    'soil': (["...g..", "..gG..", "...g..", ".BBsB.", "BsbBbB", "bbdbbd"],
             pal(B='#9a6838', b='#6a4424', d='#40280f', s='#d8b880', g='#4ab04a', G='#9ae070'), '#1e140c'),
    # an ingot
    'metal': (["......", "..WYY.", ".WYYyd", "YYYydd", "yyydd.", "......"],
              pal(W='#fff6c8', Y='#ffd24a', y='#d89a20', d='#8a5a10'), '#1e1a2a'),
    # a cut gem
    'gem': (["......", ".WcCC.", "WccCCd", ".cCCd.", "..Cd..", "......"],
            pal(W='#ffffff', c='#9ae6ff', C='#3aa6e8', d='#1e5aa8'), '#16203a'),
    # the end of a log: its rings
    'wood': (["......", "bbbbrr", "BBBrRr", "bbbrRr", "dddbrr", "......"],
             pal(B='#a8743e', b='#7a4f28', d='#4f321a', r='#d8a460', R='#f4d8a0'), '#1e140c'),
    # a leaf on its stem
    'plant': (["...GGG", "..GGvg", ".GGvgg", ".Gvgg.", ".vgg..", "v....."],
              pal(G='#8ae060', g='#3f9a3a', v='#d8ffb8'), '#122212'),
    # a flower of four petals on its stem
    'flower': (["..P...", ".PYP..", "..P.g.", "..g.g.", "...gg.", "...g.."],
               pal(P='#ff8ac8', Y='#ffd24a', g='#4ab04a'), '#2a1424'),
    # an apple, its stalk and leaf
    'fruit': (["...sg.", ".RRsR.", "RWRRRr", "RRRRRr", "RRRrrr", ".rrrr."],
              pal(R='#ec4a34', r='#a82228', W='#ffc0b0', s='#7a4f28', g='#5fbf4a'), '#2a1216'),
    # a paw print
    'animal': (["P.P.P.", "P.P.P.", "......", ".PPP..", "PPPPP.", ".PPP.."],
               pal(P='#f0d4ac'), '#261a12'),
    # a treasure's own badge (every treasure wears it, whatever it is): a gold crown with a ruby, on the
    # teal of the treasure frame's tag
    'treasure': (["W.YY.W", "Y.YY.Y", "YYYYYY", "YrYYyY", "yyyyyy", ".dddd."],
                 pal(W='#fff6c8', Y='#ffd24a', y='#d89a20', d='#8a5a10', r='#e8212e'), '#0f3a38'),
    # a relic's own badge (the Giant's relics, the Swift Boots: js/game/cards.js isRelic), as the treasure has its crown:
    # an old amulet on its cord, a violet stone set in gold
    'relic': ([".c..c.", "..cc..", ".yYYy.", "yYpPYd", "yYPPyd", ".dddd."],
              pal(c='#c89a60', Y='#ffd24a', y='#d89a20', d='#8a5a10', p='#e8c8ff', P='#8a50e0'), '#24183a'),
    # a sparkle
    'magic': (["..p..W", "..W...", "pWWWp.", "..W...", "..p...", "W....."],
              pal(W='#ffffff', p='#c8a0ff'), '#221a3a'),
}

# --------------------------------------------- elements, 12x12, transparent
EL_LARGE = {
    'fire': (["....oo......", "...oro......", "..orro...o..", "..ornro.oro.", ".ornnro.oro.", ".ornnroorno.",
              "ornnynrrnno.", "ornyyynnnro.", "ornyWyynnro.", "ornyWWynro..", ".ornyyyro...", "..oooooo...."],
             pal(o=O, r='#e0402a', n='#f68a2c', y='#ffd24a', W='#fff6c8')),
    'water': ([".....oo.....", "....obbo....", "....obbo....", "...obBBbo...", "..obBBBBbo..", ".obBWBBBBbo.",
               ".obWWBBBBbo.", "obBWBBBBBBbo", "obBBBBBBBdbo", ".obBBBBBddo.", "..obbbbddo..", "...oooooo..."],
              pal(o=O, b='#2f7fd0', B='#6fc3ff', W='#ffffff', d='#1b4f96')),
    'earth': (["....oo......", "...oWWo.....", "..oWWBbo....", "..oWBBbo.oo.", ".oBBBbbooWbo", ".oBBBbbbBBbo",
               "oBBBbbbBBbbo", "oBBbbbBBbbbo", "oBbbdbBbbbdo", "obbbdbbbbddo", "obbddbbbdddo", "oooooooooooo"],
              pal(o=O, B='#c8905a', b='#8a5a30', d='#5a3820', W='#f4e6c8')),
    'any': ([".....oo.....", "....orbo....", "...orrbbo...", "..orRrbBbo..", ".orrRrbBbbo.", "orrrrrbbbbbo",
             "oggggGwwwwwo", ".ogggGwWwwo.", "..oggGwWwo..", "...oggwwo...", "....ogwo....", ".....oo....."],
            pal(o=O, r='#e0402a', R='#ff9a6a', b='#2f7fd0', B='#9fd8ff', g='#2f8a3a', G='#7fd85a', w='#dfe8f6', W='#ffffff')),
}

# ------------------------------------------------------------ 7x7 icons
P_SWORD = pal(o=O, W='#f0f4f8', l='#a8b8c8', n='#c8861e', y='#ffd24a')
P_HEART = pal(o=O, r='#e0402a', W='#ffb0a0', d='#a82418')
P_COIN = pal(o=O, y='#ffd24a', n='#e89a2c', W='#fff6c8')
SEVEN = {
    'dmg': (["....ooo", "...oWlo", "o.oWlo.", "ooWlo..", "oyoo...", "onyo...", ".oo...."], P_SWORD),
    'hp': ([".oo.oo.", "orrorro", "orWrrdo", "orrrrdo", ".orrdo.", "..odo..", "...o..."], P_HEART),
    'coin': (["..ooo..", ".oyyyo.", "oyWyyno", "oyyynno", "oyynnno", ".onnno.", "..ooo.."], P_COIN),
    'remove': (["oo...oo", "oWo.oro", ".ororo.", "..oro..", ".ororo.", "oro.odo", "oo...oo"], P_HEART),          # (a line taken off a bill: js/ui/clothes.js)
    'xp': (["...o...", "..oyo..", "ooyyyoo", "oyWyyno", ".oyyno.", "oyyonno", "ooo.ooo"], P_COIN),
    # a casino chip: red, notched white round its rim
    'chip': (["..ooo..", ".oWrWo.", "orrrrdo", "oWrWrWo", "orrrrdo", ".oWdWo.", "..ooo.."], pal(o=O, r='#d8262e', d='#a01820', W='#ffffff')),
    # a catch at the Lake, over the head of who caught it: a fish, and a treasure's crown
    'fish': ([".......", ".oooo.o", "okbbbot", "obWbbbo", "obddbot", ".oooo.o", "......."],
             pal(o=O, b='#6fc3ff', W='#ffffff', d='#2f7fd0', k='#1a1020', t='#2f7fd0')),
    # a badge of the player's profile: first on the fishing leaderboard
    'cup': (["ooooooo", "oyWyyno", "ooyyyoo", ".oyyno.", "..ono..", ".onnno.", ".ooooo."],
            pal(o=O, y='#ffd24a', n='#e89a2c', W='#fff6c8')),
    # a boost that is a dish (the River's campfire), on its corner at the bottom right of the world: a drumstick
    'food': (["...ooo.", "..ommmo", ".ommWmo", ".ommmmo", "obommo.", "obbo...", ".oo...."],
             pal(o=O, m='#c8743a', W='#f0b070', b='#f4ecd8')),
    'crown': ([".o.o.o.", "oyoyoyo", "oyyyyyo", "oyWryno", "oyyyyno", "ooooooo", "......."],
              pal(o=O, y='#ffd24a', n='#e89a2c', W='#fff6c8', r='#e0402a')),
    'pack': ([".ooooo.", "opppqqo", "oyyyyyo", "opWpqqo", "opppqqo", "opqqqqo", ".ooooo."],
             pal(o=O, p='#8a5ad0', q='#5a3a9a', y='#ffd24a', W='#ffffff')),
    # the player's own XP: the XP star in blue (the golden one is a card's XP)
    'pxp': (["...o...", "..obo..", "oobbboo", "obWbbdo", ".obbdo.", "obboddo", "ooo.ooo"],
            pal(o=O, b='#5fb4ff', d='#2f7fd0', W='#ffffff')),
    # fishing mastery XP: the XP star in green
    'fxp': (["...o...", "..ogo..", "oogggoo", "ogWggdo", ".oggdo.", "oggoddo", "ooo.ooo"],
            pal(o=O, g='#6ad85a', d='#2f9a3a', W='#e8ffd8')),
    # Mining XP: the XP star in copper (the ore's colour)
    'mxp': (["...o...", "..oco..", "ooccc" "oo", "ocWccdo", ".occdo.", "occoddo", "ooo.ooo"],
            pal(o=O, c='#f09a4a', d='#b85a26', W='#fff0d0')),
    # a perfect card, as shown over a player's head in the outpost: the XP star, but white-hot
    'star': (["...o...", "..oWo..", "ooWWWoo", "oWWWWyo", ".oWWyo.", "oWWoyyo", "ooo.ooo"],
             pal(o=O, W='#ffffff', y='#ffd24a')),
    'gear': (["..g.g..", ".ggggg.", "ggsssgg", ".gsosg.", "ggsssgg", ".ggggg.", "..g.g.."],
             pal(o=O, g='#e6e9f0', s='#8a94b0')),
    'kind-creature': ([".o.o.o.", "obobobo", ".o.o.o.", "..ooo..", ".obbbo.", "obbbbbo", ".ooooo."],
                      pal(o=O, b='#e8a86a')),
    'kind-equipment': (["ooooooo", "osssSSo", "osWsSSo", "osssSSo", ".ossSo.", "..oSo..", "...o..."],
                       pal(o=O, s='#c8d0e0', S='#8a94b0', W='#ffffff')),
    'kind-blessing': (["...o...", "..oyo..", ".ooyoo.", "oyyWyyo", ".ooyoo.", "..oyo..", "...o..."],
                      pal(o=O, y='#ffe07a', W='#ffffff')),
    'st-burn': (["...o...", "..oro..", "..orno.", ".ornyo.", "ornyyno", "ornyyno", ".ooooo."],
                pal(o=O, r='#e0402a', n='#f68a2c', y='#ffd24a')),
    'st-weaken': ([".ooooo.", ".oppqo.", ".oppqo.", "ooppqoo", "opppqqo", ".opqqo.", "..ooo.."],
                  pal(o=O, p='#c77dff', q='#7a3fd0')),
    'st-boost': (["..ooo..", ".oyyno.", "oyyynno", "ooyynoo", ".oyyno.", ".oyyno.", ".ooooo."],
                 pal(o=O, y='#ffe07a', n='#e89a2c')),
    'st-stun': ([".o...o.", "oyo.oyo", ".oyoyo.", "..oWo..", ".oyoyo.", "oyo.oyo", ".o...o."],
                pal(o=O, y='#ffd24a', W='#ffffff')),
    'st-taunt': (["..ooo..", ".orrro.", "orwwwro", "orwrwro", "orwwwro", ".orrro.", "..ooo.."],
                 pal(o=O, r='#e0402a', w='#ffffff')),
    'st-shield': (["ooooooo", "obbbBBo", "obWbBBo", "obbbBBo", ".obbBo.", "..oBo..", "...o..."],
                  pal(o=O, b='#6fc3ff', B='#2f7fd0', W='#ffffff')),
    'st-regen': (["..ooo..", "..ogo..", "ooogooo", "ogGgggo", "ooogooo", "..ogo..", "..ooo.."],
                 pal(o=O, g='#5fd85a', G='#d8ffc0')),
}

# An arrow pointing up and to the right, for the element wheel (the page turns it for the other three
# directions). Plain for a pair that does not concern the card, green for "beats", red for "is beaten by".
ARROW = ["..aaaaa", "....aaa", "...aa.a", "..aa..a", ".aa...a", "aa.....", "a......"]
ARROWS = {'arrow': '#8f94b8', 'arrow-strong': '#63c873', 'arrow-weak': '#ff8a80'}

ELDER = (["o...o...o", "yo.oyo.oy", "yyoyyyoyy", "yyyyyyyyy", "yryybyyry", "nnnnnnnnn", "ooooooooo"],
         pal(o=O, y='#ffd24a', n='#c8861e', r='#e0402a', b='#3f8cff'))

# over a player's head when they wave or send a heart (the player menu, js/ui/main.js): a raised hand, and the
# pets' heart (js/ui/pets.js MARKS) with a clear row under it, as tall as the 7x7 icons
WAVE = (["...o.o.o.", "..oWososo", "..osososo", "o.osososo", "osossssSo", ".osssssSo", "..ooooooo"],
        pal(o=O, s='#f4c896', S='#c88a5a', W='#fff0d8'))
FAVICON = (["..oooooooooooo..", ".oyyyyyyyyyyyyo.", "oyppppppppppppyo", "oypqqqqqqqqqqpyo", "oypqqqqrrqqqqpyo",
            "oypqqqrnnrqqqpyo", "oypqqrnyynrqqpyo", "oypqbqnyynqgqpyo", "oypbBbqnnqgGgpyo", "oypqbqqwwqqgqpyo",
            "oypqqqwWWwqqqpyo", "oypqqqqwwqqqqpyo", "oypqqqqqqqqqqpyo", "oyppppppppppppyo", ".oyyyyyyyyyyyyo.",
            "..oooooooooooo.."],
           pal(o=O, y='#f6c14a', p='#3d2a6b', q='#2b1b4e', r='#e0402a', n='#f68a2c', b='#2f7fd0', B='#6fc3ff',
               g='#2f8a3a', G='#7fd85a', w='#cfe6ff', W='#ffffff'))


def _swirl_large():
    """The 12x12 air symbol: a whirl of wind, drawn as a spiral and then outlined."""
    import math
    from sprite import Sprite
    sp = Sprite(12, 12, 0, 0, 1)
    prev = None
    for i in range(0, 60):
        t = i / 59
        a = 2.2 + t * 3.3 * math.pi
        r = .6 + 4.3 * t
        x, y = 6 + r * math.cos(a), 6 + r * math.sin(a)
        if prev:
            sp.line(prev[0], prev[1], x, y, '#ffffff' if t < .8 else '#a8d8ff')
        prev = (x, y)
    sp.outline(O)
    return sp.img


# ------------------------------------------------- marks over the training ring
# What floats over a place in the outpost in place of words: over the Farm two swords meeting while it
# runs and a row of z's while it is stopped, over the signpost an exclamation mark when an expedition is back. Each is a strip of frames side by side (MARKS says how many and how wide;
# js/ui/world.js shows one frame at a time).
MARKS = {'mark-fight': (17, 16, 4), 'mark-sleep': (20, 15, 4), 'mark-alert': (9, 16, 4), 'mark-new': (15, 15, 4)}        # name: frame width, height, frames


def _strip(frames, w, h):
    img = Img(w * len(frames), h)
    for i, layers in enumerate(frames):
        for sp in layers:                          # a frame is one or more drawings, the later over the earlier
            for y in range(h):
                for x in range(w):
                    c = sp.img.get(x, y)
                    if c[3]:
                        img.put(i * w + x, y, c)
    return img


def _fight():
    """Two crossed swords that knock together: a spark flies where they meet, and they spring apart a little."""
    from sprite import Sprite
    w, h, n = MARKS['mark-fight']

    def sword(flip, dx):
        """One sword from a lower corner to the far upper one, outlined. `dx` moves it sideways."""
        sp = Sprite(w, h, 0, 0, 1)
        at = lambda i, ox=0, oy=0: ((w - 1 - (3 + i + ox) if flip else 3 + i + ox) + dx, 14 - i + oy)
        sp.dot(*at(0), '#ffd24a')                                   # pommel
        for i in (1, 2):
            sp.dot(*at(i), '#a86a1e')                               # grip
        for k in (-2, -1, 0, 1, 2):
            sp.dot(*at(3, k, k), '#ffd24a' if abs(k) < 2 else '#e89a2c')   # guard, across the blade
        for i in range(4, 11):
            sp.dot(*at(i), '#f4f8fc')                               # blade
            sp.dot(*at(i, 1, 0), '#a8b8c8')                         # its shaded edge
        sp.dot(*at(11), '#f4f8fc')                                  # tip
        sp.outline(O)
        return sp

    def spark(dots):
        sp = Sprite(w, h, 0, 0, 1)
        for (x, y, c) in dots:
            sp.dot(x, y, c)
        return sp
    Y, W, N = '#ffd24a', '#fffbe0', '#e89a2c'
    big = [(8, 7, W), (8, 6, W), (8, 5, Y), (8, 4, Y), (8, 8, W), (7, 7, W), (9, 7, W), (6, 7, Y), (10, 7, Y), (5, 7, Y), (11, 7, Y),
           (6, 5, Y), (10, 5, Y), (5, 4, N), (11, 4, N), (8, 2, N), (8, 9, Y)]
    small = [(8, 7, W), (8, 6, Y), (7, 7, Y), (9, 7, Y), (8, 8, Y), (5, 3, N), (11, 3, N), (8, 3, N)]
    return _strip([
        [sword(True, 0), sword(False, 0)],
        [sword(True, 0), sword(False, 0), spark(big)],
        [sword(True, 1), sword(False, -1), spark(small)],
        [sword(True, 1), sword(False, -1)],
    ], w, h)


def _alert():
    """A golden exclamation mark that hops: something is waiting here (an expedition is back)."""
    from sprite import Sprite
    w, h, n = MARKS['mark-alert']
    Y, W, N = '#ffd24a', '#fff6c8', '#e89a2c'

    def frame(up, squash=0):
        sp = Sprite(w, h, 0, 0, 1)
        top = 4 - up + squash
        for y in range(top, 11 - up):                    # the stroke: three wide, a light left edge, a shaded right one
            for x, c in ((3, W), (4, Y), (5, N)):
                sp.dot(x, y, c)
        for x in (2, 6):                                 # wider at the top
            for y in range(top, top + 3):
                sp.dot(x, y, W if x == 2 else N)
        for y in (12 - up, 13 - up):                     # the dot
            for x, c in ((3, W), (4, Y), (5, N)):
                sp.dot(x, y, c)
        sp.outline(O)
        return sp
    return _strip([[frame(0, 1)], [frame(1)], [frame(3)], [frame(1)]], w, h)



def _new():
    """A golden sparkle that twinkles: a fat four-pointed star whose points thin out, glints on the
    diagonals at its brightest. Over a place never opened yet."""
    from sprite import Sprite
    w, h, n = MARKS['mark-new']
    Y, W, N = '#ffd24a', '#fff6c8', '#e89a2c'
    cx, cy = w // 2, h // 2

    def frame(arm, glint):
        sp = Sprite(w, h, 0, 0, 1)
        for d in range(0, arm + 1):                      # the points: three wide near the middle, one at the tip
            half = 1 if d <= arm // 3 else 0
            for t in range(-half, half + 1):
                for dx, dy in ((d, t), (-d, t), (t, d), (t, -d)):
                    sp.dot(cx + dx, cy + dy, W if d <= 1 and t == 0 else (N if d == arm else Y))
        sp.dot(cx, cy, W)
        if glint:                                        # little glints between the points
            for gx, gy in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
                sp.dot(cx + gx * glint, cy + gy * glint, W)
        sp.outline(O)
        return sp
    return _strip([[frame(3, 0)], [frame(5, 0)], [frame(6, 3)], [frame(5, 0)]], w, h)


def _sleep():
    """z, then z Z, then z Z Z rising to the right, then the first one gone: someone is asleep."""
    from sprite import Sprite
    w, h, n = MARKS['mark-sleep']

    def zed(x, y, size, c):
        sp = Sprite(w, h, 0, 0, 1)
        for i in range(size):
            sp.dot(x + i, y, c)
            sp.dot(x + i, y + size - 1, c)
        for i in range(1, size - 1):
            sp.dot(x + size - 1 - i, y + i, c)
        sp.outline(O)
        return sp
    a, b, c = (1, 10, 4, '#9fd4ff'), (7, 5, 5, '#cfe6ff'), (13, 1, 6, '#ffffff')
    return _strip([[zed(*a)], [zed(*a), zed(*b)], [zed(*a), zed(*b), zed(*c)], [zed(*b), zed(*c)]], w, h)


# ------------------------------------- editions, 9x12: the rosette an event's cards wear over their picture
# One per edition (`edition` of a card in js/data/cards.js), named by it: 'First Winter' -> edition-first-winter.
EDITIONS = {
    'first-winter': ([
        # a round medal, 9 by 9, the same mirrored left to right and top to bottom, and its two ribbons
        "..ooooo..",
        ".oLLWLLo.",
        "oLWLWLWLo",
        "oLLWWWLLo",
        "oWWWWWWWo",
        "oLLWWWLLo",
        "oLWLWLWLo",
        ".oLLWLLo.",
        "..ooooo..",
        "..oRoRo..",
        "..oRoRo..",
        "..oRoRo..",
        "..o.o.o..",
    ], pal(o=O, L='#7cc8f4', W='#ffffff', R='#e8212e')),
}


# ---------------------------------------- the winter event: its currency, the things its shop sells, gifts
EVENT_ICONS = {
    # a snowflake: the event's currency
    'flake': ([".o.o.o.", "oWoWoWo", ".oWWWo.", "oWWLWWo", ".oWWWo.", "oWoWoWo", ".o.o.o."], pal(o='#2f6fa8', W='#ffffff', L='#9fd8ff')),
    # Hot Cocoa: a mug with steam
    'cocoa': (["..w.w..", ".w.w...", "ooooo..", "omccoo.", "obbbo.o", "obbboo.", ".ooo..."], pal(o=O, w='#e6ecf8', m='#fff4e0', c='#8a5a3a', b='#d8262e')),
    # Fury: a red fist of flame, more damage
    'fury': (["..o.o..", ".oro.o.", ".orroro", "orynrro", "orynnro", ".oyyno.", "..ooo.."], pal(o=O, r='#e0402a', n='#f68a2c', y='#ffd24a')),
    # Lucky Charm: a four-leaf clover, more coins
    # a heart: the first gift of a day between two players gives both one (a trade: js/ui/livetrade.js)
    'heart': ([".oo.oo.", "oWRoRro", "oRRRRro", "oRRRRro", ".oRRro.", "..oro..", "...o..."], pal(o=O, R='#e0384a', r='#a81e30', W='#ffb0b8')),
    'luck': ([".oo.oo.", "oggogGo", "ogggggo", ".ogWgo.", "oGgggGo", "oGGoGgo", ".oo.oo."], pal(o=O, g='#4ac05a', G='#2f8a3a', W='#c8ffb0')),
    # Study Lamp: a lamp lit, more XP
    'study': (["..ooo..", ".oyyyo.", "oyWWyyo", ".oyyyo.", "..ogo..", "..ogo..", ".ooooo."], pal(o=O, y='#ffd24a', W='#fff6c8', g='#8a94b0')),
    # a Forge Charm: an amber pendant on its cord, a better chance at an upgrade (not the event's: Forest loot)
    'charm': (["..ooo..", ".o...o.", "..ooo..", ".oyWyo.", "oyWyyno", ".onnno.", "..ooo.."], pal(o=O, y='#ffb43a', W='#fff4c0', n='#c8621e')),
    # an anvil, its horn to the left: things made at the Forge (a profile's "crafted")
    'anvil': (["ooooooooo", "oLLLLLLLo", ".ooSSSSDo", "...ooSDo.", "....oSo..", "...oSSDo.", "..ooooooo"], pal(o=O, L='#e4e8f2', S='#9aa3bc', D='#5e667e')),
    # two arrows going by each other: a trade with another player (the player menu, js/ui/main.js)
    'trade': (["....Y...", "YYYYYY..", "yyyyyy..", "....y...", "...B....", "..BBBBBB", "..bbbbbb", "...b...."],
              pal(Y='#ffe07a', y='#e0a830', B='#9fd8ff', b='#3f8cff')),
    # two people: who is online (js/ui/online.js)
    'people': (["..ooo...ooo..", ".oWWWo.oBBBo.", ".oWWWo.oBBBo.", "..ooo...ooo..", ".ooooo.ooooo.", "oWWWWWoBBBBBo", "oWWWWWoBBBBBo", "ooooooooooooo"], pal(o=O, W='#f2e7c9', B='#7fb4ff')),
    # a bell: the notices still running (js/ui/inbox.js)
    'bell': (["...o...", "..oyo..", ".oyYyo.", ".oyYyo.", "oyyyyyo", "ooooooo", "...o..."], pal(o=O, y='#ffd24a', Y='#fff1a0')),
    # a note with a mark: a message to the game's owner (js/ui/feedback.js, under the bell)
    # a white row above the mark, between the mark and its dot, and under the dot: the mark never touches the edge.
    # The note is wider than tall (11x8, its tail under it): 11x9, shown 3x (27px high) in .msg-btn so every pixel stays square
    'feedback': ([".ooooooooo.", "oWWWWWWWWWo", "oWWWWrWWWWo", "oWWWWrWWWWo", "oWWWWWWWWWo", "oWWWWrWWWWo", "oWWWWWWWWWo", ".oWooooooo.", ".oo........"], pal(o=O, W='#dfe8ff', r='#e0402a')),
    # a scroll, rolled at both ends, two lines written on it: the owner's rules for Claude (the stats page's Rules heading, admin/parts.js)
    'rules': ([".oooooo.", "oWPPPPdo", ".oddddo.", ".oPPPPo.", ".okkkko.", ".oPPPPo.", ".okkkPo.", ".oPPPPo.", "oWPPPPdo", ".oooooo."],
              pal(o=O, P='#f4e8c8', W='#fffaf0', d='#c8a878', k='#7a5032')),
    # the Lake's baits: a tin of worms, a tin of sweetcorn, a shrimp, a golden spoon lure with its hook, a silver minnow
    'bait-worms': ([".p..p..", "pp.pp.p", "op.p.po", "ossssso", "osSSSso", "osSSSso", "ooooooo"], pal(o=O, p='#e88aa0', s='#8a95ab', S='#c0c8d8')),
    'bait-corn': (["..YyY..", ".YyYyY.", "oyYyYyo", "ossssso", "ogGgGgo", "osSSSso", "ooooooo"], pal(o=O, y='#f6c62a', Y='#ffe68a', s='#8a95ab', S='#c0c8d8', g='#3a9a3a', G='#ffe68a')),
    'bait-shrimp': (["....aa.", "..oooa.", ".orrro.", "orrRro.", "orRro..", ".oro...", "rr.r..."], pal(o=O, a='#ffb08a', r='#f07a4a', R='#ffd0b0')),
    'bait-lure': (["...o...", "..ogo..", ".ogGgo.", ".ogGgo.", "..ogo..", "...s.s.", "...sss."], pal(o=O, g='#e0a820', G='#fff1a0', s='#8a95ab')),
    # Silver Minnow: a live little fish, silver, its eye dark: bigger catches (heavier fish)
    'bait-minnow': ([".......", "..ooo.o", ".oSSsoo", "obSssso", ".osssoo", "..ooo.o", "......."], pal(o=O, S='#eef4ff', s='#a8b4c8', b='#1d1a2a')),
    # a fishing rod bent by a bite, its line and a red float: fishing at the Lake
    'rod': (["......o", ".....ow", "....ow.", "...ow..", "..bw..w", ".bb...r", "bb....r"], pal(o=O, w='#c8a46a', b='#6a4428', r='#e0402a')),
    # the snowball a player throws, and where it hit
    'snowball': ([".oo.", "oWLo", "oLLo", ".oo."], pal(o='#6a86a8', W='#ffffff', L='#dbe8f6')),
    # the Gift Compass's arrow on the ground (js/ui/gifts.js): one straight (to the right), one slanting (up and
    # right); turned by quarter turns only, so its pixels stay square, it points eight ways
    'compass-arrow': (["...o.....", "...oLo...", "ooooLYo..", "oLLLLYYo.", "oYYYYYYYo", "oDDDDDYo.", "ooooDDo..", "...oDo...", "...o....."],
                      pal(o='#1a1020', L='#fff1a0', Y='#ffd24a', D='#c8901a')),
    'compass-arrow-d': (["..ooooooo", "..oLLLLYo", "...ooLYYo", "...oLYYDo", "..oLYDoDo", ".oLYDo.oo", "oLYDo....", "oYDo.....", "ooo......"],
                        pal(o='#1a1020', L='#fff1a0', Y='#ffd24a', D='#c8901a')),
    'splat': (["..W..L...", "L.WWLW..W", ".WWWWWW..", "W.WLWWLW.", "..L..W..L"], pal(W='#ffffff', L='#cfe0f2')),
    # the River's (river_gear.py): Golden Roe, three golden eggs, the best bait
    'bait-roe': ([".oo.oo.", "oWyoWyo", "oynoyno", ".ooWyo.", "..oyno.", "...oo..", "......."],
                 pal(o=O, W='#fff1a0', y='#ffb42a', n='#c8701a')),
    # a Map Piece: a torn quarter of parchment, a red path on it
    'map-piece': (["oooooo.", "oPPPPPo", "oPrPPo.", "oPPrPPo", "oPPPrdo", "oPdPPo.", "oo.oo.."],
                  pal(o=O, P='#e8d4a0', d='#b8965a', r='#c8342a')),
    # the Treasure Map: the whole sheet, a river winding across it and a red X
    'treasure-map': (["ooooooo", "obPPPdo", "oPbbPPo", "oPPrPro", "odPPRPo", "oPPrPro", "ooooooo"],
                     pal(o=O, P='#f4e4b8', d='#b8965a', b='#3a7ac8', r='#e8212e', R='#a81a22')),
    # a part for the Leaping Salmon Rod: a little silver reel, its crank knob at the top right
    'rodpart': (["..ooo.o", ".oWssok", "oWsDsSo", "osDhDSo", "osSDSSo", ".oSSSo.", "..ooo.."],
                pal(o=O, W='#ffffff', s='#c0c8d8', S='#8a95ab', D='#5a637a', h='#f4eee0', k='#8a5a3a')),
    # a dish cooked at the campfire: a steaming wooden bowl of stew
    'dish': (["..w.w..", ".w.w...", "ooooooo", "oCcCcCo", "obBbbdo", ".obbdo.", "..ooo.."],
             pal(o=O, w='#e6ecf8', C='#f4ead0', c='#e0a060', b='#a86a3a', B='#d8975e', d='#6a3e1e')),
    # an otter's head: a round face, small dark ears, a pale muzzle, a dark nose
    'otter': ([".ooooo.", "oebbbeo", "obkbkbo", "obBnBbo", "oBBBBBo", ".oBBBo.", "..ooo.."],
              pal(o=O, b='#8a5a3a', B='#e8d0a8', k='#1a1020', n='#1a1020', e='#5a3820')),
    # a woven fish basket (a creel), its handle up, a fish's tail poking out
    'basket': (["..ooo..", ".o..oto", "ooooooo", "obBbBbo", "oBbBbBo", "obBbBbo", ".ooooo."],
               pal(o=O, b='#a8743e', B='#d8a460', t='#6fc3ff')),
    # a message in a bottle: green glass, a cork, a rolled note inside
    'bottle': (["..ooo..", "..oco..", "..ogo..", ".oWggo.", "oWPPPgo", "oggggdo", ".ooooo."],
               pal(o=O, c='#e0a060', g='#5aa88a', W='#c8f4e0', P='#f4e8c8', d='#2f6a5a')),
    # a beaver's head: dark brown, small dark ears, a tan muzzle, its big front tooth
    'beaver': ([".ooooo.", "otbbbto", "obkbkbo", "obbnbbo", "oBBBBBo", ".oBTBo.", "..oTo.."],
               pal(o=O, b='#6a4024', B='#a87850', k='#1a1020', n='#1a1020', T='#ffd88a', t='#3a2414')),
    # a little spade: a T grip, its wooden shaft, a steel blade
    'spade': (["....ooo", "....owo", "...owo.", ".oowo..", "oWsSo..", "osSo...", "ooo...."],
              pal(o=O, w='#b07a48', W='#ffffff', s='#c0c8d8', S='#8a95ab')),
}
# gifts lying about the world, 10x10: the box's colour and its ribbon's
GIFT_LOOKS = (('#d8262e', '#ffd24a'), ('#2f8f4a', '#ffffff'), ('#2f6fc8', '#ffd24a'), ('#8a4fc0', '#ffffff'))


def _gift(c, ribbon):
    from world import rect as _rect, paint as _paint, outline as _outline
    from px import blend, col
    im = Img(10, 10)
    lit, dark = blend(col(c), col('#ffffff'), .35), blend(col(c), col('#141a2c'), .35)
    _paint(im, _rect(1, 4, 8, 9), c)
    _paint(im, _rect(8, 5, 8, 9), dark)
    _paint(im, _rect(0, 3, 9, 4), lit)
    _paint(im, _rect(4, 3, 5, 9), ribbon)
    _paint(im, {(2, 1), (3, 2), (6, 2), (7, 1), (3, 1), (6, 1)}, ribbon)
    return _outline(im)


# ------------------- a family's crest (js/data/families.js), a badge of the player's profile: every one of the
# family found in the Library's Index (js/game/book.js). The badge's plate is the family's colour (js/game/sheet.js).
P_CREST = pal(o=O, W='#ffffff', l='#c8d0e0', d='#7a8296', y='#ffd24a', n='#e89a2c')
CRESTS = {
    # Hunters: three claw marks
    'hunters': (["o..o..o", "Wo.Wo.W", "lWolWol", "olWolWo", ".olWolW", "..ol.ol", "...o..o"], P_CREST),
    # Wings: a bird in flight
    'wings': (["o.....o", "Wo...oW", "lWo.oWl", "olWoWlo", ".olWlo.", "..oWo..", "...o..."], P_CREST),
    # Sea: a trident
    'sea': ([".o.o.o.", "oWoWoWo", "oWoWoWo", "oWWWWlo", ".ooWoo.", "..oWo..", "..ooo.."], P_CREST),
    # Shells: a scallop
    'shells': (["..ooo..", ".oWdWo.", "oWdWdWo", "oWdWdWo", ".oWdWo.", ".olllo.", "..ooo.."], P_CREST),
    # Bugs: a beetle
    'bugs': (["o.....o", ".o.o.o.", ".oWoWo.", "oWlolWo", "oWlolWo", ".oldlo.", "..ooo.."], P_CREST),
    # Scales: a reptile's eye, its slit
    'scales': (["..ooo..", ".oyyyo.", "oyWoyyo", "oyyoyyo", "oyyoyno", ".onnno.", "..ooo.."], P_CREST),
    # Beasts: a bull's head, horns up
    'beasts': (["o.....o", "Wo...oW", "oWoooWo", ".oWWlo.", ".olWlo.", ".oddlo.", "..ooo.."], P_CREST),
}


def _lend():
    """A helper lent to friends (js/ui/lend.js): the creatures' paw and the gifts' heart side by side, 13x7."""
    paw, paw_p = SEVEN['kind-creature']
    heart, heart_p = EVENT_ICONS['heart']
    img = Img(13, 7)
    img.blit(paw, paw_p, 0, 0)
    img.blit(heart, heart_p, 6, 0)
    return img


def build():
    """{file name without .png: Img}"""
    out = {}
    for name, (grid, p) in EVENT_ICONS.items():
        out[name] = _icon(grid, p, len(grid[0]))
    for i, (c, ribbon) in enumerate(GIFT_LOOKS):
        out[f'gift-{i}'] = _gift(c, ribbon)
    for name, (grid, p) in EDITIONS.items():
        out[f'edition-{name}'] = _icon(grid, p, 9)
    for name, (grid, p, back) in EL_SMALL.items():
        out[f'el-{name}'] = _icon(grid, p, 6, back)
    for name, (grid, p, back) in TYPE_SMALL.items():
        out[f'type-{name}'] = _icon(grid, p, 6, back)
    for name, (grid, p) in EL_LARGE.items():
        out[f'el-{name}-lg'] = _icon(grid, p, 12)
    out['el-air-lg'] = _swirl_large()
    for name, (grid, p) in SEVEN.items():
        out[name] = _icon(grid, p, 7)
    for name, colour in ARROWS.items():
        out[name] = _icon(ARROW, pal(a=colour), 7)
    out['elder'] = _icon(ELDER[0], ELDER[1], 9)
    for name, (grid, p) in CRESTS.items():
        out[f'crest-{name}'] = _icon(grid, p, 7)
    out['wave'] = _icon(WAVE[0], WAVE[1], 9)
    out['favicon'] = _icon(FAVICON[0], FAVICON[1], 16)
    out['mark-fight'] = _fight()
    out['mark-sleep'] = _sleep()
    out['mark-alert'] = _alert()
    out['mark-new'] = _new()
    out['lend'] = _lend()
    return out
