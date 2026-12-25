"""A loading screen (css/loading-snow.css, tools/art/loading_snow.html): a snowy night at the Outpost.

The Outpost's clearing on a winter night, the game's snowman in front of it, just finished: three snowballs, coal eyes,
a carrot nose, a red scarf, stick arms and a black hat (world.snowman, drawn again larger and with more to it). The
hero stands beside it in a woolly hat and scarf, breathing out little clouds into the cold and blinking now and then.
Behind them the shop (world.cottage in its winter look, winter.py's snow on its roof) with its window lit warm, smoke
going up from its chimney and the string of Christmas lights under its eaves blinking by turns as on the map; a lantern
post lit by the path; snowy pines and firs on both sides, far snowy hills under a sky of stars, a few of them twinkling.
In the snow: the trails where the snowballs were rolled, and footprints. Snow falls in three layers. At step 2 a robin
flies in and sits on the snowman's hat; at step 3 the northern lights come out over the hills.

Everything is drawn at 1x into assets/loading/snow/; the page scales it up by whole numbers (--s) with sharp pixels.
Light comes from the upper left, as in the world's pictures; at night everything but what gives light is put in the
night the game's way (js/ui/night.js: multiplied by a deep blue), the snow in its own cold blues, and round each light
its warm light is laid over what it falls on.

    python3 tools/art/loading_snow.py [--sheet DIR]      (from the repo root; DIR: the props zoomed in, to look at)
"""
import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from px import D, Img, blend, col, hx, lcg, sheet  # noqa: E402
from world import (STEEL, STEEL_D, STEEL_L, STONE, STONE_D, STONE_L, WOOD, WOOD_D, WOOD_DD, WOOD_L, crop, dither, edge, ell,  # noqa: E402
                   fit, flip, outline, paint, poly, rect, strip, stroke)
import herodata  # noqa: E402
import winter  # noqa: E402

OUT = os.path.normpath(os.path.join(HERE, '..', '..', 'assets', 'loading', 'snow'))
LINE = col(D)
BAYER = ((0, 8, 2, 10), (12, 4, 14, 6), (3, 11, 1, 9), (15, 7, 13, 5))


# ------------------------------------------------------------------ the night
# What the world is multiplied by at night (js/ui/night.js DARK); `k` of the way there: the nearer and the more it
# matters, the less (the snowman and the hero keep most of their colours, the far trees go nearly all the way).
DARK = hx('#4b58a3')
# the snow by night, in its own cold blues, lighter than the night would make it (snow gives back what light there is):
# winter.py's four snows, and the two deeper shadows under things
SNOW_NIGHT = {hx(winter.SNOW_L)[:3]: hx('#e2eaff'), hx(winter.SNOW)[:3]: hx('#b4c3ee'), hx(winter.SNOW_D)[:3]: hx('#8b9dda'),
              hx(winter.SNOW_DD)[:3]: hx('#6879c0')}
N_SNOW_L, N_SNOW, N_SNOW_D, N_SNOW_DD = '#e2eaff', '#b4c3ee', '#8b9dda', '#6879c0'
N_SNOW_3, N_SNOW_4 = '#52609f', '#3d4a84'
# ice (winter.py: the frozen water, icicles)
ICE_NIGHT = {hx(winter.ICE_L)[:3]: hx('#cfe4ff'), hx(winter.ICE)[:3]: hx('#8fb2e6'), hx(winter.ICE_D)[:3]: hx('#6a8cc8')}
WARM = '#ffc47a'                         # lamplight, laid over what it falls on
GLOW = '#ffd98a'


def night_c(c, k):
    """One colour put in the night, `k` of the way (the snow and the ice to their own night colours)."""
    c = col(c)
    if c[:3] in SNOW_NIGHT:
        return SNOW_NIGHT[c[:3]][:3] + (c[3],)
    if c[:3] in ICE_NIGHT:
        return ICE_NIGHT[c[:3]][:3] + (c[3],)
    m = tuple(c[i] * DARK[i] / 255 for i in range(3))
    return tuple(round(c[i] + (m[i] - c[i]) * k) for i in range(3)) + (c[3],)


def night(im, k=.5, keep=()):
    """The picture as the night shows it: every colour `k` of the way to the night (the outline and the colours in
    `keep`, what gives light, stay as they are)."""
    keep = {col(c)[:3] for c in keep}
    out = im.copy()
    for y in range(im.h):
        for x in range(im.w):
            c = im.p[y][x]
            if c[3] and c[:3] != LINE[:3] and c[:3] not in keep:
                out.p[y][x] = night_c(c, k)
    return out


def warm(im, cx, cy, r, k=.5, ry=1.0, keep=(), colour=WARM):
    """A light's warm light on a picture already in the night: each pixel within `r` of (cx, cy) blended towards
    lamplight, more the nearer (dithered at its rings, so the warm fades out in steps, as pixels do)."""
    keep = {col(c)[:3] for c in keep}
    for y in range(im.h):
        for x in range(im.w):
            c = im.p[y][x]
            if not c[3] or c[:3] == LINE[:3] or c[:3] in keep:
                continue
            d = math.hypot(x + .5 - cx, (y + .5 - cy) / ry) / r
            if d >= 1:
                continue
            t = (1 - d) ** 1.4
            t = math.floor(t * 4 + BAYER[y % 4][x % 4] / 16) / 4                # (four steps, dithered between)
            if t > 0:
                im.p[y][x] = blend(c, colour, k * t)[:3] + (c[3],)
    return im


# ------------------------------------------------------------------ the snowman
# The game's (world.snowman: 18 x 24 by the pond) drawn again about twice as big: the same three balls, the same
# colours, with more to them: each ball round and lit from the upper left, packed snow on it, the shadow of the one over
# it; coal eyes, a carrot nose, a smile of coal; the red scarf round its neck, its end hanging on the right; stick arms
# with twigs for fingers; the black hat, a band on it and snow on its top.
SM_W, SM_H = 52, 58
SM_X = 26                                 # its middle, in its picture
SM_FOOT = 55                              # the row its foot stands on
BALLS = ((SM_X, 45.2, 10.6, 9.6), (SM_X + .3, 31.2, 8.1, 7.3), (SM_X + .5, 19.2, 6.6, 6.1))
SUN = (-.62, -.58, .53)                   # where the light comes from (up, to the left, towards us)
COAL, COAL_L = '#2a2434', '#6a6478'
CARROT, CARROT_L, CARROT_D = '#f08a2a', '#ffb866', '#c0601a'
SCARF, SCARF_L, SCARF_D, SCARF_DD = '#d8303a', '#f0605a', '#a8202a', '#7a1620'
HAT, HAT_L, HAT_D = '#2a2434', '#4c465c', '#1c1826'
HOLLY, HOLLY_L, BERRY = '#2e7440', '#5fb04e', '#e0303a'
HAT_TOP = 5                               # the snow on the crown's top: the robin's feet go there (step 2)


def ball(cx, cy, rx, ry):
    """A snowball: each pixel's shade, 0 (lit) to 3 (dark), as a round thing lit from SUN, the shades' borders
    dithered one pixel."""
    n = math.sqrt(sum(v * v for v in SUN))
    L = [v / n for v in SUN]
    out = {}
    for x, y in ell(cx, cy, rx, ry):
        nx, ny = (x + .5 - cx) / rx, (y + .5 - cy) / ry
        z = math.sqrt(max(0.0, 1 - nx * nx - ny * ny))
        d = nx * L[0] + ny * L[1] + z * L[2]
        lvl = 3
        for k, t in enumerate((.86, .52, .16)):
            if d > t + .035 or (d > t - .035 and (x + y) % 2 == 0):
                lvl = k
                break
        out[(x, y)] = lvl
    return out


def snowman():
    """The snowman, in the day's colours (put in the night with the rest of the stage). Its foot: (SM_X, SM_FOOT)."""
    im = Img(SM_W, SM_H)
    snows = (winter.SNOW_L, winter.SNOW, winter.SNOW_D, winter.SNOW_DD)
    shapes = []
    for bx, by, rx, ry in BALLS:
        sh = ball(bx, by, rx, ry)
        shapes.append(set(sh))
        for (x, y), lvl in sh.items():
            im.put(x, y, snows[lvl])
    for i in (1, 2):                                                   # the shadow of each ball on the one under it
        for x, y in shapes[i - 1] - shapes[i]:
            if (x, y - 1) in shapes[i]:
                im.put(x, y, winter.SNOW_DD)
            elif (x, y - 2) in shapes[i] and (x + y) % 2:
                im.put(x, y, winter.SNOW_DD)
    for x, y in shapes[0] | shapes[1]:                                  # the light thrown back up by the snow it stands in
        if (x, y + 1) not in shapes[0] | shapes[1] | shapes[2] and x > SM_X - 6 and im.get(x, y)[:3] == hx(winter.SNOW_DD)[:3]:
            im.put(x, y, winter.SNOW_D)
    for x, y in ((19, 42), (23, 48), (31, 40), (28, 51), (16, 47), (21, 30), (30, 34), (24, 17), (35, 46)):    # packed lumps
        c = im.get(x, y)
        if c[3]:
            im.put(x, y, winter.SNOW_D if c[:3] in (hx(winter.SNOW_L)[:3], hx(winter.SNOW)[:3]) else winter.SNOW)
    for x, y in ((18, 39), (22, 26), (21, 14)):                         # glints
        im.put(x, y, '#ffffff')
    # the arms: sticks out of the middle ball, the left up and out, the right out over the scarf's end; twigs at their ends
    for pts in (((19.0, 30.0), (12.5, 26.0), (6.0, 20.5)), ((33.5, 30.0), (40.0, 27.0), (46.5, 22.5))):
        body = stroke(list(pts), .55)
        paint(im, body, WOOD_D)
        paint(im, edge(body, 0, -1), WOOD)
    for twig in (((8.5, 22.4), (7.2, 18.0)), ((10.6, 24.4), (7.6, 25.4)), ((43.6, 24.2), (45.2, 19.8)), ((41.4, 25.6), (44.6, 26.8))):
        paint(im, stroke(list(twig), .45), WOOD_D)
    # the scarf round its neck, knitted in ribs (its front a little lower: we look from a little above), its knot on
    # the right and its end hanging from it with a fringe
    neck = set()
    for x in range(SM_X - 8, SM_X + 10):
        u = (x + .5 - SM_X - .4) / 7.9
        if abs(u) >= 1:
            continue
        sag = 1 if abs(u) < .45 else 0
        top = 24 + sag + (1 if abs(u) > .8 else 0)
        neck |= {(x, y) for y in range(top, 27 + sag + 1 - (1 if abs(u) > .8 else 0))}
    paint(im, neck, SCARF)
    paint(im, edge(neck, 0, -1), SCARF_L)
    paint(im, edge(neck, 0, 1), SCARF_D)
    for x, y in neck:
        if (x - SM_X) % 2 == 0 and (x, y - 1) in neck and (x, y + 1) in neck:
            im.put(x, y, SCARF_D)
    knot = ell(31.0, 27.0, 2.3, 2.0)
    paint(im, knot, SCARF)
    paint(im, {(x, y) for x, y in knot if (x - 1, y - 1) not in knot}, SCARF_L)
    paint(im, {(x, y) for x, y in knot if (x + 1, y + 1) not in knot}, SCARF_D)
    tail = poly([(29.6, 28.0), (33.2, 27.6), (34.6, 35.6), (30.8, 36.0)])
    paint(im, tail, SCARF)
    paint(im, {(x, y) for x, y in tail if (x + 1, y) not in tail}, SCARF_D)
    paint(im, {(x, y) for x, y in tail if (x - 1, y) not in tail and y > 29}, SCARF_L)
    for x, y in tail:
        if y in (31, 34):
            im.put(x, y, SCARF_DD if (x + 1, y) not in tail else SCARF_D)
    low = max(y for _, y in tail)
    for x, y in tail:                                                  # the fringe: every other thread a pixel longer
        if y == low and x % 2 == 1:
            im.put(x, y + 1, SCARF_D)
    # the face: coal eyes (a glint in each), the carrot nose pointing off to the right, a smile of coal
    for ex in (23, 28):
        paint(im, rect(ex, 16, ex + 1, 17), COAL)
        im.put(ex, 16, COAL_L)
    nose = poly([(26.6, 18.0), (34.6, 20.2), (26.6, 21.0)])
    paint(im, nose, CARROT)
    paint(im, {(x, y) for x, y in nose if (x, y - 1) not in nose}, CARROT_L)
    paint(im, {(x, y) for x, y in nose if (x, y + 1) not in nose}, CARROT_D)
    paint(im, {(29, 19), (31, 20)}, CARROT_D)                          # its rings
    for x, y in ((21, 21), (22, 22), (24, 23), (26, 23), (28, 22)):
        im.put(x, y, COAL)
    # coal buttons down its front
    for x, y in ((SM_X, 29), (SM_X + 1, 33), (SM_X + 1, 41)):
        paint(im, rect(x, y, x + 1, y + 1), COAL)
        im.put(x, y, COAL_L)
    # the hat: a black top hat a little askew, a red band with a sprig of holly, snow on its crown and its brim
    crown = poly([(SM_X - 3.4, 13.0), (SM_X - 2.8, 6.0), (SM_X + 4.4, 6.0), (SM_X + 4.4, 13.0)])
    paint(im, crown, HAT)
    paint(im, {(x, y) for x, y in crown if (x - 1, y) not in crown}, HAT_L)
    paint(im, {(x, y) for x, y in crown if (x + 1, y) not in crown}, HAT_D)
    paint(im, {(x, y) for x, y in crown if y in (10, 11)}, SCARF_D)
    paint(im, {(x, y) for x, y in crown if y == 10 and (x - 1, y) not in crown}, SCARF)
    paint(im, {(SM_X - 2, 10), (SM_X - 1, 9), (SM_X - 3, 9)}, HOLLY)
    im.put(SM_X - 2, 9, HOLLY_L)
    im.put(SM_X - 1, 10, BERRY)
    brim = rect(SM_X - 5, 13, SM_X + 6, 13) | rect(SM_X - 4, 14, SM_X + 5, 14)
    paint(im, brim, HAT)
    paint(im, rect(SM_X - 5, 13, SM_X - 2, 13), HAT_L)
    paint(im, rect(SM_X - 3, HAT_TOP, SM_X + 4, HAT_TOP), winter.SNOW_L)              # snow on the crown ...
    paint(im, {(SM_X - 2, HAT_TOP - 1), (SM_X - 1, HAT_TOP - 1), (SM_X + 2, HAT_TOP - 1)}, winter.SNOW_L)
    paint(im, rect(SM_X - 3, HAT_TOP + 1, SM_X + 4, HAT_TOP + 1), winter.SNOW)
    paint(im, {(SM_X + 3, HAT_TOP + 1), (SM_X + 4, HAT_TOP + 1)}, winter.SNOW_D)
    paint(im, {(SM_X - 5, 12), (SM_X - 4, 12), (SM_X + 5, 12)}, winter.SNOW)          # ... and its brim
    return outline(im)


# ------------------------------------------------------------------ the hero
# The player's character as js/ui/hero.js draws it, facing us: the default look (a new player's: short brown hair, a
# cream top, grey trousers) in the game's own woolly hat and knitted scarf (js/data/looks.js: beanie, scarf). Standing,
# breathing as the game has it (js/data/hero.js HERO.idle: the body a pixel lower every other beat), blinking now and
# then; on the breath out a little cloud of it in the cold.
LOOK = dict(hair='short', hairc='brown', skin='light', top='cream', pants='grey', hat='beanie', neck='scarf', boots='leather')
HERO_W, HERO_H = 30, 32                   # a frame: the hero (22 x 30 with the outline) and room for the breath at its right
HERO_AT = (1, 1)                          # where the figure's 20 x 28 frame goes in it (with the outline round)
HERO_FOOT = (11, 29)                      # the middle of its feet's row, in the frame
IDLE_FRAMES = 8
LANTERN_FROM_HERO = (-7, -15)             # where the lantern's glass is from the frame's top left (its light on the hero)


def figure(dip=0, blink=False):
    """The hero standing (herodata.figure's layers in js/ui/hero.js's order), everything over the legs `dip` lower."""
    data, looks = herodata.HERO, herodata.LOOKS
    im = Img(*herodata.FRAME)
    flesh = {**herodata.tones('sSo', looks['SKINS'][LOOK['skin']]), 'e': herodata.LINE}
    cloth = looks['CLOTHS']
    body = herodata.top_colours(LOOK['top'], {**flesh, 'p': cloth[LOOK['pants']][1], 'q': cloth[LOOK['pants']][2],
                                              **herodata.boot_colours(LOOK['boots']), 'b': '#6b4424', 'g': '#ffd24a'})
    style = data['HAIR'][LOOK['hair']]
    locks = {**herodata.tones('hHd', looks['HAIR_COLOURS'][LOOK['hairc']]), 'r': '#e0455a', 's': flesh['s']}
    if 'back' in style:
        herodata.lay(im, style['back'], locks, dip)
    herodata.lay(im, data['LEGS']['down']['stand'], body)
    herodata.lay(im, data['TORSO']['down'], body, dip)
    herodata.lay(im, data['HEAD']['down'], flesh if not blink else {**flesh, 'e': flesh['s']}, dip)
    if blink:                                                          # the eyes shut: a line where they were
        first, *rows = data['HEAD']['down']
        for i, row in enumerate(rows):
            if 'e' in row and (i + 1 >= len(rows) or 'e' not in rows[i + 1]):
                for x, ch in enumerate(row):
                    if ch == 'e':
                        im.put(x, first + i + dip, herodata.LINE)
    layer, colours = herodata.acc_layer(LOOK['neck'], 'down')
    herodata.lay(im, layer, colours, dip)
    herodata.lay(im, style['down'], locks, dip, data['HATS'][LOOK['hat']]['cut'] + dip)
    herodata.hat_on(im, LOOK['hat'], 'down', dip)
    return im


BREATH = ((('#f2f6ff', 190),), (('#f2f6ff', 170), ('#d8e2fa', 120)), (('#dfe8ff', 120), ('#c8d4f4', 70)))
PUFFS = (((0, 0, .9),), ((2, 0, 1.3), (1, 1, .7)), ((4, -1, 1.6), (2, 0, 1.0)))     # per age: the cloud's parts (x, y, r)


def breath(im, age, x0, y0):
    """The breath out, `age` beats old (0 to 2): a small cloud by the mouth, growing and rising off to the right, thinner
    each beat (see-through, its outer parts fainter)."""
    lift = (0, 1, 3)[age]
    for i, (dx, dy, r) in enumerate(PUFFS[age]):
        c, a = BREATH[age][min(i, len(BREATH[age]) - 1)]
        for x, y in ell(x0 + dx + .5, y0 + dy - lift + .5, r + .25, r * .85 + .2):
            if age < 2 or (x + y) % 2 == 0 or i:
                if not im.get(x, y)[3]:
                    im.p[y][x] = hx(c, a)


def hero_frames():
    """The hero's frames side by side: beats of the game's idle (standing, a pixel lower), a breath out over three of
    them, a blink."""
    #          dip  blink  breath's age
    beats = ((0, False, None), (1, False, None), (0, False, None), (1, False, 0), (0, False, 1), (1, False, 2),
             (0, True, None), (1, False, None))
    out = Img(HERO_W * len(beats), HERO_H)
    for f, (dip, blink, age) in enumerate(beats):
        im = Img(HERO_W, HERO_H)
        fig = Img(22, 30)
        fig.paste(figure(dip, blink), 1, 1)
        im.paste(outline(fig), HERO_AT[0] - 1, HERO_AT[1] - 1)
        warm(im, LANTERN_FROM_HERO[0], LANTERN_FROM_HERO[1], 34, .34)
        if age is not None:
            breath(im, age, HERO_AT[0] + 16, HERO_AT[1] + 15 + dip)
        out.paste(im, f * HERO_W, 0)
    return out


# ------------------------------------------------------------------ the robin (step 2)
# A robin: a brown back and wings, its face and breast orange-red, its belly pale, a dark eye; thin legs. Drawn small
# and outlined as the world's creatures are; frames: flying (wings up, wings down), landing, sitting, sitting bobbing.
RB = dict(b='#8a6a48', B='#6a4e34', k='#4a3424', o='#f06a3a', O='#d04e2a', w='#f2ece0', W='#c4bcb0', y='#3a2a20', l='#5a3820', e=D)
ROBIN = {
    'sit': [
        "...bbb...",
        "..bbbbb..",
        ".yoebbbb.",
        "..ooobbbk",
        "..ooowBbk",
        "..Oowwbkk",
        "...WwwB.k",
        "....l.l..",
    ],
    'bob': [
        ".........",
        "...bbb...",
        "..bbbbbk.",
        ".yoebbbbk",
        "..ooobBk.",
        "..Ooowbk.",
        "...WwwB..",
        "....l.l..",
    ],
    'up': [
        ".....k.k.",
        "....kbkb.",
        "...bbBbb.",
        "..bbbbbbk",
        ".yoebbbkk",
        "..ooowwB.",
        "...WWW...",
        ".........",
    ],
    'down': [
        ".........",
        ".........",
        "...bbb...",
        "..bbbbbbk",
        ".yoebbbkk",
        "..ooowBb.",
        "...WWkbBk",
        ".....kBk.",
    ],
}
RB_W, RB_H = 11, 10                       # a frame, with the outline round
RB_FOOT = (5, 8)                          # where its feet are in a sitting frame (the hat's snow under them)


def robin_frame(kind):
    im = Img(RB_W, RB_H)
    for y, row in enumerate(ROBIN[kind]):
        for x, ch in enumerate(row):
            if ch != '.':
                im.put(x + 1, y + 1, RB[ch])
    return outline(im)


def robin():
    """The robin's frames side by side: wings up, wings down (flying), sitting, sitting with its head down and tail up."""
    return strip([robin_frame(k) for k in ('up', 'down', 'sit', 'bob')])


# ------------------------------------------------------------------ the shop
# world.cottage in its winter look as the map has it (winter.snowy, world.roof_snow), at night: its window lit as
# js/ui/night.js lights it (the panes' colours to lamplight), the rest put in the night, the window's warm light on the
# wall round it. Icicles under its eaves and a wreath on its door for the season. The string of lights under its eaves
# and the smoke are pictures of their own (they move).
GLASS = {'86c8e4': '#ffd76b', 'e2f6ff': '#fff1c8', '5fa9cf': '#f0b44a', 'e4f6ff': '#ffd76b', 'b4def2': '#f0b44a',
         '86bfdc': '#e09a3a'}                     # (js/ui/night.js GLASS; the ice's darkest, the panes' foot)
LAMPLIT = ('#ffd76b', '#fff1c8', '#f0b44a', '#e09a3a', '#ffd24a', '#fff6c8')
EAVES = (3, 46, 28)                               # the string of lights: from x to x, its row (world.winter_scene's)
CHIMNEY = (38, 0)                                 # the chimney's mouth, where the smoke comes out
WINDOW = (35, 41)                                 # the window's middle
COTTAGE_FOOT = 57                                 # its picture's last row (the doorstep's outline)


def cottage_day():
    """The cottage in winter, in the day's colours, with the season's touches."""
    import world
    im = world.roof_snow(winter.snowy(world.cottage(), 5))
    # a wreath on the door: a ring of fir, a red bow at its foot
    ring = ell(15.5, 42.5, 3.2, 3.0) - ell(15.5, 42.5, 1.5, 1.3)
    for x, y in ring:
        im.put(x, y, '#2e7440' if (x + y) % 3 else '#45924c')
    paint(im, {(13, 41), (17, 43), (16, 40)}, '#5fb04e')
    paint(im, {(14, 45), (16, 45), (15, 46)}, '#d8303a')
    im.put(15, 45, '#a8202a')
    paint(im, {(13, 44), (18, 42)}, '#e0303a')                       # berries
    # icicles hanging from the eaves' edge, where the sign does not hang
    for x, n in ((27, 2), (29, 1), (31, 3), (34, 1), (36, 2), (39, 1), (41, 3), (44, 2), (3, 2), (5, 1)):
        for k in range(n):
            im.put(x, 30 + k, winter.ICE_L if k == 0 else winter.ICE if k < n - 1 else winter.ICE_D)
    return im


def cottage():
    """The cottage at night, its window lit."""
    day = cottage_day()
    lit = Img(day.w, day.h)
    for y in range(day.h):
        for x in range(day.w):
            c = day.p[y][x]
            key = '%02x%02x%02x' % c[:3]
            if c[3] and key in GLASS and 28 < x < 43 and 34 < y < 47:
                lit.p[y][x] = hx(GLASS[key])
    out = night(day, .5)
    out.paste(lit)
    warm(out, WINDOW[0] + .5, WINDOW[1], 13, .55, keep=LAMPLIT)
    warm(out, 15.5, 47, 9, .25, keep=LAMPLIT)                          # (the light from under the door, faint)
    return out


def eaves_lights():
    """The string of Christmas lights under the eaves (world.lights, as winter_scene hangs it): two frames side by side,
    the bulbs lit by turns; its wire in the night."""
    import world
    st, w = world.lights([(0, 0), (EAVES[1] - EAVES[0], 0)])
    bulbs = {hx(c)[:3] for c in world.BULBS}
    out = st.copy()
    for y in range(st.h):
        for x in range(st.w):
            c = st.p[y][x]
            if c[3] and c[:3] not in bulbs and y < 1:
                out.p[y][x] = night_c(c, .4)
    return out, w


# the smoke: puffs following one another up out of the chimney, swelling, swaying, leaning off with the air; painted as
# one cloud (as the Plaza's chimneys smoke: loading_plaza.smoke_frames), solid low down, lit on its upper left and
# shaded on its lower right, dithered higher up, dots at the top: grey in the night
SMOKE_W, SMOKE_H, SMOKE_F = 26, 46, 12
SMOKE_AT = (5, 45)                                 # the chimney's mouth in a frame
SMOKE_PUFFS = 9                                    # puffs on the way up at a time
SMOKE = ('#7c84b0', '#9aa2c8', '#5e6692')          # a puff, its lit top, its shaded foot


def smoke(f):
    """Frame `f` (of SMOKE_F, a loop) of the smoke."""
    im = Img(SMOKE_W, SMOKE_H)
    solid, thin, dots = set(), set(), set()
    for k in range(SMOKE_PUFFS):
        t = (f / SMOKE_F + k / SMOKE_PUFFS) % 1                          # 0: just out of the chimney, 1: gone
        cy = SMOKE_AT[1] - 1 - t * (SMOKE_H - 8)
        cx = SMOKE_AT[0] + .5 + t * t * 12 + math.sin(t * 5 + .8) * 1.8 * t
        r = 1.5 + t * 3.6 + (.6 if k % 2 else 0)
        puff = ell(cx, cy, r, r * .85)
        (solid if t < .5 else thin if t < .76 else dots).update(puff)
    thin -= solid
    dots -= solid | thin
    for x, y in dots:                                                    # (a few, scattered: no rows of them)
        if (x * 7 + y * 13 + f * 5 + (x * y) % 5) % 7 == 0:
            im.put(x, y, SMOKE[0])
    dither(im, thin, SMOKE[0], f % 2)
    dither(im, {(x, y) for x, y in thin if (x, y - 1) not in thin}, SMOKE[1], f % 2)
    paint(im, solid, SMOKE[0])
    paint(im, {(x, y) for x, y in solid if (x - 1, y) not in solid or (x, y - 1) not in solid}, SMOKE[1])
    paint(im, {(x, y) for x, y in solid if ((x + 1, y) not in solid or (x, y + 1) not in solid) and (x - 1, y) in solid}, SMOKE[2])
    return im


# ------------------------------------------------------------------ the lantern post
# The Outpost's lantern by the path (world.lantern: a post, an arm, the lantern hung from it), drawn taller, as a lamp
# post stands: a post of squared wood in a stone, a brace under its arm, the lantern hung from the arm's end on a ring:
# an iron roof with a knob, its glass lit, the flame in it; snow on the post's cap, the arm and the roof. Its glow
# round the glass and its pool on the snow are a picture of their own (they flicker).
LP_W, LP_H = 26, 52
LP_FOOT = (7, 50)                                   # the post's foot, its middle
LP_GLASS = (17, 16)                                 # the lantern's flame
LAMP_LIT = ('#ffd24a', '#ffe88a', '#fff6c8', '#f2a64a')


def lantern_post():
    im = Img(LP_W, LP_H)
    x0 = 5                                                             # the post: x0 .. x0 + 3
    post = rect(x0, 6, x0 + 3, 47)
    paint(im, post, WOOD)
    paint(im, rect(x0, 6, x0, 47), WOOD_L)
    paint(im, rect(x0 + 3, 6, x0 + 3, 47), WOOD_D)
    for y, dx in ((12, 1), (19, 2), (27, 1), (33, 2), (40, 1)):        # the grain
        paint(im, {(x0 + dx, y), (x0 + dx, y + 1)}, WOOD_D)
    paint(im, rect(x0 - 2, 44, x0 + 5, 49), STONE)                      # the stone it stands in
    paint(im, rect(x0 - 2, 44, x0 + 5, 44), STONE_L)
    paint(im, rect(x0 + 5, 45, x0 + 5, 49), STONE_D)
    paint(im, {(x0 - 1, 47), (x0 + 3, 46)}, STONE_D)
    paint(im, rect(x0 - 1, 4, x0 + 4, 5), WOOD_D)                       # its cap
    paint(im, rect(x0 - 1, 4, x0 + 4, 4), WOOD)
    arm = rect(x0 + 4, 7, x0 + 13, 8)                                   # the arm out to the right, a brace under it
    paint(im, arm, WOOD)
    paint(im, rect(x0 + 4, 7, x0 + 13, 7), WOOD_L)
    paint(im, rect(x0 + 13, 7, x0 + 13, 8), WOOD_D)
    for k in range(5):
        paint(im, {(x0 + 4 + k, 13 - k)}, WOOD_D)
        paint(im, {(x0 + 4 + k, 14 - k)}, WOOD_DD)
    gx = LP_GLASS[0]
    paint(im, {(gx, 9), (gx, 10)}, STEEL_D)                             # the ring and the hook
    im.put(gx + 1, 9, STEEL)
    # the lantern: a roof of iron with a knob, the glass in a frame (four panes), a foot
    paint(im, {(gx, 10)}, STEEL)
    roof = poly([(gx - .5, 10.5), (gx + 1.5, 10.5), (gx + 4.5, 13.5), (gx - 3.5, 13.5)])
    paint(im, roof, STEEL)
    paint(im, {(x, y) for x, y in roof if x <= gx - 1}, STEEL_L)
    paint(im, rect(gx - 4, 13, gx + 4, 13), STEEL_D)
    glass = rect(gx - 3, 14, gx + 3, 20)
    paint(im, glass, '#ffd24a')
    paint(im, rect(gx - 3, 14, gx + 3, 14), '#ffe88a')
    paint(im, rect(gx - 3, 20, gx + 3, 20), '#f2a64a')
    paint(im, {(gx, 15), (gx, 16), (gx - 1, 16), (gx, 17), (gx + 1, 17), (gx, 18)}, '#fff6c8')
    paint(im, rect(gx - 3, 14, gx - 3, 20) | rect(gx + 3, 14, gx + 3, 20), STEEL_D)     # the frame's sides
    paint(im, {(gx - 1, 19), (gx + 1, 19)}, '#ffe88a')
    paint(im, rect(gx - 3, 21, gx + 3, 21), STEEL_D)
    paint(im, rect(gx - 2, 22, gx + 2, 22), STEEL)
    im.put(gx, 23, STEEL_D)
    # snow: on the cap, along the arm, on the lantern's roof
    paint(im, rect(x0 - 1, 3, x0 + 4, 3), winter.SNOW_L)
    paint(im, {(x0, 2), (x0 + 1, 2), (x0 + 2, 2)}, winter.SNOW)
    paint(im, rect(x0 + 5, 6, x0 + 12, 6), winter.SNOW_L)
    paint(im, {(x0 + 6, 5), (x0 + 7, 5), (x0 + 8, 5), (x0 + 11, 5)}, winter.SNOW)
    paint(im, {(gx - 2, 12), (gx - 1, 11), (gx + 2, 12), (gx + 3, 12)}, winter.SNOW_L)
    paint(im, {(gx - 3, 12)}, winter.SNOW)
    im = outline(im)
    out = night(im, .5, keep=LAMP_LIT)
    warm(out, LP_GLASS[0] + .5, LP_GLASS[1], 22, .75, keep=LAMP_LIT)
    return out


GLOW_W, GLOW_H = 76, 78                             # the lantern's light: round its glass, and its pool on the snow
GLOW_AT = (38, 18)                                  # where the glass is in it (the pool round the post's foot below)


def lantern_glow():
    """The lantern's light (the page makes it flicker): a warm halo round its glass, fainter out in dithered rings, and
    its pool on the snow round the post's foot, squashed (we see the ground from low down)."""
    im = Img(GLOW_W, GLOW_H)
    gx, gy = GLOW_AT
    pool(im, gx, gy, ((4, .5), (7, .34), (11, .22), (16, .13), (22, .07)), colour='#ffd98a')
    foot_y = gy + (LP_FOOT[1] - LP_GLASS[1]) - 2
    pool(im, gx - 6, foot_y, ((8, .42), (14, .3), (21, .2), (29, .12), (37, .06)), .3, colour='#ffc070')
    return im


# ------------------------------------------------------------------ the sky
# A winter night in bands, from the deep at the top to a paler blue down at the hills, each band's first rows dithered
# into the one over it; the page's own colour over the tile is its first.
SKY = ('#090d26', '#0c112e', '#0f1536', '#13193e', '#171e47', '#1b2450', '#202a5a', '#253163', '#2b386c', '#324175')
SKY_H = 170                                         # the tile's height: its last row on the horizon
SKY_TOPS = (0, 34, 60, 82, 101, 118, 133, 146, 156, 164)


def blend_rows(im, y0, above, rows=(.75, .5, .25, .12)):
    """The first rows of a band dithered into the band over it (an ordered dither, fading over four rows)."""
    for k, share in enumerate(rows):
        y = y0 + k
        if y >= im.h:
            break
        for x in range(im.w):
            if BAYER[y % 4][x % 4] < share * 16:
                im.p[y][x] = hx(above)


def sky():
    im = Img(4, SKY_H)
    for i, y0 in enumerate(SKY_TOPS):
        y1 = SKY_TOPS[i + 1] if i + 1 < len(SKY_TOPS) else SKY_H
        for y in range(y0, y1):
            for x in range(4):
                im.p[y][x] = hx(SKY[i])
        if i:
            blend_rows(im, y0, SKY[i - 1])
    return im


def wrap_put(im, x, y, c):
    im.put(x % im.w, y % im.h, c)


ST_W, ST_H = 167, 128                               # the stars' tile (it repeats both ways; its foot on the horizon)


def stars():
    """Stars strewn over a tile of the sky: most small and dim, a few brighter, fewer down towards the hills."""
    im = Img(ST_W, ST_H)
    rnd = random.Random(23)
    placed = []
    for _ in range(5000):
        if len(placed) >= 58:
            break
        x, y = rnd.randrange(ST_W), rnd.randrange(ST_H - 4)
        if rnd.random() < (y / ST_H) ** 2 * .85:
            continue
        if any(math.hypot(min(abs(x - a), ST_W - abs(x - a)), min(abs(y - b), ST_H - abs(y - b))) < 8 for a, b in placed):
            continue
        placed.append((x, y))
        r = rnd.random()
        if r < .5:
            wrap_put(im, x, y, '#56619e')
        elif r < .8:
            wrap_put(im, x, y, '#9aa6e0')
        elif r < .93:
            wrap_put(im, x, y, '#e8eeff')
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                wrap_put(im, x + dx, y + dy, '#454f8a')
        else:
            wrap_put(im, x, y, '#fff6dc')
    return im


TW_W, TW_H = 211, 128                               # the twinkling stars' tile: four frames of it, one under another
TWINKLE = ((19, 22, 0), (74, 8, 2), (131, 37, 1), (186, 15, 3), (47, 61, 3), (160, 74, 0), (100, 88, 2), (6, 95, 1))
LOOKS = (
    {(0, 0): '#ffffff', (1, 0): '#fff6dc', (-1, 0): '#fff6dc', (0, 1): '#fff6dc', (0, -1): '#fff6dc',
     (2, 0): '#8f9ce0', (-2, 0): '#8f9ce0', (0, 2): '#8f9ce0', (0, -2): '#8f9ce0'},
    {(0, 0): '#fff6dc', (1, 0): '#8f9ce0', (-1, 0): '#8f9ce0', (0, 1): '#8f9ce0', (0, -1): '#8f9ce0'},
    {(0, 0): '#b8c2f0'},
    {(0, 0): '#fff6dc', (1, 0): '#8f9ce0', (-1, 0): '#8f9ce0', (0, 1): '#8f9ce0', (0, -1): '#8f9ce0'},
)


def twinkle():
    """A few bright stars, each going through four looks (a cross of light, a smaller one, a dot, the small cross again)
    at its own turn: four frames one under another (the page shows them in turn)."""
    im = Img(TW_W, TW_H * 4)
    for f in range(4):
        for x, y, phase in TWINKLE:
            for (dx, dy), c in LOOKS[(f + phase) % 4].items():
                im.put((x + dx) % TW_W, f * TW_H + y + dy, c)
    return im


# ------------------------------------------------------------------ the far hills
# Snowy hills far off along the horizon, two rows of them, the slopes towards the light paler, the far row fainter in
# the night air; at their feet a row of small firs dark against them, snow on their boughs (plaza.fir's, in the
# night). A tile that repeats across, its foot on the horizon.
HL_W, HL_H = 256, 64
HILL_ROWS = (
    # how high, its waves (how many across, how high), the tones: shade, body, lit, rim
    (34, ((2, 8.0), (3, 4.5), (5, 2.5), (9, 1.2), (14, .6)), ('#283467', '#2e3b70', '#36447b', '#45548c')),
    (17, ((3, 5.0), (4, 3.0), (7, 2.0), (11, 1.0), (17, .5)), ('#2c3970', '#34427a', '#3f4e88', '#55659c')),
)


def wave(x, w, parts, seed):
    t = 2 * math.pi * x / w
    return sum(a * math.sin(n * t + seed * (i + 1)) for i, (n, a) in enumerate(parts))


def hills():
    im = Img(HL_W, HL_H)
    foot = HL_H - 1
    for row, (base, parts, tones) in enumerate(HILL_ROWS):
        top = [foot - base - wave(x, HL_W, parts, 1.7 + row * 2.3) for x in range(HL_W)]
        shade_, body, lit, rim = (hx(c) for c in tones)
        for x in range(HL_W):
            t0 = round(top[x])
            rise = top[(x - 2) % HL_W] - top[(x + 2) % HL_W]                # >0: rising to the right, a slope to the light
            for y in range(t0, foot + 1):
                k = y - t0
                v = rise * .45 - k * .05 + (BAYER[y % 4][x % 4] / 16 - .5) * .5
                c = lit if v > .5 else body if v > -.45 else shade_
                if k == 0:
                    c = rim if rise > -.6 else body
                im.p[y][x] = c
    import plaza
    rnd = random.Random(8)
    x = 2
    while x < HL_W:                                                      # the firs at their feet
        tall = rnd.choice((8, 9, 10, 12, 13, 15))
        f = far_tint(plaza.fir(rnd.randint(1, 999), tall, True))
        y = foot + 1 - f.h + rnd.choice((0, 0, 1))
        for dx in (-HL_W, 0, HL_W):
            im.paste(f, x + dx - f.w // 2, y)
        x += rnd.randint(3, 8) + (rnd.randint(8, 18) if rnd.random() < .22 else 0)
    for x in range(HL_W):                                                # the field's far edge at their feet
        im.p[foot][x] = hx('#4a5a98')
        if (x * 7) % 5 < 2:
            im.p[foot - 1][x] = hx('#4a5a98')
    return im


def far_tint(im):
    """A fir far off at night: its greens nearly the hills' blue, its snow pale."""
    out = Img(im.w, im.h)
    for y in range(im.h):
        for x in range(im.w):
            c = im.p[y][x]
            if not c[3]:
                continue
            v = sum(c[:3]) / 3
            if c[:3] == LINE[:3]:
                out.p[y][x] = hx('#161e46')
            elif v > 200:
                out.p[y][x] = hx('#6676b2' if v > 240 else '#52619e')
            else:
                out.p[y][x] = hx('#202b5c' if v > 90 else '#1b2554')
    return out


# ------------------------------------------------------------------ the snow on the ground
# The clearing's snow from the horizon down (a tile that repeats across; the page's colour under it, its last row's):
# pale under the night out by the trees, deeper blue towards us, out of every light; soft drifts over it, paler where
# they rise to the light, bluer in their hollows; a few glints; here and there a dry stalk through it.
GR_W, GR_H = 192, 150
GROUND = ((0, '#4d5d9b'), (3, '#5868a8'), (10, '#6070b2'), (40, '#5b6bac'), (58, '#5464a5'), (74, '#4d5c9c'),
          (90, '#465593'), (106, '#404e8b'), (122, '#3a4783'), (138, '#35417b'))
GROUND_UNDER = '#35417b'


def wnoise(x, y, size, w, seed=0):
    """Smooth value noise in [0, 1] that wraps round every `w` pixels across (`w` a multiple of `size`)."""
    n = w // size

    def at(i, j):
        return (((i % n) * 73856093) ^ (j * 19349663) ^ (seed * 83492791)) % 1009 / 1008
    gx, gy = x / size, y / size
    i, j = math.floor(gx), math.floor(gy)
    fx, fy = gx - i, gy - j
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    top = at(i, j) + (at(i + 1, j) - at(i, j)) * fx
    bot = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * fx
    return top + (bot - top) * fy


def ground():
    im = Img(GR_W, GR_H)
    tone = []
    for i, (y0, c) in enumerate(GROUND):
        y1 = GROUND[i + 1][0] if i + 1 < len(GROUND) else GR_H
        tone += [i] * (y1 - y0)
    for y in range(GR_H):
        for x in range(GR_W):
            i = tone[y]
            if i and y - GROUND[i][0] < 3 and BAYER[y % 4][x % 4] < (3 - (y - GROUND[i][0])) * 4:
                i -= 1                                                    # (each band dithered into the one over it)
            # the drifts: wide low swells (the ground is seen from low down: they are long across, short down)
            n = wnoise(x, y * 3.2, 32, GR_W, 3) * .65 + wnoise(x, y * 3.2, 16, GR_W, 9) * .35
            lift = (n - .5) * 2.6 + (BAYER[y % 4][x % 4] / 16 - .5) * .8
            c = hx(GROUND[i][1])
            if lift > .55:
                c = blend(c, '#a8b6ea', .22 if lift < 1.1 else .34)
            elif lift < -.6:
                c = blend(c, '#1e2858', .16 if lift > -1.1 else .26)
            im.p[y][x] = c
    rnd = random.Random(4)
    for _ in range(70):                                                  # glints, more far off than near
        y = int(rnd.random() ** 1.6 * (GR_H - 2)) + 1
        x = rnd.randrange(GR_W)
        im.p[y][x] = blend(im.p[y][x], '#ffffff', .45 if rnd.random() < .75 else .8)
    for _ in range(12):                                                  # dry stalks through the near snow
        x, y = rnd.randrange(GR_W), rnd.randrange(80, GR_H - 2)
        n = rnd.randint(2, 4)
        lean = rnd.choice((-1, 0, 1))
        for j in range(n):
            im.p[y - j][(x + (lean if j == n - 1 else 0)) % GR_W] = hx('#262a48' if j < n - 1 else '#32365a')
        im.p[y + 1][x % GR_W] = blend(im.p[y + 1][x % GR_W], '#1e2858', .3)
    return im


# ------------------------------------------------------------------ the trees round the clearing
# Snowy pines, big and near, on both sides (drawn as camp.tall_pine draws the Forest's: tiers of boughs, each over the
# one under it), at night against the sky: the snow lying on each tier where the one over it leaves it open, lit on the
# side to the light, its foot uneven; under each tier its shadow.
PINE_N = ('#152c3e', '#1d374c', '#0b1826')                          # the boughs at night: body, lit, the shadow under
BARK_N = ('#3a2a2c', '#4e3834', '#2a1e22')
SNOWS = (N_SNOW_L, N_SNOW, N_SNOW_D, N_SNOW_DD)
BANK = ('#6070b2', '#7080c0', '#8090cc')                            # the snow round a trunk: the ground's, its lit top


def snow_pine(seed, tall, half, line='#060a16', tiers=None):
    """A pine heavy with snow, its foot at the bottom middle of its picture. With few `tiers` (3), wide and low: a fir."""
    rnd = lcg(seed)
    w = int(half * 2) + 10
    im = Img(w, tall + 3)
    cx, foot = w // 2, tall + 1
    trunk = rect(cx - 2, foot - 18, cx + 1, foot) | rect(cx - 3, foot - 2, cx + 2, foot)
    paint(im, trunk, BARK_N[0])
    paint(im, {(x, y) for x, y in trunk if x < cx - 1}, BARK_N[1])
    paint(im, {(x, y) for x, y in trunk if x > cx}, BARK_N[2])
    n = tiers or max(4, round((tall - 14) / 14))
    bodies = []
    for k in range(n):
        t = k / (n - 1)
        bottom = foot - 10 - k * (tall - 16) / n + (next(rnd) - .5) * 2
        top = bottom - (tall - 16) / n * 2.3
        hw = half * (1 - t * .82) * (.92 + next(rnd) * .16)
        lean = (next(rnd) - .5) * 1.6
        dl, dr = 1.0 + hw * .12 + next(rnd), 1.0 + hw * .12 + next(rnd)
        pts = [(cx + .5, top), (cx - hw * .5, bottom - hw * .45), (cx - hw + lean, bottom + dl), (cx - hw * .72, bottom + .2),
               (cx - hw * .45, bottom + 1.3), (cx - hw * .15, bottom + .2), (cx + .5, bottom + 1.1), (cx + hw * .2 + 1, bottom + .3),
               (cx + hw * .5 + 1, bottom + 1.3), (cx + hw * .75 + 1, bottom + .3), (cx + hw + 1 + lean, bottom + dr),
               (cx + hw * .5 + 1, bottom - hw * .45)]
        bodies.append(poly(pts))
    shown, over = [None] * n, set()
    for k in range(n - 1, -1, -1):                                       # what each tier shows under those over it
        shown[k] = bodies[k] - over
        over |= bodies[k]
    for k in range(n):                                                  # (painted from the bottom tier up)
        body = bodies[k]
        paint(im, body, PINE_N[0])
        paint(im, {(x, y) for x, y in body if x < cx - 1 and (x + y) % 2 == 0}, PINE_N[1])
        paint(im, {(x, y) for x, y in body if (x, y + 1) not in body}, PINE_N[2])
    for k in range(n):                                                  # the snow on each tier, under the one over it
        body = bodies[k]
        tops = {}
        for x, y in shown[k]:
            tops[x] = min(tops.get(x, y), y)
        for x, y0 in tops.items():
            depth = 2 + (1 if (x * 7 + k * 3) % 5 < 2 else 0) + (1 if x <= cx else 0)
            for j in range(depth):
                y = y0 + j
                if (x, y) in shown[k] and (x, y + 1) in body:
                    lit = x <= cx + (1 if (x + y) % 2 else 0)
                    im.put(x, y, SNOWS[0] if j == 0 and lit else SNOWS[1] if lit else SNOWS[2] if j == 0 else SNOWS[3])
    paint(im, rect(cx, foot - tall + 1, cx, foot - tall + 2), PINE_N[0])     # the spire, snow on its tip
    im.put(cx, foot - tall + 1, SNOWS[0])
    im = outline(im, line)
    # snow banked round the trunk's foot, in the clearing's own snow (it stands in it), its top catching the light
    bank = {(x, y) for x, y in ell(cx - .5, foot + .4, 3.2 + half * .12, 1.7) if y >= foot - 1}
    paint(im, bank, BANK[0])
    paint(im, {(x, y) for x, y in bank if (x, y - 1) not in bank}, BANK[1])
    paint(im, {(x, y) for x, y in bank if (x, y - 1) not in bank and x < cx - 2}, BANK[2])
    return fit(im)[0]


TREES_W, TREES_H = 150, 190                         # each side's group: its feet on the bottom row
TREES_IN = 22                                       # the x of the group's inner edge trunk, from its inner side


def trees(side):
    """A group of snowy pines and a fir on one side of the clearing (drawn for the right: the left is the same, mirrored,
    other seeds)."""
    im = Img(TREES_W, TREES_H)
    seeds = (11, 23, 41, 5) if side == 'r' else (7, 19, 31, 13)
    spec = ((96, 180, 30, seeds[0], 6, None), (136, 140, 24, seeds[1], 3, None), (58, 92, 30, seeds[2], 8, 4),
            (TREES_IN, 160, 26, seeds[3], 0, None))
    for x, tall, half, seed, back, tiers in spec:                       # (`back`: its foot that much further off)
        t = snow_pine(seed, tall, half, tiers=tiers)
        im.paste(t, x - t.w // 2, TREES_H - t.h - back)
    return im if side == 'r' else flip(im)


# ------------------------------------------------------------------ the stage
# Everything round the snowman in one picture as big as the middle of the clearing: the shop behind on the right, the
# lantern post on the left, the snowman in the middle; in the snow the trails where its balls were rolled, footprints
# from the shop's door, the window's warm light, shadows. The page puts the snowman's foot (FX, FY) on the ground line
# in the middle of the screen. The trees just behind (back.png), the hero, the lantern's glow and what moves on the
# shop's roof (roof.png: the smoke, the lights) are pictures of their own, placed from here too (the script prints where).
SW, SH = 240, 112
FX, FY = 120, 84
COTTAGE_AT = (FX + 12, FY - 16 - COTTAGE_FOOT)       # the cottage's top left
POST_AT = (FX - 55 - LP_FOOT[0], FY - 8 - LP_FOOT[1])
HERO_STAND = (FX - 27, FY + 2)                       # the hero's feet
DEPTH = .34                                          # the ground seen from low down: a step towards us is this much down

TRAIL, TRAIL_IN, TRAIL_GRASS = '#4e5d9a', '#475590', '#34485c'      # a rolled trail: the snow packed thin, deeper in its middle, grass
TRAIL_RIM, TRAIL_LEE = '#7686c4', '#3c4882'                     # its banks: the far one lit, the near one in shadow
PRINT, PRINT_LIT = '#3e4b86', '#6e7ebf'                         # a footprint: its hollow, its lit far edge


def bezier(pts, n):
    """Points along a curve through `pts` (a quadratic or cubic Bezier), `n` of them."""
    out = []
    for i in range(n + 1):
        t = i / n
        q = list(pts)
        while len(q) > 1:
            q = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for a, b in zip(q, q[1:])]
        out.append(q[0])
    return out


def trail(im, pts, w0, w1, seed):
    """Where a snowball was rolled: a lane across the snow growing wider as the ball grew (`w0` to `w1` across), the
    snow taken up off it, thinnest down its middle (a blade of grass through it here and there); low banks pushed up
    along its sides, the far one catching the light."""
    path = bezier(pts, 80)
    mid = {}
    for i, (x, y) in enumerate(path):
        w = w0 + (w1 - w0) * (i / 80) ** .8
        ry = max(.8, w / 2 * DEPTH * 1.3)
        for q in ell(x, y, w / 2, ry):
            d = math.hypot((q[0] + .5 - x) / (w / 2), (q[1] + .5 - y) / ry)
            mid[q] = min(mid.get(q, 9), d)
    rnd = random.Random(seed)
    for x, y in mid:
        if (x, y - 1) not in mid:
            im.put(x, y - 1, TRAIL_RIM)
        if (x, y + 1) not in mid:
            im.put(x, y + 1, TRAIL_LEE)
    for (x, y), d in sorted(mid.items()):
        inner = d < .5 or (d < .7 and (x + y) % 2 == 0)
        grass = d < .45 and rnd.random() < .07
        im.put(x, y, TRAIL_GRASS if grass else TRAIL_IN if inner else TRAIL)
    return set(mid)


def footprints(im, pts, n, stride=4.2, size=(2, 1)):
    """Steps along a curve: two rows of small hollows, left foot, right foot, each with its far edge lit."""
    path = bezier(pts, 200)
    dist = [0.0]
    for (ax, ay), (bx, by) in zip(path, path[1:]):
        dist.append(dist[-1] + math.hypot(bx - ax, (by - ay) / DEPTH))
    k = 0
    for i in range(1, len(path)):
        if dist[i] < (k + .5) * stride or k >= n:
            continue
        (ax, ay), (bx, by) = path[i - 1], path[i]
        dx, dy = bx - ax, (by - ay) / DEPTH
        m = math.hypot(dx, dy) or 1
        side = 1 if k % 2 else -1
        x, y = bx - dy / m * side * 1.1, by + dx / m * side * 1.1 * DEPTH
        w, h = size
        x0, y0 = round(x - w / 2), round(y)
        paint(im, rect(x0, y0, x0 + w - 1, y0 + h - 1), PRINT)
        paint(im, rect(x0, y0 - 1, x0 + w - 1, y0 - 1), PRINT_LIT)
        k += 1


def shadow(im, cx, cy, rx, ry, a=95):
    """A soft shadow on the snow, its rim dithered (see-through, over whatever snow is there)."""
    core = ell(cx, cy, rx * .7, ry * .7)
    for x, y in ell(cx, cy, rx, ry):
        if (x, y) in core or (x + y) % 2 == 0:
            if 0 <= x < im.w and 0 <= y < im.h and im.p[y][x][3] < a:
                im.p[y][x] = (24, 30, 70, a)


def stage():
    im = Img(SW, SH)
    # the trails: the bottom ball's sweeping in from the front on the right, the middle one's from the left, the head's
    trail(im, ((FX + 66, FY + 19), (FX + 46, FY + 30), (FX + 18, FY + 19), (FX + 6, FY + 4)), 5, 17, 1)
    trail(im, ((FX - 70, FY - 5), (FX - 52, FY - 13), (FX - 28, FY - 7), (FX - 8, FY - 2)), 4, 12, 2)
    # footprints: out of the shop's door and round to the snowman, and the hero's from round its front to where they stand
    footprints(im, ((COTTAGE_AT[0] + 15, FY - 14), (FX + 20, FY - 4), (FX + 16, FY + 10), (FX + 2, FY + 12)), 9)
    footprints(im, ((FX - 2, FY + 13), (FX - 14, FY + 14), (FX - 20, FY + 7), (HERO_STAND[0] + 2, HERO_STAND[1] + 3)), 5)
    footprints(im, ((FX - 112, FY + 26), (FX - 80, FY + 20), (FX - 50, FY + 12), (HERO_STAND[0] - 6, HERO_STAND[1] + 2)), 12, 4.6, (3, 1))
    # the window's warm light lying out on the snow before the shop, and the door's, faint
    wx = COTTAGE_AT[0] + WINDOW[0]
    pool(im, wx + 1, FY - 13, ((5, .34), (10, .24), (16, .14), (23, .07)), .3)
    pool(im, COTTAGE_AT[0] + 15, FY - 14, ((4, .16), (8, .08)), .3)
    # shadows on the snow, away from the lantern
    shadow(im, FX + 5, FY, 15, 2.6)
    shadow(im, HERO_STAND[0] + 3, HERO_STAND[1], 8, 1.6)
    shadow(im, POST_AT[0] + LP_FOOT[0] + 4, FY - 8, 6, 1.4, 80)
    c = cottage()
    im.paste(c, *COTTAGE_AT)
    for x in range(COTTAGE_AT[0] + 1, COTTAGE_AT[0] + 49):               # snow banked against its foot
        y = COTTAGE_AT[1] + COTTAGE_FOOT - 1 - (1 if x % 7 < 4 else 0)
        if not (COTTAGE_AT[0] + 6 <= x <= COTTAGE_AT[0] + 25):          # (not before the door: dug out)
            for yy in range(y, COTTAGE_AT[1] + COTTAGE_FOOT + 1):
                im.put(x, yy, N_SNOW_D if yy > y else N_SNOW)
    im.paste(lantern_post(), *POST_AT)
    man = night(snowman(), .3)
    warm(man, -10, 4, 48, .2)
    im.paste(man, FX - SM_X, FY - SM_FOOT)
    for x in range(FX - 12, FX + 13):                                    # the snow pushed up round its foot
        u = (x + .5 - FX) / 12.5
        h = round(1.6 * (1 - u * u))
        for k in range(h):
            im.put(x, FY - k, N_SNOW if k == h - 1 else N_SNOW_D)
    return im


# what moves on the shop's roof, in one picture (one layer on the page): the smoke from the chimney and the lights under
# the eaves, in SMOKE_F frames side by side (the lights change every third frame: lit by turns as on the map)
ROOF_AT = (COTTAGE_AT[0] + EAVES[0], COTTAGE_AT[1] + CHIMNEY[1] - SMOKE_AT[1])      # the frame's top left on the stage
ROOF_W = COTTAGE_AT[0] + CHIMNEY[0] - SMOKE_AT[0] + SMOKE_W - ROOF_AT[0]
ROOF_H = COTTAGE_AT[1] + EAVES[2] + 4 - ROOF_AT[1]


def roof():
    lights, lw = eaves_lights()
    out = Img(ROOF_W * SMOKE_F, ROOF_H)
    for f in range(SMOKE_F):
        x0 = f * ROOF_W
        out.paste(smoke(f), x0 + COTTAGE_AT[0] + CHIMNEY[0] - SMOKE_AT[0] - ROOF_AT[0], 0)
        out.paste(crop(lights, (f // 3) % 2 * lw, 0, (f // 3) % 2 * lw + lw - 1, lights.h - 1),
                  x0 + COTTAGE_AT[0] + EAVES[0] - ROOF_AT[0], COTTAGE_AT[1] + EAVES[2] - ROOF_AT[1])
    return out


# the trees just behind the stage (their own picture, under it: same across as the stage, its foot BACK_FOOT rows
# over the snowman's): a tall pine and a fir behind the shop, a pine and a fir out past the lantern (a fir: a pine of
# few, wide tiers)
BACK_H = 170
BACK_FOOT = 20


def back_trees():
    im = Img(SW, BACK_H)
    for x, tall, half, seed, tiers in ((FX - 98, 118, 22, 17, None), (FX - 74, 74, 24, 29, 4), (FX + 76, 132, 24, 3, None),
                                       (FX + 48, 84, 27, 37, 4)):
        t = snow_pine(seed, tall, half, tiers=tiers)
        im.paste(t, x - t.w // 2, BACK_H - t.h)
    return im


def pool(im, cx, cy, rings, ry_k=1.0, colour=GLOW):
    """Light laid on the snow in rings: [(radius, alpha)] from the middle out, each ring's edge dithered into the next.
    `ry_k` squashes them (a pool on the ground)."""
    c = col(colour)
    for y in range(im.h):
        for x in range(im.w):
            d = math.hypot(x + .5 - cx, (y + .5 - cy) / ry_k)
            for r, alpha in rings:
                if d <= r or (d <= r + 1.6 and (x + y) % 2 == 0):
                    a = round(alpha * 255)
                    if a > im.p[y][x][3]:
                        im.p[y][x] = c[:3] + (a,)
                    break


# ------------------------------------------------------------------ the snow falling
# The game's snowfall (snowfall.py: flakes strewn at random over a see-through tile, never two too close), drawn again
# here in three sizes of tile that do not divide each other: far (single dots, slow), middle, near (bigger, faster).
FALL = (((97, 113), 16, ('dot', 'dot', 'small'), 5), ((131, 149), 9, ('dot', 'small', 'small'), 17),
        ((173, 191), 6, ('small', 'cross', 'cross'), 29))


def snowfall(i):
    import snowfall as sf
    size, n, looks, seed = FALL[i]
    return sf.tile(size, n, looks, seed)


# ------------------------------------------------------------------ the near corners
FG_W, FG_H = 90, 40


def foreground(side):
    """Close to us in a bottom corner, out of every light: a drift of snow rising into the corner, its crest catching
    the sky's light, a snowy bush half under it and dry stalks of grass through it. Drawn for the left ('l'); the right
    is the same mirrored, other seeds."""
    rnd = random.Random(61 if side == 'l' else 67)
    im = Img(FG_W, FG_H)
    top = []
    for x in range(FG_W):
        u = x / FG_W
        top.append(FG_H - 4 - 26 * (1 - u) ** 1.8 - 2.2 * math.sin(u * 9 + (0 if side == 'l' else 2)) * (1 - u))
    drift = {(x, y) for x in range(FG_W) for y in range(FG_H) if y >= top[x]}
    # a bush half buried, its snow on top
    import bigtrees
    bush = bigtrees.forest_bush(0 if side == 'l' else 3, True)
    bush = night(bush, .72)
    bx = 10 if side == 'l' else 16
    by = round(top[bx + bush.w // 2]) - bush.h + 6
    im.paste(bush, bx, by)
    paint(im, drift, '#2a3466')
    for x, y in drift:
        k = y - round(top[x])
        if k <= 0:
            im.put(x, y, '#5868a6')
        elif k == 1:
            im.put(x, y, '#46559a' if (x + y) % 2 else '#3a4886')
        elif k < 5 and BAYER[y % 4][x % 4] < (5 - k) * 3:
            im.put(x, y, '#323d74')
    out = outline(im, '#151a3a')
    # stalks: dry grass standing up out of the drift, thin, bent, a crumb of snow caught on some (laid on after the line)
    for k in range(11):
        x0 = rnd.randint(28, 80)
        tall = rnd.randint(5, 12)
        lean = rnd.uniform(-.3, .4)
        base = round(top[x0]) + 1
        for j in range(tall):
            x = round(x0 + lean * j * (j / tall))
            out.put(x, base - j, '#262a4e' if j < tall * .6 else '#363a62')
        if k % 3 == 0:
            out.put(round(x0 + lean * (tall - 1) * ((tall - 1) / tall)), base - tall, N_SNOW_DD)
    return out if side == 'l' else flip(out)


# ------------------------------------------------------------------ the northern lights (step 3)
# Curtains of green and teal light hanging over the hills: each a bright wavy lower edge, rays going up from it, fading
# to blue and to nothing; the lights fold along it. Four frames one under another (the page shows them in turn: the
# curtains ripple) of a tile that repeats across (and drifts slowly).
AU_W, AU_H, AU_F = 240, 76, 4
AURORA = ((.0, '#c8ffd8'), (.1, '#7af0a8'), (.3, '#3fd890'), (.55, '#28b8a8'), (.8, '#2a78b0'))


def aurora():
    im = Img(AU_W, AU_H * AU_F)
    rnd = random.Random(12)
    rays = [rnd.random() for _ in range(AU_W)]
    for f in range(AU_F):
        ph = f / AU_F * 2 * math.pi
        for c, (base, amp, height, bright, seed) in enumerate(((52, 7, 40, 1.0, 1.1), (36, 5, 28, .7, 3.7))):
            for x in range(AU_W):
                t = 2 * math.pi * x / AU_W
                edge_y = base + amp * math.sin(2 * t + seed) + amp * .45 * math.sin(5 * t + seed * 2 + ph) + 1.2 * math.sin(11 * t + ph * 2)
                fold = .55 + .45 * math.sin(3 * t + seed + ph * .5) * math.sin(7 * t - seed)
                h = height * (.55 + .45 * rays[(x + c * 37) % AU_W]) * (.7 + .3 * fold)
                strength = bright * max(.15, fold)
                for y in range(max(0, int(edge_y - h)), int(edge_y) + 2):
                    u = (edge_y - y) / h                                   # 0 at the edge, 1 at the rays' tops
                    if u < -.06:
                        continue
                    u = min(1.0, max(0.0, u))
                    a = strength * (1 - u) ** 1.3 * (1.0 if u > .04 else 1.15)
                    a = math.floor(a * 6 + BAYER[y % 4][x % 4] / 16) / 6       # (in steps, dithered between)
                    if a <= 0:
                        continue
                    colour = next(cc for uu, cc in reversed(AURORA) if u >= uu)
                    alpha = round(min(1.0, a) * 190)
                    old = im.p[f * AU_H + y][x]
                    if alpha > old[3]:
                        im.p[f * AU_H + y][x] = hx(colour, alpha)
    return im


# ------------------------------------------------------------------ looking at the props
def contact(out_dir):
    os.makedirs(out_dir, exist_ok=True)
    bg = '#7f90cc'
    man = snowman()
    sheet([man, night_props(man)], 2, pad=4, bg=bg).save(os.path.join(out_dir, 'snowman.png'), 8)
    hf = hero_frames()
    sheet([crop(hf, f * HERO_W, 0, f * HERO_W + HERO_W - 1, HERO_H - 1) for f in range(IDLE_FRAMES)], 8, pad=2, bg=bg).save(
        os.path.join(out_dir, 'hero.png'), 8)
    sheet([cottage_day(), cottage(), lantern_post()], 3, pad=4, bg='#3a4a80').save(os.path.join(out_dir, 'cottage.png'), 6)
    rf = roof()
    sheet([crop(rf, f * ROOF_W, 0, f * ROOF_W + ROOF_W - 1, ROOF_H - 1) for f in range(SMOKE_F)], 6, pad=2, bg='#2a3358').save(
        os.path.join(out_dir, 'roof.png'), 4)
    rb = robin()
    sheet([crop(rb, f * RB_W, 0, f * RB_W + RB_W - 1, RB_H - 1) for f in range(4)], 4, pad=2, bg=bg).save(
        os.path.join(out_dir, 'robin.png'), 12)


def night_props(im):
    return night(im, .3)


def pictures():
    return {
        'sky': sky(),
        'stars': stars(),
        'twinkle': twinkle(),
        'hills': hills(),
        'ground': ground(),
        'trees-l': trees('l'),
        'trees-r': trees('r'),
        'back': back_trees(),
        'stage': stage(),
        'glow': lantern_glow(),
        'roof': roof(),
        'hero': hero_frames(),
        'robin': night(robin(), .25),
        'snow-1': snowfall(0),
        'snow-2': snowfall(1),
        'snow-3': snowfall(2),
        'fg-l': foreground('l'),
        'fg-r': foreground('r'),
        'aurora': aurora(),
    }


def places():
    """Where css/loading-snow.css puts the stage's own layers: their top left in the stage's pixels."""
    gx, gy = POST_AT[0] + LP_GLASS[0], POST_AT[1] + LP_GLASS[1]
    return {'glow': (gx - GLOW_AT[0], gy - GLOW_AT[1]), 'roof': ROOF_AT,
            'hero': (HERO_STAND[0] - HERO_FOOT[0], HERO_STAND[1] - HERO_FOOT[1]),
            'robin': (FX - RB_FOOT[0] - 1, FY - SM_FOOT + HAT_TOP - 1 - RB_FOOT[1])}


def build(sheet_dir=None):
    made = pictures()
    os.makedirs(OUT, exist_ok=True)
    for old in os.listdir(OUT):
        if old.endswith('.png') and old[:-4] not in made:
            os.remove(os.path.join(OUT, old))
    total = 0
    for name, im in made.items():
        path = im.save(os.path.join(OUT, f'{name}.png'))
        total += os.path.getsize(path)
    if sheet_dir:
        contact(sheet_dir)
    sizes = ', '.join(f'{n} {im.w}x{im.h}' for n, im in made.items())
    print(f'loading_snow: {len(made)} pictures, {total} bytes: {sizes}')
    print('on the stage (css/loading-snow.css): ' + ', '.join(f'{n} {x},{y}' for n, (x, y) in places().items()))
    return made


if __name__ == '__main__':
    args = sys.argv[1:]
    build(args[args.index('--sheet') + 1] if '--sheet' in args else None)
