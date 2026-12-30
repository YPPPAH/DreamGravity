// The live outpost's logic, with players joined through a stand-in channel that keeps to the real
// one's ways: presence is one record per player and every change of it goes to everybody; a message
// goes to everybody but its sender.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLobby, publicKey, seatTag, MOMENTS, MAX_PLAYERS, CHAT_MAX, cleanChat, RECORD_KEYS, packWear, readWear } from '../js/ui/lobby.js';

const SIZE = [240, 260];

/** A clock and timers that only move when the test says so. */
function clockwork(start = 1_800_000_000_000) {
    let t = start;
    let seq = 0;
    const due = [];
    return {
        now: () => t,
        later(fn, ms) {
            const job = { at: t + Math.max(0, ms), seq: seq++, fn };
            due.push(job);
            return () => { const i = due.indexOf(job); if (i >= 0) due.splice(i, 1); };
        },
        /** Lets `ms` pass, running whatever falls due, in order. */
        pass(ms) {
            const end = t + ms;
            for (;;) {
                due.sort((a, b) => a.at - b.at || a.seq - b.seq);
                if (!due.length || due[0].at > end) break;
                const job = due.shift();
                t = job.at;
                job.fn();
            }
            t = end;
        },
    };
}

/** The channel. `lag` is how long anything takes to arrive. */
function hub(clock, lag = 0) {
    const clients = new Map();              // handlers -> { key, record }
    const log = [];                         // everything sent: ['track' | event, key, when]
    const deliver = (fn) => (lag ? clock.later(fn, lag) : fn());
    const records = () => {
        const out = {};
        for (const c of clients.values()) if (c.record) (out[c.key] ||= []).push({ presence_ref: 'x', ...c.record });
        return out;
    };
    const sync = () => { for (const h of [...clients.keys()]) deliver(() => { if (clients.has(h)) h.onPresence(records()); }); };
    return {
        log,
        count: (what) => log.filter(([w]) => w === what).length,
        open(handlers) {
            const me = { key: handlers.key, record: null };
            clients.set(handlers, me);
            deliver(() => handlers.onStatus('on'));
            return {
                track(record) { log.push(['track', me.key, clock.now()]); me.record = structuredClone(record); sync(); },
                send(event, payload) {
                    log.push([event, me.key, clock.now()]);
                    const copy = JSON.stringify(payload);
                    for (const h of [...clients.keys()]) if (h !== handlers) deliver(() => { if (clients.has(h)) h.onMessage(event, JSON.parse(copy)); });
                },
                close() { clients.delete(handlers); sync(); },
            };
        },
        /** Sends something no honest player would: it reaches everybody, as if one more player had sent it. */
        forge(event, payload) { for (const h of [...clients.keys()]) h.onMessage(event, structuredClone(payload)); },
        /** Puts raw presence records in front of everybody. */
        forgePresence(extra) { for (const h of [...clients.keys()]) h.onPresence({ ...records(), ...extra }); },
        /** The connection of one player breaks and comes back. */
        blip(lobbyKey) {
            for (const [h, c] of clients) if (c.key === lobbyKey) { c.record = null; h.onStatus('off', 'the connection broke'); sync(); h.onStatus('on'); }
        },
    };
}

function player(clock, net, name, at = [126, 158]) {
    const key = publicKey(`user-${name}`, 'tab-1');
    const seen = { moments: [], changes: 0, sheet: null };
    const profile = { name, look: 'teal' };
    const lobby = createLobby({
        key, me: () => ({ ...profile }), at, size: SIZE, open: (h) => net.open(h), now: clock.now, later: clock.later, sheet: () => seen.sheet,
        onChange: () => { seen.changes++; }, onMoment: (k, what) => seen.moments.push([k, what]),
    });
    return { key, lobby, seen, profile, at: (other) => { const p = lobby.players.find((q) => q.key === (other.key || other)); return p ? [p.x, p.y] : null; } };
}

test('a public key is short, steady, and not the account id', () => {
    const id = '3b0d5c1e-aaaa-bbbb-cccc-1234567890ab';
    const k = publicKey(id, 'tab-1');
    assert.match(k, /^[0-9a-f]{8}$/);
    assert.equal(publicKey(id, 'tab-1'), k);
    assert.notEqual(publicKey('3b0d5c1e-aaaa-bbbb-cccc-1234567890ac', 'tab-1'), k);
    assert.notEqual(publicKey(id, 'tab-2'), k, 'the same account opened twice is two characters');
});

test('players see each other arrive, walk and leave', () => {
    const clock = clockwork();
    const net = hub(clock);
    const ana = player(clock, net, 'Ana');
    const ben = player(clock, net, 'Ben', [80, 87]);
    ana.lobby.join();
    assert.deepEqual(ana.lobby.status, { state: 'on', why: '', others: 0 });
    ben.lobby.join();
    assert.deepEqual(ana.lobby.players.map((p) => [p.name, p.look, p.x, p.y]), [['Ben', 'teal', 80, 87]]);
    assert.deepEqual(ben.at(ana), [126, 158]);
    clock.pass(5000);
    ben.lobby.go(160.4, 150.2, true);
    assert.deepEqual([ana.at(ben), ana.lobby.players[0].run], [[160, 150], true], 'a walk is one message, to whole pixels');
    ben.lobby.go(160.4, 150.2, true);
    assert.equal(net.count('go'), 1, 'standing still says nothing');
    // taps in quick succession: the last one is what the others get, in few messages
    for (let i = 0; i < 10; i++) { ben.lobby.go(100 + i, 200); clock.pass(20); }
    clock.pass(400);
    assert.deepEqual(ana.at(ben), [109, 200]);
    assert.ok(net.count('go') <= 4, `${net.count('go')} messages for ten quick taps`);
    ben.lobby.leave();
    assert.deepEqual([ana.lobby.players, ben.lobby.players, ben.lobby.status.state], [[], [], 'off']);
});

test('a newcomer learns where everybody is from one answer, however many are here', () => {
    for (const lag of [0, 60]) {
        const clock = clockwork();
        const net = hub(clock, lag);
        const old = ['Ana', 'Ben', 'Cho', 'Dee', 'Eli', 'Fay', 'Gus'].map((name, i) => player(clock, net, name, [70 + i * 10, 100]));
        for (const p of old) { p.lobby.join(); clock.pass(200); }
        clock.pass(5000);
        // they have all walked since they arrived, so what presence says of them is old news
        old.forEach((p, i) => { p.lobby.go(100 + i * 12, 200); clock.pass(300); });
        clock.pass(5000);
        const before = net.count('all');
        const zoe = player(clock, net, 'Zoe');
        zoe.lobby.join();
        clock.pass(lag * 2 + 5);
        assert.equal(zoe.lobby.players.length, old.length);
        clock.pass(4000);
        assert.deepEqual(old.map((p) => zoe.at(p)), old.map((_, i) => [100 + i * 12, 200]), `the newcomer has everybody where they are now (lag ${lag})`);
        assert.equal(net.count('all') - before, 1, `one answer, not one per player (lag ${lag})`);
        assert.deepEqual(old[0].at(zoe), [126, 158], 'and those who were here see the newcomer');
    }
});

test('for each player the newest word wins: late or repeated news changes nothing', () => {
    const clock = clockwork();
    const net = hub(clock);
    const ana = player(clock, net, 'Ana');
    const ben = player(clock, net, 'Ben');
    ana.lobby.join(); ben.lobby.join();
    clock.pass(4000);
    ben.lobby.go(90, 90);                   // his move 2
    clock.pass(500);
    ben.lobby.go(100, 200);                 // and 3
    clock.pass(500);
    net.forge('go', { k: ben.key, x: 70, y: 90, n: 2, r: 0 });
    net.forge('all', { who: { [ben.key]: [70, 90, 1] } });
    net.forge('hi', { k: ben.key, x: 70, y: 90, n: 3 });
    clock.pass(3000);
    assert.deepEqual(ana.at(ben), [100, 200]);
    // news about somebody presence has not shown yet is kept for when it does
    const cho = player(clock, net, 'Cho');
    net.forge('go', { k: cho.key, x: 150, y: 220, n: 5, r: 0 });
    assert.equal(ana.at(cho), null);
    cho.lobby.join();
    assert.deepEqual(ana.at(cho), [150, 220]);
});

test('nothing another player sends is taken as it comes', () => {
    const clock = clockwork();
    const net = hub(clock);
    const ana = player(clock, net, 'Ana');
    const ben = player(clock, net, 'Ben');
    ana.lobby.join(); ben.lobby.join();
    clock.pass(4000);
    const junk = [null, 7, 'x', [], {}, { k: 5 }, { k: ben.key }, { k: ben.key, x: 'a', y: 1, n: 9 }, { k: ben.key, x: NaN, y: 1, n: 9 }, { k: ben.key, x: 10, y: Infinity, n: 9 },
        { k: ben.key, x: 10, y: 10, n: 2.5 }, { k: ben.key, x: 10, y: 10, n: 0 }, { k: ben.key, x: 10, y: 10, n: -4 }, { k: ben.key, x: 10, y: 10, n: '9' }, { k: ben.key, x: 10, y: 10, n: 1e12 },
        { k: '<b>', x: 1, y: 1, n: 9 }, { who: 5 }, { who: { [ben.key]: 'x' } }, { who: { [ben.key]: [1] } }, { who: { [ben.key]: [1, 2, 'x'] } }];
    const sent = net.log.length;
    for (const event of ['go', 'hi', 'all', 'did', 'nonsense']) for (const payload of junk) net.forge(event, payload);
    clock.pass(3000);
    assert.deepEqual([ana.at(ben), net.log.length], [[126, 158], sent], 'junk moves nobody, and nobody answers it');
    // presence records: a bad name becomes a plain one, an unknown look the plain one, a record without a place nobody
    const forged = {
        aaaa1111: [{ name: '<img src=x onerror=alert(1)>', look: 'pink', x: 50, y: 60, n: 1 }],
        bbbb2222: [{ name: 'Nowhere' }],
        'cc cc': [{ name: 'Badkey', look: 'teal', x: 1, y: 1, n: 1 }],
        dddd4444: 'not a list',
        eeee5555: [{ name: 'Two', look: 'red', x: 10, y: 10, n: 3 }, { name: 'Two', look: 'red', x: 20, y: 20, n: 4 }],
    };
    net.forgePresence(forged);
    const byKey = () => Object.fromEntries(ana.lobby.players.map((p) => [p.key, p]));
    assert.deepEqual([byKey().aaaa1111.name, byKey().aaaa1111.look], ['Player', 'hood.brown.light.cream.grey.teal']);
    assert.deepEqual([byKey().bbbb2222, byKey()['cc cc'], byKey().dddd4444], [undefined, undefined, undefined]);
    assert.deepEqual([byKey().eeee5555.x, byKey().eeee5555.y], [20, 20], 'of two records for one player the newest counts');
    net.forge('go', { k: 'aaaa1111', x: -500, y: 9999, n: 2, r: 1 });
    assert.deepEqual(ana.at('aaaa1111'), [0, 260], 'a place outside the world becomes its edge');
    // far more players than can be drawn
    const crowd = {};
    for (let i = 0; i < 300; i++) crowd[`f${String(i).padStart(7, '0')}`] = [{ name: `P${i}`, look: 'blue', x: 5, y: 5, n: 1 }];
    net.forgePresence(crowd);
    assert.equal(ana.lobby.players.length, MAX_PLAYERS, 'only so many are kept');
    for (let i = 0; i < 1000; i++) net.forge('go', { k: `e${String(i).padStart(7, '0')}`, x: 5, y: 5, n: 1, r: 0 });
    assert.equal(ana.lobby.players.length, MAX_PLAYERS, 'and news about strangers does not pile up');
});

test('a player\'s own word about where it is stays the last one', () => {
    const clock = clockwork();
    const net = hub(clock);
    const ana = player(clock, net, 'Ana');
    const ben = player(clock, net, 'Ben');
    ana.lobby.join(); ben.lobby.join();
    clock.pass(4000);
    ana.lobby.go(100, 200);
    // somebody pretends Ana walked off, with a count ahead of hers
    net.forge('go', { k: ana.key, x: 60, y: 90, n: 50, r: 0 });
    assert.deepEqual(ben.at(ana), [60, 90]);
    clock.pass(500);
    assert.deepEqual(ben.at(ana), [100, 200], 'she says where she is again, and that is newer');
    net.forge('all', { who: { [ana.key]: [61, 91, 900] } });
    clock.pass(500);
    assert.deepEqual(ben.at(ana), [100, 200]);
    // her own news coming back to her (as it would with an echo) starts nothing
    const sent = net.count('go');
    net.forge('go', { k: ana.key, x: 100, y: 200, n: 901, r: 0 });
    net.forge('go', { k: ana.key, x: 100, y: 200, n: 3, r: 0 });
    clock.pass(2000);
    assert.equal(net.count('go'), sent);
});

test('a name or a cloak changes for everybody, and presence is never written too often', () => {
    const clock = clockwork();
    const net = hub(clock);
    const ana = player(clock, net, 'Ana');
    const ben = player(clock, net, 'Ben');
    ana.lobby.join(); ben.lobby.join();
    clock.pass(4000);
    // a player trying every cloak, twice, in a few seconds
    for (const look of ['red', 'blue', 'green', 'purple', 'gold', 'teal', 'red', 'blue', 'green', 'purple', 'gold']) {
        ben.profile.look = look;
        ben.lobby.refresh();
        clock.pass(700);
    }
    ben.profile.name = 'Benito';
    ben.lobby.refresh();
    // and a connection that keeps breaking meanwhile
    for (let i = 0; i < 6; i++) { net.blip(ben.key); clock.pass(900); }
    clock.pass(60000);
    const him = ana.lobby.players[0];
    assert.deepEqual([him.name, him.look], ['Benito', 'gold'], 'the last choice arrives');
    const times = net.log.filter(([what, key]) => what === 'track' && key === ben.key).map(([, , at]) => at);
    for (const t of times) assert.ok(times.filter((u) => u >= t && u < t + 30000).length <= 4, 'at most four records in any half minute (the server allows five)');
    assert.ok(times.length >= 3, 'and the changes were written');
});

test('a moment shows over a head for the others, and only what is on the list', () => {
    const clock = clockwork();
    const net = hub(clock);
    const ana = player(clock, net, 'Ana');
    const ben = player(clock, net, 'Ben');
    ana.lobby.join(); ben.lobby.join();
    clock.pass(4000);
    assert.deepEqual(MOMENTS, ['pack', 'boss', 'perfect', 'fish', 'treasure', 'shake', 'fight', 'wave', 'heart', 'gem']);
    ben.lobby.say('pack');
    ben.lobby.say('boss');                  // too soon after the first: dropped
    ben.lobby.say('<script>');
    clock.pass(2000);
    ben.lobby.say('perfect');
    clock.pass(2000);
    ben.lobby.say('fish');                  // a catch at the Lake
    clock.pass(2000);
    ben.lobby.say('shake');                 // shaking a tree
    ben.lobby.say('treasure');              // what it gave: told at once, however soon
    assert.deepEqual(ana.seen.moments, [[ben.key, 'pack'], [ben.key, 'perfect'], [ben.key, 'fish'], [ben.key, 'shake'], [ben.key, 'treasure']]);
    net.forge('did', { k: 'zzzz9999', w: 'pack' });
    net.forge('did', { k: ben.key, w: 'explode' });
    assert.equal(ana.seen.moments.length, 5, 'not from somebody who is not here, and nothing off the list');
});

test('a wave and a heart from the player menu, and a gem from the mine: shown to the others, no more often than any moment', () => {
    const clock = clockwork();
    const net = hub(clock);
    const ana = player(clock, net, 'Ana');
    const ben = player(clock, net, 'Ben');
    ana.lobby.join(); ben.lobby.join();
    clock.pass(4000);
    assert.equal(ben.lobby.say('wave'), true, 'told: the menu shows it over his own head too');
    assert.equal(ben.lobby.say('heart'), false, 'too soon after the wave: dropped, and not shown to him either');
    clock.pass(2000);
    assert.equal(ben.lobby.say('heart'), true);
    clock.pass(2000);
    assert.equal(ben.lobby.say('gem'), true);
    for (let i = 0; i < 10; i++) ben.lobby.say('wave');       // pressed again and again right after: all dropped
    assert.deepEqual(ana.seen.moments, [[ben.key, 'wave'], [ben.key, 'heart'], [ben.key, 'gem']]);
});

test('an older opening of the same account left away is no ghost: the others drop it and it leaves', () => {
    const clock = clockwork();
    const net = hub(clock);
    const opening = (name, tab) => {
        const lobby = createLobby({ key: publicKey(`user-${name}`, tab), seat: seatTag(`user-${name}`), seatClock: clock.now, me: () => ({ name, look: 'teal' }), at: [100, 100], size: SIZE,
            open: (h) => net.open(h), now: clock.now, later: clock.later });
        return lobby;
    };
    const ana = player(clock, net, 'Ana');
    ana.lobby.join();
    const phone = opening('Ben', 'phone');
    phone.join();
    clock.pass(5000);
    assert.match(seatTag('user-Ben'), /^[0-9a-f]{8}$/);
    assert.notEqual(seatTag('user-Ben'), publicKey('user-Ben', 'phone'));
    phone.setAway(true);                                     // the phone goes in a pocket: away, and never told
    clock.pass(60000);
    assert.deepEqual(ana.lobby.players.map((p) => [p.name, p.afk]), [['Ben', true]]);
    // the same account opens the game on its computer: the phone's character goes at once, on every screen and on its own
    const pc = opening('Ben', 'pc');
    pc.join();
    assert.deepEqual(ana.lobby.players.map((p) => [p.key, p.afk]), [[pc.key, false]], 'one Ben, the new one');
    assert.deepEqual([phone.status.state, phone.players.length], ['off', 0], 'the old page left the channel');
    assert.deepEqual(pc.players.map((p) => p.key), [ana.key]);
    phone.join();                                            // (asked to join again while nobody is at it: stays out)
    assert.equal(phone.status.state, 'off');
    // somebody at the phone again: it comes back (the server tells it at its next request if the game went on elsewhere)
    phone.setAway(false);
    clock.pass(2000);
    assert.equal(phone.status.state, 'on');
    assert.deepEqual(ana.lobby.players.map((p) => p.key).sort(), [phone.key, pc.key].sort(), 'an older opening someone is at stays');
    // a copied tag can hide no more than a character that is away
    clock.pass(31000);
    net.forgePresence({ zzzzzzzz: [{ name: 'Fake', look: 'teal', x: 1, y: 1, n: 1, o: `${seatTag('user-Ben')}.${(clock.now() + 1e6).toString(36)}` }] });
    assert.deepEqual([pc.status.state, phone.status.state], ['on', 'on'], 'a page that is not away does not leave');
    assert.ok([pc.key, phone.key].every((k) => ana.lobby.players.some((p) => p.key === k)), 'and a player who is not away is not dropped');
    net.forgePresence({ zzzzzzzz: [{ name: 'Fake', look: 'teal', x: 1, y: 1, n: 1, o: 'not a seat' }] });
    assert.ok(pc.players.some((p) => p.name === 'Fake'), 'a bad tag is only ignored');
});

test('a record with everything on keeps to ten keys, the opening\'s mark with it, and the others read all of it', () => {
    const clock = clockwork();
    const written = [];
    const heard = [];
    let readers = [];
    const open = (h) => { readers.push(h); clock.later(() => h.onStatus('on'), 0); return { track(r) { written.push(structuredClone(r)); }, send() {}, close() {} }; };
    const plain = createLobby({ key: 'aaaa1111', seat: seatTag('user-x'), seatClock: () => 1234567, me: () => ({ name: 'X', look: 'teal' }), at: [1, 1], size: SIZE, open, now: clock.now, later: clock.later });
    plain.join(); clock.pass(10);
    assert.equal(written.at(-1).o, `${seatTag('user-x')}.${(1234567).toString(36)}`);
    assert.ok(!('w' in written.at(-1)), 'nothing on: no word for it');
    // a hat, a pet, the Forest's creature, a rod, a treasure's fire, a drink, away, and in a room of its own
    const t = clock.now();
    const all = { pet: 'wolf', hat: 'beanie', rod: 'oak', aura: t + 60000, drink: { id: 'punch', until: t + 90000 }, animal: 'puppy.g.f.coin' };
    const full = createLobby({ key: 'bbbb2222', seat: seatTag('user-y'), seatClock: () => 7654321, me: () => ({ name: 'Y', look: 'teal', ...all }), at: [1, 1], size: SIZE, open, now: clock.now, later: clock.later });
    full.setAway(true); full.setRoom('casinoup', 5, 5);
    full.join(); clock.pass(10);
    const record = written.at(-1);
    assert.ok(Object.keys(record).length <= RECORD_KEYS, `${Object.keys(record).length} keys: ${Object.keys(record)}`);
    assert.deepEqual(Object.keys(record).sort(), ['look', 'n', 'name', 'o', 's', 'v', 'w', 'x', 'y', 'z']);
    // another player reads every one of them back
    readers = [];
    const ana = createLobby({ key: 'cccc3333', me: () => ({ name: 'Ana', look: 'teal' }), at: [1, 1], size: SIZE, open, now: clock.now, later: clock.later, onChange: () => heard.push(1) });
    ana.join(); clock.pass(10);
    ana.setRoom('casinoup', 5, 5);
    readers[0].onPresence({ bbbb2222: [record] });
    const y = ana.players.find((p) => p.key === 'bbbb2222');
    assert.deepEqual({ pet: y.pet, hat: y.hat, rod: y.rod, aura: y.aura, drink: y.drink, animal: y.animal, afk: y.afk },
        { pet: 'wolf', hat: 'beanie', rod: 'oak', aura: t + 60000, drink: { id: 'punch', until: t + 90000 }, animal: 'puppy.g.f.coin', afk: true }, 'and in the casino with Ana');
    // a record from a game of before (a key for each) is still read; a broken word gives nothing, and nothing breaks
    readers[0].onPresence({ dddd4444: [{ name: 'Old', look: 'teal', x: 5, y: 5, n: 1, s: 'casinoup', h: 'tophat', p: 'kitten.b.h', d: 'fizz', du: t + 1000 }],
        eeee5555: [{ name: 'Odd', look: 'teal', x: 5, y: 5, n: 1, s: 'casinoup', w: 'h:nohat,d:punch,a:-5,zz:1,,:::' }] });
    const old = ana.players.find((p) => p.key === 'dddd4444');
    assert.deepEqual([old.hat, old.animal, old.drink], ['tophat', 'kitten.b.h', { id: 'fizz', until: t + 1000 }]);
    const odd = ana.players.find((p) => p.key === 'eeee5555');
    assert.deepEqual([odd.hat, odd.drink, odd.aura, odd.animal], [null, null, 0, null]);
});

test('the word for what a player has on: only what there is, read back as the keys of before', () => {
    const t = 1_800_000_000_000;
    assert.equal(packWear({}, t), '');
    assert.equal(packWear({ hat: 'beanie', aura: t - 1, drink: { id: 'punch', until: t - 1 } }, t), 'h:beanie', 'a fire or a drink that is over: left out');
    const w = packWear({ pet: 'wolf', hat: 'beanie', rod: 'oak', aura: t + 5, drink: { id: 'punch', until: t + 9 }, animal: 'puppy.g.f' }, t);
    assert.deepEqual(readWear(w), { b: 'wolf', h: 'beanie', r: 'oak', a: t + 5, d: 'punch', du: t + 9, p: 'puppy.g.f' });
    assert.deepEqual(readWear(null), {});
});

test('a shaken tree and taken fireflies go for everybody here; anything else in a shake is dropped', () => {
    const clock = clockwork();
    const net = hub(clock);
    const heard = [];
    const ana = createLobby({ key: publicKey('user-Ana', 'tab-1'), me: () => ({ name: 'Ana', look: 'teal' }), at: [1, 1], size: SIZE, open: (h) => net.open(h), now: clock.now, later: clock.later, onShake: (k, g) => heard.push(g) });
    const ben = player(clock, net, 'Ben');
    ana.join(); ben.lobby.join(); clock.pass(10);
    for (const g of ['plaza.tree.2.5', 'plaza.firefly.1.3', 'plaza.lamp.1.3', 'plaza.firefly.x.3']) ben.lobby.shake(g);
    assert.deepEqual(heard, ['plaza.tree.2.5', 'plaza.firefly.1.3']);
});

test('a player who is away shows as AFK to everybody, until they move or come back', () => {
    const clock = clockwork();
    const net = hub(clock);
    const ana = player(clock, net, 'Ana');
    const ben = player(clock, net, 'Ben', [80, 87]);
    ana.lobby.join(); ben.lobby.join();
    clock.pass(4000);
    const benAt = (who) => who.lobby.players.find((p) => p.key === ben.key);
    assert.deepEqual([benAt(ana).afk, ben.lobby.away], [false, false]);
    const tracks = () => net.log.filter(([what, key]) => what === 'track' && key === ben.key).length;
    const before = tracks();
    ben.lobby.setAway(true);
    assert.deepEqual([tracks() - before, benAt(ana).afk, ben.lobby.away], [1, true, true], 'going away is told at once: a page being put away may get no second chance');
    ben.lobby.setAway(true);
    assert.equal(tracks() - before, 1, 'saying it again writes nothing');
    // somebody who arrives now sees it too: it is part of who is here, not a message that was missed
    const cho = player(clock, net, 'Cho');
    cho.lobby.join();
    clock.pass(1000);
    assert.equal(benAt(cho).afk, true);
    // coming back waits a moment, like any other change, and is then told
    ben.lobby.setAway(false);
    assert.equal(benAt(ana).afk, true);
    clock.pass(1100);
    assert.deepEqual([benAt(ana).afk, benAt(cho).afk, tracks() - before], [false, false, 2]);
    // a player who walks is not away, whatever the record says: the walk arrives at once, the record later
    ben.lobby.setAway(true);
    assert.equal(benAt(ana).afk, true);
    const written = tracks();
    ben.lobby.go(100, 200);
    assert.deepEqual([benAt(ana).afk, ana.at(ben), tracks()], [false, [100, 200], written], 'seen walking: awake, with nothing written');
    cho.profile.look = 'red';
    cho.lobby.refresh();                     // somebody else's record changes, so everybody's is read again
    clock.pass(1100);
    assert.equal(benAt(ana).afk, false, 'the old record does not put Ben back to sleep');
    assert.equal(benAt(cho).afk, false);
});

test('away and back in quick succession: few records, and the last word arrives', () => {
    const clock = clockwork();
    const net = hub(clock);
    const ana = player(clock, net, 'Ana');
    const ben = player(clock, net, 'Ben');
    ana.lobby.join(); ben.lobby.join();
    clock.pass(40000);
    // a player flicking between two tabs
    for (let i = 0; i < 12; i++) { ben.lobby.setAway(i % 2 === 0); clock.pass(400); }
    clock.pass(60000);
    assert.equal(ana.lobby.players[0].afk, false, 'the last of the twelve was "back"');
    ben.lobby.setAway(true);
    clock.pass(60000);
    assert.equal(ana.lobby.players[0].afk, true);
    const times = net.log.filter(([what, key]) => what === 'track' && key === ben.key).map(([, , at]) => at);
    for (const t of times) assert.ok(times.filter((u) => u >= t && u < t + 30000).length <= 4, 'at most four records in any half minute (the server allows five)');
    // away before the channel is there: the first record says so
    const cho = player(clock, net, 'Cho');
    cho.lobby.setAway(true);
    cho.lobby.join();
    clock.pass(1000);
    assert.equal(ana.lobby.players.find((p) => p.key === cho.key).afk, true);
    // a connection that breaks and comes back writes the record again, still away
    net.blip(cho.key);
    clock.pass(2000);
    assert.equal(ana.lobby.players.find((p) => p.key === cho.key).afk, true);
});

test('only the number one in a record means away', () => {
    const clock = clockwork();
    const net = hub(clock);
    const ana = player(clock, net, 'Ana');
    ana.lobby.join();
    const record = (z) => [{ name: 'Dee', look: 'red', x: 90, y: 100, n: 3, z }];
    net.forgePresence({ dddd0001: record(1), dddd0002: record(true), dddd0003: record('1'), dddd0004: record(2), dddd0005: record({}), dddd0006: record(undefined) });
    assert.deepEqual(ana.lobby.players.map((p) => [p.key, p.afk]), [['dddd0001', true], ['dddd0002', false], ['dddd0003', false], ['dddd0004', false], ['dddd0005', false], ['dddd0006', false]]);
    assert.ok(ana.lobby.players.every((p) => !('awayAt' in p) && !('z' in p)), 'what the world is handed says only afk or not');
});

test('with no channel, a broken one, or one that gives up, the game just has nobody else in it', () => {
    const clock = clockwork();
    const alone = createLobby({ key: 'aaaa0000', me: () => ({ name: 'Ana', look: 'teal' }), at: [1, 1], size: SIZE, open: () => null, now: clock.now, later: clock.later });
    alone.join();
    alone.go(5, 5); alone.say('pack'); alone.refresh();
    assert.deepEqual([alone.status.state, alone.players], ['off', []]);
    alone.leave();
    // a connection that breaks and comes back: this player says hi again and is told where the others are
    const net = hub(clock);
    const ana = player(clock, net, 'Ana');
    const ben = player(clock, net, 'Ben');
    ana.lobby.join(); ben.lobby.join();
    clock.pass(4000);
    ben.lobby.go(100, 200);
    ana.lobby.go(70, 120);
    net.blip(ana.key);
    assert.equal(ana.lobby.status.state, 'on');
    clock.pass(2000);
    assert.deepEqual([ana.at(ben), ben.at(ana)], [[100, 200], [70, 120]], 'both see each other again, where they are');
    // a link that gives up (the server said no too often): the lobby is off, says why, and can be tried again
    let handlers = null;
    let opened = 0;
    const cho = createLobby({ key: 'cccc0000', me: () => ({ name: 'Cho', look: 'red' }), at: [1, 1], size: SIZE, now: clock.now, later: clock.later,
        open: (h) => { handlers = h; opened++; return { track() {}, send() {}, close() {} }; } });
    cho.join();
    cho.join();
    assert.deepEqual([cho.status.state, opened], ['joining', 1]);
    handlers.onStatus('off', 'no permission');
    assert.equal(cho.status.state, 'joining', 'the link is still trying');
    handlers.onStatus('gone', 'no permission');
    assert.deepEqual(cho.status, { state: 'off', why: 'no permission', others: 0 });
    cho.go(9, 9); cho.say('pack');
    cho.join();
    assert.equal(opened, 2);
    handlers.onStatus('on');
    assert.equal(cho.status.state, 'on');
});

test('players in the Plaza and players in the outpost do not see each other', () => {
    const clock = clockwork();
    const net = hub(clock);
    const [ana, ben, cy] = ['Ana', 'Ben', 'Cy'].map((name) => player(clock, net, name));
    for (const p of [ana, ben, cy]) p.lobby.join();
    assert.equal(ana.lobby.status.others, 2);
    ben.lobby.setRoom('plaza', 116, 218);
    assert.equal(ben.lobby.room, 'plaza');
    assert.deepEqual([ana.lobby.players.map((p) => p.name), ben.lobby.players, cy.lobby.status.others], [['Cy'], [], 1], 'gone for those who stayed, and alone there');
    clock.pass(5000);
    cy.lobby.setRoom('plaza', 120, 176);
    assert.deepEqual([ben.at(cy), cy.at(ben), ana.lobby.players], [[120, 176], [116, 218], []]);
    ben.lobby.go(84, 220);
    clock.pass(500);
    assert.deepEqual(cy.at(ben), [84, 220], 'walking is seen in the Plaza as in the outpost');
    // a moment over a head shows only for those in the same place
    clock.pass(60000);
    ben.lobby.say('pack');
    assert.deepEqual([cy.seen.moments, ana.seen.moments], [[[ben.key, 'pack']], []]);
    // a record that names no place, or a broken one, is somebody in the outpost
    net.forgePresence({ 'old-game-1': [{ name: 'Old', look: 'teal', x: 100, y: 100, n: 1 }], 'odd-game-1': [{ name: 'Odd', look: 'teal', x: 100, y: 100, n: 1, s: '../x' }] });
    assert.deepEqual(ana.lobby.players.map((p) => p.name).sort(), ['Odd', 'Old']);
    assert.ok(!('room' in ana.lobby.players[0]), 'the place is not part of what is drawn');
    clock.pass(5000);
    ben.lobby.setRoom('outpost', 126, 158);
    assert.deepEqual([ana.at(ben), cy.lobby.players], [[126, 158], []]);
});

test('the chat: a line goes to everybody with the name presence gives, cleaned, at most one every moment', () => {
    const clock = clockwork();
    const net = hub(clock);
    const heard = [];
    const make = (name) => createLobby({
        key: publicKey(`user-${name}`, 'tab-1'), me: () => ({ name, look: 'teal' }), at: [126, 158], size: SIZE, open: (h) => net.open(h),
        now: clock.now, later: clock.later, onChat: (from, m) => heard.push([name, from.name, from.here, m]),
    });
    const ana = make('Ana');
    const ben = make('Ben');
    ana.join(); ben.join();
    clock.pass(3000);
    assert.equal(ana.chat('  hi\u0000 <b>there</b>\n  ben '), 'hi <b>there</b> ben', 'one line, no control characters (shown as text, never markup)');
    assert.deepEqual(heard, [['Ben', 'Ana', true, 'hi <b>there</b> ben']]);
    assert.equal(ana.chat('again'), '', 'too soon after the last');
    assert.equal(ana.chat('   '), '');
    clock.pass(2000);
    assert.equal(ana.chat('x'.repeat(500)).length, CHAT_MAX);
    // a forged line: from nobody here, or a name of its own: the name is the one presence gives
    net.forge('chat', { k: 'ffffffff', m: 'hello' });
    net.forge('chat', { k: ben.key, m: 'from ben', name: 'Admin' });
    assert.deepEqual(heard.filter(([to]) => to === 'Ana').map(([, from, , m]) => [from, m]), [['Ben', 'from ben']]);
    assert.equal(cleanChat(42), '');
    assert.equal(cleanChat('a b'), 'a b');
    // (no right-to-left override nor zero-width letters: a line of them alone is no line)
    assert.equal(cleanChat('\u202egnirts\u200b'), 'gnirts');
    assert.equal(cleanChat('\u200b\u200d\u2060 '), '');
    assert.equal(cleanChat('a\u0085b\u2029c'), 'a b c');
});

test('a chat line not sent (the link is down, not told yet) is not said', () => {
    const clock = clockwork();
    const net = hub(clock);
    let down = false;
    const ana = createLobby({
        key: publicKey('user-Ana', 'tab-1'), me: () => ({ name: 'Ana', look: 'teal' }), at: [126, 158], size: SIZE,
        open: (h) => { const link = net.open(h); return { ...link, send: (e, p) => (down ? false : link.send(e, p)) }; },
        now: clock.now, later: clock.later,
    });
    ana.join();
    clock.pass(3000);
    down = true;
    assert.equal(ana.chat('hello'), '', 'the page shows its offline note instead');
    down = false;
    assert.equal(ana.chat('hello'), 'hello', 'and it can be said at once when the link is back (no wait counted for the lost one)');
});

test('a profile is asked of the player it is about, and their answer is checked before it is drawn', async () => {
    const clock = clockwork();
    const net = hub(clock);
    const ana = player(clock, net, 'Ana');
    const ben = player(clock, net, 'Ben');
    ana.lobby.join(); ben.lobby.join();
    clock.pass(4000);
    ben.seen.sheet = { v: 1, name: 'Ben', look: 'red', lv: 12, st: 30, since: 0, b: ['cave-boss', 'bogus'], col: {}, s: { fish: 4 }, sq: [], tr: [] };
    const got = await ana.lobby.profile(ben.key);
    assert.deepEqual([got.name, got.look, got.lv, got.st, got.b, got.s.fish], ['Ben', 'red', 12, 30, ['cave-boss'], 4]);
    assert.equal(net.count('pr'), 1, 'only Ben answered');
    // asked again at once: Ben's game answers once a second at most, so the second ask waits its time out
    const again = ana.lobby.profile(ben.key);
    clock.pass(4100);
    assert.equal(await again, null);
    // an answer nobody asked for, or from someone else, is not taken
    clock.pass(2000);
    const third = ana.lobby.profile(ben.key);
    net.forge('pr', { k: 'zzzz9999', t: ana.key, p: { v: 1, name: 'Mallory' } });
    assert.equal((await third).name, 'Ben');
    // a player who is not here cannot be asked
    assert.equal(await ana.lobby.profile('abcd1234'), null);
});

test('a player changing places fast is seen in the place they went to, though presence waits', () => {
    const clock = clockwork();
    const net = hub(clock);
    const [ana, ben, cat] = ['Ana', 'Ben', 'Cat'].map((name) => player(clock, net, name));
    for (const p of [ana, ben, cat]) p.lobby.join();
    clock.pass(31000);
    cat.lobby.setRoom('casinoup', 100, 100);
    clock.pass(31000);
    // five changes of place in a few seconds: more than presence may be written in half a minute
    for (const [room, x, y] of [['plaza', 116, 218], ['casino', 120, 200], ['casinoup', 110, 190], ['casino', 120, 200], ['outpost', 90, 90]]) {
        ben.lobby.setRoom(room, x, y);
        clock.pass(300);
    }
    const where = (who) => who.lobby.everyone.find((p) => p.key === ben.key)?.room;
    assert.deepEqual([ana.at(ben), cat.at(ben), where(ana), where(cat)], [[90, 90], null, 'outpost', 'outpost']);
    // an old record of Ben's shown again (anybody's presence changing sends all of them) does not take him back
    net.forgePresence({});
    assert.deepEqual([ana.at(ben), cat.at(ben), where(ana)], [[90, 90], null, 'outpost']);
    ben.lobby.go(100, 100);
    clock.pass(500);
    assert.deepEqual([ana.at(ben), cat.at(ben)], [[100, 100], null], 'his walk is seen where he is, not where he was');
    clock.pass(40000);
    assert.deepEqual([where(ana), where(cat)], ['outpost', 'outpost']);
});

test('a chat line a little late on the way is still heard; a flood is not', () => {
    const clock = clockwork();
    const net = hub(clock);
    const heard = [];
    const make = (name) => createLobby({
        key: publicKey(`user-${name}`, 'tab-1'), me: () => ({ name, look: 'teal' }), at: [126, 158], size: SIZE, open: (h) => net.open(h),
        now: clock.now, later: clock.later, onChat: (from, m) => heard.push([name, m]),
    });
    const ana = make('Ana');
    const ben = make('Ben');
    ana.join(); ben.join();
    clock.pass(3000);
    // said 1.6 s apart, the first 200 ms on the way and the second 50 ms: they arrive 1.45 s apart
    const k = publicKey('user-Ana', 'tab-1');
    net.forge('chat', { k, m: 'hello' });
    clock.pass(1450);
    net.forge('chat', { k, m: 'there' });
    clock.pass(100);
    net.forge('chat', { k, m: 'flood' });
    assert.deepEqual(heard.filter(([to]) => to === 'Ben').map(([, m]) => m), ['hello', 'there']);
});

test('a trade\'s message goes to the one player it is for, from a player here; a flood or an outsize one is dropped', () => {
    const clock = clockwork();
    const net = hub(clock);
    const got = { ana: [], ben: [], cho: [] };
    const make = (name) => {
        const key = publicKey(`user-${name}`, 'tab-1');
        const lobby = createLobby({ key, me: () => ({ name, look: 'teal' }), at: [126, 158], size: SIZE, open: (h) => net.open(h), now: clock.now, later: clock.later,
            onTrade: (from, m) => got[name.toLowerCase()].push([from, m]) });
        return { key, lobby };
    };
    const ana = make('Ana'), ben = make('Ben'), cho = make('Cho');
    for (const p of [ana, ben, cho]) p.lobby.join();
    clock.pass(4000);
    assert.equal(ana.lobby.trade(ben.key, { i: 'abcd.1', w: 'ask', h: 'xyz' }), true);
    assert.deepEqual(got.ben, [[ana.key, { i: 'abcd.1', w: 'ask', h: 'xyz' }]], 'to him, without the keys');
    assert.deepEqual(got.cho, [], 'not to the others, though the channel carries it to all');
    // from somebody not here, or for somebody else: nothing
    net.forge('tr', { k: 'zzzz9999', t: ben.key, i: 'abcd.1', w: 'off' });
    assert.equal(got.ben.length, 1);
    assert.equal(ana.lobby.trade(ben.key, { i: 'abcd.1', w: 'set', c: 'x'.repeat(9000) }), false, 'too big to send');
    // a flood from one player: the first ones only
    for (let i = 0; i < 60; i++) net.forge('tr', { k: cho.key, t: ben.key, i: 'cccc.1', w: 'rdy', r: null });
    assert.equal(got.ben.filter(([k]) => k === cho.key).length, 40);
    clock.pass(11000);
    net.forge('tr', { k: cho.key, t: ben.key, i: 'cccc.1', w: 'rdy', r: null });
    assert.equal(got.ben.filter(([k]) => k === cho.key).length, 41, 'heard again after a while');
});

test('a walk says how fast it goes (the Swift Boots worn), so the others\' figure keeps up; an odd pace is not taken', () => {
    const clock = clockwork();
    const net = hub(clock);
    const ana = player(clock, net, 'Ana');
    const ben = player(clock, net, 'Ben', [80, 87]);
    ana.lobby.join();
    ben.lobby.join();
    clock.pass(5000);
    const seen = () => ana.lobby.players.find((p) => p.key === ben.key);
    assert.equal(seen().pace, 1, 'as anyone till said');
    ben.lobby.go(160, 150, false, 1.25);
    assert.deepEqual([ana.at(ben), seen().pace], [[160, 150], 1.25]);
    clock.pass(1000);
    ben.lobby.go(170, 150);
    clock.pass(1000);
    assert.deepEqual([ana.at(ben), seen().pace], [[170, 150], 1], 'the boots taken off: as anyone again');
    ben.lobby.go(180, 150, true, 1.25);
    clock.pass(1000);
    assert.deepEqual([seen().pace, seen().run], [1.25, true]);
    // forged (no honest walk says so): faster than any boots, slower than anyone, or not a number: as anyone
    net.forgePresence({ aaaa1111: [{ name: 'Zed', look: 'teal', x: 50, y: 60, n: 1 }] });
    const zed = () => ana.lobby.players.find((p) => p.key === 'aaaa1111');
    let n = 1;
    net.forge('go', { k: 'aaaa1111', x: 60, y: 60, n: ++n, f: 1.5 });
    assert.equal(zed().pace, 1.5);
    for (const f of [3, 0.5, -1, '1.25', null, Infinity]) {
        net.forge('go', { k: 'aaaa1111', x: 60 + n, y: 60, n: ++n, f });
        assert.equal(zed().pace, 1, String(f));
    }
});
