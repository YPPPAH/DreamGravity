// The places the player can walk around in: the outpost and the Plaza. Each is shown by js/ui/world.js.
import { T } from '../data/tuning.js';
import { OUTPOST } from '../data/outpost.js';
import { PLAZA } from '../data/plaza.js';

/** The Plaza as it is in the season the game is set to (`season` in js/data/tuning.js). */
function plaza() {
    const season = PLAZA.seasons[T.season] || PLAZA.seasons.normal;
    return { ...PLAZA, ground: season.ground, places: { ...PLAZA.places, ...season.places }, props: [...PLAZA.props, ...season.props] };
}

export const SCENES = { outpost: OUTPOST, plaza: plaza() };
export const HOME = 'outpost';
/** The picture of something in a scene. */
export const sceneArt = (scene, name) => `assets/${scene.dir || 'world'}/${name}.png`;
