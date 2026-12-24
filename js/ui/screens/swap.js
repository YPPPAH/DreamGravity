// The post box in the Plaza (js/game/trade.js swap*): gifts and swaps with a friend. Pick a friend, lay down cards,
// fish and materials (tap them below), and, if you like, ask for some of theirs (their tab). An offer that asks
// nothing is a gift. It goes to the friend's mailbox (js/ui/swaps.js swapLetter); offers that came wait on top here
// too, and the player's own still waiting at the bottom, to take back. The first gift of a day between two players
// gives both a heart.
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { uidOf } from '../../game/cards.js';
import { swapShelf, heartsOf } from '../../game/trade.js';
import { teamUids } from '../../game/ops.js';
import { isOpen, unlockLevel } from '../../game/player.js';
import { h, button, icon, num } from '../dom.js';
import { cardEl } from '../card.js';
import { swapLetter, sideRow, sampleCard } from '../swaps.js';

const AGAIN_MS = 20000;
const blank = () => ({ cards: [], stacks: {} });
// (kept while the page is open: what is laid down stays when the window is shut and opened again)
const pick = { to: null, give: blank(), ask: blank(), tab: 'mine', q: '' };
let asked = { at: -Infinity, to: null };
let busy = false;

/** The friend picked, as the server last named them (null: none, or gone from the list). */
const friendOf = (ui) => (ui.swaps.friends || []).find((f) => f.to === pick.to) || null;

export function swapScreen(ui) {
    const s = ui.store.save;
    const plain = (text) => ({ el: h('section', { class: 'screen swap' }, h('p', { class: 'plain sw-note' }, text)) });
    if (!isOpen(s, 'swap')) return plain(`Opens at level ${unlockLevel('swap')}.`);
    if (!ui.swaps?.can) return plain('Add an email in Settings to send gifts and swaps.');
    if (performance.now() - asked.at > AGAIN_MS || asked.to !== pick.to) {
        asked = { at: performance.now(), to: pick.to };
        ui.swaps.look({ friends: true, ...(pick.to ? { to: pick.to } : {}) }).then(() => { if (ui.route[0] === 'swap') ui.refresh(); });
    }
    const friends = ui.swaps.friends;
    const friend = friendOf(ui);
    if (pick.to && friends && !friend) { pick.to = null; pick.ask = blank(); }
    // what may go of the player's, and of the friend's (as the server last said), less what is laid down already
    const mine = swapShelf(s, new Set(teamUids(s)));
    const theirs = friend && ui.swaps.theirs?.to === friend.to ? ui.swaps.theirs : null;
    const held = { mine, theirs: theirs || { cards: [], stacks: {} } };
    // (what was laid down and is no longer there: left out)
    const keepTo = (side, shelf) => {
        const uids = new Set(shelf.cards.map(uidOf));
        side.cards = side.cards.filter((u) => uids.has(u));
        for (const [id, n] of Object.entries(side.stacks)) { const most = shelf.stacks[id] || 0; if (most <= 0) delete side.stacks[id]; else side.stacks[id] = Math.min(n, most, T.swap.stackMost); }
    };
    keepTo(pick.give, mine);
    if (theirs) keepTo(pick.ask, theirs);
    if (pick.tab === 'theirs' && !friend) pick.tab = 'mine';
    const shown = (side, shelf) => ({ cards: side.cards.map((u) => shelf.cards.find((c) => uidOf(c) === u)).filter(Boolean), stacks: side.stacks });
    const sideOf = (tab) => (tab === 'mine' ? pick.give : pick.ask);
    const shelfOf = (tab) => (tab === 'mine' ? held.mine : held.theirs);

    // ---- laying down and taking back
    const add = (tab, what) => {
        const side = sideOf(tab);
        if (what.uid) {
            if (side.cards.includes(what.uid)) return;
            if (side.cards.length >= T.swap.cards) { ui.toast(`${T.swap.cards} cards at most.`); return; }
            side.cards.push(what.uid);
        } else {
            if (!side.stacks[what.id] && Object.keys(side.stacks).length >= T.swap.stacks) { ui.toast(`${T.swap.stacks} kinds at most.`); return; }
            side.stacks[what.id] = Math.min((side.stacks[what.id] || 0) + 1, shelfOf(tab).stacks[what.id] || 0, T.swap.stackMost);
        }
        ui.refresh();
    };
    const take = (tab, what) => {
        const side = sideOf(tab);
        if (what.uid) side.cards = side.cards.filter((u) => u !== what.uid);
        else delete side.stacks[what.id];
        ui.refresh();
    };
    const setN = (tab, id, n) => {
        const side = sideOf(tab);
        const most = Math.min(shelfOf(tab).stacks[id] || 0, T.swap.stackMost);
        if (n <= 0) delete side.stacks[id]; else side.stacks[id] = Math.min(n, most);
        ui.refresh();
    };
    // (a fish or material laid down: one less, one more, all)
    const steps = (tab) => (what) => (what.id ? h('div', { class: 'sw-steps' },
        button('-', () => setN(tab, what.id, (sideOf(tab).stacks[what.id] || 0) - 1), { cls: 'sw-step', title: 'One less' }),
        button('+', () => setN(tab, what.id, (sideOf(tab).stacks[what.id] || 0) + 1), { cls: 'sw-step', title: 'One more' }),
        button('All', () => setN(tab, what.id, Infinity), { cls: 'sw-step' })) : null);

    // ---- the friends
    const who = friends === null ? h('p', { class: 'plain sw-note' }, 'Loading...')
        : !friends.length ? h('p', { class: 'plain sw-note' }, 'No friend at your level has played lately.')
            : h('div', { class: 'seg sw-friends', role: 'group', 'aria-label': 'Send to' }, friends.map((f) => h('button', { type: 'button', class: `seg-b ${f.to === pick.to ? 'is-on' : ''}`, 'aria-pressed': String(f.to === pick.to),
                onClick: () => { if (pick.to !== f.to) { pick.to = f.to; pick.ask = blank(); pick.tab = 'mine'; ui.refresh(); } } }, f.name, h('small', { class: 'sw-lv' }, ` LV ${num(f.lv)}`))));

    // ---- the offer: what goes, what comes, Send
    const giving = shown(pick.give, held.mine), asking = shown(pick.ask, held.theirs);
    const gift = !asking.cards.length && !Object.keys(asking.stacks).length;
    const ready = !!friend && (giving.cards.length || Object.keys(giving.stacks).length);
    const full = ui.swaps.today >= T.swap.perDay;
    const send = async () => {
        if (busy || !ready) return;
        busy = true;
        const r = await ui.swaps.send(friend.to, { cards: [...pick.give.cards], stacks: { ...pick.give.stacks } }, { cards: [...pick.ask.cards], stacks: { ...pick.ask.stacks } });
        busy = false;
        if (r) {
            pick.give = blank();
            pick.ask = blank();
            pick.tab = 'mine';
            ui.toast(r.gift ? `Gift sent to ${friend.name}.` : `Offer sent to ${friend.name}.`);
        }
        if (ui.route[0] === 'swap') ui.refresh();
    };
    const offer = h('div', { class: 'panel sw-offer' },
        h('div', { class: 'sw-side' }, h('span', { class: 'sw-side-k' }, 'You give'),
            sideRow(giving, { tap: (w) => take('mine', w), extra: steps('mine'), empty: h('span', { class: 'sw-hint' }, 'Tap your cards below') })),
        h('div', { class: 'sw-side' }, h('span', { class: 'sw-side-k' }, friend ? `${friend.name} gives` : 'You get'),
            sideRow(asking, { tap: (w) => take('theirs', w), extra: steps('theirs'), empty: h('span', { class: 'sw-hint' }, icon('heart', ''), ' Nothing: a gift') })),
        h('div', { class: 'row sw-send' },
            h('span', { class: 'sw-today' }, `${num(ui.swaps.today)}/${num(T.swap.perDay)} today`),
            button(gift ? 'Send gift' : 'Send offer', send, { cls: 'btn--go', disabled: !ready || full || busy })));

    // ---- the cards to pick from: the player's, or the friend's
    const grid = h('div', { class: 'sw-pick' });
    const drawGrid = () => {
        const tab = pick.tab, shelf = shelfOf(tab), side = sideOf(tab);
        const words = pick.q.toLowerCase().split(/\s+/).filter(Boolean);
        const named = (id) => words.every((w) => CARDS[id].name.toLowerCase().includes(w));
        const cards = shelf.cards.filter((c) => !side.cards.includes(uidOf(c)) && named(c.id))
            .sort((a, b) => (CARDS[a.id].kind < CARDS[b.id].kind ? -1 : CARDS[a.id].kind > CARDS[b.id].kind ? 1 : CARDS[a.id].name.localeCompare(CARDS[b.id].name) || a.n - b.n));
        const stacks = Object.entries(shelf.stacks).map(([id, n]) => [id, n - (side.stacks[id] || 0)]).filter(([id, n]) => n > 0 && named(id))
            .sort((a, b) => CARDS[a[0]].name.localeCompare(CARDS[b[0]].name));
        const tile = (card, what, n) => h('div', { class: 'sw-card' }, cardEl(card, { size: 'tile', onClick: () => add(tab, what) }),
            n > 1 ? h('span', { class: 'mk-stack sw-n', title: `${num(n)} of them` }, `x${num(n)}`) : null);
        grid.replaceChildren(cards.length || stacks.length
            ? h('div', { class: 'sw-cards sw-cards--pick' }, ...cards.map((c) => tile(c, { uid: uidOf(c) }, 1)), ...stacks.map(([id, n]) => tile(sampleCard(id), { id }, n)))
            : h('p', { class: 'plain sw-note' }, tab === 'theirs' && !theirs ? 'Loading...' : words.length ? 'Nothing matches.' : 'Nothing that can go.'));
    };
    drawGrid();
    const search = h('input', { type: 'search', class: 'sw-search', value: pick.q, placeholder: 'Search', 'aria-label': 'Search the cards', autocomplete: 'off', spellcheck: 'false' });
    search.addEventListener('input', () => { pick.q = search.value; drawGrid(); });
    const tabs = h('div', { class: 'seg sw-tabs', role: 'group' },
        h('button', { type: 'button', class: `seg-b ${pick.tab === 'mine' ? 'is-on' : ''}`, onClick: () => { pick.tab = 'mine'; ui.refresh(); } }, 'Yours'),
        friend ? h('button', { type: 'button', class: `seg-b ${pick.tab === 'theirs' ? 'is-on' : ''}`, onClick: () => { pick.tab = 'theirs'; ui.refresh(); } }, `${friend.name}'s`) : null);

    // ---- the player's offers still waiting
    const waiting = ui.swaps.out.map((o) => h('div', { class: 'panel sw-mine', data: { offer: o.id } },
        h('div', { class: 'sw-body' },
            h('p', { class: 'sw-from' }, o.kind === 'gift' ? icon('heart', '') : null, h('span', { class: 'sw-kind' }, 'To'), h('b', null, o.to)),
            h('div', { class: 'sw-side' }, h('span', { class: 'sw-side-k' }, 'You give'), sideRow(o.give)),
            o.kind === 'gift' ? null : h('div', { class: 'sw-side' }, h('span', { class: 'sw-side-k' }, `${o.to} gives`), sideRow(o.ask))),
        h('div', { class: 'mail-side' }, o.state === 'accepted' ? h('p', { class: 'sw-hint' }, 'Being taken')
            : button('Take back', async (e) => { e.currentTarget.disabled = true; await ui.swaps.cancel(o); if (ui.route[0] === 'swap') ui.refresh(); }))));

    return {
        el: h('section', { class: 'screen swap' },
            h('div', { class: 'sw-head' }, h('span', { class: 'sw-hearts', title: 'Hearts: the first gift of a day between two friends gives both one' }, icon('heart', 'Hearts'), ` ${num(heartsOf(s))}`)),
            ui.swaps.list.length ? h('div', { class: 'sw-in' }, ui.swaps.list.map((o) => swapLetter(ui, o))) : null,
            who,
            offer,
            h('div', { class: 'sw-bar' }, tabs, search),
            grid,
            waiting.length ? h('div', { class: 'sw-out' }, h('h3', { class: 'mk-h' }, `Waiting · ${num(waiting.length)}`), waiting) : null),
        onSync() {},
    };
}

