// Bug hunt 7 (after 0.48.56), the owner's "do my fix" answers of 2026-12-31: the pickaxe's things a job pays go by the
// player level (H1), a Cave fight counts for the quest and the bingo when it ends (H2), the Peddler's mystery pack at
// 225 coins (H4), the Golden Scales round down (H5), and the push day's rock pays once more under its new layout (H6).
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { newSave } from '../js/game/save.js';
import { playerXpFor } from '../js/game/player.js';
import { makeRng, hashSeed } from '../js/game/rng.js';
import { bonusKinds, drawBonus, partFrom } from '../js/game/bonus.js';
import { PICK_IDS, pickPrice } from '../js/game/pickaxes.js';
import { dropsOf } from '../js/game/uses.js';
import { folkTradesPart } from '../admin/folktrades.js';

/** A save of a player level, holding a pickaxe (the one after it is the next to make). */
function miner(level, pick) {
    const s = newSave(3, Date.UTC(2027, 0, 4, 9));
    s.player.xp = playerXpFor(level);
    s.mining = { ...(s.mining || {}), pick };
    return s;
}
/** What the pickaxe kind of gift gives a save at its level over many draws: { card: times }. */
function pickGifts(save, n = 3000) {
    const next = PICK_IDS[PICK_IDS.indexOf(save.mining.pick) + 1], parts = new Set(Object.keys(pickPrice(next)?.needs || {}));
    const seen = {};
    for (let k = 0; k < n; k++) for (const id of Object.keys(drawBonus(save, makeRng(hashSeed('h1', k)), { pack: 'materials' }).cards || {})) if (parts.has(id)) seen[id] = (seen[id] || 0) + 1;
    return seen;
}

test('H1: each thing a pickaxe takes may be a gift from the player level of its ore\'s row (an ingot by its ore, the deep floors\' never)', () => {
    const row = (id) => T.bonus.ores.find(([, x]) => x === id)[0];
    assert.equal(partFrom('copper_ingot'), row('copper_ore'));
    assert.equal(partFrom('bronze_ingot'), Math.max(row('copper_ore'), row('tin_ore')));
    assert.equal(partFrom('iron_ingot'), row('iron_ore'));
    assert.equal(partFrom('gold_ingot'), row('gold_nugget'));
    assert.equal(partFrom('silver_ingot'), row('silver_ore'), 'Anthracite, the lower floors\' coal, has no row and does not count');
    assert.equal(partFrom('platinum_ingot'), row('platinum_ore'));
    assert.equal(partFrom('mithril_ingot'), row('mithril_ore'));
    for (const id of ['obsidian_shard', 'quartz', 'mithril_ore']) assert.equal(partFrom(id), row(id));
    assert.equal(partFrom('wood_log'), T.bonus.ores[0][0], 'a Wood Log, of the woods: with the first row');
    for (const id of ['adamantite', 'sunstone', 'orichalcum_ingot']) assert.equal(partFrom(id), Infinity, `${id}: the deep floors', never`);
    // every thing a pickaxe takes has its level worked out
    for (const id of PICK_IDS) for (const x of Object.keys(pickPrice(id)?.needs || {})) assert.ok(partFrom(x) >= T.bonus.ores[0][0], x);
});

test('H1: at player level 20 the Gold Pickaxe\'s holder gets no Mithril Ore, Gold Ingots or Obsidian Shards, and the kind goes while nothing fits', () => {
    // (the hunt's case: the Obsidian Pickaxe next, all of its things above level 20)
    const gold = miner(20, 'gold');
    assert.ok(!bonusKinds(gold).some(([k]) => k === 'pick'), 'none of the Obsidian Pickaxe\'s things is open at 20: the kind is left out');
    assert.deepEqual(pickGifts(gold), {});
    const kinds = bonusKinds(gold).map(([k]) => k).sort();
    assert.deepEqual(kinds, ['dust', 'geode', 'ore', 'pack'], 'the others share its weight');
    // level 30, the same pickaxe: Gold Ingots and Quartz, not yet Obsidian or Mithril
    const seen30 = pickGifts(miner(30, 'gold'));
    assert.deepEqual(Object.keys(seen30).sort(), ['gold_ingot', 'quartz'], JSON.stringify(seen30));
    // the Iron Pickaxe held at 20 (the Gold one next): Iron Ingots only, the Gold Ingots from 25
    assert.deepEqual(Object.keys(pickGifts(miner(20, 'iron'))), ['iron_ingot']);
    assert.deepEqual(Object.keys(pickGifts(miner(25, 'iron'))).sort(), ['gold_ingot', 'iron_ingot']);
    // the Adamantite Pickaxe held at level 70: never Orichalcum or Sunstone, the Mithril and Platinum Ingots
    const top = pickGifts(miner(70, 'adamantite'));
    assert.deepEqual(Object.keys(top).sort(), ['mithril_ingot', 'platinum_ingot'], JSON.stringify(top));
    // a third of it still, rounded up
    const g = Array.from({ length: 400 }, (_, k) => drawBonus(miner(30, 'gold'), makeRng(hashSeed('h1n', k)), { pack: 'materials' })).find((x) => x.cards?.quartz);
    assert.equal(g.cards.quartz, Math.ceil(pickPrice('obsidian').needs.quartz / T.bonus.pickShare));
    // a board's level counts, not the save's: a board of level 20 kept for the day, the player at 30 since
    assert.ok(!bonusKinds(miner(30, 'gold'), { level: 20 }).some(([k]) => k === 'pick'));
});

test('H1: what gives a card says the player level a pickaxe\'s thing is a gift from; the stats page lists them', () => {
    const gifts = (id) => dropsOf(id).filter((r) => r.at === 'gift' && r.note.includes(' next'));
    assert.deepEqual(gifts('mithril_ore').map((r) => r.note), ['Obsidian Pickaxe next, player level 66+'], 'besides its own ore row');
    assert.deepEqual(gifts('gold_ingot').map((r) => r.note).sort(), ['Gold Pickaxe next, player level 25+', 'Obsidian Pickaxe next, player level 25+']);
    assert.deepEqual(gifts('wood_log').map((r) => r.note), ['Copper Pickaxe next, player level 16+', 'Bronze Pickaxe next, player level 16+', 'Iron Pickaxe next, player level 16+']);
    for (const id of ['adamantite', 'sunstone', 'orichalcum_ingot']) assert.deepEqual(gifts(id), [], `${id}: never a gift`);
    // the Obsidian Pickaxe's Gold Ingots: all of the gift at 25, a quarter of it once Mithril Ore opens too
    const r = gifts('gold_ingot').find((x) => x.note.startsWith('Obsidian'));
    assert.ok(Math.abs(r.pct / r.low - 4) < 0.6, JSON.stringify(r));
    const page = folkTradesPart();
    assert.ok(page.includes('LV 66: Mithril Ore x2') && page.includes('Never: Adamantite x2') && page.includes('Obsidian Pickaxe next'), 'the stats page lists them');
    assert.ok(CARDS.adamantite && CARDS.mithril_ore);
});
