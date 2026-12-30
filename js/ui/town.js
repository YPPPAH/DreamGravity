// Town projects on screen (the rules: js/game/town.js; its numbers: js/data/tuning/town.js). Before the town hall stands,
// the Plaza's lot shows the project it works on (js/game/town.js townKey) at the stage everybody's gifts have reached (its
// pictures: tools/art/townlot.py, swapped with world.setSprite). Once it stands, the projects are posted on the board in
// the town hall (js/game/town.js townPosted: up to three at once), each a poster at its marks (tools/art/townhall.py), and
// the lot is gone. Walking up to the lot's board or to a poster opens the give window of its project: the project's rows
// as cards with the shared counts on them (got/needed), how many of each to give (x n, as the work windows), the three
// marks with what they pay, and the plaque of its top givers. How they stand is the server's (`townLook`: each project
// posted, `boards`): asked on coming onto the Plaza or into the hall, with the minute's shared checks while there
// (js/ui/looks.js), when the window opens, and told back by each gift. With every building built the lot rests, and says so.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { featureOn } from '../data/features.js';
import { heldOf } from '../game/cards.js';
import { townOrder, piecePay, pointsOf, townKey, townPosted, partFor } from '../game/town.js';
import { builtList } from '../game/townbuilt.js';
import { designEl } from './card.js';
import { h, button, icon, num, pix } from './dom.js';
import { packImg, packName } from './screens/packs.js';
import { dustIcon } from './screens/magic.js';
import { SCENES } from './scenes.js';
import { now } from './platform.js';

const ASK_MS = 30000;
/** The posters on the board in the town hall, left to right (js/data/townhall.js): the projects posted, in their order. */
export const POSTS = ['town', 'town2', 'town3'];
const MARK_PIC = (id, cls = '') => pix(`assets/town/mark-${id}.png`, T.town.marks.find((m) => m.id === id)?.name || id, `town-medal ${cls}`.trim());
let state = { at: 0, data: null, asking: false, failed: false };      // (the last townLook, { boards }: kept while the game is open)
const counts = {};                                                    // (how many of each the window would give: kept while it is open)
let onChange = () => {};

/** How project `key` stands (the one the lot works on, if none is named), as last heard: null till then, or when it was
 *  not among those heard. */
export function townNow(key = townKey(now())) {
    return (key && state.data?.boards.find((b) => b.week === key)) || null;
}
/** A look's answer (every project posted, `boards`), or a gift's (the one given to), kept. */
function take(r) {
    if (!r) return;
    const had = state.data?.boards || [];
    const boards = r.boards || [...had.filter((b) => b.week !== r.week), r];
    state = { ...state, at: Date.now(), data: { boards }, failed: false };
    onChange();
}
async function ask(store) {
    if (state.asking) return;
    state.asking = true;
    try {
        const [r] = await store.look([{ type: 'townLook' }]);
        state = { ...state, asking: false, failed: !r?.result, at: Date.now() };
        if (r?.result) take(r.result);
        else onChange();
    } catch {
        state = { ...state, asking: false, failed: true, at: Date.now() };
        onChange();
    }
}

/** The lot on the Plaza, and the board in the town hall. @param {{ ui: object, store: object, world: () => object, looks: object }} o */
export function createTown({ ui, store, world, looks }) {
    let here = null;                  // 'plaza', 'townhall' or null
    /** The lot's picture: its project at the stage reached, bare while it rests; or the posters on the board, each
     *  project posted at its marks, the cork bare where none is, and on the wall a picture of each building built. */
    function dress() {
        if (here === 'plaza') {
            const d = townNow(), stages = SCENES.plaza.places.town?.stages, key = townKey(now());
            if (!stages) return;                                  // (the town hall stands on the lot: no lot)
            const project = d?.project || (key && townOrder(key).project);
            const want = project ? stages[project]?.[Math.min(d?.reached || 0, stages[project].length - 1)] : Object.values(stages)[0]?.[0];
            if (want) world().setSprite('town', want);
        } else if (here === 'townhall') {
            const posted = townPosted(now());
            POSTS.forEach((pid, i) => {
                const p = SCENES.townhall.places[pid], key = posted[i], list = key && p?.stages[key];
                if (p) world().setSprite(pid, list ? list[Math.min(townNow(key)?.reached || 0, list.length - 1)] : p.empty);
            });
            world().setWhen?.(new Set(builtList().map((id) => `built:${id}`)));     // (the pictures on the wall of what stands)
        }
    }
    onChange = () => {
        dress();
        if (POSTS.includes(ui.route[0])) ui.refresh();
    };
    looks?.add({ op: () => (here && featureOn('town') ? { type: 'townLook' } : null), take });
    return {
        /** Came onto the Plaza or into the town hall (`where`), or left (null). */
        setHere(where) {
            here = where === 'plaza' || where === 'townhall' ? where : null;
            if (!here) return;
            dress();
            if (featureOn('town') && Date.now() - state.at > ASK_MS / 3) ask(store);
        },
        /** The world was drawn anew (a season, a scene, a building put up): the lot or the board as it stands. */
        refresh() { dress(); },
    };
}

/** What each place says of itself over the map: nothing but a mark when a project wants what the player holds (the
 *  lot's, or each poster's on the board). */
export function townInfo(save) {
    const posted = townPosted(now());
    const one = (key) => {
        if (!key) return { status: posted.length ? 'Nothing posted' : 'All built', plate: null };
        const d = townNow(key);
        const order = townOrder(key);
        // (a mark while the player holds a wanted piece of a row still open and has not given their share yet; before the
        // board is read, by the save's own points)
        const mine = d ? d.mine : partFor(save.town, key).pts;
        const can = mine < T.town.least && order.rows.some((r) => heldOf(save, r.id) > 0 && (d?.rows.find((x) => x.id === r.id)?.got ?? 0) < r.need);
        return { status: d ? `${d.pct}% built` : 'Town project', plate: can ? { mark: 'alert' } : null };
    };
    return Object.fromEntries(POSTS.map((pid, i) => [pid, one(posted[i])]));
}

const coins = (n) => h('span', { class: 'town-pay' }, icon('coin', 'Coins'), ` ${num(n)}`);
/** What a mark pays, in pictures: coins, a pack, Stardust. */
const markPay = (m) => h('span', { class: 'town-mark-pay' }, coins(m.coins),
    ...Object.keys(m.packs || {}).map((id) => h('span', { class: 'town-pay', title: packName(id) }, packImg(id, 'town-pack'))),
    m.dust ? h('span', { class: 'town-pay' }, dustIcon(), ` ${num(m.dust)}`) : null);

/** The give window (the board at the lot, or a poster on the board in the town hall: its project). */
export function townScreen(ui) {
    const s = ui.store.save;
    const posted = townPosted(now());
    const week = posted[Math.max(0, POSTS.indexOf(ui.route[0]))];
    if (!week) return { el: h('section', { class: 'screen town town--rest' }, h('p', { class: 'town-rest' }, posted.length ? 'More buildings are coming.' : 'Every building in town is built. New ones are coming.')) };
    const d = townNow(week);
    // (asked again after a pause, a refusal too: each answer draws the window anew, so asking on every drawing would loop)
    const pause = d ? ASK_MS / 3 : state.failed ? 5000 : 0;
    if (!state.asking && Date.now() - state.at > pause) setTimeout(() => ask(ui.store), 0);
    const order = townOrder(week);
    const rows = order.rows.map((r) => ({ ...r, got: 0, mine: 0, ...(d?.rows.find((x) => x.id === r.id) || {}) }));
    const reached = d?.reached || 0;
    const mine = d ? d.mine : partFor(s.town, week).pts;
    let busy = false;

    async function give(id, n) {
        if (busy || n < 1) return;
        busy = true;
        const r = await ui.ask({ type: 'townGive', project: week, items: { [id]: n } });
        busy = false;
        if (!r) { ui.refresh(); return; }
        counts[id] = 1;
        if (r.town) take(r.town);
        for (const m of r.marks || []) ui.toast(`${T.town.marks.find((x) => x.id === m.mark)?.name || ''} mark reached!`);
        ui.refresh();
    }
    const row = (r) => {
        const held = heldOf(s, r.id), left = Math.max(0, r.need - r.got), most = Math.min(held, left, T.town.most);
        const n = Math.max(1, Math.min(counts[r.id] || 1, Math.max(most, 1)));
        const step = (k) => { counts[r.id] = Math.max(1, Math.min(most, n + k)); ui.refresh(); };
        const full = left === 0;
        return h('div', { class: `town-row ${full ? 'is-full' : most ? 'is-ok' : ''}`.trim(), data: { card: r.id } },
            h('div', { class: 'town-card' }, designEl(CARDS[r.id], { note: `${num(r.got)}/${num(r.need)}` }),
                h('span', { class: 'town-bar', style: { '--p': Math.min(1, r.got / r.need) } })),
            full ? h('b', { class: 'town-done' }, 'Done')
                : h('div', { class: 'town-go' },
                    h('span', { class: 'town-each', title: `Each pays ${piecePay(r.id)} coins and counts ${pointsOf(r.id)} for the plaque` }, coins(piecePay(r.id)), h('i', null, ' each')),
                    h('div', { class: 'work-n' },
                        button('-', () => step(-1), { cls: 'work-step', disabled: n <= 1 }),
                        h('b', { class: 'work-count' }, `x${n}`),
                        button('+', () => step(1), { cls: 'work-step', disabled: n >= most })),
                    h('div', { class: 'town-buttons' },
                        button(`Most (${num(most)})`, () => { counts[r.id] = Math.max(most, 1); ui.refresh(); }, { disabled: most <= 1 || n === most }),
                        button('Give', () => give(r.id, n), { cls: 'btn--go', disabled: !most || !d }))));
    };
    const marks = h('div', { class: 'town-marks' }, T.town.marks.map((m, i) => h('div', { class: `town-mark ${i < reached ? 'is-on' : ''}`.trim(), data: { mark: m.id },
        title: `${m.name}: ${m.at}% of the order. Pays everybody who gave ${T.town.least} points to this building, by letter.` },
        MARK_PIC(m.id), h('b', null, `${m.at}%`), markPay(m))));
    const pct = d?.pct ?? 0;
    const bar = h('div', { class: 'town-meter', style: { '--p': pct / 100 }, title: `${pct}% built` },
        h('span', { class: 'town-meter-fill' }), ...T.town.marks.map((m, i) => h('i', { class: `town-tick ${i < reached ? 'is-on' : ''}`.trim(), style: { '--at': m.at / 100 } })),
        h('b', { class: 'town-meter-pct' }, `${pct}%`));
    const you = h('div', { class: `town-you ${mine >= T.town.least ? 'is-in' : ''}`.trim(), title: `Give ${T.town.least} points to this building (a junk piece 1, an uncommon 5, a rare 10) to share every mark` },
        h('span', null, 'You'), h('span', { class: 'town-bar', style: { '--p': Math.min(1, mine / T.town.least) } }), h('b', null, `${num(Math.min(mine, T.town.least))}/${num(T.town.least)}`));
    const plaque = h('div', { class: 'town-plaque' },
        h('b', { class: 'town-plaque-head' }, 'Top givers'),
        // (the first three wear the marks' medals, gold first; the rest a number)
        d?.top?.length ? h('ol', { class: 'town-givers' }, d.top.map((x, i) => h('li', { class: `town-giver town-giver--${i + 1} ${x.me ? 'is-me' : ''}`.trim() },
            i < 3 ? MARK_PIC(['gold', 'silver', 'bronze'][i], 'town-giver-medal') : h('b', { class: 'town-giver-k' }, `${i + 1}`),
            h('span', { class: 'town-giver-name', translate: x.name ? 'no' : null }, x.name || 'Someone'), h('i', { class: 'town-giver-pts' }, num(x.pts)))))      // (a name as its player wrote it)
            : h('p', { class: 'town-none' }, d ? 'Nobody yet' : state.failed ? 'Cannot be read now.' : '…'));
    return {
        el: h('section', { class: 'screen town', data: { project: order.project } },
            h('div', { class: 'town-head' }, h('b', { class: 'town-name' }, order.name), bar),
            h('div', { class: 'town-rows' }, rows.map(row)),
            h('div', { class: 'town-foot' }, h('div', { class: 'town-side' }, marks, you), plaque)),
    };
}
