// The stats page's town buildings (js/game/townbuilt.js, server/admin.js adminTown): which town projects' buildings stand
// in town for good, and (for a test) build one or take it down. The game's server reads them within a minute. They show
// only while the "Town buildings" switch is on.
import { T } from '../js/data/tuning.js';
import { ago, empty, esc } from './view.js';

/** What the part draws from: the buildings as the server said ({ now, built }, null: not here yet), and what went wrong. */
export const townState = { got: null, said: '', bad: false, busy: '' };

export function townList() {
    const { got, said, bad, busy } = townState;
    if (!got) return empty(bad ? esc(said) : 'Loading the buildings.');
    const row = (p) => {
        const r = got.built.find((x) => x.id === p.id);
        const state = !r ? 'Not built' : r.week ? `Built the week of ${esc(r.week)}` : `Built here · ${ago(r.at, got.now).toLowerCase()}`;
        const button = `<button type="button" class="btn${r ? '' : ' go'}" data-building="${p.id}" data-built="${r ? 0 : 1}" ${busy ? 'disabled' : ''} aria-pressed="${!!r}">${busy === p.id ? '…' : r ? 'Take down' : 'Build'}</button>`;
        return `<div class="switch${r ? '' : ' is-off'}"><span class="lab"><b>${esc(p.name)}</b><small>${state}</small></span>${button}</div>`;
    };
    return `${said ? `<p class="${bad ? 'bad' : 'quiet'}" role="status">${esc(said)}</p>` : ''}<div class="switches">${T.town.projects.map(row).join('')}</div>
    <p class="quiet">A town project's building is built for good the first time a week of it reaches its last mark. Built here, it stands at once (for a test); taken down, it is gone till a week builds it again. Shown only while "Town buildings" is switched on.</p>`;
}

export function townButtons({ ask, draw }) {
    const s = townState;
    async function send(town) {
        try {
            s.got = await ask({ town });
            Object.assign(s, { said: '', bad: false });
        } catch (e) {
            Object.assign(s, { said: e.message, bad: true });
        } finally { s.busy = ''; draw(); }
    }
    document.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-building]');
        if (!b || s.busy) return;
        const p = T.town.projects.find((x) => x.id === b.dataset.building);
        const built = b.dataset.built === '1';
        if (!built && !confirm(`Take down the ${p.name}? It is gone for everybody till a week builds it again.`)) return;
        s.busy = p.id;
        draw();
        send({ do: 'set', id: p.id, built });
    });
    return { load: () => send({ do: 'list' }) };
}
