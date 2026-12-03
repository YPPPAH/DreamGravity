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
    'earth': (["...gg.", "..gGGg", ".gGGGg", ".gGGg.", "gggg..", "g....."],
              pal(g='#2f8a3a', G='#7fd85a'), '#12241a'),
    'air': ([".www..", "w...w.", "..w..w", ".w.c.w", ".w...c", "..wcc."],
            pal(w='#ffffff', c='#a8d8ff'), '#1c2c4a'),
}

# --------------------------------------------- elements, 12x12, transparent
EL_LARGE = {
    'fire': (["....oo......", "...oro......", "..orro...o..", "..ornro.oro.", ".ornnro.oro.", ".ornnroorno.",
              "ornnynrrnno.", "ornyyynnnro.", "ornyWyynnro.", "ornyWWynro..", ".ornyyyro...", "..oooooo...."],
             pal(o=O, r='#e0402a', n='#f68a2c', y='#ffd24a', W='#fff6c8')),
    'water': ([".....oo.....", "....obbo....", "....obbo....", "...obBBbo...", "..obBBBBbo..", ".obBWBBBBbo.",
               ".obWWBBBBbo.", "obBWBBBBBBbo", "obBBBBBBBdbo", ".obBBBBBddo.", "..obbbbddo..", "...oooooo..."],
              pal(o=O, b='#2f7fd0', B='#6fc3ff', W='#ffffff', d='#1b4f96')),
    'earth': ([".......oooo.", ".....ooGGGGo", "....oGGGGGgo", "...oGGGgGGgo", "..oGGGgGGgo.", "..oGGgGGGgo.",
               ".oGGgGGGgo..", ".oGgGGGgo...", ".ogGGggo....", "oogggoo.....", "obo.........", "oo.........."],
              pal(o=O, G='#7fd85a', g='#2f8a3a', b='#8f5d36')),
}

# ------------------------------------------------------------ 7x7 icons
P_SWORD = pal(o=O, W='#f0f4f8', l='#a8b8c8', n='#c8861e', y='#ffd24a')
P_HEART = pal(o=O, r='#e0402a', W='#ffb0a0', d='#a82418')
P_COIN = pal(o=O, y='#ffd24a', n='#e89a2c', W='#fff6c8')
SEVEN = {
    'dmg': (["....ooo", "...oWlo", "o.oWlo.", "ooWlo..", "oyoo...", "onyo...", ".oo...."], P_SWORD),
    'hp': ([".oo.oo.", "orrorro", "orWrrdo", "orrrrdo", ".orrdo.", "..odo..", "...o..."], P_HEART),
    'coin': (["..ooo..", ".oyyyo.", "oyWyyno", "oyyynno", "oyynnno", ".onnno.", "..ooo.."], P_COIN),
    'xp': (["...o...", "..oyo..", "ooyyyoo", "oyWyyno", ".oyyno.", "oyyonno", "ooo.ooo"], P_COIN),
    'pack': ([".ooooo.", "opppqqo", "oyyyyyo", "opWpqqo", "opppqqo", "opqqqqo", ".ooooo."],
             pal(o=O, p='#8a5ad0', q='#5a3a9a', y='#ffd24a', W='#ffffff')),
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


def build():
    """{file name without .png: Img}"""
    out = {}
    for name, (grid, p, back) in EL_SMALL.items():
        out[f'el-{name}'] = _icon(grid, p, 6, back)
    for name, (grid, p) in EL_LARGE.items():
        out[f'el-{name}-lg'] = _icon(grid, p, 12)
    out['el-air-lg'] = _swirl_large()
    for name, (grid, p) in SEVEN.items():
        out[name] = _icon(grid, p, 7)
    for name, colour in ARROWS.items():
        out[name] = _icon(ARROW, pal(a=colour), 7)
    out['elder'] = _icon(ELDER[0], ELDER[1], 9)
    out['favicon'] = _icon(FAVICON[0], FAVICON[1], 16)
    return out
