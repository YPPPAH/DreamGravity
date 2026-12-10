// The quest on the screen: the old fisher's request (the River's hut), once taken on there. A small board at
// the top left of the world: each fish he wants with how many you hold of it, then "Bring them to the hut";
// once brought, when he has a new one (midnight UTC); the next day, that a new one waits. A tap shows the
// way (at the River: the tutorial's arrow over the hut; elsewhere, where it is).
import { CARDS } from '../data/cards.js';
import { hutWant } from '../game/river.js';
import { h, pix, num } from './dom.js';
import { dateKey, now } from './platform.js';

/** "5h 12m" (or "12m", "40s") to the next midnight UTC from `t`. */
function toMidnight(t) {
    const d = new Date(t);
    const left = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) - t;
    const m = Math.ceil(left / 60000);
    return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : m > 1 ? `${m}m` : `${Math.ceil(left / 1000)}s`;
}

/**
 * @param {{ ui, store, scene: () => string }} o
 * @returns {{ el: HTMLElement, refresh(): void }}
 */
export function createQuest({ ui, store, scene }) {
    const el = h('button', { type: 'button', class: 'quest', hidden: true });
    el.addEventListener('click', () => {
        if (scene() === 'river') ui.pointAt('hut');
        else ui.toast('The old fisher\'s hut is at the River, in the woods.');
    });

    function refresh() {
        const s = store.save;
        const r = s.river;
        const day = dateKey();
        // taken on today and not yet brought; brought today (when to come back); or taken on another day (a new one waits)
        const state = !r?.hutTaken ? null : r.hut === day ? 'done' : r.hutTaken === day ? 'open' : 'new';
        el.hidden = !state;
        if (!state) return;
        const want = state === 'open' ? hutWant(s.seed, day) : [];
        const held = {};
        for (const c of Object.values(s.cards)) held[c.id] = (held[c.id] || 0) + 1;
        const ready = want.length && want.every((w) => (held[w.id] || 0) >= w.n);
        const key = JSON.stringify([state, want.map((w) => Math.min(held[w.id] || 0, w.n)), state === 'done' ? toMidnight(now()) : '']);
        if (el.dataset.shown === key) return;
        el.dataset.shown = key;
        el.classList.toggle('is-ready', !!ready || state === 'new');
        el.setAttribute('aria-label', state === 'open' ? 'The old fisher\'s request: show the way to his hut' : 'The old fisher: show the way to his hut');
        el.replaceChildren(
            h('b', { class: 'quest-title' }, 'Old fisher'),
            ...(state === 'open' ? [
                ...want.map((w) => {
                    const have = Math.min(held[w.id] || 0, w.n);
                    const seen = !!s.index[w.id];
                    return h('span', { class: `quest-line ${have >= w.n ? 'is-done' : ''}`.trim() },
                        pix(seen ? `assets/art/${w.id}.png` : `assets/sil/${w.id}.png`, '', 'quest-pic'),
                        h('span', { class: 'quest-name' }, CARDS[w.id].name),                       // (named, as the hut names them)
                        h('span', { class: 'quest-n' }, `${num(have)}/${num(w.n)}`));
                }),
                h('span', { class: 'quest-foot' }, ready ? 'Bring them to the hut' : 'Fish them at the River'),
            ] : state === 'done' ? [
                h('span', { class: 'quest-foot' }, 'Done! A new request in'),
                h('span', { class: 'quest-time' }, toMidnight(now())),
            ] : [
                h('span', { class: 'quest-foot' }, 'A new request waits at the hut'),
            ]));
    }

    return { el, refresh };
}
