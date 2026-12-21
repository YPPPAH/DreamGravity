// The stats page's switches: a part of the game shut for a while (js/data/features.js SWITCHES, server/admin.js
// adminSwitches). The game's server reads them within 15 seconds; a player in a part switched off is sent out of it at
// their next move or look (within about a minute), and nobody can go in until it is on again.
import { SWITCHES } from '../js/data/features.js';
import { ago, empty, esc } from './view.js';

/** What the part draws from: the switches as the server said ({ now, switches }, null: not here yet), and what went wrong. */
export const switchState = { got: null, said: '', bad: false, busy: '' };

export function switchList() {
    const { got, said, bad, busy } = switchState;
    if (!got) return empty(bad ? esc(said) : 'Loading the switches.');
    const row = (w) => {
        const r = got.switches.find((x) => x.id === w.id), off = !!r?.off;
        return `<div class="switch${off ? ' is-off' : ''}"><span class="lab"><b>${esc(w.name)}</b><small>${off ? `Off · ${ago(r.at, got.now).toLowerCase()}` : 'On'}</small></span>
        <button type="button" class="btn${off ? ' go' : ''}" data-switch="${w.id}" data-off="${off ? 0 : 1}" ${busy ? 'disabled' : ''} aria-pressed="${!off}">${busy === w.id ? '…' : off ? 'Switch on' : 'Switch off'}</button></div>`;
    };
    return `${said ? `<p class="${bad ? 'bad' : 'quiet'}" role="status">${esc(said)}</p>` : ''}<div class="switches">${SWITCHES.map(row).join('')}</div>
    <p class="quiet">Switched off, a part says "temporarily unavailable" to anyone going in, and its moves are refused. Players inside are sent out at their next move or look, within about a minute. Nothing of theirs is lost.</p>`;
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
        const b = e.target.closest('button[data-switch]');
        if (!b || s.busy) return;
        const w = SWITCHES.find((x) => x.id === b.dataset.switch);
        const off = b.dataset.off === '1';
        if (off && !confirm(`Switch off ${w.name}? Players in it are sent out.`)) return;
        s.busy = w.id;
        draw();
        send({ do: 'set', id: w.id, off });
    });
    return { load: () => send({ do: 'list' }) };
}
