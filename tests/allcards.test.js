// The stats page's gallery of every card (admin/cards.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { gallery, infoBox, packChance, tally, SORTS } from '../admin/cards.js';
import { dropsOf } from '../js/game/uses.js';
import { pollForm, pollList, pollState } from '../admin/polls.js';
import { adminLook } from '../server/admin.js';
import { memoryDb } from '../server/memory-db.js';
import { world } from '../tools/stats-sample.js';
import { CARDS, CARD_IDS } from '../js/data/cards.js';
import { T } from '../js/data/tuning.js';
import { openPack } from '../js/game/packs.js';

// (what a pack itself holds: its turn into the pack above, T.packUpPct, is tested in tests/data.test.js)
T.packUpPct = 0;

const NOW = Date.parse('2026-12-12T15:30:00Z');
const sample = world(NOW);
const b = JSON.parse(JSON.stringify((await adminLook({ user: sample.owners[0], verified: true, days: 30, now: NOW, db: memoryDb({ get: () => sample, set: () => assert.fail('no writing') }) })).body));
const ctx = (ui = {}) => ({ b, ui: { show: 'creature', only: 'all', q: '', ...ui }, fair: { total: {} } });

test('every card of the game is in the gallery, once, and its box draws', () => {
    const seen = SORTS.flatMap(([show]) => [...gallery(ctx({ show })).matchAll(/data-info="(\w+)"/g)].map((m) => m[1]));
    assert.deepEqual(seen.slice().sort(), CARD_IDS.slice().sort());
    for (const id of CARD_IDS) {
        const html = infoBox(ctx(), id);
        assert.ok(!/undefined|NaN|\[object|Infinity|null/.test(html), `${id}: ${/.{50}(undefined|NaN|\[object|Infinity|null).{30}/.exec(html)?.[0]}`);
    }
});

test('it finds by name, tier and place, and what nobody has', () => {
    const ids = (ui) => [...gallery(ctx(ui)).matchAll(/data-info="(\w+)"/g)].map((m) => m[1]);
    assert.deepEqual(ids({ q: 'ember fox' }), ['ember_fox']);
    assert.ok(ids({ q: 'epic' }).length && ids({ q: 'epic' }).every((id) => CARDS[id].rarity === 'epic'));
    assert.ok(ids({ show: 'fish', q: 'river' }).every((id) => CARDS[id].water === 'river' || /river/i.test(CARDS[id].name)));
    const t = tally(b);
    assert.ok(ids({ only: 'none' }).every((id) => !t[id].n));
    assert.ok(!gallery(ctx({ q: '<b>' })).includes('<b>"'), 'what is typed stays text');
});

test('how many there are: the cards in the bags, and the counts of fish and materials', () => {
    const t = tally({ held: [['ember_fox', 5, 3, 1, 1]], players: [{ stacks: { pebble: 4 }, index: { ember_fox: 2, pebble: 9 } }, { stacks: { pebble: 3, minnow: 0 }, index: { ember_fox: 1 } }] });
    assert.deepEqual(t.ember_fox, { n: 5, gold: 1, rainbow: 1, owners: 3, found: 2 });
    assert.deepEqual(t.pebble, { n: 7, gold: 0, rainbow: 0, owners: 2, found: 1 });
    assert.equal(t.minnow.owners, 0);
});

test('a pack\'s chance of a card is what opening packs gives', () => {
    const N = 6000;
    for (const pack of Object.keys(T.packs).filter((id) => !T.packs[id].contains)) {
        const had = {};
        for (let i = 0; i < N; i++) for (const id of new Set(openPack(pack, { seed: 5, packNo: i, serials: {}, now: 0 }).cards.map((c) => c.id))) had[id] = (had[id] || 0) + 1;
        for (const id of CARD_IDS) {
            const p = packChance(pack, id) / 100, got = (had[id] || 0) / N;
            assert.ok(Math.abs(got - p) <= 5 * Math.sqrt(p * (1 - p) / N) + 1e-9, `${pack}, ${id}: ${(p * 100).toFixed(2)}% said, ${(got * 100).toFixed(2)}% came`);
        }
    }
});

test('every card comes from somewhere, or is known not to', () => {
    const none = CARD_IDS.filter((id) => !dropsOf(id).length);
    // (the Jewelled Crown is decoration for now, the user's word: not made, not worn: js/data/tuning/jeweler.js)
    assert.deepEqual(none, ['jewel_crown'], 'cards with no way to get them');
});

test('the polls\' parts: what is written and what is read stay text', () => {
    pollState.draft = { q: '<i>"x"', options: ['<b>a', 'b'], days: 7 };
    assert.ok(!/<i>"|<b>a/.test(pollForm()));
    pollState.got = { now: NOW, polls: [{ id: 1, q: '<img src=x>', options: ['<b>a', 'b'], at: NOW - 1000, ends: null, counts: [1, 0] }, { id: 2, q: 'old', options: ['a', 'b'], at: NOW - 9e8, ends: NOW - 1e8, counts: [0, 0] }] };
    assert.ok(!/<img src=x|<b>a|undefined|NaN/.test(pollList()));
});

test('the clothes beside the cards: every piece once, where it comes from, who has it and wears it', async () => {
    const { KINDS, clothGallery, clothBox, sourceOf, owners } = await import('../admin/clothes.js');
    const all = KINDS.flatMap(([, , ids]) => ids);
    const seen = [...gallery(ctx({ show: 'clothes' })).matchAll(/data-cloth="(\w+)"/g)].map((m) => m[1]);
    assert.deepEqual(seen.slice().sort(), all.slice().sort());
    assert.equal(new Set(all).size, all.length, 'each piece in one kind');
    for (const id of all) {
        const html = clothBox(ctx(), id);
        assert.ok(!/undefined|NaN|\[object|Infinity|null/.test(html), `${id}: ${/.{50}(undefined|NaN|\[object|Infinity|null).{30}/.exec(html)?.[0]}`);
    }
    const how = (id) => sourceOf(id).how;
    assert.deepEqual(['leather', 'short', 'straw', 'redboots', 'earmuffs', 'beret', 'captain', 'crown', 'santa', 'catears1', 'angelwings'].map(how),
        ['Everybody', 'Everybody', 'Shop', 'Shop', 'Season', 'Weekly', 'Earned', 'Earned', 'Event', 'Not yet', 'Not yet']);
    assert.match(sourceOf('captain').lines[0][1], /fishing level 21/);
    // who has it: from the closets; who wears it: the look, and the hat
    const b = { players: [{ closet: ['straw', 'redboots'], look: 'short.brown.light.cream.grey.none.redboots.none.none.none', hat: 'straw' }, { closet: ['straw'], look: 'short.brown.light.cream.grey.none', hat: null }], held: [['sunken_crown', 1, 1, 0, 0]] };
    const n = owners(b);
    assert.deepEqual([n.straw, n.redboots, n.leather, n.crown, n.beret], [{ has: 2, wears: 1 }, { has: 1, wears: 1 }, { has: 2, wears: 1 }, { has: 1, wears: 0 }, { has: 0, wears: 0 }]);
    assert.equal(owners({ players: [{ look: 'short.brown.light.cream.grey.none' }], held: [] }), null, 'no closets in the numbers (the old stats query): not counted');
    assert.ok(clothGallery({ b, ui: { only: 'none', q: '' } }).includes('data-cloth="beret"') && !clothGallery({ b, ui: { only: 'none', q: '' } }).includes('data-cloth="straw"'));
    assert.deepEqual([...clothGallery({ b, ui: { q: 'earned' } }).matchAll(/data-cloth="(\w+)"/g)].map((m) => m[1]).sort(), ['candlecrown', 'captain', 'crown', 'galaxy', 'knight', 'miner']);
});

test('the relics have a tab of their own, not the Treasures tab (the owner, 2027-01-01: "on A31 remove the relics from the treasures tab")', async () => {
    const { isRelic } = await import('../js/game/cards.js');
    const on = (show) => [...gallery(ctx({ show })).matchAll(/data-info="(\w+)"/g)].map((m) => m[1]);
    const relics = CARD_IDS.filter(isRelic);
    assert.ok(relics.includes('fortune_stone') && relics.length >= 10, relics.join());
    assert.deepEqual(on('relic').sort(), relics.slice().sort());
    assert.ok(on('treasure').length > 0 && on('treasure').every((id) => CARDS[id].rarity === 'treasure'));
    assert.match(infoBox(ctx(), 'fortune_stone'), /Relic/);
});
