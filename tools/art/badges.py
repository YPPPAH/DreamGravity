"""Badge plates: the little plate a player wears by their name, one for each badge (js/game/sheet.js BADGES).

The player picks one of the badges they have on their own profile; it shows by their name over their head
in the world and by their lines in the chat, and on the profile itself (js/game/sheet.js wornBadge, js/ui/badges.js).

A plate is an enamel tile in a gold rim: the enamel in the badge's colour (BADGES, below), its picture
inlaid on it in white, lit from the top left, outlined in the set's dark:

    rim     gold, its top and left edges lit, its bottom and right edges in shadow, cut at the corners
    enamel  the badge's colour, a lighter top row and a darker bottom row (a little dome)
    picture 7 x 7 at most, white with a grey shade on its lower right; a few keep their own colours
            (gems on a crown, a ribbon, a chip's red, a rainbow card's face); dark on the lightest enamels

All 13 x 13, clear round them; the game shows them at 2x by a name and in the chat (26 px), at 3x among a
profile's badges (39 px).

    python3 tools/art/badges.py [sheet.png]     writes assets/badge/<id>.png (sheet.png: all of them, 8x, to look at)
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from px import D, Img, blend, check, col, hx, sheet  # noqa: E402
from world import outline  # noqa: E402

OUT = os.path.join(HERE, '..', '..', 'assets', 'badge')
SIZE = 11                                   # the plate, rim included (13 with the outline)

# the rim: lit, base, shade
GOLD = ('#fff1a0', '#ffd24a', '#c8901a')
# the picture's own tones: white, its shade, and its deepest (a pip of an eye, a door)
INK = {'W': '#ffffff', 'L': '#c8d0e4', 'k': '#2a2440'}


def tone(c, k):
    """`c` lighter (k > 0, toward white) or darker (k < 0, toward the set's night blue)."""
    return blend(col(c), col('#ffffff') if k > 0 else col('#141a2c'), abs(k))


def cells(n):
    """The plate's pixels: a square cut at its four corners."""
    return {(x, y) for y in range(n) for x in range(n) if min(x, n - 1 - x) + min(y, n - 1 - y) >= 1}


def ring(pts):
    return {(x, y) for x, y in pts if any((x + dx, y + dy) not in pts for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))}


# ------------------------------------------------------------------ the pictures, 7 x 7 at most
# W white, L its shade, k its deepest; other letters are the picture's own colours (PICS' third part)
PICS = {
    # a boss: the Elder's crown, three tall points, gems on its band (as over a head when a boss is beaten)
    'elder': (["W..W..W", "WW.W.WW", "WWWWWWW", "WrWbWrW", "LLLLLLL"], {'r': '#e0402a', 'b': '#3f8cff'}),
    # a treasure: the treasure's crown (as over a head when one is found), gold, a ruby in it, on velvet
    'crown': ([".y.y.y.", "yWyWyWy", "yyyyyyy", "yyWryny", "nnnnnnn"], {'y': '#ffd24a', 'W': '#fff6c8', 'n': '#c8861e', 'r': '#e0402a'}),
    # a fish, swimming left, its tail forked
    'fish': (["..WW...", ".WWWW.W", "WkWWWWW", ".WWWLLL", "..LL..L"], {}),
    # a star, white-hot: a perfect card
    'star': (["...W...", "..WWW..", "WWWWWWW", ".WWWWL.", "..WLL..", ".WL.LL.", ".L...L."], {}),
    # a card standing up: its frame, its picture, its text; golden or rainbow (its face)
    'card': ([".WWWWW.", ".WyyyW.", ".WyWyW.", ".WyyyW.", ".WWWWW.", ".WLLLW.", ".WWWWW."], {'y': '#ffd24a', 'W': '#fff6c8'}),
    'card-rainbow': ([".WWWWW.", ".WrryW.", ".WryyW.", ".WggbW.", ".WWWWW.", ".WLLLW.", ".WWWWW."],
                     {'r': '#ff6b6b', 'y': '#ffe14a', 'g': '#7fd85a', 'b': '#6fc3ff'}),
    # an advent gift: a box, its ribbon and bow
    'gift': ([".y...y.", "..yLy..", "WWWyWWW", "WWWyWWL", "WWWyWWL", "WLLyLLL"], {'y': '#ffd24a'}),
    # First Winter: a snowflake
    'flake': (["W..W..W", ".W.W.W.", "..WWW..", "WWWWWWW", "..WWL..", ".W.L.L.", "W..L..L"], {}),
    # first on a leaderboard: a cup, its handles out
    'cup': (["WWWWWWW", "W.WWW.L", ".WWWWL.", "..WWL..", "...L...", "..WWL..", ".WWWWL."], {}),
    # first on the casino's: a chip, notched white round its rim
    'chip': (["..WrW..", ".rrrrr.", "WrWWWrW", "rrWrWrr", "WrWWWrL", ".rrrrr.", "..WrL.."], {'r': '#e0402a'}),
    # among the first three: the podium, its gold step in the middle, the silver one left, the bronze one right
    'podium': ([".......", "..YYY..", "..yyn..", "WWyyn..", "LLyynoo", "LLyynpp", "LLyynpp"],
               {'Y': '#fff1a0', 'y': '#ffd24a', 'n': '#c8861e', 'o': '#e8a060', 'p': '#a8642a'}),
    # the Hall of Firsts at the Museum: a temple, its pediment and columns
    'temple': (["...W...", ".WWWWW.", "WWWWWWL", ".W.W.L.", ".W.W.L.", ".W.W.L.", "WWWWWWL"], {}),
    # a town project to its gold mark: the town hall, a gold flag flying from its roof
    'hall': (["...Wyy.", "...Wy..", "..WWW..", ".WWWWL.", "WWWWWWL", ".WWkWL.", ".WWkWL."], {'y': '#ffd24a'}),
    # the Moss Giant: its stone head, a sapling on its crown, its eyes glowing amber
    'giant': (["..g.g..", "...g...", ".WWWWW.", "WWWWWWL", "WaWWaWL", "WWWWWWL", ".LWWLL."], {'g': '#9cce52', 'a': '#ffb84a'}),
    # an item at the top of its upgrades: an anvil, a spark flying off it
    'anvil': (["....y..", "...y.y.", "WWWWWW.", ".WWWWWL", "...WL..", "..WWLL.", ".WWWLLL"], {'y': '#ffd24a'}),
    # the families' crests (tools/art/icons.py CRESTS), inlaid
    'hunters': (["....W.W", "...W.W.", "..W.W.W", ".W.W.W.", "W.W.W..", ".L.L...", "L.L...."], {}),
    'wings': (["W.....W", "WW...WW", "LWW.WWL", ".LWWWL.", "..LWL..", "...L...", "......."], {}),
    'sea': ([".W.W.W.", ".W.W.W.", ".WWWWW.", "...W...", "...W...", "...W...", "...L..."], {}),
    'shells': (["..WWW..", ".WLWLW.", "WLWLWLW", "WLWLWLL", ".WLWLL.", ".LLLLL.", "..LLL.."], {}),
    'bugs': ([".W...W.", "..WWW..", ".WWkWW.", "WWWkWWL", "WWWkWWL", ".WWkWL.", "..L.L.."], {}),
    'scales': (["..WWW..", ".WWkWW.", "WWWkWWL", "WWWkWWL", "WWWkWWL", ".WWkWL.", "..LLL.."], {}),
    'beasts': (["W.....W", "WW...WW", ".WWWWW.", ".WkWkW.", ".WWWWL.", "..WLL..", "..LLL.."], {}),
}

# id: (enamel, picture), in the order of js/game/sheet.js BADGES
BADGES = {
    'cave-boss': ('#8a94b0', 'elder'),
    'forest-boss': ('#4a9a3a', 'elder'),
    'giant': ('#1f6f66', 'giant'),
    'fish-lake': ('#4aa8ff', 'fish'),
    'fish-river': ('#3ab89a', 'fish'),
    'treasure': ('#8a1c2a', 'crown'),
    'perfect': ('#e8ecf4', 'star'),
    'golden': ('#3a3f6a', 'card'),
    'rainbow': ('#3a3f6a', 'card-rainbow'),
    'forged': ('#5f677d', 'anvil'),
    'advent': ('#c8382a', 'gift'),
    'first-winter': ('#6fc3ff', 'flake'),
    'champion': ('#ffd24a', 'cup'),
    'high-roller': ('#8a4fc8', 'chip'),
    'deepest': ('#3a6ae8', 'cup'),
    'deep-three': ('#7a8ac8', 'podium'),
    'museum-first': ('#a8406a', 'temple'),
    'town-gold': ('#b8742a', 'hall'),
    'family-hunters': ('#e0702a', 'hunters'),
    'family-wings': ('#7ab8e8', 'wings'),
    'family-sea': ('#2f7fd0', 'sea'),
    'family-shells': ('#c8905a', 'shells'),
    'family-bugs': ('#6ab84a', 'bugs'),
    'family-scales': ('#3a9a6a', 'scales'),
    'family-beasts': ('#8a5a30', 'beasts'),
}
# enamels too light for a white picture: it is inlaid dark instead (its shade a step lighter)
DARK_INK = {'perfect': '#4a5068', 'champion': '#8a5a10', 'first-winter': '#2f6fa8'}


def plate(bid):
    enamel, pic = BADGES[bid]
    grid, own = PICS[pic]
    n = SIZE
    pts = cells(n)
    rim = ring(pts)
    field = pts - rim
    im = Img(n + 2, n + 2)
    for (x, y) in pts:
        if (x, y) in rim:
            lit = (x - 1, y) not in pts or (x, y - 1) not in pts
            shade = (x + 1, y) not in pts or (x, y + 1) not in pts
            c = GOLD[0] if lit and not shade else GOLD[2] if shade and not lit else GOLD[1]
        else:
            base = col(enamel)
            c = tone(base, .3) if (x, y - 1) not in field else tone(base, -.25) if (x, y + 1) not in field else base
        im.put(x + 1, y + 1, c)
    # the picture, in the middle of the enamel
    w = max(len(r) for r in grid)
    check(bid, grid, w)
    ox = (n - w) // 2 + 1
    oy = (n - len(grid)) // 2 + 1
    ink = dict(INK)
    if bid in DARK_INK:
        ink = {'W': hx(DARK_INK[bid]), 'L': tone(DARK_INK[bid], -.35), 'k': col('#ffffff')}
    for gy, row in enumerate(grid):
        for gx, ch in enumerate(row):
            if ch == '.':
                continue
            c = own[ch] if ch in own else ink[ch]
            im.put(ox + gx, oy + gy, c)
    # a glint on the rim's lit corner
    im.put(2, 2, '#ffffff')
    return outline(im, D)


def main():
    os.makedirs(OUT, exist_ok=True)
    items = []
    for bid in BADGES:
        im = plate(bid)
        im.save(os.path.join(OUT, f'{bid}.png'))
        items.append(im)
    if len(sys.argv) > 1:
        sheet(items, 7, pad=4, labels=[b.split('-')[-1] for b in BADGES]).save(sys.argv[1], scale=8)


if __name__ == '__main__':
    main()
