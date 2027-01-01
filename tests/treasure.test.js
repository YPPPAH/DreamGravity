// Treasures: what holding one gives for good, and the news of one fished up, told to everybody.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS, CARD_IDS } from '../js/data/cards.js';
import { treasurePct, treasureBonuses, boosted } from '../js/game/event.js';
import { newSave, validate } from '../js/game/save.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { rollCatch, TREASURE_IDS } from '../js/game/fishing.js';
import { play } from '../server/play.js';
import { profileOf } from '../js/game/profile.js';
import { mint } from '../js/game/cards.js';
import { makeRng } from '../js/game/rng.js';
import { memoryDb } from '../server/memory-db.js';

const NOW = 1_800_000_000_000;

test('a treasure held gives its bonus for good; more of the same add nothing', () => {
    // (the Fortune Stone's is by its level and the floor, not a bonus of these: js/game/fortune.js, tests/fortune.test.js)
    assert.deepEqual(Object.keys(treasureBonuses()).sort(), CARD_IDS.filter((id) => CARDS[id].kind === 'treasure' && id !== 'fortune_stone').sort(), 'each treasure gives something (the mine\'s: T.mining.treasureBonus)');
    const s = newSave(3, NOW);
    assert.deepEqual(['coinPct', 'xpPct', 'rarePct'].map((k) => treasurePct(s, k)), [0, 0, 0]);
    s.cards['sunken_crown#1'] = { id: 'sunken_crown', n: 1, q: {}, xp: 0 };
    s.cards['sunken_crown#2'] = { id: 'sunken_crown', n: 2, q: {}, xp: 0 };
    s.cards['drowned_idol#4'] = { id: 'drowned_idol', n: 4, q: {}, xp: 0 };
    assert.deepEqual(['coinPct', 'xpPct', 'rarePct'].map((k) => treasurePct(s, k)), [T.fishing.treasureBonus.sunken_crown.coinPct, T.fishing.treasureBonus.drowned_idol.xpPct, 0]);
    assert.equal(boosted(100, 'luck', 0, 10), 110, 'added to whatever else is running');
    assert.equal(boosted(100, 'luck', 1, 10), 100 + T.items.luck.coinPct + 10);
});

test('a Tide Pearl makes rarer fish likelier, and not the treasures', () => {
    const rare = (more) => [...Array(6000).keys()].filter((no) => ['rare', 'superior', 'epic'].includes(rollCatch(5, no, 1, false, more).rarity)).length;
    const pearl = 1 + T.fishing.treasureBonus.tide_pearl.rarePct / 100;
    assert.ok(rare(pearl) > rare(1), `${rare(pearl)} > ${rare(1)}`);
    const found = (more) => [...Array(6000).keys()].filter((no) => rollCatch(5, no, 1, false, more).rarity === 'treasure');
    assert.deepEqual(found(pearl), found(1));
});

test('a treasure fished up is told to everybody for a day: who, which, its number', async () => {
    let value = null;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    let seeds = 100;
    const send = (user, ops, now) => play({ user, ops, db, now, seed: () => seeds++ });
    await send('ana', [], NOW);
    await send('ben', [], NOW);
    value.saves.ana.data.player = { xp: playerXpFor(unlockLevel('lake')) };
    const was = T.fishing.treasureIn;
    T.fishing.treasureIn = 1;                       // (every cast, for the test)
    try {
        const cast = await send('ana', [{ type: 'fishCast' }], NOW + 1000);
        assert.equal(cast.body.results[0].error, undefined, cast.body.results[0].error);
        const reel = await send('ana', [{ type: 'fishReel', hits: 3 }], NOW + 5000);
        const r = reel.body.results[0].result;
        const card = reel.body.save.cards[r.cards[0].uid];
        assert.ok(TREASURE_IDS.includes(card.id));
        assert.equal(card.by, profileOf(reel.body.save).name, 'the treasure keeps who fished it up');
        const look = async (user, now) => (await send(user, [{ type: 'findLook' }], now)).body.results[0].result;
        const seen = await look('ben', NOW + 60000);
        assert.deepEqual(seen.finds.map((f) => [f.name, f.card, f.n, f.me]), [[profileOf(reel.body.save).name, card.id, card.n, false]]);
        assert.equal(seen.finds[0].user, undefined, 'nobody\'s account id goes out');
        assert.equal((await look('ana', NOW + 60000)).finds[0].me, true);
        assert.deepEqual((await look('ben', NOW + 5000 + 25 * 3600 * 1000)).finds, [], 'a day later: no longer news');
    } finally { T.fishing.treasureIn = was; }
});

test('who fished a treasure up stays on it; on any other card such a field is dropped', () => {
    const s = newSave(5, NOW);
    s.cards['tide_pearl#2'] = { id: 'tide_pearl', n: 2, q: {}, xp: 0, by: '  Ana  ' };
    s.cards['ember_fox#9'] = { ...mint('ember_fox', makeRng(1), 9, NOW), by: 'Ana' };
    s.cards['minnow#9'] = { id: 'minnow', n: 9, q: {}, xp: 0, by: 'Ana' };
    const v = validate(s);
    assert.equal(v.cards['tide_pearl#2'].by, 'Ana');
    assert.equal(v.cards['ember_fox#9'].by, undefined);
    // (a fish is no card of its own any more: folded into its count, with nothing of who caught it)
    assert.deepEqual([v.cards['minnow#9'], v.stacks.minnow], [undefined, 1]);
});
