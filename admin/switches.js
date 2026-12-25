// The stats page's switches: a part of the game shut for a while (js/data/features.js SWITCHES, server/admin.js
// adminSwitches). The game's server reads them within 15 seconds; a player in a part switched off is sent out of it at
// their next move or look (within about a minute), and nobody can go in until it is on again.
import { SWITCHES } from '../js/data/features.js';
import { ago, empty, esc } from './view.js';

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
    return `${said ? `<p class="${bad ? 'bad' : 'quiet'}" role="status">${esc(said)}</p>` : ''}<div class="switches">${SWITCHES.filter((w) => !w.parent).map(row).join('')}</div>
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
