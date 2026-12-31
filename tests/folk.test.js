// The townsfolk (the owner's ask of 2026-12-30, their picks: js/data/tuning/folk.js): people who walk about the maps by the
// hour, the same for everybody, three with a request and two with a small quest for each player a day.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { GIFT_SPOTS } from '../js/data/gift-spots.js';
import { HATS } from '../js/data/hero.js';
import { setLiveOff } from '../js/data/features.js';
import { FOLK, person, folkLook, folkWhere, folkSpot, folkOn, folkJobs, folkBoard, questDone, cleanFolk, FOLK_MAPS } from '../js/game/folk.js';
import { COUNTS } from '../js/game/bingo.js';
import { isBonus } from '../js/game/bonus.js';
import { readLook } from '../js/game/profile.js';
import { applyOp } from '../js/game/ops.js';
import { newSave, validate } from '../js/game/save.js';
import { playerXpFor } from '../js/game/player.js';

// (Paris is an hour ahead of UTC in winter: 10:00 there is 09:00 UTC)
const paris = (h, m = 0) => Date.UTC(2027, 0, 4, h - 1, m);
const ctxAt = (now) => ({ now, dateKey: new Date(now).toISOString().slice(0, 10) });

test('ten townsfolk, each with a look, a hat, the hours they keep and what they ask or say', () => {
    assert.equal(FOLK.length, 10);
    for (const id of FOLK) {
        const p = person(id);
        assert.ok(readLook(folkLook(id)), `${id}: a look the page can draw`);
        assert.ok(HATS[p.hat], `${id}: ${p.hat} is a hat`);
        assert.ok(p.hours.length >= 2 && p.hours.every(([h, map]) => h >= 0 && h < 24 && (map === null || FOLK_MAPS.includes(map))), `${id}: hours on maps with spots`);
        assert.ok(p.hours.some(([, map]) => map === null), `${id}: goes home some time`);
        assert.ok(p.lines?.length, `${id}: something to say`);
        for (const x of p.asks || []) assert.ok(['fish', 'material'].includes(CARDS[x]?.kind) && T.folk.ask.count[CARDS[x].rarity], `${id}: asks ${x}`);
        for (const task of p.quests || []) assert.ok(typeof COUNTS[task] === 'function' && T.folk.quest.goals[task] && T.bingo.tasks[task], `${id}: quest ${task}`);
    }
    assert.equal(FOLK.filter((id) => person(id).quests).length, T.folk.quests, 'a quest giver for each quest a day');
    assert.ok(FOLK.filter((id) => person(id).asks).length > T.folk.asks, 'more who ask than requests a day: which ones changes');
    for (const m of ['ask', 'quest', 'done', 'note', 'heart', 'zzz']) assert.ok(existsSync(new URL(`../assets/folk/mark-${m}.png`, import.meta.url)), m);
});

test('where each is goes by the hour (Paris time): out by day, home at night but for the night guard', () => {
    const day = folkOn('plaza', paris(13)).concat(...['outpost', 'forest', 'lake', 'river', 'mountains'].map((m) => folkOn(m, paris(13))));
    assert.deepEqual([...day].sort(), FOLK.filter((id) => id !== 'otto').sort(), 'at one, everybody is out but Otto');
    assert.equal(folkWhere('otto', paris(3)), 'plaza');
    assert.deepEqual(FOLK.filter((id) => folkWhere(id, paris(3))), ['otto'], 'at three in the night, only Otto');
    assert.equal(folkWhere('rosa', paris(6, 30)), 'plaza');
    assert.equal(folkWhere('rosa', paris(11, 30)), 'outpost');
    assert.equal(folkWhere('rosa', paris(21)), null);
    assert.equal(folkWhere('nobody', paris(12)), null);
});

test('on a map they walk all over it, through the middle, the same on every page', () => {
    const t = paris(10);
    const at = folkSpot('rosa', 'plaza', t);
    assert.ok(GIFT_SPOTS.plaza.some(([x, y]) => x === at[0] && y === at[1]), 'one of the map\'s open spots');
    assert.deepEqual(folkSpot('rosa', 'plaza', t), at, 'the same each time asked');
    const seen = new Set();
    const ys = [];
    for (let k = 0; k < 60; k++) { const p = folkSpot('rosa', 'plaza', t + k * T.folk.strollMs); seen.add(String(p)); ys.push(p[1]); }
    assert.ok(seen.size >= 20, `many spots: ${seen.size}`);
    assert.ok(ys.some((y) => y < 150) && ys.some((y) => y > 300) && ys.some((y) => y > 180 && y < 280), 'top, bottom and the middle');
});

test('a player\'s jobs of the day: two quests from the start, three requests once the Forest is open, only what they can come by', () => {
    const fresh = newSave(5, paris(10));
    const first = folkJobs(fresh, '2027-01-04');
    assert.deepEqual(Object.values(first).map((j) => j.kind), ['quest', 'quest'], 'level 1: no requests yet');
    assert.equal(first.quill.task, 'packs', 'only opening packs is open to the professor\'s');
    assert.ok(['shake', 'cave'].includes(first.tom.task));
    const old = newSave(5, paris(10));
    old.player.xp = playerXpFor(40);
    const jobs = folkJobs(old, '2027-01-04');
    const asks = Object.values(jobs).filter((j) => j.kind === 'ask');
    assert.equal(asks.length, 3);
    assert.equal(Object.values(jobs).filter((j) => j.kind === 'quest').length, 2);
    for (const j of asks) {
        assert.ok(person(j.who).asks.includes(j.id) && j.n >= 1 && j.coins > 0 && j.xp > 0 && isBonus(j.gift), JSON.stringify(j));
        if (CARDS[j.id].water === 'river' || CARDS[j.id].source === 'river') assert.fail('the River is not open to this save');
    }
    assert.deepEqual(folkJobs(old, '2027-01-04'), jobs, 'the same all day');
    // a level reached during the day changes nothing: the jobs are drawn at the board's level
    const begun = { ...fresh, folk: folkBoard(fresh, '2027-01-04') };
    begun.player = { ...begun.player, xp: playerXpFor(40) };
    assert.deepEqual(folkJobs(begun, '2027-01-04'), first);
    assert.notDeepEqual(folkJobs(old, '2027-01-05'), jobs, 'new ones the next day');
});

test('a request: its things given at once pay coins, its gift and player XP, once a day', () => {
    const now = paris(13), ctx = ctxAt(now);
    let s = newSave(11, now);
    s.player.xp = playerXpFor(40);
    const jobs = folkJobs(s, ctx.dateKey);
    const job = Object.values(jobs).find((j) => j.kind === 'ask' && folkWhere(j.who, now) && folkWhere(j.who, now) !== 'river');
    assert.ok(job, 'somebody about wants something');
    // (one on a map the player cannot go to yet is not found there: the River, before its fishing level)
    const far = Object.values(jobs).find((j) => folkWhere(j.who, now) === 'river');
    if (far) assert.throws(() => applyOp(s, { type: far.kind === 'ask' ? 'folkGive' : 'folkClaim', who: far.who }, ctx), /River opens/);
    assert.throws(() => applyOp(s, { type: 'folkGive', who: job.who }, ctx), /It takes/);
    s.stacks = { ...s.stacks, [job.id]: job.n + 2 };
    const coins = s.coins, xp = s.player.xp, [[gid, gn] = []] = Object.entries(job.gift.packs || job.gift.cards || {});
    const had = job.gift.packs ? s.packs[gid] || 0 : job.gift.cards ? (s.stacks[gid] || 0) - (gid === job.id ? job.n : 0) : s.dust;   // (less what is given, when the gift is the same thing)
    const out = applyOp(s, { type: 'folkGive', who: job.who }, ctx);
    s = out.save;
    assert.equal(s.stacks[job.id], 2);
    assert.ok(s.coins >= coins + job.coins);
    const has = job.gift.packs ? s.packs[gid] : job.gift.cards ? s.stacks[gid] : s.dust;
    assert.ok(has >= had + (gn || job.gift.dust), 'its gift (and maybe more: a player level reached pays its own)');
    assert.equal(out.result.coins, job.coins);
    assert.deepEqual(out.result.gift, job.gift);
    assert.ok(s.player.xp >= xp + job.xp);
    assert.deepEqual(s.folk.done, [job.who]);
    assert.throws(() => applyOp(s, { type: 'folkGive', who: job.who }, ctx), /Come back tomorrow/);
    assert.throws(() => applyOp(s, { type: 'folkClaim', who: job.who }, ctx), /nothing for you/, 'a request is given, not claimed');
    const home = Object.values(jobs).find((j) => j.kind === 'ask' && j.who !== job.who);
    assert.throws(() => applyOp(s, { type: 'folkGive', who: home.who }, ctxAt(paris(23))), /gone home/);
    assert.throws(() => applyOp(s, { type: 'folkGive', who: 'constructor' }, ctx), /not allowed/);
    assert.throws(() => applyOp(s, { type: 'folkGive', who: 'nobody' }, ctx), /nobody/);
    assert.throws(() => applyOp(s, { type: 'folkGive', who: ['rosa'] }, ctx), /not allowed/);
});

test('a quest counts from the day\'s first move: done, it is claimed from its giver', () => {
    const now = paris(10), ctx = ctxAt(now);
    let s = newSave(3, now);
    s.packs = { starter: 3 };
    assert.throws(() => applyOp(s, { type: 'folkClaim', who: 'quill' }, ctx), /Open packs: 0 of 2/);
    s = applyOp(s, { type: 'openPack', pack: 'starter' }, ctx).save;
    assert.equal(s.folk.day, ctx.dateKey, 'the day\'s board begun by its first move');
    assert.equal(questDone(s, ctx.dateKey, 'packs'), 1, 'that move counts');
    s = applyOp(s, { type: 'openPack', pack: 'starter' }, ctx).save;
    const coins = s.coins;
    s = applyOp(s, { type: 'folkClaim', who: 'quill' }, ctx).save;
    assert.equal(s.coins, coins + folkJobs(s, ctx.dateKey).quill.coins);
    assert.ok(s.folk.done.includes('quill'));
    // the next day, a new board: what was done before counts for nothing
    const next = ctxAt(now + 24 * 3600 * 1000);
    s = applyOp(s, { type: 'openPack', pack: 'starter' }, next).save;
    assert.equal(questDone(s, next.dateKey, 'packs'), 1);
    assert.deepEqual(s.folk.done, []);
});

test('switched off, no job is done; a broken board is dropped; the server lets the moves through', (t) => {
    t.after(() => setLiveOff([]));
    const now = paris(10), ctx = ctxAt(now);
    let s = newSave(3, now);
    s.packs = { starter: 3 };
    s = applyOp(s, { type: 'openPack', pack: 'starter' }, ctx).save;
    s = applyOp(s, { type: 'openPack', pack: 'starter' }, ctx).save;
    setLiveOff(['folk']);
    assert.throws(() => applyOp(s, { type: 'folkClaim', who: 'quill' }, ctx));
    setLiveOff([]);
    assert.ok(applyOp(s, { type: 'folkClaim', who: 'quill' }, ctx).save.folk.done.includes('quill'));
    assert.equal(cleanFolk({ day: '2027-01-04', level: 1, river: false, base: {}, done: ['nobody'] }), null);
    assert.equal(cleanFolk({ day: '2027-01-04', level: 1, base: {}, done: [] }), null, 'whether the River was open: kept');
    assert.ok(cleanFolk(folkBoard(s, ctx.dateKey)));
    const broken = { ...s, folk: { day: 3 } };
    const checked = validate(structuredClone(broken));
    assert.ok(!('folk' in (checked.save || checked)), 'a broken board is dropped');
    const server = readFileSync(new URL('../server/play.js', import.meta.url), 'utf8');
    assert.match(server, /folkGive: \['who'\], folkClaim: \['who'\]/);
});

test('a townsperson never stands on a gift lying on the map, nor on another townsperson', async () => {
    const { folkSpot, FOLK_CLEAR } = await import('../js/game/folk.js');
    const { GIFT_SPOTS } = await import('../js/data/gift-spots.js');
    const t = Date.UTC(2026, 11, 30, 12);
    for (const map of ['outpost', 'plaza', 'lake']) {
        const at = folkSpot('dusty', map, t);
        const moved = folkSpot('dusty', map, t, [at]);
        assert.ok(Math.hypot(moved[0] - at[0], moved[1] - at[1]) >= FOLK_CLEAR, `${map}: off the gift`);
        const lastOne = GIFT_SPOTS[map].at(-1);
        const left = GIFT_SPOTS[map].filter((p) => p !== lastOne && Math.hypot(p[0] - lastOne[0], p[1] - lastOne[1]) >= FOLK_CLEAR);
        const got = folkSpot('dusty', map, t, left);
        assert.ok(left.every((p) => Math.hypot(p[0] - got[0], p[1] - got[1]) >= FOLK_CLEAR) && Math.hypot(got[0] - lastOne[0], got[1] - lastOne[1]) < FOLK_CLEAR, `${map}: one of the spots left clear (${got})`);
    }
});

test('a job\'s gift: some of the next pickaxe\'s things, ores, a geode, Stardust or a pack, by what is open to the player', async () => {
    const { bonusKinds, drawBonus } = await import('../js/game/bonus.js');
    const { makeRng } = await import('../js/game/rng.js');
    const young = newSave(3, paris(10));
    assert.deepEqual(bonusKinds(young).map(([k]) => k), ['pack'], 'level 1: only the pack');
    const miner = newSave(3, paris(10));
    miner.player.xp = playerXpFor(40);
    assert.deepEqual(bonusKinds(miner).map(([k]) => k).sort(), ['dust', 'geode', 'ore', 'pack', 'pick']);
    const seen = {};
    for (let k = 0; k < 400; k++) {
        const g = drawBonus(miner, makeRng(k + 1), { pack: 'materials', level: 18 });
        assert.ok(isBonus(g), JSON.stringify(g));
        for (const id of Object.keys(g.cards || {})) seen[id] = (seen[id] || 0) + 1;
        if (g.dust) seen.dust = (seen.dust || 0) + 1;
        if (g.packs) seen.pack = (seen.pack || 0) + 1;
    }
    // (with the wooden pickaxe the copper one is next: a copper ingot or a log; player level 18: coal, copper, tin, small geodes)
    for (const id of ['copper_ingot', 'wood_log', 'coal', 'copper_ore', 'tin_ore', 'small_geode', 'dust', 'pack']) assert.ok(seen[id] > 0, `${id}: ${JSON.stringify(seen)}`);
    assert.ok(!seen.iron_ore && !seen.geode, 'nothing of a higher player level');
    // ores by the player level, whatever the Mining level (the owner: "calculated with the player levels"): no Cobalt Ore
    // before level 50, however deep the player mines
    const deep = newSave(3, paris(10));
    deep.player.xp = playerXpFor(40);
    deep.mining = { ...(deep.mining || {}), xp: 1e12 };
    const ores = new Set();
    for (let k = 0; k < 400; k++) for (const id of Object.keys(drawBonus(deep, makeRng(k + 1), { pack: 'materials' }).cards || {})) ores.add(id);
    assert.ok(ores.has('obsidian_shard') && !ores.has('cobalt_ore') && !ores.has('silver_ore'), [...ores].join());
});

test('a job\'s gift is kept with the day\'s board: what is held, a pickaxe made or a level reached change it no more (bug hunt 6)', () => {
    const now = paris(10), ctx = ctxAt(now), day = ctx.dateKey;
    let changed = 0;
    for (let seed = 1; seed <= 40; seed++) {
        let s = newSave(seed, now);
        s.player.xp = playerXpFor(20);
        const shown = folkJobs(s, day);
        s = applyOp(s, { type: 'seePlace', place: 'plaza' }, ctx).save;               // (the day's first move begins the board)
        assert.deepEqual(s.folk.gifts, Object.fromEntries(Object.values(shown).map((j) => [j.who, j.gift])), 'kept as they were shown');
        // (as the save would be later that day: copper ingots smelted, the Copper Pickaxe made, levels reached)
        const later = structuredClone(s);
        later.stacks = { ...later.stacks, copper_ingot: 3, wood_log: 2 };
        later.mining = { ...later.mining, pick: 'copper' };
        later.player.xp = playerXpFor(30);
        assert.deepEqual(folkJobs(later, day), shown, `seed ${seed}: the same jobs and gifts all day`);
        const unkept = { ...later, folk: { ...later.folk } };
        delete unkept.folk.gifts;
        if (JSON.stringify(folkJobs(unkept, day)) !== JSON.stringify(shown)) changed++;
    }
    assert.ok(changed > 5, `drawn again from the save, the gifts would have changed on ${changed} of 40 boards`);
});

test('a board kept before its gifts were: they are drawn as shown at the next move, and kept; a broken list is drawn again', () => {
    const now = paris(13), ctx = ctxAt(now), day = ctx.dateKey;
    let s = newSave(11, now);
    s.player.xp = playerXpFor(40);
    s.folk = folkBoard(s, day);                                                       // (as 0.48.55 kept it: no gifts)
    assert.equal(s.folk.gifts, undefined);
    const shown = folkJobs(s, day);
    const next = applyOp(s, { type: 'seePlace', place: 'plaza' }, ctx).save;
    assert.deepEqual(next.folk.gifts, Object.fromEntries(Object.values(shown).map((j) => [j.who, j.gift])));
    assert.deepEqual(next.folk.done, s.folk.done);
    // a request done first thing keeps the gifts with its board too
    const job = Object.values(shown).find((j) => j.kind === 'ask' && folkWhere(j.who, now) && folkWhere(j.who, now) !== 'river');
    const fresh = newSave(11, now);
    fresh.player.xp = playerXpFor(40);
    fresh.stacks = { ...fresh.stacks, [job.id]: job.n };
    const done = applyOp(fresh, { type: 'folkGive', who: job.who }, ctx).save;
    assert.deepEqual(done.folk.done, [job.who]);
    assert.deepEqual(done.folk.gifts[job.who], job.gift, 'the one paid, kept');
    assert.equal(Object.keys(done.folk.gifts).length, Object.keys(shown).length);
    // the save's checks: good gifts kept; a broken one drops the list only (the board and who was helped stay)
    assert.deepEqual(cleanFolk(structuredClone(done.folk)), done.folk);
    for (const bad of [{ rosa: { cards: { nothing: 1 } } }, { nobody: { dust: 5 } }, { rosa: { packs: { constructor: 1 } } }, { rosa: { dust: 1.5 } }, [], 'x']) {
        const kept = cleanFolk({ ...structuredClone(done.folk), gifts: bad });
        assert.ok(kept && !('gifts' in kept) && kept.done.includes(job.who), JSON.stringify(bad));
    }
});

test('a giver who went on to a map the player cannot go to yet is still helped where they were, for the grace time (bug hunt 6)', () => {
    // (Dusty: the Plaza from 11, the Mountains from 14; a level-12 player has no Mountains yet)
    let s = null, job = null;
    for (let seed = 1; seed < 300 && !job; seed++) {
        s = newSave(seed, paris(12));
        s.player.xp = playerXpFor(12);
        job = folkJobs(s, ctxAt(paris(12)).dateKey).dusty;
        if (job?.kind !== 'ask') job = null;
    }
    assert.ok(job, 'a day Dusty asks something');
    s.stacks = { ...s.stacks, [job.id]: job.n };
    const after = ctxAt(paris(14, 0) + 20 * 1000);
    assert.equal(folkWhere('dusty', after.now), 'mountains');
    const out = applyOp(s, { type: 'folkGive', who: 'dusty' }, after);
    assert.deepEqual(out.save.folk.done, ['dusty'], 'helped on the Plaza, where he was a moment ago');
    assert.throws(() => applyOp(s, { type: 'folkGive', who: 'dusty' }, ctxAt(paris(14, 0) + T.folk.graceMs + 1000)), /opens at level 16/, 'not once he is long gone');
});

test('one moving or a gift picked up sends nobody else off: their spot is their own beat\'s, unless it is taken (bug hunt 6)', () => {
    const t = Date.UTC(2026, 11, 30, 12);
    for (const map of ['outpost', 'plaza']) {
        const alone = folkSpot('pip', map, t);
        const far = GIFT_SPOTS[map].filter((p) => Math.hypot(p[0] - alone[0], p[1] - alone[1]) >= 60).slice(0, 6);
        assert.deepEqual(folkSpot('pip', map, t, far), alone, `${map}: others away from it change nothing`);
        assert.deepEqual(folkSpot('pip', map, t, far.slice(2)), alone, `${map}: nor a gift gone`);
    }
});

test('H10: a townsperson\'s window moves the view up over it, the scale as it is (rule 6), and back once it shuts', () => {
    const folk = readFileSync(new URL('../js/ui/folk.js', import.meta.url), 'utf8');
    const world = readFileSync(new URL('../js/ui/world.js', import.meta.url), 'utf8');
    const css = readFileSync(new URL('../css/folk.css', import.meta.url), 'utf8');
    // open: the window's room at the view's bottom, all of it if need be (least 0), again as it changes size
    assert.match(folk, /setBottom\?\.\(b\.height \? Math\.min\(v\.height, v\.bottom - b\.top \+ ROOM_GAP\) : 0, 0\)/);
    assert.match(folk, /world\(\)\.setPanel\(el, hush\);\s*unfit\(\);\s*panel = el;\s*fitRoom\(\);\s*if \(typeof ResizeObserver === 'function'\) \{ roomWatch = new ResizeObserver\(fitRoom\)/);
    // shut (its X, walked away, another window in its place, another map): the view as it was
    assert.match(folk, /function unfit\(\) \{[\s\S]*?if \(panel\) world\(\)\?\.setBottom\?\.\(0\);/);
    assert.match(folk, /function hush\(\) \{[\s\S]*?unfit\(\);[\s\S]*?\}/);
    assert.match(folk, /!panel\?\.isConnected \|\|/);
    // the room moves the view only: the scale comes from the view's own height, never from it
    const setBottom = world.slice(world.indexOf('setBottom(px, least = 0.5)'), world.indexOf('aim(point)'));
    assert.ok(setBottom.length > 100);
    assert.doesNotMatch(setBottom, /\bk = /);
    assert.match(world, /const viewHigh = \(\) => Math\.max\(view\.clientHeight - bottomRoom, view\.clientHeight \* bottomLeast, \(fh \+ 8\) \* k\) \/ k;/);
    assert.match(world, /const fit = Math\.min\(vw \/ seeW, \(vh - \(focusBox \? 0 : PLATE_PX\)\) \/ seeH\);/, 'the scale: from the view, not the room under a bar');
    // a phone held sideways: the window in one row, short enough to leave the hero room above it
    assert.match(css, /@media \(max-height: 520px\) and \(min-width: 560px\) \{\s*\.tailor\.folk \{ display: grid;/);
});
