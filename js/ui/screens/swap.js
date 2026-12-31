// The trade window (js/ui/livetrade.js runs the trade, js/game/livetrade.js its rules): this player's offer and the
// other's side by side, Ready and Trade under them, and this player's cards to lay down below (tap one; a fish or
// material comes one more each tap, with - + All under it once laid down; tap a laid-down card to take it back). What
// the other lays down comes over the lobby's channel as they do it. Any change un-readies both; once both are ready,
// both press Trade. Shutting the window ends the trade for both. A Giant's relic that came by a trade lately rests a
// while (js/game/giantrelics.js): shown after the others, greyed, the day it can go on it; one laid down on either side,
// a line over the buttons says it will rest too.
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { uidOf } from '../../game/cards.js';
import { swapShelf } from '../../game/trade.js';
import { resting, tradeableAt } from '../../game/giantrelics.js';
import { awayUids } from '../../game/expeditions.js';
import { isReady, pressed, bothReady, canChange, senderOf, sideEmpty } from '../../game/livetrade.js';
import { teamUids } from '../../game/ops.js';
import { h, button, icon, num } from '../dom.js';
import { cardEl } from '../card.js';
import { sideRow, sampleCard, giantRelicsIn, relicRestNote, restUntil, dayOf } from '../swaps.js';
import { now } from '../platform.js';

let q = '';                                  // (the search, kept while the page is open)

export function swapScreen(ui) {
    const trade = ui.trade;
    const root = h('section', { class: 'screen swap trade' });
    const top = h('div', { class: 'tr-top' });
    const grid = h('div', { class: 'sw-pick' });
    const search = h('input', { type: 'search', class: 'sw-search', value: q, placeholder: 'Search', 'aria-label': 'Search your cards', autocomplete: 'off', spellcheck: 'false' });
    search.addEventListener('input', () => { q = search.value; drawGrid(); });
    const bar = h('div', { class: 'sw-bar' }, h('span', { class: 'sw-side-k' }, 'Your cards'), search);

    // ---- what this player lays down: as the trade has it, whole from the save
    const st = () => trade?.state;
    const shelf = () => swapShelf(ui.store.save, new Set(teamUids(ui.store.save)), now());
    // (the Giant's relics resting after a trade, that could go else: in no team, not away, not locked)
    const restingCards = () => {
        const s = ui.store.save, teams = new Set(teamUids(s)), away = new Set(awayUids(s)), t = now();
        return Object.values(s.cards || {}).filter((c) => CARDS[c.id] && resting(c, t) && !c.lock && !teams.has(uidOf(c)) && !away.has(uidOf(c)));
    };
    const laid = () => ({ cards: (st()?.mine.cards || []).map(uidOf), stacks: { ...(st()?.mine.stacks || {}) } });
    const put = (side) => trade.offer(side.cards.map((u) => ui.store.save.cards[u]).filter(Boolean), side.stacks);
    const add = (what) => {
        if (!canChange(st())) return;
        const side = laid(), most = shelf();
        if (what.uid) {
            if (side.cards.includes(what.uid)) return;
            if (side.cards.length >= T.swap.cards) { ui.toast(`${T.swap.cards} cards at most.`); return; }
            side.cards.push(what.uid);
        } else {
            if (!side.stacks[what.id] && Object.keys(side.stacks).length >= T.swap.stacks) { ui.toast(`${T.swap.stacks} kinds at most.`); return; }
            side.stacks[what.id] = Math.min((side.stacks[what.id] || 0) + 1, most.stacks[what.id] || 0, T.swap.stackMost);
        }
        put(side);
    };
    const takeBack = (what) => {
        if (!canChange(st())) return;
        const side = laid();
        if (what.uid) side.cards = side.cards.filter((u) => u !== what.uid);
        else delete side.stacks[what.id];
        put(side);
    };
    const setN = (id, n) => {
        if (!canChange(st())) return;
        const side = laid();
        const most = Math.min(shelf().stacks[id] || 0, T.swap.stackMost);
        if (n <= 0) delete side.stacks[id]; else side.stacks[id] = Math.min(n, most);
        put(side);
    };
    // (a fish or material laid down: one less, one more, all)
    const steps = (what) => (what.id && canChange(st()) ? h('div', { class: 'sw-steps' },
        button('-', () => setN(what.id, (laid().stacks[what.id] || 0) - 1), { cls: 'sw-step', title: 'One less' }),
        button('+', () => setN(what.id, (laid().stacks[what.id] || 0) + 1), { cls: 'sw-step', title: 'One more' }),
        button('All', () => setN(what.id, Infinity), { cls: 'sw-step' })) : null);

    /** What was laid down and can no longer go (sold, locked, put in a team meanwhile): taken off. @returns whether it was */
    function trim() {
        if (!canChange(st())) return false;
        const side = laid(), most = shelf();
        const uids = new Set(most.cards.map(uidOf));
        const cards = side.cards.filter((u) => uids.has(u));
        const stacks = Object.fromEntries(Object.entries(side.stacks).map(([id, n]) => [id, Math.min(n, most.stacks[id] || 0)]).filter(([, n]) => n > 0));
        if (cards.length === side.cards.length && JSON.stringify(stacks) === JSON.stringify(side.stacks)) return false;
        put({ cards, stacks });
        return true;
    }

    // ---- the two offers, Ready and Trade
    function drawTop() {
        const s = st();
        const name = trade.name;
        const tag = (who) => (pressed(s, who) ? h('span', { class: 'tr-tag is-go' }, 'Trade') : isReady(s, who) ? h('span', { class: 'tr-tag' }, 'Ready') : null);
        const side = (who, kids) => h('div', { class: `panel tr-side ${isReady(s, who) ? 'is-ready' : ''}`.trim(), data: { side: who } },
            h('p', { class: 'tr-who' }, h('b', who === 'me' ? null : { translate: 'no' }, who === 'me' ? 'You' : name), tag(who)), kids);
        const mine = { cards: s.mine.cards.map((c) => ui.store.save.cards[uidOf(c)] || c), stacks: s.mine.stacks };
        const both = bothReady(s);
        const state = s.phase === 'swap' ? 'Trading...' : pressed(s, 'me') ? `Waiting for ${name}`
            : both ? 'Both ready' : isReady(s, 'me') ? `Waiting for ${name}` : isReady(s, 'them') ? `${name} is ready` : '';
        const empty = sideEmpty(s.mine) && sideEmpty(s.theirs);
        top.replaceChildren(
            h('div', { class: 'tr-sides' },
                side('me', sideRow(mine, { tap: canChange(s) ? takeBack : null, extra: steps, empty: h('span', { class: 'sw-hint' }, 'Tap your cards below') })),
                side('them', sideRow(s.theirs, { look: true, empty: sideEmpty(s.mine) ? h('span', { class: 'sw-hint' }, 'Nothing yet')
                    : h('span', { class: 'sw-hint' }, icon('heart', ''), ' Nothing: a gift') }))),
            ...[relicRestNote(giantRelicsIn([...s.mine.cards, ...s.theirs.cards]), 'relic-rest tr-rest')].filter(Boolean),     // (replaceChildren: no null)
            h('div', { class: 'tr-acts' },
                h('p', { class: 'tr-line' }, h('span', { class: 'tr-state' }, state),
                    // (the trades a day this player may make the offer of: theirs to make when they asked, or give alone)
                    senderOf(s) === 'me' && !empty ? h('span', { class: 'sw-today' }, `${num(ui.swaps?.today || 0)}/${num(T.swap.perDay)} today`) : null),
                h('div', { class: 'tr-btns' },
                    button('Ready', () => trade.ready(!isReady(s, 'me')), { cls: `tr-ready ${isReady(s, 'me') ? 'is-on' : ''}`.trim(), disabled: !canChange(s) || empty }),
                    button('Trade', () => trade.press(), { cls: 'btn--go tr-go', disabled: s.phase !== 'open' || !both || pressed(s, 'me') }))));
    }

    // ---- this player's cards to lay down (as the post box had them)
    function drawGrid() {
        const s = st();
        if (!s) return;
        const most = shelf(), side = laid();
        const words = q.toLowerCase().split(/\s+/).filter(Boolean);
        const named = (id) => words.every((w) => CARDS[id].name.toLowerCase().includes(w));
        const cards = most.cards.filter((c) => !side.cards.includes(uidOf(c)) && named(c.id))
            .sort((a, b) => (CARDS[a.id].kind < CARDS[b.id].kind ? -1 : CARDS[a.id].kind > CARDS[b.id].kind ? 1 : CARDS[a.id].name.localeCompare(CARDS[b.id].name) || a.n - b.n));
        const stacks = Object.entries(most.stacks).map(([id, n]) => [id, n - (side.stacks[id] || 0)]).filter(([id, n]) => n > 0 && named(id))
            .sort((a, b) => CARDS[a[0]].name.localeCompare(CARDS[b[0]].name));
        const open = canChange(s);
        const tile = (card, what, n) => h('div', { class: 'sw-card' }, cardEl(card, { size: 'tile', onClick: open ? () => add(what) : null }),
            n > 1 ? h('span', { class: 'mk-stack sw-n', title: `${num(n)} of them` }, `x${num(n)}`) : null);
        // (a relic resting: no tap, the day it can go on its badge)
        const rest = restingCards().filter((c) => named(c.id)).sort((a, b) => tradeableAt(a) - tradeableAt(b));
        const still = (card) => h('div', { class: 'sw-card is-resting', title: restUntil(card) }, cardEl(card, { size: 'tile', badge: dayOf(tradeableAt(card)) }));
        grid.classList.toggle('is-shut', !open);
        grid.replaceChildren(cards.length || stacks.length || rest.length
            ? h('div', { class: 'sw-cards sw-cards--pick' }, ...cards.map((c) => tile(c, { uid: uidOf(c) }, 1)), ...stacks.map(([id, n]) => tile(sampleCard(id), { id }, n)), ...rest.map(still))
            : h('p', { class: 'plain sw-note' }, words.length ? 'Nothing matches.' : 'Nothing that can go.'));
    }

    function draw() {
        const s = st();
        if (!s || !['open', 'swap'].includes(s.phase)) {
            root.replaceChildren(h('p', { class: 'plain sw-note' }, 'Right-click a player to trade (hold a finger on them on a phone).'));
            return;
        }
        if (trim()) return;                  // (drawn again by the change)
        drawTop();
        drawGrid();
        if (!root.contains(top)) root.replaceChildren(top, bar, grid);
    }
    draw();
    return {
        el: root,
        inPlace: true,                       // (what the other does comes in all the time: drawn where it is, the search kept)
        onSync: draw,
        // (shut, not drawn again: the trade is left. A window drawn anew in its place is the same trade)
        unmount() { setTimeout(() => { if (ui.route[0] !== 'swap') trade?.closed(); }, 0); },
    };
}
