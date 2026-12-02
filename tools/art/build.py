#!/usr/bin/env python3
"""Redraws every image the game uses, plus contact sheets for looking at them.

    python3 tools/art/build.py

Writes native-size PNGs under assets/ (the game scales them up in CSS) and 4x contact sheets
under build/sheets/ (ignored by git). Python 3 standard library only.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import creatures_air      # noqa: E402
import creatures_earth    # noqa: E402
import creatures_fire     # noqa: E402
import creatures_water    # noqa: E402
import frames             # noqa: E402
import icons              # noqa: E402
import items              # noqa: E402
import packs              # noqa: E402
import scenes             # noqa: E402
import sprite as _sprite   # noqa: E402
from px import Img, hx, sheet  # noqa: E402

ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
ASSETS = os.path.join(ROOT, 'assets')
SHEETS = os.path.join(ROOT, 'build', 'sheets')

# One row per element: five creatures, the first equipment and blessing, then the second batch of items.
ORDER = [
    'ember_fox', 'fire_salamander', 'cinder_moth', 'fire_ant', 'lava_toad', 'sun_lion', 'torch', 'hearth_blessing',
    'coal_gauntlet', 'ash_cloak', 'phoenix_plume', 'fury_blessing', 'cinder_blessing',
    'river_otter', 'reef_crab', 'snapping_turtle', 'pond_frog', 'pike', 'tide_orca', 'coral_shield', 'tide_blessing',
    'shell_blade', 'kelp_wrap', 'tidal_trident', 'feast_blessing', 'mend_blessing',
    'wild_boar', 'stag_beetle', 'burrow_mole', 'badger', 'hedgehog', 'moss_bear', 'oak_club', 'root_blessing',
    'stone_helm', 'thorn_whip', 'ironbark_shield', 'thorn_blessing', 'stone_blessing',
    'gale_hawk', 'storm_owl', 'dragonfly', 'dusk_bat', 'cloud_swift', 'thunder_eagle', 'feather_cloak', 'gale_blessing',
    'talon_blade', 'cloud_charm', 'storm_crown', 'rally_blessing', 'finish_blessing',
]


# Silhouettes for the index: while a picture is drawn, remember every pixel a sprite was pasted on.
_mask = None
_onto = _sprite.Sprite.onto


def _recording_onto(self, scene, dx=0, dy=0):
    if _mask is not None:
        for y, row in enumerate(self.img.p):
            for x, p in enumerate(row):
                if p[3] and 0 <= x + dx < 48 and 0 <= y + dy < 36:
                    _mask[y + dy][x + dx] = True
    return _onto(self, scene, dx, dy)


_sprite.Sprite.onto = _recording_onto
_blit = Img.blit


def _recording_blit(self, grid, pal_, ox, oy, scale=1, flip=False):
    if _mask is not None and (self.w, self.h) == (48, 36):
        for gy, row in enumerate(grid):
            for gx, ch in enumerate(row[::-1] if flip else row):
                if ch == '.':
                    continue
                for dy in range(scale):
                    for dx in range(scale):
                        x, y = ox + gx * scale + dx, oy + gy * scale + dy
                        if 0 <= x < 48 and 0 <= y < 36:
                            _mask[y][x] = True
    return _blit(self, grid, pal_, ox, oy, scale, flip)


Img.blit = _recording_blit


def main():
    global _mask
    for sub in ('art', 'sil', 'frame', 'icon', 'pack'):
        os.makedirs(os.path.join(ASSETS, sub), exist_ok=True)
    os.makedirs(SHEETS, exist_ok=True)
    cards = {}
    for mod in (creatures_fire, creatures_water, creatures_earth, creatures_air, items):
        cards.update(mod.CARDS)
    missing = [c for c in ORDER if c not in cards]
    extra = [c for c in cards if c not in ORDER]
    if missing or extra:
        sys.exit(f'card list mismatch: missing {missing}, unexpected {extra}')

    arts = {}
    sils = {}
    for cid in ORDER:
        _mask = [[False] * 48 for _ in range(36)]
        img = cards[cid]()
        if (img.w, img.h) != (48, 36) or not img.opaque():
            sys.exit(f'{cid}: picture must be 48x36 and fully opaque')
        img.save(os.path.join(ASSETS, 'art', f'{cid}.png'))
        arts[cid] = img
        sil = Img(48, 36, hx('#262b47'))
        count = 0
        for y in range(36):
            for x in range(48):
                if _mask[y][x]:
                    sil.put(x, y, hx('#0b0d1a'))
                    count += 1
        if count < 60:
            sys.exit(f'{cid}: no subject found for its silhouette ({count} pixels)')
        sil.save(os.path.join(ASSETS, 'sil', f'{cid}.png'))
        sils[cid] = sil
    _mask = None

    fr = {}
    for name, _ in frames.TIERS:
        img = frames.frame(name)
        x0, y0, x1, y1 = frames.WIN
        solid = sum(1 for y in range(y0, y1 + 1) for x in range(x0, x1 + 1) if img.p[y + frames.OY][x + frames.OX][3])
        if (img.w, img.h) != (72, 94) or solid:
            sys.exit(f'frame {name}: must be 72x94 with a clear picture window ({solid} pixels are not clear)')
        img.save(os.path.join(ASSETS, 'frame', f'{name}.png'))
        fr[name] = img

    back = frames.card_back()
    back.save(os.path.join(ASSETS, 'card-back.png'))

    ic = icons.build()
    for name, img in ic.items():
        img.save(os.path.join(ASSETS, 'icon', f'{name}.png'))

    pk = packs.build()
    for name, img in pk.items():
        img.save(os.path.join(ASSETS, 'pack', f'{name}.png'))

    # ---- contact sheets
    def framed(picture, frame):
        im = Img(72, 94)
        im.paste(picture, 12, 23)
        im.paste(frame)
        return im

    sheet([arts[c] for c in ORDER], 13, labels=ORDER).save(os.path.join(SHEETS, 'arts.png'), 4)
    sheet([framed(arts[c], fr['common']) for c in ORDER], 13, labels=ORDER).save(os.path.join(SHEETS, 'cards.png'), 4)
    sheet([sils[c] for c in ORDER], 13, labels=ORDER).save(os.path.join(SHEETS, 'sils.png'), 4)
    neutral = scenes.neutral()
    sheet([framed(neutral, fr[n]) for n, _ in frames.TIERS] + [back], 6,
          labels=[n for n, _ in frames.TIERS] + ['card-back']).save(os.path.join(SHEETS, 'frames.png'), 4)
    names = sorted(ic)
    sheet([ic[n] for n in names], 8, pad=4, labels=[n.replace('kind-', 'k-') for n in names], cell=(28, 16)).save(os.path.join(SHEETS, 'icons.png'), 4)
    pn = list(pk)
    sheet([pk[n] for n in pn], 6, labels=pn).save(os.path.join(SHEETS, 'packs.png'), 4)

    print(f'{len(arts)} pictures 48x36, {len(fr)} frames 72x94, card back 72x94, {len(ic)} icons, {len(pk)} packs 40x52')
    print('sheets in', SHEETS)


if __name__ == '__main__':
    main()
