// A battle played on the map (the Cave's arena): the fighters stand where the scene says, each with a
// plate of its numbers under its feet (health, damage, element, the ability's charge, what it suffers
// and for how many turns), and the battle's events are played on them. It is driven like the board
// (js/ui/board.js: sync, play, setTargets), and can show what a move would do (preview). It decides
// nothing: js/game/battle.js does.
import { T } from '../data/tuning.js';
import { STATUSES } from '../data/statuses.js';
import { OUTPOST } from '../data/outpost.js';
import { h, pix, icon, num, wait } from './dom.js';
import { unitLabel } from './board.js';

const STEP = { action: 460, damage: 340, heal: 260, shield: 220, status: 240, death: 400, skip: 460, trigger: 180, evade: 140, round: 260 };
const mini = (id) => OUTPOST.minis[id] || [20, 16];

/**
 * `layer`: an element laid over the world in art pixels (world.layer()). `foes` and `mine`: where each
 * side's three stand ([x, y], their feet), left to right. `onPick(id)`: a fighter was tapped. `onLog(text)`:
 * a line of what is happening.
 */
export function createArena(layer, initial, { foes, mine, onPick = () => {}, onLog = () => {} }) {
    let state = initial;
    const fighters = {};

    function make(u) {
        const [x, y] = (u.side === 1 ? foes : mine)[u.slot];
        const big = !!u.elder;
        const [w, ht] = mini(u.cardId).map((v) => v * (big ? 2 : 1));
        const el = h('button', {
            type: 'button', class: `thing fighter arena-fighter ${u.side === 1 ? 'fighter--foe is-turned' : 'fighter--mine'} ${big ? 'fighter--big' : ''}`.replace(/\s+/g, ' ').trim(),
            data: { id: u.id }, 'aria-label': `${unitLabel(u)}, level ${u.level}`, tabindex: '-1',
            style: { '--x': x - w / 2, '--y': y - ht, '--w': w, '--h': ht, 'z-index': y + 1 },
        }, pix(`assets/mini/${u.cardId}.png`, ''));
        el.addEventListener('click', (e) => { e.stopPropagation(); onPick(u.id); });
        const hpFill = h('i');
        const hpNum = h('b');
        const shield = h('span', { class: 'ap-shield' });
        const pips = h('span', { class: 'ap-pips', title: 'Turns until the ability is ready' });
        const st = h('span', { class: 'ap-st' });
        const plate = h('div', { class: `arena-plate ${u.side === 1 ? 'arena-plate--foe' : ''}`.trim(), style: { '--x': x, '--y': y + 1, 'z-index': 3100 } },
            h('span', { class: 'ap-hp' }, hpFill, hpNum),
            h('span', { class: 'ap-row' }, icon(`el-${u.element}`, T.elementNames[u.element]), h('span', { class: 'ap-dmg', title: 'Damage' }, icon('dmg', 'Damage'), num(u.dmg)), shield, pips),
            st);
        const badge = h('span', { class: 'arena-badge', hidden: true, style: { '--x': x, '--y': y - ht - 1, 'z-index': 3150 } });
        const floats = h('span', { class: 'arena-floats', style: { '--x': x, '--y': y - ht - 2 } });
        layer.append(el, plate, badge, floats);
        return { u, el, plate, badge, floats, hpFill, hpNum, shield, pips, st, statuses: [], top: y - ht };
    }

    function setHp(f, hp) {
        f.hpFill.style.width = `${Math.max(0, Math.round(hp * 100 / f.u.maxHp))}%`;
        f.hpFill.classList.toggle('is-low', hp * 4 <= f.u.maxHp);
        f.hpNum.textContent = `${num(Math.max(0, hp))}/${num(f.u.maxHp)}`;
        const down = hp <= 0;
        f.el.classList.toggle('is-down', down);
        f.plate.classList.toggle('is-down', down);
    }
    function setShield(f, v) {
        f.shield.replaceChildren(...(v > 0 ? [icon('st-shield', 'Shield'), num(v)] : []));
    }
    function setCharge(f, charge) {
        f.pips.replaceChildren(...Array.from({ length: f.u.cost }, (_, i) => h('i', { class: i < charge ? 'is-full' : '' })));
        const ready = charge >= f.u.cost;
        f.pips.classList.toggle('is-ready', ready);
        f.pips.title = ready ? 'Ability ready' : `Ability ready in ${f.u.cost - charge} ${f.u.cost - charge === 1 ? 'turn' : 'turns'}`;
    }
    function setStatuses(f, list) {
        f.statuses = list.map((s) => ({ ...s }));
        f.st.replaceChildren(...f.statuses.map((s) => {
            const def = STATUSES[s.id];
            return h('span', { class: `ap-status ${def.bad ? 'is-bad' : 'is-good'}`, title: `${def.name}: ${def.text.replace('{power}', s.power)} ${s.turns} ${s.turns === 1 ? 'turn' : 'turns'} left.` },
                icon(def.icon, def.name), h('b', null, s.turns));
        }));
    }
    function flash(f, cls, ms = 400) {
        f.el.classList.remove(cls);
        void f.el.offsetWidth;                       // restart the animation
        f.el.classList.add(cls);
        setTimeout(() => f.el.classList.remove(cls), ms);
    }
    function float(f, text, cls) {
        const n = h('span', { class: `fight-num arena-num ${cls}` }, text);
        f.floats.append(n);
        setTimeout(() => n.remove(), 900);
    }

    for (const u of initial.units) if (u) fighters[u.id] = make(u);

    /** Shows `next` exactly, with no animation. */
    function sync(next) {
        state = next;
        for (const u of state.units) {
            if (!u) continue;
            const f = fighters[u.id];
            setHp(f, u.hp);
            setShield(f, u.shield);
            setCharge(f, u.charge);
            setStatuses(f, u.statuses);
            f.el.classList.toggle('is-turn', state.active === u.id);
        }
    }

    /** Plays events one after another. `alive()` lets the caller stop it (the arena was closed). */
    async function play(events, { speed = 1, alive = () => true } = {}) {
        const unit = (id) => state.units[id];
        const pause = (kind) => wait(STEP[kind] / speed);
        for (const e of events) {
            if (!alive()) return;
            const f = e.unit == null ? null : fighters[e.unit];
            switch (e.t) {
                case 'round': onLog(`Round ${e.round}`); await pause('round'); break;
                case 'turn': for (const x of Object.values(fighters)) x.el.classList.toggle('is-turn', x === f); break;
                case 'charge': setCharge(f, e.charge); break;
                case 'action':
                    onLog(e.type === 'attack'
                        ? `${unitLabel(unit(e.unit))} attacks ${unitLabel(unit(e.target))}.`
                        : `${unitLabel(unit(e.unit))} uses ${e.name}${e.target == null ? '' : ` on ${unitLabel(unit(e.target))}`}.`);
                    flash(f, f.u.side === 0 ? 'is-acting-up' : 'is-acting-down', 400 / speed);
                    await pause('action');
                    break;
                case 'damage':
                    setHp(f, e.hp);
                    setShield(f, e.shield);
                    float(f, `-${num(e.amount)}`, e.kind === 'burn' ? 'is-burn' : e.strong ? 'is-strong' : e.weak ? 'is-weak' : '');
                    if (e.strong) float(f, 'Strong', 'is-word');
                    if (e.weak) float(f, 'Weak', 'is-word');
                    flash(f, 'is-hit', 300);
                    await pause('damage');
                    break;
                case 'heal': setHp(f, e.hp); float(f, `+${num(e.amount)}`, 'is-heal'); await pause('heal'); break;
                case 'shield': setShield(f, e.shield); float(f, 'Shield', 'is-word'); await pause('shield'); break;
                case 'status': {
                    const rest = f.statuses.filter((s) => s.id !== e.id);
                    setStatuses(f, [...rest, { id: e.id, turns: e.turns, power: e.power }]);
                    float(f, STATUSES[e.id].name, STATUSES[e.id].bad ? 'is-bad' : 'is-word');
                    await pause('status');
                    break;
                }
                case 'turns': setStatuses(f, f.statuses.map((s) => (s.id === e.id ? { ...s, turns: e.turns } : s))); break;
                case 'expire': setStatuses(f, f.statuses.filter((s) => s.id !== e.id)); break;
                case 'cleanse': setStatuses(f, f.statuses.filter((s) => !STATUSES[s.id].bad)); break;
                case 'evade': float(f, 'Half', 'is-word'); await pause('evade'); break;
                case 'trigger': float(f, e.name, 'is-word'); await pause('trigger'); break;
                case 'skip': onLog(`${unitLabel(unit(e.unit))} is stunned and loses the turn.`); float(f, 'Stunned', 'is-bad'); await pause('skip'); break;
                case 'death':
                    setHp(f, 0);
                    setStatuses(f, []);
                    setShield(f, 0);
                    onLog(`${unitLabel(unit(e.unit))} is down.`);
                    await pause('death');
                    break;
                default: break;
            }
        }
    }

    /**
     * What a move would do, over the creatures it touches: { [id]: { lost, healed, shield, statuses, ko,
     * strong, weak } } (js/game/preview.js), or null to show nothing.
     */
    function preview(map) {
        for (const [id, f] of Object.entries(fighters)) {
            const p = map?.[id];
            const parts = [];
            if (p) {
                if (p.lost) parts.push(h('b', { class: p.ko ? 'is-ko' : p.strong ? 'is-strong' : p.weak ? 'is-weak' : '' }, `-${num(p.lost)}`));
                if (p.ko) parts.push(h('b', { class: 'is-ko' }, 'KO'));
                else if (p.strong) parts.push(h('i', null, 'Strong'));
                else if (p.weak) parts.push(h('i', null, 'Weak'));
                if (p.healed) parts.push(h('b', { class: 'is-heal' }, `+${num(p.healed)}`));
                if (p.shield) parts.push(icon('st-shield', 'Shield'));
                for (const s of p.statuses) parts.push(icon(STATUSES[s].icon, STATUSES[s].name));
            }
            f.badge.replaceChildren(...parts);
            f.badge.hidden = !parts.length;
        }
    }

    return {
        sync, play, preview,
        log: onLog,
        /** Marks the fighters the player may pick right now. */
        setTargets(ids) {
            for (const [id, f] of Object.entries(fighters)) f.el.classList.toggle('is-target', ids.includes(Number(id)));
        },
        /** Takes the fighters off the map. */
        close() { layer.remove(); },
    };
}
