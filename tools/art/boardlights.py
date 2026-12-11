"""Tiny lights round a leaderboard's frame: 1-pixel bulbs every few pixels, lit by turns so that they chase
round it like a scoreboard's (two frames). For the Plaza's Leaderboards, the Lake's and the River's fishing
leaderboards and the casino's board: so they look alive, a thing to look at.

    img = boardlights.lit(img, (x0, y0, x1, y1))      # the frame's outer band, in the picture's pixels
    places[pid].update(img=img, frames=2, ms=BLINK_MS)
"""
from world import strip

LIT, DIM, WHITE = '#fff1a8', '#5a3a1c', '#ffffff'      # (js/ui/night.js OWN: the same colours, lit at night)
BLINK_MS = 450


def ring(x0, y0, x1, y1, step=3):
    """Points round the rectangle's edge, clockwise from its top-left corner, `step` apart."""
    edge = ([(x, y0) for x in range(x0, x1)] + [(x1, y) for y in range(y0, y1)]
            + [(x, y1) for x in range(x1, x0, -1)] + [(x0, y) for y in range(y1, y0, -1)])
    pts = edge[::step]
    return pts[:len(pts) // 2 * 2]                  # (an even count: no two lit side by side where the ring closes)


def lit(img, box, step=3, on=LIT):
    """Two frames of the picture, its bulbs (round `box`) lit by turns (lit in `on`: white on a gold frame)."""
    pts = ring(*box, step)
    frames = []
    for f in (0, 1):
        im = img.copy()
        for i, (x, y) in enumerate(pts):
            im.put(x, y, on if i % 2 == f else DIM)
        frames.append(im)
    return strip(frames)
