// Expedition loadouts: creatures kept together, chosen with one press at the Expeditions signpost and filled
// there or on the Squad tab. Each shows where it stands (a marker), and each creature in it whether it can go.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { uidOf } from '../game/cards.js';
import { squadUids } from '../game/ops.js';
import { returnsAt } from '../game/expeditions.js';
import { h, button, duration, setText } from './dom.js';
import { t, tr } from '../lang/index.js';
import { now } from './platform.js';
import { socket, pickCard } from './card.js';
import { filteredGrid } from './screens/cards.js';

const same = (a, b) => a.length === b.size && a.every((x) => b.has(x));

/**
 * Where a loadout stands: { kind, label, can, marks, trip }.
 * kind: 'empty', 'out' (all of it away: `trip` is the expedition back last), 'chosen' (its free creatures are those
 * picked now), 'ready' (all of it can go), 'some' (part of it can), 'squad' (none can: in the squad, or some away).
 * can: the creatures that can go now; marks: for each creature, 'out', 'squad' or null.
 */
export function loadoutState(s, l, chosen = null) {
    const away = new Map();
    for (const e of s.expeditions) for (const uid of e.cards) away.set(uid, e);
    const squad = new Set(squadUids(s));
    const marks = l.map((uid) => (away.has(uid) ? 'out' : squad.has(uid) ? 'squad' : null));
    const can = l.filter((_, i) => !marks[i]);
    if (!l.length) return { kind: 'empty', label: 'Empty', can, marks };
    if (marks.every((m) => m === 'out')) {
        const trip = l.map((uid) => away.get(uid)).sort((a, b) => returnsAt(b) - returnsAt(a))[0];
        return { kind: 'out', label: 'Out', can, marks, trip };
    }
    if (chosen && can.length && same(can, chosen)) return { kind: 'chosen', label: 'Chosen', can, marks };
    if (can.length === l.length) return { kind: 'ready', label: 'Ready', can, marks };
    if (can.length) return { kind: 'some', label: `${can.length} of ${l.length} free`, can, marks };
    return { kind: 'squad', label: marks.includes('squad') ? 'In squad' : 'Out', can, marks };
}

/** "Out · 12 min", or "Back" once it can be collected. */
const outText = (trip, left) => (returnsAt(trip) - now() > 0 ? `Out · ${left(returnsAt(trip) - now())}` : t('Back', null, 'returned'));

/** The loadout a trip out is shown on: the first that holds all its creatures (-1: none does). */
export const loadoutOfTrip = (s, e) => s.loadouts.findIndex((l) => e.cards.length && e.cards.every((uid) => l.includes(uid)));

/**
 * 'Send again' after trips came back (the loot sheet): each trip's creatures that are still held, on the same length,
 * when none of them is in the squad or out again, as many trips as there are free slots. @returns the startExpedition ops
 */
export function againOps(s, trips) {
    const squad = new Set(squadUids(s));
    const out = new Set(s.expeditions.flatMap((e) => e.cards));
    let free = T.expedition.slots - s.expeditions.length;
    const ops = [];
    for (const e of trips) {
        const cards = e.cards.filter((uid) => s.cards[uid]);
        if (free <= 0 || !cards.length || cards.some((uid) => squad.has(uid) || out.has(uid))) continue;
        ops.push({ type: 'startExpedition', tier: e.tier, cards });
        free--;
    }
    return ops;
}

/**
 * The loadouts as rows, each with its creatures and its marker.
 * `chosen`: the creatures picked to send (the signpost; null on the Squad tab). `onChoose(can)`: a press on a loadout
 * that can go (the signpost); a loadout is changed only with its own Edit (Fill) button. `left(ms)`: time left as text.
 * `onCollect(trip, button)`: the signpost: a loadout whose trip is back has Collect in place of Edit.
 * @returns {{ el: HTMLElement, onTick(): void }}
 */
export function loadoutRows(ui, { chosen = null, onChoose = null, noSlot = false, left, onCollect = null }) {
    const s = ui.store.save;
    const timers = [];
    const tripsOf = s.loadouts.map(() => []);
    for (const e of s.expeditions) { const i = loadoutOfTrip(s, e); if (i >= 0) tripsOf[i].push(e); }
    // (a trip that comes back while this is open: drawn again, for its Collect)
    if (onCollect) {
        const soon = s.expeditions.filter((e) => returnsAt(e) > now() && loadoutOfTrip(s, e) >= 0);
        if (soon.length) timers.push(() => { if (soon.some((e) => returnsAt(e) <= now())) { soon.length = 0; ui.refresh(); } });
    }
    // (a creature no longer held is left out: the server drops it at the next move)
    const rows = s.loadouts.map((all, i) => {
        const l = all.filter((uid) => s.cards[uid]);
        const st = loadoutState(s, l, chosen);
        const name = `Loadout ${i + 1}`;
        const tag = h('span', { class: `lo-tag lo-tag--${st.kind}` }, st.kind === 'out' ? outText(st.trip, left) : st.label);
        if (st.kind === 'out') timers.push(() => { setText(tag, outText(st.trip, left)); });
        const socks = h('span', { class: 'exp-socks' }, Array.from({ length: T.expedition.maxCards }, (_, k) => {
            const el = socket(s.cards[l[k]] || null, 'creature');
            if (st.marks[k]) { el.classList.add(`sock--${st.marks[k]}`); el.title += tr(st.marks[k] === 'out' ? ' (out on an expedition)' : ' (in your squad)'); }
            return el;
        }));
        const choose = onChoose && st.can.length && !noSlot;
        const edit = () => editLoadout(ui, i);
        const back = onCollect ? tripsOf[i].find((e) => returnsAt(e) <= now()) : null;
        const names = l.map((uid) => CARDS[s.cards[uid].id].name).join(', ') || 'empty';
        const parts = [h('b', { class: 'lo-name' }, name), socks, tag];
        const label = `${name}: ${names}. ${st.kind === 'out' ? tag.textContent : st.label}.`;
        return h('div', { class: `lo-row lo-row--${st.kind}`, data: { loadout: i } },
            onChoose ? h('button', {
                type: 'button', class: 'lo-main', 'aria-pressed': String(st.kind === 'chosen'), disabled: !choose,
                'aria-label': `${label}${choose ? ' Press to choose it.' : ''}`,
                onClick: () => onChoose(st.can, l, i),
            }, parts) : h('div', { class: 'lo-main lo-main--still', role: 'group', 'aria-label': label }, parts),
            back ? button('Collect', (ev) => onCollect(back, ev.currentTarget), { cls: 'lo-edit btn--go', title: `Collect what ${name} brought back` })
                : button(l.length ? 'Edit' : 'Fill', edit, { cls: 'lo-edit btn--quiet', title: `${l.length ? 'Change' : 'Fill'} ${name}` }));
    });
    return { el: h('div', { class: 'lo-list' }, rows), onTick() { for (const t of timers) t(); } };
}

const view = { element: 'all', sort: 'value' };

/**
 * A loadout to change: up to maxCards creatures, any the player holds. Each creature wears a marker, as the loadouts
 * do: Chosen (in this one), Out (on an expedition, with the time left), In squad, or the other loadout it is in.
 */
export function editLoadout(ui, no) {
    const s = ui.store.save, most = T.expedition.maxCards;
    const chosen = new Set(s.loadouts[no].filter((uid) => s.cards[uid]));
    const away = new Map();
    for (const e of s.expeditions) for (const uid of e.cards) away.set(uid, e);
    const squad = new Set(squadUids(s));
    const markOf = (uid) => {
        if (chosen.has(uid)) return ['Chosen', 'chosen'];
        const e = away.get(uid);
        if (e) return [returnsAt(e) > now() ? `Out · ${duration(returnsAt(e) - now())}` : t('Back', null, 'returned'), 'out'];
        if (squad.has(uid)) return ['In squad', 'squad'];
        const other = s.loadouts.map((l, i) => (i !== no && l.includes(uid) ? `Loadout ${i + 1}` : null)).filter(Boolean);
        return other.length ? [other.join(', '), 'other'] : null;
    };
    const mark = (el) => {
        el.querySelector('.card-badge')?.remove();
        const m = markOf(el.dataset.uid);
        if (m) el.append(h('span', { class: `card-badge lo-badge--${m[1]}` }, m[0]));
    };
    const list = Object.values(s.cards).filter((c) => CARDS[c.id].kind === 'creature');
    const count = h('span', { class: 'plain' });
    const save = button('Save', () => { if (ui.act({ type: 'setLoadout', no, cards: [...chosen] })) close(); }, { cls: 'btn--go' });
    const body = h('div', { class: 'pick' });
    const update = () => {
        setText(count, `${chosen.size} of ${most} chosen`);
        for (const el of body.querySelectorAll('.pick-card[data-uid]')) {
            el.classList.toggle('is-on', chosen.has(el.dataset.uid));
            el.setAttribute('aria-pressed', String(chosen.has(el.dataset.uid)));
            mark(el);
        }
    };
    const toggle = (uid) => {
        if (chosen.has(uid)) chosen.delete(uid);
        else if (chosen.size < most) chosen.add(uid);
        else { ui.toast(`A loadout holds ${most} creatures at most.`); return; }
        update();
    };
    body.append(
        h('h2', { class: 'head' }, `Loadout ${no + 1}`),
        h('p', { class: 'plain lo-key' }, h('span', { class: 'lo-tag lo-tag--chosen' }, 'Chosen'), h('span', { class: 'lo-tag lo-tag--out' }, 'Out'), h('span', { class: 'lo-tag lo-tag--in-squad' }, 'In squad'),
            ' Out or in your squad: it can be kept here, and goes when it is free.'),
        list.length ? filteredGrid(list, view, (c) => { const el = pickCard(c, { on: chosen.has(uidOf(c)), uid: uidOf(c), onClick: () => toggle(uidOf(c)) }); mark(el); return el; }) : h('p', { class: 'plain' }, 'You have no creatures yet.'),
        h('div', { class: 'row send-bar' }, save, button('Clear', () => { chosen.clear(); update(); }), button('Close', () => close()), count));
    const close = ui.modal(body, { cls: 'sheet--wide' });
    update();
}
