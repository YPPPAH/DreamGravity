// The battle board: two rows of creature tiles that can show a battle state and play events back.
// It never decides anything; js/game/battle.js does. The battle screen and the Farm both use it.
import { T } from '../data/tuning.js';
import { STATUSES } from '../data/statuses.js';
import { h, pix, icon, num, wait } from './dom.js';

const STEP = { action: 420, damage: 330, heal: 260, shield: 220, status: 220, death: 380, skip: 420, trigger: 160, evade: 120, round: 200 };

/** How long play() takes to show these events at speed 1: the pauses it makes, added up. */
export const replayMs = (events) => events.reduce((sum, e) => sum + (STEP[e.t] || 0), 0);

export function unitLabel(u) {
    return u.side === 0 ? u.name : `Enemy ${u.name}`;
}

/** A small read-only summary of a unit, for stage previews. */
export function unitChip(u) {
    return h('div', { class: 'chip-unit' },
        h('span', { class: 'chip-art' }, pix(`assets/art/${u.cardId}.png`, ''), u.elder ? icon('elder', 'Boss', 'chip-elder') : null),
        h('span', { class: 'chip-text' },
            h('span', { class: 'chip-name' }, icon(`el-${u.element}-lg`, T.elementNames[u.element]), ` ${u.name}`),
            h('span', { class: 'chip-sub' }, `LV ${u.level}  `, icon('dmg', 'Damage'), ` ${num(u.dmg)}  `, icon('hp', 'Health'), ` ${num(u.maxHp)}`),
            h('span', { class: 'chip-sub soft' }, u.ability.name)));
}

/**
 * `under(unit)` may give something to show right under a unit's health: the Farm puts the creature's level there.
 */
export function createBoard(initial, { onPick = null, under = null } = {}) {
    const tiles = {};
    let state = initial;
    const logEl = h('div', { class: 'board-log', role: 'log', 'aria-live': 'polite' });

    function tile(u) {
        const hpFill = h('span', { class: 'unit-hpfill' });
        const hpNum = h('span', { class: 'unit-hpnum' });
        const shield = h('span', { class: 'unit-shield' });
        const pips = h('span', { class: 'unit-pips', title: 'Turns until the ability is ready' });
        const st = h('span', { class: 'unit-st' });
        const floats = h('span', { class: 'unit-floats', 'aria-hidden': 'true' });
        const el = h(onPick ? 'button' : 'div', {
            class: `unit ${u.side === 0 ? 'unit--mine' : 'unit--foe'}`, type: onPick ? 'button' : null,
            data: { id: u.id }, onClick: onPick ? () => onPick(u.id) : null,
        },
        h('span', { class: 'unit-top' }, icon(`el-${u.element}-lg`, T.elementNames[u.element]), h('span', { class: 'unit-name' }, u.name)),
        h('span', { class: 'unit-art' }, pix(`assets/art/${u.cardId}.png`, ''), u.elder ? icon('elder', 'Boss', 'unit-elder') : null, floats),
        h('span', { class: 'unit-hp' }, hpFill, hpNum),
        under ? under(u) : null,
        h('span', { class: 'unit-row' }, h('span', { class: 'unit-dmg' }, icon('dmg', 'Damage'), ` ${num(u.dmg)}`), shield, pips),
        st);
        return { el, hpFill, hpNum, shield, pips, st, floats, maxHp: u.maxHp, cost: u.cost, name: u.name, side: u.side };
    }

    function setHp(t, hp) {
        t.hpFill.style.width = `${Math.max(0, Math.round(hp * 100 / t.maxHp))}%`;
        t.hpFill.classList.toggle('is-low', hp * 4 <= t.maxHp);
        t.hpNum.textContent = `${num(hp)}/${num(t.maxHp)}`;
        t.el.classList.toggle('is-down', hp <= 0);
    }
    function setShield(t, value) {
        t.shield.replaceChildren();
        if (value > 0) t.shield.append(icon('st-shield', 'Shield'), ` ${num(value)}`);
    }
    function setCharge(t, charge) {
        t.pips.replaceChildren();
        for (let i = 0; i < t.cost; i++) t.pips.append(h('span', { class: `pip ${i < charge ? 'is-full' : ''}` }));
        t.pips.classList.toggle('is-ready', charge >= t.cost);
        t.pips.setAttribute('aria-label', charge >= t.cost ? 'Ability ready' : `Ability ready in ${t.cost - charge} turns`);
    }
    function setStatuses(t, list) {
        t.st.replaceChildren();
        for (const s of list) {
            const def = STATUSES[s.id];
            t.st.append(h('span', { class: `st ${def.bad ? 'st--bad' : 'st--good'}`, data: { id: s.id }, title: `${def.name}: ${def.text.replace('{power}', s.power)}` },
                icon(def.icon, def.name), h('span', { class: 'st-n' }, s.turns)));
        }
    }
    function float(t, text, cls) {
        const el = h('span', { class: `float ${cls}` }, text);
        t.floats.append(el);
        setTimeout(() => el.remove(), 900);
    }
    function flash(t, cls, ms = 300) {
        t.el.classList.remove(cls);
        void t.el.offsetWidth;             // restart the animation
        t.el.classList.add(cls);
        setTimeout(() => t.el.classList.remove(cls), ms);
    }

    /** Shows `next` exactly, with no animation. */
    function sync(next) {
        state = next;
        for (const u of state.units) {
            if (!u) continue;
            const t = tiles[u.id];
            setHp(t, u.hp);
            setShield(t, u.shield);
            setCharge(t, u.charge);
            setStatuses(t, u.statuses);
            t.el.classList.toggle('is-turn', state.active === u.id);
        }
    }

    function log(text) {
        logEl.replaceChildren(h('span', null, text));
    }

    /**
     * Plays events one after another. `alive()` lets the caller cancel (the Farm does when a new fight arrives).
     * `names` maps unit id to the unit, for the log.
     */
    async function play(events, { speed = 1, alive = () => true } = {}) {
        const unit = (id) => state.units[id];
        const pause = (kind) => wait(STEP[kind] / speed);
        for (const e of events) {
            if (!alive()) return;
            const t = e.unit == null ? null : tiles[e.unit];
            switch (e.t) {
                case 'round': log(`Round ${e.round}`); await pause('round'); break;
                case 'turn':
                    for (const x of Object.values(tiles)) x.el.classList.toggle('is-turn', x === t);
                    break;
                case 'charge': setCharge(t, e.charge); break;
                case 'action':
                    log(e.type === 'attack'
                        ? `${unitLabel(unit(e.unit))} attacks ${unitLabel(unit(e.target))}.`
                        : `${unitLabel(unit(e.unit))} uses ${e.name}${e.target == null ? '' : ` on ${unitLabel(unit(e.target))}`}.`);
                    flash(t, t.side === 0 ? 'is-acting-up' : 'is-acting-down', 400 / speed);
                    await pause('action');
                    break;
                case 'damage':
                    setHp(t, e.hp);
                    setShield(t, e.shield);
                    float(t, `-${num(e.amount)}`, e.kind === 'burn' ? 'float--burn' : e.strong ? 'float--strong' : e.weak ? 'float--weak' : 'float--hit');
                    if (e.strong) float(t, 'Strong', 'float--note');
                    if (e.weak) float(t, 'Weak', 'float--note');
                    flash(t, 'is-hit');
                    await pause('damage');
                    break;
                case 'heal': setHp(t, e.hp); float(t, `+${num(e.amount)}`, 'float--heal'); await pause('heal'); break;
                case 'shield': setShield(t, e.shield); float(t, 'Shield', 'float--note'); await pause('shield'); break;
                case 'status': {
                    const list = [...t.st.children].map((x) => ({ id: x.dataset.id, turns: Number(x.querySelector('.st-n').textContent), power: 0 })).filter((x) => x.id !== e.id);
                    setStatuses(t, [...list, { id: e.id, turns: e.turns, power: e.power }]);
                    float(t, STATUSES[e.id].name, STATUSES[e.id].bad ? 'float--bad' : 'float--note');
                    await pause('status');
                    break;
                }
                case 'turns': {
                    const n = [...t.st.children].find((x) => x.dataset.id === e.id)?.querySelector('.st-n');
                    if (n) n.textContent = e.turns;
                    break;
                }
                case 'expire': case 'cleanse':
                    for (const x of [...t.st.children]) if (e.t === 'cleanse' ? STATUSES[x.dataset.id].bad : x.dataset.id === e.id) x.remove();
                    break;
                case 'evade': float(t, 'Half', 'float--note'); await pause('evade'); break;
                case 'trigger': float(t, e.name, 'float--note'); await pause('trigger'); break;
                case 'skip': log(`${unitLabel(unit(e.unit))} is stunned and loses the turn.`); float(t, 'Stunned', 'float--bad'); await pause('skip'); break;
                case 'death':
                    t.el.classList.add('is-down');
                    t.st.replaceChildren();
                    setShield(t, 0);
                    log(`${unitLabel(unit(e.unit))} is down.`);
                    await pause('death');
                    break;
                default: break;
            }
        }
    }

    const row = (side) => {
        const units = state.units.filter((u) => u && u.side === side);
        // a boss stands alone, in the middle and larger
        const solo = units.length === 1 && units[0].turns > 1;
        return h('div', { class: `board-row board-row--${side === 0 ? 'mine' : 'foe'} ${solo ? 'board-row--boss' : ''}`.trim() }, units.map((u) => (tiles[u.id] = tile(u)).el));
    };
    const el = h('div', { class: 'board' }, row(1), logEl, row(0));
    sync(state);

    return {
        el, sync, play, log,
        /** Marks the tiles the player may pick right now. */
        setTargets(ids) {
            for (const [id, t] of Object.entries(tiles)) {
                const on = ids.includes(Number(id));
                t.el.classList.toggle('is-target', on);
                if (onPick) t.el.setAttribute('aria-disabled', String(!on));
            }
        },
    };
}
