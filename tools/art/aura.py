"""The fire aura round a player who found a treasure in the last hour (js/ui/world.js setAura): a strip
of four frames of gold flames, drawn behind the hero (20x28, js/data/hero.js) with its feet on the strip's bottom middle.
Python 3 standard library only. Run: python3 tools/art/aura.py (writes assets/world/aura.png)."""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from px import Img, hx  # noqa: E402

W, H, FRAMES = 34, 40, 4
EDGE = hx('#ff8a1a', 235)       # the flames' orange edge (seen on snow as on grass)
GOLD = hx('#ffd24a', 225)
DEEP = hx('#fff2a0', 170)       # the bright core, mostly behind the hero
SPARK = hx('#fff6c8', 255)


def frame(f):
    img = Img(W, H)
    mid = (W - 1) / 2
    tops = []
    for x in range(W):
        dx = (x - mid) / (W / 2)
        if abs(dx) >= 1:
            tops.append(None)
            continue
        body = H * (0.30 + 0.42 * math.cos(dx * math.pi / 2) ** 1.4)          # the flames' height over the column
        tongue = 3.2 * math.sin(x * 1.35 + f * math.pi / 2) + 1.6 * math.sin(x * 0.55 - f * math.pi / 2)
        tops.append(int(round(H - body - tongue)))
    for x, top in enumerate(tops):
        if top is None:
            continue
        dx = (x - mid) / (W / 2)
        bottom = H - 1 - int(round(2.5 * dx * dx))
        for y in range(max(0, top), bottom + 1):
            edge = y - top < 2 or bottom - y < 1 or tops[x - 1] is None or (x + 1 < W and tops[x + 1] is None) \
                or (x > 0 and tops[x - 1] is not None and y < tops[x - 1]) or (x + 1 < W and tops[x + 1] is not None and y < tops[x + 1])
            img.put(x, y, EDGE if edge else GOLD if y - top < 5 else DEEP)
    # sparks rising over the flames, a different few each frame
    for i in range(3):
        x = int((i * 9 + f * 5) % (W - 6)) + 3
        y = (tops[x] or H) - 3 - ((f + i) % 3) * 2
        if 0 <= y < H:
            img.put(x, y, SPARK)
    return img


def build():
    strip = Img(W * FRAMES, H)
    for f in range(FRAMES):
        fr = frame(f)
        for y in range(H):
            for x in range(W):
                c = fr.get(x, y)
                if c[3]:
                    strip.put(f * W + x, y, c)
    return strip


if __name__ == '__main__':
    out = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'world', 'aura.png')
    build().save(out)
    build().save('/tmp/claude-1000/-home-openclaw-ty2/fd54e824-ae8b-4635-a15b-61afc87e593e/scratchpad/aura-big.png', 8)
    print('aura', W, H, FRAMES)
