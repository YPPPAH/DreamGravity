// Giant's Hollow on screen (the switch 'hollow'; the rules: js/game/giant.js; the map: js/data/hollow.js). The Giant
// itself, its bar, the "+25%" of a swing together and the catapult's picture and throw are js/ui/giant.js's: this is the
// catapult's window, opened by walking up to it. It reads as the town's board does (js/ui/town.js): the Giant's rows as
// cards with everybody's count on them (got/needed), how many to give (x n, as the work windows), Most, Give; over them
// the catapult as far as it is built, its bar, and what it throws; under them who built it.
// How it stands is the server's: it comes with the Giant's bar (`giantLook`, asked by js/ui/giant.js) and back with
// each gift (`giantBuild`), and is kept here (catapultNow). One for each Giant: while it is down, none is built.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { heldOf } from '../game/cards.js';
import { catapultRows } from '../game/giant.js';
import { designEl } from './card.js';
import { h, button, num, pix } from './dom.js';
import { tr } from '../lang/index.js';
import { SCENES } from './scenes.js';

const ASK_MS = 15000;                                // (the window asks the server again, opened after this long)
const counts = {};                                   // (how many of each the window would give: kept while it is open)
let state = { cat: null, week: null, asked: 0 };     // (the catapult as last heard, its Giant, when the window last asked)

/** The catapult as last heard ({ rows, built, stage, pct, builders }: js/game/giant.js catapultState), or null (none yet). */
export const catapultNow = () => state.cat;
/** What the server said of it (with the Giant's bar: `week`, that Giant; or a gift's answer, for the same one). */
export function takeCatapult(c, week = state.week) {
    if (c && typeof c === 'object' && Array.isArray(c.rows)) state = { ...state, cat: c, week };
}

/** The catapult's picture at a stage (0 a build site .. 3 built and loaded), in the season's dress. */
export function catapultSprite(stage) {
    const st = SCENES.hollow?.places.catapult?.stages || [];
    return st[Math.max(0, Math.min(st.length - 1, stage || 0))];
}

/** What the catapult says of itself over the map: the alert mark while it is not built and the player holds a piece it wants. */
export function catapultInfo(save) {
    const c = catapultNow();
    if (!c) return { catapult: { status: 'Catapult' } };
    if (c.built) return { catapult: { status: 'Built: a boulder with every swing' } };
    const can = c.rows.some((r) => r.got < r.need && heldOf(save, r.id) > 0);
    return { catapult: { status: `${c.pct}% built`, plate: can ? { mark: 'alert' } : null } };
}

/** The catapult's window (walked up to in the Hollow). */
export function catapultScreen(ui) {
    const s = ui.store.save;
    const c = catapultNow();
    // (asked again after a pause: each answer draws the window anew, so asking on every drawing would loop)
    if (ui.giant && Date.now() - state.asked > (c ? ASK_MS : 3000)) { state.asked = Date.now(); setTimeout(() => ui.giant.look(), 0); }
    const rows = c?.rows || catapultRows().map((r) => ({ ...r, got: 0, mine: 0 }));
    const built = !!c?.built;
    const pct = c?.pct ?? 0;
    const down = !!ui.giant?.seen?.fell;              // (the Giant is down: the next one's catapult, when it comes)
    let busy = false;

    async function give(id, n) {
        if (busy || n < 1) return;
        busy = true;
        const r = await ui.ask({ type: 'giantBuild', items: { [id]: n } });
        busy = false;
        if (!r) { ui.refresh(); return; }
        counts[id] = 1;
        if (r.catapult) {
            const was = catapultNow()?.built;
            ui.giant?.took(r.catapult);
            if (r.catapult.built && !was) ui.toast('The catapult is built! Every swing at this Giant throws a boulder.');
        }
        ui.refresh();
    }
    const row = (r) => {
        const held = heldOf(s, r.id), left = Math.max(0, r.need - r.got), most = Math.min(held, left, T.giant.catapult.most);
        const n = Math.max(1, Math.min(counts[r.id] || 1, Math.max(most, 1)));
        const step = (k) => { counts[r.id] = Math.max(1, Math.min(most, n + k)); ui.refresh(); };
        const full = left === 0;
        return h('div', { class: `cat-row ${full ? 'is-full' : most ? 'is-ok' : ''}`.trim(), data: { card: r.id } },
            h('div', { class: 'cat-card' }, designEl(CARDS[r.id], { note: `${num(r.got)}/${num(r.need)}` }),
                h('span', { class: 'cat-bar', style: { '--p': Math.min(1, r.got / r.need) } })),
            full ? h('b', { class: 'cat-done' }, 'Done')
                : h('div', { class: 'cat-go' },
                    h('span', { class: 'cat-held', title: `You have ${num(held)}` }, `x${num(held)}`),
                    h('div', { class: 'work-n' },
                        button('-', () => step(-1), { cls: 'work-step', disabled: n <= 1 }),
                        h('b', { class: 'work-count' }, `x${n}`),
                        button('+', () => step(1), { cls: 'work-step', disabled: n >= most })),
                    h('div', { class: 'cat-buttons' },
                        button(`Most (${num(most)})`, () => { counts[r.id] = Math.max(most, 1); ui.refresh(); }, { disabled: most <= 1 || n === most }),
                        button('Give', () => give(r.id, n), { cls: 'btn--go', disabled: !most || !c || down }))));
    };
    // the head: the catapult as far as it is built and its bar; what it throws with every swing, once built
    const sprite = catapultSprite(c?.stage || 0);
    const head = h('div', { class: `cat-head ${built ? 'is-built' : ''}`.trim() },
        h('div', { class: 'cat-pic' }, sprite ? pix(`assets/hollow/${sprite}.png`, 'Catapult', 'cat-stage') : null),
        h('div', { class: 'cat-side' },
            h('div', { class: 'cat-meter', style: { '--p': pct / 100 }, title: `${pct}% built` },
                h('span', { class: 'cat-meter-fill' }), h('b', { class: 'cat-meter-pct' }, built ? 'Built' : `${pct}%`)),
            h('div', { class: `cat-boulder ${built ? 'is-on' : ''}`.trim(), title: `Built: every swing at this Giant throws a boulder that takes ${T.giant.catapult.boulderPct}% of its health` },
                pix('assets/hollow/boulder.png', 'Boulder', 'cat-rock'), h('b', null, `-${T.giant.catapult.boulderPct}%`), h('i', null, 'every swing'))));     // (of the Giant's whole health: a flat 300 till 0.49.0)
    // who built it: names carved in a stone, the most pieces first
    const builders = h('div', { class: 'cat-builders' },
        h('b', { class: 'cat-builders-head' }, 'Builders'),
        c?.builders?.length ? h('ol', { class: 'cat-names' }, c.builders.map((x) => h('li', { class: x.me ? 'is-me' : '' },
            h('span', { class: 'cat-name', translate: 'no' }, x.name || tr('Someone')), h('i', null, num(x.n)))))
            : h('p', { class: 'cat-none' }, c ? 'Nobody yet' : '\u2026'));
    return {
        el: h('section', { class: `screen catapult ${built ? 'is-built' : ''}`.trim() }, head,
            down ? h('p', { class: 'cat-down' }, 'The Giant is down. The next one gets a catapult of its own: build it when it comes.') : null,
            built || down ? null : h('div', { class: 'cat-rows' }, rows.map(row)), builders),
        onSync() { ui.refresh(); },
    };
}

/** For the tests: forgets what was heard. */
export function forgetCatapult() { state = { cat: null, week: null, asked: 0 }; }
