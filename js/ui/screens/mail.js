// The Mailbox in the Outpost: letters the game sends (what an event's currency became at its end, a boss
// fight's share paid while away, a fishing leaderboard prize). They wait in it, the box stuffed with
// envelopes (js/ui/main.js swaps its picture), until it is opened: then they are read. Newest first.
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { h, icon, pix, num, button } from '../dom.js';
import { packImg } from './packs.js';

/** What one letter says, with what it gave. */
export function letterBody(l) {
    return (l.kind === 'eventEnd'
        ? h('div', { class: 'letter-line' },
            h('p', { class: 'plain' }, `The ${(T.event[l.event.split('-')[0]]?.name || 'last').toLowerCase()} event is over. Your ${T.event[l.event.split('-')[0]]?.currency.toLowerCase() || 'event currency'} became coins:`),
            h('p', { class: 'reward' }, icon('flake', ''), ` ${num(l.flakes)}`, h('span', { class: 'letter-to' }, 'x', num(T.event[l.event.split('-')[0]]?.coinsPer ?? 0), ' ='), icon('coin', 'Coins'), ` +${num(l.coins)}`))
        : l.kind === 'bossWon'
            // a boss fight won while the player was away (server/play.js payBoss): what it gave
            ? h('div', { class: 'letter-line' },
                h('p', { class: 'plain' }, `Your party beat the ${CARDS[l.boss]?.name || 'boss'} in the Forest. Your share:`),
                h('p', { class: 'reward' }, packImg(l.pack, 'loot-pack'), ' ', icon('coin', 'Coins'), ` +${num(l.coins)}`,
                    l.flakes ? [' ', icon('flake', ''), ` +${num(l.flakes)}`] : null,
                    ...(l.cards || []).filter((id) => CARDS[id]).map((id) => pix(`assets/art/${id}.png`, CARDS[id].name, 'loot-art'))))
        : l.kind === 'boardWon'
            // among the first three on a tab of the fishing leaderboard when the day changed (server/play.js): its prize
            ? h('div', { class: 'letter-line' },
                h('p', { class: 'plain' }, `#${l.place || 1} on the fishing leaderboard${l.day ? ` of ${dayName(l.day)}` : ''} (${{ best: 'Best catch', most: 'Most fish', mastery: 'Mastery' }[l.board] || l.board}). Your prize:`),
                h('p', { class: 'reward' }, ...Object.entries(l.packs || {}).map(([p, n]) => [packImg(p, 'loot-pack'), n > 1 ? ` x${n} ` : ' ']), l.coins ? [icon('coin', 'Coins'), ` +${num(l.coins)}`] : null))
            : l.kind === 'market'
                // what the Market kept for the player while they were away (server/play.js marketGot), one line each
                ? h('div', { class: 'letter-line' },
                    h('p', { class: 'plain' }, 'While you were away, at the Market:'),
                    h('ul', { class: 'letter-list' }, (l.lines || []).map((x) => h('li', null, marketLine(x), x.coins ? h('span', { class: 'letter-coins' }, ' ', icon('coin', 'Coins'), ` +${num(x.coins)}`) : null)),
                        l.more ? h('li', { class: 'soft' }, `and ${num(l.more)} more`) : null),
                    l.coins ? h('p', { class: 'reward' }, icon('coin', 'Coins'), ` +${num(l.coins)}`) : null)
            : l.kind === 'casinoWon'
                // on the casino's leaderboard when the day changed (server/play.js): its prize
                ? h('div', { class: 'letter-line' },
                    h('p', { class: 'plain' }, `#${l.place || 1} on the casino leaderboard${l.day ? ` of ${dayName(l.day)}` : ''} (${{ win: 'Biggest win', net: 'Net won', bet: 'Most bet' }[l.board] || l.board}). Your prize:`),
                    h('p', { class: 'reward' }, ...Object.entries(l.packs || {}).map(([p, n]) => [packImg(p, 'loot-pack'), n > 1 ? ` x${n} ` : ' ']), icon('chip', 'Chips'), ` +${num(l.chips || 0)}`))
                : null);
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
                ? letters.map((l) => h('div', { class: `panel mail-letter ${isNew(l) ? 'is-new' : ''} ${l.held ? 'is-held' : ''}`.trim(), data: { kind: l.kind } },
                    h('div', { class: 'mail-top' }, isNew(l) ? h('span', { class: 'mail-new' }, 'New') : null, h('span', { class: 'mail-when' }, when(l.at))),
                    letterBody(l),
                    l.held ? h('div', { class: 'row mail-claim' }, button('Claim', () => claim(l), { cls: 'btn--go' }))
                        : l.claimed ? h('p', { class: 'mail-done' }, 'Claimed') : null))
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
