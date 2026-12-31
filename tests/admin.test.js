// The owner's stats page: who may read it (server/admin.js) and what it works out (admin/numbers.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { adminLook, SPANS } from '../server/admin.js';
import { memoryDb } from '../server/memory-db.js';
import { world } from '../tools/stats-sample.js';
import * as N from '../admin/numbers.js';
import { fairJobs, fairRun, fairAdd, fairRead, FAIR_TIERS } from '../admin/fair.js';
import { esc, grid, plot } from '../admin/view.js';
import { CATS, GROUPS, playerBox, cardBox } from '../admin/parts.js';
import { PLACE, TABLE } from '../server/record.js';
import { RULES } from '../admin/rules.js';
import { T } from '../js/data/tuning.js';
import { readRules, rulesFile, ROOT } from '../tools/admin-rules.mjs';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const NOW = Date.parse('2026-12-12T15:30:00Z');
const sample = world(NOW);
const owner = sample.owners[0];
const readOnly = (value) => memoryDb({ get: () => value, set: () => assert.fail('the stats page must not write') });
const look = async (days, value = sample) => JSON.parse(JSON.stringify((await adminLook({ user: owner, verified: true, days, now: NOW, db: readOnly(value) })).body));
const ctx = (b, ui = {}) => ({ b, p: N.people(b), ui: { days: b.days, mode: 'hand', even: true, kind: 'creature', flow: 'cards', ftier: 'off', ...ui }, fair: { total: {}, done: 0, all: 1 } });

test('only the owner gets an answer, and nobody\'s account id, email or seed is in it', async () => {
    const db = readOnly(sample);
    const ask = (over) => adminLook({ user: owner, verified: true, days: 7, now: NOW, db, ...over });
    assert.equal((await ask({})).status, 200);
    const other = Object.keys(sample.saves).find((u) => u !== owner);
    assert.deepEqual(await ask({ user: other }), { status: 403, body: { error: 'This page is only for the game\'s owner.' } });
    assert.equal((await ask({ verified: false })).status, 403, 'a guest never is the owner');
    for (const days of [undefined, null, 8, '7', -1, { a: 1 }]) assert.equal((await ask({ days })).status, 400, `days: ${JSON.stringify(days)}`);
    const none = { ...sample, owners: [] };
    assert.equal((await adminLook({ user: owner, verified: true, days: 7, now: NOW, db: readOnly(none) })).status, 403, 'before an owner is named nobody is');
    for (const days of SPANS) {
        const text = JSON.stringify((await ask({ days })).body);
        for (const id of Object.keys(sample.saves)) assert.ok(!text.includes(id), 'an account id went out');
        assert.ok(!/"seed"|@/.test(text));
    }
});

test('every part draws: a full month, the first day, and a game nobody has played yet', async () => {
    const empty = { ...readOnly, owners: [owner] };
    const worlds = { month: sample, 'first day': world(NOW, { spanDays: 0 }), 'before the counting': { ...sample, stats: undefined, cards: sample.cards.map(({ at, ...c }) => c) }, empty };
    for (const [name, value] of Object.entries(worlds)) for (const days of SPANS) {
        const b = await look(days, value);
        for (const mode of ['hand', 'farm', 'forest', 'all']) for (const even of [true, false]) for (const [kind, flow] of [['creature', 'cards'], ['equipment', 'stacks'], ['blessing', 'cards']]) {
            const c = ctx(b, { mode, even, kind, flow });
            for (const cat of CATS) for (const [title, , draw] of cat[4]) {
                const html = draw(c);
                assert.ok(html && !/undefined|NaN|\[object|Infinity/.test(html), `${title} (${name}, ${days} days, ${mode}): ${/.{60}(undefined|NaN|\[object|Infinity).{40}/.exec(html)?.[0]}`);
            }
        }
        const c = ctx(b);
        c.p.forEach((_, i) => assert.ok(!/undefined|NaN/.test(playerBox(c, i))));
        for (const id of ['ember_fox', 'frost_spear', 'mend_blessing']) assert.ok(!/undefined|NaN/.test(cardBox(c, id)));
    }
    assert.equal(CATS.flatMap((c) => c[4]).length, 72, 'every part: with Drop chances, the next update, Switches, Town buildings, the Mountains (and its pickaxes, and the swings by hardness), the trades, the rules, the townsfolk and their trades, each feature\'s own (rule 15), the loading screens, players together');
});

test('every part has a number of its own, kept when parts are added: no two share one', () => {
    const parts = CATS.flatMap((c) => c[4]), no = parts.map((p) => p[4]);
    assert.ok(no.every((n) => Number.isInteger(n) && n > 0), 'each part names its own number');
    assert.equal(new Set(no).size, parts.length, 'no number twice');
    assert.equal(new Set(parts.map((p) => p[0])).size, parts.length, 'no title twice (the page finds a part by it)');
    // numbers the owner already knows stay where they were (0.48.20 moved the eight that were shared, to 47-54)
    const of = Object.fromEntries(parts.map((p) => [p[0], p[4]]));
    assert.deepEqual([of['Every casino table'], of['Every card there is'], of['New poll'], of.Messages, of['Drop chances'], of['Town buildings'], of['The mine, day by day'], of['Last trades']], [30, 31, 32, 34, 35, 37, 29, 46]);
    assert.deepEqual([of['What was dug'], of['Cart: what it pays'], of['Server speed']], [47, 53, 54]);
    assert.deepEqual([...no].sort((a, b) => a - b), parts.map((_, i) => i + 1), 'one to the last, none skipped');
});

test('every heading sits in one category, and no category is empty', () => {
    const ids = GROUPS.flatMap((g) => g[3]);
    assert.deepEqual([...ids].sort(), CATS.map((c) => c[0]).sort(), 'each heading once, and only headings');
    assert.ok(GROUPS.every((g) => g[3].length > 0));
    assert.equal(new Set(GROUPS.map((g) => g[0])).size, GROUPS.length);
});

test('a bag\'s worth is split by where it comes from: its kinds add up to it, and its three dearest cards', async () => {
    const b = await look(7);
    const withBag = b.players.filter((p) => p.worth + p.stackWorth > 0);
    assert.ok(withBag.length > 0);
    for (const p of b.players) {
        const kinds = Object.values(p.worthBy).reduce((a, v) => a + v, 0);
        assert.equal(kinds, p.worth + p.stackWorth, `${p.name}: the kinds add up to the bag`);
        assert.ok(p.dearest.length <= 3 && p.dearest.every((d, i) => !i || p.dearest[i - 1][2] >= d[2]), 'the dearest first');
    }
    const c = ctx(b), i = b.players.indexOf(withBag[0]);
    assert.match(playerBox(c, i), /where it comes from/);
});

test('a chart keeps to the days that were counted, and an average leaves today out', () => {
    const days = N.daysBetween('2026-12-01', '2026-12-12');
    const s = N.series([['2026-12-10', 5], ['2026-12-12', 1]], 1, '2026-12-09', '2026-12-12');
    assert.deepEqual(s, { '2026-12-09': 0, '2026-12-10': 5, '2026-12-11': 0, '2026-12-12': 1 });
    assert.deepEqual(N.series([], 1, null, '2026-12-12'), {}, 'nothing counted yet');
    const w = N.weekly({ '2026-12-10': 10, '2026-12-11': 20, '2026-12-12': 1 }, '2026-12-12');
    assert.deepEqual(w, { '2026-12-10': 10, '2026-12-11': 15, '2026-12-12': 15 });
    assert.deepEqual(N.weekly({ '2026-12-12': 4 }, '2026-12-12'), { '2026-12-12': 4 });
    assert.match(plot(days, [{ name: 'x', color: 'red', values: s }]), /Today so far/);
});

test('a name cannot carry HTML into the page', () => {
    assert.equal(esc('<img src=x onerror="a">\''), '&#60;img src=x onerror=&#34;a&#34;&#62;&#39;');
    const c = { b: { now: NOW, today: '2026-12-12', days: 7 }, p: [{ ...N.people({ players: [{ name: '<b>x</b>', counters: {}, index: {}, squad: [] }], today: '2026-12-12' })[0] }] };
    const everyone = CATS.find((x) => x[0] === 'players')[4].find((p) => p[0] === 'Every player')[2](c);
    assert.ok(!everyone.includes('<b>x</b>') && everyone.includes('&#60;b&#62;x'));
});

test('a card is judged against the players\' own average, from even fights alone', () => {
    const row = (mode, id, n, w, en, ew, ex) => [mode, id, n, w, en, ew, ex, n, n * 100, n * 300, 0, 0, n];
    const b = { held: [['ember_fox', 9, 5]], players: [{ name: 'Ana', squad: [{ c: 'ember_fox__gold#3', e: null, b: null }] }], sums: { 'fights.hand': 400, 'even.hand': 200, 'fights.farm': 1000 }, today: '2026-12-12',
        // both win 10 in 100 more than the game playing for them would: the average; the fox 5 more than that, the toad 5 fewer
        fights: [row('hand', 'ember_fox', 200, 180, 100, 65, 50), row('hand', 'lava_toad', 200, 150, 100, 55, 50), row('farm', 'ember_fox', 1000, 990, 0, 0, 0)] };
    const of = (o) => Object.fromEntries(N.power(b, { kind: 'creature', mode: 'hand', even: true, ...o }).map((c) => [c.id, c]));
    const even = of({});
    assert.equal(even.ember_fox.vs, 5);
    assert.equal(even.lava_toad.vs, -5);
    assert.deepEqual([even.ember_fox.n, even.ember_fox.won, even.ember_fox.pick, even.ember_fox.off, even.ember_fox.few], [100, 65, 50, 10, false]);
    assert.deepEqual([even.ember_fox.own, even.ember_fox.use], [5, 1], 'a golden fox is a fox');
    assert.equal(Math.round(even.ember_fox.share), 33);
    const all = of({ even: false });
    assert.deepEqual([all.ember_fox.n, all.ember_fox.won, all.ember_fox.vs], [200, 90, 5], 'every fight counts as a fight, only the even ones judge');
    const farm = of({ mode: 'farm' });
    assert.deepEqual([farm.ember_fox.n, farm.ember_fox.won, farm.ember_fox.vs], [1000, 99, null]);
    assert.deepEqual(N.looks(Object.values(even)).strong, [], '5 points off after 100 fights may be luck');
});

test('what looks unusual: far over a player\'s usual day, and not a busy ordinary one', () => {
    const b = { now: NOW, today: '2026-12-12', sold: [], daily: [['2026-12-11', 0, 0, 0, 0, 0, 2], ['2026-11-01', 0, 0, 0, 0, 0, 9]],
        odd: [['opened', '2026-12-11', 0, 214, 20], ['opened', '2026-12-11', 1, 90, 60], ['max.coins', '2026-12-10', 2, 90000, null], ['refused', '2026-12-12', 3, 8, 0]] };
    assert.deepEqual(N.unusual(b).map((u) => [u.kind, u.who]), [['packs', 0], ['errors', null], ['coins', 2]]);
});

test('every place the server counts has a name on the page', () => {
    // (the Deep: a Cave fight begun in its mode, server/record.js)
    assert.deepEqual([...new Set([...Object.values(PLACE), 'deep'])].sort(), Object.keys(N.PLACES).sort());
});

test('each feature\'s own part draws what server/record.js counts for it (rule 15)', () => {
    const sums = {
        'giant.swing': 40, 'giant.dmg': 52000, 'giant.fell': 1, 'giant.together': 9, 'giant.boulder': 3, 'giant.build': 5, 'giant.paid': 6, 'giant.short': 2, 'giant.escaped': 1, 'giant.relic.giant_tooth': 1,
        'forest.n.0': 30, 'forest.won.0': 22, 'forest.n.2': 10, 'forest.won.2': 3, 'boss.claim': 4, 'boss.party.2': 3, 'boss.party.3': 1,
        'deep.try.1': 12, 'deep.won.1': 11, 'deep.try.10': 6, 'deep.won.10': 1, 'deep.left': 2, 'deep.dust': 300, 'deep.prize.1': 1,
        'fish.cast.lake': 80, 'fish.cast.river': 20, 'fish.land.hand.lake.common': 30, 'fish.lost.hand.lake.common': 10, 'fish.land.auto.river.rare': 4, 'fish.lost.hand.river.epic': 2, 'fish.kind.card': 30, 'fish.kind.otter': 1, 'fish.bait.worms': 6, 'fish.xp': 900, 'fish.level': 2,
        'river.n.dam': 5, 'river.got.dam': 9, 'river.n.campfire': 3, 'river.dish.fish_stew': 3, 'river.n.hut': 2, 'river.got.hut': 1, 'river.coins.hut': 480,
        'museum.give': 7, 'museum.wing.creatures': 4, 'museum.wish': 3, 'museum.first': 1, 'coin+.museumClaim': 500, 'dust+.museumClaim': 40, 'museum.first.coins': 300, 'museum.first.dust': 12,
        'magic.star.3': 2, 'magic.copy': 1, 'magic.dusted': 8, 'magic.dust': 120, 'dust-.magicStar': 90, 'up.magic.2.try': 4, 'up.magic.2.ok': 3,
        'up.forge.1.try': 10, 'up.forge.1.ok': 9, 'up.anvil.5.try': 6, 'up.anvil.5.ok': 2, 'up.anvil.5.two': 1, 'craft.totem': 2, 'reroll.up': 3, 'reroll.down': 1, 'smelt.hits.3': 2, 'jewel.polish.ruby': 2, 'jewel.make.gold_ring': 1,
        'pet.buy.cat': 2, 'pet.tag.star': 1, 'pet.feed': 9, 'pet.grown': 1, 'pet.made.kibble': 3, 'pet.bought.plain': 20, 'pet.pat.pack': 2, 'pet.pat.nothing': 3, 'clothes.tophat': 2, 'coin-.clothesBuy': 300,
        'merch.peddler': 4, 'merch.collector': 1, 'night.buy.epic': 1, 'night.moth': 6, 'night.leaf': 2, 'night.star.gold': 1,
        'town.give.clocktower': 9, 'town.pieces.clocktower': 40, 'town.mark.bronze': 2, 'bingo.line': 3,
        'luck.lv': 2, 'luck.xp': 400, 'lend.set': 2, 'lend.fight': 5, 'lend.win': 3, 'badge.got.cave-boss': 1, 'badge.wear.cave-boss': 1, 'seen.chest': 4, 'seen.cave': 2,
    };
    const did = [['giant', 3, 2, 40, 0], ['deep', 2, 2, 12, 0], ['lang.en', 3, 3, 90, 0], ['lang.es', 2, 1, 20, 0]];
    const b = { sums, did, days: 7, live: '2026-12-01', today: '2026-12-30', now: Date.now(), daily: [], made: [], players: [] };
    const parts = CATS.flatMap((c) => c[4]).filter((x) => x[4] >= 57 && x[4] <= 68);
    assert.equal(parts.length, 12, 'parts 57 to 68');
    for (const [title, , draw] of parts) {
        const html = draw({ b, p: [], ui: {} });
        assert.ok(html && !/undefined|NaN|\[object|Infinity|Counted from version/.test(html), `${title}: ${/.{60}(undefined|NaN|\[object|Infinity|Counted from).{40}/.exec(html)?.[0]}`);
    }
    const text = (n) => parts.find((x) => x[4] === n)[2]({ b, p: [], ui: {} }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    assert.match(text(58), /Wild fights 40/);
    assert.match(text(59), /10 Boss 6 16.7%/);
    assert.match(text(60), /Landed by hand 71% 30 of 42 bites/);
    assert.match(text(61), /Old fisher&#39;s orders 2 1 480/, 'what the old fisher paid');
    assert.match(text(62), /Paid 800 and 52 Stardust/, 'the firsts\' pay with the rest');
    assert.match(text(65), /Made at the mixing table 3 Bought 20/, 'meals');
    assert.match(text(68), /Español 1/);
});

test('the casino table by table: what the house kept, and what its rules keep', () => {
    const l = N.tables({ sums: { 'chip.dice.n': 4, 'chip.dice.bet': 100, 'chip.dice.back': 130, 'max.win.dice': 60, 'chip.wheel.free': 2, 'chip.wheel.gift': 35, 'pack+.materials.casinoWheel': 3, 'pack+.materials.openPack': 9 }, did: [['casino.dice', 5, 2, 4, 0]] });
    const { should, ...dice } = l[0];
    assert.deepEqual(dice, { id: 'dice', name: 'Dice', n: 4, bet: 100, back: 130, kept: -30, share: -0.3, win: 60, users: 2, free: 0, gift: 0, packs: 0 });
    assert.deepEqual(l.find((t) => t.id === 'wheel').packs, 3);
    assert.deepEqual(Object.keys(N.TABLES).sort(), [...new Set(Object.values(TABLE))].sort(), 'every table the server counts is on the page');
    for (const t of l) assert.ok(t.should[0] > 0.02 && t.should[0] < 0.7 && !(t.should[1] < t.should[0] && t.should[1] !== null), `${t.name}: ${t.should}`);
});

test('packs: bought, won and from where', async () => {
    const { list, from } = N.packs({ sums: { 'pack+.starter.buyPack': 3, 'pack+.starter.finishBattle': 2, 'pack+.epic.someNewMove': 1, 'pack-.starter': 4, 'coin+.tick': 9 } });
    assert.deepEqual(list, [{ id: 'starter', name: 'Starter', bought: 3, won: 2, opened: 4 }, { id: 'epic', name: 'Epic', bought: 0, won: 1, opened: 0 }]);
    assert.deepEqual(from, [{ lab: 'Cave stages', v: 2 }, { lab: 'Everything else', v: 1 }]);
});

test('who is stuck: a week on one stage, and at least since the counting began when nobody knows', () => {
    const p = (name, cleared, seen = NOW) => ({ name, cleared, seen, created: NOW - 60 * N.DAY });
    const b = { now: NOW, today: '2026-12-12', live: '2026-12-01', players: [p('Ana', 9), p('Ben', 4), p('Cat', 7), p('Dan', 2, NOW - 30 * N.DAY)], stages: [[0, 9, 1, NOW - 9 * N.DAY], [0, 10, 14, null], [1, 4, 1, NOW - 2 * N.DAY]] };
    assert.deepEqual(N.stuck(b), [{ i: 2, name: 'Cat', stage: 8, days: 11, more: true, tries: 0 }, { i: 0, name: 'Ana', stage: 10, days: 9, more: false, tries: 14 }]);
});

test('the fair test: every side even, the same each time, every creature of a full tier in it', () => {
    const job = { tier: 'epic', play: 'simple', n: 60, seed: 3 };
    assert.deepEqual(fairRun(job), fairRun(job));
    const total = {};
    for (const j of fairJobs({ simple: 30, careful: 2 })) fairAdd(total, j.play, fairRun(j));
    const read = fairRead(total);
    assert.equal(read.length, Object.values(FAIR_TIERS).flat().length);
    const wins = Object.values(total.simple).reduce((a, c) => a + c.w, 0), all = Object.values(total.simple).reduce((a, c) => a + c.n, 0);
    assert.ok(Math.abs(wins / all - 0.5) < 0.02, 'one side wins each fight');
});

test('a table sorts with what is missing last, either way', () => {
    const html = (dir) => grid(`t${dir}`, { by: 'v', dir, list: [{ v: null, n: 'none' }, { v: 2, n: 'two' }, { v: 10, n: 'ten' }], cols: [{ k: 'v', n: 'V', show: (r) => r.n }] });
    assert.deepEqual([...html(-1).matchAll(/<td class="">(\w+)/g)].map((m) => m[1]), ['ten', 'two', 'none']);
    assert.deepEqual([...html(1).matchAll(/<td class="">(\w+)/g)].map((m) => m[1]), ['two', 'ten', 'none']);
});

test('shakes and packs opened are counted: what fell, what came out, and the stats page shows them', async () => {
    const { recorder } = await import('../server/record.js');
    const { CARDS } = await import('../js/data/cards.js');
    const mat = Object.keys(CARDS).find((id) => CARDS[id].kind === 'material' && CARDS[id].rarity === 'junk');
    const crit = Object.keys(CARDS).find((id) => CARDS[id].kind === 'creature' && CARDS[id].rarity === 'rare');
    const r = recorder();
    const save = { coins: 0, packs: {}, cards: {}, stacks: {} };
    r.move(save, save, { type: 'shake', scene: 'forest', kind: 'tree' }, { kind: 'tree', tier: 'junk', cards: [{ uid: null, id: mat }] }, NOW);
    r.move(save, save, { type: 'shake', scene: 'forest', kind: 'rock' }, { kind: 'rock', tier: null, cards: [] }, NOW);
    const after = { ...save, cards: { 'x#1': { id: crit, n: 1, m: 'gold' } } };
    r.move(save, after, { type: 'openPack', pack: 'advanced' }, { cards: [{ uid: 'x#1', isNew: true }], up: 'epic' }, NOW);
    const { all } = r.rows();
    assert.equal(all['shake.n.forest.tree'], 1);
    assert.equal(all['shake.tier.tree.junk'], 1);
    assert.equal(all['shake.tier.rock.none'], 1, 'nothing fell: counted too');
    assert.equal(all[`shake.got.${mat}`], 1);
    assert.deepEqual([all['pk.n.epic'], all['pk.up.advanced'], all[`pk.r.epic.rare`], all[`pk.c.epic.${crit}`], all['pk.m.epic.gold']], [1, 1, 1, 1, 1], 'counted by the pack whose cards came out');
    // and drawn
    const b = await look(7);
    b.sums = { ...all };                 // (only these: the sample month has its own)
    const c = ctx(b);
    const shake = CATS.flatMap((x) => x[4]).find(([t]) => t === 'Shaking')[2](c), packs = CATS.flatMap((x) => x[4]).find(([t]) => t === 'What packs give')[2](c);
    assert.match(shake, /2<\/b> shakes/);
    assert.match(shake, /50%<\/b> gave something/);
    assert.match(packs, /Epic/);
    assert.match(packs, /Turned into the pack above as they opened: Advanced Pack 1/);
    for (const html of [shake, packs]) assert.ok(!/undefined|NaN|\[object/.test(html));
});

test('the Rules heading shows rules.md as it is: run node tools/admin-rules.mjs after changing it (0.48.32)', () => {
    const md = readFileSync(join(ROOT, 'rules.md'), 'utf8'), rules = readRules(md);
    assert.deepEqual(RULES, rules, 'admin/rules.js is behind rules.md: run node tools/admin-rules.mjs');
    assert.equal(readFileSync(join(ROOT, 'admin/rules.js'), 'utf8'), rulesFile(rules));
    assert.deepEqual(rules.map((r) => r.n), rules.map((_, i) => i + 1), 'one rule a number, from 1, none skipped');
    assert.equal((md.match(/^## /gm) || []).length, rules.length, 'every heading in rules.md is a rule the page shows');
    const of = Object.fromEntries(CATS.map((c) => [c[0], c]));
    const html = of.rules[4][0][2]();
    for (const r of rules) assert.ok(html.includes(`<span class="rn">${r.n}</span>`), `rule ${r.n} is on the page`);
    assert.ok(html.includes('Given 4 December 2026, changed 29 December 2026'), 'a changed rule says both days');
    assert.ok(GROUPS.find((g) => g[0] === 'settings')[3].includes('rules'), 'under Settings');
    // a rule taken back keeps its number and shows struck out; a rule it cannot read stops the tool
    const gone = readRules('# Rules\n\n## Rule 1\n\n**2026-12-04, changed 2026-12-29, removed 2026-12-31**: Do the `thing`.\n');
    assert.deepEqual(gone, [{ n: 1, given: '2026-12-04', changed: ['2026-12-29'], removed: '2026-12-31', text: 'Do the `thing`.' }]);
    assert.throws(() => readRules('## Rule 1\n\nNo day here.\n'));
    assert.throws(() => readRules('## Rule 1\n\n**2026-12-04, moved 2026-12-29**: x\n'));
});

test('the townsfolk\'s trades (70) and the loading screens (71): what may be offered, each scene and when it shows', async () => {
    const { LOADING_SCENES, scenesFor } = await import('../js/data/loading.js');
    const of = (n) => CATS.flatMap((c) => c[4]).find((x) => x[4] === n);
    const trades = of(70)[2]({ b: {}, p: [], ui: {} });
    assert.ok(!/undefined|NaN|\[object|Infinity/.test(trades), trades.slice(0, 200));
    const text = trades.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    for (const who of ['Rosa', 'Marina', 'Dusty', 'Tom', 'Quill']) assert.ok(text.includes(who), who);
    assert.match(text, /LV 50: Cobalt Ore x1–2/, 'ores by the player level');
    assert.ok(trades.includes('assets/art/copper_ore.png') && trades.includes('assets/art/perch.png'));
    const shown = (ui) => of(71)[2]({ b: {}, p: [], ui });
    const desk = shown({}), phone = shown({ lsize: 'phone' });
    for (const id of LOADING_SCENES) assert.ok(desk.includes(`loading.html?scene=${id}`), id);
    assert.ok(!/<b>(snow|road|lake|camp|plaza|mine|river|forest|hollow)<\/b>/.test(desk), 'each scene has its name on the page');
    assert.ok(desk.includes('width:1280px;height:800px') && phone.includes('width:390px;height:844px'));
    assert.match(desk.replace(/<[^>]+>/g, ' '), /in winter only \(23 Nov to 18 Jan\)/);
    assert.match(desk.replace(/<[^>]+>/g, ' '), /on the way to Mountains, the mine/);
    assert.ok(GROUPS.find((g) => g[0] === 'settings')[3].includes('loading'));
    // which scene on the way where: the place's own, the seasonal ones in season beside them; elsewhere any
    const all = ['snow', 'road', 'mine', 'river'];
    assert.deepEqual(scenesFor('mountains', all), ['mine', 'snow']);
    assert.deepEqual(scenesFor('mine3', ['road', 'mine']), ['mine'], 'out of season: only its own');
    assert.deepEqual(scenesFor('cave', all), all, 'a place with none of its own: any');
});

test('the townsfolk (56) and their trades (70): a request\'s rule, and what was asked, given and got for it, by kind, packs too', () => {
    const of = (n) => CATS.flatMap((c) => c[4]).find((x) => x[4] === n);
    const sums = {
        'folk.offer.rosa': 4, 'folk.done.rosa': 2, 'folk.offer.dusty': 3, 'folk.done.dusty': 1, 'folk.offer.tom': 5, 'folk.done.tom': 3, 'folk.xp': 900, 'coin+.folkClaim': 1200,
        'folk.asked.seeds': 3, 'folk.askedn.seeds': 60, 'folk.asked.coal': 2, 'folk.askedn.coal': 3, 'folk.asked.perch': 1, 'folk.askedn.perch': 4,
        'out.folkGive.seeds': 40, 'out.folkGive.coal': 2, 'folk.pay.c.acorn': 4, 'folk.pay.c.wild_apple': 4, 'folk.pay.c.flint': 2, 'folk.pay.p.materials_advanced': 2, 'folk.pay.p.starter': 1,
        'pack+.materials_advanced.folkGive': 2, 'pack+.starter.folkGive': 1,
    };
    const b = { sums, did: [], days: 7, live: '2026-12-01', today: '2026-12-30', now: Date.now(), daily: [], made: [], players: [] };
    const html = of(56)[2]({ b, p: [], ui: {} });
    assert.ok(!/undefined|NaN|\[object|Infinity/.test(html), html.slice(0, 300));
    const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    assert.match(text, /Ores 2 worth 200 0 worth 0/, 'two Coal given, nothing of the ores got');
    assert.match(text, /Other materials 40 worth 800 10 worth 1,000/, '40 Seeds for 4 Acorns, 4 Wild Apples and 2 Flint');
    assert.match(text, /And packs: 2 Advanced Materials Pack · 1 Starter Pack \(worth 560 at the Pack Peddler\)/);
    assert.match(text, /Seeds Junk 3 x20 each 40/, 'Seeds: asked three times, 20 each on average, 40 given');
    assert.match(text, /Perch Common 1 x4 each 0/, 'asked, never given');
    assert.ok(html.includes('assets/art/acorn.png') && html.includes('assets/art/flint.png'), 'what they paid, by thing');
    const trades = of(70)[2]({ b: {}, p: [], ui: {} }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    assert.match(trades, /each as likely as 1 \+ the square root of how many they hold/);
    assert.match(trades, new RegExp(`and ${T.folk.ask.share}% of what they hold of it, at most ${T.folk.ask.most}`));
    assert.match(trades, /packs worth about 50% of it/);
    assert.match(trades, /Fish: Fishing Pack, Advanced Fishing Pack from level 30/);
    assert.match(trades, /holding 200 Seeds, none of Wild Berries or Wild Apple and some of the rest: she asks 1 to 30\. 30 \(worth 600\) pay 3 Wild Berries and 3 Wild Apple, and packs worth 300: 1 Advanced Materials Pack and a 36% chance of one more/);
    assert.ok(!/coins shown|coins paid/.test(trades), 'no coins for a request any more');
});

test('the search at the top has classes of its own: the tables\' search boxes keep their look', () => {
    const css = readFileSync(join(ROOT, 'admin/admin.css'), 'utf8'), js = readFileSync(join(ROOT, 'admin/admin.js'), 'utf8');
    const top = /<header class="top">.*?<\/header>/.exec(js)[0];
    assert.deepEqual([...top.matchAll(/class="([^"]+)"/g)].map((m) => m[1]).filter((c) => /find|found|hit|seek/.test(c)), ['seek-box', 'seek-list']);
    assert.ok(!/\.(found|hit)\b/.test(css), 'no rule left for the old names');
    assert.ok(!/(^|[\s,}])\.find\b[^{]*\{[^}]*position/m.test(css), 'the tables\' boxes (.find, admin/view.js grid) are not placed as the top one is');
});
