import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { T } from '../js/data/tuning.js';
import { CLOTHES } from '../js/data/clothes.js';
import { PLAZA } from '../js/data/plaza.js';
import { CAPES, CLOTHS, HAT_NAMES, capeCloth } from '../js/data/looks.js';
import { CAPE_MARKS, HATS, HERO } from '../js/data/hero.js';
import { applyOp } from '../js/game/ops.js';
import { newSave, migrate, SAVE_VERSION } from '../js/game/save.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { profileOf, readLook, writeLook } from '../js/game/profile.js';

const NOW = Date.parse('2026-12-13T12:00:00Z');
const ctx = { now: NOW, dateKey: '2026-12-13' };
const op = (save, o) => applyOp(save, o, ctx);
const rich = (coins = 100000) => { const s = newSave(7, NOW); return { ...s, coins, player: { xp: playerXpFor(unlockLevel('clothes')) } }; };
const asset = (p) => new URL(`../assets/${p}`, import.meta.url);

test('every hat and cape has a name and a drawing that fits its frame with the outline', () => {
    assert.deepEqual(Object.keys(HATS).sort(), Object.keys(HAT_NAMES).sort());
    assert.deepEqual(Object.keys(CAPE_MARKS).sort(), Object.keys(CAPES).sort());
    assert.ok(!Object.keys(CAPES).some((id) => CLOTHS[id] || HAT_NAMES[id]), 'a word of its own');
    const [w, rows] = HERO.frame;
    for (const [id, thing] of [...Object.entries(HATS), ...Object.entries(CAPE_MARKS)]) {
        for (const view of HERO.rows) {
            const [from, ...lines] = thing[view];
            assert.ok(from >= 1 && from + lines.length <= rows, `${id} ${view}`);
            for (const line of lines) {
                assert.ok(line.length <= w - 1 && (line[0] ?? '.') === '.', `${id} ${view}: a pixel is left for the outline`);
                for (const c of line) assert.ok(c === '.' || thing.colours[c], `${id} ${view}: the colour ${c}`);
            }
        }
    }
    for (const id of Object.keys(CAPES)) assert.equal(capeCloth(id).length, 3);
});

test('the room: a stand for everything that is sold, and nothing else; the door leads back', () => {
    const stands = Object.keys(CLOTHES.places).filter((id) => /^(hat|cape)_/.test(id));
    assert.deepEqual(stands.map((id) => id.split('_')[1]).sort(), Object.keys(T.clothes.prices).sort());
    for (const id of stands) {
        const [kind, what] = id.split('_');
        assert.equal(CLOTHES.places[id].name, kind === 'hat' ? HAT_NAMES[what] : CAPES[what].name);
        assert.ok(existsSync(asset(`clothes/${CLOTHES.places[id].sprite}.png`)), id);
    }
    for (const pic of ['ground', 'front', 'tile', 'hat-none', 'cape-none', ...CLOTHES.props.map((p) => p.sprite)]) assert.ok(existsSync(asset(`clothes/${pic}.png`)), pic);
    assert.equal(CLOTHES.places.door.to, 'plaza');
    for (const season of Object.values(PLAZA.seasons)) {
        const p = season.places.clothes;
        assert.deepEqual([p.name, p.to, !!p.soon, !!p.site], ['Clothes shop', 'clothes', false, true]);
        assert.ok(existsSync(asset(`plaza/${p.sprite}.png`)) && existsSync(asset(`plaza/${p.site}.png`)));
    }
});

test('buying: paid once, the player\'s for good, and put on at once', () => {
    assert.throws(() => op(newSave(7, NOW), { type: 'clothesBuy', items: ['beanie'] }), /clothes shop opens at level 5/);
    const before = rich();
    const price = T.clothes.prices.tophat + T.clothes.prices.starry;
    const { save: s, result } = op(before, { type: 'clothesBuy', items: ['tophat', 'starry'] });
    assert.deepEqual([result, s.coins, s.closet, s.hat], [{ items: ['tophat', 'starry'], price }, before.coins - price, ['tophat', 'starry'], 'tophat']);
    const me = profileOf(s);
    assert.deepEqual([me.name, me.hat, readLook(me.look)], [profileOf(before).name, 'tophat', { ...readLook(profileOf(before).look), cape: 'starry' }]);
    assert.throws(() => op(s, { type: 'clothesBuy', items: ['starry'] }), /yours already/);
    assert.throws(() => op(rich(T.clothes.prices.crown - 1), { type: 'clothesBuy', items: ['crown'] }), /1 more coins/);
    for (const items of [undefined, [], ['santa'], ['teal'], ['toString'], [null], 'beanie', ['beanie', 'straw', 'crown']]) assert.throws(() => op(rich(), { type: 'clothesBuy', items }), /no such thing/, String(items));
    assert.equal(op(rich(), { type: 'clothesBuy', items: ['beanie', 'beanie'] }).result.price, T.clothes.prices.beanie, 'the same twice is paid once');
});

test('what is owned is put on and taken off; what is not stays on its stand', () => {
    const s = op(rich(), { type: 'clothesBuy', items: ['tophat', 'royal'] }).save;
    const off = op(s, { type: 'setProfile', hat: null }).save;
    assert.deepEqual([off.hat, off.closet, off.profile], [null, s.closet, s.profile]);
    assert.equal(op(off, { type: 'setProfile', hat: 'tophat' }).save.hat, 'tophat');
    assert.throws(() => op(s, { type: 'setProfile', hat: 'crown' }), /not yours yet/);
    const look = (cape) => writeLook({ ...readLook(profileOf(s).look), cape });
    assert.throws(() => op(s, { type: 'setProfile', look: look('starry') }), /not yours yet/);
    const plain = op(s, { type: 'setProfile', look: look('none'), hat: null }).save;
    assert.deepEqual([readLook(plain.profile.look).cape, plain.hat], ['none', null]);
    assert.equal(readLook(op(plain, { type: 'setProfile', look: look('royal') }).save.profile.look).cape, 'royal', 'and back on');
});

test('a save keeps only what is the player\'s; one from before gets its Santa hat in the closet', () => {
    const s = op(rich(), { type: 'clothesBuy', items: ['wizard', 'striped'] }).save;
    const same = migrate(structuredClone(s));
    assert.deepEqual([same.closet, same.hat, readLook(same.profile.look).cape], [['wizard', 'striped'], 'wizard', 'striped']);
    const odd = migrate({ ...structuredClone(s), closet: ['wizard', 'wizard', 'teal', 5, 'toString'], hat: 'crown' });
    assert.deepEqual([odd.closet, odd.hat, readLook(odd.profile.look).cape], [['wizard'], null, 'none']);
    const { closet, ...old } = structuredClone(rich());
    const now = migrate({ ...old, v: 23, hat: 'santa' });
    assert.deepEqual([now.v, now.closet, now.hat], [SAVE_VERSION, ['santa'], 'santa']);
});
