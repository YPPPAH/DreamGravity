// A Cave battle, played on the map: the fighters stand in the arena (js/ui/arena.js) and a panel under
// the world holds the moves. The player picks Attack or the ability and a target; the targets the move is
// strong or weak against are marked (js/game/preview.js; never how much it would take off), and each
// button says the move in one line. A strip shows who acts now and next. A right click (or a finger held)
// on any creature tells all about it. The battle's speed is chosen in the settings. Every choice is
// recorded through the store, so closing the page in the middle loses nothing (the Cave plays it on
// from where it was: js/ui/cave.js).
import { CARDS } from '../../data/cards.js';
import { STATUSES } from '../../data/statuses.js';
import { applyAction, legalActions, replay } from '../../game/battle.js';
import { autoAction } from '../../game/ai.js';
import { creatureText, beatenBy, moveLine } from '../../game/describe.js';
import { previewAction, upcoming } from '../../game/preview.js';
import { stageInfo } from '../../game/stages.js';
import { h, button, fill, icon, num, pix, wait } from '../dom.js';
import { unitLabel } from '../board.js';
import { createArena } from '../arena.js';
import { elementWheel, elementIcons } from '../elements.js';
import { openPacks, packImg, packsText } from './packs.js';

/**
 * Plays the battle in the save on the map. `world`: the world it stands in; `foes`, `mine`: where each
 * side stands. @returns a promise kept when the player has closed it (won, lost or given up)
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
        : `Stage ${b.stage}${stageInfo(b.stage).boss ? ' (boss)' : ''}${autoAllowed ? ', practice' : ''}`;
    const logLine = h('p', { class: 'battle-log', 'aria-live': 'polite' });
    const bar = h('div', { class: 'battle-bar' });
    const info = h('div', { class: 'battle-info' });
    const strip = h('div', { class: 'turn-strip', 'aria-label': 'Who acts next' });
    const roundEl = h('span', { class: 'battle-round' });
    const panel = h('div', { class: 'battle battle-panel' },
        h('div', { class: 'battle-head' }, h('h2', { class: 'head' }, title), roundEl,
            button('Give up', () => giveUp(), { cls: 'btn--quiet btn--tiny' })),
        strip, logLine, bar, info);
    const arena = createArena(world.layer(), state, { foes, mine, onPick: (id) => pick(id), onInfo: (id) => about(id), onLog: (text) => { logLine.textContent = text; } });
    world.setPanel(panel);

    function close() {
        if (!open) return;
        open = false;
        arena.close();
        world.setPanel(null);
        done();
    }

    function head() {
        roundEl.textContent = `Round ${state.round}`;
        drawStrip();
    }

    /** Who acts now and next: small faces, the one acting now first and larger. */
    function drawStrip() {
        const ids = state.winner == null ? upcoming(state, 6) : [];
        fill(strip, ...ids.map((id, i) => {
            const u = state.units[id];
            return h('span', { class: `ts-face ${u.side === 0 ? 'is-mine' : 'is-foe'} ${i === 0 ? 'is-now' : ''}`.trim(), title: unitLabel(u) },
                pix(`assets/mini/${u.cardId}.png`, unitLabel(u)));
        }));
    }

    function describe(u) {
        const def = CARDS[u.cardId];
        const t = creatureText(def);
        const left = u.cost - u.charge;
        const lines = [
            h('p', { class: 'plain' }, h('strong', null, unitLabel(u)), `  LV ${u.level}  `, icon('dmg', 'Damage'), ` ${num(u.dmg)}  `, icon('hp', 'Health'), ` ${num(u.hp)}/${num(u.maxHp)}`, u.shield ? `  Shield ${num(u.shield)}` : ''),
            h('p', { class: 'plain' }, h('strong', null, `${t.ability.name}: `), t.ability.text, ' ', h('span', { class: 'soft' }, left <= 0 ? 'Ready.' : `Ready in ${left} ${left === 1 ? 'turn' : 'turns'}.`)),
        ];
        for (const p of u.passives) {
            const own = t.passive && p.name === t.passive.name;
            lines.push(h('p', { class: 'plain' }, h('strong', null, `${p.name}: `), own ? t.passive.text : 'From its blessing.'));
        }
        for (const st of u.statuses) lines.push(h('p', { class: 'plain soft' }, `${STATUSES[st.id].name}: ${STATUSES[st.id].text.replace('{power}', st.power)} ${st.turns} ${st.turns === 1 ? 'turn' : 'turns'} left.`));
        lines.push(elementWheel(u.element));
        return lines;
    }

    /** A move's button: its name (and charge), and under it what it does in one line. */
    const moveBtn = (label, line, onClick, { on = false, disabled = false } = {}) => button(
        [h('span', { class: 'mv-name' }, ...label), h('span', { class: 'mv-line' }, line)], onClick,
        { cls: `btn--move ${on ? 'btn--go is-on' : ''}`.trim(), disabled });

    /** Which targets the chosen move is strong or weak against (a move with no target: all it hits). */
    function showPreview(legal) {
        const moves = legal.filter((a) => a.type === mode);
        const map = {};
        if (moves.length === 1 && moves[0].target == null) Object.assign(map, previewAction(state, moves[0]));
        else for (const a of moves) { const p = previewAction(state, a)[a.target]; if (p) map[a.target] = p; }
        arena.preview(map);
    }

    /** All about one creature, in the panel, until the next move or Close. */
    function about(id) {
        if (locked || state.winner != null || !state.units[id]) return;
        fill(info, ...describe(state.units[id]), h('div', { class: 'row' }, button('Close', () => prompt(), { cls: 'btn--quiet' })));
    }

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
        showPreview(legal);
        const left = u.cost - u.charge;
        const pips = h('span', { class: 'mv-pips' }, ...Array.from({ length: u.cost }, (_, i) => h('i', { class: i < u.charge ? 'is-full' : '' })));
        const set = (next) => () => { mode = next; prompt(); };
        const none = u.ability.target === 'none';
        fill(bar,
            moveBtn([icon('dmg', ''), ' Attack'], moveLine(null), set('attack'), { on: mode === 'attack' }),
            moveBtn([u.ability.name, ' ', pips], canAbility ? moveLine(u.ability) : `Ready in ${left} ${left === 1 ? 'turn' : 'turns'}`,
                () => { if (mode === 'ability' && none) act({ type: 'ability', target: null }); else set('ability')(); },
                { on: mode === 'ability', disabled: !canAbility }),
            autoAllowed ? button('Auto', () => { auto = true; arena.preview(null); step(); }, { cls: 'btn--quiet' }) : null);
        const hint = mode === 'ability' && none ? `${u.ability.name} needs no target: use it, or choose Attack.`
                : mode === 'ability' ? `Tap an enemy to use ${u.ability.name} on it.`
                    : `${u.name}'s turn: tap an enemy to attack it${canAbility ? `, or choose ${u.ability.name}` : ''}.`;
        fill(info, h('p', { class: 'battle-hint' }, hint),
            mode === 'ability' && none ? button(`Use ${u.ability.name}`, () => act({ type: 'ability', target: null }), { cls: 'btn--go' }) : null);
    }

    function pick(id) {
        if (locked || state.winner != null) return;
        const action = { type: mode, target: id };
        if (!legalActions(state).some((a) => a.type === action.type && a.target === id)) {
            const u = state.units[id];
            if (mode === 'ability' && state.units[state.active].ability.target === 'none') return;
            ui.toast(u.side === 0 ? 'That is one of yours. Choose an enemy.' : u.hp <= 0 ? 'That one is already down.' : 'An enemy is guarding. It has to be targeted first.');
            return;
        }
        act(action);
    }

    async function run(action) {
        const r = applyAction(state, action);
        const before = state;
        state = r.state;
        arena.setTargets([]);
        arena.preview(null);
        arena.sync({ ...before, active: null });      // keep the picture as it was while the events play
        head();
        await arena.play(r.events, { speed, alive: () => open });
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
        ui.store.dispatch({ type: 'leaveBattle' });
        close();
    }

    async function finish() {
        await wait(500 / speed);
        if (!open) return;
        arena.setTargets([]);
        arena.preview(null);
        fill(bar);
        panel.classList.add('is-over');            // (the strip and the moves give way to the result)
        // the server replays the moves and says how it ended
        fill(info, h('p', { class: 'plain' }, 'Checking the result...'));
        const r = await ui.ask({ type: 'finishBattle' });
        if (!open) return;
        if (!r) {
            fill(info, h('p', { class: 'plain' }, 'The result could not be sent. Your moves are kept.'),
                h('div', { class: 'row' }, button('Try again', () => finish(), { cls: 'btn--go' })));
            return;
        }
        if (r.won) {
            // the rewards, one line each: the pack (small, with what it is for), then the player's XP
            const why = r.firstClear ? 'First time reward' : r.mode === 'daily' ? 'Daily Hunt reward' : 'Reward';
            fill(info,
                h('h2', { class: 'head head--win' }, 'Victory'),
                h('div', { class: 'win-rewards' },
                    r.pack ? h('p', { class: 'win-line', title: packsText(r.pack, r.count) }, packImg(r.pack, 'pack-img--line'), h('span', null, why, r.count > 1 ? ` ×${num(r.count)}` : '')) : null,
                    r.player?.xp ? h('p', { class: 'win-line reward reward--you', title: 'XP for your own level' }, icon('pxp', ''), ` +${num(r.player.xp)} XP`) : null,
                    r.pack || r.mode !== 'trail' ? null : h('p', { class: 'plain soft' }, 'Already beaten: no pack. The Farm replays it for XP.')),
                h('div', { class: 'row row--wrap' },
                    r.pack ? button(r.count > 1 ? 'Open them' : 'Open it', () => { close(); openPacks(ui, r.pack); }, { cls: 'btn--go' }) : null,
                    button('Continue', () => close(), { cls: r.pack ? '' : 'btn--go' })));
        } else {
            const foesEls = [...new Set(state.units.filter((u) => u && u.side === 1).map((u) => u.element))];
            const counters = [...new Set(foesEls.map(beatenBy))];
            fill(info,
                h('h2', { class: 'head head--loss' }, 'Defeat'),
                h('p', { class: 'plain' }, 'Your squad fell. Nothing is lost, and you can try again as often as you like.'),
                h('p', { class: 'plain' }, 'To get stronger: level up on the Farm, open packs, feed spare cards to your squad, or bring ', elementIcons(counters), ' creatures, which hit these enemies harder.'),
                h('div', { class: 'row row--wrap' }, button('Back', () => close(), { cls: 'btn--go' })));
        }
        info.querySelector('button')?.focus();
    }

    head();
    arena.sync(state);
    step();
    return closed;
}
