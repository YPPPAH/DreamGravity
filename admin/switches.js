// The stats page's switches: a part of the game shut for a while (js/data/features.js SWITCHES, server/admin.js
// adminSwitches). The game's server reads them within 15 seconds; a player in a part switched off is sent out of it at
// their next move or look (within about a minute), and nobody can go in until it is on again.
import { SWITCHES } from '../js/data/features.js';
import { WORLDMAP } from '../js/data/worldmap.js';
import { ago, empty, esc, icon } from './view.js';

/** The switches by the map they are on, in the world map's order: [map id, switch ids]. A switch on none (the merchants
 *  travel, trading and the rest are the whole game's) is under "Everywhere", last. A test checks each is in one only. */
export const SWITCH_MAPS = [
    ['outpost', ['forge', 'trips', 'deep']],              // (the Deep: in the Cave, a room of the Outpost)
    ['plaza', ['market', 'casino', 'museum', 'magic', 'smithy', 'jeweler', 'clothes', 'petshop', 'nightshop', 'town', 'buildings', 'bingo']],
    ['forest', ['forest']],
    ['lake', ['lake']],
    ['river', ['river']],
    ['mountains', ['mine']],
    ['hollow', ['hollow', 'giant']],                      // (the Giant: in the Hollow once it is on; in the Forest before)
];
/** The groups the part draws: [name, picture HTML, the place switches in it, in SWITCHES' order]. */
export function switchGroups() {
    const placed = new Set(SWITCH_MAPS.flatMap(([, ids]) => ids)), top = SWITCHES.filter((w) => !w.parent);
    const pic = (id) => {
        const [w, h] = WORLDMAP.places[id].size, k = Math.max(1, Math.floor(Math.min(56 / w, 40 / h)));
        return `<span class="map-pic"><img src="assets/map/${id}.png" alt="" width="${w * k}" height="${h * k}"></span>`;
    };
    return [...SWITCH_MAPS.map(([id, ids]) => [WORLDMAP.places[id].name, pic(id), top.filter((w) => ids.includes(w.id))]),
        ['Everywhere', `<span class="map-pic">${icon('gear')}</span>`, top.filter((w) => !placed.has(w.id))]].filter((g) => g[2].length);
}

/** What the part draws from: the switches as the server said ({ now, switches }, null: not here yet), and what went wrong.
 *  `open`: the places whose benches are shown (one with a bench off shows them anyway). */
export const switchState = { got: null, said: '', bad: false, busy: '', open: new Set() };

/** A place's benches, each a switch of its own (js/data/features.js: `parent`). */
const benchesOf = (id) => SWITCHES.filter((w) => w.parent === id);

export function switchList() {
    const { got, said, bad, busy, open } = switchState;
    if (!got) return empty(bad ? esc(said) : 'Loading the switches.');
    // (a switch that starts off, js/data/features.js `start`, is off until it is switched on the first time: no row yet)
    const offAt = (w) => got.switches.find((x) => x.id === w.id && x.off) || (w.start === 'off' && !got.switches.some((x) => x.id === w.id) ? { id: w.id, off: true, at: null } : null);
    const offText = (r) => (r.at == null ? 'Off · never switched on yet' : `Off · ${ago(r.at, got.now).toLowerCase()}`);
    const button = (w, off) => `<button type="button" class="btn${off ? ' go' : ''}" data-switch="${w.id}" data-off="${off ? 0 : 1}" ${busy ? 'disabled' : ''} aria-pressed="${!off}">${busy === w.id ? '…' : off ? 'Switch on' : 'Switch off'}</button>`;
    const bench = (w, placeOff) => {
        const r = offAt(w);
        return `<div class="switch switch--bench${r ? ' is-off' : ''}${placeOff && !r ? ' is-under' : ''}"><span class="lab"><b>${esc(w.name)}</b><small>${r ? offText(r) : placeOff ? 'Shut with the place' : 'On'}</small></span>${button(w, !!r)}</div>`;
    };
    const row = (w) => {
        const r = offAt(w), subs = benchesOf(w.id), subsOff = subs.filter(offAt).length;
        const shown = subs.length && (open.has(w.id) || subsOff > 0);
        const state = r ? offText(r) : subsOff ? `On · ${subsOff} of ${subs.length} off` : 'On';
        const fold = subs.length ? `<button type="button" class="bench-fold" data-fold="${w.id}" aria-expanded="${shown ? 'true' : 'false'}" ${subsOff ? 'disabled' : ''}>${subs.length} inside</button>` : '';
        return `<div class="switch-box${subs.length ? ' has-benches' : ''}"><div class="switch${r ? ' is-off' : subsOff ? ' is-part' : ''}"><span class="lab"><b>${esc(w.name)}</b><small>${state}${fold}</small></span>${button(w, !!r)}</div>${shown ? `<div class="benches">${subs.map((b) => bench(b, !!r)).join('')}</div>` : ''}</div>`;
    };
    // (by map: each with its picture from the world map, and how many of its switches are off, a bench counting too)
    const offIn = (list) => list.flatMap((w) => [w, ...benchesOf(w.id)]).filter(offAt).length;
    const group = ([name, pic, list]) => { const n = offIn(list); return `<section class="switch-map"><h3 class="ghead map-head">${pic}<b>${esc(name)}</b><small class="${n ? 'is-off' : ''}">${n ? `${n} off` : 'All on'}</small></h3><div class="switches">${list.map(row).join('')}</div></section>`; };
    return `${said ? `<p class="${bad ? 'bad' : 'quiet'}" role="status">${esc(said)}</p>` : ''}${switchGroups().map(group).join('')}
    <p class="quiet">Switched off, a part says "temporarily unavailable" to anyone going in, and its moves are refused. Players inside are sent out at their next move or look, within about a minute. Nothing of theirs is lost. A place's benches can be switched off one by one ("inside"): the rest of the place stays open.</p>`;
}

export function switchButtons({ ask, draw }) {
    const s = switchState;
    async function send(sw) {
        try {
            s.got = await ask({ switch: sw });
            Object.assign(s, { said: '', bad: false });
        } catch (e) {
            Object.assign(s, { said: e.message, bad: true });
        } finally { s.busy = ''; draw(); }
    }
    document.addEventListener('click', (e) => {
        const f = e.target.closest('button[data-fold]');
        if (f) {
            if (s.open.has(f.dataset.fold)) s.open.delete(f.dataset.fold); else s.open.add(f.dataset.fold);
            draw();
            return;
        }
        const b = e.target.closest('button[data-switch]');
        if (!b || s.busy) return;
        const w = SWITCHES.find((x) => x.id === b.dataset.switch);
        const off = b.dataset.off === '1';
        if (off && !confirm(`Switch off ${w.name}? ${w.parent ? 'Nobody can use it; the rest of the place stays open.' : 'Players in it are sent out.'}`)) return;
        if (w.parent) s.open.add(w.parent);           // (its place's benches stay shown)
        s.busy = w.id;
        draw();
        send({ do: 'set', id: w.id, off });
    });
    return { load: () => send({ do: 'list' }) };
}
