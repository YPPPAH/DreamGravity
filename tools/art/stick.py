"""The joystick for walking (Settings, Moving: js/ui/moving.js, js/ui/world.js): its base and its knob, in assets/icon/.

stick-base.png, 36 x 36: a ring of dark rock, see-through inside, with a notch pointing each of the four ways.
stick-knob.png, 16 x 16: a gold knob, lit from the top left (the colours of a picked slot: tools/art/minekit.py kit_slot).
Both are shown at x3 (the base 108 px, the knob 48 px). The knob of a drag (Moving: Drag) is the same, on a base drawn
where the press began.
"""
import os
import sys

from px import Img, hx

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'icon')
LINE = hx('#1a1020')


def _d(x, y, c):
    return ((x + .5 - c) ** 2 + (y + .5 - c) ** 2) ** .5


def base():
    im = Img(36, 36)
    c, r = 18, 18
    for y in range(36):
        for x in range(36):
            d = _d(x, y, c)
            if d > r:
                continue
            if d > r - 1:
                im.put(x, y, LINE)
            elif d > r - 3:
                # the rim: lit along the top left, dark along the foot
                lit = (x + y) < 30
                im.put(x, y, hx('#5a5068') if lit else hx('#2e2838'))
            elif d > r - 4:
                im.put(x, y, hx('#14101a', 200))
            else:
                im.put(x, y, hx('#14101a', 110))
    # a notch each way: a small arrow head just inside the rim, 2 px at its tip, 6 at its foot
    notch = hx('#8a8298')
    for k in range(3):
        for j in range(-k, k + 2):
            im.put(c - 1 + j, 5 + k, notch)                 # up
            im.put(c - 1 + j, 30 - k, notch)                # down
            im.put(5 + k, c - 1 + j, notch)                 # left
            im.put(30 - k, c - 1 + j, notch)                # right
    return im


def knob():
    im = Img(16, 16)
    c, r = 8, 8
    for y in range(16):
        for x in range(16):
            d = _d(x, y, c)
            if d > r:
                continue
            if d > r - 1:
                im.put(x, y, LINE)
                continue
            # lit from the top left: highlight, body, shadow by where the pixel lies against the light
            k = (x - c + .5) * .7 + (y - c + .5) * .7
            col = '#8a5f12' if k > 3.2 else '#b8861e' if k > 1.2 else '#d9a52c' if k > -2.6 else '#ffd76b'
            im.put(x, y, hx(col))
    for x, y in ((5, 4), (4, 5), (5, 5), (6, 4)):
        im.put(x, y, hx('#fff3c4'))
    return im


def pictures():
    return {'stick-base.png': base(), 'stick-knob.png': knob()}


def build():
    for name, img in pictures().items():
        img.save(os.path.join(OUT, name))
    print('stick: 2 pictures')


if __name__ == '__main__':
    build()
