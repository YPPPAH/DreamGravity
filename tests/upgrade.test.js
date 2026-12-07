// Equipment and blessings: no XP; upgraded at the Forge, +1 to +10, for coins and a material of their element.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS, CARD_IDS } from '../js/data/cards.js';
import { evenQuality, statsOf, gainXp, totalXpFor, upgradeOf, upgradeCost, upgradeChance, coinsOf, hasLevels, cardLevel } from '../js/game/cards.js';
import { newSave, migrate, validate, SAVE_VERSION } from '../js/game/save.js';
import { applyOp, upgradeMaterial } from '../js/game/ops.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';

const NOW = 1_800_000_000_000;
const op = (save, o) => applyOp(save, o, { now: NOW, dateKey: '2026-12-06' });
const ids = (kind, rarity) => CARD_IDS.filter((id) => CARDS[id].kind === kind && (!rarity || CARDS[id].rarity === rarity));
const sword = ids('equipment', 'common').find((id) => CARDS[id].element === 'fire');
const charcoal = CARD_IDS.find((id) => CARDS[id].kind === 'material' && CARDS[id].rarity === 'junk' && CARDS[id].element === 'fire');

/** A player with the Forge open, coins, a fire equipment and some fire materials. */
function smith({ coins = 100000, mats = 30, charms = 0 } = {}) {
    const s = newSave(31, NOW);
    s.player.xp = playerXpFor(unlockLevel('forge'));
    s.coins = coins;
    s.cards[`${sword}#1`] = { id: sword, n: 1, q: evenQuality(sword, 50), xp: 0, at: NOW };
    for (let n = 1; n <= mats; n++) s.cards[`${charcoal}#${n}`] = { id: charcoal, n, q: {}, xp: 0, at: NOW + n };
    for (let n = 1; n <= charms; n++) s.cards[`forge_charm#${n}`] = { id: 'forge_charm', n, q: {}, xp: 0, at: NOW + n };
    return s;
}

test('the chance falls evenly from 100% for +1 to 25% for +10; a charm adds to it', () => {
    assert.equal(upgradeChance(1), 100);
    assert.equal(upgradeChance(T.upgrade.max), T.upgrade.last);
    for (let to = 2; to <= T.upgrade.max; to++) assert.ok(upgradeChance(to) < upgradeChance(to - 1));
    assert.equal(upgradeChance(10, true), 25 + T.upgrade.charmPct);
    assert.equal(upgradeChance(1, true), 100, 'never above 100');
});

test('only equipment and blessings are upgraded; they take no XP, each + adds to the roll', () => {
    const card = { id: sword, n: 1, q: evenQuality(sword, 50), xp: 0, at: 0 };
    assert.equal(hasLevels(card), false);
    assert.equal(gainXp(card, 99999), 0, 'no XP');
    assert.equal(cardLevel({ ...card, xp: totalXpFor(15) }), 1);
    const plain = statsOf(card), up = statsOf({ ...card, u: 10 });
    for (const key of Object.keys(plain)) assert.ok(up[key] >= Math.floor(plain[key] * (100 + T.upgrade.pct.equipment * 10) / 100) - 1, key);
    assert.ok(coinsOf({ ...card, u: 10 }) > coinsOf(card), 'an upgraded item is worth more coins');
    assert.equal(upgradeCost({ ...card, u: 10 }), null);
    assert.equal(upgradeCost({ id: 'ember_fox', n: 1, q: evenQuality('ember_fox', 50), xp: 0 }), null, 'a creature levels by XP');
    const c1 = upgradeCost(card), c5 = upgradeCost({ ...card, u: 4 });
    assert.deepEqual([c1.to, c1.element, c5.to], [1, 'fire', 5]);
    assert.ok(c5.coins > c1.coins && c1.coins % 5 === 0);
    const rare = ids('equipment', 'rare')[0];
    assert.ok(upgradeCost({ id: rare, n: 1, q: evenQuality(rare, 50), xp: 0 }).coins > c1.coins, 'a rarer item costs more');
});

test('an upgrade: coins and a material whatever comes of it; +1 always works; a failure keeps the +', () => {
    let s = smith();
    assert.throws(() => op({ ...s, player: { ...s.player, xp: 0 } }, { type: 'upgrade', uid: `${sword}#1` }), /Forge opens/);
    assert.throws(() => op(s, { type: 'upgrade', uid: `${charcoal}#1` }), /Only equipment and blessings/);
    const first = op(s, { type: 'upgrade', uid: `${sword}#1` });
    assert.equal(first.result.ok, true);
    assert.equal(first.save.cards[`${sword}#1`].u, 1);
    assert.equal(first.save.coins, s.coins - upgradeCost(s.cards[`${sword}#1`]).coins);
    assert.equal(Object.values(first.save.cards).filter((c) => c.id === charcoal).length, 29, 'one material used');
    // to the top, counting what happens
    let tries = 0, fails = 0;
    s = first.save;
    while (upgradeOf(s.cards[`${sword}#1`]) < T.upgrade.max) {
        const from = upgradeOf(s.cards[`${sword}#1`]);
        if (!upgradeMaterial(s, 'fire')) for (let n = 100 + tries; n < 130 + tries; n++) s.cards[`${charcoal}#${n}`] = { id: charcoal, n, q: {}, xp: 0, at: NOW };
        const r = op(s, { type: 'upgrade', uid: `${sword}#1` });
        s = r.save;
        tries++;
        if (r.result.ok) assert.equal(r.result.to, from + 1);
        else { assert.equal(r.result.to, from, 'a failure keeps the +'); fails++; }
        assert.ok(tries < 500);
    }
    assert.ok(fails > 0 && tries === T.upgrade.max - 1 + fails, `${tries} tries, ${fails} failed`);
    assert.throws(() => op(s, { type: 'upgrade', uid: `${sword}#1` }), /highest/);
    assert.equal(s.counters.upgrade, tries + 1);
    // what it needs
    assert.throws(() => op(smith({ coins: 0 }), { type: 'upgrade', uid: `${sword}#1` }), /more coins/);
    assert.throws(() => op(smith({ mats: 0 }), { type: 'upgrade', uid: `${sword}#1` }), /material of fire/);
});

test('a Forge Charm: used up on an upgrade, adds to its chance, and is used nowhere else', () => {
    const s = smith({ charms: 2 });
    s.cards[`${sword}#1`].u = 9;
    const r = op(s, { type: 'upgrade', uid: `${sword}#1`, charm: true });
    assert.equal(r.result.chance, T.upgrade.last + T.upgrade.charmPct);
    assert.deepEqual(Object.keys(r.save.cards).filter((u) => u.startsWith('forge_charm')), ['forge_charm#2'], 'the oldest charm card is used up');
    assert.throws(() => op(smith(), { type: 'upgrade', uid: `${sword}#1`, charm: true }), /no Forge Charm/);
    assert.throws(() => op(s, { type: 'useItem', item: 'charm' }), /no such thing/);
    // over many tries, the chance is what it says
    let ok = 0;
    let t = smith({ mats: 0, coins: 10 ** 6 });
    for (let i = 0; i < 400; i++) {
        t.cards[`${sword}#1`].u = 9;
        t.cards[`${charcoal}#${i}`] = { id: charcoal, n: i, q: {}, xp: 0, at: NOW };
        const out = op(t, { type: 'upgrade', uid: `${sword}#1` });
        t = out.save;
        ok += out.result.ok ? 1 : 0;
    }
    assert.ok(Math.abs(ok / 400 * 100 - T.upgrade.last) < 7, `${ok} of 400`);
});

test('the material: of the item\'s element, the kind held most; an event material is kept', () => {
    const s = smith({ mats: 0 });
    const feather = CARD_IDS.find((id) => CARDS[id].kind === 'material' && CARDS[id].element === 'air');
    s.cards['candy_cane#1'] = { id: 'candy_cane', n: 1, q: {}, xp: 0, at: NOW };
    assert.equal(upgradeMaterial(s, 'fire'), null);
    assert.equal(upgradeMaterial(s, 'any'), null, 'a Candy Cane is not used');
    s.cards[`${feather}#1`] = { id: feather, n: 1, q: {}, xp: 0, at: NOW };
    s.cards[`${feather}#2`] = { id: feather, n: 2, q: {}, xp: 0, at: NOW };
    s.cards[`${charcoal}#1`] = { id: charcoal, n: 1, q: {}, xp: 0, at: NOW };
    assert.equal(upgradeMaterial(s, 'any').id, feather);
    assert.equal(upgradeMaterial(s, 'fire').id, charcoal);
});

test('feeding: only a creature is fed; an equipment can still be fed to one', () => {
    const s = smith();
    s.cards['ember_fox#1'] = { id: 'ember_fox', n: 1, q: evenQuality('ember_fox', 50), xp: 0, at: NOW };
    assert.throws(() => op(s, { type: 'feed', target: `${sword}#1`, fodder: ['ember_fox#1'] }), /upgraded at the Forge/);
    const r = op(s, { type: 'feed', target: 'ember_fox#1', fodder: [`${sword}#1`] });
    assert.ok(r.result.gain > 0);
});

test('a version 15 save: an equipment or blessing gets +1 for every two levels it had, and no XP', () => {
    const s = smith();
    const bless = ids('blessing', 'common')[0];
    const v15 = { ...structuredClone(s), v: 15 };
    delete v15.counters.upgrade;
    v15.cards[`${sword}#1`].xp = totalXpFor(11);
    v15.cards[`${sword}#1`].cx = 40;
    v15.cards[`${bless}#1`] = { id: bless, n: 1, q: evenQuality(bless, 50), xp: totalXpFor(20), at: NOW };
    v15.cards[`${bless}#2`] = { id: bless, n: 2, q: evenQuality(bless, 50), xp: 0, at: NOW };
    v15.cards['ember_fox#1'] = { id: 'ember_fox', n: 1, q: evenQuality('ember_fox', 50), xp: totalXpFor(11), at: NOW };
    const up = migrate(JSON.stringify(v15));
    assert.equal(up.v, SAVE_VERSION);
    assert.equal(up.counters.upgrade, 0);
    assert.deepEqual([up.cards[`${sword}#1`].u, up.cards[`${sword}#1`].xp, up.cards[`${sword}#1`].cx], [5, 0, undefined]);
    assert.deepEqual([up.cards[`${bless}#1`].u, up.cards[`${bless}#2`].u], [9, undefined]);
    assert.equal(up.cards['ember_fox#1'].xp, totalXpFor(11), 'a creature keeps its XP');
    // a broken count is mended
    const odd = structuredClone(up);
    odd.cards[`${sword}#1`].u = 99;
    odd.cards['ember_fox#1'].u = 3;
    odd.cards[`${bless}#1`].u = 'x';
    const fixed = validate(odd);
    assert.deepEqual([fixed.cards[`${sword}#1`].u, fixed.cards['ember_fox#1'].u, fixed.cards[`${bless}#1`].u], [T.upgrade.max, undefined, undefined]);
});
