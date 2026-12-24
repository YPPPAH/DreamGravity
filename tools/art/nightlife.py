"""Night life (js/game/night.js nightLife, T.night.life): the pictures of it.

  assets/icon/moon.png      9 x 9: a gold crescent moon, the mark of what changes at night (the Forest's and the
                            fishing tags, the Library's line), outlined as the other small icons (star, crown)
  assets/plaza/firefly.png  a strip of 4 frames of 23 x 19: four fireflies drifting in a faint dithered light, each a bright core with a cross
                            of yellow green round it and a dark green ring at its corners; one of them dims in turn
                            (drawn over the night's dark: they light themselves)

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


def main():
    m, ff = moon(), fireflies()
    m.save(os.path.join(ROOT, 'assets', 'icon', 'moon.png'))
    ff.save(os.path.join(ROOT, 'assets', 'plaza', 'firefly.png'))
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


if __name__ == '__main__':
    main()
