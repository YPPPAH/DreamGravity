// The outpost: its layout data holds together, and the character can find a way to every place.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { OUTPOST as O } from '../js/data/outpost.js';
import { CARDS, CARD_IDS } from '../js/data/cards.js';
import { makeGrid, nearestOpen, lineOpen, findPath, reachable } from '../js/ui/path.js';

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
});

test('the outpost: every place is inside the core and can be walked to', () => {
    const grid = makeGrid(O);
    assert.deepEqual([grid.cols * O.cell, grid.rows * O.cell], O.size);
    assert.ok(O.walk.every((row) => row.length === grid.cols && /^[01]+$/.test(row)));
    assert.equal(grid.openAt(...O.spawn), true, 'the character starts on open ground');
    const [x0, y0, x1, y1] = O.core;
    assert.deepEqual(Object.keys(O.places).sort(), ['book', 'cave', 'chest', 'farm', 'forge', 'shop', 'trips']);
    const spots = [];
    for (const [id, p] of Object.entries(O.places)) {
        assert.ok(p.name && p.sprite && ['up', 'down', 'side'].includes(p.face), id);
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
    assert.equal(O.farm.duel.length, 2, 'one of the squad and one of the stage spar in the ring');
    assert.ok(O.farm.duel[0][0] < O.farm.duel[1][0], 'ours on the left, theirs on the right');
    assert.deepEqual(O.hero.rows, ['down', 'up', 'side']);
    assert.ok(O.hero.looks.length >= 1 && O.hero.idle.length && O.hero.walk.length);
});

test('the outpost: every picture the data names is there', { skip: !existsSync(asset('world/ground.png')) && 'the world pictures have not been drawn yet' }, () => {
    const need = ['ground', 'front', 'shadow', ...O.hero.looks.map((look) => `hero-${look}`),
        ...Object.values(O.places).flatMap((p) => [p.sprite, p.open].filter(Boolean)), ...O.props.map((p) => p.sprite)];
    for (const name of new Set(need)) assert.ok(existsSync(asset(`world/${name}.png`)), `assets/world/${name}.png`);
    const creatures = CARD_IDS.filter((id) => CARDS[id].kind === 'creature');
    for (const id of creatures) {
        assert.ok(Array.isArray(O.minis[id]) && existsSync(asset(`mini/${id}.png`)), `a small picture of ${id} for the training ring`);
    }
});
