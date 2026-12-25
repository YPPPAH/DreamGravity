// A battle played on the map (the Cave's arena): the fighters stand where the scene says, each with a
// plate of its numbers under its feet (health, damage, element, the ability's charge, what it suffers
// and for how many turns), and the battle's events are played on them. It is driven like the board
// (js/ui/board.js: sync, play, setTargets). Nothing tells what a move will do before it is made: the
// player finds out by hitting. It decides nothing: js/game/battle.js does.
//
// So that every number can be told to the move that made it, a move is said twice: over the one making
// it, a bubble with its name stays while the move plays, and in the feed under the world (`feed`) each
// turn is one row: who, the move, then every result as it lands (whose face, the number). A passive that
// answers (Spines, ...) gets its own bubble and its own part of the row.
import { T } from '../data/tuning.js';
import { STATUSES } from '../data/statuses.js';
import { OUTPOST } from '../data/outpost.js';
import { h, pix, icon, num, wait } from './dom.js';
import { t, tr } from '../lang/index.js';
import { unitLabel } from './board.js';

const STEP = { action: 650, damage: 560, heal: 460, shield: 420, status: 460, death: 520, skip: 760, trigger: 520, evade: 380, round: 260 };
const FLOAT_MS = 1500;                   // how long a number stays over a fighter (at speed 1)
const FEED_ROWS = 3;                     // the turns the feed keeps
const mini = (id) => OUTPOST.minis[id] || [20, 16];

/**
 * `layer`: an element laid over the world in art pixels (world.layer()). `foes` and `mine`: where each
 * side's three stand ([x, y], their feet), left to right. `onPick(id)`: a fighter was tapped. `feed`: the
 * element the turns are written into, one row each.
 */
export function createArena(layer, initial, { foes, mine, onPick = () => {}, feed = h('div') }) {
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
        el.addEventListener('contextmenu', (e) => e.preventDefault());
        const hpFill = h('i');
        const hpNum = h('b');
        const shield = h('span', { class: 'ap-shield' });
        const pips = h('span', { class: 'ap-pips', title: 'Turns until the ability is ready' });
        const st = h('span', { class: 'ap-st' });
        const plate = h('div', { class: `arena-plate ${u.side === 1 ? 'arena-plate--foe' : ''}`.trim(), style: { '--x': x, '--y': y + 1, 'z-index': 3100 } },
            // (a friend's helper: its friend's name over its health, js/ui/lend.js)
            u.lent ? h('span', { class: 'ap-lent', title: t("{player}'s helper", { player: u.lent }), translate: 'no' }, icon('lend', ''), u.lent) : null,
            h('span', { class: 'ap-hp' }, hpFill, hpNum),
            h('span', { class: 'ap-row' }, icon(`el-${u.element}`, T.elementNames[u.element]), h('span', { class: 'ap-dmg', title: 'Damage' }, icon('dmg', 'Damage'), num(u.dmg)), shield, pips),
            st);
        const floats = h('span', { class: 'arena-floats', style: { '--x': x, '--y': y - ht - 2 } });
        const call = h('span', { class: 'arena-call', style: { '--x': x, '--y': y - ht - 2 }, hidden: true });
        layer.append(el, plate, floats, call);
        return { u, el, plate, floats, call, hpFill, hpNum, shield, pips, st, statuses: [], top: y - ht };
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
        f.pips.title = tr(ready ? 'Ability ready' : `Ability ready in ${f.u.cost - charge} ${f.u.cost - charge === 1 ? 'turn' : 'turns'}`);
    }
    function setStatuses(f, list) {
        f.statuses = list.map((s) => ({ ...s }));
        f.st.replaceChildren(...f.statuses.map((s) => {
            const def = STATUSES[s.id];
            return h('span', { class: `ap-status ${def.bad ? 'is-bad' : 'is-good'}`, title: t(s.turns === 1 ? '{status}: {text} {n} turn left.' : '{status}: {text} {n} turns left.', { status: def.name, text: t(def.text, { power: s.power }), n: s.turns }) },
                icon(def.icon, def.name), h('b', null, s.turns));
        }));
    }
    function flash(f, cls, ms = 400) {
        f.el.classList.remove(cls);
        void f.el.offsetWidth;                       // restart the animation
        f.el.classList.add(cls);
        setTimeout(() => f.el.classList.remove(cls), ms);
    }
    let life = FLOAT_MS;
    /** A number or a word over a fighter, for a while; one that comes while another still shows goes above it (and above its bubble). */
    function float(f, text, cls) {
        const n = h('span', { class: `fight-num arena-num ${cls}`, style: { '--i': f.floats.childElementCount + (f.call.hidden ? 0 : 1), '--life': `${life}ms` } }, text);
        f.floats.append(n);
        setTimeout(() => n.remove(), life);
    }
    /** The bubble over a fighter saying the move (or the passive) it is making; `ms`: it goes by itself; `tag`: a small word over it. */
    function shout(f, text, cls = '', ms = 0, tag = '') {
        f.call.replaceChildren(...(tag ? [h('small', null, tag)] : []), typeof text === 'string' ? tr(text) : text);
        f.call.className = `arena-call ${cls}`.trim();
        f.call.hidden = false;
        clearTimeout(f.callTimer);
        if (ms) f.callTimer = setTimeout(() => { f.call.hidden = true; }, ms);
    }
    const hush = () => { for (const f of Object.values(fighters)) { clearTimeout(f.callTimer); f.call.hidden = true; } };

    // ---- the feed: a row a turn, its results added as they land
    const face = (u) => h('span', { class: `feed-face ${u.side === 0 ? 'is-mine' : 'is-foe'}` }, pix(`assets/mini/${u.cardId}.png`, unitLabel(u)));
    let row = null;
    let owner = null;                    // whose turn the last row is
    let up = null;                       // whose turn began, its row not written yet (it is, with the first thing it does)
    // the part of the row being written: whose move or passive it is (`subject`: its own results need no face again),
    // and the last result in it (more results on the same one join it, behind the same face)
    // (each part is its own piece of the row: a turn too long for one line breaks between them, never inside one)
    let part = { subject: null, last: null, el: null };
    function newRow(u) {
        row = h('div', { class: 'feed-row is-new' }, face(u));
        owner = u.id;
        begin(u.id);
        feed.append(row);
        while (feed.childElementCount > FEED_ROWS) feed.firstChild.remove();
        for (const r of feed.children) if (r !== row) r.classList.remove('is-new');
    }
    const ensureRow = () => { if (up) { newRow(up); up = null; } };
    /** Adds to the row of this turn: a part (a move's name) or a result (made by `result`). */
    const say = (...parts) => {
        ensureRow();
        part.el?.append(...parts.filter(Boolean));
        fits();
    };
    /** The feed keeps one height: when the turns in it are more than it holds, the oldest fade out at its top. */
    // (rows sit at its bottom, so what does not fit is over its top edge: not counted in its scrollHeight)
    const fits = () => feed.classList.toggle('is-full', !!feed.firstElementChild && feed.firstElementChild.getBoundingClientRect().top < feed.getBoundingClientRect().top - 1);
    /**
     * A result on `u`: its face and the number. To keep a turn short: more results on the same one join
     * behind its face; the same result on several (a hit on all for -16 each) shows their faces once with
     * the number; and the subject's own needs no face.
     */
    function result(u, text, cls = '') {
        ensureRow();
        const last = part.last;
        if (last && last.ids.includes(u.id) && last.ids.length === 1) { last.el.append(h('b', { class: cls }, text)); last.texts.push(text); return null; }
        if (last && !last.ids.includes(u.id) && last.texts.length === 1 && last.texts[0] === text && u.id !== part.subject && !last.ids.includes(part.subject)) {
            last.faces.append(face(u));
            last.ids.push(u.id);
            return null;
        }
        const faces = h('span', { class: 'feed-faces' }, u.id === part.subject ? null : face(u));
        const el = h('span', { class: 'feed-hit' }, faces, h('b', { class: cls }, text));
        part.last = { ids: [u.id], el, faces, texts: [text] };
        queueMicrotask(fits);            // (once the caller has put it in)
        return el;
    }
    /** A new part of the row: a move (or a passive) of `id`. */
    function begin(id) {
        part = { subject: id, last: null, el: h('span', { class: 'feed-part' }) };
        row?.append(part.el);
    }

    for (const u of initial.units) if (u) fighters[u.id] = make(u);
    feed.setAttribute('aria-live', 'polite');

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
        life = FLOAT_MS / speed;
        hush();
        for (const e of events) {
            if (!alive()) return;
            const f = e.unit == null ? null : fighters[e.unit];
            switch (e.t) {
                case 'round': await pause('round'); break;
                case 'turn':
                    for (const x of Object.values(fighters)) x.el.classList.toggle('is-turn', x === f);
                    up = unit(e.unit);
                    break;
                case 'charge': setCharge(f, e.charge); break;
                case 'action': {
                    // (the first turn of a battle began before the arena was there: its row starts here)
                    if (!up && owner !== e.unit) up = unit(e.unit);
                    ensureRow();
                    begin(e.unit);
                    const ability = e.type === 'ability';
                    shout(f, e.name, ability ? 'is-ability' : '');
                    say(h('b', { class: `feed-move ${ability ? 'is-ability' : ''}`.trim() }, e.name), h('span', { class: 'feed-arrow', 'aria-hidden': 'true' }, '›'));
                    if (e.target != null) flash(fighters[e.target], 'is-aimed', STEP.action / speed);
                    flash(f, f.u.side === 0 ? 'is-acting-up' : 'is-acting-down', 400 / speed);
                    await pause('action');
                    break;
                }
                case 'damage': {
                    setHp(f, e.hp);
                    setShield(f, e.shield);
                    const cls = e.kind === 'burn' ? 'is-burn' : e.strong ? 'is-strong' : e.weak ? 'is-weak' : '';      // (strong: gold and larger, weak: grey)
                    float(f, `-${num(e.amount)}`, cls);
                    // (an element's hit says so as it lands: Strong over its number, or Weak)
                    const word = e.kind === 'burn' ? '' : e.strong ? 'Strong' : e.weak ? 'Weak' : '';
                    if (word) float(f, word, `${cls} is-tag`);
                    // (a status hurting at the start of a turn says which, before its number)
                    if (STATUSES[e.kind]) { ensureRow(); begin(e.unit); say(h('i', { class: 'feed-why' }, STATUSES[e.kind].name)); }
                    say(result(f.u, word ? `-${num(e.amount)} ${word}` : `-${num(e.amount)}`, cls));
                    flash(f, 'is-hit', 300);
                    await pause('damage');
                    break;
                }
                case 'heal': setHp(f, e.hp); float(f, `+${num(e.amount)}`, 'is-heal'); say(result(f.u, `+${num(e.amount)}`, 'is-heal')); await pause('heal'); break;
                case 'shield': setShield(f, e.shield); float(f, 'Shield', 'is-word'); say(result(f.u, `Shield ${num(e.shield)}`, 'is-word')); await pause('shield'); break;
                case 'status': {
                    const rest = f.statuses.filter((s) => s.id !== e.id);
                    setStatuses(f, [...rest, { id: e.id, turns: e.turns, power: e.power }]);
                    float(f, STATUSES[e.id].name, STATUSES[e.id].bad ? 'is-bad' : 'is-word');
                    say(result(f.u, STATUSES[e.id].name, STATUSES[e.id].bad ? 'is-bad' : 'is-word'));
                    await pause('status');
                    break;
                }
                case 'turns': setStatuses(f, f.statuses.map((s) => (s.id === e.id ? { ...s, turns: e.turns } : s))); break;
                case 'expire': setStatuses(f, f.statuses.filter((s) => s.id !== e.id)); break;
                case 'cleanse': setStatuses(f, f.statuses.filter((s) => !STATUSES[s.id].bad)); break;
                case 'evade': { const w = e.pct ? `-${e.pct}%` : 'Dodged'; float(f, w, 'is-word'); say(result(f.u, w, 'is-word')); await pause('evade'); break; }
                case 'trigger':
                    // a passive answering: its own bubble, and its name in the row before what it does
                    shout(f, e.name, 'is-passive', (STEP.trigger + STEP.damage) / speed, 'Passive');
                    ensureRow();
                    begin(e.unit);
                    say(h('span', { class: 'feed-trig' }, e.unit === owner ? null : face(f.u), h('small', { class: 'feed-tag' }, 'Passive'), h('i', null, e.name)), h('span', { class: 'feed-arrow', 'aria-hidden': 'true' }, '›'));
                    await pause('trigger');
                    break;
                case 'skip': if (!up && owner !== e.unit) up = unit(e.unit); shout(f, 'Stunned', 'is-bad'); say(h('b', { class: 'feed-move is-bad' }, 'Stunned: loses the turn')); await pause('skip'); break;
                case 'death':
                    setHp(f, 0);
                    setStatuses(f, []);
                    setShield(f, 0);
                    say(result(f.u, t('Down', null, 'fainted'), 'is-bad'));
                    await pause('death');
                    break;
                default: break;
            }
        }
        // (the bubble stays a moment after the move, then goes)
        for (const x of Object.values(fighters)) if (!x.call.hidden) { clearTimeout(x.callTimer); x.callTimer = setTimeout(() => { x.call.hidden = true; }, 600 / speed); }
    }

    return {
        sync, play,
        /** Marks the fighters the player may pick right now. */
        setTargets(ids) {
            for (const [id, f] of Object.entries(fighters)) f.el.classList.toggle('is-target', ids.includes(Number(id)));
        },
        /** Takes the fighters off the map. */
        close() { layer.remove(); },
    };
}
