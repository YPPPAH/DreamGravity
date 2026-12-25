// The town hall's bingo on screen (the rules: js/game/bingo.js; its numbers: js/data/tuning/bingo.js). The town hall,
// once built (js/ui/townbuilt.js), opens the week's card: 4 x 4 squares, each a task's picture with how far the player
// got (n/goal); a square somebody did wears the first one's face, stamped on it, and how many more did it. The lines
// full glow gold. Under the card, what a line and the whole card pay. How the card stands is the server's
// (`bingoLook`): asked when the window opens, with the minute's shared checks while it is open (js/ui/looks.js), and
// when the player did a square. A square done and a line paid are told (a toast), as the server's answer brings them.
import { T } from '../data/tuning.js';
import { featureOn } from '../data/features.js';
import { bingoCard, progressOf, linePrize, lineName, lineBoard, LINES, FULL, SIDE } from '../game/bingo.js';
import { builtTown } from '../game/townbuilt.js';
import { weekKey } from '../game/deep.js';
import { h, icon, num, pix } from './dom.js';
import { packImg, packName } from './screens/packs.js';
import { dustIcon } from './screens/magic.js';
import { heroPicture, wearing } from './hero.js';
import { now } from './platform.js';

const ASK_MS = 30000;
let state = { at: 0, data: null, asking: false, failed: false };      // (the last bingoLook: kept while the game is open)
let picked = null;                                                     // (the square tapped: its words under the card)
let onChange = () => {};

/** How the week's card stands, as last heard (null till then, or when it is another week now). */
export function bingoNow() {
    const d = state.data;
    return d && d.week === weekKey(now()) ? d : null;
}
function take(r) {
    if (!r) return;
    state = { ...state, at: Date.now(), data: r, failed: false };
    onChange();
}
async function ask(store) {
    if (state.asking) return;
    state.asking = true;
    try {
        const [r] = await store.look([{ type: 'bingoLook' }]);
        state = { ...state, asking: false, failed: !r?.result, at: Date.now() };
        if (r?.result) take(r.result);
        else onChange();
    } catch {
        state = { ...state, asking: false, failed: true, at: Date.now() };
        onChange();
    }
}

/** What a prize is, in few words: '+500 coins, Beginner Pack'. */
const prizeWords = (p) => [p.coins ? `+${num(p.coins)} coins` : '', ...Object.keys(p.packs).map(packName), p.dust ? `+${num(p.dust)} Stardust` : ''].filter(Boolean).join(', ');

/** The bingo's part of the page: the shared checks while its window is open, and what the server's answers bring told. */
export function createBingo({ ui, store, looks }) {
    let seen = null;                     // { week, did, paid } as last seen: what grew since is told
    onChange = () => { if (ui.route[0] === 'townhall') ui.refresh(); };
    looks?.add({ op: () => (ui.route[0] === 'townhall' && featureOn('bingo') && builtTown('townhall') ? { type: 'bingoLook' } : null), take });
    return {
        /** The save changed: the squares this player did and the lines paid to them since are told. */
        check() {
            const b = store.save?.bingo;
            const was = seen;
            seen = b ? { week: b.week, did: [...b.did], paid: [...b.paid] } : null;
            if (!was || !b || was.week !== b.week) return;
            const did = b.did.filter((q) => !was.did.includes(q));
            const paid = b.paid.filter((l) => !was.paid.includes(l));
            const card = bingoCard(b.week);
            for (const q of did) ui.toast(`Bingo square done: ${T.bingo.tasks[card[q]].name}!`);
            for (const l of paid) {
                const sent = (store.save.letters || []).some((x) => x.kind === 'bingoLine' && x.held && x.week === b.week && x.board === lineBoard(l));
                ui.toast(`Bingo! ${lineName(l)}: ${sent ? 'a letter in your mailbox' : prizeWords(linePrize(l))}`);
            }
            if (did.length) setTimeout(() => ask(store), 0);
        },
    };
}

/** What the town hall says of itself over the map: how many squares of the week everybody did. */
export function bingoInfo() {
    const d = bingoNow();
    return { townhall: { status: d ? `Bingo: ${num(d.done.length)}/${num(SIDE * SIDE)}` : 'Bingo' } };
}

/** A face stamped on a square: the first one's head and shoulders, in a gold ring. */
const face = (f) => h('span', { class: `bingo-face ${f.me ? 'is-me' : ''}`.trim(), title: f.name, translate: 'no' }, heroPicture(wearing(f.look, f.hat)));      // (its title: the player's name)

/** What a line pays, in pictures: coins, a pack, Stardust. */
const pays = (p) => h('span', { class: 'bingo-prize' }, h('span', { class: 'bingo-pay' }, icon('coin', 'Coins'), ` ${num(p.coins)}`),
    ...Object.keys(p.packs).map((id) => h('span', { class: 'bingo-pay', title: packName(id) }, packImg(id, 'bingo-pack'))),
    p.dust ? h('span', { class: 'bingo-pay' }, dustIcon(), ` ${num(p.dust)}`) : null);

/** The town hall's window: the week's card. */
export function bingoScreen(ui) {
    const s = ui.store.save;
    const week = weekKey(now());
    // (its address typed by hand before the town hall stands: nothing in it yet)
    if (!builtTown('townhall')) return { el: h('section', { class: 'screen bingo' }, h('p', { class: 'bingo-say' }, 'The town hall is not built yet.')) };
    const d = bingoNow();
    // (asked again after a pause, a refusal too: each answer draws the window anew, so asking on every drawing would loop)
    const pause = d ? ASK_MS / 3 : state.failed ? 5000 : 0;
    if (!state.asking && Date.now() - state.at > pause) setTimeout(() => ask(ui.store), 0);
    const card = bingoCard(week);
    const mine = progressOf(s, week);
    const did = s.bingo?.week === week ? s.bingo.did : [];
    const lines = d?.lines || [];
    const lit = new Set(lines.filter((l) => l !== FULL).flatMap((l) => LINES[l]));
    const square = (id, q) => {
        const t = T.bingo.tasks[id], sq = d?.squares[q];
        const me = did.includes(q) || !!sq?.mine;
        const n = me ? t.goal : Math.min(mine[q], t.goal);
        const cls = ['bingo-sq', sq?.n ? 'is-done' : '', me ? 'is-mine' : '', lit.has(q) ? 'is-lit' : '', picked === q ? 'is-picked' : ''].filter(Boolean).join(' ');
        return h('button', { type: 'button', class: cls, data: { task: id, sq: q }, 'aria-label': `${t.name}: ${num(n)} of ${num(t.goal)}${sq?.first ? `, first ${sq.first.name}` : ''}`,
            onClick: () => { picked = picked === q ? null : q; ui.refresh(); } },
            h('span', { class: 'bingo-pic' }, pix(t.pic, '', 'bingo-art')),
            sq?.first ? face(sq.first) : null,
            sq?.n > 1 ? h('span', { class: 'bingo-more' }, `+${num(sq.n - 1)}`) : null,
            h('b', { class: 'bingo-count', style: { '--p': n / t.goal } }, `${num(n)}/${num(t.goal)}`));
    };
    const sq = picked != null && d ? d.squares[picked] : null;
    const say = picked == null ? null : h('p', { class: 'bingo-say', role: 'status' },
        h('b', null, T.bingo.tasks[card[picked]].name),
        ` · ${num(did.includes(picked) ? T.bingo.tasks[card[picked]].goal : Math.min(mine[picked], T.bingo.tasks[card[picked]].goal))}/${num(T.bingo.tasks[card[picked]].goal)} this week`,
        sq?.first ? ` · first: ${sq.first.name}${sq.n > 1 ? ` and ${num(sq.n - 1)} more` : ''}` : '');
    const paid = s.bingo?.week === week ? s.bingo.paid : [];
    return { el: h('section', { class: 'screen bingo', data: { week } },
        h('div', { class: 'bingo-card' },
            h('div', { class: 'bingo-head' }, ...'BINGO'.split('').map((c) => h('span', null, c))),
            h('div', { class: `bingo-grid ${lines.includes(FULL) ? 'is-full' : ''}`.trim() }, card.map(square)),
            say),
        h('div', { class: 'bingo-pays' },
            h('div', { class: `bingo-paybox ${paid.some((l) => l !== FULL) ? 'is-paid' : ''}`.trim(), title: 'Each line of four pays everybody who did a square this week' },
                h('span', { class: 'bingo-line-pic', 'aria-hidden': 'true' }, ...[0, 1, 2, 3].map(() => h('i'))), h('b', null, `x${num(lines.filter((l) => l !== FULL).length)}`), pays(linePrize(0))),
            h('div', { class: `bingo-paybox ${paid.includes(FULL) ? 'is-paid' : ''}`.trim(), title: 'The whole card pays this on top' },
                h('span', { class: 'bingo-card-pic', 'aria-hidden': 'true' }, ...Array.from({ length: 16 }, () => h('i'))), pays(linePrize(FULL)))),
        h('div', { class: `bingo-you ${did.length ? 'is-in' : ''}`.trim(), title: 'Do one square this week to share every line' },
            h('span', null, 'You'), h('b', null, `${num(did.length)} ${did.length === 1 ? 'square' : 'squares'}`),
            h('span', null, `${num(paid.length)} paid`))) };
}
