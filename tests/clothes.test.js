import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { T } from '../js/data/tuning.js';
import { CLOTHES } from '../js/data/clothes.js';
import { CLOTHESBACK } from '../js/data/clothesback.js';
import { PLAZA } from '../js/data/plaza.js';
import { CAPES, CLOTHS, DYES, FREE_HAIRS, FREE_HAIR_COLOURS, HAIRS, HAIR_COLOURS, HAT_NAMES, HAT_NEEDS, TOPS, SEASONAL, WEEKLY, capeCloth, clothName, forSale, kindOf, topCloth } from '../js/data/looks.js';
import { CAPE_MARKS, HAIR, HATS, HERO, TOP_CUTS } from '../js/data/hero.js';
import { applyOp } from '../js/game/ops.js';
import { newSave, migrate, SAVE_VERSION } from '../js/game/save.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { defaultProfile, mayWear, profileOf, readLook, writeLook } from '../js/game/profile.js';
import { ALWAYS, priceAt } from '../js/game/stock.js';

const NOW = Date.parse('2026-12-13T12:00:00Z');
const ctx = { now: NOW, dateKey: '2026-12-13' };
const op = (save, o) => applyOp(save, o, ctx);
const rich = (coins = 100000) => { const s = newSave(7, NOW); return { ...s, coins, player: { xp: playerXpFor(unlockLevel('clothes')) } }; };
const asset = (p) => new URL(`../assets/${p}`, import.meta.url);
const price = (id) => T.clothes.prices[kindOf(id)];
const costs = (save, items) => items.reduce((sum, id) => sum + priceAt(save, id, NOW), 0);          // (some may be on sale today)
const SOLD = [...Object.keys(HAT_NAMES), ...Object.keys(CAPES), ...Object.keys(TOPS), ...Object.keys(HAIRS), ...Object.keys(DYES)].filter(forSale);

test('every hat, cape, top and hairstyle has a name and a drawing that fits its frame with the outline', () => {
    assert.deepEqual(Object.keys(HATS).sort(), Object.keys(HAT_NAMES).sort());
    assert.deepEqual(Object.keys(CAPE_MARKS).sort(), Object.keys(CAPES).sort());
    assert.deepEqual(Object.keys(TOP_CUTS).sort(), Object.keys(TOPS).sort());
    assert.deepEqual(Object.keys(HAIR).sort(), Object.keys(HAIRS).filter((id) => id !== 'hood').sort(), 'the hood is the round hair in the cape\'s colour');
    // (each a word of its own; a cloth and a hair colour may share one, white or black: a look's word says which part)
    const words = [...Object.keys(HAT_NAMES), ...Object.keys(CAPES), ...Object.keys(TOPS), ...Object.keys(HAIRS), ...new Set([...Object.keys(CLOTHS), ...Object.keys(HAIR_COLOURS)])];
    assert.equal(new Set(words).size, words.length, 'each a word of its own');
    assert.ok(CLOTHS.white && CLOTHS.black && Object.keys(CLOTHS).every((id) => !Object.hasOwn(DYES, id) || id === 'white'), 'white and black cloth');
    const [w, rows] = [20, 28];                 // (the layers' frame: js/data/hero.js HERO.pad leaves room round it for the outline)
    const hairColours = { h: 1, H: 1, d: 1, r: 1, s: 1 };
    const body = { u: 1, t: 1, T: 1, s: 1, S: 1, b: 1, g: 1, p: 1 };
    const all = [...Object.entries(HATS), ...Object.entries(CAPE_MARKS), ...Object.entries(TOP_CUTS).map(([id, t]) => [id, { ...t, colours: { ...body, ...t.colours } }]),
        ...Object.entries(HAIR).map(([id, t]) => [id, { ...t, colours: hairColours }])];
    for (const [id, thing] of all) {
        for (const view of [...HERO.rows, ...(thing.back ? ['back'] : [])]) {
            const [from, ...lines] = thing[view];
            assert.ok(from >= 0 && from + lines.length <= rows, `${id} ${view}`);
            for (const line of lines) {
                assert.ok(line.length <= w, `${id} ${view}: in the frame`);
                for (const c of line) assert.ok(c === '.' || thing.colours[c], `${id} ${view}: the colour ${c}`);
            }
        }
    }
    for (const id of Object.keys(CAPES)) assert.equal(capeCloth(id).length, 3);
    for (const id of Object.keys(TOPS)) assert.equal(topCloth(id).length, 3);
    assert.deepEqual(Object.keys(DYES).sort(), Object.keys(HAIR_COLOURS).filter((id) => !FREE_HAIR_COLOURS.includes(id)).sort(), 'every colour but the free ones is a dye');
    assert.ok(FREE_HAIRS.every((id) => kindOf(id) === null && HAIRS[id]) && FREE_HAIR_COLOURS.every((id) => kindOf(id) === null && HAIR_COLOURS[id]));
});

test('one price for each kind; the Santa hat and the crown are not sold', () => {
    assert.deepEqual(Object.keys(T.clothes.prices).sort(), ['back', 'boots', 'cape', 'face', 'hair', 'hairc', 'hat', 'neck', 'top']);
    assert.ok(Object.values(T.clothes.prices).every((p) => Number.isInteger(p) && p > 0));
    assert.ok(!SOLD.includes('santa') && !SOLD.includes('crown') && SOLD.includes('tophat') && SOLD.includes('mint') && SOLD.includes('afro'));
    assert.deepEqual(Object.keys(HAT_NEEDS), ['crown']);
});

test('the rooms: a stand for everything that is sold, and nothing else; the doors lead on and back', () => {
    // the shop's room and its back room: what is always sold stands on its own stand; the season's and the week's change
    const ROOMS = { clothes: CLOTHES, clothesback: CLOTHESBACK };
    const stands = Object.values(ROOMS).flatMap((room) => Object.keys(room.places)).filter((id) => /^(hat|cape|top|hair|hairc|boots|face|neck)_/.test(id));
    assert.deepEqual(stands.map((id) => id.split('_')[1]).sort(), [...ALWAYS].sort());
    for (const id of stands) {
        const [kind, what] = id.split('_');
        const room = CLOTHES.places[id] ? 'clothes' : 'clothesback';
        assert.equal(kindOf(what), kind);
        assert.equal(ROOMS[room].places[id].name, clothName(what));
        assert.ok(existsSync(asset(`${room}/${ROOMS[room].places[id].sprite}.png`)), id);
    }
    const slots = (re) => Object.keys(CLOTHESBACK.places).filter((id) => re.test(id)).length;
    assert.ok(slots(/^season_\d+$/) >= Math.max(...Object.values(SEASONAL).map((list) => list.length)), 'a stand for each of the biggest season\'s things (one it leaves empty shows something of the season)');
    for (const [kind, n] of Object.entries(T.clothes.weekly)) assert.equal(slots(new RegExp(`^week${kind}_\\d+$`)), n, kind);
    for (const id of [...Object.values(SEASONAL).flat(), ...WEEKLY]) assert.ok(existsSync(asset(`clothesback/${kindOf(id)}-${id}.png`)), id);
    for (const season of Object.keys(SEASONAL)) for (const pic of [`season-${season}`, `sign-${season}`]) assert.ok(existsSync(asset(`clothesback/${pic}.png`)), pic);
    for (const pic of ['ground', 'front', 'tile', 'hat-none', 'cape-none', 'top-none', 'hair-none', 'hairc-none', ...CLOTHES.props.map((p) => p.sprite)]) assert.ok(existsSync(asset(`clothes/${pic}.png`)), pic);
    for (const pic of ['ground', 'front', 'tile', 'hat-none', 'cape-none', 'top-none', 'boots-none', ...CLOTHESBACK.props.map((p) => p.sprite)]) assert.ok(existsSync(asset(`clothesback/${pic}.png`)), pic);
    assert.deepEqual([CLOTHES.places.door.to, CLOTHES.places.backroom.to, CLOTHESBACK.places.door.to], ['plaza', 'clothesback', 'clothes']);
    for (const season of Object.values(PLAZA.seasons)) {
        const p = season.places.clothes;
        assert.deepEqual([p.name, p.to, !!p.soon, !!p.site], ['Clothes shop', 'clothes', false, true]);
        assert.ok(existsSync(asset(`plaza/${p.sprite}.png`)) && existsSync(asset(`plaza/${p.site}.png`)));
    }
});

test('buying: paid once, the player\'s for good, and put on at once', () => {
    assert.throws(() => op(newSave(7, NOW), { type: 'clothesBuy', items: ['beanie'] }), /clothes shop opens at level 6/);
    const before = rich();
    const { save: s, result } = op(before, { type: 'clothesBuy', items: ['tophat', 'starry'] });
    const paid = costs(before, ['tophat', 'starry']);
    assert.deepEqual([result, s.coins, s.closet, s.hat], [{ items: ['tophat', 'starry'], price: paid }, before.coins - paid, ['tophat', 'starry'], 'tophat']);
    const me = profileOf(s);
    assert.deepEqual([me.name, me.hat, readLook(me.look)], [profileOf(before).name, 'tophat', { ...readLook(profileOf(before).look), cape: 'starry' }]);
    assert.throws(() => op(s, { type: 'clothesBuy', items: ['starry'] }), /yours already/);
    assert.throws(() => op(rich(costs(rich(), ['viking']) - 1), { type: 'clothesBuy', items: ['viking'] }), /1 more coins/);
    for (const items of [undefined, [], ['santa'], ['crown'], ['teal'], ['brown'], ['short'], ['toString'], [null], 'beanie']) assert.throws(() => op(rich(), { type: 'clothesBuy', items }), /no such thing/, String(items));
    assert.throws(() => op(rich(), { type: 'clothesBuy', items: ['beanie', 'straw'] }), /One of each/);
    assert.equal(op(rich(), { type: 'clothesBuy', items: ['beanie', 'beanie'] }).result.price, costs(rich(), ['beanie']), 'the same twice is paid once');
    // a hat, a cape, a top, a hairstyle and a dye at once: all of them on
    const all = op(rich(), { type: 'clothesBuy', items: ['cap', 'flame', 'sailor', 'afro', 'violet'] });
    assert.equal(all.result.price, costs(rich(), ['cap', 'flame', 'sailor', 'afro', 'violet']));
    assert.deepEqual([all.save.hat, readLook(profileOf(all.save).look)], ['cap', { ...readLook(profileOf(rich()).look), cape: 'flame', top: 'sailor', hair: 'afro', hairc: 'violet' }]);
});

test('what is owned is put on and taken off; what is not stays on its stand', () => {
    const s = op(rich(), { type: 'clothesBuy', items: ['tophat', 'royal'] }).save;
    const off = op(s, { type: 'setProfile', hat: null }).save;
    assert.deepEqual([off.hat, off.closet, off.profile], [null, s.closet, s.profile]);
    assert.equal(op(off, { type: 'setProfile', hat: 'tophat' }).save.hat, 'tophat');
    assert.throws(() => op(s, { type: 'setProfile', hat: 'wizard' }), /not yours yet/);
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
    const odd = migrate({ ...structuredClone(s), closet: ['wizard', 'wizard', 'teal', 5, 'toString', 'crown'], hat: 'tophat' });
    assert.deepEqual([odd.closet, odd.hat, readLook(odd.profile.look).cape], [['wizard'], null, 'none']);
    const { closet, ...old } = structuredClone(rich());
    const now = migrate({ ...old, v: 23, hat: 'santa' });
    assert.deepEqual([now.v, now.closet, now.hat], [SAVE_VERSION, ['santa'], 'santa']);
});

test('hairstyles, dyes and tops: the free ones for everybody, the others once bought; a save keeps only what is the player\'s', () => {
    const s = rich();
    const look = (parts) => writeLook({ ...readLook(profileOf(s).look), ...parts });
    for (const hair of FREE_HAIRS) assert.equal(readLook(op(s, { type: 'setProfile', look: look({ hair }) }).save.profile.look).hair, hair);
    for (const hairc of FREE_HAIR_COLOURS) assert.equal(readLook(op(s, { type: 'setProfile', look: look({ hairc }) }).save.profile.look).hairc, hairc);
    assert.throws(() => op(s, { type: 'setProfile', look: look({ hair: 'mohawk' }) }), /hairstyle is not yours yet/);
    assert.throws(() => op(s, { type: 'setProfile', look: look({ hairc: 'mint' }) }), /hair colour is not yours yet/);
    assert.throws(() => op(s, { type: 'setProfile', look: look({ top: 'tux' }) }), /top is not yours yet/);
    const made = readLook(defaultProfile(s.seed).look);
    assert.ok(FREE_HAIRS.includes(made.hair) && FREE_HAIR_COLOURS.includes(made.hairc) && CLOTHS[made.top], 'a look made for a game is of what is free');
    const owned = op(s, { type: 'clothesBuy', items: ['mohawk', 'tux', 'mint'] }).save;
    const worn = op(owned, { type: 'setProfile', look: look({ hair: 'short', top: 'red', hairc: 'brown' }) }).save;
    assert.deepEqual(readLook(op(worn, { type: 'setProfile', look: look({ hair: 'mohawk', top: 'tux', hairc: 'mint' }) }).save.profile.look), { ...readLook(look({})), hair: 'mohawk', top: 'tux', hairc: 'mint' }, 'and back on');
    // a save with a look of what is not the player's: those parts go back to the plain ones
    const odd = migrate({ ...structuredClone(owned), closet: [] });
    const parts = readLook(odd.profile.look);
    assert.deepEqual([parts.hair, parts.top, parts.hairc], [made.hair, made.top, made.hairc]);
});

test('the height: free for everybody, kept through the clothes shop', () => {
    const s = rich();
    const tall = writeLook({ ...readLook(profileOf(s).look), body: 'tall' });
    const t = op(s, { type: 'setProfile', look: tall }).save;
    assert.equal(readLook(profileOf(t).look).body, 'tall');
    const bought = op(t, { type: 'clothesBuy', items: ['leafy'] }).save;
    assert.deepEqual([readLook(profileOf(bought).look).body, readLook(profileOf(bought).look).cape], ['tall', 'leafy']);
    assert.equal(readLook(migrate(structuredClone(bought)).profile.look).body, 'tall');
});

test('the crown: not sold; worn by who holds the Sunken Crown, and gone from sight when it is not held', () => {
    const s = rich();
    assert.equal(mayWear(s, 'hat', 'crown'), false);
    assert.throws(() => op(s, { type: 'setProfile', hat: 'crown' }), /only for who holds the Sunken Crown/);
    const holder = rich();
    holder.cards['sunken_crown#1'] = { id: 'sunken_crown', n: 1, q: {}, xp: 0 };
    assert.equal(mayWear(holder, 'hat', 'crown'), true, 'it comes with the treasure, nothing to pay');
    const on = op(holder, { type: 'setProfile', hat: 'crown' }).save;
    assert.deepEqual([on.hat, profileOf(on).hat, on.coins, on.closet], ['crown', 'crown', holder.coins, []]);
    const without = structuredClone(on);
    delete without.cards['sunken_crown#1'];
    assert.equal(profileOf(without).hat, undefined, 'the treasure gone, nobody sees the crown');
    assert.equal(migrate(structuredClone(without)).hat, 'crown', 'and it is back with the treasure');
});

test('one hairstyle and the natural hair colours are free; what a player wore before the shop stays theirs', () => {
    assert.deepEqual(FREE_HAIRS, ['short']);
    assert.ok(['brown', 'black', 'blond', 'ginger'].every((c) => FREE_HAIR_COLOURS.includes(c)) && FREE_HAIR_COLOURS.every((c) => !DYES[c]));
    assert.deepEqual(readLook('long.blue.light.cream.grey.teal')?.hairc, 'sky', 'a hair colour renamed when it became a dye');
    const old = { ...rich(), v: 23, profile: { name: 'Old', look: 'long.green.light.cream.grey.teal' }, hat: 'santa' };
    delete old.closet;
    const s = migrate(old);
    assert.deepEqual([...s.closet].sort(), ['long', 'mint', 'santa']);
    assert.equal(s.profile.look, 'long.green.light.cream.grey.teal', 'and the look is as it was');
});
