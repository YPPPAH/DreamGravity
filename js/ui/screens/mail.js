// The Mailbox in the Outpost: letters the game sends (what an event's currency became at its end, a boss
// fight's share paid while away, a fishing leaderboard prize). They wait in it, the box stuffed with
// envelopes (js/ui/main.js swaps its picture), until it is opened: then they are read. Newest first. The
// owner's polls (js/ui/polls.js) lie in it too, the ones to vote in on top.
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { h, icon, pix, num, button } from '../dom.js';
import { packImg, packName } from './packs.js';
import { dustIcon } from './magic.js';
import { pollLetter } from '../polls.js';
import { feedbackLetter } from '../feedback.js';
import { swapLetter, swapWaiting } from '../swaps.js';
import { pollWaits } from '../../game/polls.js';
import { thingName } from '../../game/museum.js';
import { lineName, lineOfBoard } from '../../game/bingo.js';
import { now } from '../platform.js';
import { t, tr, said as ready, LANG } from '../../lang/index.js';          // (said: a text already in the player's language, left as it is)

// the leaderboards' tabs, by name
const FISH_TABS = { best: 'Best catch', most: 'Most fish', mastery: 'Fishing level' };
const CASINO_TABS = { win: 'Biggest win', net: 'Net won', bet: 'Total bet' };
const MINE_TABS = { blocks: 'Most blocks broken', level: 'Mining level' };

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
        case 'mineWon':
            // on the mine's leaderboard when the day changed (server/play.js; since 0.48.56)
            return { from: 'Mining leaderboard', subject: on(MINE_TABS), reward: [...packsOf(l.packs), coinsOf(l.coins)] };
        case 'deepWon':
            // among the first three of the Deep's week before, when a new one started (server/play.js)
            return { from: 'The Deep', subject: `#${l.place || 1} of the week of ${short(Date.parse(l.week), true)}`,
                reward: [...packsOf(l.packs), l.dust ? thing(dustIcon(), `${num(l.dust)} Stardust`) : null] };
        case 'giantWon':
            // the week's Giant fell, and this player took `share` of its health (server/play.js giantSettle); now and then a
            // relic with it (js/game/giantrelics.js), numbered already, first in the line
            return { from: 'The Giant', subject: `Felled! Your share: ${Math.max(1, Math.round((l.share || 0) * 100))}%`,
                reward: [l.relic && CARDS[l.relic.id] ? thing(pix(`assets/art/${l.relic.id}.png`, '', 'mail-art'), `${CARDS[l.relic.id].name} #${l.relic.n}`) : null,
                    ...packsOf(l.packs), coinsOf(l.coins), l.dust ? thing(dustIcon(), `${num(l.dust)} Stardust`) : null] };
        case 'museumFirst': {
            // the first of everybody to give these to the museum (server/play.js): named in its Hall of Firsts
            const names = (l.finds || []).map(thingName), more = (l.n || names.length) - names.length;
            return { from: 'The Museum', subject: `First to give ${names.join(', ')}${more > 0 ? ` and ${num(more)} more` : ''}: your name is in the Hall of Firsts`,
                reward: [coinsOf(l.coins), l.dust ? thing(dustIcon(), `${num(l.dust)} Stardust`) : null] };
        }
        case 'townMark': {
            // a mark of a week's town project reached while the player was away (server/play.js): they had given their share
            const m = T.town.marks.find((x) => x.id === l.board);
            const p = T.town.projects.find((x) => x.id === l.project);
            return { from: 'The town', subject: `${m?.name || 'A'} mark${p ? ` for the ${p.name}` : ''}`,
                reward: [...packsOf(l.packs), coinsOf(l.coins), l.dust ? thing(dustIcon(), `${num(l.dust)} Stardust`) : null] };
        }
        case 'lendWon':
            // the player's helper won fights for friends (js/game/lend.js; js/game/ops.js lendPaid): who it helped
            return { from: 'Your helper', subject: `${CARDS[l.id]?.name || 'Your helper'} won ${num(l.n || 0)} ${l.n === 1 ? 'fight' : 'fights'}${l.by?.length ? ` for ${l.by.join(', ')}` : ''}`,
                reward: [l.dust ? thing(dustIcon(), `${num(l.dust)} Stardust`) : null] };
        case 'bingoLine':
            // a line of the town hall's bingo filled by others while the player was away (server/play.js): they had done a square
            return { from: 'The town hall', subject: `Bingo! ${lineName(lineOfBoard(l.board))}`,
                reward: [...packsOf(l.packs), coinsOf(l.coins), l.dust ? thing(dustIcon(), `${num(l.dust)} Stardust`) : null] };
        case 'market':
            // what the Market kept for the player while they were away (server/play.js marketGot), one line each
            return { from: 'The Market', subject: 'While you were away', reward: [coinsOf(l.coins)],
                more: h('ul', { class: 'letter-list' }, (l.lines || []).map((x) => h('li', null, marketLine(x), x.coins ? h('span', { class: 'letter-coins' }, ' ', icon('coin', 'Coins'), ` +${num(x.coins)}`) : null)),
                    l.more ? h('li', { class: 'soft' }, `and ${num(l.more)} more`) : null) };
        case 'swap': {
            // trades (js/ui/livetrade.js) and the post box before them (js/ui/swaps.js): what came of the player's offers
            // (a trade done, a gift taken, a heart, one declined or not answered: back in their cards)
            const said = { swap: 'Trade done', gift: 'Your gift was taken', heart: '+1 heart', declined: 'Declined: back in your cards', expired: 'Not answered: back in your cards' };
            const lines = l.lines || [];
            // (each part in the player's language, then put together; 'Trade' here is a noun: js/lang/es/mail.js)
            return { from: t('Trade', null, 'mail'), subject: ready([...new Set(lines.map((x) => said[x.what]).filter(Boolean))].map((x) => tr(x)).join(' · ')) || t('Trade', null, 'mail'),
                reward: [...lines.filter((x) => x.what === 'heart').map(() => thing(icon('heart', ''), '1 heart')),
                    ...lines.filter((x) => x.what !== 'heart').flatMap((x) => (x.got || []).filter(([id]) => CARDS[id]).map(([id, n]) => thing(pix(`assets/art/${id}.png`, '', 'mail-art'), `${n > 1 ? `${num(n)} x ` : ''}${CARDS[id].name}`)))] };
        }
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
        line('Reward', ...(reward.length ? reward.map((x, i) => (i < reward.length - 1 ? (x.append(','), [x, ' ']) : x)) : [t('none', null, 'mail')])));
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

// the filters over the letters: all, the ones still to claim, or one sender's (shown only when it sent some)
const SENDERS = { swap: ['Trade', ['swap']], fishing: ['Fishing', ['boardWon']], casino: ['Casino', ['casinoWon']], mine: ['Mining', ['mineWon']], deep: ['The Deep', ['deepWon']], museum: ['Museum', ['museumFirst']], town: ['Town', ['townMark', 'bingoLine']], forest: ['Forest', ['bossWon', 'giantWon']], market: ['Market', ['market']], events: ['Events', ['eventEnd']], lend: ['Helper', ['lendWon']] };
let filter = 'all';                     // (kept while the page is open)
const shows = (f, l) => f === 'all' || (f === 'claim' ? !!l.held : SENDERS[f]?.[1].includes(l.kind));

// the letters this box marked read in the last little while: still shown as new while it stays open
let justRead = { at: 0, keys: new Set() };
const keyOf = (l) => `${l.at}/${l.kind}`;
// (the same for the owner's answers: the screen is taken down at every redraw, which marks them read)
let justAnswered = { at: 0, keys: new Set() };
const answerOf = (m) => `${m.id}.${m.replied}`;

// (a prize letter's day is the one it was given on: the board it was won on is the day before)
/** A day as '24 Dec', in the player's language ('24 dic'). */
const short = (ms, utc) => ready(new Date(ms).toLocaleDateString(LANG === 'en' ? undefined : LANG, { day: 'numeric', month: 'short', ...(utc ? { timeZone: 'UTC' } : {}) }));
const dayName = (d) => short(Date.parse(d) - 86400000, true);
const when = (at) => short(at);

export function mailScreen(ui) {
    const letters = (ui.store.save.letters || []).slice().reverse();
    const unread = letters.some((l) => !l.read);
    if (Date.now() - justRead.at > 120000) justRead = { at: 0, keys: new Set() };
    const isNew = (l) => !l.read || justRead.keys.has(keyOf(l));
    if (Date.now() - justAnswered.at > 120000) justAnswered = { at: 0, keys: new Set() };
    let done = false;
    // a letter's prize (or every one's, or those of `list`, one by one) to the player: what came, in a toast
    const claim = (l, list = null) => {
        const one = (x) => ui.act({ type: 'claimLetter', at: x.at, kind: x.kind, ...(x.board ? { board: x.board } : {}) });
        let got = null;
        if (list) {
            // (a letter already claimed with one before it, its twin of the same moment, is passed over)
            const stillHeld = (x) => (ui.store.save.letters || []).some((y) => y.held && y.at === x.at && y.kind === x.kind && (!x.board || y.board === x.board));
            for (const x of list) {
                if (!stillHeld(x)) continue;
                const r = one(x);
                if (!r) break;
                got = got || { coins: 0, chips: 0, dust: 0, packs: {}, cards: [] };
                got.coins += r.coins || 0;
                got.chips += r.chips || 0;
                got.dust += r.dust || 0;
                for (const [id, n] of Object.entries(r.packs || {})) got.packs[id] = (got.packs[id] || 0) + n;
                got.cards.push(...(r.cards || []));
            }
        } else got = l ? one(l) : ui.act({ type: 'claimLetter' });
        if (!got) return;
        const packs = Object.values(got.packs).reduce((a, n) => a + n, 0);
        // (coins, chips and Stardust show under the top bar's money: js/ui/purse.js)
        if (packs) ui.toast(`+${packs} pack${packs > 1 ? 's' : ''} (in the chest)`);
        // (a relic the Giant dropped: js/game/giantrelics.js)
        for (const c of got.cards || []) if (CARDS[c.id]) ui.toast(`${CARDS[c.id].name} #${c.n}: it is in the chest.`);
        ui.refresh();
    };
    const held = letters.filter((l) => l.held);
    // the filters: All, To claim (while there is some), each sender with letters; one gone empty falls back to All
    const polls = ui.polls?.list || [];
    ui.polls?.opened();
    const messages = (ui.feedback?.list || []).filter((m) => m.reply);   // (the owner's answers to the player's messages: only answered ones)
    ui.feedback?.opened();
    const offers = ui.swaps?.list || [];         // (offers that came, from the post box or a trade left half done: on top, to accept or decline)
    const sent = ui.swaps?.out || [];            // (and the player's own still waiting: to take back)
    ui.swaps?.opened();
    const tabs = [['all', 'All'], ...((offers.length || sent.length) && (letters.length || polls.length) && !letters.some((l) => l.kind === 'swap') ? [['swap', 'Trade']] : []), ...(polls.length && letters.length ? [['polls', 'Polls']] : []), ...(messages.length && (letters.length || polls.length) ? [['messages', 'Messages']] : []), ...(held.length ? [['claim', `To claim (${held.length})`]] : []),
        ...Object.entries(SENDERS).filter(([, [, kinds]]) => letters.some((l) => kinds.includes(l.kind))).map(([id, [name]]) => [id, name])];
    if (!tabs.some(([id]) => id === filter)) filter = 'all';
    const shown = filter === 'polls' || filter === 'messages' ? [] : letters.filter((l) => shows(filter, l));
    const asked = filter === 'all' || filter === 'polls' ? polls : [];
    const told = filter === 'all' || filter === 'messages' ? messages : [];
    const offered = filter === 'all' || filter === 'swap' ? offers : [];
    const waiting = filter === 'all' || filter === 'swap' ? sent : [];
    const heldShown = shown.filter((l) => l.held);
    // Delete all: of what the filter shows, the letters (but those still holding a prize: they stay) and the owner's answers
    const goes = shown.filter((l) => !l.held);
    const dropAll = async () => {
        const many = (n, one) => `${num(n)} ${one}${n === 1 ? '' : 's'}`;
        const what = [goes.length ? many(goes.length, 'letter') : null, told.length ? many(told.length, 'answer') : null].filter(Boolean).join(' and ');
        const stay = heldShown.length ? (heldShown.length === 1 ? ' The letter with a prize to claim stays.' : ` The ${num(heldShown.length)} letters with a prize to claim stay.`) : '';
        if (!await ui.confirm(`Delete ${what}?${stay}`, 'Delete', t('Keep them', null, 'mail'))) return;
        const upTo = Math.max(...goes.map((l) => l.at));
        if (goes.length && !ui.act({ type: 'dropLetters', upTo, ...(filter === 'all' ? {} : { kinds: [...new Set(goes.map((l) => l.kind))] }) })) return;
        const why = await ui.feedback?.dropAll(told) || '';
        ui.toast(why || 'Deleted.');
        if (ui.route[0] === 'mail') ui.refresh();
    };
    const seg = tabs.length > 2 || (tabs.length === 2 && letters.length > 1)
        ? h('div', { class: 'seg mail-filters', role: 'group', 'aria-label': 'Show' }, tabs.map(([id, name]) => h('button', { type: 'button', class: `seg-b ${filter === id ? 'is-on' : ''}`, 'aria-pressed': String(filter === id),
            onClick: () => { if (filter !== id) { filter = id; ui.refresh(); } } }, id === 'swap' ? t('Trade', null, 'mail') : name)))
        : null;
    return {
        el: h('section', { class: 'screen mail' },
            seg,
            // (Claim all: of what the filter shows; every letter's at once when it shows them all)
            heldShown.length > 1 || goes.length || told.length ? h('div', { class: 'row mail-all' },
                goes.length || told.length ? button('Delete all', dropAll, { cls: 'mail-del-all' }) : null,
                heldShown.length > 1 ? button(`Claim all (${heldShown.length})`, () => (heldShown.length === held.length ? claim(null) : claim(null, heldShown)), { cls: 'btn--go' }) : null) : null,
            shown.length || asked.length || told.length || offered.length || waiting.length
                // (each: Sender, Subject, Reward on the left; the day, and Claim, on the right)
                ? [...offered.map((o) => [Infinity, () => swapLetter(ui, o, { isNew: !ui.swaps.seen(o) })]), ...waiting.map((o) => [o.at, () => swapWaiting(ui, o)]), ...asked.map((p) => [pollWaits(p, now()) ? Infinity : p.at, () => pollLetter(ui, p)]), ...told.map((m) => [m.replied || m.at, () => feedbackLetter(ui, m, ui.feedback.isNew(m) || justAnswered.keys.has(answerOf(m)))]), ...shown.map((l) => [l.at, () => h('div', { class: `panel mail-letter ${isNew(l) ? 'is-new' : ''} ${l.held ? 'is-held' : ''}`.trim(), data: { kind: l.kind } },
                    letterBody(l),
                    h('div', { class: 'mail-side' },
                        h('div', { class: 'mail-top' }, isNew(l) ? h('span', { class: 'mail-new' }, 'New') : null, h('span', { class: 'mail-when' }, when(l.at))),
                        l.held ? h('div', { class: 'row mail-claim' }, button('Claim', () => claim(l), { cls: 'btn--go' }))
                            : l.claimed ? h('p', { class: 'mail-done' }, 'Claimed') : null))])].sort((a, b) => (a[0] === b[0] ? 0 : b[0] - a[0])).map(([, el]) => el())
                : h('p', { class: 'plain mail-none' }, 'No letters yet.')),
        // (read once the box is shut again: till then the new ones keep their mark)
        // (marked once, after the screen is gone: marking redraws the screen, which would take this one down again)
        unmount() {
            if (polls.length) queueMicrotask(() => ui.polls.read());
            if (offers.length) queueMicrotask(() => ui.swaps.read());
            if (messages.length) {
                const fresh = messages.filter((m) => ui.feedback.isNew(m));
                if (fresh.length) justAnswered = { at: Date.now(), keys: new Set([...justAnswered.keys, ...fresh.map(answerOf)]) };
                queueMicrotask(() => ui.feedback.read());
            }
            // (the box shut, not drawn again: the letters claimed go)
            if (ui.route[0] !== 'mail' && (ui.store.save.letters || []).some((l) => l.claimed)) queueMicrotask(() => ui.store.dispatch({ type: 'dropClaimed' }));
            if (!unread || done) return;
            done = true;
            justRead = { at: Date.now(), keys: new Set(letters.filter((l) => !l.read).map(keyOf)) };
            queueMicrotask(() => ui.store.dispatch({ type: 'readLetters' }));
        },
        onSync() {},
    };
}
