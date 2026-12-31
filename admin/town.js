// The stats page's town buildings (js/game/townbuilt.js, server/admin.js adminTown): which town projects' buildings stand
// in town for good, which projects are given to now: before the town hall stands, the one the Plaza's lot works on
// (js/game/town.js townCurrent: the owner's pick while it is not built, else the first not built); once it stands (and
// "Town buildings" is on), up to three posted on the board inside it (townPosted: those begun, then the owner's pick, then
// the next in order). Buttons to put a project up next, to lock a building its project finished (it stands, every gift
// kept, but nobody goes in or uses it: js/data/features.js LOCKS; never taken down, the owner's word of 2026-12-31), or,
// for a test, to build one here and take it down again (what was given to its project is kept on record). The game's
// server reads them within a minute (a lock: within 15 seconds).
import { T } from '../js/data/tuning.js';
import { townCurrent, townPosted } from '../js/game/town.js';
import { ago, empty, esc } from './view.js';

/** What the part draws from: the buildings as the server said ({ now, built, pick, begun, board, locked }, null: not here
 *  yet), and what went wrong. */
export const townState = { got: null, said: '', bad: false, busy: '' };

export function townList() {
    const { got, said, bad, busy } = townState;
    if (!got) return empty(bad ? esc(said) : 'Loading the buildings.');
    const built = got.built.map((r) => r.id);
    const board = !!got.board && built.includes('townhall');
    // (js/game/town.js townPosted, with the server's word on the switch: the admin page keeps none of its own)
    const posted = board ? townPosted(got.now, built, got.pick, got.begun || [], true) : [townCurrent(got.now, built, got.pick)].filter(Boolean);
    const busyNow = (got.begun || []).filter((id) => !built.includes(id));
    const row = (p) => {
        const r = got.built.find((x) => x.id === p.id), up = posted.includes(p.id), mine = got.pick === p.id;
        // (finished: its project reached its last mark, the week it did said; locked: by the Lock button, below)
        const finished = !!r?.week, locked = finished && (got.locked || []).includes(p.id);
        const state = r ? (finished ? `Built the week of ${esc(r.week)}${locked ? ' · locked' : ''}` : `Built here · ${ago(r.at, got.now).toLowerCase()}`)
            : up ? `${board ? 'On the board' : 'On the lot'} now${mine ? ' · your pick' : ''}${busyNow.includes(p.id) ? ' · given to' : ''}`
                : mine ? 'Next up · your pick' : 'Waiting its turn';
        const off = busy ? 'disabled' : '', wait = busy === p.id ? '…' : '';
        const build = finished
            ? `<button type="button" class="btn${locked ? ' go' : ''}" data-town-lock="${p.id}" data-locked="${locked ? 0 : 1}" ${off} aria-pressed="${locked}" title="${locked ? `Unlock: ${UNLOCK}` : `Lock: ${LOCK}`}">${wait || (locked ? 'Unlock' : 'Lock')}</button>`
            : `<button type="button" class="btn${r ? '' : ' go'}" data-building="${p.id}" data-built="${r ? 0 : 1}" ${off} aria-pressed="${!!r}" title="${r ? `Take down: ${DOWN}` : `Build: ${BUILD}`}">${wait || (r ? 'Take down' : 'Build')}</button>`;
        const pick = !r && !up && !mine ? `<button type="button" class="btn" data-town-pick="${p.id}" ${off}>${board ? 'Next up' : 'Put on the lot'}</button>` : '';
        return `<div class="switch${locked ? ' is-off' : r ? '' : up ? ' is-part' : ' is-off'}"><span class="lab"><b>${esc(p.name)}</b><small>${state}</small></span><span class="town-btns">${pick}${build}</span></div>`;
    };
    const how = board
        ? `The town hall stands: up to ${T.town.posted} projects are posted on the board inside it at once, and each is given to till its building is built. A project somebody gave to keeps its place; a place that comes free takes your pick, else the next one in order.`
        : posted.length ? 'The lot works on one project till its building is built: everybody\u2019s gifts to it count for as many weeks as it takes. Then it goes on to the next one in order, or to the one you put on the lot. Once the town hall stands (and "Town buildings" is on), the projects are posted on a board inside it instead, several at once.'
            : 'Every building is built: the lot rests till new projects are added.';
    return `${said ? `<p class="${bad ? 'bad' : 'quiet'}" role="status">${esc(said)}</p>` : ''}<div class="switches">${T.town.projects.map(row).join('')}</div>
    <p class="quiet">${how}${board && !posted.length ? ' Every building is built: the board rests till new projects are added.' : ''} Shown in town only while "Town buildings" is switched on.</p>
    <ul class="quiet town-how"><li><b>Lock</b>: ${LOCK}</li><li><b>Take down</b>: ${DOWN}</li><li><b>Build</b>: ${BUILD}</li></ul>`;
}
// (each button's one line, under the list and over the button)
const LOCK = 'for a building its project finished, never taken down. Locked, it still stands and every gift to it is kept, but nobody can go in or use it till you unlock it.';
const UNLOCK = 'opens it to everybody again, as it was.';
const DOWN = 'for a building built here, a test. It goes for everybody, and its project starts again from nothing: what was given to it is kept on record, no longer counted.';
const BUILD = 'a test: the building stands at once, for everybody.';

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
            const board = !!s.got?.board && s.got.built.some((r) => r.id === 'townhall');
            if (!confirm(board ? `Put the ${p.name} up next? It goes on the board as soon as a place on it is free.`
                : `Put the ${p.name} on the lot? Gifts go to it from now on; what was given to the project on the lot now stays kept for it.`)) return;
            s.busy = p.id;
            draw();
            send({ do: 'pick', id: p.id });
            return;
        }
        const l = e.target.closest('button[data-town-lock]');
        if (l && !s.busy) {
            const p = T.town.projects.find((x) => x.id === l.dataset.townLock);
            const locked = l.dataset.locked === '1';
            if (locked && !confirm(`Lock the ${p.name}? It still stands and every gift to it is kept, but nobody can go in or use it till you unlock it.`)) return;
            s.busy = p.id;
            draw();
            send({ do: 'lock', id: p.id, locked });
            return;
        }
        const b = e.target.closest('button[data-building]');
        if (!b || s.busy) return;
        const p = T.town.projects.find((x) => x.id === b.dataset.building);
        const built = b.dataset.built === '1';
        if (!built && !confirm(`Take down the ${p.name}? It is gone for everybody, and its project starts again from nothing: what was given to it is kept on record, no longer counted.`)) return;
        s.busy = p.id;
        draw();
        send({ do: 'set', id: p.id, built });
    });
    return { load: () => send({ do: 'list' }) };
}
