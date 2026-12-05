// The battle screen: the player picks Attack or the ability and a target; the board plays it back.
// Every choice is recorded through the store, so closing the page in the middle loses nothing.
import { CARDS } from '../../data/cards.js';
import { STATUSES } from '../../data/statuses.js';
import { applyAction, legalActions, replay } from '../../game/battle.js';
import { autoAction } from '../../game/ai.js';
import { creatureText, beatenBy } from '../../game/describe.js';
import { stageInfo } from '../../game/stages.js';
import { h, button, fill, icon, num, wait } from '../dom.js';
import { createBoard, unitLabel } from '../board.js';
import { elementWheel, elementIcons } from '../elements.js';
import { openPacks, packImg, packsText } from './packs.js';

export function openBattle(ui) {
    const b = ui.store.save.battle;
    if (!b) return;
    // Auto is only for stages already beaten: new stages, bosses and the Daily Hunt are played by hand
    const autoAllowed = b.mode === 'trail' && b.stage <= ui.store.save.progress.cleared;
    let state = replay({ ...b, enemy: autoAction }).state;
    let mode = 'attack';                 // what a tap on an enemy does: 'attack', 'ability' or 'info'
    let locked = true;
    let auto = false;
    let open = true;
    let speed = ui.store.save.settings.speed === 2 ? 2 : 1;

    const title = b.mode === 'daily' ? 'Daily Hunt'
        : `Stage ${b.stage}${stageInfo(b.stage).boss ? ' (boss)' : ''}${autoAllowed ? ', practice' : ''}`;
    const bar = h('div', { class: 'battle-bar' });
    const info = h('div', { class: 'battle-info' });
    const board = createBoard(state, { onPick: (id) => pick(id) });
    const roundEl = h('span', { class: 'battle-round' });
    const speedBtn = button('', () => { speed = speed === 1 ? 2 : 1; ui.store.dispatch({ type: 'setting', key: 'speed', value: speed }); head(); }, { cls: 'btn--quiet btn--tiny' });
    const body = h('div', { class: 'battle' },
        h('div', { class: 'battle-head' }, h('h2', { class: 'head' }, title), roundEl, speedBtn,
            button('Give up', () => giveUp(), { cls: 'btn--quiet btn--tiny' })),
        board.el, info, bar);
    const close = ui.modal(body, { cls: 'sheet--battle', dismissable: false, onClose: () => { open = false; } });

    function head() {
        roundEl.textContent = `Round ${state.round}`;
        speedBtn.textContent = speed === 1 ? 'Speed x1' : 'Speed x2';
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

    function prompt() {
        head();
        board.sync(state);
        if (state.winner != null) return;
        const u = state.units[state.active];
        const legal = legalActions(state);
        const canAbility = legal.some((a) => a.type === 'ability');
        if (mode === 'ability' && !canAbility) mode = 'attack';
        const targets = mode === 'info' ? state.units.filter(Boolean).map((x) => x.id) : legal.filter((a) => a.type === mode && a.target != null).map((a) => a.target);
        board.setTargets(targets);
        const left = u.cost - u.charge;
        const abilityLabel = canAbility ? u.ability.name : `${u.ability.name} (${left} ${left === 1 ? 'turn' : 'turns'})`;
        const set = (next) => () => { mode = next; prompt(); };
        fill(bar,
            button('Attack', set('attack'), { cls: mode === 'attack' ? 'btn--go is-on' : '' }),
            button(abilityLabel, () => {
                if (u.ability.target === 'none') act({ type: 'ability', target: null });
                else set('ability')();
            }, { cls: mode === 'ability' ? 'btn--go is-on' : '', disabled: !canAbility }),
            button('Info', set('info'), { cls: mode === 'info' ? 'is-on' : 'btn--quiet' }),
            autoAllowed ? button('Auto', () => { auto = true; step(); }, { cls: 'btn--quiet' }) : null);
        const hint = mode === 'info' ? 'Tap any creature to read about it.'
            : mode === 'ability' ? `Choose a target for ${u.ability.name}.`
                : `${u.name}'s turn. Tap an enemy to attack${canAbility ? `, or use ${u.ability.name}` : ''}.`;
        fill(info, h('p', { class: 'battle-hint' }, hint), ...(mode === 'info' ? [] : describe(u).slice(1, 2)));
    }

    function pick(id) {
        if (locked || state.winner != null) return;
        if (mode === 'info') { fill(info, ...describe(state.units[id])); return; }
        const action = { type: mode, target: id };
        if (!legalActions(state).some((a) => a.type === action.type && a.target === id)) {
            const u = state.units[id];
            ui.toast(u.side === 0 ? 'That is one of yours. Choose an enemy.' : u.hp <= 0 ? 'That one is already down.' : 'An enemy is guarding. It has to be targeted first.');
            return;
        }
        act(action);
    }

    async function run(action) {
        const r = applyAction(state, action);
        const before = state;
        state = r.state;
        board.setTargets([]);
        board.sync({ ...before, active: null });       // keep the picture as it was while the events play
        head();
        await board.play(r.events, { speed, alive: () => open });
    }

    async function act(action) {
        if (locked) return;
        locked = true;
        fill(bar);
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
        board.sync(state);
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
        board.setTargets([]);
        fill(bar);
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
            fill(info,
                h('h2', { class: 'head head--win' }, 'Victory'),
                r.pack ? h('div', { class: 'win-pack' }, packImg(r.pack), h('p', { class: 'plain' }, r.firstClear ? `Stage ${r.stage} beaten for the first time. You won ${packsText(r.pack, r.count)}.` : `You won ${packsText(r.pack, r.count)}.`))
                    : h('p', { class: 'plain' }, r.mode === 'trail' ? 'You had already beaten this stage, so there is no new pack. The Farm can replay it for XP.' : 'Well fought.'),
                r.player?.xp ? h('p', { class: 'reward reward--you', title: 'XP for your own level' }, icon('pxp', ''), ` +${num(r.player.xp)}`, h('small', null, 'your XP')) : null,
                h('div', { class: 'row row--wrap' },
                    r.pack ? button(r.count > 1 ? 'Open them' : 'Open it', () => { close(); openPacks(ui, r.pack); }, { cls: 'btn--go' }) : null,
                    button('Continue', () => close(), { cls: r.pack ? '' : 'btn--go' })));
        } else {
            const foes = [...new Set(state.units.filter((u) => u && u.side === 1).map((u) => u.element))];
            const counters = [...new Set(foes.map(beatenBy))];
            fill(info,
                h('h2', { class: 'head head--loss' }, 'Defeat'),
                h('p', { class: 'plain' }, 'Your squad fell. Nothing is lost, and you can try again as often as you like.'),
                h('p', { class: 'plain' }, 'To get stronger: level up on the Farm, open packs, feed spare cards to your squad, or bring ', elementIcons(counters), ' creatures, which hit these enemies harder.'),
                h('div', { class: 'row row--wrap' }, button('Back', () => close(), { cls: 'btn--go' })));
        }
        info.querySelector('button')?.focus();
    }

    head();
    step();
}
