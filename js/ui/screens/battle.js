// A Cave battle, played on the map: the fighters stand in the arena (js/ui/arena.js) and a panel under
// the world holds the moves. The player picks Attack or the ability and a target; each button says the
// move in one line, and nothing tells what it will do before it is made. A strip shows who acts now and
// next (js/game/preview.js). The battle's speed is chosen in the settings. Every choice is
// recorded through the store, so closing the page in the middle loses nothing (the Cave plays it on
// from where it was: js/ui/cave.js).
import { T } from '../../data/tuning.js';
import { applyAction, createBattle, legalActions, replay } from '../../game/battle.js';
import { autoAction } from '../../game/ai.js';
import { beatenBy, moveLine } from '../../game/describe.js';
import { upcoming } from '../../game/preview.js';
import { stageInfo } from '../../game/stages.js';
import { h, button, fill, icon, num, pix, wait, setText } from '../dom.js';
import { t } from '../../lang/index.js';
import { unitLabel } from '../board.js';
import { createArena } from '../arena.js';
import { elementIcons } from '../elements.js';
import { packImg, packsText } from './packs.js';
import { dustIcon } from './magic.js';
import { helperWinLine } from '../lend.js';

const TURN_PAUSE = 650;                  // ms the strip holds still after each move, so the order can be followed

/**
 * Plays the battle in the save on the map. `world`: the world it stands in; `foes`, `mine`: where each
 * side stands. @returns a promise kept when the player has closed it (won, lost or given up), with what
 * they chose next: 'next' (the next stage, after a win), 'retry' (the same fight, after a loss) or null
 */
export function runBattle(ui, { world, foes, mine }) {
    const b = ui.store.save.battle;
    if (!b) return Promise.resolve();
    // Auto is only for stages already beaten: new stages, bosses and the Daily Hunt are played by hand
    const autoAllowed = b.mode === 'trail' && b.stage <= ui.store.save.progress.cleared;
    let state = replay({ ...b, enemy: autoAction }).state;
    let mode = 'attack';                 // what a tap on an enemy does: 'attack' or 'ability'
    let locked = true;
    let auto = false;
    let open = true;
    const speed = ui.store.save.settings.speed === 2 ? 2 : 1;
    let done;
    const closed = new Promise((r) => { done = r; });

    const title = b.mode === 'daily' ? 'Daily Hunt'
        : b.mode === 'deep' ? `The Deep, stage ${b.stage}${b.stage % T.deep.bossEvery === 0 ? ' (boss)' : ''}`
        : `Stage ${b.stage}${stageInfo(b.stage).boss ? ' (boss)' : ''}${autoAllowed ? ', practice' : ''}`;
    const feed = h('div', { class: 'battle-feed' });
    const bar = h('div', { class: 'battle-bar' });
    const info = h('div', { class: 'battle-info' });
    const strip = h('div', { class: 'turn-strip', 'aria-label': 'Who acts next' });
    const roundEl = h('span', { class: 'battle-round' });
    const panel = h('div', { class: 'battle battle-panel' },
        h('div', { class: 'battle-head' }, h('h2', { class: 'head' }, title), roundEl,
            button('Give up', () => giveUp(), { cls: 'btn--quiet btn--tiny' })),
        h('div', { class: 'battle-now' }, strip, feed), bar, info);
    const arena = createArena(world.layer(), state, { foes, mine, onPick: (id) => pick(id), feed });
    world.setPanel(panel);

    function close(then = null) {
        if (!open) return;
        open = false;
        arena.close();
        world.setPanel(null);
        done(then);
    }

    function head(moved = false) {
        setText(roundEl, `Round ${state.round}`);
        drawStrip(moved);
    }

    /** Who acts now and next: small faces, the one acting now first and larger. `moved`: it slides on a step. */
    function drawStrip(moved = false) {
        const ids = state.winner == null ? upcoming(state, 6) : [];
        strip.classList.remove('is-moving');
        if (moved) { void strip.offsetWidth; strip.classList.add('is-moving'); }
        fill(strip, ...ids.map((id, i) => {
            const u = state.units[id];
            return h('span', { class: `ts-face ${u.side === 0 ? 'is-mine' : 'is-foe'} ${i === 0 ? 'is-now' : ''}`.trim(), title: unitLabel(u) },
                pix(`assets/mini/${u.cardId}.png`, unitLabel(u)));
        }));
    }

    /** A move's button: its name (and charge), and under it what it does in one line. */
    const moveBtn = (label, line, onClick, { on = false, disabled = false } = {}) => button(
        [h('span', { class: 'mv-name' }, ...label), h('span', { class: 'mv-line' }, line)], onClick,
        { cls: `btn--move ${on ? 'btn--go is-on' : ''}`.trim(), disabled });



    function prompt() {
        head();
        arena.sync(state);
        if (state.winner != null) return;
        const u = state.units[state.active];
        const legal = legalActions(state);
        const canAbility = legal.some((a) => a.type === 'ability');
        if (mode === 'ability' && !canAbility) mode = 'attack';
        const targets = legal.filter((a) => a.type === mode && a.target != null).map((a) => a.target);
        arena.setTargets(targets);
        const left = u.cost - u.charge;
        const pips = h('span', { class: 'mv-pips' }, ...Array.from({ length: u.cost }, (_, i) => h('i', { class: i < u.charge ? 'is-full' : '' })));
        const set = (next) => () => { mode = next; prompt(); };
        const none = u.ability.target === 'none';
        fill(bar,
            moveBtn([icon('dmg', ''), ' Attack'], moveLine(null), set('attack'), { on: mode === 'attack' }),
            moveBtn([u.ability.name, ' ', pips], canAbility ? moveLine(u.ability) : `Ready in ${left} ${left === 1 ? 'turn' : 'turns'}`,
                () => { if (mode === 'ability' && none) act({ type: 'ability', target: null }); else set('ability')(); },
                { on: mode === 'ability', disabled: !canAbility }),
            autoAllowed ? button('Auto', () => { auto = true; step(); }, { cls: 'btn--quiet' }) : null);
        const hint = mode === 'ability' && none ? t('{ability} needs no target: use it, or choose Attack.', { ability: u.ability.name })
                : mode === 'ability' ? t('Tap an enemy to use {ability} on it.', { ability: u.ability.name })
                    : canAbility ? t("{name}'s turn: tap an enemy to attack it, or choose {ability}.", { name: u.name, ability: u.ability.name })
                        : t("{name}'s turn: tap an enemy to attack it.", { name: u.name });
        fill(info, h('p', { class: 'battle-hint' }, hint),
            mode === 'ability' && none ? button(t('Use {ability}', { ability: u.ability.name }), () => act({ type: 'ability', target: null }), { cls: 'btn--go' }) : null);
    }

    function pick(id) {
        if (locked || state.winner != null) return;
        const action = { type: mode, target: id };
        if (!legalActions(state).some((a) => a.type === action.type && a.target === id)) {
            const u = state.units[id];
            if (u.side === 0 || u.hp <= 0 || (mode === 'ability' && state.units[state.active].ability.target === 'none')) return;     // (one of yours, or one that is down: nothing to say)
            ui.toast('An enemy is guarding. It has to be targeted first.');
            return;
        }
        act(action);
    }

    async function run(action) {
        const r = applyAction(state, action);
        const before = state;
        state = r.state;
        arena.setTargets([]);
        arena.sync({ ...before, active: null });      // keep the picture as it was while the events play
        // (the strip still shows the one acting while the move plays; then it steps on, and stays a moment)
        await arena.play(r.events, { speed, alive: () => open });
        if (!open) return;
        head(true);
        await wait(TURN_PAUSE / speed);
    }

    async function act(action) {
        if (locked) return;
        locked = true;
        fill(bar);
        fill(info);
        const res = ui.store.dispatch({ type: 'battleAction', action });
        if (res.error) { ui.toast(res.error); locked = false; prompt(); return; }
        mode = 'attack';
        await run(action);
        step();
    }

    /** Lets everyone who does not need the player act, then hands over or ends. */
    async function step() {
        locked = true;
        fill(bar, auto ? button('Stop Auto', () => { auto = false; }, { cls: 'btn--quiet' }) : null);
        while (open && state.winner == null) {
            const mine = state.units[state.active].side === 0;
            if (mine && !auto) break;
            const action = autoAction(state);
            if (mine) {
                const res = ui.store.dispatch({ type: 'battleAction', action });
                if (res.error) { auto = false; break; }
            }
            await run(action);
        }
        if (!open) return;
        arena.sync(state);
        head();
        if (state.winner != null) { finish(); return; }
        locked = false;
        prompt();
    }

    async function giveUp() {
        if (!await ui.confirm('Give up this battle? It counts as a loss, and you can try again right away.', 'Give up', 'Keep fighting')) return;
        if (!open) return;
        ui.store.dispatch({ type: 'leaveBattle' });
        close();
    }

    async function finish() {
        await wait(500 / speed);
        if (!open) return;
        arena.setTargets([]);
        fill(bar);
        panel.classList.add('is-over');            // (the strip and the moves give way to the result)
        // the server replays the moves and says how it ended
        fill(info, h('p', { class: 'plain' }, 'Checking the result...'));
        const r = await ui.ask({ type: 'finishBattle' });
        if (!open) return;
        if (!r) {
            // (the answer may be what was lost: when the server's save no longer has the battle, it was settled there,
            // and its rewards were given; trying again could only fail)
            if (await ui.store.sync() && !ui.store.save.battle) {
                if (!open) return;
                fill(info, h('p', { class: 'plain' }, 'The battle was already counted. Whatever it gave is yours.'),
                    h('div', { class: 'row' }, button('Exit', () => close(), { cls: 'btn--go' })));
                return;
            }
            if (!open) return;
            fill(info, h('p', { class: 'plain' }, 'The result could not be sent. Your moves are kept.'),
                h('div', { class: 'row' }, button('Try again', () => finish(), { cls: 'btn--go' })));
            return;
        }
        if (r.won) {
            // the rewards, one line each: the pack (small, with what it is for; it waits in the chest), then the player's XP
            const why = r.firstClear ? 'First time reward' : r.mode === 'daily' ? 'Daily Hunt reward' : 'Reward';
            fill(info,
                h('h2', { class: 'head head--win' }, 'Victory'),
                h('div', { class: 'win-rewards' },
                    r.pack ? h('p', { class: 'win-line', title: packsText(r.pack, r.count) }, packImg(r.pack, 'pack-img--line'), h('span', null, why, r.count > 1 ? ` ×${num(r.count)}` : '')) : null,
                    r.extra ? h('p', { class: 'win-line', title: packsText(r.extra) }, packImg(r.extra, 'pack-img--line'), h('span', null, 'Boss reward')) : null,
                    r.dust ? h('p', { class: 'win-line', title: 'Stardust: for stars and blessings at the Magic shop' }, dustIcon(), ` +${num(r.dust)} Stardust`) : null,
                    r.player?.xp ? h('p', { class: 'win-line reward reward--you', title: 'XP for your own level' }, icon('pxp', ''), ` +${num(r.player.xp)} XP`) : null,
                    helperWinLine(r.helper),          // (a friend's helper fought: what it won them, js/ui/lend.js)
                    r.pack || r.mode !== 'trail' ? null : h('p', { class: 'plain soft' }, 'Already beaten: no pack. The Farm replays it for XP.')),
                h('div', { class: 'row row--wrap' },
                    // (the Daily Hunt is not a stage: after it, only the way out)
                    r.mode === 'daily' ? null : button('Next stage', () => close('next'), { cls: 'btn--go' }),
                    button('Exit', () => close(), { cls: r.mode === 'daily' ? 'btn--go' : '' })));
        } else {
            const foesEls = [...new Set(state.units.filter((u) => u && u.side === 1).map((u) => u.element))];
            const counters = [...new Set(foesEls.map(beatenBy))];
            fill(info,
                h('h2', { class: 'head head--loss' }, 'Defeat'),
                h('p', { class: 'plain' }, 'To get stronger: level up on the Farm, open packs, feed spare cards to your squad, or bring ', elementIcons(counters), ' creatures, which hit these enemies harder.'),
                h('div', { class: 'row row--wrap' },
                    button('Retry', () => close('retry'), { cls: 'btn--go' }),
                    button('Exit', () => close())));
        }
        info.querySelector('button')?.focus();
    }

    head();
    arena.sync(state);
    // a battle not begun yet: the passives that answer as it starts (the Giant's War Horn and Quake Drum,
    // js/game/giantrelics.js) say their names over their creatures first; what they did shows already
    const opening = b.actions?.length ? [] : createBattle({ seed: b.seed, sides: b.sides, first: b.first || 0 }).events.filter((e) => e.t === 'trigger');
    if (opening.length) arena.play(opening, { speed, alive: () => open }).then(() => { if (open) step(); });
    else step();
    return closed;
}
