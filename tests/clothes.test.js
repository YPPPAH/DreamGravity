import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { T } from '../js/data/tuning.js';
import { CLOTHES } from '../js/data/clothes.js';
import { PLAZA } from '../js/data/plaza.js';
import { CAPES, CLOTHS, FREE_HAIRS, HAIRS, HAT_NAMES, TOPS, capeCloth, clothName, kindOf, topCloth } from '../js/data/looks.js';
import { CAPE_MARKS, HAIR, HATS, HERO, TOP_CUTS } from '../js/data/hero.js';
import { applyOp } from '../js/game/ops.js';
import { newSave, migrate, SAVE_VERSION } from '../js/game/save.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { defaultProfile, profileOf, readLook, writeLook } from '../js/game/profile.js';

const NOW = Date.parse('2026-12-13T12:00:00Z');
const ctx = { now: NOW, dateKey: '2026-12-13' };
const op = (save, o) => applyOp(save, o, ctx);
const rich = (coins = 100000) => { const s = newSave(7, NOW); return { ...s, coins, player: { xp: playerXpFor(unlockLevel('clothes')) } }; };
const asset = (p) => new URL(`../assets/${p}`, import.meta.url);

test('every hat, cape, top and hairstyle has a name and a drawing that fits its frame with the outline', () => {
    assert.deepEqual(Object.keys(HATS).sort(), Object.keys(HAT_NAMES).sort());
    assert.deepEqual(Object.keys(CAPE_MARKS).sort(), Object.keys(CAPES).sort());
    assert.deepEqual(Object.keys(TOP_CUTS).sort(), Object.keys(TOPS).sort());
    assert.deepEqual(Object.keys(HAIR).sort(), Object.keys(HAIRS).filter((id) => id !== 'hood').sort(), 'the hood is the round hair in the cape\'s colour');
    const words = [...Object.keys(HAT_NAMES), ...Object.keys(CAPES), ...Object.keys(TOPS), ...Object.keys(HAIRS), ...Object.keys(CLOTHS)];
    assert.equal(new Set(words).size, words.length, 'each a word of its own');
    const [w, rows] = HERO.frame;
    const hairColours = { h: 1, H: 1, d: 1, r: 1, s: 1 };
    const body = { u: 1, t: 1, T: 1, s: 1, S: 1, b: 1, g: 1, p: 1 };
    const all = [...Object.entries(HATS), ...Object.entries(CAPE_MARKS), ...Object.entries(TOP_CUTS).map(([id, t]) => [id, { ...t, colours: { ...body, ...t.colours } }]),
        ...Object.entries(HAIR).map(([id, t]) => [id, { ...t, colours: hairColours }])];
    for (const [id, thing] of all) {
        for (const view of [...HERO.rows, ...(thing.back ? ['back'] : [])]) {
            const [from, ...lines] = thing[view];
            assert.ok(from >= 1 && from + lines.length <= rows, `${id} ${view}`);
            for (const line of lines) {
                assert.ok(line.length <= w - 1 && (line[0] ?? '.') === '.', `${id} ${view}: a pixel is left for the outline`);
                for (const c of line) assert.ok(c === '.' || thing.colours[c], `${id} ${view}: the colour ${c}`);
            }
        }
    }
    for (const id of Object.keys(CAPES)) assert.equal(capeCloth(id).length, 3);
    for (const id of Object.keys(TOPS)) assert.equal(topCloth(id).length, 3);
    // what is sold: every hat but the event's, every cape and top, every hairstyle but the free ones
    const sold = Object.keys(T.clothes.prices);
    assert.deepEqual(sold.map(kindOf).filter((k) => !k), []);
    for (const id of [...Object.keys(HAT_NAMES).filter((id) => id !== 'santa'), ...Object.keys(CAPES), ...Object.keys(TOPS), ...Object.keys(HAIRS).filter((id) => !FREE_HAIRS.includes(id))]) assert.ok(sold.includes(id), id);
    assert.ok(FREE_HAIRS.every((id) => kindOf(id) === null && HAIRS[id]));
});

test('the room: a stand for everything that is sold, and nothing else; the door leads back', () => {
    const stands = Object.keys(CLOTHES.places).filter((id) => /^(hat|cape|top|hair)_/.test(id));
    assert.deepEqual(stands.map((id) => id.split('_')[1]).sort(), Object.keys(T.clothes.prices).sort());
    for (const id of stands) {
        const [kind, what] = id.split('_');
        assert.equal(kindOf(what), kind);
        assert.equal(CLOTHES.places[id].name, clothName(what));
        assert.ok(existsSync(asset(`clothes/${CLOTHES.places[id].sprite}.png`)), id);
    }
    for (const pic of ['ground', 'front', 'tile', 'hat-none', 'cape-none', 'top-none', 'hair-none', ...CLOTHES.props.map((p) => p.sprite)]) assert.ok(existsSync(asset(`clothes/${pic}.png`)), pic);
    assert.equal(CLOTHES.places.door.to, 'plaza');
    for (const season of Object.values(PLAZA.seasons)) {
        const p = season.places.clothes;
        assert.deepEqual([p.name, p.to, !!p.soon, !!p.site], ['Clothes shop', 'clothes', false, true]);
        assert.ok(existsSync(asset(`plaza/${p.sprite}.png`)) && existsSync(asset(`plaza/${p.site}.png`)));
    }
});

test('buying: paid once, the player\'s for good, and put on at once', () => {
    assert.throws(() => op(newSave(7, NOW), { type: 'clothesBuy', items: ['beanie'] }), /clothes shop opens at level 6/);
    const before = rich();
    const price = T.clothes.prices.tophat + T.clothes.prices.starry;
    const { save: s, result } = op(before, { type: 'clothesBuy', items: ['tophat', 'starry'] });
    assert.deepEqual([result, s.coins, s.closet, s.hat], [{ items: ['tophat', 'starry'], price }, before.coins - price, ['tophat', 'starry'], 'tophat']);
    const me = profileOf(s);
    assert.deepEqual([me.name, me.hat, readLook(me.look)], [profileOf(before).name, 'tophat', { ...readLook(profileOf(before).look), cape: 'starry' }]);
    assert.throws(() => op(s, { type: 'clothesBuy', items: ['starry'] }), /yours already/);
    assert.throws(() => op(rich(T.clothes.prices.viking - 1), { type: 'clothesBuy', items: ['viking'] }), /1 more coins/);
    for (const items of [undefined, [], ['santa'], ['teal'], ['toString'], [null], 'beanie']) assert.throws(() => op(rich(), { type: 'clothesBuy', items }), /no such thing/, String(items));
    assert.throws(() => op(rich(), { type: 'clothesBuy', items: ['beanie', 'straw'] }), /One of each/);
    assert.equal(op(rich(), { type: 'clothesBuy', items: ['beanie', 'beanie'] }).result.price, T.clothes.prices.beanie, 'the same twice is paid once');
    // a hat, a cape, a top and a hairstyle at once: all of them on
    const all = op(rich(), { type: 'clothesBuy', items: ['cap', 'flame', 'sailor', 'afro'] }).save;
    assert.deepEqual([all.hat, readLook(profileOf(all).look)], ['cap', { ...readLook(profileOf(rich()).look), cape: 'flame', top: 'sailor', hair: 'afro' }]);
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

test('hairstyles and tops: the free ones for everybody, the others once bought; a save keeps only what is the player\'s', () => {
    const s = rich();
    const look = (parts) => writeLook({ ...readLook(profileOf(s).look), ...parts });
    for (const hair of FREE_HAIRS) assert.equal(readLook(op(s, { type: 'setProfile', look: look({ hair }) }).save.profile.look).hair, hair);
    assert.throws(() => op(s, { type: 'setProfile', look: look({ hair: 'mohawk' }) }), /hairstyle is not yours yet/);
    assert.throws(() => op(s, { type: 'setProfile', look: look({ top: 'tux' }) }), /top is not yours yet/);
    const made = readLook(defaultProfile(s.seed).look);
    assert.ok(FREE_HAIRS.includes(made.hair) && CLOTHS[made.top], 'a look made for a game is of what is free');
    const owned = op(s, { type: 'clothesBuy', items: ['mohawk', 'tux'] }).save;
    const worn = op(owned, { type: 'setProfile', look: look({ hair: 'bob', top: 'red' }) }).save;
    assert.deepEqual([readLook(op(worn, { type: 'setProfile', look: look({ hair: 'mohawk', top: 'tux' }) }).save.profile.look).hair], ['mohawk'], 'and back on');
    // a save with a look of what is not the player's: those parts go back to the plain ones
    const odd = migrate({ ...structuredClone(owned), closet: [] });
    assert.deepEqual([readLook(odd.profile.look).hair, readLook(odd.profile.look).top], [made.hair, made.top]);
});

test('the crown: bought and worn only by who holds the Sunken Crown, and gone from sight when it is not held', () => {
    assert.throws(() => op(rich(), { type: 'clothesBuy', items: ['crown'] }), /only for who holds the Sunken Crown/);
    const holder = rich();
    holder.cards['sunken_crown#1'] = { id: 'sunken_crown', n: 1, q: {}, xp: 0 };
    const s = op(holder, { type: 'clothesBuy', items: ['crown'] }).save;
    assert.deepEqual([s.hat, profileOf(s).hat, s.coins], ['crown', 'crown', holder.coins - T.clothes.prices.crown]);
    const without = structuredClone(s);
    delete without.cards['sunken_crown#1'];
    assert.equal(profileOf(without).hat, undefined, 'the treasure gone, nobody sees the crown');
    assert.throws(() => op(op(without, { type: 'setProfile', hat: null }).save, { type: 'setProfile', hat: 'crown' }), /only for who holds/);
    assert.equal(op(op(s, { type: 'setProfile', hat: null }).save, { type: 'setProfile', hat: 'crown' }).save.hat, 'crown', 'held again: on again');
    assert.ok(Object.entries(T.clothes.prices).filter(([id]) => kindOf(id) === 'hair').every(([, p]) => p === T.clothes.prices.pony), 'every hairstyle the same price');
});
