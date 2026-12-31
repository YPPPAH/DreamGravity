// The fishing and mining packs (js/data/tuning/boardpacks.js), the Heroic fish, and the mine's leaderboard prizes
// (the owner, 2026-12-30: "mining leaderboard rewards? ... do both and 1 and create a mining pack (drops ores) and a
// fishing pack (gives fish) (low grade packs and mid grade packs) also create a new rarity of fishes for both fishing spots").
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { openPack, packPool } from '../js/game/packs.js';
import { packChance, packFrom } from '../js/game/uses.js';
import { prizeFor, packRank, inBand } from '../js/game/prizes.js';
import { newSave, validate } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { fishOf, fishOdds } from '../js/game/fishing.js';
import { folkJobs } from '../js/game/folk.js';
import { playerXpFor } from '../js/game/player.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';

const NOW = Date.UTC(2026, 10, 2, 10);
const BOARD = ['fishing', 'fishing_advanced', 'mining', 'mining_advanced'];

test('the fishing packs hold fish of both waters by their odds, the Heroic ones only in the mid one', () => {
    const seen = { fishing: new Set(), fishing_advanced: new Set() };
    for (const id of ['fishing', 'fishing_advanced']) {
        for (let seed = 0; seed < 400; seed++) {
            const { cards } = openPack(id, { seed, packNo: 0, serials: {}, now: 0 });
            assert.equal(cards.length, 3);
            for (const c of cards) {
                assert.equal(CARDS[c.id].kind, 'fish');
                assert.ok(T.packs[id].odds[CARDS[c.id].rarity] > 0, `${id}: ${c.id}`);
                assert.equal(c.x, undefined, 'a fish comes one by one');
                seen[id].add(CARDS[c.id].water || 'lake');
                seen[id].add(CARDS[c.id].rarity);
            }
        }
    }
    for (const id of Object.keys(seen)) assert.ok(seen[id].has('lake') && seen[id].has('river'), `${id}: fish of both waters`);
    assert.ok(!seen.fishing.has('heroic') && !seen.fishing.has('epic'));
    assert.ok(packChance('fishing_advanced', 'dragon_carp') > 0 && packChance('fishing', 'dragon_carp') === 0);
});

test('the mining packs hold only their ores, each by the handful, and the save gets every one of them', () => {
    for (const id of ['mining', 'mining_advanced']) {
        const p = T.packs[id];
        assert.deepEqual(packPool(p, 'material'), p.cards, `${id}: its own ores, all of them materials`);
        assert.ok(p.cards.every((x) => !CARDS[x].floor || CARDS[x].floor <= 3), `${id}: no ore of the floors from the fourth down`);
        for (let seed = 0; seed < 200; seed++) {
            const { cards, up } = openPack(id, { seed, packNo: 0, serials: {}, now: 0 });
            const q = T.packs[up || id];                  // (the low one may turn into the mid one as it opens)
            assert.equal(cards.length, 3);
            for (const c of cards) {
                assert.ok(q.cards.includes(c.id), `${up || id}: ${c.id}`);
                const [lo, hi] = q.many[CARDS[c.id].rarity];
                const x = c.x || 1;
                assert.ok(x >= lo && x <= hi, `${id}: ${c.id} x${x} in ${lo}..${hi}`);
            }
        }
        for (const x of p.cards) assert.ok(packChance(id, x) > 0, `${id}: ${x} said`);
    }
    assert.ok(!T.packs.mining.cards.includes('cobalt_ore') && T.packs.mining_advanced.cards.includes('cobalt_ore'), 'Cobalt Ore only in the mid one');
    // opened: the stacks grow by every ore of the handful, and the reveal is told how many (`x`)
    let s = newSave(5, NOW);
    s.packs.mining_advanced = 1;
    const before = structuredClone(s.stacks);
    const out = applyOp(s, { type: 'openPack', pack: 'mining_advanced' }, { now: NOW, dateKey: '2026-11-02' });
    s = out.save;
    const got = out.result.cards;
    assert.equal(got.length, 3);
    const want = {};
    for (const c of got) want[c.id] = (want[c.id] || 0) + (c.x || 1);
    for (const [id, n] of Object.entries(want)) assert.equal((s.stacks[id] || 0) - (before[id] || 0), n, id);
    assert.ok(got.some((c) => c.x > 1), 'some came by the handful');
    assert.deepEqual(validate(structuredClone(s)).stacks, s.stacks);
});

test('a board\'s own packs: the mid one for #1, the low one for #2 and #3, half the days; every other board draws them too, in T.prizes.anyPct of its places (the owner, 2026-12-31)', () => {
    const days = Array.from({ length: 200 }, (_, i) => new Date(NOW + i * 86400000).toISOString().slice(0, 10));
    for (const id of BOARD) assert.ok(!inBand(-1, 99).includes(id), `${id} is in no other board's band`);
    const drawn = (board, place, of = null) => days.map((d) => Object.keys(prizeFor('daily', board, d, place, of, {}).packs)[0]);
    const any = T.prizes.anyPct / 100, near = (x, p) => Math.abs(x - p) < 0.1;
    for (const tab of ['casino.win', 'casino.bet', 'casino.net']) for (const place of [1, 2, 3]) {
        const l = drawn(tab, place), got = l.filter((id) => BOARD.includes(id));
        assert.ok(near(got.length / l.length, any), `${tab} #${place}: about ${any} of the days (${got.length / l.length})`);
        assert.ok(got.some((id) => T.packs[id].board === 'fishing') && got.some((id) => T.packs[id].board === 'mine'), `${tab} #${place}: fishing and mining packs both`);
    }
    const deep = (place) => days.map((d) => Object.keys(prizeFor('weekly', 'deep', d, place, null, {}).packs)[0]);
    assert.ok(deep(1).every((id) => !BOARD.includes(id)), 'the Deep\'s #1: its band is above them all');
    assert.ok(near(deep(2).filter((id) => BOARD.includes(id)).length / days.length, any) && deep(2).filter((id) => BOARD.includes(id)).every((id) => id.endsWith('_advanced')), 'the Deep\'s #2: the advanced ones');
    // (its own board: its own half the days, and on the others a quarter of the rest one of them all)
    assert.ok(drawn('fishing.best', 2).some((id) => id === 'mining'), 'the fishing board may draw a mining pack too');
    for (const [fam, low, mid] of [['mine.blocks', 'mining', 'mining_advanced'], ['mine.level', 'mining', 'mining_advanced'], ['fishing.best', 'fishing', 'fishing_advanced']]) {
        const first = drawn(fam, 1), second = drawn(fam, 2), third = drawn(fam, 3);
        const share = (l, id) => l.filter((x) => x === id).length / l.length;
        assert.ok(share(first, mid) > 0.35 && share(first, mid) < 0.65, `${fam} #1: the mid one about half the days (${share(first, mid)})`);
        assert.ok(!first.includes(low) && !second.includes(mid) && !third.includes(mid), `${fam}: the mid one is #1's only`);
        assert.ok(share(second, low) > 0.35 && share(third, low) > 0.35, `${fam}: the low one for #2 and #3`);
        assert.ok(drawn(fam, 1, 2).includes(low), `${fam}: a quiet day, #1 gets the band under it`);
    }
    assert.ok(packRank('fishing') < packRank('fishing_advanced') && packRank('mining') < packRank('mining_advanced'));
    // where they come from, for the card's "comes from"
    const places = (id) => packFrom(id).map((r) => r.place);
    assert.ok(places('mining').includes('Mining leaderboard') && places('mining').includes('Order board') && places('mining').includes('Dusty'));
    assert.ok(places('fishing_advanced').includes('Fishing leaderboard') && places('fishing').includes('Marina'));
    assert.ok(places('mining').includes('Daily leaderboards') && places('fishing_advanced').includes('The Deep, weekly'));
});

test('the Heroic fish: five at each water, rarer than the Epic ones, landed by the rarer-fish bonuses as the others', () => {
    for (const w of ['lake', 'river']) assert.equal(fishOf(w).filter((id) => CARDS[id].rarity === 'heroic').length, 5, w);
    for (const w of ['lake', 'river']) {
        // (about one fish in 1,250 with nothing; one in 400 at fishing level 50 with the Leaping Salmon Rod and a Golden Lure)
        const odds = Object.fromEntries(fishOdds(1, false, 1, w)), better = Object.fromEntries(fishOdds(50, false, 2.25 * 2.5, w));
        assert.ok(odds.heroic > 0 && odds.heroic < odds.epic / 4, `${w}: ${odds.heroic}`);
        assert.ok(better.heroic > odds.heroic * 2.5, `${w}: a better rod, bait and level make it likelier`);
    }
});

test('the sailor and the miner give a pack of their work, by the player level', () => {
    // (the gift is drawn among the kinds: looked for over many days)
    for (const [level, fishing, mining] of [[12, 'fishing', 'mining'], [35, 'fishing_advanced', 'mining_advanced']]) {
        const s = newSave(11, NOW);
        s.player.xp = playerXpFor(level);
        const kinds = new Set();
        for (let i = 0; i < 300; i++) {
            const day = new Date(NOW + i * 86400000).toISOString().slice(0, 10);
            for (const j of Object.values(folkJobs(s, day))) for (const id of Object.keys(j.gift?.packs || {})) kinds.add(`${j.who}:${id}`);
        }
        assert.ok(kinds.has(`marina:${fishing}`) && kinds.has(`dusty:${mining}`), `level ${level}: ${[...kinds]}`);
        for (const k of kinds) {
            const [who, id] = k.split(':');
            if (who === 'marina') assert.equal(id, fishing, k);
            else if (who === 'dusty') assert.equal(id, mining, k);
            else assert.ok(!BOARD.includes(id), k);
        }
    }
});

test('the mine\'s leaderboard: the first three of each tab get a pack by letter at the day\'s change, once', async () => {
    let value = null;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    const D = 86400000;
    const send = (user, ops, now, verified = user !== 'guest') => play({ user, verified, ops, db, now, seed: () => 7 });
    for (const u of ['ana', 'ben', 'cat', 'dan', 'guest']) await send(u, [], NOW);
    const day1 = new Date(NOW + D).toISOString().slice(0, 10);
    const did = { ana: [900, 4000], ben: [1200, 300], cat: [40, 2500], dan: [0, 10], guest: [9999, 99999] };
    const v = structuredClone(value);
    for (const [u, [cells, xp]] of Object.entries(did)) {
        v.saves[u].data.mining.today = { d: day1, cells, xp };
        v.saves[u].data.mining.cells = cells * 2;
        v.saves[u].data.mining.xp = xp * 2;
    }
    value = v;
    for (const u of Object.keys(did)) await send(u, [], NOW + D);
    const look = (await send('ben', [{ type: 'mineBoardLook' }], NOW + D + 1000)).body.results[0].result;
    assert.deepEqual(look.day.blocks.map((r) => r.cells), [1200, 900, 40], 'a guest is never on it; nothing broken, not on that tab');
    assert.deepEqual(look.day.level.map((r) => r.xp), [4000, 2500, 300, 10]);
    // the next day: the first three of each tab get their prize, by letter (the day's first look decides them)
    await send('guest', [], NOW + 2 * D);
    const letters = async (u) => (await send(u, [], NOW + 2 * D + 1000)).body.save.letters.filter((l) => l.kind === 'mineWon').map((l) => `${l.board}${l.place}`).sort();
    assert.deepEqual(await letters('ana'), ['blocks2', 'level1']);
    assert.deepEqual(await letters('ben'), ['blocks1', 'level3']);
    assert.deepEqual(await letters('cat'), ['blocks3', 'level2']);
    assert.deepEqual(await letters('dan'), [], 'fourth on Mining XP, no block broken');
    // claimed in the mailbox: a drawn pack each (a quiet day: the band under each place)
    const before = value.saves.ana.data;
    const held = before.letters.filter((l) => l.kind === 'mineWon' && l.held);
    assert.ok(held.every((l) => Object.keys(l.packs).length === 1));
    const r = await send('ana', [{ type: 'claimLetter' }], NOW + 2 * D + 2000);
    for (const id of new Set(held.flatMap((l) => Object.keys(l.packs)))) assert.equal((r.body.save.packs[id] || 0) - (before.packs[id] || 0), held.reduce((a, l) => a + (l.packs[id] || 0), 0), id);
    // not paid twice, even asked again that day
    const again = structuredClone(value);
    again.saves.ana.data.mining.boardDay = '';
    value = again;
    assert.equal((await send('ana', [], NOW + 2 * D + 3000)).body.save.letters.filter((l) => l.kind === 'mineWon').length, 2);
    // a prize move from a page is refused (the server's only)
    const forged = await send('dan', [{ type: 'minePrize', board: 'blocks', day: day1, place: 1 }], NOW + 2 * D + 4000);
    assert.ok(forged.body.results[0].error, 'refused');
    assert.equal(forged.body.save.letters.filter((l) => l.kind === 'mineWon').length, 0);
    // a board that cannot be read (no tables yet) does not stop the game
    const broken = { ...db, minePrizes: async () => { throw new Error('no table'); } };
    const b = await play({ user: 'ben', verified: true, ops: [], db: broken, now: NOW + 3 * D, seed: () => 7 });
    assert.equal(b.status, 200);
});
