// The places the player can walk around in: the outpost, the Plaza, the Library's inside and the Forest. Each is shown by js/ui/world.js.
import { T } from '../data/tuning.js';
import { OUTPOST } from '../data/outpost.js';
import { PLAZA } from '../data/plaza.js';
import { LIBRARY } from '../data/library.js';
import { FOREST } from '../data/forest-scene.js';

/** The Plaza as it is in the season the game is set to (`season` in js/data/tuning.js). */
function plaza() {
    const season = PLAZA.seasons[T.season] || PLAZA.seasons.normal;
    return { ...PLAZA, ground: season.ground, front: season.front, tile: season.tile, places: season.places, props: season.props };
}

export const SCENES = { outpost: OUTPOST, plaza: plaza(), library: LIBRARY, forest: FOREST };
/** Where somebody coming from `from` first stands in `scene`: at the place that leads back there (a door), or where everybody starts. */
export const arrival = (scene, from) => Object.values(scene.places).find((p) => p.to === from)?.spot || scene.spawn;
export const HOME = 'outpost';
/** Room for the largest of them: where a player can be, [width, height]. */
export const WORLD_SIZE = [0, 1].map((i) => Math.max(...Object.values(SCENES).map((s) => s.size[i])));
/** The picture of something in a scene. */
export const sceneArt = (scene, name) => `assets/${scene.dir || 'world'}/${name}.png`;
