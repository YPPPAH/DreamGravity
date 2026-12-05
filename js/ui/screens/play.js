// The cave: the Trail (you fight) and the Daily Hunt (you fight, once a day). The training ring: the
// Farm (Auto fights for XP and coins).
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { levelInfo, isMaxLevel, isCatchingUp } from '../../game/cards.js';
import { catchUpTop, winXp } from '../../game/player.js';
import { playOut } from '../../game/battle.js';
import { autoAction } from '../../game/ai.js';
import { stageInfo, stageEnemies, stageReward, dailyReward, farmXp, dailyEnemies } from '../../game/stages.js';
import { squadUnits, fightMs, teamUids } from '../../game/ops.js';
import { teamTabs } from './squad.js';
import { hashSeed } from '../../game/rng.js';
import { h, button, fill, icon, num } from '../dom.js';
import { dateKey } from '../platform.js';
import { createBoard, unitChip, replayMs } from '../board.js';
import { openBattle } from './battle.js';
import { packsText } from './packs.js';
import { coinsPerHour } from '../../game/idle.js';

let practiceStage = null;

/** The cave: the Trail, and the Daily Hunt. */
export function caveScreen(ui) {
    const sub = ui.route[1] === 'hunt' ? 'hunt' : 'trail';
    const tab = (id, label) => h('button', { type: 'button', class: `seg-b ${sub === id ? 'is-on' : ''}`, onClick: () => ui.go(id === 'trail' ? 'cave' : 'cave/hunt') }, label);
    const part = sub === 'hunt' ? daily(ui) : trail(ui);
    return { el: h('section', { class: 'screen play' }, h('div', { class: 'seg' }, tab('trail', 'Trail'), tab('hunt', 'Daily Hunt')), part.el) };
}

/** The training ring: the Farm. */
export function farmScreen(ui) {
    const part = farm(ui);
    return { el: h('section', { class: 'screen play' }, part.el), onTick: part.onTick, onSync: part.onSync, unmount: part.unmount };
}

// a battle starts on the server, so both sides are exactly what the server will check against
let starting = false;
async function fight(ui, op) {
    if (starting) return;
    starting = true;
    const r = await ui.ask(op);
    starting = false;
    if (r) openBattle(ui);
}

const noSquad = (ui) => h('div', { class: 'panel panel--call' }, h('p', { class: 'head' }, 'Your squad is empty'), button('Build a squad', () => ui.go('chest/squad'), { cls: 'btn--go' }));

function trail(ui) {
    const s = ui.store.save;
    const hasSquad = squadUnits(s).some(Boolean);
    const next = stageInfo(s.progress.cleared + 1);
    const reward = stageReward(next.n);
    if (!practiceStage || practiceStage > s.progress.cleared) practiceStage = s.progress.cleared;
    const stepper = h('div', { class: 'stepper' },
        button('-', () => { practiceStage = Math.max(1, practiceStage - 1); ui.refresh(); }, { disabled: practiceStage <= 1, title: 'Earlier stage' }),
        h('span', { class: 'stepper-n' }, `Stage ${practiceStage}`),
        button('+', () => { practiceStage = Math.min(s.progress.cleared, practiceStage + 1); ui.refresh(); }, { disabled: practiceStage >= s.progress.cleared, title: 'Later stage' }));
    return {
        el: h('div', null,
            hasSquad ? null : noSquad(ui),
            h('div', { class: 'panel' },
                h('p', { class: 'mode-when' }, `${T.elementNames[next.element]} area${next.lap > 1 ? `, lap ${next.lap}` : ''}`),
                h('h1', { class: 'title' }, `Stage ${next.n}`, next.boss ? h('span', { class: 'boss-tag' }, icon('elder', ''), ' Boss') : null),
                h('div', { class: 'chips-units' }, stageEnemies(next.n).filter(Boolean).map(unitChip)),
                hasSquad || teamUids(s).length ? teamTabs(ui) : null,
                h('p', { class: 'plain' }, `You play this one yourself. First win: ${packsText(reward.pack, reward.count)}.`),
                button('Fight', () => fight(ui, { type: 'startBattle', mode: 'trail' }), { cls: 'btn--go btn--big', disabled: !hasSquad })),
            s.progress.cleared ? h('div', { class: 'panel' },
                h('h2', { class: 'head' }, 'Stages you have beaten'),
                h('p', { class: 'plain' }, 'Fight one again to practise, with Auto if you like. It gives no pack. The Farm replays them for XP and coins.'),
                stepper,
                h('div', { class: 'row row--wrap' },
                    button('Practise', () => fight(ui, { type: 'startBattle', mode: 'trail', stage: practiceStage }), { disabled: !hasSquad }),
                    button('Farm it', () => { if (ui.act({ type: 'farm', on: false, stage: practiceStage })) ui.go('farm'); }))) : null),
    };
}

function daily(ui) {
    const s = ui.store.save;
    const today = dateKey();
    const done = s.daily.date === today && s.daily.done;
    const hasSquad = squadUnits(s).some(Boolean);
    return {
        el: h('div', null,
            hasSquad ? null : noSquad(ui),
            h('div', { class: 'panel' },
                h('p', { class: 'mode-when' }, 'Once a day'),
                h('h1', { class: 'title' }, 'Daily Hunt'),
                done ? h('p', { class: 'plain' }, 'You won today\'s hunt. A new one starts at midnight.')
                    : [h('div', { class: 'chips-units' }, dailyEnemies(s.seed, today, s.progress.cleared).map(unitChip)),
                        hasSquad || teamUids(s).length ? teamTabs(ui) : null,
                        h('p', { class: 'plain' }, `A random squad about as strong as your next stage. You play it yourself. A win gives ${packsText(dailyReward().pack, dailyReward().count)}${T.rewards.dailyBonus ? `, or ${T.rewards.dailyBonus.pct}% of the time ${packsText(T.rewards.dailyBonus.pack)} instead` : ''}. You can retry until you win.`)],
                button(done ? 'Done for today' : 'Fight', () => fight(ui, { type: 'startBattle', mode: 'daily' }), { cls: 'btn--go btn--big', disabled: done || !hasSquad }))),
    };
}

const STILL = -2;                        // what the Farm's board shows while the Farm is stopped

function farm(ui) {
    const s = ui.store.save;
    if (!s.progress.cleared) {
        return { el: h('div', { class: 'panel' },
            h('p', { class: 'plain' }, 'On the Farm, Auto replays a stage you have beaten, all the time, even with the game closed. Wins give XP and coins. Beat stage 1 on the Trail to open it.'),
            button('To the cave', () => ui.go('cave'), { cls: 'btn--go' })) };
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
    const fightNo = (no) => {
        if (!lengths.has(no)) {
            const save = ui.store.save;
            const sides = [squadUnits(save), stageEnemies(save.farm.stage)];
            const seed = hashSeed(save.seed, 'farm', no);
            const { events } = playOut({ seed, sides, policies: [autoAction, autoAction] });
            lengths.set(no, { ms: fightMs(events), events, sides, seed });
        }
        return lengths.get(no);
    };
    const rebase = () => {
        const save = ui.store.save;
        lengths.clear();                 // the squad may have levelled up: later fights are worked out again
        base = save.farm.on && squadUnits(save).some(Boolean) && save.farm.stage >= 1 ? { no: save.counters.farm, doneMs: save.farm.creditMs, at: performance.now() } : null;
    };

    const set = (on, st = stage) => { ui.act({ type: 'farm', on, stage: st }); };
    const drawLevels = () => {
        const save = ui.store.save;
        const top = catchUpTop(save);
        save.squad.forEach((slot, i) => {
            const card = save.cards[slot.c];
            if (!card || !levels[i]) return;
            const lv = levelInfo(card.xp);
            const max = isMaxLevel(card);
            levels[i].title = max ? `Level ${lv.level}, its highest` : `Level ${lv.level}: ${num(lv.into)}/${num(lv.need)} XP`;
            fill(levels[i],
                h('span', { class: 'unit-lv' }, `LV ${lv.level}`),
                h('span', { class: `xp-bar ${max ? 'is-max' : ''}`.trim() }, h('span', { class: 'xp-fill', style: { width: max ? '100%' : `${Math.round(lv.into * 100 / lv.need)}%` } }), max ? h('span', { class: 'xp-max' }, 'MAX') : null),
                // a card below the player's highest level catches up: its Farm XP counts several times
                isCatchingUp(card, top) ? h('span', { class: 'catchup-tag', title: `Catching up: Farm XP x${T.catchUp.xpPct / 100} until it is level ${Math.min(top, T.level.max[CARDS[card.id].rarity] ?? top)}` }, `x${T.catchUp.xpPct / 100}`) : null);
        });
    };
    // "12 games won in stage 3": the count starts again when the stage is changed
    const drawStatus = () => {
        const f = ui.store.save.farm;
        fill(status, h('strong', null, num(f.wins)), ` ${f.wins === 1 ? 'game' : 'games'} won in stage ${num(f.stage || stage)}`);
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
            squad.some(Boolean) ? null : noSquad(ui),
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
