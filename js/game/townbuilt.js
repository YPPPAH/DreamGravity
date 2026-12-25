// Town buildings (the `buildings` switch: js/data/features.js). A town project's building is built for good, for
// everybody, the first time a week of it reaches its last mark (js/game/town.js): the server keeps which
// (tools/supabase/schema.sql town_built; server/play.js records it and tells every answer `built`, the page keeps it here).
// The lot still runs each week's project in turn, a built one too (its marks pay as before); a building built stands in
// town with its finished picture (js/data/townbuilt.js, tools/art/townbuilt.py) and opens what it holds (the town hall:
// its bingo, js/game/bingo.js).
//
// A new building needs only: its project in js/data/tuning/town.js `projects` (with `from`), its lot pictures
// (tools/art/townlot.py), its place in town (tools/art/townbuilt.py, which writes js/data/townbuilt.js), and its rules
// asking builtTown(id).
import { T } from '../data/tuning.js';
import { featureOn } from '../data/features.js';
import { TOWN_BUILT } from '../data/townbuilt.js';

const BUILT = new Set();                  // (as the server last said)

/** Whether the building of project `id` stands (and town buildings are switched on). */
export const builtTown = (id) => featureOn('buildings') && BUILT.has(id);

/** The buildings standing, as last told (whatever the switch). */
export const builtList = () => [...BUILT].sort();

/** Whether `id` is a town project's building (one that can be built). */
export const isBuilding = (id) => typeof id === 'string' && T.town.projects.some((p) => p.id === id);

/** The buildings standing, as the server says them: projects only. @returns whether that changed anything */
export function setBuilt(ids) {
    const next = new Set((Array.isArray(ids) ? ids : []).filter(isBuilding));
    if (next.size === BUILT.size && [...next].every((id) => BUILT.has(id))) return false;
    BUILT.clear();
    for (const id of next) BUILT.add(id);
    return true;
}

/** Whether point [x, y] of scene `scene` is under a building standing there (no gift is laid there: js/game/event.js). */
export const underBuilt = (scene, [x, y]) => Object.entries(TOWN_BUILT).some(([id, b]) => b.scene === scene && builtTown(id)
    && x >= b.cover[0] && x <= b.cover[2] && y >= b.cover[1] && y <= b.cover[3]);
