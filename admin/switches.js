// The stats page's switches: a part of the game shut for a while (js/data/features.js SWITCHES, server/admin.js
// adminSwitches). The game's server reads them within 15 seconds; a player in a part switched off is sent out of it at
// their next move or look (within about a minute), and nobody can go in until it is on again.
import { SWITCHES } from '../js/data/features.js';
import { WORLDMAP } from '../js/data/worldmap.js';
import { ago, empty, esc, icon, until } from './view.js';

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

/** What the part draws from: the switches as the server said ({ now, switches }, null: not here yet), and what went wrong. */
export const switchState = { got: null, said: '', bad: false, busy: '' };

/** A place's benches, each a switch of its own (js/data/features.js: `parent`). */
const benchesOf = (id) => SWITCHES.filter((w) => w.parent === id);

export function switchList() {
    const { got, said, bad, busy } = switchState;
    if (!got) return empty(bad ? esc(said) : 'Loading the switches.');
    // (a switch that starts off, js/data/features.js `start`, is off until it is switched on the first time: no row yet)
    const offAt = (w) => got.switches.find((x) => x.id === w.id && x.off) || (w.start === 'off' && !got.switches.some((x) => x.id === w.id) ? { id: w.id, off: true, at: null } : null);
    const offText = (r) => (r.at == null ? 'Off · never switched on yet' : `Off · ${ago(r.at, got.now).toLowerCase()}`);
    const button = (w, off) => `<button type="button" class="btn${off ? ' go' : ''}" data-switch="${w.id}" data-off="${off ? 0 : 1}" ${busy ? 'disabled' : ''} aria-pressed="${!off}">${busy === w.id ? '…' : off ? 'Switch on' : 'Switch off'}</button>`;
    const bench = (w, placeOff) => {
        const r = offAt(w);
        return `<div class="switch switch--bench${r ? ' is-off' : ''}${placeOff && !r ? ' is-under' : ''}"><span class="lab"><b>${esc(w.name)}</b><small>${r ? offText(r) : placeOff ? 'Shut with the place' : 'On'}</small></span>${button(w, !!r)}</div>`;
    };
    // (a place's benches always show, nested under it as a tree: the owner's ask, 0.48.35, where a fold hid them before)
    const row = (w) => {
        const r = offAt(w), subs = benchesOf(w.id), subsOff = subs.filter(offAt).length;
        const state = r ? offText(r) : subsOff ? `On · ${subsOff} of ${subs.length} inside off` : subs.length ? `On · ${subs.length} inside` : 'On';
        return `<div class="switch-box${subs.length ? ' has-benches' : ''}"><div class="switch${r ? ' is-off' : subsOff ? ' is-part' : ''}"><span class="lab"><b>${esc(w.name)}</b><small>${state}</small></span>${button(w, !!r)}</div>${subs.length ? `<div class="benches" role="group" aria-label="Inside ${esc(w.name)}">${subs.map((b) => bench(b, !!r)).join('')}</div>` : ''}</div>`;
    };
    // (by map: each with its picture from the world map, and how many of its switches are off, a bench counting too. A map
    // of one place, the River, has its benches side by side under it: `lone`)
    const offIn = (list) => list.flatMap((w) => [w, ...benchesOf(w.id)]).filter(offAt).length;
    const group = ([name, pic, list]) => { const n = offIn(list); return `<section class="switch-map"><h3 class="ghead map-head">${pic}<b>${esc(name)}</b><small class="${n ? 'is-off' : ''}">${n ? `${n} off` : 'All on'}</small></h3><div class="switches${list.length === 1 && benchesOf(list[0].id).length ? ' lone' : ''}">${list.map(row).join('')}</div></section>`; };
    return `${said ? `<p class="${bad ? 'bad' : 'quiet'}" role="status">${esc(said)}</p>` : ''}${switchGroups().map(group).join('')}
    <p class="quiet">Switched off, a part says "temporarily unavailable" to anyone going in, and its moves are refused. Players inside are sent out at their next move or look, within about a minute. Nothing of theirs is lost. What is inside a place, under it, can be switched off one by one: the rest of the place stays open.</p>`;
}

/** The next update's time (the owner's ask, 2026-12-30: "add a place on the admin to set a date and time for the next update
 *  that shows to players inside the game"): set here, kept with the switches (server/admin.js adminSwitches 'update'),
 *  shown in the game at the top of the screen with how long till then (js/ui/nextupdate.js) until it is past. */
export function updatePart() {
    const { got, said, bad, busy } = switchState;
    if (!got) return empty(bad ? esc(said) : 'Loading.');
    const at = got.next ?? null, local = (ms) => { const d = new Date(ms - new Date(ms).getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16); };
    const value = at ? local(at) : local(got.now + 86400000).slice(0, 11) + '20:00';
    const shown = at ? new Date(at).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '';
    const past = at && at <= got.now;
    return `${said ? `<p class="${bad ? 'bad' : 'quiet'}" role="status">${esc(said)}</p>` : ''}${at && !past ? `<p class="lead">Players see: <b>Update: ${esc(shown)}</b> <small>(in ${esc(until(at, got.now))})</small></p>` : `<p class="lead">No update is shown to the players${past ? ` (the last one, ${esc(shown)}, is past)` : ''}.</p>`}
    <div class="upd-set"><label>Day and time <small>(your own time)</small><input type="datetime-local" id="upd-at" value="${value}"></label>
    <button type="button" class="btn go" data-update="set" ${busy ? 'disabled' : ''}>${busy === 'update' ? '…' : at && !past ? 'Change' : 'Show it'}</button>
    ${at && !past ? `<button type="button" class="btn" data-update="clear" ${busy ? 'disabled' : ''}>Take it down</button>` : ''}</div>
    <p class="quiet">Shown at the top of the game's screen, in each player's own time, with how long till then: for 20 seconds when the game is opened, when a player comes back to it after 5 minutes or more away, and when the time is set or changed; it stays for the last 30 minutes. It goes by itself once the time is past. A page on another version than the server's cannot play: while the new version is going out it says the game is being updated, then loads itself again.</p>`;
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
        const u = e.target.closest('button[data-update]');
        if (u && !s.busy) {
            const at = u.dataset.update === 'clear' ? null : new Date(document.getElementById('upd-at')?.value || '').getTime();
            if (at !== null && !Number.isFinite(at)) { Object.assign(s, { said: 'Pick a day and a time.', bad: true }); draw(); return; }
            s.busy = 'update';
            draw();
            send({ do: 'update', at });
            return;
        }
        const b = e.target.closest('button[data-switch]');
        if (!b || s.busy) return;
        const w = SWITCHES.find((x) => x.id === b.dataset.switch);
        const off = b.dataset.off === '1';
        if (off && !confirm(`Switch off ${w.name}? ${w.parent ? 'Nobody can use it; the rest of the place stays open.' : 'Players in it are sent out.'}`)) return;
        s.busy = w.id;
        draw();
        send({ do: 'set', id: w.id, off });
    });
    return { load: () => send({ do: 'list' }) };
}
