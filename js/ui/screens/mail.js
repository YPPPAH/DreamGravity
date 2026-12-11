// The Mailbox in the Outpost: letters the game sends (what an event's currency became at its end, a boss
// fight's share paid while away, a fishing leaderboard prize). They wait in it, the box stuffed with
// envelopes (js/ui/main.js swaps its picture), until it is opened: then they are read. Newest first.
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { h, icon, pix, num, button } from '../dom.js';
import { packImg, packName } from './packs.js';

// the leaderboards' tabs, by name
const FISH_TABS = { best: 'Best catch', most: 'Most fish', mastery: 'Fishing level' };
const CASINO_TABS = { win: 'Biggest win', net: 'Net won', bet: 'Most bet' };

/** One thing given, in the Reward line: its picture and its name or amount. */
const thing = (pic, text) => h('span', { class: 'mail-thing' }, pic, text);
const packsOf = (packs) => Object.entries(packs || {}).filter(([id]) => T.packs[id]).map(([id, n]) => thing(packImg(id, 'mail-pack'), `${n > 1 ? `${num(n)} x ` : ''}${packName(id)}`));
const coinsOf = (n) => (n ? thing(icon('coin', ''), `${num(n)} coins`) : null);

/** A letter's parts: who sends it, what it is about, what it gives (and, for the Market, its lines). */
function letterParts(l) {
    const ev = T.event[String(l.event || '').split('-')[0]];
    const on = (tabs) => `#${l.place || 1} on ${tabs[l.board] || l.board}${l.day ? ` (${dayName(l.day)})` : ''}`;
    switch (l.kind) {
        case 'eventEnd':
            return { from: ev?.name ? `${ev.name} event` : 'The event', subject: `The event is over: ${num(l.flakes)} ${(ev?.currency || 'event currency').toLowerCase()} became coins`, reward: [coinsOf(l.coins)] };
        case 'bossWon':
            // a boss fight won while the player was away (server/play.js payBoss): what it gave
            return { from: 'The Forest', subject: `Your party beat the ${CARDS[l.boss]?.name || 'boss'}`,
                reward: [...packsOf(l.pack ? { [l.pack]: 1 } : {}), coinsOf(l.coins), l.flakes ? thing(icon('flake', ''), `${num(l.flakes)} flakes`) : null,
                    ...(l.cards || []).filter((id) => CARDS[id]).map((id) => thing(pix(`assets/art/${id}.png`, '', 'mail-art'), CARDS[id].name))] };
        case 'boardWon':
            // among the first three on a tab of the fishing leaderboard when the day changed (server/play.js)
            return { from: 'Fishing leaderboard', subject: on(FISH_TABS), reward: [...packsOf(l.packs), coinsOf(l.coins)] };
        case 'casinoWon':
            // on the casino's leaderboard when the day changed (server/play.js)
            return { from: 'Casino leaderboard', subject: on(CASINO_TABS), reward: [...packsOf(l.packs), l.chips ? thing(icon('chip', ''), `${num(l.chips)} chips`) : null] };
        case 'market':
            // what the Market kept for the player while they were away (server/play.js marketGot), one line each
            return { from: 'The Market', subject: 'While you were away', reward: [coinsOf(l.coins)],
                more: h('ul', { class: 'letter-list' }, (l.lines || []).map((x) => h('li', null, marketLine(x), x.coins ? h('span', { class: 'letter-coins' }, ' ', icon('coin', 'Coins'), ` +${num(x.coins)}`) : null)),
                    l.more ? h('li', { class: 'soft' }, `and ${num(l.more)} more`) : null) };
        default:
            return null;
    }
}

/** What one letter says: Sender, Subject, Reward, one line each. */
export function letterBody(l) {
    const p = letterParts(l);
    if (!p) return null;
    const reward = p.reward.filter(Boolean);
    const line = (label, ...value) => [h('dt', null, label), h('dd', null, ...value)];
    return h('dl', { class: 'mail-lines' },
        line('Sender', p.from),
        line('Subject', p.subject),
        p.more ? [h('dt', null, ''), h('dd', null, p.more)] : null,
        // (each comma kept with the thing before it: never alone at a line's start)
        line('Reward', ...(reward.length ? reward.map((x, i) => (i < reward.length - 1 ? (x.append(','), [x, ' ']) : x)) : ['none'])));
}

/** One line of a Market letter (js/game/ops.js marketGot). */
function marketLine(x) {
    const name = CARDS[x.item]?.name || 'a card';
    const card = x.n != null ? `${name} #${x.n}` : name;
    const many = x.count > 1 ? `${num(x.count)} ${name}` : name;
    return {
        sold: `${card} sold`, won: `You won the auction for ${card}: it is in your cards`, back: `${card} did not sell: it is back in your cards`,
        outbid: `Outbid on ${card}: your bid came back`, bzSold: `${many} sold at the Bazaar`, bzBought: `${many} bought by your buy order: in your cards`,
    }[x.what] || card;
}

// the letters this box marked read in the last little while: still shown as new while it stays open
let justRead = { at: 0, keys: new Set() };
const keyOf = (l) => `${l.at}/${l.kind}`;

// (a prize letter's day is the one it was given on: the board it was won on is the day before)
const dayName = (d) => new Date(Date.parse(d) - 86400000).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' });
const when = (at) => new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

export function mailScreen(ui) {
    const letters = (ui.store.save.letters || []).slice().reverse();
    const unread = letters.some((l) => !l.read);
    if (Date.now() - justRead.at > 120000) justRead = { at: 0, keys: new Set() };
    const isNew = (l) => !l.read || justRead.keys.has(keyOf(l));
    let done = false;
    // a letter's prize (or every one's) to the player: what came, in a toast
    const claim = (l) => {
        const r = ui.act(l ? { type: 'claimLetter', at: l.at, kind: l.kind, ...(l.board ? { board: l.board } : {}) } : { type: 'claimLetter' });
        if (!r) return;
        const got = r;
        const packs = Object.values(got.packs).reduce((a, n) => a + n, 0);
        ui.toast([got.coins ? `+${num(got.coins)} coins` : null, got.chips ? `+${num(got.chips)} chips` : null, packs ? `+${packs} pack${packs > 1 ? 's' : ''} (in the chest)` : null].filter(Boolean).join(' · ') || 'Claimed.');
        ui.refresh();
    };
    const held = letters.filter((l) => l.held);
    return {
        el: h('section', { class: 'screen mail' },
            held.length > 1 ? h('div', { class: 'row mail-all' }, button(`Claim all (${held.length})`, () => claim(null), { cls: 'btn--go' })) : null,
            letters.length
                // (each: Sender, Subject, Reward on the left; the day, and Claim, on the right)
                ? letters.map((l) => h('div', { class: `panel mail-letter ${isNew(l) ? 'is-new' : ''} ${l.held ? 'is-held' : ''}`.trim(), data: { kind: l.kind } },
                    letterBody(l),
                    h('div', { class: 'mail-side' },
                        h('div', { class: 'mail-top' }, isNew(l) ? h('span', { class: 'mail-new' }, 'New') : null, h('span', { class: 'mail-when' }, when(l.at))),
                        l.held ? h('div', { class: 'row mail-claim' }, button('Claim', () => claim(l), { cls: 'btn--go' }))
                            : l.claimed ? h('p', { class: 'mail-done' }, 'Claimed') : null)))
                : h('p', { class: 'plain mail-none' }, 'No letters yet.')),
        // (read once the box is shut again: till then the new ones keep their mark)
        // (marked once, after the screen is gone: marking redraws the screen, which would take this one down again)
        unmount() {
            if (!unread || done) return;
            done = true;
            justRead = { at: Date.now(), keys: new Set(letters.filter((l) => !l.read).map(keyOf)) };
            queueMicrotask(() => ui.store.dispatch({ type: 'readLetters' }));
        },
        onSync() {},
    };
}
