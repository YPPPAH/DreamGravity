// The places the player can walk around in: the outpost, the Cave's inside, the Plaza, the Library's inside, the casino's two floors, the clothes shop, the pet shop, the town hall (once built), the Forest, the Lake, the River, the Mountains and the mine's floors. Each is shown by js/ui/world.js.
import { seasonAt } from '../game/season.js';
import { now } from './platform.js';
import { OUTPOST } from '../data/outpost.js';
import { PLAZA } from '../data/plaza.js';
import { LIBRARY } from '../data/library.js';
import { CASINO } from '../data/casino.js';
import { CASINOUP } from '../data/casinoup.js';
import { CLOTHESBACK } from '../data/clothesback.js';
import { CLOTHES } from '../data/clothes.js';
import { PETSHOP } from '../data/petshop.js';
import { SMITHY } from '../data/smithy.js';
import { JEWELER } from '../data/jeweler.js';
import { MAGICROOM } from '../data/magicroom.js';
import { MUSEUM } from '../data/museum.js';
import { TOWNHALL } from '../data/townhall.js';
import { CAVE } from '../data/cave.js';
import { FOREST } from '../data/forest-scene.js';
import { LAKE } from '../data/lake.js';
import { RIVER } from '../data/river.js';
import { MOUNTAINS } from '../data/mountains.js';
import { MINE } from '../data/mine.js';
import { MINE2, MINE3, MINE4, MINE5, MINE6 } from '../data/mine-deep.js';
import { mineWalk, floorTune, miningInfo } from '../game/mine.js';
import { HOLLOW } from '../data/hollow.js';
import { isOpen } from '../game/player.js';
import { riverOpen } from '../game/fishing.js';
import { featureOn } from '../data/features.js';
import { builtTown } from '../game/townbuilt.js';

/** The season the world is dressed for, by the date (js/game/season.js): 'winter' or 'normal'. */
export const SEASON = seasonAt(now());

/** A place as it is in that season: a scene's season names its own ground, top layer, tile, places and props. */
function dressed(scene) {
    const season = scene.seasons?.[SEASON] || scene.seasons?.normal;
    if (!season) return scene;
    const { ground, front, tile, places, props } = season;
    return { ...scene, ground, front, tile, places, props };
}

// every scene is seen as large as the Outpost's frame (124 x 200 of the world) on the screen: the character is the
// same size on every map and in every room, and the view follows them where a scene is larger (2026-12-20, the user's ask)
const FRAME = [124, 200];
const framed = (scene) => ({ ...scene, view: FRAME });
/** Whether this game may be in a scene: opened by its level (an upper floor or back room with its shop; Giant's Hollow
 *  by its own, and only while the Giant is on; the town hall with the town's projects, and only while it stands), the
 *  River by fishing level, and not switched off (js/data/features.js). (Going there with a player, from the online list, too.) */
export const sceneOpen = (save, id) => {
    const shop = { casinoup: 'casino', clothesback: 'clothes', magicroom: 'magic', mine: 'mountains' }[id] || (FLOORS[id] ? 'mountains' : id);
    return !!SCENES[id] && featureOn(id) && featureOn(shop) && (id !== 'hollow' || featureOn('giant')) && (id !== 'townhall' || builtTown('townhall'))
        && (id === 'river' ? riverOpen(save) : isOpen(save, shop)) && (!FLOORS[id] || floorOpen(save, FLOORS[id]));
};
/** The mine's floors below the first, by scene (js/game/mine.js): open from their Mining level (the way down is the
 *  server's word each day: js/ui/mine.js asks on the way in), while the mine and its lower floor are not switched off. */
export const FLOORS = { mine2: 2, mine3: 3, mine4: 4, mine5: 5, mine6: 6 };
/** Each floor below's picture (js/data/mine-deep.js), by scene. */
const FLOOR_SCENES = { mine2: MINE2, mine3: MINE3, mine4: MINE4, mine5: MINE5, mine6: MINE6 };
const floorOpen = (save, f) => featureOn('mine') && featureOn('minedeep') && miningInfo(save?.mining?.xp || 0).level >= floorTune(f).level;
/** The floor of the mine a scene is (0: not the mine). */
export const floorOfScene = (id) => (id === 'mine' ? 1 : FLOORS[id] || 0);
/**
 * The Deep (js/game/deep.js): a room of its own down the Cave's back tunnel, drawn as the Cave is. The week's
 * monsters wait in its arena (js/ui/cave.js); the camp is there for the squad; the sign holds the week's board;
 * the door at the bottom goes back up to the Cave; the mine's rope, hanging in the tunnel's mouth at the top, straight out
 * to the outpost (in place of the Cave's arrow mat: the owner's ask, 2026-12-25).
 */
const DEEP = {
    ...CAVE,
    places: {
        tent: CAVE.places.tent,
        door: { ...CAVE.places.door, name: 'Way up', to: 'cave' },
        out: { name: 'To the Outpost', sprite: 'mine/rope', at: [151, 2], size: [20, 56], base: 57, spot: [161, 66], face: 'up', label: [161, 26], to: 'outpost' },
        deepboard: { name: 'Deepest', sprite: 'sign', at: [231, 106], size: [34, 31], base: 136, spot: [248, 146], face: 'up', label: [248, 105] },
    },
    props: CAVE.props.filter((p) => p.sprite !== 'sign' && p.sprite !== 'runes'),      // (no Daily Hunt circle: there is no hunt down here)
};
export const SCENES = Object.fromEntries(Object.entries({ outpost: dressed(OUTPOST), cave: CAVE, deep: DEEP, plaza: dressed(PLAZA), library: LIBRARY, casino: CASINO, casinoup: CASINOUP, clothes: CLOTHES, clothesback: CLOTHESBACK, petshop: PETSHOP, smithy: SMITHY, jeweler: JEWELER, magicroom: MAGICROOM, museum: MUSEUM, townhall: TOWNHALL, forest: dressed(FOREST), lake: dressed(LAKE), river: dressed(RIVER), mountains: dressed(MOUNTAINS), mine: { ...MINE, walk: mineWalk(MINE) }, ...Object.fromEntries(Object.entries(FLOOR_SCENES).map(([id, scene]) => [id, { ...scene, walk: mineWalk(scene) }])), hollow: dressed(HOLLOW) }).map(([id, scene]) => [id, framed(scene)]));
/** Where somebody coming from `from` first stands in `scene`: at the place that leads back there (a door), or where everybody starts. */
// (a room inside another, left straight from: comes out where its way in is; the Deep is inside the Cave)
// (and the mine's floors below are inside the mine: up the rope, out at the mine's door)
const INSIDE = { deep: 'cave', ...Object.fromEntries(Object.keys(FLOORS).map((id) => [id, 'mine'])) };
export const arrival = (scene, from) => Object.values(scene.places).find((p) => p.to === from)?.spot
    || (INSIDE[from] && Object.values(scene.places).find((p) => p.to === INSIDE[from])?.spot) || scene.spawn;
export const HOME = 'outpost';
/** The rooms: no snow falls there, and it never gets dark. */
export const INDOORS = ['library', 'cave', 'deep', 'casino', 'casinoup', 'clothes', 'clothesback', 'petshop', 'smithy', 'jeweler', 'magicroom', 'museum', 'townhall', 'mine', ...Object.keys(FLOORS)];
/** The Plaza's buildings and their upper rooms: going in or out by a shop's door shows no loading screen, only a
 *  change of place does (the owner, 2026-12-28: "in every shop door no, in every map change"). */
export const SHOPS = ['library', 'casino', 'casinoup', 'clothes', 'clothesback', 'petshop', 'smithy', 'jeweler', 'magicroom', 'museum', 'townhall'];
/** Whether going from scene `from` to `to` is only a step through a shop's door (between the Plaza and its buildings). */
export const doorStep = (from, to) => from !== to && [from, to].some((x) => SHOPS.includes(x)) && [from, to].every((x) => x === 'plaza' || SHOPS.includes(x));
/** Room for the largest of them: where a player can be, [width, height]. */
export const WORLD_SIZE = [0, 1].map((i) => Math.max(...Object.values(SCENES).map((s) => s.size[i])));
/** The picture of something in a scene. */
export const sceneArt = (scene, name) => `assets/${scene.dir || 'world'}/${name}.png`;
