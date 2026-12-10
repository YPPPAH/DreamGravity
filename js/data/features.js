// Features still being built, merged into main while they are not finished: each is switched off here
// (`id: false`) until it is ready, and switching it on is its release. The id is the place's or the
// scene's id (as in js/data/worldmap.js, js/data/outpost.js, js/data/plaza.js...): while it is off, the
// world map shows the scene as coming soon, a place in a scene says "coming soon" and opens nothing, and
// the server refuses to take a player there (js/game/ops.js sceneCheck). The feature's own rules and
// moves stay in the code meanwhile: only the way in is shut.
//
// To see a switched-off feature while building it: local play with ?features=on (all of them) or
// ?features=river,casino (tools/play-local.mjs). Its tests switch it on themselves (setFeature).
//
// Example, while the Mountains are built:   mountains: false,
export const FEATURES = {
};

/** Whether a feature (a scene or a place, by id) is open to players: anything not switched off here is. */
export const featureOn = (id) => FEATURES[id] !== false;

/** Switches a feature on or off (local play and tests). */
export function setFeature(id, on) { FEATURES[id] = !!on; }
