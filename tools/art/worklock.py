"""The padlock on a work window's things to pick that the place does not make yet (js/ui/screens/river.js
lockedPick, css/work.css .work-lock): iron shackle, brass body with a keyhole, a dark outline. 12 x 14."""
import os
from px import Img

LOCK = [
    '...kkkkkk...',
    '..kSsssSSk..',
    '.kSk....kSk.',
    '.kSk....kSk.',
    '.kSk....kSk.',
    'kkkkkkkkkkkk',
    'kYyyyyyyyyOk',
    'kYyyyyyyyyOk',
    'kYyyykkyyyOk',
    'kYyyykkyyyOk',
    'kYyyyykyyyOk',
    'kYyyyyyyyyOk',
    'kOOOOOOOOOOk',
    'kkkkkkkkkkkk',
]
PAL = {'k': '#1a1214', 'S': '#b8bcc4', 's': '#e8ecf0', 'Y': '#fff0a0', 'y': '#e8b830', 'O': '#a8761a'}

def picture():
    im = Img(12, 14)
    im.blit(LOCK, PAL, 0, 0)
    return im

if __name__ == '__main__':
    out = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'icon', 'lock.png')
    picture().save(out)
    print('wrote', out)
