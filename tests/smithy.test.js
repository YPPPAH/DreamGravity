// The blacksmith (js/game/smithy.js): the day's racks, a piece made for coins and ores, stats ground again, upgrades at its anvil.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { applyOp, mintPlan } from '../js/game/ops.js';
import { newSave } from '../js/game/save.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { stockOf, smithPrice, rerollPrice } from '../js/game/smithy.js';

const DAY = 86400000;
const NOW = Date.parse('2026-12-13T12:00:00Z');
const at = (t) => ({ now: t, dateKey: new Date(t).toISOString().slice(0, 10) });
const op = (save, o, t = NOW) => applyOp(save, o, at(t));
const ores = { copper_ore: 20, iron_ore: 20, tin_ore: 20, gold_nugget: 20 };
const rich = (level = unlockLevel('smithy')) => { const s = newSave(7, NOW); return { ...s, coins: 1000000, stacks: { ...s.stacks, ...ores }, player: { xp: playerXpFor(level) } }; };

test('the racks: the same all day, another the next, each rarity as many as the mix says', () => {
    const today = stockOf(NOW);
    assert.equal(today.length, Object.values(T.smithy.mix).reduce((a, b) => a + b, 0));
    assert.equal(new Set(today).size, today.length, 'no piece twice');
    assert.deepEqual(stockOf(NOW + 3600000), today);
    for (const [rarity, n] of Object.entries(T.smithy.mix)) assert.equal(today.filter((id) => CARDS[id].rarity === rarity).length, n, rarity);
    assert.ok([1, 2, 3, 4, 5].some((d) => stockOf(NOW + d * DAY).join() !== today.join()), 'the racks change from day to day');
    for (const id of today) assert.equal(CARDS[id].kind, 'equipment');
});

test('a piece off the racks: paid in coins and ores, a new card of it; only today\'s, only from its level', () => {
    const id = stockOf(NOW).at(-1), price = smithPrice(id);
    const s = rich();
    assert.equal(mintPlan(s, { type: 'smithBuy', item: id }, NOW).length, 1, 'the server numbers the new card');
    const r = op(s, { type: 'smithBuy', item: id });
    assert.equal(r.save.coins, s.coins - price.coins);
    for (const [ore, n] of Object.entries(price.needs)) assert.equal(r.save.stacks[ore], ores[ore] - n, ore);
    assert.equal(Object.values(r.save.cards).filter((c) => c.id === id).length, 1);
    const notToday = Object.values(CARDS).find((c) => c.kind === 'equipment' && c.rarity === 'common' && !stockOf(NOW).includes(c.id)).id;
    assert.throws(() => op(s, { type: 'smithBuy', item: notToday }), /no such thing today/);
    assert.throws(() => op(rich(unlockLevel('smithy') - 1), { type: 'smithBuy', item: id }), /opens at level/);
    assert.throws(() => op({ ...s, stacks: {} }, { type: 'smithBuy', item: id }), /It takes/);
});

test('ground again: new stats, the + and the number kept; equipment only', () => {
    const id = stockOf(NOW)[0];
    let s = op(rich(), { type: 'smithBuy', item: id }).save;
    const [uid, card] = Object.entries(s.cards).find(([, c]) => c.id === id);
    s.cards[uid] = { ...card, u: 3 };
    const seen = new Set();
    for (let i = 0; i < 6; i++) {
        const r = op(s, { type: 'smithReroll', uid });
        assert.equal(r.save.cards[uid].u, 3);
        assert.equal(r.save.cards[uid].n, card.n);
        assert.equal(r.save.coins, s.coins - rerollPrice(card).coins);
        seen.add(JSON.stringify(r.save.cards[uid].q));
        s = r.save;
    }
    assert.ok(seen.size > 1, 'the rolls differ');
    const creature = Object.entries(s.cards).find(([, c]) => CARDS[c.id].kind === 'creature');
    if (creature) assert.throws(() => op(s, { type: 'smithReroll', uid: creature[0] }), /Only equipment/);
});

test('the anvil upgrades as the Forge does, from the blacksmith\'s level', () => {
    const id = stockOf(NOW)[0];
    assert.ok(unlockLevel('smithy') < unlockLevel('forge'));
    let s = op(rich(), { type: 'smithBuy', item: id }).save;
    s = { ...s, stacks: { ...s.stacks, ...Object.fromEntries(Object.values(CARDS).filter((c) => c.kind === 'material').map((c) => [c.id, 5])) } };
    const uid = Object.keys(s.cards).find((u) => s.cards[u].id === id);
    const r = op(s, { type: 'upgrade', uid });
    assert.equal(r.result.ok, true, '+1 always works');
    assert.equal(r.save.cards[uid].u, 1);
});
