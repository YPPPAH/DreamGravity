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
        assert.ok(row.length <= W, `${name}: ${row}`);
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
});

test('there is hair for every style, three tones of every colour, and room for the outline at both sides', () => {
    assert.deepEqual(Object.keys(HAIRS).filter((id) => id !== 'hood').sort(), Object.keys(HAIR).sort());
    for (const list of [HAIR_COLOURS, SKINS, CLOTHS]) for (const tones of Object.values(list)) assert.ok(tones.length === 3 && tones.every((c) => /^#[0-9a-f]{6}$/.test(c)));
    for (const [id, style] of Object.entries(HAIR)) for (const [view, rows] of Object.entries(style)) for (const row of rows.slice(1)) assert.ok(row.length < W && (row[0] ?? '.') === '.', `${id} ${view}: ${row}`);
});

test('a look is written and read the same, the old cloaks too', () => {
    const look = { hair: 'curly', hairc: 'pink', skin: 'dark', top: 'purple', pants: 'grey', cape: 'none' };
    assert.deepEqual(readLook(writeLook(look)), look);
    for (const [part, ids] of Object.entries(PARTS)) for (const id of ids) assert.ok(isLook(writeLook({ ...look, [part]: id })));
    for (const old of OLD_CLOAKS) assert.deepEqual([readLook(old).hair, readLook(old).cape], ['hood', old]);
    assert.ok(isLook(PLAIN_LOOK));
    for (const bad of [null, undefined, 7, {}, '', 'curly', 'curly.pink.dark.purple.grey', '....', 'constructor.pink.dark.purple.grey.none', '__proto__']) assert.equal(isLook(bad), false, String(bad));
});
