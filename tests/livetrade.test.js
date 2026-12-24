// Trading live with another player (js/game/livetrade.js): the trade's state, played through on two pages that pass
// their messages to each other (in order, as the lobby's channel does, or held back to make them cross), and then the
// exchange made of the post box's offer through the real server code: nothing given that the windows did not show,
// nothing lost or given twice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { uidOf, isStack, heldOf } from '../js/game/cards.js';
import { friendHandle, heartsOf } from '../js/game/trade.js';
import { tradeStep, senderOf, offerMove, shelfHas, offerIs, cleanOffer, cleanCard, slimCard, markOf, isReady, pressed, bothReady, canChange, versions } from '../js/game/livetrade.js';
import { play } from '../server/play.js';
import { memoryDb, heldCards } from '../server/memory-db.js';

const NOW = 1_800_000_000_000;
const fox = { id: 'ember_fox', n: 9001, q: { damage: 61, health: 40 }, xp: 120, at: NOW };
const moth = { id: 'cinder_moth', n: 9002, q: { damage: 10, health: 90 }, xp: 0, at: NOW };
const sal = { id: 'fire_salamander', n: 9003, q: { damage: 70, health: 70 }, xp: 5, at: NOW };

/** Two pages, each with its trade; what one sends waits in a line till `deliver` passes it on. */
function pages() {
    const p = {
        ana: { key: 'aaaa1111', h: 'anahandle', st: null, told: [], box: [] },
        ben: { key: 'bbbb2222', h: 'benhandle', st: null, told: [], box: [] },
    };
    const other = (who) => (who === 'ana' ? 'ben' : 'ana');
    let t = NOW;
    const run = (who, ev) => {
        const me = p[who];
        const r = tradeStep(me.st, { now: t, ...ev });
        me.st = r.st;
        if (r.tell) me.told.push(r.tell);
        for (const m of r.send) {
            const to = Object.values(p).find((x) => x.key === m.t);
            const { t: _t, ...rest } = m;
            to?.box.push({ from: me.key, m: structuredClone(rest) });
        }
        return r;
    };
    return {
        p,
        at: () => t,
        pass: (ms) => { t += ms; },
        do: (who, ev) => run(who, ev),
        /** Hands on what waits for `who` (all of it, or the first n). */
        deliver(who, n = Infinity) {
            const me = p[who];
            const take = me.box.splice(0, n);
            for (const { from, m } of take) run(who, { heard: m, from, name: from === p.ana.key ? 'Ana' : 'Ben', can: me.can ?? null, me: me.key, h: me.h });
        },
        /** Everything waiting, both ways, till nothing is left. */
        settle() { for (let i = 0; i < 20 && (p.ana.box.length || p.ben.box.length); i++) { this.deliver('ana'); this.deliver('ben'); } },
        ask(from = 'ana') { return run(from, { do: 'ask', id: `${p[from].key}.x${t.toString(36)}`, key: p[other(from)].key, name: other(from) === 'ana' ? 'Ana' : 'Ben', h: p[from].h }); },
        /** Ana asks, Ben accepts: both windows open. */
        open() { this.ask(); this.deliver('ben'); run('ben', { do: 'answer', yes: true, h: p.ben.h }); this.deliver('ana'); },
    };
}

test('asked, accepted: both have the window, each knowing the other\'s handle to send an offer to', () => {
    const x = pages();
    x.ask();
    assert.equal(x.p.ana.st.phase, 'asking');
    x.deliver('ben');
    assert.equal(x.p.ben.st.phase, 'asked');
    assert.equal(x.p.ben.st.them.name, 'Ana');
    assert.deepEqual(x.p.ben.told, ['ask']);
    x.do('ben', { do: 'answer', yes: true, h: x.p.ben.h });
    x.deliver('ana');
    assert.equal(x.p.ana.st.phase, 'open');
    assert.equal(x.p.ben.st.phase, 'open');
    assert.equal(x.p.ana.st.them.to, 'benhandle');
    assert.equal(x.p.ben.st.them.to, 'anahandle');
    assert.equal(x.p.ana.st.id, x.p.ben.st.id);
    assert.ok(x.p.ana.st.asker && !x.p.ben.st.asker);
});

test('declined, not answered in time, busy, or not open to them: the asker is told, and nothing stays open', () => {
    let x = pages();
    x.ask();
    x.deliver('ben');
    x.do('ben', { do: 'answer', yes: false });
    x.deliver('ana');
    assert.equal(x.p.ana.st.phase, 'over');
    assert.equal(x.p.ana.told.at(-1), 'no');
    assert.equal(x.p.ben.st.phase, 'over');

    // not answered: the prompt goes a little before the asker stops waiting; a yes at the very last moment is told off
    x = pages();
    x.ask();
    x.deliver('ben');
    x.pass(T.swap.live.askMs - T.swap.live.askEdgeMs - 1);
    x.do('ben', { do: 'tick' });
    assert.equal(x.p.ben.st.phase, 'asked', 'still asked');
    x.pass(1);
    x.do('ben', { do: 'tick' });
    assert.equal(x.p.ben.st.phase, 'over', 'the prompt has gone');
    x.deliver('ana');
    assert.equal(x.p.ana.told.at(-1), 'late', 'the asker hears it was not answered');
    assert.equal(x.p.ana.st.phase, 'over');

    x = pages();
    x.ask();
    x.pass(T.swap.live.askMs);
    x.do('ana', { do: 'tick' });
    assert.equal(x.p.ana.told.at(-1), 'late');
    // ben's yes, come too late: ana's page says it is off, and his window shuts again
    x.deliver('ben');
    x.do('ben', { do: 'answer', yes: true, h: x.p.ben.h });
    assert.equal(x.p.ben.st.phase, 'over', 'the off came first: nothing to answer');

    // a third player asks one who is trading: told busy, the trade goes on
    x = pages();
    x.open();
    const r = tradeStep(x.p.ben.st, { heard: { i: 'cccc3333.zz', w: 'ask', h: 'chohandle' }, from: 'cccc3333', now: NOW, me: x.p.ben.key, h: x.p.ben.h });
    assert.equal(r.st.phase, 'open');
    assert.deepEqual(r.send, [{ t: 'cccc3333', i: 'cccc3333.zz', w: 'no', y: 'busy' }]);

    // one who cannot trade (their level, no email, switched off): answered by itself, no prompt
    x = pages();
    x.p.ben.can = 'level';
    x.ask();
    x.deliver('ben');
    assert.equal(x.p.ben.st, null);
    x.deliver('ana');
    assert.equal(x.p.ana.told.at(-1), 'level');
});

test('asked each other at once: one trade, both windows open', () => {
    const x = pages();
    x.ask('ana');
    x.ask('ben');
    x.settle();
    assert.equal(x.p.ana.st.phase, 'open');
    assert.equal(x.p.ben.st.phase, 'open');
    assert.equal(x.p.ana.st.id, x.p.ben.st.id, 'the lower key\'s ask stood');
    assert.notEqual(x.p.ana.st.asker, x.p.ben.st.asker);
});

test('what one lays down shows on the other\'s window as it is; Ready, and any change un-readies both, however messages cross', () => {
    const x = pages();
    x.open();
    x.do('ana', { do: 'offer', cards: [fox], stacks: { pebble: 3 } });
    x.deliver('ben');
    assert.deepEqual(x.p.ben.st.theirs.cards.map(uidOf), ['ember_fox#9001']);
    assert.equal(markOf(x.p.ben.st.theirs.cards[0]), markOf(fox), 'the card as good as it is');
    assert.deepEqual(x.p.ben.st.theirs.stacks, { pebble: 3 });
    x.do('ben', { do: 'offer', cards: [sal], stacks: {} });
    x.deliver('ana');
    // both ready
    x.do('ana', { do: 'ready', on: true });
    x.do('ben', { do: 'ready', on: true });
    x.settle();
    assert.ok(bothReady(x.p.ana.st) && bothReady(x.p.ben.st));
    // ana adds a moth; ben, not seeing it yet, presses Trade on the offers as they were
    x.do('ana', { do: 'offer', cards: [fox, moth], stacks: { pebble: 3 } });
    assert.ok(!isReady(x.p.ana.st, 'me') && !isReady(x.p.ana.st, 'them'), 'un-ready on her screen at once');
    x.do('ben', { do: 'trade' });
    x.settle();
    for (const who of ['ana', 'ben']) {
        const st = x.p[who].st;
        assert.equal(st.phase, 'open', `${who}: no exchange on offers one of them never saw`);
        assert.ok(!isReady(st, 'me') && !isReady(st, 'them') && !pressed(st, 'them') && !pressed(st, 'me'), `${who}: nobody ready`);
        assert.deepEqual(versions(st), versions(x.p.ana.st));
    }
    assert.deepEqual(x.p.ben.st.theirs.cards.map(uidOf), ['ember_fox#9001', 'cinder_moth#9002']);
    // ready again, Trade from both: both pages start the exchange, on the same offers
    x.do('ana', { do: 'ready', on: true });
    x.do('ben', { do: 'ready', on: true });
    x.settle();
    x.do('ana', { do: 'trade' });
    assert.ok(!canChange(x.p.ana.st), 'Trade pressed: her offer is held');
    x.do('ana', { do: 'offer', cards: [], stacks: {} });
    assert.equal(x.p.ana.st.mine.cards.length, 2, 'no change once Trade is pressed');
    x.do('ben', { do: 'trade' });
    x.settle();
    assert.equal(x.p.ana.st.phase, 'swap');
    assert.equal(x.p.ben.st.phase, 'swap');
    assert.equal(senderOf(x.p.ana.st), 'me', 'the asker sends');
    assert.equal(senderOf(x.p.ben.st), 'them');
    assert.deepEqual(offerMove(x.p.ana.st), { type: 'swapOffer', to: 'benhandle', give: { cards: ['ember_fox#9001', 'cinder_moth#9002'], stacks: { pebble: 3 } }, ask: { cards: ['fire_salamander#9003'], stacks: {} } });
});

test('ready on nothing, or Trade before both are ready, does nothing; a gift from the one asked is sent by them', () => {
    const x = pages();
    x.open();
    x.do('ana', { do: 'ready', on: true });
    assert.equal(x.p.ana.st.ready.me, null, 'nothing on the table');
    x.do('ben', { do: 'offer', cards: [sal], stacks: { pebble: 1 } });
    x.settle();
    x.do('ana', { do: 'trade' });
    assert.equal(x.p.ana.st.go.me, null, 'not ready');
    x.do('ana', { do: 'ready', on: true });
    x.do('ben', { do: 'ready', on: true });
    x.settle();
    x.do('ana', { do: 'trade' });
    x.do('ben', { do: 'trade' });
    x.settle();
    assert.equal(senderOf(x.p.ana.st), 'them', 'ana gives nothing: ben makes the offer, a gift');
    assert.equal(senderOf(x.p.ben.st), 'me');
    assert.deepEqual(offerMove(x.p.ben.st), { type: 'swapOffer', to: 'anahandle', give: { cards: ['fire_salamander#9003'], stacks: { pebble: 1 } }, ask: { cards: [], stacks: {} } });
});

test('the exchange: sent, then ended by the taker; left, gone or too long, it ends for both', () => {
    const x = pages();
    const ready = () => {
        x.open();
        x.do('ana', { do: 'offer', cards: [fox], stacks: {} });
        x.settle();
        x.do('ana', { do: 'ready', on: true });
        x.do('ben', { do: 'ready', on: true });
        x.settle();
        x.do('ana', { do: 'trade' });
        x.do('ben', { do: 'trade' });
        x.settle();
    };
    ready();
    x.do('ana', { do: 'sent', offer: 41 });
    x.deliver('ben');
    assert.equal(x.p.ben.st.offer, 41);
    assert.equal(x.p.ben.told.at(-1), 'sent');
    x.do('ben', { do: 'end', ok: true });
    x.deliver('ana');
    assert.deepEqual([x.p.ana.st.phase, x.p.ana.st.end.ok, x.p.ana.told.at(-1)], ['over', true, 'done']);
    // not as shown: the taker says so, and the sender's page knows to take its offer back (its id kept)
    ready();
    x.do('ana', { do: 'sent', offer: 42 });
    x.deliver('ben');
    x.do('ben', { do: 'end', ok: false, y: 'diff' });
    x.deliver('ana');
    assert.deepEqual([x.p.ana.st.end.ok, x.p.ana.st.offer, x.p.ana.told.at(-1)], [false, 42, 'diff']);
    // a sent message from the taker's side, or a second one, is not believed
    ready();
    const fake = tradeStep(x.p.ana.st, { heard: { i: x.p.ana.st.id, w: 'sent', o: 99 }, from: x.p.ben.key, now: x.at() });
    assert.equal(fake.st.offer, null, 'ana is the sender: an offer "sent" by ben is nothing');
    // left in the middle: the other is told
    x.do('ben', { do: 'leave' });
    x.deliver('ana');
    assert.deepEqual([x.p.ana.st.phase, x.p.ana.told.at(-1)], ['over', 'cancelled']);
    // the other gone from the place: ended, with nothing to send
    ready();
    const r = x.do('ana', { do: 'gone' });
    assert.deepEqual([r.st.phase, r.send, r.tell], ['over', [], 'gone']);
    x.do('ben', { do: 'leave' });            // (his page, meanwhile, left too: its word to her finds no trade)
    x.deliver('ana');
    assert.equal(x.p.ana.told.at(-1), 'gone', 'over already: nothing more told');
    // too long: given up (and told)
    ready();
    x.do('ana', { do: 'sent', offer: 43 });
    x.pass(T.swap.live.swapMs);
    x.do('ana', { do: 'tick' });
    assert.deepEqual([x.p.ana.st.phase, x.p.ana.st.offer, x.p.ana.told.at(-1)], ['over', 43, 'timeout']);
    x.deliver('ben');
    assert.equal(x.p.ben.st.phase, 'over');
});

test('nothing another page sends is taken as it comes', () => {
    const x = pages();
    x.open();
    const st = x.p.ben.st;
    const from = x.p.ana.key;
    const set = (c, s, v = 1) => tradeStep(st, { heard: { i: st.id, w: 'set', v, c, s }, from, now: NOW }).st.theirs;
    assert.equal(set([{ ...fox }], {}).cards.length, 1);
    assert.equal(set([{ ...fox, id: 'nope' }], {}).v, 0, 'an unknown card: the whole message dropped');
    assert.equal(set([{ id: 'pebble', n: 1, q: {}, xp: 0 }], {}).v, 0, 'a material is laid down as a count, not a card');
    assert.equal(set([{ ...fox, q: { damage: 500, health: 2 } }], {}).v, 0, 'rolls out of range');
    assert.equal(set([fox, fox], {}).v, 0, 'one card twice');
    assert.equal(set(Array.from({ length: T.swap.cards + 1 }, (_, i) => ({ ...fox, n: i + 1 })), {}).v, 0, 'too many cards');
    assert.equal(set([], { ember_fox: 1 }).v, 0, 'a numbered card as a count');
    assert.equal(set([], { pebble: T.swap.stackMost + 1 }).v, 0, 'too many of one kind');
    assert.equal(set([], { pebble: 2, __proto__: 1 }).stacks.pebble, 2);
    assert.equal(set([fox], {}, 0).v, 0, 'version 0 is no change');
    // another trade's, or another player's, messages do nothing
    assert.equal(tradeStep(st, { heard: { i: 'zzzz.1', w: 'set', v: 1, c: [fox], s: {} }, from, now: NOW }).st.theirs.v, 0);
    assert.equal(tradeStep(st, { heard: { i: st.id, w: 'set', v: 1, c: [fox], s: {} }, from: 'cccc3333', now: NOW }).st.theirs.v, 0);
    assert.equal(tradeStep(st, { heard: { i: st.id, w: 'off' }, from: 'cccc3333', now: NOW }).st.phase, 'open');
    assert.equal(tradeStep(st, { heard: null, from, now: NOW }).st, st);
    // a card's extras: only what is its own
    const c = cleanCard({ id: 'ember_fox', n: 5, q: { damage: 1, health: 2, evil: 9 }, xp: 3.7, m: 'gold', u: 4, st: 2, by: 'x', lock: true, html: '<b>' });
    assert.deepEqual(c, { id: 'ember_fox', n: 5, q: { damage: 1, health: 2 }, xp: 3, at: 0, m: 'gold', st: 2 });
    assert.equal(cleanCard({ ...fox, m: 'plaid' }), null);
    assert.deepEqual(slimCard({ ...fox, lock: true, cx: 5 }), { id: 'ember_fox', n: 9001, q: { damage: 61, health: 40 }, xp: 120 });
    assert.equal(cleanOffer('x', {}), null);
});

test('the checks: what the other showed is what the server says they hold, and the offer kept is the one shown', () => {
    const x = pages();
    x.open();
    x.do('ana', { do: 'offer', cards: [fox], stacks: { pebble: 3 } });
    x.do('ben', { do: 'offer', cards: [sal], stacks: { pebble: 1 } });
    x.settle();
    // the sender (ana) looks at ben's things as the server has them
    const theirs = x.p.ana.st.theirs;
    assert.equal(shelfHas({ cards: [sal, moth], stacks: { pebble: 4 } }, theirs), null);
    assert.equal(shelfHas({ cards: [{ ...sal, q: { damage: 7, health: 70 } }], stacks: { pebble: 4 } }, theirs), 'diff', 'worse rolls than shown');
    assert.equal(shelfHas({ cards: [{ ...sal, xp: 0 }], stacks: { pebble: 4 } }, theirs), 'diff', 'a lower level than shown');
    assert.equal(shelfHas({ cards: [], stacks: { pebble: 4 } }, theirs), 'diff', 'not held (or in a team, away, locked)');
    assert.equal(shelfHas({ cards: [sal], stacks: {} }, theirs), 'diff', 'fewer than shown');
    // the taker (ben) and the offer the server keeps
    const st = { ...x.p.ben.st, offer: 7 };
    const offer = { id: 7, give: { cards: [fox], stacks: { pebble: 3 } }, ask: { cards: [sal], stacks: { pebble: 1 } } };
    assert.ok(offerIs(offer, st));
    assert.ok(!offerIs({ ...offer, id: 8 }, st), 'another offer');
    assert.ok(!offerIs(null, st));
    assert.ok(!offerIs({ ...offer, give: { cards: [{ ...fox, q: { damage: 1, health: 1 } }], stacks: { pebble: 3 } } }, st), 'a worse card than shown');
    assert.ok(!offerIs({ ...offer, give: { cards: [fox, moth], stacks: { pebble: 3 } } }, st), 'more than shown is not what was agreed either');
    assert.ok(!offerIs({ ...offer, give: { cards: [fox], stacks: { pebble: 2 } } }, st), 'fewer pebbles');
    assert.ok(!offerIs({ ...offer, ask: { cards: [sal, moth], stacks: { pebble: 1 } } }, st), 'asks for more of his');
    assert.ok(!offerIs({ ...offer, ask: { cards: [sal], stacks: { pebble: 2 } } }, st), 'asks for more pebbles');
    assert.ok(offerIs({ ...offer, ask: { cards: [{ ...sal, xp: 999 }], stacks: { pebble: 1 } } }, st), 'his own card goes as it is (his to know)');
});

// ---- the exchange through the real server, as the two pages make it
function world() {
    let value = null;
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    const send = (user, ops, now = NOW) => play({ user, verified: true, ops, db, now, seed: () => 7 });
    const one = async (user, op, now = NOW) => (await send(user, [op], now)).body.results[0];
    const give = (user, cards) => {
        const v = structuredClone(value);
        const sv = v.saves[user].data;
        sv.cards ??= heldCards(v, user);
        sv.player.xp = playerXpFor(unlockLevel('swap'));
        for (const c of cards) {
            if (typeof c === 'string') { const [id, n] = c.split(':'); sv.stacks[id] = heldOf(sv, id) + Number(n); continue; }
            sv.cards[uidOf(c)] = structuredClone(c);
            v.cards.push({ card: c.id, n: c.n, owner: user });
        }
        v.seen = { ...(v.seen || {}), [user]: NOW };
        value = v;
    };
    const save = (user) => ({ ...value.saves[user].data, cards: heldCards(value, user) });
    return { send, one, give, save, get: () => value };
}
/** Every card and fish anywhere: in both saves, held in an offer, or owed and not given. */
function census(w) {
    const v = w.get();
    const out = {};
    const add = (id, n = 1) => { out[id] = (out[id] || 0) + n; };
    for (const u of ['ana', 'ben']) {
        const s = w.save(u);
        for (const c of Object.values(s.cards)) add(uidOf(c));
        for (const [id, n] of Object.entries(s.stacks)) add(id, n);
    }
    for (const o of v.swaps || []) if ((o.state === 'open' && o.live) || o.state === 'accepted') {
        for (const c of o.give.cards) add(uidOf(c));
        for (const [id, n] of Object.entries(o.give.stacks)) add(id, n);
    }
    for (const r of v.owed || []) if (r.state === 'open') for (const c of r.cards || []) add(isStack(c.id) ? c.id : uidOf(c), isStack(c.id) ? c.count || 1 : 1);
    return Object.fromEntries(Object.entries(out).filter(([, n]) => n > 0).sort());
}
async function traders() {
    const w = world();
    for (const u of ['ana', 'ben']) await w.send(u, []);
    w.give('ana', [fox, moth, 'pebble:5']);
    w.give('ben', [sal, 'pebble:2']);
    const x = pages();
    x.p.ana.h = friendHandle('ana');
    x.p.ben.h = friendHandle('ben');
    return { w, x };
}
/** Both lay down, Ready, Trade: the pages are in the exchange. */
function agree(x, ana, ben) {
    x.open();
    if (ana) x.do('ana', { do: 'offer', ...ana });
    if (ben) x.do('ben', { do: 'offer', ...ben });
    x.settle();
    for (const who of ['ana', 'ben']) x.do(who, { do: 'ready', on: true });
    x.settle();
    for (const who of ['ana', 'ben']) x.do(who, { do: 'trade' });
    x.settle();
    assert.equal(x.p.ana.st.phase, 'swap');
}
/** The sender's part, as js/ui/livetrade.js makes it: the other's things checked with the server, the offer made. */
async function sendOffer(w, x, who) {
    const st = x.p[who].st;
    const user = who;
    if (st.theirs.cards.length || Object.keys(st.theirs.stacks).length) {
        const look = (await w.one(user, { type: 'swapLook', to: st.them.to })).result;
        if (shelfHas(look.theirs, st.theirs)) return { why: 'diff' };
    }
    const r = await w.one(user, offerMove(st));
    if (!r.result) return { why: r.error };
    x.do(who, { do: 'sent', offer: r.result.id });
    return { id: r.result.id };
}
/** The taker's part: the offer looked at, taken only if it is the one shown. */
async function takeOffer(w, x, who) {
    x.deliver(who);
    const st = x.p[who].st;
    const o = (await w.one(who, { type: 'swapLook' })).result.in.find((y) => y.id === st.offer);
    if (!offerIs(o, st)) { x.do(who, { do: 'end', ok: false, y: 'diff' }); return null; }
    const r = await w.one(who, { type: 'swapAccept', id: st.offer });
    x.do(who, { do: 'end', ok: !!r.result });
    return r;
}

test('through the server: a trade both agreed on is made at once, the asker\'s side coming with their next request', async () => {
    const { w, x } = await traders();
    const before = census(w);
    agree(x, { cards: [fox], stacks: { pebble: 2 } }, { cards: [w.save('ben').cards[uidOf(sal)]], stacks: { pebble: 2 } });
    const sent = await sendOffer(w, x, 'ana');
    assert.ok(sent.id, sent.why);
    assert.ok(!w.save('ana').cards[uidOf(fox)], 'laid down: out of her save, held by the server');
    const r = await takeOffer(w, x, 'ben');
    assert.ok(r?.result, r?.error);
    assert.equal(r.result.heart, false);
    assert.ok(w.save('ben').cards[uidOf(fox)]);
    assert.ok(!w.save('ben').cards[uidOf(sal)]);
    assert.equal(w.save('ben').stacks.pebble, 2);
    x.deliver('ana');
    assert.equal(x.p.ana.told.at(-1), 'done');
    const back = await w.send('ana', [], NOW + 1000);
    assert.ok(back.body.save.cards[uidOf(sal)], 'his salamander is hers');
    assert.equal(back.body.save.stacks.pebble, 5);
    assert.deepEqual(census(w), before, 'nothing made, nothing lost');
});

test('through the server: one side empty is a gift (made by the one who gives), with the day\'s heart for both', async () => {
    const { w, x } = await traders();
    const before = census(w);
    agree(x, null, { cards: [w.save('ben').cards[uidOf(sal)]], stacks: {} });
    assert.equal(senderOf(x.p.ben.st), 'me');
    const sent = await sendOffer(w, x, 'ben');
    assert.ok(sent.id, sent.why);
    const r = await takeOffer(w, x, 'ana');
    assert.equal(r.result.heart, true);
    assert.equal(heartsOf(w.save('ana')), 1);
    const back = await w.send('ben', [], NOW + 1000);
    assert.equal(heartsOf(back.body.save), 1);
    assert.deepEqual(census(w), before);
});

test('through the server: a window that showed better cards than are held stops it before anything moves', async () => {
    const { w, x } = await traders();
    const before = census(w);
    // ben's page shows his salamander with better rolls than it has
    agree(x, { cards: [fox], stacks: {} }, { cards: [{ ...sal, q: { damage: 99, health: 99 } }], stacks: {} });
    assert.deepEqual(await sendOffer(w, x, 'ana'), { why: 'diff' });
    assert.ok(w.save('ana').cards[uidOf(fox)], 'nothing left her save');
    assert.deepEqual(census(w), before);
});

test('through the server: an offer not as the taker\'s window showed is not taken; taken back, its things come back at once', async () => {
    const { w, x } = await traders();
    const before = census(w);
    agree(x, { cards: [fox], stacks: {} }, { cards: [w.save('ben').cards[uidOf(sal)]], stacks: {} });
    // ana's page (a changed one) sends more of ben's than was agreed: he also holds 2 pebbles
    const st = x.p.ana.st;
    const r = await w.one('ana', { ...offerMove(st), ask: { cards: [uidOf(sal)], stacks: { pebble: 2 } } });
    x.do('ana', { do: 'sent', offer: r.result.id });
    assert.equal(await takeOffer(w, x, 'ben'), null, 'not taken');
    assert.equal(w.save('ben').stacks.pebble, 2);
    x.deliver('ana');
    assert.deepEqual([x.p.ana.st.end.ok, x.p.ana.told.at(-1)], [false, 'diff']);
    const back = await w.one('ana', { type: 'swapCancel', id: x.p.ana.st.offer });
    assert.ok(back.result, back.error);
    assert.ok(w.save('ana').cards[uidOf(fox)], 'her fox is back');
    assert.deepEqual(census(w), before);
});

test('through the server: the sender takes it back while the taker accepts: one of the two wins, never both', async () => {
    const { w, x } = await traders();
    const before = census(w);
    agree(x, { cards: [fox], stacks: {} }, null);
    const sent = await sendOffer(w, x, 'ana');
    // ben's page takes it first; ana's taking back then is refused (it went through)
    const r = await takeOffer(w, x, 'ben');
    assert.ok(r.result);
    const back = await w.one('ana', { type: 'swapCancel', id: sent.id });
    assert.match(back.error, /answered/);
    assert.ok(w.save('ben').cards[uidOf(fox)]);
    assert.deepEqual(census(w), before);
    // the other way round: taken back first, the accept is refused
    const y = await traders();
    agree(y.x, { cards: [moth], stacks: {} }, null);
    const s2 = await sendOffer(y.w, y.x, 'ana');
    assert.ok((await y.w.one('ana', { type: 'swapCancel', id: s2.id })).result);
    y.x.deliver('ben');
    const late = await y.w.one('ben', { type: 'swapAccept', id: s2.id });
    assert.match(late.error, /gone|answered/);
    assert.ok(y.w.save('ana').cards[uidOf(moth)], 'back with her');
    assert.ok(!y.w.save('ben').cards[uidOf(moth)]);
});
