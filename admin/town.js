// The stats page's town buildings (js/game/townbuilt.js, server/admin.js adminTown): which town projects' buildings stand
// in town for good, which project the Plaza's lot works on now (js/game/town.js townCurrent: the owner's pick while it is
// not built, else the first not built), and buttons to put another on the lot, or (for a test) build one or take it down.
// The game's server reads them within a minute. The buildings show only while the "Town buildings" switch is on.
import { T } from '../js/data/tuning.js';
import { townCurrent } from '../js/game/town.js';
import { ago, empty, esc } from './view.js';

/** What the part draws from: the buildings as the server said ({ now, built, pick }, null: not here yet), and what went wrong. */
export const townState = { got: null, said: '', bad: false, busy: '' };

export function townList() {
    const { got, said, bad, busy } = townState;
    if (!got) return empty(bad ? esc(said) : 'Loading the buildings.');
    const on = townCurrent(got.now, got.built.map((r) => r.id), got.pick);
    const row = (p) => {
        const r = got.built.find((x) => x.id === p.id), now = p.id === on;
        const state = r ? (r.week ? `Built the week of ${esc(r.week)}` : `Built here · ${ago(r.at, got.now).toLowerCase()}`) : now ? `On the lot now${got.pick === p.id ? ' · your pick' : ''}` : 'Waiting its turn';
        const build = `<button type="button" class="btn${r ? '' : ' go'}" data-building="${p.id}" data-built="${r ? 0 : 1}" ${busy ? 'disabled' : ''} aria-pressed="${!!r}">${busy === p.id ? '…' : r ? 'Take down' : 'Build'}</button>`;
        const pick = !r && !now ? `<button type="button" class="btn" data-town-pick="${p.id}" ${busy ? 'disabled' : ''}>Put on the lot</button>` : '';
        return `<div class="switch${r ? '' : now ? ' is-part' : ' is-off'}"><span class="lab"><b>${esc(p.name)}</b><small>${state}</small></span><span class="town-btns">${pick}${build}</span></div>`;
    };
    return `${said ? `<p class="${bad ? 'bad' : 'quiet'}" role="status">${esc(said)}</p>` : ''}<div class="switches">${T.town.projects.map(row).join('')}</div>
    <p class="quiet">${on ? 'The lot works on one project till its building is built: everybody\u2019s gifts to it count for as many weeks as it takes. Then it goes on to the next one in order, or to the one you put on the lot.' : 'Every building is built: the lot rests till new projects are added.'} Built here, a building stands at once (for a test); taken down, its project starts again from nothing (what was given to it is cleared). Shown in town only while "Town buildings" is switched on.</p>`;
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
        const k = e.target.closest('button[data-town-pick]');
        if (k && !s.busy) {
            const p = T.town.projects.find((x) => x.id === k.dataset.townPick);
            if (!confirm(`Put the ${p.name} on the lot? Gifts go to it from now on; what was given to the project on the lot now stays kept for it.`)) return;
            s.busy = p.id;
            draw();
            send({ do: 'pick', id: p.id });
            return;
        }
        const b = e.target.closest('button[data-building]');
        if (!b || s.busy) return;
        const p = T.town.projects.find((x) => x.id === b.dataset.building);
        const built = b.dataset.built === '1';
        if (!built && !confirm(`Take down the ${p.name}? It is gone for everybody, and its project starts again from nothing: what was given to it is cleared.`)) return;
        s.busy = p.id;
        draw();
        send({ do: 'set', id: p.id, built });
    });
    return { load: () => send({ do: 'list' }) };
}
