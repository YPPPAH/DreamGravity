"""Night life (js/game/night.js nightLife, T.night.life): the pictures of it.

  assets/icon/moon.png      9 x 9: a gold crescent moon, the mark of what changes at night (the Forest's and the
                            fishing tags, the Library's line), outlined as the other small icons (star, crown)
  assets/plaza/firefly.png  a strip of 4 frames of 23 x 19: four fireflies drifting in a faint dithered light, each a bright core with a cross
                            of yellow green round it and a dark green ring at its corners; one of them dims in turn
                            (drawn over the night's dark: they light themselves)
  assets/night/moonleaf.png a strip of 4 frames of 15 x 16: a moonleaf plant of three silver blue leaves with white veins
                            (the card's leaf, small) on a tuft, in a faint dithered moonlight that breathes, a white
                            glint going round its leaves (picked in the Forest at night: T.night.life.moonleaf)
  assets/night/moth.png     a strip of 4 frames of 27 x 21: two pale moths outlined dark going round a lamp's light,
                            their wings open and shut by turns (the Plaza's street lamps, the outpost's lanterns: T.night.life.moths)
  assets/night/star.png     a strip of 2 frames of 45 x 22: a shooting star, its white head low on the left with a
                            cross of light that twinkles, its tail fading up to the right in yellow, then blue, then
                            dithered out (it crosses the sky over the Lake and the River: T.night.life.stars)
(assets/night/: a folder of their own, so that no scene's build clears them out with its old pictures.)

python3 tools/art/nightlife.py [--preview DIR]: also a zoomed contact sheet to look at.
"""
import os
import sys
from px import Img, D, check, hx, sheet, blend

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')

MOON = check('moon', [
    "...DDDD..",
    "..DWyyyD.",
    ".DWyDDD..",
    "DWyD.....",
    "DyyD.....",
    "DyyD.....",
    ".DyoDDD..",
    "..DyoooD.",
    "...DDDD..",
], 9)
MOON_PAL = {'D': hx(D), 'W': hx('#fff6c8'), 'y': hx('#ffd24a'), 'o': hx('#e89a2c')}

# the fireflies' paths: where each is in each frame, and the frame it is dim in
FLIES = [
    {'at': [(5, 7), (6, 6), (7, 7), (6, 8)], 'dim': 2},
    {'at': [(16, 4), (16, 5), (15, 6), (15, 5)], 'dim': 0},
    {'at': [(11, 13), (12, 14), (13, 13), (12, 12)], 'dim': 3},
    {'at': [(18, 11), (17, 12), (17, 11), (18, 10)], 'dim': 1},
]
CORE, ARM, RING, DIM = hx('#fffbd6'), hx('#d6f25a'), hx('#4f7a1e'), hx('#a8c83a')
HALO = hx('#d6f25a', 70)            # the light they give round them, faint (dithered)
FW, FH, FRAMES = 23, 19, 4


def moon():
    im = Img(9, 9)
    im.blit(MOON, MOON_PAL, 0, 0)
    return im


def fireflies():
    im = Img(FW * FRAMES, FH)
    for f in range(FRAMES):
        ox = f * FW
        # the faint light round the swarm, the same each frame: dithered, every other pixel in the middle half,
        # one in four further out (an oval)
        for y in range(FH):
            for x in range(FW):
                d = ((x - 11) / 11.5) ** 2 + ((y - 9) / 9.5) ** 2
                if (d <= 0.3 and (x + y) % 2 == 0) or (d <= 1 and x % 2 == 0 and y % 2 == 0):
                    im.put(ox + x, y, HALO)
        for fly in FLIES:
            x, y = fly['at'][f]
            if fly['dim'] == f:
                im.put(ox + x, y, DIM)
                continue
            for dx, dy in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
                im.put(ox + x + dx, y + dy, RING)
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                im.put(ox + x + dx, y + dy, ARM)
            im.put(ox + x, y, CORE)
    return im


# ---- moonleaf: the card's leaf (assets/art/moonleaf.png: silver blue, white veins) made a small plant
LEAF = check('moonleaf', [
    ".......o.......",
    "......oLo......",
    ".....oLvLo.....",
    ".....oLvlo.....",
    ".....oLvlo.....",
    ".oo..olvdo..oo.",
    "oLLo..odo..oLLo",
    "oLvLo..s..oLvLo",
    ".olvLo.s.oLvlo.",
    "..olvdosodvlo..",
    ".....oosoo.....",
    ".......sS......",
    ".......sS......",
    ".....gGsSGg....",
    "...gGGgGGgGGg..",
    "....gggggggg...",
], 15)
LEAF_PAL = {'o': hx('#1c2650'), 'L': hx('#d8f2ff'), 'v': hx('#ffffff'), 'l': hx('#9fd2f2'), 'd': hx('#5b8fc8'),
            's': hx('#5fa88e'), 'S': hx('#2f6a5a'), 'g': hx('#2f5a3a'), 'G': hx('#4f8a4a')}
LEAF_HALO = hx('#9fd8ff', 80)          # its own light round it, faint (dithered as the fireflies')
LW, LH = 15, 16
# the glint going round its leaves, one place a frame (white core, pale cross), and how wide the light is each frame
GLINT = [(7, 2), (12, 7), (2, 7), (7, 4)]
BREATH = [1.0, 1.12, 1.0, 0.9]


def moonleaf():
    im = Img(LW * FRAMES, LH)
    for f in range(FRAMES):
        ox = f * LW
        k = BREATH[f]
        for y in range(LH):
            for x in range(LW):
                d = ((x - 7) / (7.5 * k)) ** 2 + ((y - 7) / (8 * k)) ** 2
                if (d <= 0.35 and (x + y) % 2 == 0) or (d <= 1 and x % 2 == 0 and y % 2 == 0):
                    im.put(ox + x, y, LEAF_HALO)
        for y, row in enumerate(LEAF):
            for x, ch in enumerate(row):
                if ch != '.':
                    im.put(ox + x, y, LEAF_PAL[ch])
        gx, gy = GLINT[f]
        im.put(ox + gx, gy, hx('#ffffff'))
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if LEAF[gy + dy][gx + dx] in 'Llvd.' if 0 <= gy + dy < LH and 0 <= gx + dx < LW else False:
                im.put(ox + gx + dx, gy + dy, hx('#bff0ff'))
    return im


# ---- moths round a lamp: two of them, a frame each a quarter of the way round, their wings open, then shut; outlined
# dark, so that they read on the lamp's light and on snow alike
MOTH_OPEN = ["oo.b.oo", "oWWbWWo", ".owbwo.", "..o.o.."]
MOTH_SHUT = ["..o.o..", ".oWbWo.", "..obo..", "...o..."]
MOTH_PAL = {'o': hx('#2a1a10'), 'W': hx('#fff1c8'), 'w': hx('#d8b070'), 'b': hx('#6a4630')}
MW, MH = 27, 21
# where each moth's middle is in each frame (round the light in the middle, 13, 10, wide enough to go round a street
# lamp's head rather than over its glass), and whether its wings are open
MOTHS = [
    {'at': [(3, 9), (13, 3), (23, 10), (14, 17)], 'open': [True, False, True, False]},
    {'at': [(21, 16), (6, 16), (5, 4), (21, 4)], 'open': [False, True, False, True]},
]


def moths():
    im = Img(MW * FRAMES, MH)
    for f in range(FRAMES):
        ox = f * MW
        for m in MOTHS:
            cx, cy = m['at'][f]
            grid = MOTH_OPEN if m['open'][f] else MOTH_SHUT
            for y, row in enumerate(grid):
                for x, ch in enumerate(row):
                    if ch != '.':
                        im.put(ox + cx - 3 + x, cy - 2 + y, MOTH_PAL[ch])
    return im


# ---- a shooting star: its head low on the left, its tail up to the right (it flies down to the left); long, so that it
# is seen crossing a whole map on a wide screen
SW, SH = 45, 22
TAIL = [hx('#ffffff'), hx('#fff6c8'), hx('#ffe88a'), hx('#ffd24a'), hx('#bfe0ff'), hx('#8ab4f0'), hx('#5a7ad0')]
HEAD = (5, 16)                           # the top left pixel of its white core of two by two


def star():
    im = Img(SW * 2, SH)
    hx0, hy0 = HEAD
    n = 38                               # the tail's length
    tone = lambda i, more=0: TAIL[min(len(TAIL) - 1, more + i * len(TAIL) // (n + 1))]
    for f in range(2):
        ox = f * SW
        # the tail: from the head up to the right, three pixels thick near it, then two, then one, then dotted out
        for i in range(1, n + 1):
            x = hx0 + 1 + i
            y = hy0 - round(i * 15 / n)
            if i > 26 and (i + f) % 2:   # (its far end dithered, the dots shifting a pixel a frame: it shimmers)
                continue
            im.put(ox + x, y, tone(i))
            if i <= 20:
                im.put(ox + x, y + 1, tone(i, 1))
            if i <= 9:
                im.put(ox + x, y - 1, tone(i, 2))
        # the head: a white core of two by two in a ring of pale yellow, and a cross of light, longer in the second frame
        for dx, dy in ((-1, 0), (-1, 1), (2, 0), (2, 1), (0, -1), (1, -1), (0, 2), (1, 2)):
            im.put(ox + hx0 + dx, hy0 + dy, hx('#fff6c8'))
        arm = 3 if f == 0 else 5
        for d in range(2, arm + 1):
            c = hx('#ffe88a') if d <= 3 else hx('#ffe88a', 160)
            for dx, dy in ((-d, 0), (-d, 1), (1 + d, 0), (1 + d, 1), (0, -d), (1, -d), (0, 1 + d), (1, 1 + d)):
                if (dx, dy) in ((-d, 1), (1 + d, 1), (1, -d), (1, 1 + d)) and d > 2:
                    continue             # (past the ring the arms are one pixel wide)
                im.put(ox + hx0 + dx, hy0 + dy, c)
        for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)):
            im.put(ox + hx0 + dx, hy0 + dy, hx('#ffffff'))
    return im


def main():
    m, ff = moon(), fireflies()
    m.save(os.path.join(ROOT, 'assets', 'icon', 'moon.png'))
    ff.save(os.path.join(ROOT, 'assets', 'plaza', 'firefly.png'))
    os.makedirs(os.path.join(ROOT, 'assets', 'night'), exist_ok=True)
    leaf, moth, shoot = moonleaf(), moths(), star()
    leaf.save(os.path.join(ROOT, 'assets', 'night', 'moonleaf.png'))
    moth.save(os.path.join(ROOT, 'assets', 'night', 'moth.png'))
    shoot.save(os.path.join(ROOT, 'assets', 'night', 'star.png'))
    if '--preview' in sys.argv:
        out = sys.argv[sys.argv.index('--preview') + 1]
        frames = []
        for f in range(FRAMES):
            fr = Img(FW, FH, '#232a50')
            for y in range(FH):
                for x in range(FW):
                    c = ff.get(f * FW + x, y)
                    if c[3]:
                        fr.put(x, y, blend('#232a50', c, c[3] / 255))
            frames.append(fr)
        mb = Img(9, 9, '#232a50')
        mb.paste(m)
        sheet([mb] + frames, 5, bg='#3a3f58').save(os.path.join(out, 'nightlife-art.png'), scale=12)

        def on_dark(strip, n, w, h, bg='#232a50'):
            out_ = []
            for f in range(n):
                fr = Img(w, h, bg)
                for y in range(h):
                    for x in range(w):
                        c = strip.get(f * w + x, y)
                        if c[3]:
                            fr.put(x, y, blend(bg, c, c[3] / 255))
                out_.append(fr)
            return out_
        sheet(on_dark(leaf, FRAMES, LW, LH, '#1e2a3a') + on_dark(moth, FRAMES, MW, MH) + on_dark(shoot, 2, SW, SH, '#141a36'), 4, bg='#3a3f58').save(
            os.path.join(out, 'nightlife-new.png'), scale=12)


if __name__ == '__main__':
    main()
