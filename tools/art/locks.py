"""The padlocks that say what opens a thing (js/ui/locks.js, css/locks.css): the work window's padlock
(tools/art/worklock.py, assets/icon/lock.png: the player's level, its keyhole) with a mark of its own in
place of the keyhole. 12 x 14 each, the same shackle, body and outline.

  lock-fish.png   a fishing hook on a body of water blue: the fishing level (the River, the rods and bait at the fish shops)
  lock-up.png     an arrow up on the brass body: a place's upgrade (the campfire's dishes, the drying shed's woods)
  lock-moon.png   a gold crescent moon on a body of night blue: open at night only (the night market by day)
  lock-mine.png   a pickaxe on a body of grey stone: the Mining level (the tool shed's pickaxes, the shaft down to the
                  mine's lower floor)
The two of their own colour tell themselves from the player's level padlock even drawn small, at one screen pixel
to an art pixel.
"""
import os
from px import Img
from worklock import LOCK, PAL

# the mark, eight wide and six high, in the body's middle (columns 2..9, rows 6..11); 'k' dark, '.' the body
MARKS = {
    'fish': [
        '......k.',
        '......k.',
        '.k....k.',
        '.kk...k.',
        '..kkkk..',
        '........',
    ],
    'up': [
        '...kk...',
        '..kkkk..',
        '.kkkkkk.',
        '...kk...',
        '...kk...',
        '........',
    ],
    'moon': [
        '...kkk..',
        '..kk....',
        '..k.....',
        '..kk....',
        '...kkk..',
        '........',
    ],
    'mine': [
        '........',
        '.kkkkkk.',
        'k..kk..k',
        '...kk...',
        '...kk...',
        '........',
    ],
}


# the body's colours (Y light edge, y body, O shade) and the mark's ('m'), where they are not the brass's
BODY = {
    'fish': {'Y': '#c8f0ff', 'y': '#58b8e8', 'O': '#2a6ea8', 'm': '#1a1214'},
    'up': {'m': '#1a1214'},
    'moon': {'Y': '#7a88d8', 'y': '#3a4490', 'O': '#232a60', 'm': '#ffe07a'},
    'mine': {'Y': '#d4cee0', 'y': '#8f88a0', 'O': '#57516a', 'm': '#1a1214'},
}


def picture(mark):
    rows = [list(r) for r in LOCK]
    for y, line in enumerate(MARKS[mark]):
        for x, ch in enumerate(line):
            rows[6 + y][2 + x] = 'm' if ch == 'k' else 'y'
    im = Img(12, 14)
    im.blit([''.join(r) for r in rows], {**PAL, **BODY[mark]}, 0, 0)
    return im


if __name__ == '__main__':
    here = os.path.dirname(__file__)
    for mark in MARKS:
        out = os.path.join(here, '..', '..', 'assets', 'icon', f'lock-{mark}.png')
        picture(mark).save(out)
        print('wrote', out)
