// Town buildings on screen (the rules: js/game/townbuilt.js; where each stands: js/data/townbuilt.js, drawn by
// tools/art/townbuilt.py). A scene is dressed with the buildings standing in it: each a place (the town hall: its door
// opens its window) or a prop, in the season's picture, the ground under it closed (nobody walks through it, nor behind
// its walls). One built on the town lot's plot (the town hall, `lot`) stands where it was built, and the lot goes on in
// the side lot, in its smaller pictures (js/ui/town.js picks the week's from the `stages` of the place as it is now).
// When the server says other buildings stand (js/ui/store.js tells 'built'), the scene is dressed anew, and
// js/ui/main.js draws it again where the player stands.
import { TOWN_BUILT } from '../data/townbuilt.js';
import { builtTown } from '../game/townbuilt.js';
import { SCENES, SEASON } from './scenes.js';

const BARE = {};                          // each scene as it is without buildings (the first time it was dressed)
const dressedWith = {};                   // scene -> the buildings it was dressed with ('clocktower,townhall')

/** A scene with buildings `ids` standing in it. */
function withBuilt(scene, ids) {
    if (!ids.length) return scene;
    const places = { ...scene.places }, props = [...scene.props];
    const cell = scene.cell, walk = scene.walk.map((row) => row.split(''));
    const season = (sprite) => (SEASON === 'winter' ? `${sprite}-snow` : sprite);
    const close = ([x0, y0, x1, y1]) => {
        for (let y = Math.floor(y0 / cell); y <= Math.floor(y1 / cell); y++) {
            for (let x = Math.floor(x0 / cell); x <= Math.floor(x1 / cell); x++) if (walk[y]?.[x] !== undefined) walk[y][x] = '0';
        }
    };
    for (const id of ids) {
        const b = TOWN_BUILT[id];
        const pic = { sprite: season(b.sprite), at: b.at, size: b.size, base: b.base };
        if (b.place) places[b.place] = { ...pic, name: b.name, spot: b.spot, face: b.face, label: b.label };
        else props.push(pic);
        close(b.block);
        if (b.lot && places.town) {
            const { at, size, base, spot, face, label, block, sprite, stages } = b.lot;
            places.town = { ...places.town, at, size, base, spot, face, label, sprite: season(sprite),
                stages: Object.fromEntries(Object.entries(stages).map(([p, list]) => [p, list.map(season)])) };
            close(block);
        }
    }
    return { ...scene, places, props, walk: walk.map((row) => row.join('')) };
}

/** Every scene dressed with the buildings standing in it now. @returns the scenes that changed (to be drawn again) */
export function dressBuilt() {
    const by = {};
    for (const [id, b] of Object.entries(TOWN_BUILT)) if (SCENES[b.scene] && builtTown(id)) (by[b.scene] ||= []).push(id);
    const changed = [];
    for (const sc of new Set([...Object.keys(by), ...Object.keys(dressedWith)])) {
        const ids = (by[sc] || []).sort();
        if ((dressedWith[sc] || '') === ids.join()) continue;
        BARE[sc] ||= SCENES[sc];
        SCENES[sc] = withBuilt(BARE[sc], ids);
        dressedWith[sc] = ids.join();
        changed.push(sc);
    }
    return changed;
}

/** Where a player standing at [x, y] of scene `sc` goes when a building is put up over them: to its front, or stays. */
export function clearOf(sc, [x, y]) {
    for (const [id, b] of Object.entries(TOWN_BUILT)) {
        if (b.scene !== sc || !builtTown(id)) continue;
        for (const [x0, y0, x1, y1] of [b.block, b.lot?.block].filter(Boolean)) {      // (and the lot, gone on in the side lot)
            if (x >= x0 - 4 && x <= x1 + 4 && y >= y0 - 4 && y <= y1 + 4) return [Math.round((x0 + x1) / 2), y1 + 8];
        }
    }
    return [x, y];
}
