// Bug hunt 7 (after 0.48.56), the owner's "do my fix" answers of 2026-12-31: the pickaxe's things a job pays go by the
// player level (H1), a Cave fight counts for the quest and the bingo when it ends (H2), the Peddler's mystery pack at
// 225 coins (H4), the Golden Scales round down (H5), and the push day's rock pays once more under its new layout (H6).
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { newSave, migrate, validate } from '../js/game/save.js';
import { playerXpFor } from '../js/game/player.js';
import { applyOp } from '../js/game/ops.js';
import { replay } from '../js/game/battle.js';
import { autoAction } from '../js/game/ai.js';
import { folkBoard, folkJobs, questDone } from '../js/game/folk.js';
import { COUNTS, progressOf, bingoCard } from '../js/game/bingo.js';
import { weekKey } from '../js/game/deep.js';
import { poolOf, packCoins, mysteryPack, pricedFor } from '../js/game/merchant.js';
import { mineLayout, mineKey, gotKey, gotOfLayout, cleanMining, MINE_V } from '../js/game/mine.js';
import { unlockLevel } from '../js/game/player.js';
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
    assert.equal(partFrom('wood_log'), T.bonus.ores[0][0], 'a Log, of the woods: with the first row');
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

// (10:00 in Paris on a Monday: Tom keeps the Plaza then)
const NOW = Date.UTC(2027, 0, 4, 9);
const ctx = { now: NOW, dateKey: '2027-01-04' };
/** A level-3 save whose day has Tom's quest "Fight in the Cave", its squad made, its day's board begun. */
function caveQuester() {
    for (let seed = 1; seed < 800; seed++) {
        const x = newSave(seed, NOW);
        x.player = { xp: playerXpFor(3) };
        if (folkJobs(x, ctx.dateKey).tom?.task !== 'cave') continue;
        let s = applyOp(x, { type: 'openPack', pack: 'starter' }, ctx).save;
        s = applyOp(s, { type: 'autoSquad' }, ctx).save;
        return s;
    }
    throw new Error('no seed with the quest');
}
/** Plays the fight going on to its end (by the game's own choice of moves) and finishes it. */
function fightOut(s) {
    for (;;) {
        const { state } = replay({ ...s.battle, enemy: autoAction });
        if (state.winner != null) return applyOp(s, { type: 'finishBattle' }, ctx).save;
        s = applyOp(s, { type: 'battleAction', action: autoAction(state) }, ctx).save;
    }
}

test('H2: "Fight in the Cave" counts a fight as it ends, won or lost (given up: lost), not as it begins', () => {
    let s = caveQuester();
    const at = () => questDone(s, ctx.dateKey, 'cave');
    assert.equal(at(), 0);
    s = applyOp(s, { type: 'startBattle', mode: 'trail', stage: 1 }, ctx).save;
    assert.equal(at(), 0, 'begun: nothing yet');
    s = fightOut(s);
    assert.equal(at(), 1, 'ended: one');
    s = applyOp(s, { type: 'startBattle', mode: 'trail', stage: 1 }, ctx).save;
    s = applyOp(s, { type: 'leaveBattle' }, ctx).save;
    assert.equal(at(), 2, 'given up: a loss, so a fight too');
    s = applyOp(s, { type: 'leaveBattle' }, ctx).save;
    assert.equal(at(), 2, 'leaving with no fight going on counts nothing');
    assert.throws(() => applyOp(s, { type: 'folkClaim', who: 'tom' }, ctx), /./, 'not done yet: 2 of 5');
    assert.equal(s.counters.fought, 2);
    assert.equal(COUNTS.cave(s), 2);
    // a fresh save counts from 0
    assert.equal(newSave(1, NOW).counters.fought, 0);
});

test('H2: a save from before counts on from where its quest and bingo square were: no jump, nothing lost', () => {
    let s = caveQuester();
    s = applyOp(s, { type: 'startBattle', mode: 'trail', stage: 1 }, ctx).save;
    s = fightOut(s);                              // (the board begun and one fight done, as the game does now)
    // the same save as the game before kept it: fights counted as begun, no count of those ended; three begun today
    // (the bases taken from that count), the third one still going on
    const old = structuredClone(s);
    delete old.counters.fought;
    old.counters.battle = 40;
    old.folk = { ...old.folk, base: { ...old.folk.base, cave: 37 } };
    // (a week whose bingo card has the square, begun with 30 fights)
    let week = weekKey(NOW);
    while (!bingoCard(week).includes('cave')) week = weekKey(Date.parse(week) + 7 * 86400000 + 3600000);
    old.bingo = { week, base: { ...(old.bingo?.base || {}), cave: 30 }, did: [], paid: [], at: 0, closed: false };
    old.battle = structuredClone(applyOp(s, { type: 'startBattle', mode: 'trail', stage: 1 }, ctx).save.battle);
    const read = migrate(old);
    assert.equal(read.counters.fought, 39, 'the fights begun, but the one going on');
    assert.equal(questDone(read, ctx.dateKey, 'cave'), 2, 'the two that ended today');
    assert.equal(progressOf(read, week)[bingoCard(week).indexOf('cave')], 9, 'the week\'s square: the nine that ended');
    const after = fightOut(read);
    assert.equal(questDone(after, ctx.dateKey, 'cave'), 3, 'the one going on counts as it ends');
    // nothing going on: every fight begun has ended; a broken count is worked out again
    const idle = structuredClone(old);
    idle.battle = null;
    assert.equal(validate(idle).counters.fought, 40);
    const broken = structuredClone(idle);
    broken.counters.fought = -3;
    assert.equal(validate(broken).counters.fought, 40);
    const kept = structuredClone(idle);
    kept.counters.fought = 12;
    assert.equal(validate(kept).counters.fought, 12, 'a count of its own is kept');
});

test('H4: the Peddler\'s mystery pack costs 225 coins, under what it is worth on average (none gives back less than it takes)', () => {
    const o = poolOf('peddler').find((x) => x.id === 'mystery');
    assert.deepEqual(o.give, { coins: 225 });
    // (each pack as likely as 10,000 ÷ its coins: worth on average the packs' harmonic mean; about 233 when it was set, 265
    // since the mining packs' prices rose to 2,500 and 3,700 on 2026-12-31)
    const prices = Object.keys(T.packs).map(packCoins).filter(Boolean);
    const worth = prices.length / prices.reduce((a, p) => a + 1 / p, 0);
    assert.ok(worth >= o.give.coins && worth < 270, `worth ${worth.toFixed(1)}`);
    let sum = 0;
    for (let i = 0; i < 20000; i++) sum += packCoins(mysteryPack(4, i));
    assert.ok(sum / 20000 > o.give.coins, `drawn: ${(sum / 20000).toFixed(1)}`);
});

test('H5: the Golden Scales take 25% off rounded down, so every trade asks less: 2 fish or packs asked, 1', () => {
    const held = newSave(1, NOW);
    held.cards.gs = { id: 'golden_scales', n: 1 };
    let same = 0, all = 0;
    for (const kind of Object.keys(T.merchants.kinds)) for (const o of poolOf(kind)) {
        all++;
        const g = pricedFor(held, o).give;
        assert.equal(pricedFor(held, o).cut, 25, o.id);
        const less = Object.keys(o.give).some((k) => (k === 'coins' ? g.coins < o.give.coins : g[k][1] < o.give[k][1]));
        const ones = Object.keys(o.give).every((k) => (k === 'coins' ? o.give.coins <= 10 : o.give[k][1] === 1));
        if (!less) { same++; assert.ok(ones, `${kind} ${o.id}: ${JSON.stringify(o.give)} asks ${JSON.stringify(g)}`); }
        for (const k of Object.keys(o.give)) {
            const n = k === 'coins' ? o.give.coins : o.give[k][1], m = k === 'coins' ? g.coins : g[k][1];
            assert.equal(m, k === 'coins' ? Math.max(10, Math.floor((n * 0.75) / 10) * 10) : Math.max(1, Math.floor(n * 0.75)), `${o.id} ${k}`);
        }
    }
    // (only those asking one of each thing ask as much: one cannot be less. 19 of 62 did, rounded to the nearest)
    assert.ok(all > 50 && same < 12, `${same} of ${all} trades ask as much`);
});

test('H6: on the day a new mine layout comes out, the cells a player took that morning under the old one give once more, never twice', () => {
    const now = Date.UTC(2027, 0, 1, 10), day = '2027-01-01', at = { now, dateKey: day };
    const lay = mineLayout(day), cell = lay.kinds.findIndex((k) => k === 'copper');
    // a save as 0.48.17 kept it (save version 24, the mine's layout 5): that cell taken this morning, by the day
    const old = newSave(3, now);
    old.player.xp = playerXpFor(unlockLevel('mountains'));
    delete old.player.kept;
    old.v = 24;
    old.mining.got = { [day]: [cell, 7], [`${day}/2`]: [11], '2026-12-31': [4] };
    const s = migrate(old);
    assert.deepEqual(s.mining.got, { [`${day}v5`]: [cell, 7], [`${day}v502`]: [11], '2026-12-31v5': [4] }, 'kept, under the layout they were taken in');
    assert.equal(gotKey(day), mineKey(day), 'the cells are kept by the layout now');
    assert.ok(MINE_V !== 5 && !s.mining.got[gotKey(day)]);
    // the new layout's rock: broken again, it gives its finds
    const r = applyOp(s, { type: 'mineHit', done: [], claims: [[day, cell, 3, true]] }, at);
    assert.equal(r.result.finds.length, 1, 'the new layout\'s rock pays');
    assert.ok(r.result.xp > 0);
    assert.deepEqual(r.save.mining.got[gotKey(day)], [cell]);
    assert.deepEqual(r.save.mining.got[`${day}v5`], [cell, 7], 'the old layout\'s kept as it was');
    // once only in a layout
    const again = applyOp(r.save, { type: 'mineHit', done: [], claims: [[day, cell, 3, true]] }, at);
    assert.equal(again.result.finds.length, 0, 'taken once');
    // and kept through a save's checks (the database's round trip)
    assert.deepEqual(validate(JSON.parse(JSON.stringify(r.save))).mining.got, r.save.mining.got);
    // a save of this version kept by the day (before the key changed): its cells are the layout's now, not given again
    const now7 = cleanMining({ got: { [day]: [cell], [`${day}/2`]: [3], [mineKey(day)]: [9] } }).got;
    assert.deepEqual(now7, { [mineKey(day)]: [cell, 9], [mineKey(day, 2)]: [3] });
    const s7 = { ...structuredClone(s), mining: { ...s.mining, got: now7 } };
    assert.equal(applyOp(s7, { type: 'mineHit', done: [], claims: [[day, cell, 3, true]] }, at).result.finds.length, 0);
    // (nothing is lost moving them: every cell has a key)
    assert.deepEqual(gotOfLayout({ [day]: [1, 2], [`${day}/3`]: [5], x: [1] }, 5), { [`${day}v5`]: [1, 2], [`${day}v503`]: [5], x: [1] });
});
