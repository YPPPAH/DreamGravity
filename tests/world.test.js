// The outpost: its layout data holds together, and the character can find a way to every place.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { OUTPOST as O } from '../js/data/outpost.js';
import { WORLDMAP as M } from '../js/data/worldmap.js';
import { LIBRARY as L } from '../js/data/library.js';
import { CASINO } from '../js/data/casino.js';
import { CASINOUP } from '../js/data/casinoup.js';
import { CLOTHES } from '../js/data/clothes.js';
import { LAKE } from '../js/data/lake.js';
import { RIVER } from '../js/data/river.js';
import { HOLLOW } from '../js/data/hollow.js';
import { PLACES } from '../js/ui/places.js';
import { PLAZA } from '../js/data/plaza.js';
import { CAVE as C } from '../js/data/cave.js';
import { SCENES } from '../js/ui/scenes.js';
import { FOREST as F } from '../js/data/forest-scene.js';
import { T } from '../js/data/tuning.js';
import { CARDS, CARD_IDS } from '../js/data/cards.js';
import { makeGrid, nearestOpen, lineOpen, findPath, reachable, nearestReachable } from '../js/ui/path.js';
import { stepAside } from '../js/ui/world.js';

const asset = (path) => new URL(`../assets/${path}`, import.meta.url);

test('finding a way: around a wall, never through it, and null when there is none', () => {
    const grid = makeGrid({ cell: 4, walk: [
        '11111',
        '11011',
        '11011',
        '11011',
        '00000',
        '11111',
    ] });
    assert.equal(grid.openAt(1, 1), true);
    assert.equal(grid.openAt(9, 5), false);
    assert.equal(grid.openAt(-1, 0), false);
    assert.deepEqual(nearestOpen(grid, 2, 2), [2, 2], 'an open point is its own nearest');
    const near = nearestOpen(grid, 10, 6);            // (10, 6) is in the wall; three open squares are equally near
    assert.ok(grid.openAt(...near) && Math.hypot(near[0] - 10, near[1] - 6) === 4, 'a closed point moves to the middle of the nearest open square');
    assert.equal(lineOpen(grid, [2, 2], [2, 14]), true);
    assert.equal(lineOpen(grid, [2, 6], [18, 6]), false, 'the wall is in the way');
    const way = findPath(grid, [2, 14], [18, 14]);
    assert.ok(way.length >= 2, 'it has to go round');
    assert.deepEqual(way.at(-1), [18, 14]);
    let from = [2, 14];
    for (const p of way) { assert.ok(lineOpen(grid, from, p), `the leg to ${p} stays on open ground`); from = p; }
    assert.ok(way.some(([, y]) => y < 4), 'over the top of the wall');
    assert.deepEqual(findPath(grid, [2, 2], [2, 2]), []);
    assert.deepEqual(findPath(grid, [2, 2], [3, 3]), [[3, 3]], 'a step inside one square');
    assert.equal(findPath(grid, [2, 2], [2, 22]), null, 'the bottom row is cut off');
    assert.equal(reachable(grid, [2, 2], [18, 2]), true);
    assert.deepEqual(findPath(grid, [2, 2], [10, 6]).at(-1), near, 'a closed goal becomes the nearest open point');
    assert.deepEqual(nearestReachable(grid, [2, 2], [18, 2]), [18, 2], 'a goal a way leads to is kept');
    const pocket = nearestReachable(grid, [2, 2], [2, 22]);
    assert.ok(findPath(grid, [2, 2], pocket) !== null && pocket[1] < 22, `a tap on the cut-off row walks to the nearest ground a way reaches (${pocket})`);
});

test('players at one spot are drawn round it, each name clear of the others, at every scale', () => {
    for (const k of [2, 3, 4, 6]) {
        const drawn = [[150, 150]];                 // the hero, on the spot
        for (let i = 0; i < 7; i++) drawn.push(stepAside(150, 150, drawn, k, (x, y) => [x, y], i));
        for (let i = 0; i < drawn.length; i++) {
            for (let j = i + 1; j < drawn.length; j++) {
                const [a, b] = [drawn[i], drawn[j]];
                assert.ok(Math.abs(a[0] - b[0]) * k >= 76 || Math.abs(a[1] - b[1]) * k >= 36, `scale ${k}: ${a} and ${b} cover each other's names`);
            }
        }
    }
    // a step that is not open ground is moved to the nearest that is; with no room anywhere, a step of their own
    assert.deepEqual(stepAside(150, 150, [[150, 150]], 3, (x, y) => (x > 150 ? null : [x, y])), [122, 150], 'the right side walled: the left');
    assert.deepEqual(stepAside(10, 10, [], 3, () => null), null);
});

test('the outpost: every place is inside the core and can be walked to', () => {
    const grid = makeGrid(O);
    assert.deepEqual([grid.cols * O.cell, grid.rows * O.cell], O.size);
    assert.ok(O.walk.every((row) => row.length === grid.cols && /^[01]+$/.test(row)));
    assert.equal(grid.openAt(...O.spawn), true, 'the character starts on open ground');
    const [x0, y0, x1, y1] = O.core;
    assert.deepEqual(Object.keys(O.places).sort(), ['cave', 'chest', 'farm', 'forge', 'mail', 'map', 'shop', 'trips']);
    // the index went to the Library: a mailbox stands where it was, open; its pictures are strips of the same frames
    assert.deepEqual([O.places.mail.name, O.places.mail.sprite, O.places.mail.soon, O.places.mail.open, O.places.mail.frames], ['Mailbox', 'mailbox', undefined, 'mailbox-open', 4]);
    const spots = [];
    for (const [id, p] of Object.entries(O.places)) {
        assert.ok(p.name && p.sprite && ['up', 'down', 'left', 'right'].includes(p.face), id);
        // a place whose picture moves is a strip of frames; `size` is one frame
        assert.ok(p.frames === undefined || (Number.isInteger(p.frames) && p.frames > 1 && p.ms > 0), `${id}: a strip has frames and a time for each`);
        assert.equal(grid.openAt(...p.spot), true, `${id}: the standing spot is open ground`);
        const way = findPath(grid, O.spawn, p.spot);
        assert.ok(way && way.length, `${id}: there is a way from the start`);
        assert.deepEqual(way.at(-1), p.spot, `${id}: the way ends exactly on the spot`);
        for (const [x, y] of [p.spot, p.label, p.at, [p.at[0] + p.size[0], p.at[1] + p.size[1]]]) {
            assert.ok(x >= x0 - 2 && x <= x1 + 2 && y >= y0 - 12 && y <= y1 + 2, `${id}: (${x}, ${y}) is inside the core`);
        }
        assert.ok(p.base >= p.at[1] && p.base <= p.at[1] + p.size[1], `${id}: its foot line is inside its picture`);
        assert.ok(p.spot[1] >= p.base - 2, `${id}: the character stands in front of it, not behind`);
        spots.push([id, p.spot]);
    }
    for (const [a, pa] of spots) for (const [b, pb] of spots) if (a < b) assert.ok(Math.hypot(pa[0] - pb[0], pa[1] - pb[1]) >= 16, `${a} and ${b} have separate spots`);
    for (const p of O.props) assert.ok(p.sprite && p.size.length === 2 && p.base >= p.at[1], p.sprite);
    // the campfire is a place (it opens the world map), not scenery: it is stood at from beside it, looking at it
    const fire = O.places.map;
    assert.deepEqual([fire.name, fire.sprite, fire.frames > 1], ['World map', 'campfire', true]);
    assert.ok(!O.props.some((p) => p.sprite === 'campfire'), 'and it is not drawn twice');
    assert.ok(fire.face === (fire.spot[0] > fire.at[0] + fire.size[0] / 2 ? 'left' : 'right'), 'the character looks at the fire');
    assert.ok(fire.spot[0] > fire.at[0] + fire.size[0] + 4 || fire.spot[0] < fire.at[0] - 4, 'and does not stand in front of it');
    assert.equal(O.farm.duel.length, 2, 'one of the squad and one of the stage spar in the ring');
    assert.ok(O.farm.duel[0][0] < O.farm.duel[1][0], 'ours on the left, theirs on the right');
});

test('the Library: a room with the two indexes, the wiki and the crystal ball, and a door back to the Plaza', () => {
    const grid = makeGrid(L);
    assert.deepEqual([grid.cols * L.cell, grid.rows * L.cell], L.size);
    assert.equal(grid.openAt(...L.spawn), true, 'the character starts on open floor');
    assert.deepEqual(Object.keys(L.places).sort(), ['book', 'door', 'forgebook', 'matbook', 'orb', 'wiki']);
    const [x0, y0, x1, y1] = L.core;
    const spots = [];
    for (const [id, p] of Object.entries(L.places)) {
        assert.ok(p.name && p.sprite && ['up', 'down', 'left', 'right'].includes(p.face), id);
        assert.equal(grid.openAt(...p.spot), true, `${id}: the standing spot is open floor`);
        const way = findPath(grid, L.spawn, p.spot);
        assert.ok(way && way.length, `${id}: there is a way from the start`);
        assert.deepEqual(way.at(-1), p.spot, `${id}: the way ends exactly on the spot`);
        for (const [x, y] of [p.spot, p.at, [p.at[0] + p.size[0], p.at[1] + p.size[1]]]) assert.ok(x >= x0 && x <= x1 && y >= y0 && y <= y1, `${id}: (${x}, ${y}) is inside the room`);
        assert.ok(existsSync(asset(`library/${p.sprite}.png`)), `assets/library/${p.sprite}.png`);
        spots.push([id, p.spot]);
    }
    for (const [a, pa] of spots) for (const [b, pb] of spots) if (a < b) assert.ok(Math.hypot(pa[0] - pb[0], pa[1] - pb[1]) >= 16, `${a} and ${b} have separate spots`);
    for (const name of [L.ground, L.front, L.tile, ...L.props.map((p) => p.sprite)]) assert.ok(existsSync(asset(`library/${name}.png`)), `assets/library/${name}.png`);
    // the ways in and out: a place with `to` leads to another place to walk around in, and opens no menu
    assert.equal(L.places.door.to, 'plaza');
    assert.ok(L.places.door.base <= L.places.door.spot[1], 'the mat lies under whoever stands on it');
    for (const season of Object.values(PLAZA.seasons)) {
        assert.equal(season.places.library.to, 'library');
        assert.ok(!season.places.library.soon, 'the Library is open');
    }
    assert.ok(Object.values(L.places).filter((p) => p.to).length === 1);
    assert.deepEqual(Object.entries(O.places).filter(([, p]) => p.to).map(([id, p]) => [id, p.to]), [['cave', 'cave']], 'the Outpost\'s one door in: the Cave');
});

test('the Cave: a room with the arena, the Daily Hunt\'s circle, a camp and a door back to the Outpost', () => {
    const grid = makeGrid(C);
    assert.deepEqual([grid.cols * C.cell, grid.rows * C.cell], C.size);
    assert.equal(grid.openAt(...C.spawn), true, 'the character starts on open floor');
    assert.deepEqual(Object.keys(C.places).sort(), ['deep', 'door', 'tent']);
    assert.equal(C.places.door.to, 'outpost');
    assert.ok(!C.places.tent.to, 'the camp opens no other scene');
    for (const at of Object.values(C.words)) assert.equal(at.length, 2, 'words are written at a point');
    const inRing = ([x, y]) => ((x - C.arena.at[0]) / C.arena.r[0]) ** 2 + ((y - C.arena.at[1]) / C.arena.r[1]) ** 2 <= 1;
    for (const [id, p] of Object.entries(C.places)) {
        assert.equal(grid.openAt(...p.spot), true, `${id}: the standing spot is open floor`);
        const way = findPath(grid, C.spawn, p.spot);
        assert.ok(way && way.length, `${id}: there is a way from the start`);
        assert.ok(!inRing(p.spot), `${id}: its spot is outside the fight's ring`);
        assert.ok(existsSync(asset(`cave/${p.sprite}.png`)), `assets/cave/${p.sprite}.png`);
    }
    assert.ok(findPath(grid, C.spawn, C.arena.hero), 'the hero can walk to the arena');
    assert.ok(inRing(C.arena.hero), 'and stands inside the ring there');
    for (const at of [...C.arena.foes, ...C.arena.mine]) assert.ok(inRing(at), `a fighter at (${at}) is inside the ring`);
    assert.equal(C.hunt.stand.length, 3);
    for (const name of [C.ground, C.front, C.tile, ...C.props.map((p) => p.sprite)].filter(Boolean)) assert.ok(existsSync(asset(`cave/${name}.png`)), `assets/cave/${name}.png`);
});

test('the Deep: drawn as the Cave; its way out the mine\'s rope in the tunnel\'s mouth; every place reached, its picture there', () => {
    const D = SCENES.deep, grid = makeGrid(D);
    assert.deepEqual([D.places.out.sprite, D.places.out.to, D.places.door.to], ['mine/rope', 'outpost', 'cave']);
    for (const [id, p] of Object.entries(D.places)) {
        assert.equal(grid.openAt(...p.spot), true, `${id}: the standing spot is open floor`);
        assert.ok(findPath(grid, D.spawn, p.spot)?.length, `${id}: there is a way from the start`);
        assert.ok(p.base >= p.at[1] && p.spot[1] > p.base, `${id}: the hero stands in front of it`);
        // (a picture of the Cave's folder, or another's: 'mine/rope', as js/ui/world.js finds it)
        const file = p.sprite.includes('/') ? p.sprite : `${D.dir}/${p.sprite}`;
        assert.ok(existsSync(asset(`${file}.png`)), `assets/${file}.png`);
    }
});

test('the outpost: every picture the data names is there', { skip: !existsSync(asset('world/ground.png')) && 'the world pictures have not been drawn yet' }, () => {
    const need = ['ground', 'front', 'shadow', 'aura',
        ...Object.values(O.places).flatMap((p) => [p.sprite, p.open].filter(Boolean)), ...O.props.map((p) => p.sprite)];
    for (const name of new Set(need)) assert.ok(existsSync(asset(`world/${name}.png`)), `assets/world/${name}.png`);
    const creatures = CARD_IDS.filter((id) => CARDS[id].kind === 'creature');
    for (const id of creatures) {
        assert.ok(Array.isArray(O.minis[id]) && existsSync(asset(`mini/${id}.png`)), `a small picture of ${id} for the training ring`);
    }
});

test('the world map: ten places on the land, the Forest to the west with the lumberyard above it, the beach beyond them, the new places to the east (Giant\'s Hollow below the River), each with room for its name plate', () => {
    const [W, H] = M.size;
    assert.deepEqual(Object.keys(M.places), ['outpost', 'lake', 'plaza', 'neighborhood', 'forest', 'lumberyard', 'beach', 'mountains', 'river', 'hollow']);
    assert.deepEqual(Object.values(M.places).map((p) => p.name), ['Outpost', 'Lake', 'Plaza', 'Neighborhood', 'Forest', 'Lumberyard', 'Beach', 'Mountains', 'River', 'Giant\'s Hollow']);
    // the first five where they always were
    // (all 64 to the right of where they were before the shore was added at the left, for the beach)
    assert.deepEqual(['outpost', 'lake', 'plaza', 'neighborhood', 'forest'].map((id) => M.places[id].at), [[153, 19], [235, 17], [179, 78], [251, 71], [74, 57]]);
    assert.deepEqual(Object.keys(M.places).filter((id) => M.places[id].open), ['outpost', 'lake', 'plaza', 'forest', 'mountains', 'river', 'hollow'], 'the places that can be gone to');
    const below = (a, b) => M.places[a].at[1] >= M.places[b].at[1] + M.places[b].size[1];
    assert.ok(below('hollow', 'river') && M.places.hollow.at[0] + M.places.hollow.size[0] > M.places.river.at[0], 'Giant\'s Hollow lies below the River');
    const list = Object.entries(M.places);
    // the Forest is in the woods west of the rest, and the beach on the shore beyond it, well apart from it
    const westOf = (a, b, gap = 0) => M.places[a].at[0] + M.places[a].size[0] + gap <= M.places[b].at[0];
    assert.ok(list.every(([id]) => id === 'beach' || westOf('beach', id, 12)), 'the beach is west of every other place, with room between');
    const west = ['beach', 'forest', 'lumberyard'];
    for (const w of ['forest', 'lumberyard']) assert.ok(list.every(([id]) => west.includes(id) || westOf(w, id)), `the ${w} is west of every other place but the beach`);
    assert.ok(M.places.lumberyard.at[1] + M.places.lumberyard.size[1] <= M.places.forest.at[1] - 16, 'the lumberyard is above the Forest, clear of its name plate');
    for (const [id, p] of list) {
        assert.ok(p.at[0] >= 0 && p.at[1] >= 12 && p.at[0] + p.size[0] <= W && p.at[1] + p.size[1] <= H, `${id} is on the land, with room above it`);
        assert.ok(p.size[0] >= 16 && p.size[1] >= 12, `${id} is large enough to press`);
        // the name plate over the middle of its top: two lines, the name and "Go there" or "Coming soon"
        const plate = (q) => { const mid = q.at[0] + q.size[0] / 2; const half = (Math.max(q.name.length, q.open ? 8 : 11) * 4 + 6) / 2; return [mid - half, q.at[1] - 16, mid + half, q.at[1] - 1]; };
        const [l, t, r, b] = plate(p);
        assert.ok(l >= 0 && r <= W, `${id}: its plate is on the land`);
        for (const [other, q] of list) {
            if (other === id) continue;
            const [ol, ot, or, ob] = plate(q);
            if (other > id) assert.ok(!(l < or && ol < r && t < ob && ot < b), `the name plates of ${id} and ${other} do not meet`);
            const [cx, cy] = [q.at[0] + q.size[0] / 2, q.at[1] + q.size[1] / 2];
            assert.ok(!(cx >= l - 2 && cx <= r + 2 && cy >= t - 2 && cy <= b + 2), `the plate of ${id} leaves the middle of ${other} free to press`);
        }
    }
});

test('the world map: every picture the data names is there', { skip: !existsSync(asset('map/ground.png')) && 'the map has not been drawn yet' }, () => {
    for (const name of ['ground', ...Object.keys(M.places)]) for (const tag of ['', '-winter']) assert.ok(existsSync(asset(`map/${name}${tag}.png`)), `assets/map/${name}${tag}.png`);
});

test('the Forest: ten Plazas large, and every patch of tall grass and every place can be walked to', () => {
    const grid = makeGrid(F);
    assert.deepEqual([grid.cols * F.cell, grid.rows * F.cell], F.size);
    assert.ok(F.size[0] * F.size[1] >= 9 * 400 * 360, 'about ten times the Plaza (as it was when the Forest was made: 400 x 360)');
    assert.deepEqual(F.view, PLAZA.view, 'seen at the scale of the Plaza, the view following the character');
    // tall grass in every ring, the outer ones with more of it
    const rings = T.forest.rings.map((_, r) => F.grass.filter((g) => g.ring === r).length);
    assert.ok(rings.every((n) => n >= 4) && rings[0] >= rings[2], `patches by ring ${rings}`);
    assert.deepEqual(Object.keys(F.places).sort(), ['camp', 'chest', 'map']);
    // winter: the same places, each picture there (the chest's open one too)
    assert.deepEqual(Object.keys(F.seasons.winter.places).sort(), ['camp', 'chest', 'map']);
    for (const p of [...Object.values(F.seasons.winter.places), ...F.seasons.winter.props]) assert.ok(existsSync(asset(`forest/${p.sprite}.png`)), p.sprite);
    assert.ok(existsSync(asset(`forest/${F.seasons.winter.places.chest.open}.png`)));
    assert.ok(makeGrid(F).openAt(...F.den), 'the boss stands on open ground, nothing under it');
    for (const [id, p] of Object.entries(F.places)) {
        assert.ok(grid.openAt(...p.spot), `${id}: its spot is open`);
        assert.ok(findPath(grid, F.spawn, p.spot), `${id}: it can be walked to`);
        assert.ok(existsSync(asset(`forest/${p.sprite}.png`)), `assets/forest/${p.sprite}.png`);
    }
    // the rings grow stronger inwards: the outer patches lie farther from the middle than the inner ones; each can be walked into
    const mid = (g) => [(g.at[0] + g.rows[0].length / 2) * F.cell, (g.at[1] + g.rows.length / 2) * F.cell];
    const far = (g) => Math.hypot(mid(g)[0] - F.den[0], mid(g)[1] - F.den[1]);
    const ring = (r) => F.grass.filter((g) => g.ring === r).map(far);
    assert.ok(Math.min(...ring(0)) > Math.max(...ring(2)), 'outer patches lie beyond the inner ones');
    for (const [i, g] of F.grass.entries()) {
        const y = g.rows.findIndex((row) => row.includes('1'));
        const at = [(g.at[0] + g.rows[y].indexOf('1')) * F.cell + 2, (g.at[1] + y) * F.cell + 2];
        assert.ok(findPath(grid, F.spawn, at), `patch ${i} can be walked into`);
    }
    for (const name of new Set([F.ground, F.front, F.tile, ...F.props.map((p) => p.sprite)])) assert.ok(existsSync(asset(`forest/${name}.png`)), `assets/forest/${name}.png`);
});

test('finding a way across the whole Forest is quick', () => {
    const grid = makeGrid(F);
    const t = performance.now();
    const far = [[F.size[0] - 40, 300], [60, 600], [F.size[0] / 2, F.size[1] - 140], ...F.grass.map((g) => [(g.at[0] + 1) * F.cell, (g.at[1] + 1) * F.cell])];
    const ends = far.filter((p) => grid.openAt(...p));
    for (const p of ends) assert.ok(findPath(grid, F.spawn, p));
    const ms = (performance.now() - t) / ends.length;
    assert.ok(ms < 40, `one way takes ${ms.toFixed(1)} ms`);
});

test('the casino: two floors, the stairs between them, every place can be walked to and opens something', () => {
    for (const [scene, dir] of [[CASINO, 'casino'], [CASINOUP, 'casinoup']]) {
        const grid = makeGrid(scene);
        assert.equal(grid.openAt(...scene.spawn), true, `${dir}: the character starts on open floor`);
        for (const [id, p] of Object.entries(scene.places)) {
            assert.equal(grid.openAt(...p.spot), true, `${dir} ${id}: the standing spot is open floor`);
            assert.ok(findPath(grid, scene.spawn, p.spot), `${dir} ${id}: there is a way from the start`);
            assert.ok(existsSync(asset(`${dir}/${p.sprite}.png`)), `assets/${dir}/${p.sprite}.png`);
            assert.ok(p.to || PLACES[id]?.screen, `${dir} ${id}: leads somewhere or opens a menu`);
            assert.ok(!p.soon, `${dir} ${id}: open`);
        }
        for (const name of [scene.ground, scene.front, scene.tile, ...scene.props.map((p) => p.sprite)]) assert.ok(existsSync(asset(`${dir}/${name}.png`)), `assets/${dir}/${name}.png`);
    }
    assert.equal(CASINO.places.stairs.to, 'casinoup');
    assert.equal(CASINOUP.places.downstairs.to, 'casino');
    assert.deepEqual(Object.keys(CASINOUP.places).sort(), ['bar', 'casinoboard', 'dice', 'downstairs', 'duel', 'hilo', 'roulette', 'twentyone']);
    for (const kind of ['roulette', 'twentyone', 'hilo', 'dice', 'duel']) assert.ok(existsSync(asset(`casino/table-${kind}.png`)), `the ${kind} table up close`);
    for (const pic of ['bar-back', 'bar-front', ...Object.keys(T.casino.bar.drinks).flatMap((d) => [`drink-${d}`, `drink-${d}-held`])]) assert.ok(existsSync(asset(`casino/${pic}.png`)), pic);
    for (let n = 0; n < 52; n++) assert.ok(existsSync(asset(`casino/card-${n}.png`)), `card ${n}`);
});

test('the River: its own place on the world map, opened by fishing level, fished from its bank', async () => {
    const { RIVER } = await import('../js/data/river.js');
    const { riverOpen, masteryXpFor } = await import('../js/game/fishing.js');
    const { playerXpFor, unlockLevel } = await import('../js/game/player.js');
    const { T } = await import('../js/data/tuning.js');
    assert.ok(M.places.river.open, 'the River can be gone to from the map');
    const xpTo = (L) => { let xp = 0; for (let l = 1; l < L; l++) xp += masteryXpFor(l); return xp; };
    const save = (level, mastery) => ({ player: { xp: playerXpFor(level) }, fishing: { xp: xpTo(mastery) } });
    assert.equal(riverOpen(save(unlockLevel('lake'), T.fishing.river.mastery - 1)), false, 'not before the mastery');
    assert.equal(riverOpen(save(unlockLevel('lake'), T.fishing.river.mastery)), true, 'at the mastery');
    assert.equal(riverOpen(save(unlockLevel('lake') - 1, T.fishing.river.mastery)), false, 'not before the Lake is open');
    // every square one fishes from is open ground, and there are squares on both banks and on the stepping stones
    const c = RIVER.cell;
    for (const [x, y] of RIVER.bank) assert.equal(RIVER.walk[Math.floor(y / c)][Math.floor(x / c)], '1', `bank square ${x},${y} is walkable`);
    assert.ok(RIVER.bank.length > 60, 'a long bank to fish from');
    for (const s of Object.values(RIVER.seasons)) for (const id of ['mill', 'chest', 'map']) assert.ok(s.places[id], `${id} in every season`);
});

test('Giant\'s Hollow: the Giant\'s valley under the River, its catapult, every place and every spot the Giant is fought from can be walked to', () => {
    const grid = makeGrid(HOLLOW);
    assert.deepEqual([grid.cols * HOLLOW.cell, grid.rows * HOLLOW.cell], HOLLOW.size);
    assert.deepEqual(HOLLOW.view, PLAZA.view, 'seen at the scale of the Plaza, the view following the character');
    assert.ok(grid.openAt(...HOLLOW.spawn), 'the character starts on open ground');
    for (const [sid, s] of Object.entries(HOLLOW.seasons)) {
        assert.deepEqual(Object.keys(s.places).sort(), ['catapult', 'map', 'river'], `${sid}: its places`);
        const cat = s.places.catapult;
        assert.equal(cat.stages.length, 4, `${sid}: the catapult is built in four stages`);
        assert.equal(cat.sprite, cat.stages[0], `${sid}: a build site to start with`);
        const pics = [s.ground, s.front, s.tile, ...s.props.map((p) => p.sprite), ...Object.values(s.places).map((p) => p.sprite), ...cat.stages, cat.fire];
        for (const name of new Set(pics)) assert.ok(existsSync(asset(`hollow/${name}.png`)), `assets/hollow/${name}.png`);
        assert.equal(s.places.river.to, 'river', `${sid}: the stairs lead up to the River`);
        // nothing stands where the Giant is drawn (84 x 96, centred on its feet)
        const [gx, gy] = HOLLOW.giant;
        for (const t of [...s.props, ...Object.values(s.places)]) {
            const apart = t.at[0] + t.size[0] <= gx - 42 || t.at[0] >= gx + 42 || t.at[1] + t.size[1] <= gy - 96 || t.at[1] > gy;
            assert.ok(apart, `${sid}: ${t.sprite} stands clear of the Giant`);
        }
    }
    for (const b of ['boulder', 'boulder-2']) assert.ok(existsSync(asset(`hollow/${b}.png`)), `assets/hollow/${b}.png`);
    for (const [id, p] of Object.entries(HOLLOW.seasons.normal.places)) {
        assert.ok(grid.openAt(...p.spot), `${id}: its spot is open`);
        assert.ok(findPath(grid, HOLLOW.spawn, p.spot), `${id}: it can be walked to`);
    }
    // the squad's places beside the Giant, and where the hero walks up to it, either side
    const [gx, gy] = HOLLOW.giant;
    for (const [dx, dy] of [[-62, -14], [-72, 2], [-60, 18], [-58, 1], [58, 1]]) {
        const at = [gx + dx, gy + dy];
        assert.ok(grid.openAt(...at), `the Giant is fought from ${at}: open`);
        assert.ok(findPath(grid, HOLLOW.spawn, at), `the Giant is fought from ${at}: it can be walked to`);
    }
    const [sx, sy] = HOLLOW.sling;
    assert.ok(Math.hypot(sx - gx, sy - gy) <= 150, 'the catapult throws from near enough');
    // the way down, at the River: in every season, open to walk to, leading here
    const river = makeGrid(RIVER);
    for (const [sid, s] of Object.entries(RIVER.seasons)) {
        const way = s.places.hollow;
        assert.ok(way, `${sid}: the River has its way down to the Hollow`);
        assert.equal(way.to, 'hollow');
        assert.ok(existsSync(asset(`river/${way.sprite}.png`)), `assets/river/${way.sprite}.png`);
    }
    assert.ok(findPath(river, RIVER.spawn, RIVER.seasons.normal.places.hollow.spot), 'the way down can be walked to from where the River starts');
});

test('a save can keep every place there is as opened (save.seen): with a list full, a place would sparkle for good', async () => {
    // (every scene there is, each in every season: js/ui/scenes.js)
    const { SCENES } = await import('../js/ui/scenes.js');
    const raw = [O, PLAZA, L, CASINO, CASINOUP, CLOTHES, C, F, LAKE, RIVER, ...Object.values(SCENES)];
    const ids = new Set(raw.flatMap((sc) => (sc.seasons ? Object.values(sc.seasons) : [sc]).flatMap((s) => Object.keys(s.places))));
    assert.ok(ids.size + 20 <= T.seenMax, `${ids.size} places, room for ${T.seenMax}`);
});

test('arrival: through a door, at that door; straight out of a room inside another, at the outer one\'s way in; else where everybody starts', async () => {
    const { SCENES, arrival } = await import('../js/ui/scenes.js');
    assert.deepEqual(arrival(SCENES.outpost, null), SCENES.outpost.spawn, 'a new game starts at the spawn');
    assert.deepEqual(arrival(SCENES.outpost, 'cave'), SCENES.outpost.places.cave.spot);
    assert.deepEqual(arrival(SCENES.outpost, 'deep'), SCENES.outpost.places.cave.spot, 'left from the Deep: at the Cave\'s mouth');
    assert.deepEqual(arrival(SCENES.deep, 'cave'), SCENES.deep.places.door.spot);
});
