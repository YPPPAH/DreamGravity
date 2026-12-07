// The Mailbox in the Outpost: letters the game sends (what an event's currency became at its end, a boss
// fight's share paid while away, a fishing leaderboard prize). They wait in it, the box stuffed with
// envelopes (js/ui/main.js swaps its picture), until it is opened: then they are read. Newest first.
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { h, icon, pix, num } from '../dom.js';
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
            // first on a tab of the fishing leaderboard when the day changed (server/play.js): its prize
            ? h('div', { class: 'letter-line' },
                h('p', { class: 'plain' }, `#1 on the fishing leaderboard (${{ best: 'Best catch', most: 'Most fish', mastery: 'Mastery' }[l.board] || l.board}). Your prize:`),
                h('p', { class: 'reward' }, ...Object.entries(l.packs || {}).map(([p, n]) => [packImg(p, 'loot-pack'), n > 1 ? ` x${n} ` : ' ']), icon('coin', 'Coins'), ` +${num(l.coins)}`))
            : null);
}

// the letters this box marked read in the last little while: still shown as new while it stays open
let justRead = { at: 0, keys: new Set() };
const keyOf = (l) => `${l.at}/${l.kind}`;

const when = (at) => new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

export function mailScreen(ui) {
    const letters = (ui.store.save.letters || []).slice().reverse();
    const unread = letters.some((l) => !l.read);
    if (Date.now() - justRead.at > 120000) justRead = { at: 0, keys: new Set() };
    const isNew = (l) => !l.read || justRead.keys.has(keyOf(l));
    let done = false;
    return {
        el: h('section', { class: 'screen mail' },
            letters.length
                ? letters.map((l) => h('div', { class: `panel mail-letter ${isNew(l) ? 'is-new' : ''}`.trim(), data: { kind: l.kind } },
                    h('div', { class: 'mail-top' }, isNew(l) ? h('span', { class: 'mail-new' }, 'New') : null, h('span', { class: 'mail-when' }, when(l.at))),
                    letterBody(l)))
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
