// The balance changes of 2026-12-24 (docs/balance-ideas-2026-12-24.md, the owner's picks): the numbers as decided.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS } from '../js/data/cards.js';
import { blessingFace, attachmentText } from '../js/game/describe.js';

test('B10 blessings: the shield-on-hit ones and the start/death blasts lower, Phoenix a team shield, kill heals higher', () => {
    const want = { bubble_blessing: 4, cloud_blessing: 4, quartz_blessing: 6, tsunami_blessing: 18, pyre_blessing: 28, phoenix_blessing: 20, feast_blessing: 30, rain_blessing: 16 };
    for (const [id, p] of Object.entries(want)) assert.equal(CARDS[id].base.power, p, id);
    const fx = CARDS.phoenix_blessing.grant.triggers[0];
    assert.equal(fx.on, 'death');
    assert.deepEqual(fx.effects, [{ op: 'shield', to: 'allAllies', pctMax: '$' }]);
    // the card texts are written from the numbers: they say the new ones by themselves
    const lo = CARDS.phoenix_blessing.stats.power[0];
    assert.equal(blessingFace(CARDS.phoenix_blessing), `On death: ${lo}% team shield`);
    assert.match(attachmentText(CARDS.phoenix_blessing), /shields all allies for 20 to/);
    assert.ok(blessingFace(CARDS.bubble_blessing).includes(`${CARDS.bubble_blessing.stats.power[0]}% shield`));
});

test('B11 the player level track: levels 21-50, odd an Advanced Materials Pack (B24), even an Advanced Pack, every fifth more', async () => {
    const { T } = await import('../js/data/tuning.js');
    const tr = T.player.track;
    assert.deepEqual(Object.keys(tr).map(Number), Array.from({ length: 30 }, (_, i) => 21 + i));
    assert.deepEqual(tr[21].packs, { materials_advanced: 1 });
    assert.deepEqual(tr[22].packs, { advanced: 1 });
    assert.deepEqual(tr[25].packs, { materials_advanced: 1, mutated_advanced: 1, pack_of_packs: 1 });
    assert.deepEqual(tr[30].packs, { advanced: 1, mutated_advanced: 1, pack_of_packs: 1 });
    assert.deepEqual(tr[35].packs, { materials_advanced: 1, mutated_advanced: 1, pack_of_packs: 1, epic: 1 });
    assert.deepEqual(tr[49].packs, { materials_advanced: 1 });
    assert.ok(Object.values(tr).every((r) => !r.packs.materials), 'no plain Materials Pack on the track any more');
    assert.deepEqual(tr[50].packs, { advanced: 1, mutated_advanced: 1, pack_of_packs: 1, epic: 1 });
    for (const r of Object.values(tr)) for (const p of Object.keys(r.packs)) assert.ok(T.packs[p], p);
});

test('B11 the track is paid once a level: on the move that reaches it, and all at once to a save already past it', async () => {
    const { newSave, validate } = await import('../js/game/save.js');
    const { applyOp } = await import('../js/game/ops.js');
    const { playerXpFor, gainPlayerXp } = await import('../js/game/player.js');
    const NOW = 1_800_000_000_000;
    const op = (s) => applyOp(s, { type: 'readLetters' }, { now: NOW, dateKey: '2027-01-15' });
    const packs = (s) => ({ ...s.packs });
    // a save at level 20: nothing yet
    let s = newSave(5, NOW);
    s.player.xp = playerXpFor(20);
    let r = op(s);
    assert.equal(r.result.track, undefined);
    assert.deepEqual(packs(r.save), packs(s));
    // XP to level 22 within one move (the Farm's): 21 and 22 paid, then never again
    s = r.save;
    const before = packs(s);
    s = structuredClone(s);
    gainPlayerXp(s, playerXpFor(22) - s.player.xp);
    r = op(s);
    assert.deepEqual(r.result.track.map((x) => x.level), [21, 22]);
    assert.equal(r.save.packs.materials_advanced, (before.materials_advanced || 0) + 1);
    assert.equal(r.save.packs.advanced, (before.advanced || 0) + 1);
    assert.equal(r.save.player.paid, 22);
    const again = op(r.save);
    assert.equal(again.result.track, undefined, 'not paid twice');
    assert.deepEqual(again.save.packs, r.save.packs);
    assert.equal(validate(JSON.parse(JSON.stringify(r.save))).player.paid, 22, 'kept on load');
    // a save from before the track, already at level 40 (no `paid`): levels 21-40 all paid at its next move, once
    const old = newSave(6, NOW);
    old.player = { xp: playerXpFor(40) };
    const o = op(validate(JSON.parse(JSON.stringify(old))));
    assert.deepEqual(o.result.track.map((x) => x.level), Array.from({ length: 20 }, (_, i) => 21 + i));
    assert.equal(o.save.packs.materials_advanced || 0, (old.packs.materials_advanced || 0) + 10);
    assert.equal(o.save.packs.advanced || 0, (old.packs.advanced || 0) + 10);
    assert.equal(o.save.packs.mutated_advanced || 0, (old.packs.mutated_advanced || 0) + 4);
    assert.equal(o.save.packs.pack_of_packs || 0, (old.packs.pack_of_packs || 0) + 4);
    assert.equal(o.save.packs.epic || 0, (old.packs.epic || 0) + 2);
    assert.equal(op(o.save).result.track, undefined);
});

test('B11 the level sheet lists the track, the Daily Hunt steps and the Galaxy cape at 30', async () => {
    const { levelGifts, trackUpText } = await import('../js/ui/screens/level.js');
    const g = Object.fromEntries(levelGifts().map((x) => [x.level, x]));
    assert.equal(g[10].daily, 'beginner');
    assert.equal(g[20].daily, 'advanced');
    assert.equal(g[30].daily, 'epic');
    assert.deepEqual(g[30].clothes, ['galaxy']);
    assert.ok(g[21] && g[50]);
    assert.equal(trackUpText(21, 22), 'Level 22 reward: +1 Advanced Pack');
    assert.equal(trackUpText(5, 20), null);
});

test('B12 Geode Golem, nerfed a little: health 170 -> 162, Stone Body takes 15% less (was 20%)', async () => {
    const { passiveFace } = await import('../js/game/describe.js');
    const g = CARDS.geode_golem;
    assert.deepEqual(g.base, { damage: 30, health: 162 });
    assert.deepEqual(g.passive.mods, [{ mod: 'takePct', pct: -15 }]);
    assert.equal(g.passive.triggers[0].effects[0].turns, 2, 'the taunt stays');
    assert.match(passiveFace(g.passive), /15/);
});

test('B13 Fury and Hunter\'s Stew, 5 points less each: Fury +20% damage, the Stew +15%', async () => {
    const { T } = await import('../js/data/tuning.js');
    const { withFury, withDishes } = await import('../js/game/event.js');
    assert.equal(T.items.fury.dmgPct, 20);
    assert.equal(T.items.hunters_stew.dmgPct, 15);
    assert.equal(T.items.hunters_stew.healPct, 2, 'its heal stays');
    const u = { dmg: 100, maxHp: 100, passives: [] };
    assert.equal(withFury(u).dmg, 120);
    assert.equal(withDishes(withFury(u), ['hunters_stew']).dmg, 138);
});

test('B14 the Market fee: 1% of a sale, rounded down, at least 1 coin (B25), in whole numbers as the database reckons it', async () => {
    const { T } = await import('../js/data/tuning.js');
    const { feeOf, afterFee } = await import('../js/game/trade.js');
    assert.equal(T.trade.fee, 0.01);
    // (a price of 1 was put up before prices started at 2: it pays none)
    for (const [price, fee] of [[1, 0], [2, 1], [20, 1], [99, 1], [100, 1], [199, 1], [200, 2], [250, 2], [700, 7], [5700, 57], [50_000, 500], [99_999_999, 999_999]]) {
        assert.equal(feeOf(price), fee, `fee of ${price}`);
        assert.equal(afterFee(price), price - (price > 1 ? Math.max(1, Math.floor(price / 100)) : 0), `${price}: price - floor(price x 1%), 1 at least`);
    }
    // the SQL keeps the same 1 % (tools/supabase/schema.sql market_fee), and its last word on the three functions that
    // owe a seller coins takes it off
    const { readFileSync } = await import('node:fs');
    const sql = readFileSync(new URL('../tools/supabase/schema.sql', import.meta.url), 'utf8');
    const block = sql.slice(sql.indexOf('-- ---------------------------------------------------------------- market fee 1%'));
    assert.ok(block.length < sql.length, 'the fee block is there');
    const pct = Number(/floor\(p_price::numeric \* (\d+) \/ 100\)/.exec(block)?.[1]);
    assert.equal(pct / 100, T.trade.fee, 'market_fee takes T.trade.fee');
    const lastDef = (name) => sql.slice(sql.lastIndexOf(`create or replace function public.${name}(`)).split(/\nend \$\$;/)[0];
    assert.match(lastDef('market_buy'), /v\.price - public\.market_fee\(v\.price\)/);
    assert.match(lastDef('market_sweep'), /v\.bid - public\.market_fee\(v\.bid\)/);
    assert.match(lastDef('market_sweep'), /switches where id = 'market' and off/, 'the switch stays');
    assert.match(lastDef('bazaar_trade'), /got \* \(o\.price - public\.market_fee\(o\.price\)\)/);
});

test('B14 the fee is taken on every path that pays a seller: bought now, an auction won, a sell offer filled, sold at once, a sell order filled at once', async () => {
    const { playerXpFor, unlockLevel } = await import('../js/game/player.js');
    const { uidOf, isStack, heldOf } = await import('../js/game/cards.js');
    const { play } = await import('../server/play.js');
    const { memoryDb, heldCards } = await import('../server/memory-db.js');
    const NOW = 1_800_000_000_000, H = 3600000;
    let value = null;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    const send = (user, ops, now = NOW) => play({ user, verified: true, ops, db, now, seed: () => 7 });
    const give = (user, cards, coins = 0) => {
        const v = structuredClone(value);
        const sv = v.saves[user].data;
        sv.cards ??= heldCards(v, user);
        sv.player.xp = playerXpFor(unlockLevel('market'));
        sv.player.paid = unlockLevel('market');
        sv.coins = coins;
        for (const [id, n] of cards) {
            if (isStack(id)) { sv.stacks[id] = heldOf(sv, id) + 1; continue; }
            const card = { id, n, q: { damage: 50, health: 50 }, xp: 0, at: NOW };
            sv.cards[uidOf(card)] = card;
            v.cards.push({ card: id, n, owner: user });
        }
        value = v;
    };
    for (const u of ['ana', 'ben', 'cat']) await send(u, []);
    give('ana', [['ember_fox', 9001], ['cinder_moth', 9002], ...Array.from({ length: 6 }, (_, i) => ['pebble', 9500 + i])]);
    give('ben', [], 100_000);
    give('cat', Array.from({ length: 4 }, (_, i) => ['pebble', 9600 + i]));
    // bought now at 5,700: ana gets 5,643
    let r = await send('ana', [{ type: 'tradeList', uid: 'ember_fox#9001', price: 5700 }, { type: 'tradeList', uid: 'cinder_moth#9002', price: 300, auction: true, hours: 1 },
        { type: 'bazaarOrder', item: 'pebble', side: 'sell', price: 250, qty: 2 }]);
    const [buyNow, auction] = r.body.results.map((x) => x.result.id);
    await send('ben', [{ type: 'tradeBuy', id: buyNow }, { type: 'tradeBid', id: auction, amount: 700 }, { type: 'bazaarBuy', item: 'pebble', qty: 2, most: 250 }]);
    r = await send('ana', [], NOW + 1000);
    assert.equal(r.body.save.coins, (5700 - 57) + 2 * (250 - 2), 'bought now: 5,700 - 57; two pebbles at 250: 2 x (250 - 2)');
    const at = r.body.save.coins;
    // the auction over at 700: 7 kept
    r = await send('ana', [], NOW + 2 * H);
    assert.equal(r.body.save.coins - at, 700 - 7, 'an auction won');
    // sold at once to a buy order at 101 (1 kept each), and a sell order meeting a buy order at once at 99 (1 kept: the least fee, B25)
    await send('ben', [{ type: 'bazaarOrder', item: 'pebble', side: 'buy', price: 101, qty: 2 }, { type: 'bazaarOrder', item: 'pebble', side: 'buy', price: 99, qty: 1 }], NOW + 2 * H);
    r = await send('cat', [{ type: 'bazaarSell', item: 'pebble', qty: 2, least: 101 }], NOW + 2 * H);
    assert.equal(r.body.results[0].result.coins, 2 * 100, 'sold at once: 2 x (101 - 1)');
    assert.equal(r.body.save.coins, 200);
    r = await send('cat', [{ type: 'bazaarOrder', item: 'pebble', side: 'sell', price: 99, qty: 1 }], NOW + 2 * H);
    assert.equal(r.body.results[0].result.coins, 98, 'a sell order filled at once: 99 less the least fee, 1');
    assert.equal(r.body.save.coins, 200 + 98);
});
