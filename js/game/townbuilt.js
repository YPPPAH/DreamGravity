// Town buildings (the `buildings` switch: js/data/features.js). A town project's building is built for good, for
// everybody, when everybody's gifts to it reach its last mark (js/game/town.js): the server keeps which
// (tools/supabase/schema.sql town_built; server/play.js records it and tells every answer `built`, the page keeps it here).
// The lot works on one project till its building is built (js/game/town.js townKey: since 0.48.36; till then one project a
// week, and a week that missed the last mark left it unbuilt), then on the next; with all of them built it rests. Once the
// town hall stands, the projects are given at the board inside it instead, several at once (js/game/town.js townPosted). A building
// built stands in town with its finished picture (js/data/townbuilt.js, tools/art/townbuilt.py) and opens what it holds
// (the town hall: its room, with the board of the town's projects and the week's bingo, js/game/bingo.js). A project reaching its last mark is built whatever the switch: the switch
// only says whether the buildings show. A building its project finished stands for good: the owner can lock it on the
// stats page (js/data/features.js LOCKS: it stands, every gift to it kept, but nobody goes in or uses it), never take it
// down; one the owner built there for a test is taken down again, what was given to its project kept on record.
//
// A new building needs only: its project in js/data/tuning/town.js `projects` (with `from`), its lot pictures
// (tools/art/townlot.py), its place in town (tools/art/townbuilt.py, which writes js/data/townbuilt.js), and its rules
// asking builtTown(id).
import { T } from '../data/tuning.js';
import { featureOn } from '../data/features.js';
import { TOWN_BUILT } from '../data/townbuilt.js';

const BUILT = new Set();                  // (as the server last said)
let PICK = null;                          // (the project the owner put on the lot, on the stats page: null for none)
let BEGUN = [];                           // (the projects somebody gave to, built or not: their places on the town hall's board)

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

/** The project the owner put on the lot (the stats page's Town buildings), as the server says it: worked on while it is
 *  not built (js/game/town.js townKey). @returns whether that changed anything */
export function setTownPick(id) {
    const next = isBuilding(id) ? id : null;
    if (next === PICK) return false;
    PICK = next;
    return true;
}
/** The owner's pick, as last told (null: none). */
export const townPick = () => PICK;

/** The projects somebody gave to, as the server says them (tools/supabase/schema.sql town_now `begun`): a project begun
 *  keeps its place on the board in the town hall till it is built (js/game/town.js townPosted). @returns whether that
 *  changed anything */
export function setTownBegun(ids) {
    const next = [...new Set((Array.isArray(ids) ? ids : []).filter(isBuilding))].sort();
    if (next.join() === BEGUN.join()) return false;
    BEGUN = next;
    return true;
}
/** The projects begun, as last told. */
export const townBegun = () => BEGUN;

/** Whether point [x, y] of scene `scene` is under a building standing there (no gift is laid there: js/game/event.js). */
export const underBuilt = (scene, [x, y]) => Object.entries(TOWN_BUILT).some(([id, b]) => b.scene === scene && builtTown(id)
    && x >= b.cover[0] && x <= b.cover[2] && y >= b.cover[1] && y <= b.cover[3]);
