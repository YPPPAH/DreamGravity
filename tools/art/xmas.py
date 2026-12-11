"""Christmas lights in winter: a string of coloured bulbs under the eaves of the houses on every map, as on the
Plaza's Event Shop (plaza.eventshop) and the outpost's cottage, the bulbs lit by turns (two frames). At night
they twinkle too (js/ui/night.js: their sprites are 'lights-<place>').

    props += xmas.eaves(places, {'mill': [(13, 67, 27)]})    # a place's string(s): x0, x1 and the eave's y,
                                                            # in its own picture's pixels
    xmas.paint_on(img, [(3, 47, 30)])                       # or painted into a picture (lit, still)

Added after a map's shadows and the cells that can be walked on are worked out: a string casts no shadow
and stands in nobody's way.
"""
from world import crop, lights


def string(x0, x1):
    """The string of lights from x0 to x1 (as plaza.eventshop's: a gentle sag): (strip of 2 frames, frame width)."""
    return lights([(0, 0), (x1 - x0, 0)], sag=1.2, hook=8)


def eaves(places, spec):
    """Props for the strings of `spec` ({place id: [(x0, x1, y)]}), drawn just in front of their house."""
    out = []
    for pid, runs in spec.items():
        p = places[pid]
        for i, (x0, x1, y) in enumerate(runs):
            strip, w = string(x0, x1)
            out.append({'sprite': f'lights-{pid}' + (f'-{i}' if i else ''), 'img': strip, 'at': (p['at'][0] + x0, p['at'][1] + y),
                        'size': (w, strip.h), 'base': p['base'] + 1, 'frames': 2, 'ms': 700})
    return out


def paint_on(img, runs, frame=0):
    """The strings painted into a picture itself (their frame `frame`, 0 or 1): for a house that stands behind
    its building site until it opens, so that no string hangs over the site. Two copies, one with each frame,
    make it blink (plaza.py: the casino)."""
    img = img.copy()
    for x0, x1, y in runs:
        strip, w = string(x0, x1)
        img.paste(crop(strip, frame * w, 0, frame * w + w - 1, strip.h - 1), x0, y)
    return img
