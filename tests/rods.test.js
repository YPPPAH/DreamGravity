// R16-8 (the owner's "R16-8 build", 2027-01-01, rule 16): the rarer fish 15% less often for everybody, and two rods made
// at the River's rod workshop beyond the Leaping Salmon Rod (the Stormcaller Rod, Heroic; the Leviathan Rod, Elite), of the
// rod before, their own parts from the fish run, Heroic fish, mine gems and coins. The rules are in river.test.js; here:
// the odds cut, the server taking the move as the page makes it, what the stats page counts and shows, where the rods and
// parts show on the page (the workshop's plate, the chest's tools, the wiki, the admin tables).
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { fishOdds, fishOf, masteryXpFor, partsWanted, nextBuilt, BUILT_IDS, ROD_IDS } from '../js/game/fishing.js';
import { rodBuild } from '../js/game/river.js';
import { newSave } from '../js/game/save.js';
import { applyOp } from '../js/game/ops.js';
import { playerXpFor, unlockLevel } from '../js/game/player.js';
import { usesOf, forgetUses } from '../js/game/uses.js';
import { play } from '../server/play.js';
import { memoryDb } from '../server/memory-db.js';
import { recorder } from '../server/record.js';
import { FEATURE_CATS } from '../admin/features.js';
import { SOURCES, rollSource, labelOf } from '../admin/drops.js';

const NOW = Date.UTC(2027, 0, 20, 12);
const DAY = '2027-01-20';
const xpTo = (L) => { let x = 0; for (let l = 1; l < L; l++) x += masteryXpFor(l); return x; };
const RARE = ['uncommon', 'rare', 'superior', 'epic', 'heroic'];

test('the rarer fish (Uncommon up) 15% less often for everybody: their weights x0.85, Common and Basic as they were', () => {
    const before = { common: 50, basic: 28, uncommon: 14, rare: 6, superior: 2, epic: 0.4, heroic: 0.08 };
    for (const [r, w] of Object.entries(before)) assert.ok(Math.abs(T.fishing.fish[r] - (RARE.includes(r) ? w * 0.85 : w)) < 1e-9, `${r}: ${T.fishing.fish[r]}`);
    // the odds as a cast rolls them: each rarer rarity's share, against the old weights' (the rest go to Common and Basic)
    const oddsWith = (weights, level, more) => {
        const k = (1 + (level - 1) * T.fishing.rarePerLevel / 100) * more;
        const w = Object.entries(weights).map(([r, n]) => [r, RARE.includes(r) ? n * k : n]), all = w.reduce((a, [, n]) => a + n, 0);
        return Object.fromEntries(w.map(([r, n]) => [r, (n * 100) / all]));
    };
    for (const [level, more] of [[1, 1], [30, 1.5], [50, 3 * 1.25]]) {
        const now = Object.fromEntries(fishOdds(level, false, more));
        const cut = oddsWith(Object.fromEntries(Object.entries(before).map(([r, n]) => [r, RARE.includes(r) ? n * 0.85 : n])), level, more);
        const old = oddsWith(before, level, more);
        for (const r of Object.keys(before)) assert.ok(Math.abs(now[r] - cut[r]) < 1e-9, `${level}: ${r} ${now[r]} / ${cut[r]}`);
        for (const r of RARE) assert.ok(now[r] < old[r] && now[r] > old[r] * 0.8, `${level}: ${r} rarer than before, by about 15% (${now[r].toFixed(3)} / ${old[r].toFixed(3)})`);
        assert.ok(now.common > old.common && now.basic > old.basic, 'Common and Basic take up the rest');
    }
});

test('the rods of the workshop in order, each made of the one before, each with its own parts', () => {
    assert.deepEqual(BUILT_IDS, ['leaping', 'stormcaller', 'leviathan']);
    assert.deepEqual(ROD_IDS.slice(-3), BUILT_IDS, 'the best rods last: the one in hand is the best owned');
    assert.deepEqual(['wooden', 'golden', 'leaping', 'stormcaller', 'leviathan'].map(nextBuilt), ['leaping', 'leaping', 'stormcaller', 'leviathan', null]);
    assert.deepEqual(partsWanted('leaping'), { rod: 'stormcaller', parts: ['storm_blank', 'thunder_reel', 'lightning_line'], partIn: T.fishing.rods.stormcaller.partIn });
    assert.deepEqual(partsWanted('leviathan'), { rod: null, parts: [], partIn: 0 });
    assert.equal(partsWanted('carbon').partIn, T.fishing.river.run.partIn, 'the Leaping Salmon Rod\'s parts at the run\'s own chance');
    const parts = BUILT_IDS.flatMap((id) => T.fishing.rods[id].parts);
    assert.equal(new Set(parts).size, parts.length, 'no part is two rods\'');
    for (const k of parts) assert.ok(T.fishing.river.parts[k], k);
    for (const id of BUILT_IDS.slice(1)) assert.equal(T.fishing.rods[id].from, BUILT_IDS[BUILT_IDS.indexOf(id) - 1]);
});

test('on the server: the workshop move builds the rod it names (the Leaping Salmon Rod when it names none), and the stats count it', async () => {
    let value = null;
    const store = { get: () => value, set: (v) => { value = structuredClone(v); } };
    const db = memoryDb(store);
    let seeds = 400;
    const send = (ops) => play({ user: 'ana', ops, db, now: NOW, seed: () => seeds++ });
    await send([]);
    const v = structuredClone(value), d = v.saves.ana.data;
    d.player = { xp: playerXpFor(Math.max(unlockLevel('lake'), 15)) };
    d.fishing = { ...d.fishing, xp: xpTo(45), rod: 'golden' };
    d.coins = 250000;
    d.river = { ...d.river, parts: { blank: 1, reel: 1, line: 1, leapure: 1, storm_blank: 1, thunder_reel: 1, lightning_line: 1 } };
    const heroic = fishOf('river').find((x) => CARDS[x].rarity === 'heroic');
    d.stacks = { ...d.stacks, [heroic]: 2, sapphire: 3 };
    store.set(v);
    const one = async (op) => { const r = (await send([op])).body.results[0]; assert.ok(!r.error, `${op.type}: ${r.error}`); return r.result; };
    assert.equal((await one({ type: 'buildRod' })).rod, 'leaping');
    const r = await one({ type: 'buildRod', rod: 'stormcaller' });
    assert.deepEqual([r.rod, r.from, r.coins], ['stormcaller', 'leaping', 150000]);
    const saved = value.saves.ana.data;
    assert.deepEqual([saved.fishing.rod, saved.coins, saved.river.parts, saved.stacks[heroic] || 0, saved.stacks.sapphire || 0], ['stormcaller', 250000 - 50000 - 150000, {}, 0, 0]);
    const refused = (await send([{ type: 'buildRod', rod: 'leviathan' }])).body.results[0];
    assert.match(refused.error, /fishing level 50/);
});

test('the stats page: rod parts landed, by part, and rods built, by rod, on the River\'s part', () => {
    const rec = recorder();
    const base = { coins: 300000, packs: {}, cards: {}, stacks: {}, dust: 0, settings: {}, badges: [], seen: [], luck: { xp: 0, paid: 0 }, fishing: { xp: 0, pending: { water: 'river' } }, river: {} };
    const mv = (op, result, change = {}) => rec.move(base, { ...base, ...change }, op, result, NOW);
    mv({ type: 'fishReel' }, { caught: true, kind: 'part', part: 'storm_blank', rarity: 'rare', run: true, cards: [] });
    mv({ type: 'fishReel' }, { caught: true, kind: 'part', part: 'storm_blank', rarity: 'rare', run: true, cards: [] });
    mv({ type: 'fishReel' }, { caught: false, kind: 'part', part: 'kraken_line', rarity: 'rare' });       // (got away: not landed)
    mv({ type: 'buildRod', rod: 'stormcaller' }, { rod: 'stormcaller', from: 'leaping', coins: 150000, used: { sapphire: 3 } }, { coins: 150000 });
    const { all } = rec.rows();
    assert.deepEqual([all['river.part.storm_blank'], all['river.part.kraken_line'], all['river.rod.stormcaller'], all['river.n.rod'], all['fish.kind.part']], [2, undefined, 1, 1, 2]);
    const riverPart = FEATURE_CATS([]).find((c) => c[0] === 'water')[4].find((p) => p[4] === 61)[2];
    const b = { sums: { ...all }, did: [], days: 1, live: '2027-01-01', today: DAY, now: NOW, daily: [], made: [], players: [] };
    const html = riverPart({ b, p: [], ui: {} });
    const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    assert.ok(!/undefined|NaN|\[object|Infinity/.test(html));
    assert.match(text, /Rod parts found in the fish run .*Storm Blank Stormcaller Rod 2/);
    assert.match(text, /Rods built at the workshop .*Stormcaller Rod Heroic 1/);
    assert.match(html, /assets\/art\/gear-storm_blank\.png/);
});

test('the admin drop tables: the fish tables by the rod in hand, and the fish run with each rod\'s parts', () => {
    const lake = SOURCES.find((s) => s.id === 'fish.lake');
    assert.deepEqual(lake.opts.rod.map(([id]) => id), ROD_IDS, 'every rod, the new ones too');
    const rare = (rod) => rollSource('fish.lake', { level: 50, how: 'hand', rod }, 7, 20000).rows
        .filter((r) => r.key.startsWith('card:') && RARE.includes(CARDS[r.key.slice(5)]?.rarity) && CARDS[r.key.slice(5)].kind === 'fish').reduce((a, r) => a + r.pct, 0);
    assert.ok(rare('leviathan') > rare('leaping') * 1.15, 'the Leviathan Rod: more rarer fish than the Leaping Salmon Rod');
    const run = SOURCES.find((s) => s.id === 'river.run');
    const partsOf = (rod) => rollSource('river.run', { rod, level: 50 }, 7, 60000).rows.filter((r) => r.key.startsWith('part:')).map((r) => r.key.slice(5)).sort();
    assert.deepEqual(partsOf('golden'), [...T.fishing.rods.leaping.parts].sort());
    assert.deepEqual(partsOf('leaping'), [...T.fishing.rods.stormcaller.parts].sort());
    assert.deepEqual(partsOf('stormcaller'), [...T.fishing.rods.leviathan.parts].sort());
    assert.deepEqual(partsOf('leviathan'), []);
    assert.equal(labelOf('part:abyss_blank').label, 'Rod part: Abyss Blank');
    assert.match(run.note, /Stormcaller Rod's \(Storm Blank, Thunder Reel, Lightning Line\) one cast in 500/);
});

test('where a Heroic fish and a mine gem are used: the rod workshop, for the rods', () => {
    forgetUses?.();
    const at = (id) => usesOf(id).filter((r) => r.at === 'workshop');
    assert.deepEqual(at('sapphire').map((r) => [r.gives[0].rod, r.n]), [['stormcaller', 3], ['leviathan', 2]]);
    assert.deepEqual(at('ruby').map((r) => [r.gives[0].rod, r.n]), [['leviathan', 2]]);
    const heroic = fishOf('lake').find((x) => CARDS[x].rarity === 'heroic');
    assert.deepEqual(at(heroic).map((r) => [r.gives[0].rod, r.n]), [['stormcaller', 2], ['leviathan', 5]]);
    const w = at('sapphire')[0].with;
    assert.ok(w.some((x) => x.rod === 'leaping') && w.some((x) => x.part === 'thunder_reel') && w.some((x) => x.fish === 'heroic' && x.n === 2) && w.some((x) => x.coins === 150000), JSON.stringify(w));
});

test('the page: the workshop\'s plate counts the next rod\'s parts; the chest\'s tools show the rod in hand, not the one it was made of', async () => {
    const { worldInfo } = await import('../js/ui/places.js');
    const { toolsHeld } = await import('../js/ui/screens/chest.js');
    const s = newSave(3, 0);
    s.player.xp = playerXpFor(Math.max(unlockLevel('lake'), 15));
    s.river.parts = { reel: 1, storm_blank: 1 };
    assert.equal(worldInfo(s).workshop.status, '1/4 rod parts');
    s.fishing.rod = 'leaping';
    assert.equal(worldInfo(s).workshop.status, '1/3 rod parts', 'the Leaping Salmon Rod in hand: the Stormcaller Rod\'s parts');
    s.fishing.rod = 'stormcaller';
    assert.equal(worldInfo(s).workshop.status, '0/3 rod parts');
    assert.deepEqual(toolsHeld(s).filter((x) => x.kind === 'rod').map((x) => `${x.id}${x.using ? '*' : ''}`), ['wooden', 'bamboo', 'carbon', 'golden', 'stormcaller*'], 'the Leaping Salmon Rod went into it');
    s.fishing.rod = 'leviathan';
    assert.equal(worldInfo(s).workshop.status, 'Rod built');
    // and the workshop knows why a rod cannot be built yet
    s.fishing.xp = xpTo(44);
    s.fishing.rod = 'leaping';
    assert.equal(rodBuild(s, 'stormcaller').why, 'level');
    s.fishing.xp = xpTo(45);
    assert.equal(rodBuild(s, 'stormcaller').why, 'parts');
    assert.equal(rodBuild(s, 'leaping').why, 'owned');
});

test('the rods wear the gear frames of their rarity (rule 17: one frame a rarity), and have their pictures', async () => {
    const { frameOf } = await import('../js/ui/card.js');
    const fs = await import('node:fs');
    const root = new URL('..', import.meta.url);
    assert.equal(frameOf({ rarity: 'heroic', kind: 'gear' }), 'gear-heroic');
    assert.equal(frameOf({ rarity: 'elite', kind: 'gear' }), 'gear-elite');
    for (const id of [...BUILT_IDS, ...Object.keys(T.fishing.river.parts)]) assert.ok(fs.existsSync(new URL(`assets/art/gear-${id}.png`, root)), `gear-${id}.png`);
    // (and every rod's sprites: at the Lake's pier, as the best one owned, both seasons; held at the River and the Lake,
    // three ways: js/ui/waterfish.js rodSprite, rodArt)
    for (const id of ROD_IDS.filter((r) => r !== 'wooden')) {
        for (const f of [`lake/rod-${id}.png`, `lake/rod-${id}-winter.png`]) assert.ok(fs.existsSync(new URL(`assets/${f}`, root)), f);
    }
    for (const id of ROD_IDS) for (const way of ['rodside', 'rodup', 'roddown']) assert.ok(fs.existsSync(new URL(`assets/river/${way}-${id}.png`, root)), `${way}-${id}.png`);
});

test('the build comes out the same each time it is played (the page plays a move first, the server after)', async () => {
    const s = newSave(11, NOW);
    s.player.xp = playerXpFor(Math.max(unlockLevel('lake'), 15));
    s.fishing.xp = xpTo(50);
    s.fishing.rod = 'stormcaller';
    s.coins = 500000;
    for (const k of T.fishing.rods.leviathan.parts) s.river.parts[k] = 1;
    const heroic = fishOf('lake').filter((x) => CARDS[x].rarity === 'heroic');
    s.stacks[heroic[0]] = 3;
    s.stacks[heroic[1]] = 4;
    for (const g of ['ruby', 'sapphire', 'emerald', 'amethyst']) s.stacks[g] = 2;
    const a = applyOp(structuredClone(s), { type: 'buildRod', rod: 'leviathan' }, { now: NOW, dateKey: DAY });
    const b = applyOp(structuredClone(s), { type: 'buildRod', rod: 'leviathan' }, { now: NOW, dateKey: DAY });
    assert.deepEqual(a.save, b.save);
    assert.equal(a.save.fishing.rod, 'leviathan');
    // (the fish held most of first: 4 of the second kind, then 1 of the first)
    assert.deepEqual([a.save.stacks[heroic[0]] || 0, a.save.stacks[heroic[1]] || 0], [2, 0]);
});

test('in Spanish: the rods, their parts and what the workshop says', async () => {
    const es = await import('../js/lang/es/index.js');
    const { useLang, tr } = await import('../js/lang/index.js');
    useLang('es', es.default, es.fix);
    try {
        const want = {
            'Stormcaller Rod': 'Caña de Tormenta', 'Leviathan Rod': 'Caña Leviatán', 'Thunder Reel': 'Carrete Trueno', 'Kraken Line': 'Sedal Kraken',
            '1/3 rod parts': '1/3 piezas de caña',
            'You need 2 Heroic fish for that.': 'Necesitas 2 peces de rareza Heroica para eso.',
            'You need 3 Sapphire for that.': 'Necesitas 3 × Zafiro para eso.',
            'The Stormcaller Rod is made of the Leaping Salmon Rod: build that first.': 'La Caña de Tormenta se hace con la Caña del Salmón: constrúyela primero.',
            'You have a better rod than the Leaping Salmon Rod.': 'Ya tienes una caña mejor que la Caña del Salmón.',
            'Still missing: Storm Blank, Thunder Reel (fishing spots give them).': 'Aún faltan: Vara Tormenta y Carrete Trueno (los dan los sitios de pesca).',
            'All the rod parts for the Leviathan Rod! Take them to the mill.': '¡Todas las piezas de la Caña Leviatán! Llévalas al molino.',
            'Made into the Stormcaller Rod': 'Convertida en la Caña de Tormenta',
        };
        for (const [en, out] of Object.entries(want)) assert.equal(tr(en), out, en);
    } finally { useLang('en'); }
});
