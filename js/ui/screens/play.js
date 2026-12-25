// The training ring: the Farm (Auto fights for XP and coins). (The Cave's fights are played in the Cave
// itself: js/ui/cave.js.)
import { levelInfo, isMaxLevel, gainFarmXp } from '../../game/cards.js';
import { boosted, boostOn, treasurePct } from '../../game/event.js';
import { now } from '../platform.js';
import { winXp } from '../../game/player.js';
import { playOut } from '../../game/battle.js';
import { autoAction } from '../../game/ai.js';
import { stageEnemies, farmXp } from '../../game/stages.js';
import { squadUnits, fightMs, farmSidesAt, farmBoostsAt } from '../../game/ops.js';
import { hashSeed } from '../../game/rng.js';
import { h, button, fill, icon, num } from '../dom.js';
import { t as say } from '../../lang/index.js';
import { createBoard, replayMs } from '../board.js';
import { coinsPerHour } from '../../game/idle.js';

/** The training ring: the Farm. */
export function farmScreen(ui) {
    const part = farm(ui);
    return { el: h('section', { class: 'screen play' }, part.el), onTick: part.onTick, onSync: part.onSync, unmount: part.unmount };
}

const STILL = -2;                        // what the Farm's board shows while the Farm is stopped

function farm(ui) {
    const s = ui.store.save;
    if (!s.progress.cleared) {
        return { el: h('div', { class: 'panel' },
            h('p', { class: 'plain' }, 'On the Farm, Auto replays a stage you have beaten, all the time, even with the game closed. Wins give XP and coins. Beat stage 1 in the Cave to open it.'),
            button('To the cave', () => { ui.go(null); ui.travel('cave'); }, { cls: 'btn--go' })) };
    }
    const stage = s.farm.stage || s.progress.cleared;
    const squad = squadUnits(s);
    const status = h('p', { class: 'farm-won', role: 'status' });
    const levels = s.squad.map(() => h('span', { class: 'unit-xp' }));     // one for each squad place: it sits in that creature's tile on the board
    const under = (u) => (u.side === 0 ? levels[u.slot] : null);
    const arena = h('div', { class: 'farm-arena' });
    let token = 0;
    // The Farm really runs on the server, which answers every half minute. Between answers the board
    // plays the fights that are going on there: the same seeds, at the pace they take.
    // A fight on the board is always played to its end. Nothing cuts it short: not the clock moving on
    // to the next fight, not an answer from the server. Only then does the board take up the fight
    // that is going on by then.
    let base = null;                     // { no, doneMs, at }: where the server was at its last answer
    let showing = -1;
    let playing = false;                 // a fight is being played on the board
    const lengths = new Map();           // fight number -> { ms, events, sides }
    let boosts = null;                   // Fury and the dishes running when `lengths` was worked out
    const fightNo = (no) => {
        const save = ui.store.save, t = now(), on = farmBoostsAt(save, t);
        if (on !== boosts) { lengths.clear(); boosts = on; }     // (a boost started or ended: the server's fights change)
        if (!lengths.has(no)) {
            // (the sides the server fights with: with Fury and the dishes while they run, js/game/ops.js farmPending)
            const sides = farmSidesAt(save, t) || [squadUnits(save), stageEnemies(save.farm.stage)];
            const seed = hashSeed(save.seed, 'farm', no);
            const { events, state } = playOut({ seed, sides, policies: [autoAction, autoAction] });
            lengths.set(no, { ms: fightMs(events), events, sides, seed, won: state.winner === 0 });
        }
        return lengths.get(no);
    };
    const rebase = () => {
        const save = ui.store.save;
        lengths.clear();                 // the squad may have levelled up: later fights are worked out again
        base = save.farm.on && squadUnits(save).some(Boolean) && save.farm.stage >= 1 ? { no: save.counters.farm, doneMs: save.farm.creditMs, at: performance.now() } : null;
    };

    const set = (on, st = stage) => { ui.act({ type: 'farm', on, stage: st }); };
    // Fights won on the board that the server has not paid yet (its answer comes up to half a minute
    // later): the levels and the count show them at once, as the server will (js/game/ops.js farmRun).
    const wonHere = new Set();           // fight numbers
    const ahead = () => {
        const done = ui.store.save.counters.farm;
        for (const n of wonHere) if (n < done) wonHere.delete(n);       // paid by now: in the save itself
        return wonHere.size;
    };
    const drawLevels = () => {
        const save = ui.store.save;
        const wins = ahead();
        const xp = wins ? boosted(farmXp(save.farm.stage || stage) * wins, 'study', boostOn(save, 'study', now()) ? 1 : 0, treasurePct(save, 'xpPct', now())) : 0;
        save.squad.forEach((slot, i) => {
            const real = save.cards[slot.c];
            if (!real || !levels[i]) return;
            const card = { ...real };
            gainFarmXp(card, xp);
            const lv = levelInfo(card.xp);
            const max = isMaxLevel(card);
            levels[i].title = max ? say('Level {n}, its highest', { n: lv.level }) : say('Level {n}: {into}/{need} XP', { n: lv.level, into: num(lv.into), need: num(lv.need) });
            fill(levels[i],
                h('span', { class: 'unit-lv' }, `LV ${lv.level}`),
                h('span', { class: `xp-bar ${max ? 'is-max' : ''}`.trim() }, h('span', { class: 'xp-fill', style: { width: max ? '100%' : `${Math.round(lv.into * 100 / lv.need)}%` } }), max ? h('span', { class: 'xp-max' }, 'MAX') : null));
        });
    };
    // "12 games won in stage 3": the count starts again when the stage is changed
    const drawStatus = () => {
        const f = ui.store.save.farm;
        const wins = f.wins + ahead();
        fill(status, h('strong', null, num(wins)), ` ${wins === 1 ? 'game' : 'games'} won in stage ${num(f.stage || stage)}`);
    };
    const watch = () => {
        if (!arena.isConnected) return;                  // the screen is not on the page yet
        if (!base) {                                     // stopped: the squad stands ready, so each level has its creature
            const save = ui.store.save;
            if (showing === STILL || !squadUnits(save).some(Boolean)) return;
            showing = STILL;
            playing = false;
            token++;
            const board = createBoard(replayStart({ sides: [squadUnits(save), stageEnemies(stage)] }), { under });
            board.log('Stopped');
            fill(arena, board.el);
            return;
        }
        if (playing) return;                             // the fight on the board goes on to its end
        let left = base.doneMs + performance.now() - base.at;
        let no = base.no;
        for (let guard = 0; guard < 500 && left >= fightNo(no).ms; guard++) left -= fightNo(no++).ms;
        const fight = fightNo(no);
        if (no === showing) return;                      // played to its end already: the pause before the next one
        showing = no;
        playing = true;
        const mine = ++token;
        const board = createBoard(replayStart(fight), { under });
        fill(arena, board.el);
        arena.dataset.fight = String(no);
        arena.dataset.ended = '0';
        // The pace is fitted to the fight: all its pauses, added up, into the time it has left, with a
        // short rest at the end. (Counting only its moves, as was done before, came out too slow for a
        // fight with many hits to a move, and its end was never seen.)
        const room = Math.max(1000, (fight.ms - left) * 0.85);
        board.play(fight.events, { speed: Math.max(0.5, replayMs(fight.events) / room), alive: () => mine === token && arena.isConnected }).then(() => {
            if (mine !== token) return;                  // stopped, or the screen is gone
            arena.dataset.ended = '1';
            playing = false;
            if (fight.won && no >= ui.store.save.counters.farm) { wonHere.add(no); drawLevels(); drawStatus(); }
            watch();
        });
    };

    rebase();
    drawLevels();
    drawStatus();
    // the board can only start playing once this screen is on the page
    requestAnimationFrame(() => watch());

    return {
        el: h('div', null,
            // (noSquad went with the old menu: the Farm's own words for an empty squad)
            squad.some(Boolean) ? null : h('p', { class: 'panel plain' }, 'Put a creature in your squad first.'),
            h('div', { class: 'panel' },
                h('p', { class: 'mode-when' }, s.farm.on ? 'Running, also while you are away' : 'Stopped'),
                status,
                h('p', { class: 'farm-rates' },
                    h('span', { title: 'XP for each squad card, per win' }, icon('xp', 'XP'), ` ${num(farmXp(stage))} a win`),
                    h('span', { title: 'XP for your own level, per win' }, icon('pxp', 'Your XP'), ` ${num(winXp.farm(stage))} a win`),
                    h('span', { title: 'Coins for an hour of wins' }, icon('coin', 'Coins'), ` ${num(coinsPerHour(stage))} an hour`)),
                h('div', { class: 'stepper' },
                    button('-', () => set(s.farm.on, stage - 1), { disabled: stage <= 1, title: 'Earlier stage' }),
                    h('span', { class: 'stepper-n' }, `Stage ${stage}`),
                    button('+', () => set(s.farm.on, stage + 1), { disabled: stage >= s.progress.cleared, title: 'Later stage' }),
                    button('Max', () => set(s.farm.on, s.progress.cleared), { disabled: stage >= s.progress.cleared, title: 'The highest stage you have beaten' })),
                button(s.farm.on ? 'Stop' : 'Start', () => set(!s.farm.on), { cls: s.farm.on ? 'btn--big' : 'btn--go btn--big', disabled: !squad.some(Boolean) })),
            arena),
        onTick() { watch(); },
        onSync() {
            const f = ui.store.save.farm;
            // the stage or the switch changed (here or on another device): draw the screen again
            if (f.on !== s.farm.on || (f.stage || 0) !== (s.farm.stage || 0)) { ui.refresh(); return; }
            rebase();
            drawStatus();
            drawLevels();
            watch();
        },
        unmount() { token++; },
    };
}

/** The opening position of a fight, for the board to start from. */
function replayStart(fight) {
    const units = [];
    fight.sides.forEach((specs, side) => {
        for (let slot = 0; slot < 3; slot++) {
            const u = specs[slot];
            units.push(u ? { ...u, id: side * 3 + slot, side, slot, hp: u.maxHp, shield: 0, charge: 0, statuses: [] } : null);
        }
    });
    return { units, active: null, round: 1, winner: null };
}
