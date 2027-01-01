#!/usr/bin/env python3
"""Redraws every image the game uses, plus contact sheets for looking at them.

    python3 tools/art/build.py

Writes native-size PNGs under assets/ (the game scales them up in CSS) and contact sheets under
build/sheets/ (ignored by git). The outpost (world.py) also writes js/data/outpost.js, which tells the
game where everything in it stands. Python 3 standard library only.
"""
import functools
import importlib
import os
import sys
import types

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import frames             # noqa: E402
import icons              # noqa: E402
import scenes             # noqa: E402
import sprite as _sprite   # noqa: E402
from px import Img, hx, sheet  # noqa: E402

# The files that draw cards: each has a CARDS table, id -> function. They are loaded when asked for, so
# that tools/art/preview.py can show one card while another file is being worked on.
CARD_FILES = ('creatures_fire', 'creatures_water', 'creatures_earth', 'creatures_air', 'items', 'items_fire', 'items_water', 'items_earth', 'items_air', 'fish', 'fish_epic', 'treasures', 'materials',
              'river_fish', 'river_fish_big', 'river_finds', 'jewels', 'smelted', 'deepmine', 'deepfinds', 'relics', 'deeprelics', 'giantrelics',
              'fish_heroic', 'river_fish_heroic', 'fortune')

ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
ASSETS = os.path.join(ROOT, 'assets')
SHEETS = os.path.join(ROOT, 'build', 'sheets')
# Bigger card pictures (the user's pick of 2026-12-08: 128x96, made with Retro Diffusion): a PNG here takes
# the place of the drawn 48x36 picture in the game. The drawn one still gives the card its silhouette (what
# the index shows of a card not found yet) and its place on the sheets.
HD = os.path.join(HERE, 'hd')
HD_SIZE = (128, 96)


def hd_picture(cid):
    """The bytes of a card's bigger picture (tools/art/hd/<id>.png), checked, or None."""
    path = os.path.join(HD, f'{cid}.png')
    if not os.path.exists(path):
        return None
    with open(path, 'rb') as f:
        data = f.read()
    w, h = int.from_bytes(data[16:20], 'big'), int.from_bytes(data[20:24], 'big')
    if data[:8] != b'\x89PNG\r\n\x1a\n' or (w, h) != HD_SIZE:
        sys.exit(f'tools/art/hd/{cid}.png: must be a {HD_SIZE[0]}x{HD_SIZE[1]} PNG (it is {w}x{h})')
    return data

# One row per element: its creatures (the first six, then the ones that came later), the first equipment
# and blessing, the second batch of items, and its crafting material.
ROW = 19
ORDER = [
    'ember_fox', 'fire_salamander', 'cinder_moth', 'fire_ant', 'lava_toad', 'sun_lion',
    'coal_scorpion', 'lava_snail', 'ash_viper', 'cinder_bull', 'flame_falcon', 'torch', 'hearth_blessing',
    'coal_gauntlet', 'ash_cloak', 'phoenix_plume', 'fury_blessing', 'cinder_blessing', 'charcoal',
    'river_otter', 'reef_crab', 'snapping_turtle', 'pond_frog', 'pike', 'tide_orca',
    'moon_jelly', 'seahorse', 'ink_octopus', 'manta_ray', 'abyss_shark', 'coral_shield', 'tide_blessing',
    'shell_blade', 'kelp_wrap', 'tidal_trident', 'feast_blessing', 'mend_blessing', 'driftwood',
    'wild_boar', 'stag_beetle', 'burrow_mole', 'badger', 'hedgehog', 'moss_bear',
    'armadillo', 'rock_goat', 'timber_wolf', 'bramble_stag', 'mammoth', 'oak_club', 'root_blessing',
    'stone_helm', 'thorn_whip', 'ironbark_shield', 'thorn_blessing', 'stone_blessing', 'pebble',
    'gale_hawk', 'storm_owl', 'dragonfly', 'dusk_bat', 'cloud_swift', 'thunder_eagle',
    'sky_squirrel', 'swallowtail', 'mist_crane', 'storm_raven', 'tempest_condor', 'feather_cloak', 'gale_blessing',
    'talon_blade', 'cloud_charm', 'storm_crown', 'rally_blessing', 'finish_blessing', 'feather',
    # the creatures of the Advanced Pack (drafted with tools/art/draft.mjs), an element a row
    'spark_gecko', 'flare_hornet', 'blaze_tiger', 'scarlet_ibis', 'smoke_panther', 'inferno_ram', 'solar_scarab', 'lava_crocodile', 'magma_komodo',
    'coral_axolotl', 'frost_penguin', 'storm_marlin', 'kelp_seadragon', 'pearl_walrus', 'lantern_angler', 'aurora_beluga', 'prism_shrimp', 'glacier_narwhal',
    'thorn_porcupine', 'mud_hippo', 'granite_rhino', 'jade_mantis', 'oak_gorilla', 'geode_tortoise', 'bloom_chameleon', 'crystal_pangolin',
    'zip_hummingbird', 'drift_pelican', 'zephyr_peacock', 'storm_petrel', 'gale_frigatebird', 'paradise_bird', 'gale_quetzal',
    # the creatures of the Epic Pack (drafted with tools/art/draft.mjs, and by hand)
    'ember_drake',
    'sunfire_phoenix',
    'lava_wyrm',
    'tide_leviathan',
    'abyss_kraken',
    'coral_hippocamp',
    'frost_wyvern',
    'koi_dragon',
    'grove_treant',
    'jade_qilin',
    'sand_basilisk',
    'spore_behemoth',
    'storm_griffin',
    'cloud_pegasus',
    'sky_serpent',
    'gale_kitsune',
    'surf_dolphin',
    'coral_sea_turtle',
    'hover_kestrel',
    'cyclone_harrier',
    'harpy_eagle',
    'thunderbird',
    'clay_beaver',
    'opal_anteater',
    'geode_golem',
    'sequoia_moose',
    'ember_lynx',
    'flare_cassowary',
    'cinder_kirin',
    'flame_chimera',
    # the second Basic pair of every element, and the swan
    'aurora_swan', 'breeze_sparrow', 'squall_gull',
    'cinder_hare', 'ember_firefly',
    'reed_duck', 'tide_starfish',
    'dust_meerkat', 'leaf_ladybug',
    # the Basic and Uncommon items, an element a row
    'ember_dagger', 'magma_plate', 'kindle_blessing', 'flame_lash', 'pyre_blessing', 'blaze_blessing',
    'pearl_ring', 'wave_buckler', 'spring_blessing', 'frost_spear', 'frost_blessing', 'rain_blessing',
    'flint_axe', 'bark_vest', 'boulder_blessing', 'crystal_mace', 'quake_blessing', 'bastion_blessing',
    'sky_bow', 'cloud_cape', 'updraft_blessing', 'lightning_rod', 'storm_blessing', 'squall_blessing',
    'elemental_totem',
    # five of every rarity (items_fire.py ...): an element's equipment, then its blessings
    'ember_ring', 'cinder_boots', 'firebrand', 'sun_amulet', 'lava_greaves', 'volcano_hammer', 'obsidian_shield', 'flame_helm',
    'sunfire_staff', 'dragon_fang', 'salamander_mail', 'sunstone_bow', 'ember_crown',
    'flare_blessing', 'ember_blessing', 'smoke_blessing', 'bonfire_blessing', 'sear_blessing', 'spark_blessing',
    'inferno_blessing', 'ashfall_blessing', 'scald_blessing', 'phoenix_blessing', 'sunfire_blessing', 'dragon_blessing',
    'volcano_blessing', 'molten_blessing',
    'coral_dagger', 'seal_cloak', 'harpoon', 'shell_helm', 'tide_amulet', 'anchor_flail', 'turtle_shield', 'diver_helm', 'frost_bow', 'abyss_blade', 'pearl_mail', 'kraken_whip', 'coral_crown',
    'bubble_blessing', 'wave_blessing', 'brook_blessing', 'riptide_blessing', 'shark_blessing', 'eddy_blessing', 'glacier_blessing', 'monsoon_blessing', 'hail_blessing', 'abyss_blessing', 'kraken_blessing', 'pearl_blessing', 'tsunami_blessing', 'siren_blessing',
    'antler_knife', 'moss_boots', 'granite_maul', 'root_bracers', 'pine_shield', 'jade_sword', 'boulder_shield', 'stag_helm', 'thorn_bow', 'mountain_axe', 'golem_plate', 'geode_staff', 'oak_crown',
    'moss_blessing', 'mud_blessing', 'rubble_blessing', 'grove_blessing', 'oak_blessing', 'tremor_blessing', 'bramble_blessing', 'geode_blessing', 'golem_blessing', 'titan_blessing', 'peak_blessing', 'quartz_blessing', 'rift_blessing', 'verdant_blessing',
    'quill_dagger', 'wing_boots', 'storm_spear', 'sky_amulet', 'cloud_helm', 'thunder_axe', 'gale_shield', 'hawk_helm', 'zephyr_staff', 'tempest_blade', 'griffin_mail', 'storm_bow', 'wing_mantle',
    'breeze_blessing', 'feather_blessing', 'swift_blessing', 'gust_blessing', 'thunder_blessing', 'cloud_blessing', 'cyclone_blessing', 'zephyr_blessing', 'soar_blessing', 'tempest_blessing', 'bolt_blessing', 'aurora_blessing', 'halo_blessing', 'vortex_blessing',
    'candy_cane', 'forge_charm', 'frost_stag', 'ginger_golem', 'yule_boar', 'holly_robin', 'peppermint_blade', 'yule_blessing',
    # the fish caught at the Lake (fish.py), by rarity: common, basic, uncommon, rare, superior; then
    'minnow', 'perch', 'bluegill', 'roach', 'smelt',
    'trout', 'carp', 'bass', 'bream', 'tench',
    'catfish', 'salmon', 'eel', 'zander', 'koi',
    'sturgeon', 'muskie', 'mahseer', 'golden_trout', 'paddlefish',
    'arapaima', 'alligator_gar', 'taimen', 'tigerfish', 'sawfish',
    # epic, fish of fantasy (fish_epic.py), and the treasures (treasures.py)
    'starlight_koi', 'glacier_pike', 'storm_eel', 'abyss_angler', 'sunscale_dragonfish',
    # heroic, the Lake's grandest fish of fantasy (fish_heroic.py, 2026-12-30)
    'crowned_carp', 'aurora_sturgeon', 'phoenix_koi', 'moonveil_ray', 'lake_leviathan',
    'sunken_crown', 'tide_pearl', 'drowned_idol',
    # what is shaken out of stones, trees and bushes and fished up at the Lake (materials.py), a row a
    # place: Material, Uncommon, Rare, Epic; then the treasures of the land (treasures.py)
    'cobblestone', 'gravel', 'sand', 'clay', 'flint', 'coal', 'copper_ore', 'iron_ore', 'tin_ore', 'salt_crystals', 'lichen',
    'gold_nugget', 'quartz', 'obsidian_shard', 'fossil', 'geode', 'ruby', 'sapphire', 'emerald', 'amethyst', 'rune_stone',
    'wood_log', 'sticks', 'leaves', 'bark', 'sapling', 'wild_apple', 'acorn', 'pine_cone', 'resin', 'vine', 'mushroom', 'finewood',
    'honeycomb', 'bird_egg', 'hardwood', 'amber', 'silk', 'heartwood', 'dryad_seed', 'petrified_wood',
    'plant_fiber', 'seeds', 'herbs', 'grass_tuft', 'thistle', 'wild_berries', 'dye_flowers', 'mint', 'wild_onion', 'thorns', 'cotton',
    'moonleaf', 'rare_petals', 'nectar', 'nightshade', 'ancient_seed', 'fairy_dust',
    'seaweed', 'reed', 'snail_shell', 'river_mud', 'sea_glass', 'fish_bone', 'river_clam', 'coral', 'ammonite', 'mermaid_scale',
    'meteorite_fragment', 'ancient_coin', 'golden_acorn', 'golden_apple', 'moonbloom', 'sunpetal',
    'golden_reel',
    # the River (river_fish.py, river_fish_big.py, river_finds.py): its fish by rarity, its finds, the fish run's creatures
    'dace', 'gudgeon', 'bleak', 'stone_loach', 'ruffe', 'chub', 'grayling', 'barbel', 'brook_trout', 'nase',
    'brown_trout', 'ide', 'burbot', 'asp', 'walleye', 'steelhead', 'huchen', 'nile_perch', 'peacock_bass', 'golden_dorado',
    'wels_catfish', 'giant_snakehead', 'mekong_catfish', 'piraiba', 'river_stingray',
    'rapids_serpent', 'moonlit_salmon', 'ember_trout', 'mossback_pike', 'crystal_gar',
    'wisp_eel', 'thunder_salmon', 'jade_arowana', 'stonejaw_catfish', 'dragon_carp',      # heroic (river_fish_heroic.py, 2026-12-30)
    'smooth_pebble', 'willow_twig', 'caddis_case', 'watercress', 'gold_flake', 'kingfisher_feather', 'river_agate',
    'bog_oak', 'beaver_tooth', 'naiad_tear', 'giant_otter', 'pink_river_dolphin', 'giant_salamander',
    'cut_quartz', 'cut_amber', 'cut_ruby', 'cut_sapphire', 'cut_emerald', 'cut_amethyst',
    'quartz_bracelet', 'amber_amulet', 'ruby_ring', 'sapphire_pendant', 'emerald_brooch', 'amethyst_studs', 'jewel_crown',
    # what the smelter makes from the mine's ore, coal, sand and clay (smelted.py)
    'copper_ingot', 'tin_ingot', 'iron_ingot', 'bronze_ingot', 'gold_ingot', 'glass', 'brick', 'silver_ingot', 'mithril_ingot',
    'cobalt_ingot', 'platinum_ingot', 'orichalcum_ingot', 'starmetal_ingot',
    # dug up on the mine's lower floor only (deepmine.py); the Small Geode a Mining level gives (deepmine.py too)
    'anthracite', 'silver_ore', 'fluorite', 'mithril_ore', 'small_geode',
    # each floor further down's own ore and rare gem (deepfinds.py)
    'cobalt_ore', 'moonstone', 'platinum_ore', 'adamantite', 'orichalcum_ore', 'sunstone', 'starmetal_ore', 'void_crystal',
    # the mine's treasures: one rock broken in a million, on any floor (treasures.py); the Swift Boots of its chests (relics.py)
    'mountain_heart', 'dragon_fossil', 'swift_boots',
    # the Giant's relics: dropped as the weekly Giant falls (giantrelics.py)
    'giant_tooth', 'moss_heart', 'earthshaker_club', 'bramble_beard', 'war_horn', 'quake_drum', 'giant_fist', 'giants_crown',
    # the travelling merchants' treasure: the Curio Dealer's, now and then (treasures.py)
    'golden_scales',
    # the deep floors' relics: from the chests of floors 3 to 6 (deeprelics.py)
    'prospectors_pan', 'miners_helmet', 'titan_gloves', 'diamond_tip', 'deep_map', 'guild_seal', 'void_lens', 'geode_charm',
    # the Fortune Stone, made at the tool shed, and its shard, found in 1 rock in 250 on any floor (fortune.py)
    'fortune_stone', 'fortune_shard',
]


# Silhouettes for the index: while a picture is drawn, remember every pixel a sprite was pasted on.
_mask = None
# The same record without what the backdrop helpers paste (a volcano, clouds, lily pads): the creature
# alone, which the outpost cuts out of its card picture for the training ring.
_subject = None
_backdrop = 0
_onto = _sprite.Sprite.onto


def _recording_onto(self, scene, dx=0, dy=0):
    if _mask is not None:
        for y, row in enumerate(self.img.p):
            for x, p in enumerate(row):
                if p[3] and 0 <= x + dx < 48 and 0 <= y + dy < 36:
                    _mask[y + dy][x + dx] = True
                    if not _backdrop:
                        _subject[y + dy][x + dx] = True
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
                            if not _backdrop:
                                _subject[y][x] = True
    return _blit(self, grid, pal_, ox, oy, scale, flip)


Img.blit = _recording_blit


def _as_backdrop(fn):
    @functools.wraps(fn)
    def wrapped(*args, **kw):
        global _backdrop
        _backdrop += 1
        try:
            return fn(*args, **kw)
        finally:
            _backdrop -= 1
    return wrapped


for _name, _fn in list(vars(scenes).items()):
    if isinstance(_fn, types.FunctionType) and _fn.__module__ == scenes.__name__:
        setattr(scenes, _name, _as_backdrop(_fn))


def all_cards(broken=None):
    """Every card's drawing function, by id. With `broken` (a dict), a file that cannot be loaded is
    noted there (file -> error) and left out; without, it stops the run."""
    cards = {}
    for name in CARD_FILES:
        try:
            cards.update(importlib.import_module(name).CARDS)
        except Exception as e:          # noqa: BLE001 (any error in a file under work)
            if broken is None:
                raise
            broken[name] = e
    return cards


def draw(cid, fn):
    """Draws one card's picture and notes where its subject is.

    Returns (picture, silhouette, subject): the silhouette is what the index shows of a card not found
    yet, and `subject` marks the pixels of the creature itself, which the outpost cuts out.
    """
    global _mask, _subject
    _mask = [[False] * 48 for _ in range(36)]
    _subject = [[False] * 48 for _ in range(36)]
    try:
        img = fn()
        mask, subject = _mask, _subject
    finally:
        _mask = _subject = None
    if (img.w, img.h) != (48, 36) or not img.opaque():
        sys.exit(f'{cid}: picture must be 48x36 and fully opaque')
    sil = Img(48, 36, hx('#262b47'))
    count = 0
    for y in range(36):
        for x in range(48):
            if mask[y][x]:
                sil.put(x, y, hx('#0b0d1a'))
                count += 1
    if count < 60:
        sys.exit(f'{cid}: no subject found for its silhouette ({count} pixels). Draw it with a Sprite and put it on the scene with .onto()')
    return img, sil, subject


def framed(picture, frame):
    """A picture in a card frame, as on a card."""
    im = Img(72, 94)
    im.paste(picture, 12, 23)
    im.paste(frame)
    return im


MAP_HEADER = """\
// The world map the campfire opens: the land around the outpost and the places on it. Everything is in
// art pixels, with (0, 0) at the top left of the land.
//
// Written by tools/art/build.py from tools/art/worldmap.py, which draws the pictures: change the map
// there, not here.
//
//   size     the land (assets/map/ground.png), [width, height]
//   places   by id: `name` as the name plate says it, and its picture (assets/map/<id>.png), drawn with
//            its top left at `at`, `size` wide and high; `open` when it can be gone to (the others are
//            coming soon). Whether the player's level lets them go is the game's business (js/ui/screens/map.js).
"""


def build_map(sheets):
    """Draws the world map, writes js/data/worldmap.js, and returns one line saying what was made."""
    import json
    import worldmap
    made = worldmap.build()
    w, h = made['size']
    ground = made['ground']
    if (ground.w, ground.h) != (w, h) or not ground.opaque():
        sys.exit(f'world map: the land must be a full {w}x{h} picture with no holes')
    os.makedirs(os.path.join(ASSETS, 'map'), exist_ok=True)
    ground.save(os.path.join(ASSETS, 'map', 'ground.png'))
    whole = ground.copy()
    lines = []
    boxes = {}
    for pid, place in made['places'].items():
        img, (x, y) = place['img'], place['at']
        if not (0 <= x and 0 <= y and x + img.w <= w and y + img.h <= h):
            sys.exit(f'world map: {pid} does not fit on the land: at {(x, y)}, {img.w}x{img.h}')
        boxes[pid] = (x, y, img.w, img.h)            # (worldmap.check has seen that the name plates have room)
        img.save(os.path.join(ASSETS, 'map', f'{pid}.png'))
        whole.paste(img, x, y)
        entry = {'name': place['name'], 'at': [x, y], 'size': [img.w, img.h], **({'open': True} if pid in worldmap.OPEN else {})}
        lines.append(f'        {json.dumps(pid)}: {json.dumps(entry, separators=(", ", ": "))}')
    # winter (tools/art/winter.py): the land under snow, ice along the lake's banks (not the sea), snow on every roof and
    # tree. The same names with -winter; the page picks them by the date (js/ui/screens/map.js).
    import winter
    px_, py_, rx, ry = worldmap.POND
    # (the Lake's water stays open in the middle, as in the Lake itself: only a rim of ice along its banks)
    pond = lambda x, y: (((x - px_ - worldmap.N0) / (rx + 4)) ** 2 + ((y - py_) / (ry + 4)) ** 2 <= 1
                         and ((x - px_ - worldmap.N0) / (rx - 5)) ** 2 + ((y - py_) / (ry - 4)) ** 2 > 1)
    # (a tree's leaves are as light as the grass: they are told apart by the tree's own colours, and stay leaves)
    from px import blend as _blend, col as _col
    from world import LEAF, LEAF_D, LEAF_DD, LEAF_L, LEAF_LL
    leafy = {tuple(_blend(_col(c), _col('#143623'), k))[:3] for c in (LEAF_DD, LEAF_D, LEAF, LEAF_L, LEAF_LL) for k in (0, .42, .5)}
    cold = winter.recolour(ground, where=lambda x, y: tuple(ground.p[y][x][:3]) not in leafy, water=False)
    cold = winter.recolour(cold, grass=False, water=False)
    cold = winter.recolour(cold, where=pond, grass=False, leaves=False, dirt=False)
    cold = winter.caps(cold, 1)
    cold.save(os.path.join(ASSETS, 'map', 'ground-winter.png'))
    wwhole = cold.copy()
    for pid, place in made['places'].items():
        img, (x, y) = place['img'], place['at']
        local = lambda xx, yy, x=x, y=y: pond(xx + x, yy + y)
        cold_ = place.get('winter', {})
        base = cold_.get('bare', img)               # (the Plaza: without its fountain, which the tree takes the place of)
        wimg = winter.recolour(base, where=lambda xx, yy, img=base: tuple(img.p[yy][xx][:3]) not in leafy, water=False)
        wimg = winter.recolour(winter.recolour(wimg, grass=False, water=False), where=local, grass=False, leaves=False, dirt=False)
        wimg = winter.caps(wimg, 1)
        for extra, (ex, ey) in cold_.get('over', []):
            wimg.paste(extra, ex, ey)
        wimg.save(os.path.join(ASSETS, 'map', f'{pid}-winter.png'))
        wwhole.paste(wimg, x, y)
    wwhole.save(os.path.join(sheets, 'worldmap-winter.png'), 4)
    # a place that has left the map, or changed its name, leaves no picture behind
    # (giant.png is not a place: the weekly Giant's figure on the map, drawn by tools/art/giant.py, js/ui/giant.js)
    keep = {'ground.png', 'ground-winter.png', 'giant.png'} | {f'{pid}{tag}.png' for pid in made['places'] for tag in ('', '-winter')}
    for name in sorted(os.listdir(os.path.join(ASSETS, 'map'))):
        if name.endswith('.png') and name not in keep:
            os.remove(os.path.join(ASSETS, 'map', name))
            print(f'removed assets/map/{name}: there is no place of that name any more')
    with open(os.path.join(ROOT, 'js', 'data', 'worldmap.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(MAP_HEADER + 'export const WORLDMAP = {\n    "size": ' + json.dumps([w, h]) + ',\n    "places": {\n' + ',\n'.join(lines) + '\n    }\n};\n')
    whole.save(os.path.join(sheets, 'worldmap.png'), 4)
    return f'world map {w}x{h}: {len(boxes)} places'


def main():
    import items
    import packs
    import world
    for sub in ('art', 'sil', 'frame', 'icon', 'pack'):
        os.makedirs(os.path.join(ASSETS, sub), exist_ok=True)
    os.makedirs(SHEETS, exist_ok=True)
    cards = all_cards()
    missing = [c for c in ORDER if c not in cards]
    extra = [c for c in cards if c not in ORDER]
    # --allow-missing: cards that are listed but not drawn yet are left out (for work in progress only)
    if extra or (missing and '--allow-missing' not in sys.argv):
        sys.exit(f'card list mismatch: missing {missing}, unexpected {extra}')
    if missing:
        print(f'NOT DRAWN YET, left out: {missing}')
    for name in sorted(os.listdir(HD)) if os.path.isdir(HD) else []:
        if name.endswith('.png') and name[:-4] not in cards:
            sys.exit(f'tools/art/hd/{name}: there is no card of that name')
    order = [c for c in ORDER if c in cards]

    arts = {}
    sils = {}
    subjects = {}
    for cid in order:
        arts[cid], sils[cid], subjects[cid] = draw(cid, cards[cid])
        hd = hd_picture(cid)
        if hd:
            with open(os.path.join(ASSETS, 'art', f'{cid}.png'), 'wb') as f:
                f.write(hd)
        else:
            arts[cid].save(os.path.join(ASSETS, 'art', f'{cid}.png'))
        sils[cid].save(os.path.join(ASSETS, 'sil', f'{cid}.png'))
    # a card that has left the list leaves no picture behind. (Only when every card was drawn: with
    # --allow-missing a card that is not there may just not be drawn yet.) Pictures drawn there by other scripts are
    # kept (NOT_CARDS: the Giant's, tools/art/giant.py, was removed by every build since 0.47.110).
    NOT_CARDS = {'moss_giant'}
    if not missing:
        for sub in ('art', 'sil', 'mini'):
            folder = os.path.join(ASSETS, sub)
            for name in sorted(os.listdir(folder)) if os.path.isdir(folder) else []:
                if name.endswith('.png') and name[:-4] not in cards and name[:-4] not in NOT_CARDS:
                    os.remove(os.path.join(folder, name))
                    print(f'removed assets/{sub}/{name}: there is no card of that name any more')

    fr = {}
    for name, _ in frames.TIERS:
        img = frames.frame(name)
        x0, y0, x1, y1 = frames.WIN
        solid = sum(1 for y in range(y0, y1 + 1) for x in range(x0, x1 + 1) if img.p[y + frames.OY][x + frames.OX][3])
        if (img.w, img.h) != (72, 94) or solid != frames.badge_pixels(name):     # (a badge may lie over a corner of the picture)
            sys.exit(f'frame {name}: must be 72x94 with a clear picture window ({solid} pixels are not clear)')
        img.save(os.path.join(ASSETS, 'frame', f'{name}.png'))
        fr[name] = img

    for tier in frames.MATERIAL_METALS:              # the Material frame of the foraged materials' higher tiers
        frames.frame(f'material_{tier}_{frames.MATERIAL_LOOK}').save(os.path.join(ASSETS, 'frame', f'material-{tier}.png'))
    for name, fn in frames.GEAR:                     # the pickaxes' own frames (Heroic, Elite; Legendary for later)
        frames.frame(fn).save(os.path.join(ASSETS, 'frame', f'{name}.png'))
    frames.confetti_strip().save(os.path.join(ASSETS, 'frame', 'event-confetti.png'))
    back = frames.card_back()
    back.save(os.path.join(ASSETS, 'card-back.png'))

    ic = icons.build()
    for name, img in ic.items():
        img.save(os.path.join(ASSETS, 'icon', f'{name}.png'))

    pk = packs.build()
    for name, img in pk.items():
        img.save(os.path.join(ASSETS, 'pack', f'{name}.png'))

    # ---- contact sheets
    sheet([arts[c] for c in order], ROW, labels=order).save(os.path.join(SHEETS, 'arts.png'), 4)
    sheet([framed(arts[c], fr['common']) for c in order], ROW, labels=order).save(os.path.join(SHEETS, 'cards.png'), 4)
    sheet([sils[c] for c in order], ROW, labels=order).save(os.path.join(SHEETS, 'sils.png'), 4)
    neutral = scenes.neutral()
    sheet([framed(neutral, fr[n]) for n, _ in frames.TIERS] + [back], 6,
          labels=[n for n, _ in frames.TIERS] + ['card-back']).save(os.path.join(SHEETS, 'frames.png'), 4)
    names = sorted(ic)
    sheet([ic[n] for n in names], 8, pad=4, labels=[n.replace('kind-', 'k-') for n in names], cell=(28, 16)).save(os.path.join(SHEETS, 'icons.png'), 4)
    pn = list(pk)
    sheet([pk[n] for n in pn], 6, labels=pn).save(os.path.join(SHEETS, 'packs.png'), 4)

    # ---- the outpost: its pictures, the creatures cut out for its training ring, and js/data/outpost.js
    import fish, fish_epic, treasures, materials, river_fish, river_fish_big, river_finds, jewels, smelted, deepmine, deepfinds, relics, deeprelics, giantrelics
    import fish_heroic, river_fish_heroic, fortune
    creatures = [c for c in order if not any(c in m.CARDS for m in (items, fish, fish_epic, treasures, materials, river_fish, river_fish_big, jewels, smelted, deepmine, deepfinds, relics, deeprelics, giantrelics, fish_heroic, river_fish_heroic, fortune))
                 and c not in river_finds.IDS]     # (fish do not spar in the ring)
    outpost = world.build(ROOT, SHEETS, {c: arts[c] for c in creatures}, {c: subjects[c] for c in creatures})
    giantrelics.save_crown(ROOT)                       # the Giant's Crown over a holder's head on the maps (js/ui/world.js)

    # ---- the world map the campfire opens
    if os.path.exists(os.path.join(HERE, 'worldmap.py')) or '--allow-missing' not in sys.argv:
        land = build_map(SHEETS)
    else:
        land = 'NOT DRAWN YET, left out: the world map'

    print(f'{len(arts)} pictures 48x36, {len(fr)} frames 72x94, card back 72x94, {len(ic)} icons, {len(pk)} packs 40x52')
    import plaza
    square = plaza.build(ROOT, SHEETS)                 # the Plaza: its pictures and js/data/plaza.js
    import townlot
    square += '; ' + townlot.build(ROOT)               # the town's lot: its marks' medals (its pictures are the Plaza's)
    import townbuilt
    square += '; ' + townbuilt.build(ROOT)[2]          # the town's buildings built for good: their pictures and js/data/townbuilt.js
    import library
    room = library.build(ROOT, SHEETS)                 # the Library's inside: its pictures and js/data/library.js
    import magicroom
    room += '; ' + magicroom.build(ROOT, SHEETS)       # the Magic shop's inside: its pictures and js/data/magicroom.js
    import museum
    room += '; ' + museum.build(ROOT, SHEETS)          # the museum's inside: its pictures and js/data/museum.js
    import casinoroom
    hall = casinoroom.build(ROOT, SHEETS)              # the casino's inside: its pictures and js/data/casino.js
    import casinoup
    hall += '; ' + casinoup.build(ROOT, SHEETS)        # its upper floor: js/data/casinoup.js
    import clothesshop
    hall += '; ' + clothesshop.build(ROOT, SHEETS)     # the clothes shop's inside: js/data/clothes.js
    import petshop
    hall += '; ' + petshop.build(ROOT, SHEETS)         # the pet shop's inside: js/data/petshop.js (and the pets' drawings, js/data/pets.js)
    import smithy
    hall += '; ' + smithy.build(ROOT, SHEETS)          # the blacksmith's inside: js/data/smithy.js
    import jeweler
    hall += '; ' + jeweler.build(ROOT, SHEETS)         # the jeweler's inside: js/data/jeweler.js
    import townhall
    hall += '; ' + townhall.build(ROOT, SHEETS)        # the town hall's inside: js/data/townhall.js (its posters: the buildings' pictures)
    import folk
    hall += '; ' + folk.build(ROOT, SHEETS)            # the townsfolk's marks over their names (js/ui/folk.js)
    import market
    hall += '; ' + market.build(ROOT, SHEETS)          # the Market's window: its price tags
    import cave
    den = cave.build(ROOT, SHEETS)                     # the Cave's inside: its pictures and js/data/cave.js
    import forest
    wood = forest.build(ROOT, SHEETS)                  # the Forest: its pictures and js/data/forest-scene.js
    import lake
    pier = lake.build(ROOT, SHEETS)                    # the Lake: its pictures and js/data/lake.js
    import river
    stream = river.build(ROOT, SHEETS)                 # the River: its pictures and js/data/river.js
    import mountains
    hill = mountains.build(ROOT, SHEETS)               # the Mountains: its pictures and js/data/mountains.js
    import mine
    pit = mine.build(ROOT, SHEETS)                     # the mine under them: its floor, the rock's pieces and js/data/mine.js
    import hollow
    hole = hollow.build(ROOT, SHEETS)                  # Giant's Hollow, under the River: its pictures and js/data/hollow.js
    import gear
    gear.main()                                        # the fishing shop's bait and rods, drawn as cards: assets/art/gear-*.png
    import merchants
    merchants.build(ROOT)                              # the travelling merchants: assets/merchant/*.png
    import bingotiles
    bingotiles.build(ROOT)                             # the town hall's bingo: pictures of the tasks no card shows (assets/bingo)
    import stick
    stick.build()                                      # the joystick for walking (Settings, Moving): assets/icon/stick-*.png
    import giftspots
    gifts = giftspots.build(ROOT)                      # where the event's gifts may lie: js/data/gift-spots.js
    import shakespots
    shakes = shakespots.build(ROOT)                    # what can be shaken (foraging): js/data/shake-spots.js
    import nightspots
    nights = nightspots.build(ROOT)                    # night life's moonleaf and moth lamps: js/data/night-spots.js

    print(outpost)
    print(land)
    print(square)
    print(room)
    print(hall)
    print(den)
    print(wood)
    print(pier)
    print(stream)
    print(hole)
    print(gifts)
    print(shakes)
    print(nights)
    print('sheets in', SHEETS)


if __name__ == '__main__':
    main()
