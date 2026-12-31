// What players do with each other, for the owner's stats page (rule 15, the owner's pick of 2026-12-31): it goes from
// player to player only (js/ui/lobby.js), so each page counts it (js/ui/social.js) and sends the counts with its next
// request that plays (js/ui/store.js); the server takes no more than could have been done since the player's last request
// (js/game/social.js) and counts them by the day (server/record.js social.), shown under Players (admin/parts.js, part 72).
import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanSocial, MOST, EVERY, SOCIAL } from '../js/game/social.js';
import { socialCount, socialMet, socialTake, socialBack, socialPlayed, socialReset, socialWaiting } from '../js/ui/social.js';
import { createLobby, publicKey, seatTag } from '../js/ui/lobby.js';
import { createStore } from '../js/ui/store.js';
import { newSave } from '../js/game/save.js';
import { play, forgetSwitches, forgetBuilt } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';
import { statsOf } from '../server/memory-stats.js';
import { adminLook } from '../server/admin.js';
import { CATS } from '../admin/parts.js';
import * as N from '../admin/numbers.js';

const T0 = Date.UTC(2027, 0, 4, 12);
const kept = new Map();
globalThis.localStorage ??= { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };

test('the server takes only whole numbers of the kinds there are, each no more than could be done since the last request, nor than MOST', () => {
    assert.deepEqual(SOCIAL, ['chat', 'wave', 'heart', 'snow', 'hit', 'met']);
    assert.deepEqual(cleanSocial(null), {});
    assert.deepEqual(cleanSocial([3]), {});
    assert.deepEqual(cleanSocial('chat'), {});
    // a page cannot send a million: what is more than its most a request is cut to it
    assert.deepEqual(cleanSocial({ chat: 1e6, wave: 2, heart: 0, snow: -4, hit: 1.5, met: '3', text: 'hello', name: 9 }), { chat: MOST.chat, wave: 2 });
    // and no more than the time since allows: a chat line every 1.5 s, a snowball a second, four hits a second
    assert.deepEqual(cleanSocial({ chat: 50, snow: 50, met: 50, hit: 50 }, 3000), { chat: 2, snow: 3, met: 3, hit: 12 });
    assert.deepEqual(cleanSocial({ chat: 50 }, 1000), {}, 'too soon after the last request: none');
    assert.deepEqual(cleanSocial({ chat: 50 }, -5000), {}, 'a clock gone back: none');
    assert.deepEqual(cleanSocial({ wave: 5 }, NaN), { wave: 5 });
    // however many requests a page sends, a day holds at most a day's worth of each: far under a million
    for (const k of SOCIAL) assert.ok(86400000 / EVERY[k] <= 345600, k);
});

test('the page counts, sends no more than the server takes (the rest waits), gives back what did not go, and meets a player once a day', () => {
    socialReset();
    kept.clear();
    socialCount('chat'); socialCount('chat'); socialCount('wave'); socialCount('nonsense'); socialCount('heart', -2);
    assert.deepEqual(socialWaiting(), { chat: 2, wave: 1 });
    assert.deepEqual(socialTake(T0), { chat: 2, wave: 1 }, 'none played yet: all of it');
    socialPlayed(T0);
    assert.equal(socialTake(T0 + 100), null, 'nothing waits');
    // a burst: no more than the server takes this soon after it played the last (as its clock says, give or take 2 s), the
    // rest waits for the next
    for (let i = 0; i < 9; i++) socialCount('snow');
    assert.equal(socialTake(T0 + 2500), null);
    assert.deepEqual(socialTake(T0 + 5000), { snow: 3 });
    assert.deepEqual(socialWaiting(), { snow: 6 });
    socialPlayed(T0 + 5000);
    assert.deepEqual(socialTake(T0 + 35000), { snow: 6 });
    // a request that did not go through: given back, sent with the next
    socialBack({ chat: 3 });
    assert.deepEqual(socialTake(T0 + 36000), { chat: 3 });
    // met: once a day each, kept in the browser (a reload meets nobody again), a new day anew
    assert.equal(socialMet('abc12345', '2027-01-04'), true);
    assert.equal(socialMet('abc12345', '2027-01-04'), false);
    assert.equal(socialMet('def67890', '2027-01-04'), true);
    socialReset();
    assert.equal(socialMet('abc12345', '2027-01-04'), false, 'read back from the browser');
    assert.equal(socialMet('abc12345', '2027-01-05'), true, 'the next day');
    assert.equal(socialMet('', '2027-01-05'), false);
    assert.deepEqual(socialTake(T0 + 90000), { met: 1 }, 'the one met the next day (what was counted before went with the reset)');
    assert.ok(!kept.get('dreamgravity.met').includes('hello'), 'no words, only tags');
    socialReset();
});

/** Two players in a stand-in channel (as tests/lobby.test.js's, cut down): everything goes to the others at once. */
function channel() {
    const clients = new Map();
    const records = () => Object.fromEntries([...clients.values()].filter((c) => c.record).map((c) => [c.key, [{ presence_ref: 'x', ...c.record }]]));
    return {
        open(h) {
            const me = { key: h.key, record: null };
            clients.set(h, me);
            h.onStatus('on');
            return {
                track(r) { me.record = structuredClone(r); for (const x of [...clients.keys()]) x.onPresence(records()); },
                send(event, payload) { for (const x of [...clients.keys()]) if (x !== h) x.onMessage(event, structuredClone(payload)); },
                close() { clients.delete(h); },
            };
        },
    };
}

test('the live channel counts what this player does with the others: chat, waves and hearts, snowballs thrown and taken, players met', () => {
    let t = T0;
    const net = channel();
    const made = (name) => {
        const got = { count: [], met: [] };
        const lobby = createLobby({ key: publicKey(`user-${name}`, 'tab'), seat: seatTag(`user-${name}`), seatClock: () => t, me: () => ({ name, look: 'teal' }), at: [100, 100], size: [240, 260],
            open: (h) => net.open(h), now: () => t, later: () => () => {}, count: (k) => got.count.push(k), met: (id, day) => got.met.push([id, day]) });
        return { lobby, got };
    };
    const ana = made('Ana'), ben = made('Ben');
    ana.lobby.join();
    ben.lobby.join();
    const day = new Date(T0).toISOString().slice(0, 10);
    // met: by their account's tag, on the server's day (the page counts each once a day: js/ui/social.js)
    assert.ok(ana.got.met.some(([id, d]) => id === seatTag('user-Ben') && d === day));
    assert.ok(ben.got.met.some(([id]) => id === seatTag('user-Ana')));
    assert.ok(!ana.lobby.players[0].tag, 'the tag is not handed out with the players');
    assert.equal(ana.lobby.chat('hello there'), 'hello there');
    t += 2000;
    assert.equal(ana.lobby.chat('again'), 'again');
    assert.equal(ana.lobby.chat('too soon'), '', 'not said: not counted');
    assert.ok(ana.lobby.say('wave'));
    t += 2000;
    assert.ok(ana.lobby.say('pack'), 'a pack opened is no greeting');
    t += 2000;
    assert.ok(ana.lobby.say('heart'));
    assert.ok(ana.lobby.snow(ben.lobby.key));
    assert.deepEqual(ana.got.count, ['chat', 'chat', 'wave', 'heart', 'snow']);
    assert.deepEqual(ben.got.count, ['hit'], 'the snowball landed on Ben, as his page saw it');
    // in another place: nobody met there; away: nobody met
    ana.got.met.length = 0;
    ben.lobby.setRoom('plaza', 10, 10);
    ana.lobby.refresh();
    assert.deepEqual(ana.got.met, []);
    ana.lobby.setRoom('plaza', 12, 12);
    assert.ok(ana.got.met.length > 0, 'together again in the Plaza');
    ana.got.met.length = 0;
    ana.lobby.setAway(true);
    ana.lobby.setRoom('outpost', 1, 1);
    ana.lobby.setRoom('plaza', 1, 1);
    assert.deepEqual(ana.got.met, [], 'away from the game: meets nobody');
});

test('the page\'s store sends the counts with a request that plays, never with looks alone, and keeps them when it fails', async () => {
    socialReset();
    const calls = [];
    const backend = { user: () => ({ id: 'me' }), play: (ops, base, social) => new Promise((answer, fail) => calls.push({ ops, social, answer, fail })) };
    const st = createStore(newSave(1, Date.now()), backend);
    socialCount('chat');
    const look = st.look([{ type: 'giftLook' }]);
    await new Promise((r) => setTimeout(r, 5));
    assert.ok(!calls[0].social, 'a look: nothing sent');
    calls[0].answer({ v: newSave(1, 0).v, results: [{ result: {} }], now: Date.now() });
    await look;
    const sync = st.sync();
    await new Promise((r) => setTimeout(r, 5));
    assert.deepEqual(calls[1].social, { chat: 1 });
    calls[1].fail(new Error('The server could not be reached.'));
    await sync.catch(() => {});
    assert.deepEqual(socialWaiting(), { chat: 1 }, 'given back');
    // sent again with the next; once answered, what is sent next is counted from the server's time of that answer
    const again = st.sync();
    await new Promise((r) => setTimeout(r, 5));
    assert.deepEqual(calls[2].social, { chat: 1 });
    calls[2].answer({ save: newSave(1, Date.now()), results: [], now: Date.now() });
    await again;
    socialCount('wave');
    st.sync();
    await new Promise((r) => setTimeout(r, 5));
    assert.equal(calls[3].social, null, 'just after: waits');
    assert.deepEqual(socialWaiting(), { wave: 1 });
    socialReset();
});

test('the server counts them by the day, for everybody and for the player, no more than the time since allows; looks alone count nothing', async () => {
    forgetSwitches();
    forgetBuilt();
    let value = { owners: ['boss'] };
    const db = memoryDb({ get: () => value, set: (v) => { value = structuredClone(v); } });
    let seeds = 10;
    const send = (ops, now, social) => play({ user: 'ana', verified: true, ops, db, now, seed: () => seeds++, social });
    await send([], T0, null);
    const day = new Date(T0).toISOString().slice(0, 10);
    await send([], T0 + 30000, { chat: 4, wave: 1, heart: 2, snow: 3, hit: 2, met: 2, text: 'not kept' });
    assert.equal(value.saves.ana.data.social, undefined, 'never part of a save');
    const all = value.stats.days[day], me = value.stats.users[day].ana;
    assert.deepEqual(Object.entries(all).filter(([k]) => k.startsWith('social.')), [['social.chat', 4], ['social.wave', 1], ['social.heart', 2], ['social.snow', 3], ['social.hit', 2], ['social.met', 2]]);
    assert.equal(me['social.chat'], 4);
    assert.ok(!JSON.stringify(value.stats).includes('not kept'), 'no word of it');
    // a million from a page: cut to what 4.5 seconds allow; again at once: none
    await send([], T0 + 34500, { chat: 1e6, snow: 1e6 });
    await send([], T0 + 34600, { chat: 1e6, snow: 1e6 });
    assert.deepEqual([value.stats.days[day]['social.chat'], value.stats.days[day]['social.snow']], [4 + 3, 3 + 4]);
    // looks alone: nothing counted (and nothing to count with: the save is not read)
    await send([{ type: 'giftLook' }], T0 + 60000, { chat: 9 });
    assert.equal(value.stats.days[day]['social.chat'], 7);
    // the stats page: by the day, and the part under Players
    const raw = statsOf(value, 7, T0 + 60000, new Set());
    assert.deepEqual(raw.social, [[day, { 'social.chat': 7, 'social.wave': 1, 'social.heart': 2, 'social.snow': 7, 'social.hit': 2, 'social.met': 2 }]]);
    const b = (await adminLook({ user: 'boss', verified: true, days: 7, now: T0 + 60000, db })).body;
    const part = CATS.find((c) => c[0] === 'players')[4].find((p) => p[0] === 'Players together');
    assert.equal(part[4], 72);
    const html = part[2]({ b, p: N.people(b), ui: {}, fair: {} });
    assert.match(html, /<span>Chat lines<\/span><b>7<\/b><small>7 a day · 1 player<\/small>/);
    assert.match(html, /<span>Snowballs thrown<\/span><b>7<\/b><small>2 hit somebody<\/small>/);
    assert.match(html, /<span>Friends met<\/span><b>2<\/b><small>1 player met somebody<\/small>/);
    assert.ok(!/undefined|NaN/.test(html));
    // nothing counted yet: says so
    const none = part[2]({ b: { ...b, social: [] }, p: N.people(b), ui: {}, fair: {} });
    assert.match(none, /nothing counted yet/);
});
