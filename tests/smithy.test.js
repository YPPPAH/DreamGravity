// The blacksmith (js/game/smithy.js): stats ground again, upgrades at its anvil (a Forge Charm too), smelting.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { applyOp } from '../js/game/ops.js';
import { newSave } from '../js/game/save.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { rerollPrice, smeltOdds, rollSmelt } from '../js/game/smithy.js';
import { makeRng } from '../js/game/rng.js';
import { upgradeChance, mint, uidOf } from '../js/game/cards.js';

const NOW = Date.parse('2026-12-13T12:00:00Z');
const at = (t) => ({ now: t, dateKey: new Date(t).toISOString().slice(0, 10) });
const op = (save, o, t = NOW) => applyOp(save, o, at(t));
const ores = { copper_ore: 20, iron_ore: 20, tin_ore: 20, gold_nugget: 20, cobblestone: 20, obsidian_shard: 20 };
const rich = (level = unlockLevel('smithy')) => { const s = newSave(7, NOW); return { ...s, coins: 1000000, stacks: { ...s.stacks, ...ores }, player: { xp: playerXpFor(level) } }; };

/** `rich()` with one equipment of its own (a common one, the first by id): the save and the card's uid. */
const withGear = (s = rich()) => {
    const id = Object.values(CARDS).filter((c) => c.kind === 'equipment' && c.rarity === 'common').map((c) => c.id).sort()[0];
    const card = mint(id, makeRng(3), 1, NOW);
    const uid = uidOf(card);
    return { s: { ...s, cards: { ...s.cards, [uid]: card } }, uid, id };
};

test('Forge Charms at the grindstone: one a stat, and no stat falls below what it was', () => {
    let { s, uid } = withGear();
    const keys = Object.keys(CARDS[s.cards[uid].id].base);
    assert.throws(() => op(s, { type: 'smithReroll', uid, charm: true }), /Forge Charm/, 'none held');
    s = { ...s, stacks: { ...s.stacks, [T.upgrade.charm]: keys.length * 6 } };
    s.cards[uid] = { ...s.cards[uid], q: Object.fromEntries(keys.map((k) => [k, 60])) };
    let fell = false;
    for (let i = 0; i < 6; i++) {
        const before = s.cards[uid].q, held = s.stacks[T.upgrade.charm];
        const r = op(s, { type: 'smithReroll', uid, charm: true });
        for (const k of keys) assert.ok(r.save.cards[uid].q[k] >= before[k], `${k}: ${before[k]} -> ${r.save.cards[uid].q[k]}`);
        assert.equal(r.save.stacks[T.upgrade.charm] || 0, held - keys.length, 'one charm a stat');
        assert.equal(r.result.charms, keys.length);
        if (keys.some((k) => op(s, { type: 'smithReroll', uid }).save.cards[uid].q[k] < before[k])) fell = true;
        s = r.save;
    }
    assert.ok(fell, 'without them, a stat can fall');
    const short = { ...s, stacks: { ...s.stacks, [T.upgrade.charm]: keys.length - 1 } };
    if (keys.length > 1) assert.throws(() => op(short, { type: 'smithReroll', uid, charm: true }), /takes/);
});

test('the blacksmith sells no equipment: its stands gave way to the crafting tables', () => {
    assert.throws(() => op(rich(), { type: 'smithBuy', item: 'torch' }));
});

test('ground again: new stats, the + and the number kept; equipment only', () => {
    let { s, uid } = withGear();
    const card = s.cards[uid];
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

test('the anvil upgrades as the Forge does, likelier; the Forge opens sooner', () => {
    assert.ok(unlockLevel('forge') < unlockLevel('smithy'));
    let { s, uid } = withGear();
    s = { ...s, stacks: { ...s.stacks, ...Object.fromEntries(Object.values(CARDS).filter((c) => c.kind === 'material').map((c) => [c.id, 5])) } };
    const r = op(s, { type: 'upgrade', uid, at: 'anvil' });
    assert.deepEqual([r.result.ok, r.result.at, r.result.chance], [true, 'anvil', 100], '+1 always works');
    assert.equal(r.save.cards[uid].u, 1);
    assert.equal(op(s, { type: 'upgrade', uid }).result.chance, 100, '+1 always works at the Forge too');
    for (let to = 2; to <= T.upgrade.max; to++) {
        assert.equal(upgradeChance(to, false, 'forge'), Math.max(T.upgrade.forgeLeast, upgradeChance(to) - T.upgrade.forgeLess), `+${to}`);
    }
    const s2 = { ...r.save }, rarity = CARDS[s.cards[uid].id].rarity;
    assert.equal(op(s2, { type: 'upgrade', uid, at: 'anvil' }).result.chance, upgradeChance(2, false, 'anvil', rarity), 'by the item\'s rarity');
    assert.equal(op(s2, { type: 'upgrade', uid }).result.chance, upgradeChance(2, false, 'forge', rarity));
    // the anvil is the blacksmith's: not before its level, though the Forge is open
    const low = { ...s, player: { xp: playerXpFor(unlockLevel('forge')) } };
    assert.throws(() => op(low, { type: 'upgrade', uid, at: 'anvil' }), /blacksmith opens/);
    assert.equal(op(low, { type: 'upgrade', uid }).result.ok, true);
    // a Forge Charm at the anvil: one used, the chance up by its share
    const charmed = { ...s2, stacks: { ...s2.stacks, [T.upgrade.charm]: 2 } };
    const c = op(charmed, { type: 'upgrade', uid, at: 'anvil', charm: true });
    assert.equal(c.result.chance, Math.min(100, upgradeChance(2, false, 'anvil', rarity) + T.upgrade.charmPct));
    assert.equal(c.save.stacks[T.upgrade.charm], 1);
});

test('the grindstone takes a material of the equipment\'s rarity', () => {
    const need = (rarity) => Object.keys(rerollPrice({ id: Object.values(CARDS).find((c) => c.kind === 'equipment' && c.rarity === rarity).id }).needs);
    assert.deepEqual(['common', 'basic', 'uncommon', 'rare'].map(need), [['cobblestone'], ['tin_ore'], ['copper_ore'], ['obsidian_shard']]);
});

test('an event\'s equipment is ground for coins and Candy Canes', () => {
    const { s, uid } = withGear();
    const card = mint('peppermint_blade', makeRng(5), 1, NOW), pid = uidOf(card);
    const t = { ...s, cards: { ...s.cards, [pid]: card }, stacks: { ...s.stacks, candy_cane: 1 } };
    assert.deepEqual(rerollPrice(card), { coins: 2500, needs: { candy_cane: 2 } });
    assert.throws(() => op(t, { type: 'smithReroll', uid: pid }), /Candy Cane/, 'one is not enough');
    const r = op({ ...t, stacks: { ...t.stacks, candy_cane: 3 } }, { type: 'smithReroll', uid: pid });
    assert.equal(r.save.coins, t.coins - 2500);
    assert.equal(r.save.stacks.candy_cane, 1);
    assert.ok(uid);
});

test('a perfect card is not ground again: it could only come out worse (the owner, 2026-12-25)', () => {
    const { s, uid } = withGear();
    const card = s.cards[uid];
    const perfect = { ...s, cards: { ...s.cards, [uid]: { ...card, q: Object.fromEntries(Object.keys(card.q).map((k) => [k, 100])) } } };
    assert.throws(() => op(perfect, { type: 'smithReroll', uid }), /perfect/);
    assert.throws(() => op(perfect, { type: 'smithReroll', uid, charm: true }), /perfect/, 'with Forge Charms neither');
    // one stat short of it: ground as ever
    const almost = { ...s, cards: { ...s.cards, [uid]: { ...card, q: Object.fromEntries(Object.keys(card.q).map((k, i) => [k, i ? 100 : 99])) } } };
    assert.equal(op(almost, { type: 'smithReroll', uid }).save.coins, s.coins - rerollPrice(card).coins);
});

test('smelting: an equipment not in use is gone, materials from the pool come out, one more a hit', () => {
    const { s, uid, id } = withGear();
    const before = { ...s.stacks };
    const r = op(s, { type: 'smithSmelt', uid, hits: 2 });
    assert.equal(r.result.got.length, T.smithy.smelt.base + 2);
    assert.equal(r.save.cards[uid], undefined, 'it is gone');
    const pool = smeltOdds(CARDS[id].rarity).flatMap((o) => o.ids);
    for (const m of r.result.got) assert.ok(pool.includes(m) && CARDS[m].kind === 'material', m);
    const added = Object.entries(r.save.stacks).reduce((n, [k, v]) => n + v - (before[k] || 0), 0);
    assert.equal(added, T.smithy.smelt.base + 2, 'as counts');
    assert.equal(op(s, { type: 'smithSmelt', uid, hits: 0 }).result.got.length, T.smithy.smelt.base);
    for (const hits of [-1, T.smithy.smelt.rounds + 1, 1.5, '3']) assert.throws(() => op(s, { type: 'smithSmelt', uid, hits }), /not a heat/);
    // not one in use, nor a creature, nor before the blacksmith's level
    const used = { ...s, squad: s.squad.map((slot, i) => (i === 0 ? { ...slot, e: uid } : slot)) };
    assert.throws(() => op(used, { type: 'smithSmelt', uid, hits: 0 }), /in a team/);
    // a locked one is kept, until it is unlocked
    const locked = op(s, { type: 'lockCard', uid, on: true }).save;
    assert.throws(() => op(locked, { type: 'smithSmelt', uid, hits: 0 }), /locked card cannot be smelted/);
    assert.ok(op(op(locked, { type: 'lockCard', uid, on: false }).save, { type: 'smithSmelt', uid, hits: 0 }).result.got.length);
    const creature = Object.keys(s.cards).find((u) => CARDS[s.cards[u].id].kind === 'creature');
    if (creature) assert.throws(() => op(s, { type: 'smithSmelt', uid: creature, hits: 0 }), /Only equipment/);
    assert.throws(() => op({ ...s, player: { xp: 0 } }, { type: 'smithSmelt', uid, hits: 0 }), /opens at level/);
    // the odds: each rarity's add to 100; rarer equipment gives rarer materials more often
    for (const rarity of ['common', 'basic', 'uncommon', 'rare', 'superior', 'event']) assert.equal(smeltOdds(rarity).reduce((n, o) => n + o.pct, 0), 100, rarity);
    const rareShare = (rarity) => { const rng = makeRng(5); let n = 0; for (let i = 0; i < 2000; i++) n += rollSmelt(rng, rarity, 0).filter((m) => ['rare', 'epic'].includes(CARDS[m].rarity)).length; return n; };
    assert.ok(rareShare('common') < rareShare('uncommon') && rareShare('uncommon') < rareShare('rare'));
});

test('smelting several at once: one heat for all, each drawn as if smelted on its own', () => {
    let { s, uid } = withGear();
    const rareId = Object.values(CARDS).filter((c) => c.kind === 'equipment' && c.rarity === 'rare').map((c) => c.id).sort()[0];
    const more = [mint(rareId, makeRng(4), 2, NOW), mint(s.cards[uid].id, makeRng(5), 3, NOW)];
    s = { ...s, cards: { ...s.cards, ...Object.fromEntries(more.map((c) => [uidOf(c), c])) } };
    const uids = [uid, ...more.map(uidOf)];
    const before = Object.values(s.stacks).reduce((a, b) => a + b, 0);
    const r = op(s, { type: 'smithSmelt', uids, hits: 3 });
    for (const u of uids) assert.equal(r.save.cards[u], undefined, 'each is gone');
    assert.equal(r.result.got.length, uids.length * (T.smithy.smelt.base + 3));
    assert.deepEqual(r.result.all.map((x) => x.uid), uids);
    assert.equal(r.result.all[1].item, rareId);
    assert.equal(Object.values(r.save.stacks).reduce((a, b) => a + b, 0) - before, r.result.got.length, 'as counts');
    assert.equal(r.save.counters.smelt - (s.counters.smelt || 0), uids.length, 'a draw a piece');
    // the first piece draws what it would on its own
    assert.deepEqual(r.result.all[0].got, op(s, { type: 'smithSmelt', uid, hits: 3 }).result.got);
    // one the same twice counts once; none, too many, or one that may not go: nothing smelted
    assert.equal(op(s, { type: 'smithSmelt', uids: [uid, uid], hits: 0 }).result.got.length, T.smithy.smelt.base);
    assert.throws(() => op(s, { type: 'smithSmelt', uids: [], hits: 0 }), /at least one/);
    assert.throws(() => op(s, { type: 'smithSmelt', uids: Array.from({ length: T.smithy.smelt.most + 1 }, (_, i) => `x${i}`), hits: 0 }), /at once at most/);
    const locked = op(s, { type: 'lockCard', uid: uids[2], on: true }).save;
    assert.throws(() => op(locked, { type: 'smithSmelt', uids, hits: 0 }), /locked card cannot be smelted/);
    const used = { ...s, squad: s.squad.map((slot, i) => (i === 0 ? { ...slot, e: uids[1] } : slot)) };
    assert.throws(() => op(used, { type: 'smithSmelt', uids, hits: 0 }), /in a team/);
});
