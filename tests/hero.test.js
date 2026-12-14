// The player's character: its layers fit its frame, and there is a drawing for everything a look can be.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HERO, HEAD, TORSO, LEGS, CAPE, HAIR, HATS } from '../js/data/hero.js';
import { HAIRS, HAIR_COLOURS, SKINS, CLOTHS, OLD_CLOAKS } from '../js/data/looks.js';
import { PARTS, PLAIN_LOOK, isLook, readLook, writeLook } from '../js/game/profile.js';

const [W, H] = HERO.frame;
const fits = (name, [from, ...rows], letters) => {
    assert.ok(from >= 0 && from + rows.length <= H, `${name} is in the frame`);
    for (const row of rows) {
        assert.ok(row.length <= W - 2 * HERO.pad[0], `${name}: ${row}`);
        for (const c of row) assert.ok(c === '.' || letters.includes(c), `${name}: a colour for ${c}`);
    }
};

test('every layer fits the frame, in letters that have a colour', () => {
    for (const view of HERO.rows) {
        fits(`head ${view}`, HEAD[view], 'sSoe');
        fits(`torso ${view}`, TORSO[view], 'utTsSpbg');
        fits(`cape ${view}`, CAPE[view], 'cCDg');
        for (const [legs] of HERO.steps) fits(`legs ${view} ${legs}`, (LEGS[view] || LEGS.down)[legs], 'pqfFG');
        for (const [id, style] of Object.entries(HAIR)) fits(`${id} ${view}`, style[view], 'hHdrs');
        for (const [id, hat] of Object.entries(HATS)) fits(`${id} ${view}`, hat[view], Object.keys(hat.colours).join(''));
    }
    for (const [id, style] of Object.entries(HAIR)) if (style.back) fits(`${id} behind`, style.back, 'hHd');
    // a body of the usual height is drawn `lift` rows lower than the layers have it, a tall one `tall` rows taller: both
    // stand on the same feet, and the tallest hat still has a row over it
    assert.equal(HERO.feet[1], H - 1);
    assert.equal(28 + HERO.lift + HERO.pad[1], H, 'the layers are drawn for a frame of 28 rows, `pad` in from the top');
    assert.equal(20 + 2 * HERO.pad[0], W, 'and of 20 columns, `pad` in from either side');
    assert.equal(HERO.stretch.legs.length + HERO.stretch.body.length, HERO.tall, 'a tall body is taller by its longer legs and chest');
    const top = Math.min(...Object.values(HATS).flatMap((hat) => HERO.rows.map((v) => hat[v][0])), ...Object.values(HAIR).flatMap((st) => HERO.rows.map((v) => st[v][0])));
    assert.ok(top + HERO.pad[1] >= 1, 'room for the outline over the tallest hat or hair, on a tall body');
});

test('there is hair for every style, three tones of every colour, and room for the outline at both sides', () => {
    assert.deepEqual(Object.keys(HAIRS).filter((id) => id !== 'hood').sort(), Object.keys(HAIR).sort());
    for (const list of [HAIR_COLOURS, SKINS, CLOTHS]) for (const tones of Object.values(list)) assert.ok(tones.length === 3 && tones.every((c) => /^#[0-9a-f]{6}$/.test(c)));
    for (const [id, style] of Object.entries(HAIR)) for (const [view, rows] of Object.entries(style)) for (const row of rows.slice(1)) assert.ok(row.length < W && (row[0] ?? '.') === '.', `${id} ${view}: ${row}`);
});

test('a look is written and read the same, the old cloaks too', () => {
    const look = { hair: 'curly', hairc: 'pink', skin: 'dark', top: 'purple', pants: 'grey', cape: 'none', boots: 'leather', face: 'none', neck: 'none', back: 'none', jewel: 'none', body: 'normal' };
    assert.deepEqual(readLook(writeLook(look)), look);
    // a tall body is one more word; a look without it is of the usual height
    assert.equal(writeLook({ ...look, body: 'tall' }), 'curly.pink.dark.purple.grey.none.tall');
    assert.deepEqual(readLook('curly.pink.dark.purple.grey.none.tall'), { ...look, body: 'tall' });
    assert.equal(writeLook(look), 'curly.pink.dark.purple.grey.none');
    for (const bad of ['curly.pink.dark.purple.grey.none.short', 'curly.pink.dark.purple.grey.none.tall.tall']) assert.equal(isLook(bad), false, bad);
    for (const [part, ids] of Object.entries(PARTS)) for (const id of ids) assert.ok(isLook(writeLook({ ...look, [part]: id })));
    for (const old of OLD_CLOAKS) assert.deepEqual([readLook(old).hair, readLook(old).cape], ['hood', old]);
    assert.ok(isLook(PLAIN_LOOK));
    // boots and accessories: four words more, left out while they are the leather boots and nothing
    assert.equal(writeLook({ ...look, boots: 'redboots' }), 'curly.pink.dark.purple.grey.none.redboots.none.none.none');
    assert.equal(writeLook({ ...look, boots: 'redboots', body: 'tall' }), 'curly.pink.dark.purple.grey.none.redboots.none.none.none.tall');
    assert.deepEqual(readLook('curly.pink.dark.purple.grey.none.redboots.none.none.none.tall'), { ...look, boots: 'redboots', body: 'tall' });
    assert.equal(writeLook(readLook('curly.pink.dark.purple.grey.none.leather.none.none.none')), 'curly.pink.dark.purple.grey.none');
    for (const bad of ['curly.pink.dark.purple.grey.none.redboots', 'curly.pink.dark.purple.grey.none.red.none.none.none', 'curly.pink.dark.purple.grey.none.redboots.none.none.none.none']) assert.equal(isLook(bad), false, bad);
    // a piece of the jeweler's worn: one word more again, left out while there is none
    assert.equal(writeLook({ ...look, jewel: 'ruby_ring' }), 'curly.pink.dark.purple.grey.none.leather.none.none.none.ruby_ring');
    assert.deepEqual(readLook('curly.pink.dark.purple.grey.none.leather.none.none.none.ruby_ring.tall'), { ...look, jewel: 'ruby_ring', body: 'tall' });
    for (const [part, ids] of Object.entries(PARTS)) for (const id of ids) assert.ok(isLook(writeLook({ ...look, [part]: id })));
    for (const bad of [null, undefined, 7, {}, '', 'curly', 'curly.pink.dark.purple.grey', '....', 'constructor.pink.dark.purple.grey.none', '__proto__']) assert.equal(isLook(bad), false, String(bad));
});
