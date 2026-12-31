// What the server counts for the owner's stats page (server/record.js), and how a fight is read (js/game/fightstats.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { play, dateKeyOf } from '../server/play.js';
import { PLACE, TABLE } from '../server/record.js';
import { memoryDb } from '../server/memory-db.js';
import { replay, playOut } from '../js/game/battle.js';
import { autoAction } from '../js/game/ai.js';
import { wildUnit } from '../js/game/cards.js';
import { stageEnemies } from '../js/game/stages.js';
import { makeRng } from '../js/game/rng.js';
import { fightTally, swapped, alikeOf, evenChance } from '../js/game/fightstats.js';
import { squadUnits, squadUids } from '../js/game/ops.js';
import { shopPrice } from '../js/game/shop.js';

const NOW = 1_800_000_000_000;
const DAY = dateKeyOf(NOW);

function world(change = {}) {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = Object.assign(memoryDb(store), change);
    let seeds = 100;
    const send = (user, ops, now = NOW) => play({ user, ops, db, now, seed: () => seeds++ });
    const edit = (user, f) => { f(value.saves[user].data); };
    return { send, edit, data: () => value, all: () => value.stats.days[DAY], me: (u) => value.stats.users[DAY][u] };
}
/** Plays the battle going on to its end, and takes what it gives. */
async function fight(w, user, now = NOW) {
    for (;;) {
        const b = w.data().saves[user].data.battle;
        const { state } = replay({ ...b, enemy: autoAction });
        if (state.winner != null) return (await w.send(user, [{ type: 'finishBattle' }], now)).body.results[0].result;
        const r = await w.send(user, [{ type: 'battleAction', action: autoAction(state) }], now);
        assert.equal(r.body.results[0].error, undefined);
    }
}

test('packs bought, won and opened, coins spent and players here are counted by the day', async () => {
    const w = world();
    await w.send('ana', []);
    await w.send('ben', []);
    w.edit('ana', (s) => { s.coins = 5000; });
    await w.send('ana', [{ type: 'buyPack', pack: 'starter' }, { type: 'openPack', pack: 'starter' }, { type: 'openPack', pack: 'starter' }]);
    const all = w.all();
    assert.equal(all['pack+.starter.buyPack'], 1);
    assert.equal(all['pack-.starter'], 2);
    assert.equal(all['coin-.buyPack'], shopPrice(w.data().saves.ana.data, 'starter', DAY), 'what it cost (the day\'s deal, maybe)');
    assert.equal(all['move.n'], 3);
    assert.deepEqual([w.me('ana').here, w.me('ana').opened, w.me('ana').shop, w.me('ben').here], [2, 2, 1, 1]);
    await w.send('ana', [{ type: 'buyPack', pack: 'advanced' }]);
    assert.deepEqual([w.all().refused, w.me('ana').refused], [1, 1], 'a refused move');
    for (const type of ['made.up.key', 'constructor', '__proto__', undefined, 7]) await w.send('ana', [{ type }]);
    assert.deepEqual(Object.keys(w.all()).filter((k) => k.startsWith('max.ms.')).sort(), ['max.ms.buyPack', 'max.ms.none', 'max.ms.other'], 'only names of moves become keys');
});

test('cards fed are counted as used up; a card put up at the Market is not', async () => {
    const w = world();
    await w.send('ana', []);
    w.edit('ana', (s) => { s.packs.starter = 6; });
    const r = await w.send('ana', Array.from({ length: 6 }, () => ({ type: 'openPack', pack: 'starter' })));
    const mine = Object.entries(r.body.save.cards).filter(([, c]) => CARDS[c.id].kind === 'creature');
    const [[target], [food, fed]] = mine;
    const out = await w.send('ana', [{ type: 'feed', target, fodder: [food] }]);
    assert.equal(out.body.results[0].error, undefined);
    assert.equal(w.all()[`gone.feed.${fed.id}`], 1);
    assert.equal(Object.keys(w.all()).filter((k) => k.startsWith('gone.')).length, 1);
});

test('a fight by hand: its cards, its winner, what each did, and the tries at a new stage', async () => {
    const w = world();
    await w.send('ana', []);
    w.edit('ana', (s) => { s.packs.starter = 6; });
    await w.send('ana', [...Array.from({ length: 6 }, () => ({ type: 'openPack', pack: 'starter' })), { type: 'autoSquad' }]);
    await w.send('ana', [{ type: 'startBattle', mode: 'trail' }, { type: 'leaveBattle' }]);
    assert.deepEqual([w.data().stats.stages.ana[1].tries, w.data().stats.stages.ana[1].wonAt], [1, null], 'given up: a try, not won');
    await w.send('ana', [{ type: 'startBattle', mode: 'trail' }]);
    const won = (await fight(w, 'ana')).won;
    const cards = w.data().stats.cards[DAY];
    const hand = Object.entries(cards).filter(([k]) => k.startsWith('hand.'));
    const creatures = hand.filter(([k]) => CARDS[k.slice(5)].kind === 'creature');
    assert.ok(creatures.length >= 1 && creatures.every(([, c]) => c.n === 1 && c.dn >= 1 && c.w === (won ? c.n : 0)));
    const team = creatures[0][1].team / creatures[0][1].dn;
    assert.ok(Math.abs(creatures.reduce((a, [, c]) => a + c.dmg, 0) - team) < 1e-9, 'the squad\'s damage is its creatures\' together');
    assert.ok(hand.every(([, c]) => c.en <= c.n && c.ew <= c.en && c.ex <= c.en));
    const st = w.data().stats.stages.ana[1];
    assert.deepEqual([st.tries, st.wonAt != null], [2, won]);
    assert.equal(w.me('ana').cave, 2);
    assert.equal(w.all()['fights.hand'], 1);
    if (won) {
        // a beaten stage fought again is not a try at a new one
        await w.send('ana', [{ type: 'startBattle', mode: 'trail', stage: 1 }]);
        await fight(w, 'ana');
        assert.equal(w.data().stats.stages.ana[1].tries, 2);
    }
});

test('the Farm\'s fights are counted with the time that passed', async () => {
    const w = world();
    await w.send('ana', []);
    w.edit('ana', (s) => { s.packs.starter = 6; });
    await w.send('ana', [...Array.from({ length: 6 }, () => ({ type: 'openPack', pack: 'starter' })), { type: 'autoSquad' }]);
    w.edit('ana', (s) => { s.progress.cleared = 1; });
    await w.send('ana', [{ type: 'farm', on: true, stage: 1 }]);
    const later = NOW + 10 * 60 * 1000;
    await w.send('ana', [], later);
    const farm = Object.entries(w.data().stats.cards[dateKeyOf(later)]).filter(([k]) => k.startsWith('farm.'));
    assert.ok(farm.length >= 1 && farm.every(([, c]) => c.n === farm[0][1].n && c.n >= 5 && c.w <= c.n && c.en === 0));
    assert.ok(w.data().stats.days[dateKeyOf(later)]['coin+.tick'] > 0);
});

test('a database without the stats tables, or a failure in them, changes nothing for the player', async () => {
    const w = world({ statsAdd: async () => { throw new Error('database: no such function'); } });
    const error = console.error;
    console.error = () => {};
    try {
        const r = await w.send('ana', [{ type: 'openPack', pack: 'starter' }]);
        assert.equal(r.status, 200);
        assert.equal(r.body.results[0].result.cards.length, 3);
    } finally { console.error = error; }
});

test('what a request counts is worked out after the answer is ready, not before', async () => {
    const held = [];
    let value = null, seeds = 1;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    const r = await play({ user: 'ana', ops: [], db, now: NOW, seed: () => seeds++, defer: (f) => { held.push(f); } });
    assert.equal(r.status, 200);
    assert.equal(value.stats, undefined);
    for (const f of held) await f();
    assert.equal(value.stats.users[DAY].ana.here, 1);
});

test('every move that has a place is a move of the game', async () => {
    const w = world();
    for (const type of Object.keys(PLACE)) {
        const r = await w.send('ana', [{ type }]);
        assert.notEqual(r.body.results[0].error, 'That move is not allowed.', type);
    }
});

test('a fight read blow by blow: damage done is damage taken, a burn is its lighter\'s', () => {
    const ids = Object.values(CARDS).filter((c) => c.kind === 'creature').map((c) => c.id);
    const rng = makeRng(5);
    let burns = 0;
    for (let i = 0; i < 150; i++) {
        const six = rng.shuffle([...ids]).slice(0, 6).map((id) => wildUnit(id));
        const f = playOut({ seed: i, sides: [six.slice(0, 3), six.slice(3)], policies: [autoAction, autoAction] });
        const did = fightTally(f);
        const sum = (side, k) => f.state.units.filter((u) => u && u.side === side).reduce((a, u) => a + did[u.id][k], 0);
        for (const side of [0, 1]) assert.ok(sum(side, 'dmg') <= sum(1 - side, 'taken'));
        const lost = f.events.filter((e) => e.t === 'damage');
        burns += lost.filter((e) => e.kind === 'burn').length;
        // (what is not somebody's: damage a side did to itself)
        const own = lost.filter((e) => e.kind !== 'burn' && e.from != null && f.state.units[e.from].side === f.state.units[e.unit].side).reduce((a, e) => a + e.lost, 0);
        const none = lost.filter((e) => e.kind !== 'burn' && e.from == null).reduce((a, e) => a + e.lost, 0);
        assert.equal(sum(0, 'dmg') + sum(1, 'dmg') + own + none, sum(0, 'taken') + sum(1, 'taken'), `fight ${i}`);
    }
    assert.ok(burns > 20);
});

test('a card is compared with cards of its own kind and tier, as good and as upgraded', () => {
    const rng = makeRng(9);
    const save = { squad: [], cards: { a: { id: 'sun_lion', n: 1, q: { damage: 80, health: 40 }, xp: 500 }, b: { id: 'stone_helm', n: 2, q: { health: 70 }, u: 4, xp: 0 }, c: { id: 'mend_blessing', n: 1, q: { power: 10 }, xp: 0 } } };
    const seen = new Set();
    for (let i = 0; i < 60; i++) {
        const s = swapped(save, ['a', 'b', 'c'], rng);
        for (const k of ['a', 'b', 'c']) {
            const was = save.cards[k], is = s.cards[k];
            assert.deepEqual([CARDS[is.id].kind, CARDS[is.id].rarity, is.xp, is.u], [CARDS[was.id].kind, CARDS[was.id].rarity, was.xp, was.u]);
            assert.deepEqual(Object.keys(is.q), Object.keys(CARDS[is.id].base));
        }
        assert.ok(Object.values(s.cards.a.q).every((q) => q === 60));
        seen.add(s.cards.a.id);
    }
    assert.ok(seen.size > 10 && alikeOf('sun_lion').length === 20);
    assert.equal(save.cards.a.id, 'sun_lion', 'the save itself is left as it is');
});

test('the chance of a fight: near 1 for a strong squad on the first stage, near 0 on a far one', () => {
    const cards = Object.fromEntries(['sun_lion', 'tide_orca', 'blaze_tiger'].map((id, i) => [`${id}#1`, { id, n: 1, q: { damage: 60, health: 60 }, xp: 2000, at: i }]));
    const save = { cards, squad: Object.keys(cards).map((c) => ({ c, e: null, b: null })), items: {}, treasures: {} };
    const chance = (stage) => evenChance({ save, uids: squadUids(save), build: squadUnits, enemies: stageEnemies(stage), rng: makeRng(3) });
    assert.ok(chance(1) >= 0.95, String(chance(1)));
    assert.ok(chance(400) <= 0.05, String(chance(400)));
});

test('each casino table: its rounds, the chips bet and paid back, and they add up to what the leaderboard counts', async () => {
    const w = world();
    await w.send('ana', []);
    w.edit('ana', (s) => { s.player = { xp: 1e9 }; s.casino.chips = 1e6; });
    const one = async (op) => (await w.send('ana', [op])).body.results[0];
    for (let i = 0; i < 40; i++) {
        for (const op of [{ type: 'casinoSlots', bet: 10 }, { type: 'casinoShell', bet: 10, cup: 1 }, { type: 'casinoWheel' }, { type: 'casinoRoulette', bets: { red: 10, 7: 5 } }, { type: 'casinoDice', bet: 10, on: 'beat' }, { type: 'casinoDuel', bet: 10, lend: 'fire' }]) assert.equal((await one(op)).error, undefined, op.type);
        let r = await one({ type: 'casinoFlip', call: 'heads', bet: 10 });
        if (r.result.won) r = await one(i % 2 ? { type: 'casinoFlip', take: true } : { type: 'casinoFlip', call: 'tails', again: true });
        if (r.result.pot && !r.result.took) await one({ type: 'casinoFlip', take: true });
        r = await one({ type: 'casinoDeal', bet: 20 });
        while (!r.result.done) r = await one({ type: i % 2 ? 'casinoHit' : 'casinoStand' });
        r = await one({ type: 'casinoHiLo', bet: 10 });
        r = await one({ type: 'casinoHiLo', guess: r.result.card % 13 < 6 ? 'hi' : 'lo' });
        if (r.result.right) await one({ type: 'casinoHiLo', take: true });
    }
    const all = w.all(), games = [...new Set(Object.values(TABLE))], ever = w.data().saves.ana.data.casino.ever;
    const of = (k) => games.map((g) => all[`chip.${g}.${k}`] || 0);
    assert.deepEqual(of('n'), games.map(() => 40));
    assert.deepEqual(games.map((g) => w.me('ana')[`casino.${g}`]), games.map(() => 40));
    const sum = (l) => l.reduce((a, b) => a + b, 0);
    assert.equal(sum(of('bet')), ever.bet);
    assert.equal(sum(of('back')) - sum(of('bet')), ever.net);
    assert.equal(Math.max(...games.map((g) => all[`max.win.${g}`] || 0)), ever.win, 'the biggest win is one of the tables\'');
    assert.equal(all[`max.win.${ever.game}`], ever.win);
    const before = all['chip.wheel.back'] || 0;
    assert.equal((await play({ user: 'ana', verified: true, ops: [{ type: 'casinoWheel', free: true }], db: memoryDb({ get: () => w.data(), set: (v) => Object.assign(w.data(), v) }), now: NOW, seed: () => 5 })).body.results[0].error, undefined);
    assert.deepEqual([w.all()['chip.wheel.free'], w.all()['chip.wheel.n'], w.all()['chip.wheel.back'] || 0], [1, 40, before], 'a free spin is counted apart');
});

test('picture votes: a found card\'s like or dislike is kept in the save, and each change counted for the stats page', async () => {
    const w = world();
    await w.send('ana', []);
    await w.send('ben', []);
    const id = 'torch';
    for (const u of ['ana', 'ben']) w.edit(u, (s) => { s.index[id] = { n: 1, first: NOW, best: 0 }; });
    const vote = async (user, v, card = id) => (await w.send(user, [{ type: 'rateArt', card, vote: v }])).body.results[0];
    assert.equal((await vote('ana', 1)).error, undefined);
    assert.equal(w.data().saves.ana.data.artVotes[id], 1);
    await vote('ben', 1);
    assert.deepEqual([w.all()[`art.up.${id}`], w.all()[`art.down.${id}`]], [2, undefined]);
    await vote('ana', -1);                       // changed: off the likes, on the dislikes
    assert.deepEqual([w.all()[`art.up.${id}`], w.all()[`art.down.${id}`]], [1, 1]);
    await vote('ana', -1);                       // the same again: nothing more
    assert.equal(w.all()[`art.down.${id}`], 1);
    await vote('ana', 0);                        // taken back
    assert.deepEqual([w.all()[`art.down.${id}`], w.data().saves.ana.data.artVotes[id]], [0, undefined]);
    const unseen = Object.keys(CARDS).find((c) => !w.data().saves.ana.data.index[c]);
    assert.match((await vote('ana', 1, unseen)).error, /not found/);
    assert.match((await vote('ana', 2)).error, /not a vote/);
    assert.match((await vote('ana', 1, 'nothing_here')).error, /not found/);
});

test('each feature\'s own counts, for its part on the stats page (rule 15)', async () => {
    const { recorder } = await import('../server/record.js');
    const rec = recorder();
    const base = { coins: 0, packs: {}, cards: {}, stacks: {}, dust: 10, settings: {}, badges: [], seen: [], luck: { xp: 0, paid: 0 } };
    const mv = (op, result, change = {}, before = base) => rec.move(before, { ...before, ...change }, op, result, NOW);
    mv({ type: 'giantHit' }, { dealt: 1200, fell: true, together: true });
    mv({ type: 'fishCast', water: 'river' }, { rarity: 'rare', bait: 'worms' });
    mv({ type: 'fishReel' }, { caught: true, rarity: 'rare', kind: 'card', xp: 30 }, { fishing: { xp: 30 } }, { ...base, fishing: { pending: { water: 'river' }, xp: 0 } });
    mv({ type: 'fishReel' }, { caught: false, rarity: 'epic' }, {}, { ...base, fishing: { pending: { water: 'lake' } } });
    mv({ type: 'magicDust' }, { dust: 40, n: 2 }, { dust: 50 });
    mv({ type: 'upgrade' }, { ok: false, from: 4, at: 'anvil' });
    mv({ type: 'upgrade' }, { ok: true, from: 0, at: 'forge' });
    mv({ type: 'seePlace', place: 'chest' }, {}, { seen: ['chest'] });
    mv({ type: 'seePlace', place: 'chest' }, {}, {}, { ...base, seen: ['chest'] });
    mv({ type: 'setting', key: 'lang', value: 'es' }, {}, { settings: { lang: 'es' } });
    mv({ type: 'wearBadge', badge: 'cave-boss' }, { badge: 'cave-boss' }, { badges: ['cave-boss'] });
    mv({ type: 'leaveBattle' }, {}, {}, { ...base, battle: { mode: 'deep', stage: 7 } });
    mv({ type: 'orderFill', slot: 0 }, { id: 'potter', gift: { cards: { coal: 7 } } });
    mv({ type: 'orderFill', slot: 1 }, { id: 'stoker', gift: { packs: { materials: 1 } } });
    mv({ type: 'orderFill', slot: 2 }, { id: 'potter', gift: { dust: 14 } });
    const { all, me } = rec.rows();
    assert.deepEqual([all['order.fill.potter'], all['gift.order.c.coal'], all['gift.order.p.materials'], all['gift.order.dust']], [2, 7, 1, 14], 'orders filled, and the gifts they paid');
    assert.deepEqual([all['giant.swing'], all['giant.dmg'], all['giant.fell'], all['giant.together']], [1, 1200, 1, 1]);
    assert.deepEqual([all['fish.cast.river'], all['fish.bait.worms'], all['fish.land.hand.river.rare'], all['fish.lost.hand.lake.epic'], all['fish.xp']], [1, 1, 1, 1, 30]);
    assert.deepEqual([all['magic.dusted'], all['magic.dust'], all['dust+.magicDust']], [2, 40, 40], 'Stardust counted by the move that gave it');
    assert.deepEqual([all['up.anvil.5.try'], all['up.anvil.5.ok'], all['up.forge.1.try'], all['up.forge.1.ok']], [1, undefined, 1, 1]);
    assert.equal(all['seen.chest'], 1, 'a place seen counts the first time only');
    assert.deepEqual([all['badge.got.cave-boss'], all['badge.wear.cave-boss']], [1, 1]);
    assert.equal(all['deep.left'], 1, 'a Deep fight left');
    assert.ok(me['lang.es'] > 0 && !me['lang.en'], 'the language played in, once the page said it');
    assert.equal(PLACE.forestGrass, 'forest', 'the wild fights in the tall grass are the Forest\'s');
});

test('the stats page\'s counts read what a move did: fishing XP from anywhere, the River\'s pay, a first\'s letter, meals, the post box', async () => {
    const { recorder } = await import('../server/record.js');
    const { masteryXpFor } = await import('../js/game/fishing.js');
    const rec = recorder();
    const base = { coins: 100, packs: {}, cards: {}, stacks: {}, dust: 0, settings: {}, badges: [], seen: [], luck: { xp: 0, paid: 0 }, fishing: { xp: 0 } };
    const mv = (op, result, change = {}, before = base) => rec.move(before, { ...before, ...change }, op, result, NOW);
    // the old fisher's order: its coins, its pack, and fishing XP enough for two levels at once; a shooting star's fishing XP
    const two = masteryXpFor(1) + masteryXpFor(2);
    mv({ type: 'hutGive', slot: 0 }, { slot: 0, coins: 240, pack: 'materials', cards: [], xp: two, levelUp: 3 }, { coins: 340, packs: { materials: 1 }, fishing: { xp: two } });
    mv({ type: 'starCatch', star: 4 }, { star: 4, kind: 'fishing', xp: 5, cards: [] }, { fishing: { xp: 5 } });
    // a bottle (a pack, bait, a map piece), a dig (coins, packs, a find), the otters' basket (cards and packs)
    mv({ type: 'riverBottle' }, { note: 'x', pack: 'starter', bait: ['worms', 3], piece: true, pieces: 1 }, { packs: { starter: 1 } });
    mv({ type: 'riverDig', spot: 1 }, { coins: 500, packs: { advanced: 2 }, cards: [{ id: 'river_mud' }] }, { coins: 600 });
    mv({ type: 'otterBasket' }, { n: 3, cards: [{ id: 'perch' }, { id: 'perch' }], packs: { starter: 1 }, sets: [] });
    // a first in the Museum: its pay waits in a letter (the coins and dust are not in the save yet)
    mv({ type: 'museumFirst', find: 'perch' }, { find: 'perch', coins: 300, dust: 12 });
    mv({ type: 'museumFirst', find: 'perch' }, { find: 'perch', coins: 0, dust: 0, again: true });
    // pet food: bought and made, in meals (the result's food is the meals held)
    mv({ type: 'petFoodBuy', n: 10 }, { food: 10, price: 2000 });
    mv({ type: 'petFoodBuy', n: 5 }, { food: 15, price: 1000 });
    mv({ type: 'petFoodMake', recipe: 'kibble', n: 2 }, { food: 19, made: 4 });
    // the post box: a torch and 30 copper ore given to a friend, who takes them
    const torch = { ...base, cards: { u1: { id: 'torch', n: 1 } }, stacks: { copper_ore: 30 } };
    mv({ type: 'swapOffer', to: 'ben', give: {}, ask: {} }, { id: 1, gift: true, n: 31 }, { cards: {}, stacks: {} }, torch);
    mv({ type: 'swapAccept', id: 1 }, { id: 1, cards: ['u2'], stacks: { copper_ore: 30 } }, { cards: { u2: { id: 'torch', n: 1 } }, stacks: { copper_ore: 30 } });
    const { all, me } = rec.rows();
    assert.deepEqual([all['fish.xp'], all['fish.level']], [two + 5, 2], 'every fishing XP counted, and each level it reached');
    assert.deepEqual([all['river.got.hut'], all['river.coins.hut']], [1, 240], 'the order\'s pack, and its coins');
    assert.deepEqual([all['river.got.bottle'], all['river.got.dig'], all['river.coins.dig'], all['river.got.basket']], [5, 3, 500, 3]);
    assert.deepEqual([all['museum.first'], all['museum.first.coins'], all['museum.first.dust']], [1, 300, 12], 'a first\'s pay, once');
    assert.deepEqual([all['pet.bought.plain'], all['pet.made.kibble']], [15, 4], 'meals, by the food');
    assert.ok(!Object.keys(all).some((k) => /^pet\.(bought|made)\.\d+$/.test(k)), 'no key by the meals held');
    assert.ok(!Object.keys(all).some((k) => /^(gone|in|out)\./.test(k) && /swap|torch|copper_ore/.test(k)), `the post box makes and uses up nothing: ${Object.keys(all).filter((k) => /^(gone|in|out)\./.test(k))}`);
    assert.equal(me.market, undefined, 'and is not the Market');
    assert.equal(PLACE.swapOffer, undefined);
});

test('a job whose gift is the thing it took: what was given and what was got are counted apart, not netted (bug hunt 6)', async () => {
    const { recorder } = await import('../server/record.js');
    const { applyOp } = await import('../js/game/ops.js');
    const { newSave } = await import('../js/game/save.js');
    const { folkJobs, folkWhere } = await import('../js/game/folk.js');
    const { playerXpFor } = await import('../js/game/player.js');
    const now = Date.UTC(2027, 0, 4, 12), ctx = { now, dateKey: '2027-01-04' };      // (13:00 in Paris: Dusty on the Plaza)
    let s = null, job = null;
    for (let seed = 1; seed < 3000 && !job; seed++) {
        s = newSave(seed, now);
        s.player.xp = playerXpFor(20);
        const j = folkJobs(s, ctx.dateKey).dusty;
        if (j?.kind === 'ask' && j.gift?.cards?.[j.id] && folkWhere('dusty', now) === 'plaza') job = j;
    }
    assert.ok(job, 'a day Dusty pays in what he asks for');
    s.stacks = { ...s.stacks, [job.id]: job.n + 1 };
    const { save: after, result } = applyOp(s, { type: 'folkGive', who: 'dusty' }, ctx);
    const rec = recorder();
    rec.move(s, after, { type: 'folkGive', who: 'dusty' }, result, now);
    const { all } = rec.rows();
    assert.equal(all[`out.folkGive.${job.id}`], job.n, 'what was given to him');
    assert.equal(all[`in.${job.id}`], job.gift.cards[job.id], 'what he gave');
});

test('a townsperson\'s request: what is asked as the day begins, and what it paid for the things given, counted by thing and pack', async () => {
    const { recorder } = await import('../server/record.js');
    const { applyOp } = await import('../js/game/ops.js');
    const { newSave } = await import('../js/game/save.js');
    const { folkJobs, folkWhere } = await import('../js/game/folk.js');
    const { playerXpFor } = await import('../js/game/player.js');
    const N = await import('../admin/numbers.js');
    const now = Date.UTC(2027, 0, 4, 12), ctx = { now, dateKey: '2027-01-04' };
    let s = null, job = null;
    for (let seed = 1; seed < 300 && !job; seed++) {
        s = newSave(seed, now);
        s.player.xp = playerXpFor(40);
        s.stacks = { seeds: 300, wood_log: 300, cobblestone: 300, herbs: 300 };
        job = Object.values(folkJobs(s, ctx.dateKey)).find((j) => j.kind === 'ask' && j.n <= (s.stacks[j.id] || 0) && Object.keys(j.pay.packs).length && folkWhere(j.who, now) && folkWhere(j.who, now) !== 'river') || null;
    }
    assert.ok(job);
    const rec = recorder();
    const begun = applyOp(s, { type: 'seePlace', place: 'plaza' }, ctx).save;
    rec.move(s, begun, { type: 'seePlace', place: 'plaza' }, {}, now);
    const { save: after, result } = applyOp(begun, { type: 'folkGive', who: job.who }, ctx);
    rec.move(begun, after, { type: 'folkGive', who: job.who }, result, now);
    const { all } = rec.rows();
    assert.equal(all[`folk.asked.${job.id}`], 1);
    assert.equal(all[`folk.askedn.${job.id}`], job.n);
    for (const [id, n] of Object.entries(job.pay.cards)) assert.equal(all[`folk.pay.c.${id}`], n, id);
    for (const [id, n] of Object.entries(job.pay.packs)) assert.equal(all[`folk.pay.p.${id}`], n, id);
    assert.equal(all[`out.folkGive.${job.id}`], job.n);
    assert.ok(!all['coin+.folkGive'], 'no coins for a request');
    const f = N.townsfolk({ sums: all });
    assert.deepEqual(f.pay, { cards: job.pay.cards, packs: job.pay.packs });
    assert.equal(f.asked[job.id].n, job.n);
});
