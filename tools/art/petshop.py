"""The inside of the Plaza's pet shop: a room the player walks around in, read like the clothes shop.

One room seen from above and a little from the front: a back wall of cream paper with paw prints, a floor of
warm planks and the door in the wall nearest to us. Two rows of pens either side of the runner, a baby pet in
each (the twelve sold); behind a gold fence by the door, the three that are earned, never sold. On the back
wall the collar tags on their hooks; by it the keeper at her counter. On the right a long table with four
bowls, where pet food is mixed; by the door the sacks of pet food. A pet that follows the player leaves its
pen empty (js/ui/petshop.js puts the pen-none picture up). No menu: one walks up to a thing.

The pets are drawn from tools/art/pets.json, the same rows of letters the game draws them from: build() also
writes js/data/pets.js from it (the pets' drawings, for js/ui/pets.js). build() draws the pictures into
assets/petshop/, writes js/data/petshop.js and a picture of the whole room into build/sheets/.
"""
import json
import os
import sys

from px import Img, blend, lcg, text
from world import CELL, GOLD, GOLD_D, GOLD_L, WOOD, WOOD_D, WOOD_L, cast, crop, ell, fit, outline, paint, rect, shade, strip
from library import door, plant
import casinoroom as R
import herodata

HERE = os.path.dirname(os.path.abspath(__file__))
PETS = json.load(open(os.path.join(HERE, 'pets.json'), encoding='utf-8'))
PET = {p['id']: p for p in PETS}

W, H = 352, 400
MID = W // 2
ROOM = (24, 24, 327, 383)
WALL = 6
BACK_TOP, BACK_FOOT = 28, 72
CORE = (ROOM[0], ROOM[1], ROOM[2] + 1, ROOM[3] + 1)
FLOOR = (36, 78, 316, 375)
DOOR = (MID - 11, MID + 10)
SPAWN = (MID, ROOM[3] - 23)
DARK = '#15121c'

PEN = (42, 36)                          # a pen's picture
PEN_ROWS = (150, 206, 262)              # where the feet of each row of pens are
PEN_COLS = (60, 102, 144, 208, 250, 292)
#          which pet is in which pen, row by row, left to right (None: something else stands there)
PENS = (
    ('puppy', 'kitten', 'bunny', 'hamster', 'parrot', 'chick'),
    ('fox', 'turtle', 'frog', 'hedgehog', 'piglet', 'penguin'),
    ('dragon', 'slime', 'phoenix', None, None, None),
)
TAGS = ('coin', 'xp', 'rare', 'auto', 'sell', 'forage', 'dmg', 'hp')         # (js/data/tuning/pets.js tags)
TAG = (16, 22)
TAG_X0, TAG_GAP, TAG_Y = 38, 24, 33     # the first hook, how far apart, the hooks' row
# the word painted on the board under each tag, so it is read without taking it down
TAG_WORDS = {'coin': 'COINS', 'xp': 'XP', 'rare': 'RARE', 'auto': 'AUTO', 'sell': 'SELL', 'forage': 'FINDS', 'dmg': 'DMG', 'hp': 'HP'}
RECIPES = ('kibble', 'berry_mash', 'apple_crunch', 'honey_treat')            # (js/data/tuning/pets.js food)
BOWL = (16, 11)
TABLE_AT, BOWL_GAP = (198, 236), 26     # the mixing table's top left, and how far apart its bowls are
KEEPER = dict(hair='pigtails', hairc='auburn', skin='fair', top='overalls')
STRIPS = {'counter': (2, 700), **{f'pen-{p["id"]}': (4, 420) for p in PETS}}
TO = {'door': 'plaza'}
UNDER = {'door'} | {f'tag_{k}' for k in TAGS}
# what stands about for the look of it, (sprite, at)
DECOR = (('cattree', (44, 280)), ('dogbed', (92, 322)), ('tank', (122, 296)), ('hay', (40, 346)),
         ('fern', (306, 96)), ('fern', (306, 340)), ('fern', (214, 340)))

PLANK, PLANK_B, PLANK_L, PLANK_D = '#c99a62', '#b9884f', '#ddb27c', '#8f6236'
PAPER, PAPER_B, PAPER_L = '#f4e6cc', '#ead8b8', '#fff4de'
MINT, MINT_L, MINT_D = '#5fb39a', '#8fd6bd', '#3d8a74'
TOP, TOP_L, TOP_D = '#7a3b3b', '#a3574f', '#552828'
STRAW, STRAW_L, STRAW_D = '#e8c766', '#f7e29a', '#c49a3a'
FENCE, FENCE_L, FENCE_D = '#f3ead8', '#ffffff', '#b9a98a'
TAG_KINDS = {                            # each tag's colour and the little mark on it
    'coin': ('#2f7f86', ['.ooo.', 'o.o.o', 'oo.oo', 'o.o.o', '.ooo.']),
    'xp': ('#7ad0ff', ['..o..', '.ooo.', 'ooooo', '.o.o.', 'o...o']),
    'rare': ('#4a86dc', ['.....', 'o.oo.', 'ooooo', 'o.oo.', '.....']),
    'auto': ('#9fe07a', ['.ooo.', 'o.o.o', 'o.oo.', 'o...o', '.ooo.']),
    'sell': ('#f0a040', ['..o..', '.ooo.', 'o.o..', '.ooo.', '..o.o']),
    'forage': ('#6fc05a', ['...oo', '..ooo', '.ooo.', 'ooo..', 'o....']),
    'dmg': ('#e0455a', ['....o', '...o.', 'o.o..', '.o...', 'o.o..']),
    'hp': ('#ff8ab4', ['.o.o.', 'ooooo', 'ooooo', '.ooo.', '..o..']),
}
BOWL_FOOD = {'kibble': ('#a5643a', '#d08a52'), 'berry_mash': ('#7a3f8f', '#b46fd0'), 'apple_crunch': ('#d0443a', '#8fd05a'), 'honey_treat': ('#e6a822', '#ffe07a')}


# ------------------------------------------------------------------ the pets
def pet_img(pid, size='baby', view='down', pose='stand'):
    """One frame of a pet, with its dark outline (as js/ui/pets.js draws it)."""
    p = PET[pid]
    fw, fh = p['frame']
    im = Img(fw, fh)
    for y, row in enumerate(p['sizes'][size][view][pose]):
        for x, ch in enumerate(row):
            if ch != '.':
                im.put(x, y, p['colours'][ch])
    return outline(im)


def write_pets(root):
    """js/data/pets.js: the pets' drawings, as the game reads them."""
    out = ["// The pets of the Plaza's pet shop (js/ui/petshop.js), as they are drawn: like the player (js/data/hero.js), rows of letters",
           "// over a colour map, a dark outline put round the whole when drawn (js/ui/pets.js). Every frame is PET_FRAME (w, h), the",
           "// pet standing with its feet on row PET_FEET; side views face right (the game mirrors them). Two sizes: a pet is bought a",
           "// baby and grows (js/game/pets.js). `special`: never sold, earned (js/game/pets.js EARNED_PETS).",
           "//",
           "// Written by tools/art/build.py (tools/art/petshop.py) from tools/art/pets.json: change it there.",
           f"export const PET_FRAME = {json.dumps(PETS[0]['frame'])};",
           f"export const PET_FEET = {PETS[0]['feet']};",
           "export const PET_VIEWS = ['down', 'side', 'up'];",
           "export const PET_POSES = ['stand', 'walk1', 'walk2', 'sit'];",
           '',
           'export const PETS = {']
    for p in PETS:
        if p['frame'] != PETS[0]['frame'] or p['feet'] != PETS[0]['feet']:
            sys.exit(f'pets: {p["id"]} is not drawn in the same frame as the others')
        cols = ', '.join(f"{k}: '{v}'" for k, v in p['colours'].items())
        out += [f"    {p['id']}: {{", f"        name: {json.dumps(p['name'])}, special: {'true' if p['special'] else 'false'},", f"        colours: {{ {cols} }},"]
        for size in ('baby', 'grown'):
            out.append(f'        {size}: {{')
            for view in ('down', 'side', 'up'):
                out.append(f'            {view}: {{')
                for pose in ('stand', 'walk1', 'walk2', 'sit'):
                    rows = p['sizes'][size][view][pose]
                    if len(rows) != p['frame'][1] or any(len(r) != p['frame'][0] for r in rows):
                        sys.exit(f'pets: {p["id"]} {size} {view} {pose} is not {p["frame"]}')
                    out.append(f"                {pose}: [" + ', '.join(f"'{r}'" for r in rows) + '],')
                out.append('            },')
            out.append('        },')
        out.append('    },')
    out.append('};')
    with open(os.path.join(root, 'js', 'data', 'pets.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(out) + '\n')


# ------------------------------------------------------------------ the room
def paw(g, x, y, c):
    """A paw print, 5 by 5."""
    paint(g, {(x + 1, y + 3), (x + 2, y + 3), (x + 3, y + 3), (x + 1, y + 4), (x + 2, y + 4), (x + 3, y + 4), (x, y + 1), (x + 4, y + 1), (x + 1, y), (x + 3, y)}, c)


def land():
    """The floor and the walls: one full picture."""
    g = Img(W, H, DARK)
    x0, y0, x1, y1 = ROOM
    for y in range(BACK_FOOT + 1, y1 + 1):                                       # the floor: planks running across
        band = (y - BACK_FOOT - 1) // 7
        for x in range(x0, x1 + 1):
            joint = (x + band * 23) % 61 == 0
            c = PLANK if band % 2 else PLANK_B
            if (y - BACK_FOOT - 1) % 7 == 6 or joint:
                c = PLANK_D
            elif (y - BACK_FOOT - 1) % 7 == 0:
                c = PLANK_L
            g.put(x, y, c)
    rx0, rx1 = MID - 7, MID + 6                                                    # the runner from the door: mint, paws on it
    paint(g, rect(rx0, BACK_FOOT + 1, rx1, y1 - WALL), MINT)
    for x in (rx0, rx1):
        paint(g, rect(x, BACK_FOOT + 1, x, y1 - WALL), MINT_D)
    for y in range(92, y1 - WALL - 6, 18):
        paw(g, MID - 5 + (4 if (y // 18) % 2 else 0), y, MINT_L)
    for (cx, cy, rx, ry, a, b) in ((272, 300, 40, 12, '#c0566a', '#e07c8c'), (86, 318, 44, 13, '#4a86a8', '#6fb0d0')):     # rugs: by the sacks, by the cat tree
        for x, y in ell(cx, cy, rx, ry):
            g.put(x, y, a if (abs(x - cx) / rx) ** 2 + (abs(y - cy) / ry) ** 2 > .7 else (b if (x // 3 + y // 3) % 2 else a))
    for y in range(BACK_FOOT + 1, BACK_FOOT + 5):                                  # a soft shadow under the back wall
        for x in range(x0 + WALL, x1 - WALL + 1):
            if y < BACK_FOOT + 3 or (x + y) % 2 == 0:
                g.p[y][x] = blend(g.p[y][x], '#2a1c24', .3)

    # the back wall: cream paper with paw prints, mint panels under a wooden rail
    paint(g, rect(x0, BACK_TOP, x1, BACK_FOOT), PAPER)
    for x in range(x0 + 2, x1 + 1, 10):
        paint(g, rect(x, BACK_TOP, min(x + 4, x1), BACK_FOOT - 13), PAPER_B)
    for k, x in enumerate(range(x0 + 8, x1 - 6, 20)):
        paw(g, x, BACK_TOP + 6 + (k % 2) * 12, PAPER_L)
    paint(g, rect(x0, BACK_FOOT - 12, x1, BACK_FOOT - 12), WOOD_L)
    paint(g, rect(x0, BACK_FOOT - 11, x1, BACK_FOOT - 11), WOOD_D)
    paint(g, rect(x0, BACK_FOOT - 10, x1, BACK_FOOT), MINT_D)
    for x in range(x0 + WALL + 2, x1 - WALL - 8, 12):
        paint(g, rect(x, BACK_FOOT - 8, x + 8, BACK_FOOT - 2), MINT)
        paint(g, rect(x, BACK_FOOT - 8, x + 8, BACK_FOOT - 8), MINT_L)
    # the tag board: a cork board the hooks are on, a sign over it
    bx0, bx1 = TAG_X0 - 6, TAG_X0 + TAG_GAP * (len(TAGS) - 1) + TAG[0] + 5
    paint(g, rect(bx0, TAG_Y - 4, bx1, TAG_Y + 31), WOOD_D)
    paint(g, rect(bx0 + 1, TAG_Y - 3, bx1 - 1, TAG_Y + 30), '#c8955a')
    rnd = lcg(5)
    for _ in range(90):
        x, y = bx0 + 2 + int(next(rnd) * (bx1 - bx0 - 4)), TAG_Y - 2 + int(next(rnd) * 32)
        g.put(x, y, '#b07a44')
    paint(g, rect(bx0 + 1, TAG_Y - 3, bx1 - 1, TAG_Y - 3), '#e0b27a')
    for k, kind in enumerate(TAGS):                                               # each tag's word, on a paper slip under its hook
        word = TAG_WORDS[kind]
        cx = TAG_X0 + k * TAG_GAP + TAG[0] // 2
        wide = len(word) * 4 - 1
        paint(g, rect(cx - wide // 2 - 2, TAG_Y + 23, cx - wide // 2 + wide + 1, TAG_Y + 29), '#fff4de')
        paint(g, rect(cx - wide // 2 - 2, TAG_Y + 29, cx - wide // 2 + wide + 1, TAG_Y + 29), '#d6bd92')
        text(g, cx - wide // 2, TAG_Y + 24, word, '#5a3a22')
    for lx in (229, 316):                                                         # lamps on the wall
        paint(g, rect(lx, 43, lx + 2, 46), GOLD_D)
        paint(g, rect(lx - 1, 38, lx + 3, 42), '#ffe7a0')
        paint(g, rect(lx, 37, lx + 2, 38), '#fff6d0')

    # the walls' tops
    for box in ((x0, y0, x1, BACK_TOP - 1), (x0, y0, x0 + WALL - 1, y1), (x1 - WALL + 1, y0, x1, y1), (x0, y1 - WALL + 1, x1, y1)):
        paint(g, rect(*box), TOP)
    paint(g, rect(x0, y0, x1, y0) | rect(x0, y0, x0, y1), TOP_L)
    paint(g, rect(x0 + WALL - 1, BACK_TOP, x0 + WALL - 1, y1 - WALL), TOP_D)
    paint(g, rect(x1 - WALL + 1, BACK_TOP, x1 - WALL + 1, y1 - WALL), TOP_L)
    paint(g, rect(x1, y0, x1, y1) | rect(x0, y1, x1, y1), TOP_D)
    paint(g, rect(x0 + WALL, y1 - WALL + 1, x1 - WALL, y1 - WALL + 1), TOP_L)
    paint(g, rect(x0, BACK_TOP - 1, x1, BACK_TOP - 1), WOOD_D)
    for y in range(BACK_TOP + 8, y1 - WALL, 16):                                 # bones along the side walls' tops
        for x in (x0 + 1, x1 - 4):
            paint(g, rect(x + 1, y, x + 2, y + 3), FENCE)
            paint(g, {(x, y), (x + 3, y), (x, y + 3), (x + 3, y + 3)}, FENCE_L)
    # the doorway
    paint(g, rect(DOOR[0], y1 - WALL + 1, DOOR[1], y1), '#e9d9a8')
    paint(g, rect(DOOR[0], y1 - WALL + 1, DOOR[0] + 1, y1) | rect(DOOR[1] - 1, y1 - WALL + 1, DOOR[1], y1), WOOD_D)
    for y in range(y1 + 1, y1 + 7):
        for x in range(DOOR[0] + 2 + (y - y1), DOOR[1] - 1 - (y - y1)):
            if y < y1 + 3 or (x + y) % 2 == 0:
                g.put(x, y, blend('#e9d9a8', DARK, (y - y1) / 8))
    return g, Img(W, H)


# ------------------------------------------------------------- what stands in it
def pen(pid=None, bob=0, gold=False, locked=False):
    """A low pen of white pickets on straw, a baby pet standing in it (`bob`: a pixel up), or none (it is out with the player).
    `gold`: the fence of the earned ones; `locked`: not earned yet, a sign with a question mark in it."""
    w, h = PEN
    im = Img(w, h)
    fence, fence_l, fence_d = (GOLD, GOLD_L, GOLD_D) if gold else (FENCE, FENCE_L, FENCE_D)
    floor = rect(3, 14, w - 4, h - 4)
    paint(im, floor, STRAW)
    rnd = lcg(len(pid or '') * 7 + 3)
    for _ in range(40):
        x, y = 3 + int(next(rnd) * (w - 7)), 14 + int(next(rnd) * (h - 18))
        paint(im, {(x, y), (x + 1, y)}, STRAW_L if next(rnd) < .5 else STRAW_D)
    paint(im, rect(3, 14, w - 4, 14), STRAW_D)
    # the back pickets and rail
    for x in range(2, w - 2, 5):
        shade(im, rect(x, 7, x + 2, 15), fence, fence_l, fence_d)
        paint(im, {(x + 1, 6)}, fence)
    paint(im, rect(2, 9, w - 3, 10), fence)
    paint(im, rect(2, 10, w - 3, 10), fence_d)
    # a water bowl at the back
    paint(im, ell(w - 10, 18, 4, 2), '#4a86dc')
    paint(im, ell(w - 10, 17.5, 3, 1.2), '#9fd0ff')
    if locked:
        paint(im, rect(16, 9, 25, 22), WOOD_D)
        paint(im, rect(17, 10, 24, 21), '#fff1c8')
        text(im, 18, 12, '?', GOLD_D)
        paint(im, rect(20, 23, 21, 28), WOOD_D)
    elif pid:
        who = pet_img(pid)
        im.paste(who, (w - who.w) // 2 - 2, 13 - bob)
    # the side posts and the front rail (over the pet's feet)
    for x in (1, w - 3):
        shade(im, rect(x, 6, x + 1, h - 3), fence, fence_l, fence_d)
    for x in range(2, w - 2, 5):
        shade(im, rect(x, h - 9, x + 2, h - 2), fence, fence_l, fence_d)
    paint(im, rect(1, h - 7, w - 2, h - 6), fence)
    paint(im, rect(1, h - 6, w - 2, h - 6), fence_d)
    return outline(im)


def pen_strip(pid, gold=False):
    """A pen with its pet breathing: standing, then a pixel up now and then."""
    return strip([pen(pid, 0, gold), pen(pid, 0, gold), pen(pid, 1, gold), pen(pid, 0, gold)])


TAG_ICON = {'coin': 'coin', 'xp': 'xp', 'rare': 'fish', 'auto': 'rod', 'sell': 'fish', 'forage': 'luck', 'dmg': 'dmg', 'hp': 'hp'}
# (the fish sold for coins: the fish icon in gold)
GOLD_FISH = {'#2f7fd0': '#e6a822', '#6fc3ff': '#ffe07a', '#1f5a9a': '#b0701a'}


def tag_icon(kind):
    """The game's own 7x7 icon for a tag (tools/art/icons.py), as an Img."""
    import icons
    img = icons.build()[TAG_ICON[kind]].copy()
    if kind == 'sell':
        for y in range(img.h):
            for x in range(img.w):
                r, g, b, a = img.p[y][x]
                key = '#%02x%02x%02x' % (r, g, b)
                if a and key in GOLD_FISH:
                    img.put(x, y, GOLD_FISH[key])
    return img


def tag(kind=None):
    """A collar tag on its hook: a round medal, a gold rim, enamel of the tag's colour, its icon in the middle (none: the hook)."""
    im = Img(*TAG)
    cx = TAG[0] // 2
    paint(im, rect(cx - 1, 0, cx, 2), '#8a8fa8')                                 # the hook
    paint(im, {(cx - 1, 0)}, '#eef1fa')
    if kind:
        colour = TAG_KINDS[kind][0]
        paint(im, ell(cx - .5, 4.5, 2, 2) - ell(cx - .5, 4.5, 1, 1), GOLD_D)      # the ring it hangs by
        mx, my = cx - .5, 13.5
        disc = ell(mx, my, 7.4, 7.4)
        paint(im, disc, GOLD)                                                       # the rim: lit at the top left, dark at the bottom right
        paint(im, {(x, y) for x, y in disc if (x - mx) + (y - my) < -6}, GOLD_L)
        paint(im, {(x, y) for x, y in disc if (x - mx) + (y - my) > 6}, GOLD_D)
        enamel = ell(mx, my, 6, 6)
        paint(im, enamel, colour)                                                   # the enamel: a lighter moon at its top
        paint(im, {(x, y) for x, y in enamel if (x - mx) ** 2 + (y - my + 2.5) ** 2 > 30 and y < my}, blend(colour, '#ffffff', .35))
        paint(im, {(x, y) for x, y in enamel if (x - mx) ** 2 + (y - my - 2.5) ** 2 > 30 and y > my}, blend(colour, '#1a1020', .2))
        icon = tag_icon(kind)
        im.paste(icon, cx - 4, 10)
    return outline(im)


def bowl(recipe):
    """A bowl of a pet food's makings, on the mixing table."""
    im = Img(*BOWL)
    dark, light = BOWL_FOOD[recipe]
    shade(im, ell(7.5, 4, 7, 2.6), dark, light, blend(dark, '#1a1020', .3))
    for x, y in ((4, 3), (9, 4), (11, 3), (6, 5)):
        im.put(x, y, light)
    paint(im, rect(1, 5, 14, 6) | rect(2, 7, 13, 8) | rect(4, 9, 11, 9), '#f3ead8')
    paint(im, rect(2, 7, 13, 7), '#ffffff')
    paint(im, rect(4, 9, 11, 9), '#b9a98a')
    return outline(im)


DISH = (13, 9)                                       # a pet's dish on the floor, a frame of it (js/ui/world.js: the pet eats)
DISH_FOOD = {**BOWL_FOOD, 'plain': ('#8a5a2e', '#b98450')}


def dish_frame(meal, left):
    """A round tin dish on the floor seen a little from above, `left` of 3 bites of `meal` heaped in it (0: licked clean,
    a crumb or two)."""
    im = Img(*DISH)
    dark, light = DISH_FOOD[meal]
    cx, cy = 6, 5.5
    paint(im, ell(cx, cy + 1, 5.6, 2.1), '#8a96aa')                              # its side, in shade
    paint(im, ell(cx, cy, 5.6, 2.1), '#e4ecf6')                                  # the rim
    paint(im, {(x, y) for x, y in ell(cx, cy, 5.6, 2.1) if y <= cy - 1.5}, '#ffffff')
    inside = ell(cx, cy, 4, 1.2)
    paint(im, inside, '#4a4258')
    if left:
        h = (0, 1.4, 2.4, 3.2)[left]                                              # the heap: lower with each bite
        heap = {(x, y) for x in range(2, 11) for y in range(0, 7)
                if ((x + .5 - cx) / (1.6 + left * .8)) ** 2 + ((y + .5 - (cy - h / 2 + .3)) / (h / 2 + .8)) ** 2 <= 1 and y <= cy + .5}
        shade(im, heap, dark, light, blend(dark, '#1a1020', .3))
        for k, (x, y) in enumerate(sorted(heap)):                                  # bits in it (an apple's are green)
            if (x * 3 + y * 5) % 7 == 0:
                im.put(x, y, light if meal != 'apple_crunch' else '#8fd05a')
    else:
        paint(im, {(4, 5), (8, 6)}, dark)
    return outline(im)


def dish(meal):
    """The dish as a pet eats from it: full, two bites, one, clean (a strip of four)."""
    return strip([dish_frame(meal, k) for k in (3, 2, 1, 0)])


def mixtable():
    """The long mixing table: a mortar and a jar at its ends, a bowl of each food's makings on it (js/ui/petshop.js: its panel)."""
    w = BOWL_GAP * (len(RECIPES) - 1) + BOWL[0] + 26
    im = Img(w, 28)
    shade(im, rect(0, 10, w - 1, 16), WOOD_L, '#e0b27a', WOOD)
    paint(im, rect(0, 17, w - 1, 18), WOOD_D)
    for x in (2, w - 5):
        paint(im, rect(x, 19, x + 2, 27), WOOD_D)
    paint(im, rect(1, 22, w - 2, 23), WOOD)                                       # a shelf under it, sacks of seed on it
    for x, c in ((8, '#e6d3b0'), (20, '#d6bd92'), (w - 22, '#e6d3b0')):
        shade(im, rect(x, 18, x + 7, 22), c, '#fff4de', '#b99e72')
    shade(im, ell(5, 8, 3.5, 3), '#a9aecb', '#eef1fa', '#5f6388')                # the mortar
    paint(im, {(7, 3), (7, 4), (6, 5)}, '#8a5a2e')
    paint(im, rect(w - 8, 2, w - 3, 10), '#bfe6f6')                              # a jar of treats
    paint(im, rect(w - 8, 1, w - 3, 2), '#c8382a')
    paint(im, {(w - 7, 6), (w - 5, 8), (w - 4, 5)}, '#a5643a')
    for k, recipe in enumerate(RECIPES):
        im.paste(bowl(recipe), 13 + k * BOWL_GAP, 6)
    return outline(im)


def sacks():
    """Sacks of pet food, a paw on each, a scoop."""
    im = Img(40, 34)
    for x0, y0, c in ((2, 6, '#e6d3b0'), (18, 2, '#d6bd92'), (10, 14, '#f0e2c4')):
        body = rect(x0 + 1, y0 + 3, x0 + 17, y0 + 19) | rect(x0 + 3, y0, x0 + 15, y0 + 2)
        shade(im, body, c, '#fff4de', '#b99e72')
        paint(im, rect(x0 + 3, y0 + 2, x0 + 15, y0 + 2), '#b99e72')
        paw(im, x0 + 7, y0 + 9, '#c0566a')
    paint(im, rect(29, 26, 38, 30), '#a9aecb')                                    # a scoop of kibble
    paint(im, rect(30, 26, 37, 27), '#a5643a')
    return outline(im)


def counter_frame(i):
    """The keeper behind her counter: a kitten asleep on it, a jar of treats, a bell."""
    im = Img(70, 50)
    body = Img(20, 26)
    body.paste(crop(herodata.figure(**KEEPER), 0, 0, 19, 23), 0, 2)
    who = outline(body)
    shade(im, rect(1, 24, 68, 28), WOOD_L, '#e0b27a', WOOD)
    paint(im, rect(1, 29, 68, 29), WOOD_D)
    paint(im, rect(2, 30, 67, 47), MINT)
    paint(im, rect(2, 30, 67, 30), MINT_D)
    for x in (5, 27, 49):
        paint(im, rect(x, 33, x + 15, 45), MINT_D)
        paint(im, rect(x + 1, 34, x + 14, 44), MINT_L)
        paint(im, rect(x + 2, 35, x + 14, 44), MINT)
        paw(im, x + 5, 37, '#fff4de')
    paint(im, rect(2, 47, 67, 47), WOOD_D)
    paint(im, rect(48, 13, 57, 23), '#bfe6f6')                                    # a jar of treats
    paint(im, rect(48, 11, 57, 13), '#c8382a')
    paint(im, {(50, 17), (53, 19), (55, 16), (51, 21)}, '#a5643a')
    shade(im, ell(62, 21, 3, 3), GOLD, GOLD_L, GOLD_D)                            # a bell
    paint(im, rect(59, 23, 65, 23), WOOD_D)
    cat = pet_img('kitten', 'grown', 'side', 'sit')                               # a kitten asleep at the end
    out = Img(70, 50)
    out.paste(who, 25, i)
    out.paste(im, 0, 0)
    out.paste(cat, 0, 11 + (1 if i else 0) - 0)
    return outline(out)


def cattree():
    """A cat tree: a post wrapped in rope, two round beds."""
    im = Img(30, 50)
    paint(im, rect(13, 8, 16, 44), '#d6bd92')
    paint(im, {(x, y) for x in range(13, 17) for y in range(8, 44) if (y + x) % 3 == 0}, '#b99e72')
    for cx, cy in ((15, 8), (11, 26)):
        shade(im, ell(cx, cy, 10, 3.5), '#c0566a', '#e07c8c', '#8a3a4a')
        paint(im, ell(cx, cy - .5, 7, 2), '#8a3a4a')
    shade(im, rect(3, 44, 26, 48), '#c0566a', '#e07c8c', '#8a3a4a')
    paint(im, {(22, 14), (22, 15), (22, 16)}, '#ffe14a')                          # a toy on a string
    paint(im, {(21, 17), (22, 17), (23, 17), (22, 18)}, '#e0455a')
    return outline(im)


def tank():
    """A fish tank on a stand: water, weed and two fish."""
    im = Img(34, 34)
    paint(im, rect(1, 2, 32, 18), '#4a86a8')
    paint(im, rect(2, 4, 31, 18), '#6fb0d0')
    paint(im, rect(2, 3, 31, 3), '#bfe6f6')
    for x in (6, 9, 25):
        paint(im, {(x + (y % 2), y) for y in range(10, 18)}, '#3f8f42')
    paint(im, {(14, 9), (15, 9), (16, 9), (13, 10), (14, 10), (15, 10), (16, 10), (17, 9)}, '#f0a040')
    paint(im, {(20, 13), (21, 13), (22, 13), (19, 14), (20, 14), (21, 14), (23, 12)}, '#e0455a')
    paint(im, rect(1, 18, 32, 19), '#e6d3b0')
    shade(im, rect(1, 20, 32, 33), WOOD, WOOD_L, WOOD_D)
    paint(im, rect(4, 23, 29, 30), WOOD_D)
    return outline(im)


def dogbed():
    """A round dog bed with a bone in it."""
    im = Img(30, 18)
    shade(im, ell(14.5, 9, 14, 7.5), '#4a86a8', '#6fb0d0', '#2f5f80')
    paint(im, ell(14.5, 9, 10, 4.5), '#e6d3b0')
    paint(im, rect(11, 8, 18, 9), FENCE)
    paint(im, {(10, 7), (10, 10), (19, 7), (19, 10)}, FENCE)
    return outline(im)


def hay():
    """A bale of hay."""
    im = Img(24, 18)
    shade(im, rect(1, 2, 22, 16), STRAW, STRAW_L, STRAW_D)
    paint(im, rect(1, 6, 22, 6) | rect(1, 12, 22, 12), '#8a5a2e')
    rnd = lcg(11)
    for _ in range(26):
        im.put(2 + int(next(rnd) * 20), 3 + int(next(rnd) * 13), STRAW_D)
    return outline(im)


def scene():
    """Everything that stands in the room. Returns (places, props): each entry has its picture."""
    places = {}

    def place(pid, name, sprite, img, at, spot, face='up', whole=False):
        frames, ms = STRIPS.get(sprite, (1, 0))
        if frames == 1 and not whole:
            img, at = fit(img, at)
        wide = img.w // frames
        top = next(y for y, r in enumerate(img.p) if any(c[3] for c in r))
        p = {'name': name, 'sprite': sprite, 'img': img, 'at': at, 'size': (wide, img.h), 'base': at[1] if pid in UNDER else at[1] + img.h - 1,
             'spot': spot, 'face': face, 'label': (at[0] + wide // 2, at[1] + top - 1)}
        if frames > 1:
            p.update(frames=frames, ms=ms)
        if pid in TO:
            p['to'] = TO[pid]
        places[pid] = p

    for row, pens in enumerate(PENS):
        for x, pid in zip(PEN_COLS, pens):
            if not pid:
                continue
            base = PEN_ROWS[row]
            img = pen_strip(pid, gold=PET[pid]['special'])
            place(f'pen_{pid}', PET[pid]['name'], f'pen-{pid}', img, (x - PEN[0] // 2, base - PEN[1] + 1), (x, base + 8), whole=True)
            places[f'pen_{pid}']['label'] = (x, base - PEN[1] + 6)
    for k, kind in enumerate(TAGS):
        x = TAG_X0 + k * TAG_GAP
        place(f'tag_{kind}', f'{kind} tag', f'tag-{kind}', tag(kind), (x, TAG_Y), (x + TAG[0] // 2, BACK_FOOT + 12), whole=True)
        places[f'tag_{kind}']['label'] = (x + TAG[0] // 2, TAG_Y - 4)
    tw = BOWL_GAP * (len(RECIPES) - 1) + BOWL[0] + 26
    place('mixer', 'Mixing table', 'mixer', mixtable(), TABLE_AT, (TABLE_AT[0] + tw // 2, TABLE_AT[1] + 36), whole=True)
    place('keeper', 'Keeper', 'counter', strip([counter_frame(0), counter_frame(1)]), (236, 40), (276, 104))
    place('food', 'Pet food', 'sacks', sacks(), (252, 282), (272, 324))
    place('door', 'Door', 'door', door(), (MID - 12, ROOM[3] - 18), (MID, ROOM[3] - 11), 'down')
    props = []
    drawn = {'fern': plant(), 'cattree': cattree(), 'tank': tank(), 'dogbed': dogbed(), 'hay': hay()}
    for sprite, at in DECOR:
        img, at = fit(drawn[sprite], at)
        props.append({'sprite': sprite, 'img': img, 'at': at, 'size': (img.w, img.h), 'base': at[1] + img.h - 1, 'foot': R.PROP_FOOT})
    return places, props


def feet(places):
    """What may not be stepped on, as boxes (x0, y0, x1, y1) on the floor: the foot of each place."""
    out = {'keeper': (237, 80, 304, 92), 'food': (253, 300, 290, 315)}
    for pid, p in places.items():
        if pid.startswith('pen_'):
            mid = p['at'][0] + PEN[0] // 2
            out[pid] = (mid - 20, p['base'] - 20, mid + 19, p['base'])
    tw = BOWL_GAP * (len(RECIPES) - 1) + BOWL[0] + 26
    out['mixer'] = (TABLE_AT[0], TABLE_AT[1] + 14, TABLE_AT[0] + tw - 1, TABLE_AT[1] + 27)
    return out


HEADER = """\
// The inside of the pet shop: a room of the Plaza the player walks around in. It is read like the Library
// (js/data/library.js). A place "pen_<pet>" is a pen, "tag_<kind>" a collar tag on the wall; "mixer" the table
// where pet food is made (js/ui/petshop.js; the ids are those of js/data/pets.js and js/data/tuning/pets.js).
//
// Written by tools/art/build.py (tools/art/petshop.py), which also draws the pictures: change it there.
"""


def build(root, sheets):
    """Draws everything, writes js/data/petshop.js and js/data/pets.js, and returns one line saying what was made."""
    write_pets(root)
    out_dir = os.path.join(root, 'assets', 'petshop')
    os.makedirs(out_dir, exist_ok=True)
    places, props = scene()
    rows = R.walk_rows(props, feet(places), FLOOR, (W, H))
    ground, front = land()
    for p in list(places.values()) + props:
        if p['sprite'] == 'door' or p['sprite'].startswith('tag-'):
            continue
        cast(ground, p['at'][0] + p['size'][0] / 2, p['base'] + .5, p['size'][0] / 2 + 1, 2.4, .26)
    if not ground.opaque() or (ground.w, ground.h) != (W, H):
        sys.exit('petshop: the floor must be a full picture with no holes')
    reached = R.check_layout(rows, places, SPAWN, CORE, UNDER, 'petshop')
    wanted = {'ground.png': ground, 'front.png': front, 'tile.png': Img(32, 32, DARK), 'pen-none.png': strip([pen()] * 4), 'pen-gold.png': strip([pen(gold=True)] * 4),
              'pen-locked.png': strip([pen(gold=True, locked=True)] * 4), 'tag-none.png': tag(),
              **{f'bowl-{r}.png': bowl(r) for r in RECIPES},           # (the bowls on their own: the mixing panel shows them, js/ui/petshop.js)
              **{f'dish-{m}.png': dish(m) for m in DISH_FOOD}}         # (a pet eating: js/ui/world.js eat)
    for p in list(places.values()) + props:
        wanted[f'{p["sprite"]}.png'] = p['img']
    for name, img in wanted.items():
        img.save(os.path.join(out_dir, name))
    for name in os.listdir(out_dir):
        if name.endswith('.png') and name not in wanted:
            os.remove(os.path.join(out_dir, name))

    out = ground.copy()
    who = outline(herodata.figure(hair='pony', hairc='ginger', top='cream'))
    todo = [(p['base'], i, crop(p['img'], 0, 0, p['size'][0] - 1, p['size'][1] - 1), p['at']) for i, p in enumerate(list(places.values()) + props)]
    todo.append((SPAWN[1], 99, who, (SPAWN[0] - 10, SPAWN[1] - 27)))
    for _, _, img, at in sorted(todo, key=lambda t: t[:2]):
        out.paste(img, *at)
    out.save(os.path.join(sheets, 'petshop.png'), 3)

    flat = R._flat
    lines = ['    "dir": "petshop"', f'    "size": {flat([W, H])}', f'    "core": {flat(list(CORE))}', f'    "spawn": {flat(list(SPAWN))}',
             f'    "cell": {CELL}', '    "ground": "ground"', '    "front": "front"', '    "tile": "tile"',
             '    "walk": [\n' + ',\n'.join(f'        {flat(v)}' for v in rows) + '\n    ]',
             '    "places": {\n' + ',\n'.join(f'        {json.dumps(k)}: {flat(R._place(v))}' for k, v in places.items()) + '\n    }',
             '    "props": [\n' + ',\n'.join(f'        {flat(R._prop(v))}' for v in props) + '\n    ]']
    with open(os.path.join(root, 'js', 'data', 'petshop.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(HEADER + 'export const PETSHOP = {\n' + ',\n'.join(lines) + '\n};\n')
    return f'pet shop {W}x{H}: {len(places)} places, {len(props)} props, {reached} squares to walk on'


if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(HERE))
    sheets = os.path.join(root, 'build', 'sheets')
    os.makedirs(sheets, exist_ok=True)
    print(build(root, sheets))
