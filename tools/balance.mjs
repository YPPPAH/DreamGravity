// Balance and progression report. Run it after changing js/data/tuning.js or js/data/cards.js.
//   node tools/balance.mjs [early] [mirror] [journey] [blocks]      (no argument = everything)
//
// early    how a brand-new squad does on the first stages, played carefully and on Auto
// mirror   how often each creature's side wins even fights (should be near 50%)
// journey  a scripted player over 30 days who leaves the Farm running, using the game's real ops
// blocks   how the farming needed per block of five stages grows up to stage 100
// forest   one creature against the Forest's wild ones, ring by ring, and its coins an hour against the Farm's
import { T, RARITY } from '../js/data/tuning.js';
import { CARDS, CARD_IDS } from '../js/data/cards.js';
import { makeRng } from '../js/game/rng.js';
import { levelOf, totalXpFor, unitOf, wildUnit, xpForNext, qualityOf, evenQuality } from '../js/game/cards.js';
import { playOut, replay } from '../js/game/battle.js';
import { autoAction, carefulAction } from '../js/game/ai.js';
import { stageEnemies, stageInfo, stageMult, farmXp } from '../js/game/stages.js';
import { newSave } from '../js/game/save.js';
import { applyOp, squadUnits, squadUids } from '../js/game/ops.js';
import { coinsPerHour } from '../js/game/idle.js';
import { playerLevel } from '../js/game/player.js';
import { openPacks, shopLeft, shopPrice } from '../js/game/shop.js';
import { awayUids, returnsAt } from '../js/game/expeditions.js';

const want = process.argv.slice(2);
const on = (name) => !want.length || want.includes(name);
const CREATURES = CARD_IDS.filter((id) => CARDS[id].kind === 'creature');
const pct = (x) => `${Math.round(x * 100)}%`.padStart(4);
const H = 3600 * 1000;
const T0 = 1_800_000_000_000;
const PACK = T.rewards.pack;                 // the pack the game pays in, which is also the one for sale

function winRate(sidesOf, policy, n, seed0 = 0) {
    let wins = 0;
    for (let i = 0; i < n; i++) {
        if (playOut({ seed: seed0 + i, sides: sidesOf(i), policies: [policy, autoAction] }).state.winner === 0) wins++;
    }
    return wins / n;
}

// ------------------------------------------------------------------ early game
function starterSquad(seed, extraPacks = 0) {
    let save = newSave(seed, T0);
    save.packs[PACK] = 1 + extraPacks;
    for (let i = 0; i <= extraPacks; i++) save = applyOp(save, { type: 'openPack', pack: PACK }, { now: T0 }).save;
    save = applyOp(save, { type: 'autoSquad' }, { now: T0 }).save;
    return squadUnits(save);
}

if (on('early')) {
    console.log('\nEARLY GAME: a new squad at level 1 (targets with care: stage 1 about 90%, stage 2 about 70%, stage 3 about 45%, stage 5 under 10%)');
    console.log('stage  mult   careful  auto   | with 3 more packs: careful  auto');
    const n = 400;
    for (const stage of [1, 2, 3, 4, 5, 6]) {
        const foes = stageEnemies(stage);
        const row = [0, 3].map((extra) => [carefulAction, autoAction].map((p) => winRate((i) => [starterSquad(1000 + i, extra), foes], p, n)));
        console.log(`${String(stage).padStart(5)}  ${stageMult(stage).toFixed(2)}   ${pct(row[0][0])}    ${pct(row[0][1])}   |                    ${pct(row[1][0])}    ${pct(row[1][1])}`);
    }
}

// ------------------------------------------------------------------ mirror matches
if (on('mirror')) {
    console.log('\nMIRROR MATCHES: random squads of fresh creatures, Auto against Auto, each side going first half the time');
    const rng = makeRng(31337);
    const stat = Object.fromEntries(CREATURES.map((id) => [id, { games: 0, wins: 0 }]));
    let firstWins = 0;
    const n = 6000;
    for (let i = 0; i < n; i++) {
        const ids = [rng.shuffle(CREATURES).slice(0, 3), rng.shuffle(CREATURES).slice(0, 3)];
        const first = i % 2;
        const winner = playOut({ seed: i, sides: ids.map((list) => list.map((id) => wildUnit(id))), first, policies: [autoAction, autoAction] }).state.winner;
        if (winner === first) firstWins++;
        ids.forEach((list, side) => list.forEach((id) => { stat[id].games++; if (winner === side) stat[id].wins++; }));
    }
    console.log(`the side that moves first wins ${pct(firstWins / n)}`);
    const rows = CREATURES.map((id) => [id, stat[id].wins / stat[id].games]).sort((a, b) => b[1] - a[1]);
    for (const [id, r] of rows) {
        const { name, element, rarity, base } = CARDS[id];
        console.log(`  ${name.padEnd(16)} ${element.padEnd(6)} ${rarity.padEnd(9)} ${String(base.damage).padStart(2)}/${String(base.health).padEnd(3)} ${pct(r)} ${'#'.repeat(Math.round(r * 40))}`);
    }
    // a rarer creature should win more often, and creatures of one rarity should be close to each other
    console.log('by rarity (a rarer creature should win more; within a rarity the spread should stay under 12 points):');
    for (const rarity of T.rarities.map((r) => r.id)) {
        const mine = rows.filter(([id]) => CARDS[id].rarity === rarity).map(([, r]) => r);
        if (!mine.length) continue;
        const avg = mine.reduce((a, b) => a + b, 0) / mine.length;
        console.log(`  ${RARITY[rarity].name.padEnd(9)} ${String(mine.length).padStart(2)} creatures  average ${pct(avg)}  from ${pct(Math.min(...mine))} to ${pct(Math.max(...mine))}`);
    }
}

// ------------------------------------------------------------------ a scripted player
const rollValue = (card) => qualityOf(card);

function journey({ seed, days, sessions = 2, log = false }) {
    let save = newSave(seed, T0);
    let wall = T0;
    const ctx = () => ({ now: wall, dateKey: `day${Math.floor((wall - T0) / (24 * H))}` });
    const op = (o) => { const r = applyOp(save, o, ctx()); save = r.save; return r.result; };
    const stats = { packs: 0, items: 0, attempts: 0 };
    const kind = (uid) => CARDS[save.cards[uid].id].kind;
    const busyNow = () => new Set([...squadUids(save), ...awayUids(save)]);

    const manage = () => {
        op({ type: 'autoSquad' });
        // a better roll of a squad card takes its place and eats the old copy, so the level carries over
        for (let slot = 0; slot < 3; slot++) {
            for (const role of ['c', 'e', 'b']) {
                const uid = save.squad[slot][role];
                if (!uid) continue;
                const mine = save.cards[uid];
                const busy = busyNow();
                const better = Object.entries(save.cards)
                    .filter(([u, c]) => c.id === mine.id && !busy.has(u) && rollValue(c) > rollValue(mine))
                    .sort((a, b) => rollValue(b[1]) - rollValue(a[1]))[0];
                if (better) {
                    op({ type: 'setSquad', slot, role, uid: better[0] });
                    op({ type: 'feed', target: better[0], fodder: [uid] });
                }
            }
        }
        // spare creatures go on the longest expedition while there is room
        while (save.expeditions.length < T.expedition.slots) {
            const busy = busyNow();
            const spare = Object.keys(save.cards).filter((u) => kind(u) === 'creature' && !busy.has(u)).sort((a, b) => save.cards[b].at - save.cards[a].at).slice(0, T.expedition.maxCards);
            if (!spare.length) break;
            op({ type: 'startExpedition', tier: T.expedition.tiers.at(-1).id, cards: spare });
        }
        // other spare copies (not the best roll of their design) feed the lowest squad creature
        const busy = busyNow();
        const best = {};
        for (const [u, c] of Object.entries(save.cards)) if (!best[c.id] || rollValue(c) > rollValue(save.cards[best[c.id]])) best[c.id] = u;
        const fodder = Object.keys(save.cards).filter((u) => !busy.has(u) && best[save.cards[u].id] !== u);
        const eaters = save.squad.map((s) => s.c).filter(Boolean);
        if (fodder.length && eaters.length) {
            const target = eaters.sort((a, b) => save.cards[a].xp - save.cards[b].xp)[0];
            op({ type: 'feed', target, fodder });
        }
        op({ type: 'autoSquad' });
    };

    const openAll = () => {
        for (const e of [...save.expeditions]) if (returnsAt(e) <= wall) stats.items += op({ type: 'claimExpedition', no: e.no }).cards.length;
        // coins go on the best pack the Shop sells at the player's level, as soon as there are enough for one, while the week's stock lasts
        const best = () => openPacks(save).filter((id) => shopLeft(save, id, wall) > 0 && save.coins >= shopPrice(save, id, ctx().dateKey)).sort((a, b) => T.packs[b].price - T.packs[a].price)[0];
        for (let id = best(); id; id = best()) op({ type: 'buyPack', pack: id });
        for (const pack of Object.keys(T.packs)) {
            while (save.packs[pack] > 0) { op({ type: 'openPack', pack }); stats.packs++; }
        }
        manage();
    };

    const battle = (mode) => {
        op({ type: 'startBattle', mode });
        stats.attempts++;
        for (;;) {
            const r = replay({ ...save.battle, enemy: autoAction });
            if (r.state.winner != null) break;
            op({ type: 'battleAction', action: carefulAction(r.state) });
        }
        return op({ type: 'finishBattle' });
    };

    const push = () => {
        for (;;) {
            let won = false;
            for (let attempt = 0; attempt < 2 && !won; attempt++) won = battle('trail').won;
            if (!won) return;
            openAll();
        }
    };

    // the highest beaten stage the squad wins on Auto nearly every time is where the Farm is left running
    const setFarm = () => {
        const squad = squadUnits(save);
        for (let stage = save.progress.cleared; stage >= 1; stage--) {
            let wins = 0;
            for (let i = 0; i < 4; i++) if (playOut({ seed: 9000 + i, sides: [squad, stageEnemies(stage)], policies: [autoAction, autoAction] }).state.winner === 0) wins++;
            if (wins >= 3) { op({ type: 'farm', on: true, stage }); return; }
        }
    };

    const rows = [];
    openAll();
    for (let day = 1; day <= days; day++) {
        for (let s = 0; s < sessions; s++) {
            const sessionStart = T0 + (day - 1) * 24 * H + s * (24 / sessions) * H;
            if (sessionStart > wall) wall = sessionStart;
            op({ type: 'tick', wall, visible: true });                    // what the Farm did since the last visit
            op({ type: 'dismissAway' });
            openAll();
            if (!(save.daily.date === ctx().dateKey && save.daily.done)) battle('daily');
            openAll();
            push();
            setFarm();
        }
        const levels = save.squad.map((slot) => (slot.c ? levelOf(save.cards[slot.c].xp) : 0));
        rows.push({ day, cleared: save.progress.cleared, level: playerLevel(save) });
        if (log) console.log(`  day ${String(day).padStart(2)}: stage ${String(save.progress.cleared).padStart(3)}   squad levels ${levels.join('/').padEnd(11)} player LV ${String(playerLevel(save)).padStart(2)} (${Math.round(save.player.xp / 1000)}k, farm fights ${save.counters.farm})   found ${String(Object.keys(save.index).length).padStart(2)}/${CARD_IDS.length}   packs ${String(stats.packs).padStart(3)}   items ${String(stats.items).padStart(3)}   coins ${save.coins}`);
    }
    return rows;
}

if (on('journey')) {
    console.log('\nJOURNEY: a scripted player who opens the game twice a day and leaves the Farm running (targets: about stage 10 after day 1, 25 to 30 after day 7, about 50 after day 30)');
    const seeds = [11, 22, 33];
    const runs = seeds.map((seed, i) => journey({ seed, days: 30, log: i === 0 }));
    console.log('  across ' + seeds.length + ' players:');
    for (const day of [1, 2, 3, 5, 7, 10, 14, 21, 30]) {
        const stages = runs.map((r) => r[day - 1].cleared);
        console.log(`  day ${String(day).padStart(2)}: stage ${stages.join(', ')}   player level ${runs.map((r) => r[day - 1].level).join(', ')}`);
    }
    console.log('\n  the same player with other habits (stage after day 1 / 7 / 30):');
    for (const [label, opts] of [['once a day', { sessions: 1 }], ['four times a day', { sessions: 4 }]]) {
        const r = journey({ seed: 11, days: 30, ...opts });
        console.log(`  ${label.padEnd(18)} ${r[0].cleared} / ${r[6].cleared} / ${r[29].cleared}   player level ${r[0].level} / ${r[6].level} / ${r[29].level}`);
    }
}

// ------------------------------------------------------------------ growth of the grind
function referenceSquad(level) {
    const card = (id, n = 1) => ({ id, n, q: evenQuality(id, 50), xp: totalXpFor(level), at: 0 });
    return [
        unitOf(card('river_otter'), card('coral_shield'), card('tide_blessing')),
        unitOf(card('wild_boar'), card('oak_club'), card('root_blessing')),
        unitOf(card('gale_hawk'), card('torch'), card('gale_blessing')),
    ];
}

if (on('blocks')) {
    console.log('\nBLOCKS: the level a fully equipped squad needs at each boss, played with care, and the Farm time between bosses');
    console.log('  trend  = average over 10 random boss line-ups at that stage\'s strength (the curve itself, never falling)');
    console.log('  actual = the line-up the Trail really has there, for one squad that never changes');
    console.log('stage  mult   trend level  minutes of Farm for this block  vs block before   actual level');
    const rng = makeRng(2718);
    const lineUp = (n) => {
        const home = stageInfo(n).element;
        const [a, b] = rng.shuffle(T.elements.filter((el) => el !== home));
        const of = (el) => rng.pick(CREATURES.filter((id) => CARDS[id].element === el));
        return [of(a), of(home), of(b)];
    };
    const need = (foes, from) => {
        let L = Math.max(1, Math.floor(from));
        while (winRate(() => [referenceSquad(L), foes], carefulAction, 4, 500) < 0.5) L += Math.max(1, Math.round(L * 0.03));
        return L;
    };
    let prevTrend = 1;
    let prevMinutes = null;
    let worst = 0;
    let most = 0;
    for (let stage = 5; stage <= 100; stage += 5) {
        const mult = stageMult(stage);
        const levels = Array.from({ length: 10 }, () => need([null, wildUnit(lineUp(stage)[1], mult, { elder: true }), null], prevTrend * 0.6));
        const trend = Math.max(prevTrend, Math.round(levels.reduce((a, b) => a + b, 0) / levels.length));
        const actual = need(stageEnemies(stage), prevTrend * 0.6);
        const xpPerMinute = 3 * farmXp(Math.max(1, stage - 4));     // about three fights a minute
        const minutes = Math.max(0, totalXpFor(trend) - totalXpFor(prevTrend)) / xpPerMinute;
        const ratio = prevMinutes ? minutes / prevMinutes : null;
        if (ratio && stage > 15) worst = Math.max(worst, ratio);
        if (stage > 10) most = Math.max(most, actual / trend);
        console.log(`${String(stage).padStart(5)}  ${mult.toFixed(2).padStart(5)}  ${String(trend).padStart(8)}     ${minutes.toFixed(0).padStart(10)}                     ${(ratio ? 'x' + ratio.toFixed(2) : '').padEnd(8)}        ${String(actual).padStart(5)}  (${actual >= trend ? '+' : ''}${Math.round((actual / trend - 1) * 100)}%)`);
        prevTrend = trend;
        prevMinutes = minutes;
    }
    console.log(`largest step in Farm time from one block to the next after stage 15: x${worst.toFixed(2)} (target: under 2)`);
    console.log(`hardest real boss after stage 10 compared with the trend: ${Math.round((most - 1) * 100)}% more levels`);
    console.log(`for scale: level 2 costs ${xpForNext(1)} XP, level 50 costs ${xpForNext(49)}; coins per hour at stage 0/10/30/50: ${[0, 10, 30, 50].map((n) => Math.round(coinsPerHour(n))).join('/')}`);
}

// ------------------------------------------------------------------ the Forest
if (on('forest')) {
    const { wildAt, SPOTS, levelMult, stageOfLevel, fallingPct } = await import('../js/game/forest.js');
    const F = T.forest;
    const FIGHTS_AN_HOUR = 120;            // a walk to the next creature and a fight: about half a minute each
    const pool = CREATURES.filter((id) => ['uncommon', 'rare'].includes(CARDS[id].rarity));
    console.log('\n== The Forest: one creature (fresh rolls, uncommon or rare) against the wild ones ==');
    console.log(`(${FIGHTS_AN_HOUR} fights an hour, all in one ring; the Farm at the stage of the same level, for comparison)`);
    console.log('card lv   ring   wins   coins/h   Farm coins/h   Junk/h at player lv 10 / 30   packs/h at 10 / 30');
    for (const cardLv of [1, 10, 20, 30, 40]) {
        for (let ring = 0; ring < F.rings.length; ring++) {
            const spots = SPOTS.filter((s) => s.ring === ring).map((s) => s.spot);
            let wins = 0;
            let coins = 0;
            const n = 400;
            for (let i = 0; i < n; i++) {
                const wild = wildAt(spots[i % spots.length], i);
                const me = wildUnit(pool[i % pool.length], levelMult(cardLv));
                if (playOut({ seed: 7000 + i, sides: [[me], [wild.unit]], policies: [autoAction, autoAction] }).state.winner === 0) {
                    wins++;
                    coins += Math.round(F.coinBase + F.coinPerLevel * wild.level);
                }
            }
            const winsH = FIGHTS_AN_HOUR * wins / n;
            const coinsH = FIGHTS_AN_HOUR * coins / n;
            const farm = coinsPerHour(stageOfLevel(cardLv));
            const per = (rule, lv) => (winsH * fallingPct(rule, lv) / 100).toFixed(1);
            console.log(`${String(cardLv).padStart(7)}   ${['outer', 'middle', 'inner'][ring].padEnd(6)} ${pct(wins / n)}   ${String(Math.round(coinsH)).padStart(7)}   ${String(Math.round(farm)).padStart(12)}   ${per(F.junk, 10).padStart(13)} / ${per(F.junk, 30).padEnd(10)}   ${per(F.pack, 10).padStart(9)} / ${per(F.pack, 30)}`);
        }
    }
}
