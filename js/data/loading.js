// The loading screen's scenes (index.html; tools/loading-scenes.mjs stitches them in, js/ui/loading.js shows them), and
// which one shows where. The stats page draws them all (admin: "Loading screens").
//
// Opening the game: one of them at random (the owner's pick, 2026-12-25), the seasonal ones only in their season.
// Going to another place (the cover for a second, js/ui/loading.js travelCover): the scenes of that place, and the
// seasonal ones in season among them, at random (the owner, 2026-12-30: "each zone could have its own screen" and "add
// the seasonals as random there"); a place with none of its own: any of them, as on opening. Through a shop's door: none.
// A new scene: tools/art/loading_<name>.py, .html and css/loading-<name>.css, its name here (and in admin/loading.js),
// then node tools/loading-scenes.mjs.

/** Every scene, by name, in index.html's order (the stats page says what each shows: admin/loading.js). */
export const LOADING_SCENES = ['snow', 'road', 'lake', 'camp', 'plaza', 'mine', 'river', 'forest', 'hollow'];
/** The scenes only shown in a season (js/data/tuning/seasons.js): the snowman in winter. */
export const LOADING_SEASONAL = { snow: 'winter' };
/** The places with scenes of their own (the map's id: its scenes); the rooms of a place count as it (the Plaza's: every
 *  building whose door is on it, upper floors and back rooms too, js/ui/scenes.js SHOPS). */
export const LOADING_ZONES = {
    outpost: ['road'], plaza: ['plaza'], library: ['plaza'], museum: ['plaza'], townhall: ['plaza'],
    casino: ['plaza'], casinoup: ['plaza'], clothes: ['plaza'], clothesback: ['plaza'], petshop: ['plaza'], smithy: ['plaza'],
    jeweler: ['plaza'], magicroom: ['plaza'],
    forest: ['forest', 'camp'], lake: ['lake'], river: ['river'], hollow: ['hollow'],
    mountains: ['mine'], mine: ['mine'], mine2: ['mine'], mine3: ['mine'], mine4: ['mine'], mine5: ['mine'], mine6: ['mine'],
};

/** The scenes the cover may show on the way to `to`, of those that may show now (`can`: in season). */
export function scenesFor(to, can) {
    const own = (LOADING_ZONES[to] || []).filter((s) => can.includes(s));
    return own.length ? [...own, ...can.filter((s) => LOADING_SEASONAL[s] && !own.includes(s))] : can;
}
