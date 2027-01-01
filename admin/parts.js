// The stats page's parts, in their order under each heading. A part: [title, width, draw(c), counted, number]. draw gives
// its HTML from c = { b: the server's answer, p: its players (numbers.js people), ui: what is picked on the page,
// fair: the fair test so far }. counted: it starts on the day the counting went live (the part says so; 0: it does not).
// number: the part's own, on its corner; the owner names parts by it ("move the 23"), so it never changes, and a new
// part takes the next one free (tests/admin.test.js checks that no two share one).
import { CARDS } from '../js/data/cards.js';
import { T } from '../js/data/tuning.js';
import { kgText } from '../js/game/fishing.js';
import { stageInfo } from '../js/game/stages.js';
import { cardLevel } from '../js/game/cards.js';
import * as N from './numbers.js';
import { fairRead, FAIR_TIERS } from './fair.js';
import { gallery } from './cards.js';
import { pollForm, pollList } from './polls.js';
import { msgList } from './feedback.js';
import { dropsPart } from './drops-run.js';
import { folkTradesPart } from './folktrades.js';
import { askKind, askWorth } from '../js/game/folk.js';
import { packCoins } from '../js/game/merchant.js';
import { loadingPart } from './loading.js';
import { switchList, updatePart } from './switches.js';
import { MOUNTAIN_PARTS } from './mountains.js';
import { FEATURE_CATS } from './features.js';
import { townList } from './town.js';
import { RULES } from './rules.js';
import { TIER, ago, art, barsAre, brief, empty, esc, few, grid, icon, item, longDay, many, move, num, packPic, plot, pressed, rows, msecs, shortDay, signed, split, switcher, tierName, tier, tiles, tipOf, until, giftsText } from './view.js';

const A = 'var(--a)', B = 'var(--b)', C = 'var(--c3)';
const { sum } = N;
// (with the last 24 hours chosen, what is counted by the day, not the hour, is the server's day: from midnight UTC)
const per = (b) => (b.days === 1 ? `since ${new Date(Date.parse(b.today)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} today` : b.days ? `in ${b.days} days` : 'in all');
/** The last 24 hours, by the hour, or null when the page shows days. */
const hours = (c) => (N.byHour(c.b) ? N.lastHours(c.b) : null);
const total = (values) => N.sum(Object.values(values));
const key = (list) => `<div class="key">${list.map(([name, color, line]) => `<span class="${line ? 'ln' : ''}" style="--c:${color}">${name}</span>`).join('')}</div>`;
const who = (c, i, none = 'Somebody who left') => (c.p[i] ? `<button type="button" data-who="${i}">${esc(c.p[i].name)}</button>` : none);
const name = (c, i) => esc(c.p[i]?.name || 'Somebody who left');
const pic = (id, text, under = '') => `<span class="lab">${art(id)}<span>${text}${under}</span></span>`;
const dash = (v, f = num) => (v == null ? '–' : f(v));
const best = (list, f) => list.reduce((a, x) => (f(x) > (a ? f(a) : 0) ? x : a), null);
const pct = (v) => `${Math.round(v)}%`;
export const points = (v) => signed(Math.round(v * 10) / 10, (n) => String(n));
const day = (c, d) => (d === c.b.today ? 'Today' : shortDay(d));
const FROM_LIVE = 'Nothing is counted yet. It starts on the day the new game server goes live.';
const level = (card) => (CARDS[card.id]?.kind === 'creature' ? cardLevel(card) : null);
const cardWords = (card) => { const l = level(card); return `${esc(N.cardName(card))}${l ? ` <small>Lv ${l}</small>` : ''}`; };
const GAME = { slots: 'the slots', roulette: 'roulette', flip: 'the coin flip', shell: 'the shells', wheel: 'the wheel', twentyone: 'twenty-one', hilo: 'higher or lower', dice: 'dice', duel: 'the duel' };

/** Two things by the day with their seven-day averages over them. */
function pair(c, one, two, days) {
    // (the last 24 hours, by the hour: no averages over them)
    if (hours(c)) return key([[one.name, A], [two.name, B]]) + plot(days, [{ name: one.name.toLowerCase(), short: one.name, color: A, values: one.values }, { name: two.name.toLowerCase(), short: two.name, color: B, values: two.values }], { fmt: brief, hours: true });
    const w1 = N.weekly(one.values, c.b.today), w2 = N.weekly(two.values, c.b.today);
    return key([[`${one.name}, 7-day average`, A, 1], [`${two.name}, 7-day average`, B, 1], [barsAre(days), '#8f95b5']])
        + plot(days, [{ name: one.name.toLowerCase(), short: one.name, color: A, values: one.values }, { name: two.name.toLowerCase(), short: two.name, color: B, values: two.values }],
            { lines: [{ name: `${one.name.toLowerCase()}, 7-day average`, short: `${one.name} avg`, color: A, values: w1 }, { name: `${two.name.toLowerCase()}, 7-day average`, short: `${two.name} avg`, color: B, values: w2 }], fmt: brief });
}
/** An average day of the last seven full ones that were counted (today alone before there is one). */
const lately = (c, values) => N.weekly(values, c.b.today)[c.b.today] || 0;

// ---- overview
const rightNow = (c) => {
    const now = c.p.filter((p) => p.seen > c.b.now - N.ONLINE_MS), today = c.p.filter((p) => N.dayOf(p.seen) === c.b.today);
    const fish = best(c.p, (p) => p.today?.fish || 0), traded = c.b.traded.find((t) => t[0] === c.b.today);
    return tiles([
        ['people', 'Playing now', num(now.length), now.length ? now.slice(0, 4).map((p) => esc(p.name)).join(', ') + (now.length > 4 ? ` and ${now.length - 4} more` : '') : 'nobody', 'players'],
        ['star', 'Played today', num(today.length), `of ${many(c.p.length, 'player')}`, 'players'],
        ['coin', 'Coins held', brief(sum(c.p.map((p) => p.coins))), 'by everyone together', 'coins'],
        ['coin', 'Worth of all bags', brief(sum(c.p.map((p) => p.worth))), 'every card, fish and material held, at its worth in coins', 'cards'],
        ['fish', 'Fish today', num(sum(c.p.map((p) => p.today?.fish || 0))), fish ? `most by ${esc(fish.name)}, ${num(fish.today.fish)}` : 'none yet', 'games'],
        ['crown', 'Treasures', num(sum(c.p.map((p) => p.treasures))), 'found so far', 'games'],
        ['cup', 'Traded today', brief(traded ? traded[1] + traded[2] : 0), 'coins at the Market', 'market'],
    ]);
};
const unusual = (c) => {
    const l = N.unusual(c.b), usual = (u, what) => (u.usual ? `Usually about ${num(u.usual)} ${what}` : 'The first time they did this much');
    const say = { packs: (u) => [icon('pack'), `${name(c, u.who)} opened ${num(u.n)} packs in a day`, usual(u, 'a day')], coins: (u) => [icon('coin'), `${name(c, u.who)} got ${num(u.n)} coins at once`, usual(u, 'at most')],
        refused: (u) => [icon('bell'), `${num(u.n)} of ${name(c, u.who)}’s moves were refused`, 'A bug, a slow connection, or somebody trying things out'],
        price: (u) => [art(u.l.card.id), `${cardWords(u.l.card)} sold for ${num(u.n)} coins`, `Worth ${num(u.usual)} · ${name(c, u.l.seller)} to ${name(c, u.l.buyer)}`],
        trade: (u) => { const side = u.x.by === u.x.t.from ? u.x.t.give : u.x.t.took; return [art(dearest(side).id), `${name(c, u.who)} gave ${name(c, u.x.to)} ${num(u.n)} coins’ worth`, `${u.usual ? `For ${num(u.usual)} back` : u.x.t.kind === 'gift' ? 'A gift' : 'For nothing back'} · ${sideWords(side)}`]; },
        errors: (u) => [icon('bell'), `The server failed ${many(u.n, 'time')}`, 'Its logs in Supabase say why'] };
    return (l.length ? `<div class="list two">${l.map((u) => item(...say[u.kind](u), day(c, u.day))).join('')}</div>` : empty('Nothing stood out in the last 7 days.'))
        + '<p class="quiet">Watches the last 7 days for many packs, a lot of coins at once, refused moves, odd prices, trades that went one way and server errors.</p>';
};

// ---- players
const playersDay = (c) => (hours(c) ? plot(hours(c), [{ name: 'players', short: 'Players', color: A, values: N.hourSeries(c.b.hourPlayers, 1, hours(c)) }], { fmt: num, hours: true })
    : c.b.live ? plot(N.countedDays(c.b), [{ name: 'players', short: 'Players', color: A, values: N.series(c.b.played, 1, c.b.live, c.b.today) }], { fmt: num }) : empty(FROM_LIVE));
const whatPlayed = (c) => {
    const l = N.places(c.b), top = Math.max(0.1, ...l.map((x) => x.players));
    if (!l.length) return empty(FROM_LIVE);
    return `<table class="packs places"><thead><tr><th>Place</th><th class="hide"></th><th>Players</th><th>Times</th><th class="hide">Used it</th><th>Change</th></tr></thead><tbody>${l.map((x) => `<tr><td><span class="lab">${icon(x.pic)}${x.name}</span></td><td class="hide mix"><div><i style="width:${(x.players / top) * 100}%;background:${A}"></i></div></td><td>${few(x.players)}</td><td>${few(x.times)}</td><td class="hide">${x.users} of ${c.p.length}</td><td>${move(x.change)}</td></tr>`).join('')}</tbody></table>
    <p class="quiet">Players and times are for an average day. ${c.b.days ? `Change is in players, against the ${c.b.days === 1 ? 'day' : `${c.b.days} days`} before${l.every((x) => x.change == null) ? ' (shown once those are counted)' : ''}.` : ''}</p>`;
};
// what players do with each other: it goes from player to player only (the live channel), so each player's game counts it
// and sends the counts with its moves (server/record.js social.): how many, never what was said, nor to whom
const SOCIAL_FROM = 'Counted from version 0.48.57 on: nothing counted yet.';
const together = (c) => {
    const b = c.b, rows = b.social || [], s = (k) => N.one(b, `social.${k}`);
    const users = (k) => (b.did.find((d) => d[0] === `social.${k}`) || [])[2] || 0;        // (players who did it in these days)
    if (!rows.length) return empty(SOCIAL_FROM);
    // (by the day from the first day counted: the days before it had nothing to count)
    const shown = N.countedDays(b).filter((d) => d >= rows[0][0]), days = Math.max(1, shown.length), aDay = (v) => `${few(v / days)} a day`;
    const by = Object.fromEntries(rows), line = (...ks) => Object.fromEntries(shown.map((d) => [d, sum(ks.map((k) => by[d]?.[`social.${k}`] || 0))]));
    return `${tiles([['feedback', 'Chat lines', num(s('chat')), `${aDay(s('chat'))} · ${many(users('chat'), 'player')}`], ['wave', 'Waves', num(s('wave')), aDay(s('wave'))],
        ['heart', 'Hearts', num(s('heart')), aDay(s('heart'))], ['snowball', 'Snowballs thrown', num(s('snow')), `${num(s('hit'))} hit somebody`],
        ['people', 'Friends met', num(s('met')), `${many(users('met'), 'player')} met somebody`]])}
    ${shown.length > 1 ? `<p class="sub">By the day</p>${key([['Chat lines', A], ['Waves and hearts', B], ['Snowballs', C], ['Friends met', 'var(--gold)']])}${plot(shown, [
        { name: 'chat lines', short: 'Chat', color: A, values: line('chat') }, { name: 'waves and hearts', short: 'Waves, hearts', color: B, values: line('wave', 'heart') },
        { name: 'snowballs', short: 'Snowballs', color: C, values: line('snow') }, { name: 'friends met', short: 'Met', color: 'var(--gold)', values: line('met') }], { fmt: num })}` : ''}
    <p class="quiet">Totals ${per(b)}; counted since ${shortDay(rows[0][0])}. Each player's game counts these and sends how many with its moves: never what was said, nor to whom. Friends met: every other player a player stood in the same place with, once a day each (two players who meet count two). Hit: snowballs that landed on a player, as that player saw them.</p>`;
};
const stuck = (c) => {
    const s = N.stuck(c.b), h = N.hardest(c.b);
    return `<div class="pair"><div><p class="sub">Not moved up for ${N.STUCK_DAYS} days or more</p>${s.length ? grid('stuck', { by: 'days', first: 8, list: s, text: (r) => r.name, cols: [
        { k: 'name', n: 'Player', show: (r) => who(c, r.i) }, { k: 'stage', n: 'Stuck on', show: (r) => `Stage ${r.stage}${stageInfo(r.stage).boss ? ' <small>Boss</small>' : ''}` },
        { k: 'days', n: 'Days', show: (r) => `${r.days}${r.more ? '+' : ''}` }, { k: 'tries', n: 'Tries', show: (r) => num(r.tries) }] }) : empty(c.b.live ? 'Nobody.' : FROM_LIVE)}</div>
    <div><p class="sub">Hardest stages</p>${h.length ? `<table><thead><tr><th>Stage</th><th>Tries to win</th><th>Players who lost</th></tr></thead><tbody>${h.map((x) => `<tr><td>${x.stage}${x.boss ? ' <small>Boss</small>' : ''}</td><td>${few(x.tries)}</td><td>${x.lost}</td></tr>`).join('')}</tbody></table>` : empty('No stage has taken more than 2 tries yet.')}</div></div>
    <p class="quiet">Tries to win: how many fights it took on average to beat it the first time. A + means it may be longer: they were there before the counting began. Players not seen for 3 weeks are left out.</p>`;
};
const everyPlayer = (c) => grid('players', { by: 'seen', first: 25, find: 'Find a player', list: c.p, text: (r) => r.name, cols: [
    { k: 'name', n: 'Name', show: (r) => who(c, r.i), by: (r) => r.name.toLowerCase() }, { k: 'level', n: 'Level', show: (r) => num(r.level) }, { k: 'stage', n: 'Stage', hide: true, show: (r) => num(r.stage) },
    { k: 'coins', n: 'Coins', show: (r) => num(r.coins) }, { k: 'fishing', n: 'Fishing', hide: true, show: (r) => num(r.fishing) }, { k: 'mining', n: 'Mining', hide: true, show: (r) => num(r.mining) }, { k: 'cards', n: 'Cards', hide: true, show: (r) => num(r.cards) },
    { k: 'worth', n: 'Bag worth', show: (r) => brief(r.worth) },          // (on a phone too: the owner looks for it there)
    { k: 'packs', n: 'Packs', hide: true, show: (r) => num(r.packs) }, { k: 'seen', n: 'Last seen', show: (r) => ago(r.seen, c.b.now) }] }) + '<p class="quiet">Press a name for everything about them.</p>';

// ---- coins
const COIN = { tick: 'Farm and time passing', finishBattle: 'Cave stages', dailyHunt: 'Daily Hunt', buyPack: 'Packs in the Shop', sellFish: 'Fish sold', fishReel: 'Fishing', fishAuto: 'Fishing', upgrade: 'Upgrades at the Forge', craft: 'Crafting', feed: 'Feeding',
    casinoBuy: 'Casino chips bought', casinoCash: 'Casino chips cashed out', merchantTrade: 'Merchants', folkGive: 'Townsfolk requests', folkClaim: 'Townsfolk quests', nightBuy: 'Night market', buyRod: 'Fishing rods', buyBait: 'Bait', claimLetter: 'Letters', forestFight: 'Forest', forestClaim: 'Forest boss',
    claimExpedition: 'Expeditions', riverBottle: 'River', riverDig: 'River', hutGive: 'River', hutReroll: 'River', buyOtterRod: 'Otter rods', buildRod: 'Rod building', openPack: 'Out of packs', eventBuy: 'Event shop', pickGift: 'Gifts', shake: 'Shaking', stoneMake: 'The Fortune Stone' };
const coins = (c) => {
    if (!c.b.live) return empty(FROM_LIVE);
    const h = hours(c);
    const inn = h ? N.hourSeries(c.b.hours, 1, h) : N.series(c.b.daily, 1, c.b.live, c.b.today), out = h ? N.hourSeries(c.b.hours, 2, h) : N.series(c.b.daily, 2, c.b.live, c.b.today);
    const gap = h ? total(inn) - total(out) : lately(c, inn) - lately(c, out);
    const by = (sign) => {
        const to = {};
        for (const [k, v] of Object.entries(c.b.sums)) if (k.startsWith(`coin${sign}.`)) { const t = k.slice(6), lab = COIN[t] || N.words(t).replace(/^./, (x) => x.toUpperCase()); to[lab] = (to[lab] || 0) + v; }
        // (every line, the smallest too: cut at the biggest 8, chips bought could fall off "Spent on" while chips cashed
        // out showed in "Earned from": the owner, 2026-12-26)
        return Object.entries(to).map(([lab, v]) => ({ lab, v })).sort((a, b) => b.v - a.v);
    };
    const [i, o] = [by('+'), by('-')];
    return `<p class="lead"><b>${signed(gap, brief)}</b> ${h ? 'in the last 24 hours' : 'a day'}: ${gap < 0 ? 'more spent than earned' : 'more earned than spent'}${h ? '' : ', on average this week'}.</p>`
        + pair(c, { name: 'Earned', values: inn }, { name: 'Spent', values: out }, h || N.countedDays(c.b))
        + `<div class="pair">${i.length ? `<div><p class="sub">Earned from</p>${rows(i, '168px')}</div>` : ''}${o.length ? `<div><p class="sub">Spent on</p>${rows(o, '168px', B)}</div>` : ''}</div><p class="quiet">What players pay each other at the Market is left out: those coins only change hands.</p>`;
};

// ---- the Market
const glance = (c) => {
    const { b } = c, span = N.shown(b), coinsNow = sum(b.traded.filter((t) => t[0] >= span[0]).map((t) => t[1] + t[2])), auctions = b.up.filter((l) => l.auction).length;
    return tiles([
        [null, 'For sale now', num(b.up.length), `${num(b.up.length - auctions)} to buy, ${many(auctions, 'auction')}`], [null, 'Coins traded', brief(coinsNow), per(b)],
        [null, 'Cards sold', num(b.shelf.sold), 'at the Auction House'], [null, 'Came back', num(b.shelf.back), `of ${num(b.shelf.put)} put up`],
        [null, 'Usual time to sell', b.shelf.half == null ? '–' : until(b.shelf.half, 0), b.shelf.half == null ? 'nothing sold' : 'half sell faster'], [null, 'Waiting in orders', brief(b.waiting[0]), `coins held by ${many(b.waiting[1], 'player')}`],
    ]);
};
const perDay = (c) => {
    const first = c.b.traded[0]?.[0], h = hours(c);
    if (!first) return empty('Nothing was sold yet.');
    if (h) return key([['Auction House', A], ['Bazaar', B]]) + plot(h, [{ name: 'Auction House', color: A, values: N.hourSeries(c.b.hourTraded, 1, h) }, { name: 'Bazaar', color: B, values: N.hourSeries(c.b.hourTraded, 2, h) }], { hours: true });
    return key([['Auction House', A], ['Bazaar', B]]) + plot(N.shown(c.b), [{ name: 'Auction House', color: A, values: N.series(c.b.traded, 1, first, c.b.today) }, { name: 'Bazaar', color: B, values: N.series(c.b.traded, 2, first, c.b.today) }]);
};
const farFrom = (c) => {
    const l = N.farPrices(c.b), pairs = {};
    for (const x of l) if (x.l.price < x.worth) { const k = `${x.l.seller}>${x.l.buyer}`; (pairs[k] ||= { x, n: 0 }).n++; }
    const twice = Object.values(pairs).filter((p) => p.n > 1).sort((a, b) => b.n - a.n)[0];
    return (l.length ? `<div class="list">${l.slice(0, 5).map(({ l: s, worth }) => `<div class="item bare"><div><b>${cardWords(s.card)} for ${many(s.price, 'coin')}</b><p>Worth ${num(worth)} · ${name(c, s.seller)} to ${name(c, s.buyer)}</p></div><time>${ago(s.at, c.b.now)}</time></div>`).join('')}</div>` : empty(`No sale ${per(c.b)} was ${N.FAR} times over or under its worth.`))
        + (twice ? `<p class="quiet">${name(c, twice.x.l.seller)} sold ${twice.n} cards nearly free to ${name(c, twice.x.l.buyer)}. That can mean a second account feeding the first.</p>` : '');
};
const mostTraded = (c) => grid('traded', { by: 'n', first: 8, find: c.b.items.length > 10 ? 'Find an item' : '', none: `Nothing was sold ${per(c.b)}.`, cls: 'cards',
    list: c.b.items.map(([id, n, avg, was]) => ({ id, name: N.nameOf(id), n, avg, worth: N.itemWorth(c.b, id), change: was ? Math.round((avg / was - 1) * 100) : null })), cols: [
        { k: 'name', n: 'Item', show: (r) => pic(r.id, esc(r.name)) }, { k: 'n', n: 'Sold', show: (r) => num(r.n) }, { k: 'avg', n: 'Average', show: (r) => num(r.avg) },
        { k: 'change', n: 'Change', show: (r) => move(r.change) }, { k: 'worth', n: 'Worth', hide: true, show: (r) => dash(r.worth) }] })
    + (c.b.days ? `<p class="quiet">Change is in the average price, against the ${c.b.days === 1 ? 'day' : `${c.b.days} days`} before.</p>` : '');
const book = (c) => {
    const none = c.b.book.find((x) => x[4] >= 10 && !x[2]);
    return grid('book', { by: null, first: 8, none: 'No order waits at the Bazaar.', cls: 'cards', list: c.b.book.map(([id, sell, sellN, buy, buyN]) => ({ id, name: N.nameOf(id), sell, sellN, buy, buyN })), cols: [
        { k: 'name', n: 'Item', show: (r) => pic(r.id, esc(r.name)) }, { k: 'sell', n: 'Cheapest', show: (r) => dash(r.sell) }, { k: 'sellN', n: 'For sale', hide: true, show: (r) => num(r.sellN) },
        { k: 'buy', n: 'Best offer', show: (r) => dash(r.buy) }, { k: 'buyN', n: 'Wanted', hide: true, show: (r) => num(r.buyN) }] })
        + (none ? `<p class="quiet">${esc(N.nameOf(none[0]))}: ${num(none[4])} wanted, none for sale. The game may give too little of it.</p>` : '');
};
const forSale = (c) => grid('up', { by: null, first: 10, find: c.b.up.length > 12 ? 'Find a card or seller' : '', none: 'Nothing is for sale at the Auction House.', cls: 'cards', text: (r) => `${r.name} ${c.p[r.l.seller]?.name || ''}`,
    list: c.b.up.map((l) => ({ l, name: N.cardName(l.card), price: l.bid || l.price, worth: N.worthOf(l.card), bids: l.auction ? l.bids : null, ends: l.ends - c.b.now > 3650 * N.DAY ? null : l.ends })), cols: [
        { k: 'name', n: 'Card', show: (r) => pic(r.l.card.id, cardWords(r.l.card)) }, { k: 'seller', n: 'Seller', hide: true, by: (r) => c.p[r.l.seller]?.name || '', show: (r) => who(c, r.l.seller) },
        { k: 'price', n: 'Price', show: (r) => num(r.price) }, { k: 'worth', n: 'Worth', show: (r) => dash(r.worth) }, { k: 'bids', n: 'Bids', hide: true, show: (r) => dash(r.bids) },
        { k: 'ends', n: 'Ends in', show: (r) => (r.ends == null ? '–' : until(r.ends, c.b.now)) }] }) + '<p class="quiet">Newest first. No bids: it can be bought at once.</p>';
const traders = (c) => {
    const l = c.b.traders.slice(0, 8), top = Math.max(1, ...l.flatMap((t) => [t[1], t[2]]));
    if (!l.length) return empty(`Nobody sold a card ${per(c.b)}.`);
    return `${key([['Sold', A], ['Bought', B]])}<div class="rows" style="--l:96px">${l.map(([i, a, b]) => `<div class="row duo"><span>${who(c, i)}</span><div><i style="width:${(a / top) * 100}%;background:${A}"></i><i style="width:${(b / top) * 100}%;background:${B}"></i></div><b>${brief(a)}<br>${brief(b)}</b></div>`).join('')}</div><p class="quiet">Auction House, in coins. The Bazaar does not keep who traded.</p>`;
};
const lastSales = (c) => grid('sales', { by: 'at', first: 10, find: c.b.sold.length > 12 ? 'Find a card or player' : '', none: `Nothing was sold ${per(c.b)}.`, cls: 'cards', text: (r) => `${r.name} ${c.p[r.from]?.name || ''} ${c.p[r.to]?.name || ''}`,
    list: N.lastSales(c.b).map((s) => ({ ...s, name: N.cardName(s.card) })), cols: [
        { k: 'name', n: 'Card', show: (r) => pic(r.card.id, `${r.n > 1 ? `${num(r.n)} ` : ''}${cardWords(r.card)}`) }, { k: 'how', n: 'How', hide: true, show: (r) => `${r.how}${r.bids ? `, ${many(r.bids, 'bid')}` : ''}` },
        { k: 'from', n: 'From', hide: true, by: (r) => c.p[r.from]?.name || '', show: (r) => (r.from === undefined ? '–' : who(c, r.from)) }, { k: 'to', n: 'To', hide: true, by: (r) => c.p[r.to]?.name || '', show: (r) => (r.to === undefined ? '–' : who(c, r.to)) },
        { k: 'price', n: 'Coins', show: (r) => num(r.price) }, { k: 'worth', n: 'Worth', hide: true, show: (r) => dash(r.worth) }, { k: 'at', n: 'When', show: (r) => ago(r.at, c.b.now) }] });

// ---- trades between players: swaps and gifts, live or by the post box (numbers.js trades)
const NO_SWAPS = 'Run the SQL and deploy the admin function again to see this.';
/** The dearest thing of one side of a trade (numbers.js sideThings), by its worth times how many. */
const dearest = (side) => N.sideThings(side).map((x) => ({ ...x, w: (N.worthOf(x.card) || 0) * x.n })).sort((a, b) => b.w - a.w)[0] || { id: '', n: 0, card: { id: '' } };
const thing = (x) => `${x.n > 1 ? `${num(x.n)} ` : ''}${cardWords(x.card)}`;
/** One side in words: its dearest thing, "and 2 more". */
const sideWords = (side) => { const n = N.sideThings(side).length; return n ? `${thing(dearest(side))}${n > 1 ? ` and ${num(n - 1)} more` : ''}` : 'nothing'; };
/** One side in a table: the dearest thing with its picture, "+2 more" after. */
const sideCell = (side) => { const n = N.sideThings(side).length, top = dearest(side); return n ? pic(top.id, thing(top), n > 1 ? ` <small>+${num(n - 1)} more</small>` : '') : '–'; };
const tradeGlance = (c) => {
    if (!c.b.swaps) return empty(NO_SWAPS);
    const l = N.trades(c.b), gifts = l.filter((t) => t.kind === 'gift'), ends = c.b.swapEnds || {}, e = (k) => ends[k] || 0;
    const folk = new Set(l.flatMap((t) => [t.from, t.to]).filter((i) => i != null));
    const relics = N.relicMoves(c.b);
    return tiles([
        [null, 'Swaps', num(l.length - gifts.length), per(c.b)], [null, 'Gifts', num(gifts.length), `${num(gifts.filter((t) => t.heart).length)} with a heart`],
        [null, 'Things that moved', num(sum(l.map((t) => t.n))), 'cards, fish and materials'], [null, 'Worth that moved', brief(sum(l.map((t) => t.gave + t.got))), 'coins, both ways'],
        [null, 'Players who traded', num(folk.size), `of ${many(c.p.length, 'player')}`], [null, 'Not taken', num(e('declined') + e('expired') + e('cancelled')), `${num(e('declined'))} turned down, ${num(e('expired'))} too late, ${num(e('cancelled'))} taken back`],
        // (each rests a while before it can go again: js/game/giantrelics.js, the owner's pick of 2026-12-31)
        [null, 'Giant relics passed on', num(relics.traded + relics.sold), `${num(relics.traded)} traded, ${num(relics.sold)} sold; then ${T.giantRelics.tradeDays} days before they can go again`],
    ]);
};
const tradesPerDay = (c) => {
    if (!c.b.swapDays) return empty(NO_SWAPS);
    const first = c.b.swapDays[0]?.[0], h = hours(c), k = key([['Swaps', A], ['Gifts', B]]);
    if (!first) return empty('Nobody traded yet.');
    if (h) return k + plot(h, [{ name: 'Swaps', color: A, values: N.hourSeries(c.b.swapHours, 1, h) }, { name: 'Gifts', color: B, values: N.hourSeries(c.b.swapHours, 2, h) }], { fmt: num, hours: true });
    return k + plot(N.shown(c.b), [{ name: 'Swaps', color: A, values: N.series(c.b.swapDays, 1, first, c.b.today) }, { name: 'Gifts', color: B, values: N.series(c.b.swapDays, 2, first, c.b.today) }], { fmt: num });
};
const oneWayPart = (c) => {
    if (!c.b.swaps) return empty(NO_SWAPS);
    const l = N.oneWay(c.b), pair = N.oneWayPair(c.b);
    const back = (x) => (x.small > 0 ? `for ${num(x.small)} back` : x.t.kind === 'gift' ? 'a gift' : 'for nothing back');
    return (l.length ? `<div class="list">${l.slice(0, 5).map((x) => { const side = x.by === x.t.from ? x.t.give : x.t.took;
        return item(art(dearest(side).id), `${name(c, x.by)} gave ${name(c, x.to)} ${sideWords(side)}`, `Worth ${num(x.big)}, ${back(x)}`, ago(x.t.at, c.b.now)); }).join('')}</div>`
        : empty(`No trade ${per(c.b)} went one way.`))
        + (pair ? `<p class="quiet">${name(c, pair.by)} gave ${name(c, pair.to)} far more than they got back ${many(pair.n, 'time')}, ${brief(pair.worth)} coins’ worth in all. That can mean a second account feeding the first.</p>`
            : `<p class="quiet">One way: one side worth ${N.FAR} times the other or more. Gifts are in here too.</p>`);
};
const tradeFolkPart = (c) => {
    if (!c.b.swaps) return empty(NO_SWAPS);
    const l = N.tradeFolk(c.b).slice(0, 8), top = Math.max(1, ...l.flatMap((t) => [t.gave, t.got]));
    if (!l.length) return empty(`Nobody traded ${per(c.b)}.`);
    return `${key([['Gave', A], ['Got', B]])}<div class="rows" style="--l:96px">${l.map((t) => `<div class="row duo"><span>${who(c, t.i)}</span><div><i style="width:${(t.gave / top) * 100}%;background:${A}"></i><i style="width:${(t.got / top) * 100}%;background:${B}"></i></div><b>${brief(t.gave)}<br>${brief(t.got)}</b></div>`).join('')}</div><p class="quiet">Worth in coins, of swaps and gifts.</p>`;
};
const tradedThingsPart = (c) => {
    if (!c.b.swaps) return empty(NO_SWAPS);
    const l = N.tradedThings(c.b).map((r) => ({ ...r, name: N.nameOf(r.id) }));
    return grid('swapped', { by: 'n', first: 8, find: l.length > 10 ? 'Find an item' : '', none: `Nothing was traded ${per(c.b)}.`, cls: 'cards', list: l, cols: [
        { k: 'name', n: 'Item', show: (r) => pic(r.id, esc(r.name)) }, { k: 'n', n: 'Moved', show: (r) => num(r.n) }, { k: 'trades', n: 'Trades', show: (r) => num(r.trades) },
        { k: 'worth', n: 'Worth', hide: true, show: (r) => dash(r.worth) }] }) + '<p class="quiet">Worth: one of it, in coins; for cards, the average of those that moved.</p>';
};
const lastTrades = (c) => {
    if (!c.b.swaps) return empty(NO_SWAPS);
    const named = (r) => [...N.sideThings(r.give), ...N.sideThings(r.took)].map((x) => N.nameOf(x.id)).join(' ');
    return grid('trades', { by: 'at', first: 10, find: c.b.swaps.length > 12 ? 'Find a card or player' : '', none: `Nobody traded ${per(c.b)}.`, cls: 'cards trades',
        text: (r) => `${c.p[r.from]?.name || ''} ${c.p[r.to]?.name || ''} ${named(r)}`, list: N.trades(c.b), cols: [
            { k: 'from', n: 'From', by: (r) => c.p[r.from]?.name || '', show: (r) => who(c, r.from) }, { k: 'gave', n: 'Gave', left: true, show: (r) => sideCell(r.give) },
            { k: 'to', n: 'To', left: true, by: (r) => c.p[r.to]?.name || '', show: (r) => who(c, r.to) },
            { k: 'got', n: 'Got back', left: true, hide: true, show: (r) => (r.kind === 'gift' ? `<span class="gift">Gift${r.heart ? icon('heart') : ''}</span>` : sideCell(r.took)) },
            { k: 'worth', n: 'Worth', hide: true, by: (r) => r.gave + r.got, show: (r) => (r.kind === 'gift' ? num(r.gave) : `${num(r.gave)} <small>for</small> ${num(r.got)}`) },
            { k: 'at', n: 'Sent', hide: true, show: (r) => ago(r.at, c.b.now) }] })
        + '<p class="quiet">Swaps and gifts, live or by the post box, the newest first. Sent: when the offer went out. Worth: in coins, as the game counts it. A heart: the first gift of the day between the two.</p>';
};

// ---- cards and packs
const packsPart = (c) => {
    if (!c.b.live) return empty(FROM_LIVE);
    const { list, from } = N.packs(c.b), t = (k) => sum(list.map((p) => p[k])), top = Math.max(1, ...list.map((p) => p.bought + p.won));
    if (!list.length) return empty('No pack was bought, won or opened yet.');
    return `<p class="lead"><b>${num(t('bought'))}</b> bought, <b>${num(t('won'))}</b> won and <b>${num(t('opened'))}</b> opened ${per(c.b)}</p><div class="key hide"><span style="--c:${A}">Bought</span><span style="--c:${C}">Won</span></div>
    <table class="packs"><thead><tr><th>Pack</th><th class="hide"></th><th>Bought</th><th>Won</th><th>Opened</th></tr></thead><tbody>${list.map((p) => `<tr><td><span class="lab">${packPic(p.id)}${esc(p.name)}</span></td><td class="hide mix"><div>${p.bought ? `<i style="width:${(p.bought / top) * 100}%;background:${A}"></i>` : ''}${p.won ? `<i style="width:${(p.won / top) * 100}%;background:${C}"></i>` : ''}</div></td><td>${p.bought ? num(p.bought) : '–'}</td><td>${num(p.won)}</td><td>${num(p.opened)}</td></tr>`).join('')}</tbody></table>
    ${from.length ? `<p class="sub">Where the won ones come from</p><div class="cols">${rows(from.slice(0, 8), '150px', C)}</div>` : ''}`;
};
const exist = (c) => {
    const by = {};
    for (const [id, n] of c.b.held) { const r = CARDS[id]?.rarity || 'other'; by[r] = (by[r] || 0) + n; }
    const order = [...Object.keys(TIER), ...Object.keys(by).filter((r) => !TIER[r])].filter((r) => by[r]);
    const cw = sum(c.p.map((p) => p.cardWorth)), sw = sum(c.p.map((p) => p.stackWorth));
    return `<p class="lead"><b>${num(sum(Object.values(by)))}</b> in players’ bags now, worth <b>${brief(cw)}</b> coins (fish and materials: ${brief(sw)} more)</p>${rows(order.map((r) => ({ lab: `<i class="sw" style="background:${TIER[r] || '#b4b9d8'}"></i>${tierName(r)}`, v: by[r] })), '104px')}
    <p class="sub">Golden <b>${num(sum(c.b.held.map((h) => h[3])))}</b> · Rainbow <b>${num(sum(c.b.held.map((h) => h[4])))}</b></p><p class="quiet">Fish and materials are counts, not cards: they are not in here.</p>`;
};
/** Where bag worth comes from, by kind ({ kind: coins }): a bar each, the dearest first. */
const KIND_NAMES = { creature: 'Creatures', equipment: 'Equipment', blessing: 'Blessings', treasure: 'Treasures', fish: 'Fish', material: 'Materials' };
const byKind = (by) => {
    const list = Object.entries(by || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    const all = sum(list.map(([, v]) => v));
    return list.length ? rows(list.map(([k, v]) => ({ lab: `${KIND_NAMES[k] || 'Other'} <small>${v / all < 0.01 ? '&lt;1%' : pct((v / all) * 100)}</small>`, v })), '128px') : empty('Nothing in the bag.');
};
const worthFrom = (c) => {
    const by = {};
    for (const p of c.p) for (const [k, v] of Object.entries(p.worthBy || {})) by[k] = (by[k] || 0) + v;
    return c.p.some((p) => p.worthBy) ? `<p class="lead">All bags together: <b>${brief(sum(Object.values(by)))}</b> coins</p>${byKind(by)}<p class="quiet">Each card at its worth in coins as the game counts it; fish and materials at their set sums. Press a player's name for theirs.</p>`
        : empty('Deploy the admin function again to see this.');
};
const madeGone = (c) => {
    // cards, or fish and materials (counts: got and used up, counted since the new server); by the day, or the last 24 hours by the hour
    const st = c.ui.flow === 'stacks', h = hours(c), what = st ? 'fish and materials' : 'cards';
    const sw = switcher('What to show', 'flow', [['cards', 'Cards'], ['stacks', 'Fish and materials']], c.ui.flow);
    if (h) {
        const made = st ? N.hourSeries(c.b.hours, 9, h) : N.hourSeries(c.b.hourMade, 1, h), gone = N.hourSeries(c.b.hours, st ? 10 : 3, h);
        return `${sw}<p class="lead"><b>${signed(total(made) - total(gone))}</b> ${what} in the last 24 hours: ${num(total(made))} created, ${num(total(gone))} removed.</p>`
            + pair(c, { name: 'Created', values: made }, { name: 'Removed', values: gone }, h);
    }
    if (st) {
        if (!c.b.live) return sw + empty(FROM_LIVE);
        const made = N.series(c.b.daily, 9, c.b.live, c.b.today), gone = N.series(c.b.daily, 10, c.b.live, c.b.today), m = lately(c, made), g = lately(c, gone);
        return `${sw}<p class="lead"><b>${signed(Math.round(m - g))}</b> fish and materials a day: ${num(m)} created, ${num(g)} removed, on average this week.</p>`
            + pair(c, { name: 'Created', values: made }, { name: 'Removed', values: gone }, N.countedDays(c.b));
    }
    const first = c.b.made[0]?.[0];
    if (!first) return sw + empty('No card was created yet.');
    const made = N.series(c.b.made, 1, first, c.b.today), gone = N.series(c.b.daily, 3, c.b.live, c.b.today), m = lately(c, c.b.live ? N.series(c.b.made, 1, c.b.live, c.b.today) : made), g = lately(c, gone);          // (both over the same days)
    return sw + (c.b.live ? `<p class="lead"><b>${signed(Math.round(m - g))}</b> cards a day: ${num(m)} created, ${num(g)} removed, on average this week.</p>` : `<p class="lead"><b>${num(m)}</b> cards created a day, on average this week.</p>`)
        + pair(c, { name: 'Created', values: made }, { name: 'Removed', values: gone }, N.shown(c.b));
};
const mostMade = (c) => {
    const st = c.ui.flow === 'stacks', { made, gone } = N.flow(c.b, st), top = Math.max(1, ...made.map((x) => x.n), ...gone.map((x) => x.n));
    const side = (t, color, l) => `<div><p class="sub">${t}</p>${l.length ? `<div class="rows" style="--l:min(240px, 45vw)">${l.map((x) => `<div class="row card"><span class="lab">${art(x.id)}<span>${esc(N.nameOf(x.id))}${x.how ? `<small>${esc(x.how)}</small>` : ''}</span></span><div class="track"><i style="width:${(x.n / top) * 100}%;background:${color}"></i></div><b>${num(x.n)}</b></div>`).join('')}</div>` : empty(c.b.live ? 'None yet.' : FROM_LIVE)}</div>`;
    return `${switcher('What to show', 'flow', [['cards', 'Cards'], ['stacks', 'Fish and materials']], c.ui.flow)}<div class="pair">${side('Most created', A, made)}${side('Most removed', B, gone)}</div>`;
};

// ---- card power
const KINDS = [['creature', 'Creatures'], ['equipment', 'Equipment'], ['blessing', 'Blessings']];
const used = (c, kind = c.ui.kind) => N.power(c.b, { kind, mode: c.ui.mode, even: c.ui.even });
const modeWords = (c) => ({ hand: 'fights by hand', farm: 'Farm fights', forest: 'Forest fights', all: 'fights' }[c.ui.mode]);
const NOT_JUDGED = 'Farm fights are nearly always won, so they do not show which card is strong. Pick By hand or Forest for that.';
const everyCard = (c) => {
    const list = used(c).sort((a, b) => b.en - a.en || b.n - a.n), farm = c.ui.mode === 'farm', far = Math.max(1, ...list.filter((x) => !x.few).map((x) => Math.abs(x.vs)));
    const cre = c.ui.kind === 'creature';
    return switcher('Which cards', 'kind', KINDS, c.ui.kind) + grid('fights', { by: farm ? 'n' : 'sure', first: 16, find: 'Find a card', cls: 'fights', list: list.map((x) => ({ ...x, sure: x.few ? null : x.vs })), row: (r) => (r.few && !farm ? 'thin' : ''), cols: [
        { k: 'name', n: 'Card', show: (r) => pic(r.id, `<button type="button" data-card="${r.id}">${esc(r.name)}</button>`, tier(r.rarity)) }, { k: 'pick', n: 'Picked', show: (r) => pct(r.pick) },
        { k: 'use', n: 'Used by', hide: true, show: (r) => `${r.use} of ${r.own}` }, { k: 'n', n: 'Fights', hide: true, show: (r) => num(r.n) }, { k: 'won', n: 'Won', show: (r) => dash(r.won, pct) },
        ...(farm ? [] : [{ k: 'sure', n: 'Against expected', by: (r) => r.sure ?? null, show: (r) => (r.vs == null ? '–' : `<span class="vs">${split(r.vs, far)}<b>${points(Math.round(r.vs))}</b></span>`) }]),
        ...(cre ? [{ k: 'dmg', n: 'Total damage', hide: true, show: (r) => brief(r.dmg) }, { k: 'share', n: 'Share of damage', hide: true, show: (r) => dash(r.share, pct) }] : [])] })
        + `<p class="quiet"><b>Picked:</b> how many squads have it. ${farm ? NOT_JUDGED : `<b>Against expected:</b> after each fight the server works out how often the same squad would win with average cards of the same tier, level and upgrades. This is how many wins in 100 the card adds or costs, from even fights alone. Faded: under ${N.ENOUGH} even fights, too few to judge.`}${cre ? ' <b>Share of damage:</b> 33% is an equal part; healers and shields do less.' : ''}</p>`;
};
const fairPart = (c) => {
    const f = c.fair, list = fairRead(f.total), tiers = Object.keys(FAIR_TIERS), pick = c.ui.ftier;
    const busy = f.done < f.all ? `<div class="work" role="status"><span>${f.done ? `Playing the fights: ${Math.floor((f.done / f.all) * 100)}%` : 'Getting ready'}</span><div class="track"><i style="width:${(f.done / f.all) * 100}%"></i></div></div>` : '';
    const l = (pick === 'off' ? list.filter((x) => x.off) : list.filter((x) => x.rarity === pick)), off = list.filter((x) => x.off).length;
    return `<p class="lead">Every creature against its own tier, at the same level and with nothing attached. <b>50%</b> is perfectly balanced.</p>${busy}
    ${switcher('Which creatures', 'ftier', [['off', 'Off balance'], ...tiers.map((t) => [t, tierName(t)])], pick)}
    ${l.length ? grid('fair', { by: 'simple', first: 30, cls: 'fights fair', list: l, cols: [
        { k: 'name', n: 'Creature', show: (r) => pic(r.id, esc(r.name), tier(r.rarity)) }, { k: 'bar', n: '', hide: true, wide: true, show: (r) => split(r.simple - 50, 30) },
        { k: 'simple', n: 'Simple play', show: (r) => `<b>${pct(r.simple)}</b>` }, { k: 'careful', n: 'Careful play', show: (r) => dash(r.careful, pct) }, { k: 'share', n: 'Share of damage', hide: true, show: (r) => dash(r.share, pct) }] })
        : empty(busy ? 'Shown when the fights are played.' : 'No creature is off balance.')}
    <p class="quiet">${busy ? '' : `Off balance: ${off} of ${list.length} creatures win 60% or more, or 40% or less, however they are played. `}Teammates and enemies are random, and the computer plays both sides. <b>Simple play</b> is how the Farm fights; the bar shows it. <b>Careful play</b> tries every move first. Played here in your browser, which takes a minute or two, and again only when the game changes. The day and fight buttons do not change it.</p>`;
};
const worthLook = (c) => {
    const list = used(c, 'creature'), k = N.looks(list), of = c.b.live ? many(k.judged, 'creature') : '';
    const say = (x, w) => item(art(x.id), `${esc(x.name)} ${w}`, `Wins ${few(Math.abs(x.vs))} ${x.vs > 0 ? 'more' : 'fewer'} fights in 100 than expected, give or take ${few(x.off)}`, many(x.en, 'fight'));
    const l = [...k.strong.map((x) => say(x, 'may be too strong')), ...k.weak.map((x) => say(x, 'may be too weak'))];
    if (!l.length) l.push(item(icon('dmg'), c.ui.mode === 'farm' ? 'Farm fights are not judged' : k.judged ? 'No creature stands out' : 'Too few fights to judge yet', c.ui.mode === 'farm' ? 'Nearly all of them are won' : k.judged ? `Of the ${of} with ${N.ENOUGH} even fights or more` : `A creature is judged after ${N.ENOUGH} even fights. The Fair test above needs none.`));
    if (k.bag) l.push(item(art(k.bag.id), `${esc(k.bag.name)} is left in the bag`, `${k.bag.use} of the ${k.bag.own} players who own it use it`, 'Now'));
    return `<div class="list two">${l.join('')}</div>${c.b.live && k.none.length ? `<details><summary>${many(k.none.length, 'creature was', 'creatures were')} in none of these ${modeWords(c)}</summary><p class="names">${k.none.map((x) => esc(x.name)).join(', ')}</p></details>` : ''}`;
};
const usedStrong = (c) => {
    if (c.ui.mode === 'farm') return empty(NOT_JUDGED);
    const l = used(c).filter((x) => x.vs != null && x.en >= N.ENOUGH / 2);
    if (!l.length) return empty(c.b.live ? 'No card has enough even fights yet.' : FROM_LIVE);
    const mx = Math.max(5, Math.ceil(Math.max(...l.map((x) => x.pick)) / 5) * 5), my = Math.max(4, Math.ceil(Math.max(...l.map((x) => Math.abs(x.vs))) / 4) * 4), sx = mx > 20 ? 10 : mx > 10 ? 5 : 1;
    const X = (v) => (v / mx) * 100, Y = (v) => 50 + (v / my) * 50;
    // the ones farthest out get their name written, where it meets no other name
    const named = [];
    for (const x of [...l].filter((v) => !v.few).sort((a, b) => Math.abs(b.vs) / my + b.pick / mx - Math.abs(a.vs) / my - a.pick / mx)) {
        if (named.length < 8 && named.every((o) => Math.abs(Y(o.vs) - Y(x.vs)) > 6 || Math.abs(X(o.pick) - X(x.pick)) > 26)) named.push(x);
    }
    return `<p class="lead">Up: wins more than expected. Right: in more squads.</p><div class="dots" role="group" aria-label="Each card: how used and how strong">
    ${[my, my / 2, 0, -my / 2, -my].map((y) => `<div class="gl${y ? '' : ' zero'}" style="bottom:${Y(y)}%"><span>${points(y)}</span></div>`).join('')}${Array.from({ length: Math.floor(mx / sx) + 1 }, (_, i) => `<em style="left:${X(i * sx)}%">${i * sx}%</em>`).join('')}
    <q style="left:8px;top:6px">Strong, few use it</q><q style="right:8px;top:6px">Strong and popular</q><q style="left:8px;bottom:6px">Weak, few use it</q><q style="right:8px;bottom:6px">Weak but popular</q>
    ${l.map((x) => `<button type="button" class="dot${x.few ? ' few' : ''}" data-card="${x.id}" style="left:${X(x.pick)}%;bottom:${Y(x.vs)}%" aria-label="${esc(x.name)}: in ${pct(x.pick)} of squads, ${points(x.vs)} points" ${tipOf(x.name, [[A, pct(x.pick), 'of squads'], [A, points(x.vs), 'points against expected'], [A, num(x.en), 'even fights']])}></button>${named.includes(x) ? `<label class="${X(x.pick) > 60 ? 'left' : ''}" style="left:${X(x.pick)}%;bottom:${Y(x.vs)}%" aria-hidden="true">${esc(x.name)}</label>` : ''}`).join('')}</div>
    <div class="key under"><span class="dk">A card</span><span class="dk few">Under ${N.ENOUGH} even fights: too few to trust yet</span></div><p class="quiet">${KINDS.find((k) => k[0] === c.ui.kind)[1]}, as picked in the table at the top.</p>`;
};

// ---- casino and fishing
const casino = (c) => {
    const l = c.b.casino.filter((x) => x.day === c.b.today && x.bet > 0).sort((a, b) => b.net - a.net), top = Math.max(1, ...l.map((x) => Math.abs(x.net))), kept = -sum(l.map((x) => x.net));
    if (!l.length) return empty('Nobody bet today.');
    return `<p class="lead"><b>${num(Math.abs(kept))}</b> chips ${kept < 0 ? 'lost' : 'kept'} by the house, of ${num(sum(l.map((x) => x.bet)))} bet</p><div class="rows" style="--l:96px">${l.map((x) => `<div class="row"><span>${who(c, x.user)}</span>${split(x.net, top)}<b>${signed(x.net)}</b></div>`).join('')}</div><p class="quiet">Left lost chips, right won chips.</p>`;
};
const share = (x, sign = false) => `${sign && x < 0 ? '−' : ''}${few(Math.abs(x) * 100)}%`;
const perTable = (c) => {
    const l = N.tables(c.b), t = (k) => sum(l.map((x) => x[k])), top = Math.max(1, ...l.map((x) => Math.abs(x.kept))), wheel = l.find((x) => x.id === 'wheel');
    if (!t('n') && !wheel.free) return empty(`No round was played ${per(c.b)} since the tables are counted one by one.`);
    const should = ([a, b]) => (b === undefined ? share(a) : b === null ? `${share(a)} or more` : `${share(a)} to ${share(b)}`);
    return `<p class="lead"><b>${num(Math.abs(t('kept')))}</b> chips ${t('kept') < 0 ? 'lost' : 'kept'} by the house ${per(c.b)}, of ${num(t('bet'))} bet in ${many(t('n'), 'round')}</p>
    ${grid('tables', { by: 'bet', first: 12, list: l, cols: [
        { k: 'name', n: 'Table', show: (r) => esc(r.name) }, { k: 'users', n: 'Players', hide: true, show: (r) => num(r.users) }, { k: 'n', n: 'Rounds', show: (r) => num(r.n) }, { k: 'bet', n: 'Chips bet', hide: true, show: (r) => num(r.bet) },
        { k: 'kept', n: 'House kept', show: (r) => `<span class="vs">${split(r.kept, top)}<b>${signed(r.kept, brief)}</b></span>` }, { k: 'share', n: 'Share', show: (r) => (r.share == null ? '–' : share(r.share, true)) },
        { k: 'should', n: 'Meant to be', hide: true, by: (r) => r.should[0], show: (r) => should(r.should) }, { k: 'win', n: 'Biggest win', hide: true, show: (r) => (r.win ? num(r.win) : '–') }] })}
    <p class="quiet"><b>House kept:</b> chips bet less chips paid back; a minus means players are ahead there. <b>Share:</b> that, of the chips bet.<span class="hide"> <b>Meant to be:</b> what the rules keep over thousands of rounds; after a few hundred, luck still decides. “Or more”: it grows with bad play, or by flipping and guessing on.</span>${wheel.packs || wheel.free ? ` The wheel also gave ${many(wheel.packs, 'pack')}, and ${num(wheel.gift)} chips in ${many(wheel.free, 'free spin')}, which are not in the table.` : ' The wheel pays in packs too: those are not in here.'}</p>`;
};
// ---- the townsfolk: the jobs drawn for players and those done (is a request too dear, a quest too long?), and their pay
const FROM_FOLK = 'Counted from version 0.48.50 on: no townsfolk job was drawn yet.';
const folkPart = (c) => {
    const f = N.townsfolk(c.b), p100 = (v, of) => (of ? `${few((v / of) * 100)}%` : '–'), P = T.folk.people;
    if (!f.offered && !f.done) return empty(FROM_FOLK);
    const people = f.people.map((x) => ({ ...x, name: P[x.id]?.name || x.id, job: P[x.id]?.job || '', role: P[x.id]?.quests ? 'quest' : 'ask', rate: x.offered ? x.done / x.offered : 0 }));
    const tasks = f.tasks.map((x) => ({ ...x, name: T.bingo.tasks[x.id]?.name || x.id, rate: x.offered ? x.done / x.offered : 0 }));
    // (what they asked for and was given; and what was asked for but never given)
    const thing = (id, n) => ({ id, n, name: N.nameOf(id), rarity: CARDS[id]?.rarity || 'other', asked: f.asked[id]?.times || 0, each: f.asked[id]?.times ? f.asked[id].n / f.asked[id].times : 0 });
    const took = [...Object.entries(f.took).map(([id, n]) => thing(id, n)), ...Object.keys(f.asked).filter((id) => !f.took[id]).map((id) => thing(id, 0))];
    const got = Object.entries(f.pay.cards).map(([id, n]) => ({ id, n, name: N.nameOf(id), kind: FOLK_KINDS[askKind(id)] }));
    const paidPacks = Object.entries(f.pay.packs).sort((a, b) => b[1] - a[1]), swaps = folkSwaps(f);
    const packs = Object.entries(f.packs).sort((a, b) => b[1] - a[1]), gifts = N.gifts(c.b, 'folk');
    const place = N.places(c.b).find((x) => x.id === 'folk');
    const rate = { k: 'rate', n: 'Done', show: (r) => p100(r.done, r.offered) };
    return `<p class="lead"><b>${num(f.done)}</b> ${f.done === 1 ? 'job' : 'jobs'} done ${per(c.b)}, of <b>${num(f.offered)}</b> offered: <b>${p100(f.done, f.offered)}</b>${place?.players ? ` · ${few(place.players)} ${place.players === 1 ? 'player' : 'players'} a day` : ''}</p>
    <p class="quiet">Paid: ${icon('coin')} ${num(f.coins)} · ${icon('pxp')} ${num(f.xp)} XP${gifts.length ? ` · ${giftsText(gifts)}` : packs.length ? ` · ${packs.map(([id, n]) => `${packPic(id)} ${num(n)}`).join(' ')}` : ''}</p>
    <p class="sub">By person</p>${grid('folkpeople', { by: 'offered', list: people, cols: [
        { k: 'name', n: 'Person', show: (r) => `<span class="lab"><img class="ic" src="assets/folk/mark-${r.role}.png" alt=""><span>${esc(r.name)} <small>${esc(r.job)}</small></span></span>`, by: (r) => r.name },
        { k: 'offered', n: 'Offered', show: (r) => num(r.offered) }, { k: 'done', n: 'Done', show: (r) => num(r.done) }, { ...rate, n: 'Share done' }] })}
    ${tasks.length ? `<p class="sub">Quests by task</p>${grid('folktasks', { by: 'offered', list: tasks, cols: [{ k: 'name', n: 'Task', show: (r) => esc(r.name), by: (r) => r.name },
        { k: 'offered', n: 'Offered', show: (r) => num(r.offered) }, { k: 'done', n: 'Done', show: (r) => num(r.done) }, { ...rate, n: 'Share done' }] })}` : ''}
    ${swaps.length ? `<p class="sub">Requests: what was given and got, by kind</p>${grid('folkswaps', { by: null, list: swaps, cols: [{ k: 'name', n: 'Kind', show: (r) => esc(r.name) },
        { k: 'gave', n: 'Given', show: (r) => `${num(r.gave)} <small>worth ${num(r.gaveW)}</small>` }, { k: 'got', n: 'Got for it', show: (r) => `${num(r.got)} <small>worth ${num(r.gotW)}</small>` }] })}` : ''}
    ${paidPacks.length ? `<p class="quiet">And packs: ${paidPacks.map(([id, n]) => `${packPic(id)} ${num(n)} <small>${esc(T.packs[id]?.name || id)}</small>`).join(' · ')} (worth ${num(paidPacks.reduce((a, [id, n]) => a + n * (packCoins(id) || 0), 0))} at the Pack Peddler)</p>` : ''}
    ${took.length ? `<p class="sub">What they asked for and was given to them</p>${grid('folktook', { by: 'n', first: 10, cls: 'cards', list: took, cols: [{ k: 'name', n: 'Thing', show: (r) => pic(r.id, esc(r.name)) },
        { k: 'rarity', n: 'Rarity', hide: true, show: (r) => tier(r.rarity) }, { k: 'asked', n: 'Asked', show: (r) => (r.asked ? `${num(r.asked)} <small>x${few(r.each)} each</small>` : '–') }, { k: 'n', n: 'Given', show: (r) => num(r.n) }] })}` : ''}
    ${got.length ? `<p class="sub">What the requests paid for it</p>${grid('folkgot', { by: 'n', first: 10, cls: 'cards', list: got, cols: [{ k: 'name', n: 'Thing', show: (r) => pic(r.id, esc(r.name)) },
        { k: 'kind', n: 'Kind', hide: true, show: (r) => esc(r.kind) }, { k: 'n', n: 'How many', show: (r) => num(r.n) }] })}` : ''}
    <p class="quiet">Offered: the jobs each player had on the days they played (three requests and two quests at most). A low share done: a request too dear, or a quest too long. Asked: the requests drawn for a thing and how many each asked, on average (counted from version 0.48.57 on): the more a player holds of it, the likelier and the more. A request pays in the person's things the player holds least of, and packs (Townsfolk trades says how); a quest pays coins.</p>`;
};
const FOLK_KINDS = { fish: 'Fish', ore: 'Ores', material: 'Other materials' };
/** A request's swaps by kind of thing (js/game/folk.js askKind): how many were given and got, and what they were worth. */
function folkSwaps(f) {
    const by = Object.fromEntries(Object.keys(FOLK_KINDS).map((k) => [k, { k, name: FOLK_KINDS[k], gave: 0, gaveW: 0, got: 0, gotW: 0 }]));
    for (const [id, n] of Object.entries(f.took)) if (CARDS[id]) { const r = by[askKind(id)]; r.gave += n; r.gaveW += n * askWorth(id); }
    for (const [id, n] of Object.entries(f.pay.cards)) if (CARDS[id]) { const r = by[askKind(id)]; r.got += n; r.gotW += n * askWorth(id); }
    return Object.values(by).filter((r) => r.gave || r.got);
}

// ---- shaking: what fell from the trees, bushes and rocks
const FROM_SHAKE = 'Counted from version 0.47.18 on: no shake was counted yet.';
const SHAKE_TIERS = ['none', 'junk', 'uncommon', 'rare', 'epic', 'treasure'];
const tierWord = (t) => (t === 'none' ? 'Nothing' : tierName(t));
const shakePart = (c) => {
    const s = N.shaking(c.b), p100 = (v, of) => (of ? `${few((v / of) * 100)}%` : '–');
    const top = c.p.filter((p) => p.shakes > 0).sort((a, b) => b.shakes - a.shakes).slice(0, 5);
    if (!s.n) return empty(FROM_SHAKE) + (top.length ? `<p class="quiet">Shook most, in all: ${top.map((p) => `${who(c, p.i)} ${num(p.shakes)}`).join(' · ')}</p>` : '');
    const gave = s.n - (s.tiers.none || 0);
    const kinds = Object.entries(s.kinds).map(([k, t]) => ({ k, name: tierName(k), n: sum(Object.values(t)), t }));
    const items = Object.entries(s.got).map(([id, n]) => ({ id, n, name: N.nameOf(id), rarity: CARDS[id]?.rarity || 'other' }));
    return `<p class="lead"><b>${num(s.n)}</b> shakes ${per(c.b)}: <b>${p100(gave, s.n)}</b> gave something</p>
    ${rows(SHAKE_TIERS.filter((t) => s.tiers[t]).map((t) => ({ lab: `<i class="sw" style="background:${TIER[t] || '#5a5f7a'}"></i>${tierWord(t)} <small>${p100(s.tiers[t], s.n)}</small>`, v: s.tiers[t] })), '128px')}
    <p class="sub">By what was shaken</p>${grid('shakekinds', { by: 'n', list: kinds, cols: [{ k: 'name', n: 'Shaken', show: (r) => esc(r.name) }, { k: 'n', n: 'Shakes', show: (r) => num(r.n) },
        ...SHAKE_TIERS.map((t) => ({ k: t, n: tierWord(t), hide: !['none', 'rare'].includes(t), by: (r) => (r.t[t] || 0) / r.n, show: (r) => p100(r.t[t] || 0, r.n) }))] })}
    <p class="quiet">By map: ${Object.entries(s.scenes).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${esc(tierName(k))} ${num(v)}`).join(' · ')}</p>
    <p class="sub">What fell</p>${grid('shakegot', { by: 'n', first: 10, cls: 'cards', list: items, cols: [{ k: 'name', n: 'Thing', show: (r) => pic(r.id, esc(r.name)) },
        { k: 'rarity', n: 'Rarity', hide: true, show: (r) => tier(r.rarity) }, { k: 'n', n: 'How many', show: (r) => num(r.n) }] })}
    ${top.length ? `<p class="quiet">Shook most, in all: ${top.map((p) => `${who(c, p.i)} ${num(p.shakes)}`).join(' · ')}</p>` : ''}`;
};

// ---- packs: what came out of them, set against what the pack says
const PACK_TIERS = ['common', 'basic', 'uncommon', 'rare', 'superior', 'epic', 'heroic', 'junk'];
const packGive = (c) => {
    const l = N.packsGive(c.b);
    if (!l.length) return empty('Counted from version 0.47.18 on: no pack was counted yet.');
    const set = (p, r) => { const o = T.packs[p.id]?.odds || {}, all = sum(Object.values(o)); return all && o[r] != null ? (o[r] / all) * 100 : null; };
    const cell = (p, r) => { const v = p.r[r] || 0, s = set(p, r); if (!v && s == null) return '–'; return `${few(p.cards ? (v / p.cards) * 100 : 0)}%${s == null ? '' : ` <small>(${few(s)}%)</small>`}`; };
    const used = PACK_TIERS.filter((r) => l.some((p) => p.r[r]));
    const top = l.flatMap((p) => Object.entries(p.c).map(([id, n]) => ({ id, n, name: N.nameOf(id), pack: p.name, m: 0 }))).sort((a, b) => b.n - a.n);
    const ups = l.filter((p) => p.up), gold = sum(l.map((p) => p.m.gold || 0)), rainbow = sum(l.map((p) => p.m.rainbow || 0));
    return `<p class="lead"><b>${num(sum(l.map((p) => p.n)))}</b> packs opened ${per(c.b)}, <b>${num(sum(l.map((p) => p.cards)))}</b> cards out of them${gold + rainbow ? `, ${num(gold)} golden and ${num(rainbow)} rainbow` : ''}</p>
    ${grid('packgive', { by: 'n', list: l, cols: [{ k: 'name', n: 'Pack', show: (r) => `<span class="lab">${packPic(r.id)}${esc(r.name.replace(/ Pack$/, ''))}</span>` }, { k: 'n', n: 'Opened', show: (r) => num(r.n) },
        ...used.map((t) => ({ k: t, n: tierName(t), hide: !['rare', 'superior', 'epic'].includes(t), by: (r) => (r.cards ? (r.r[t] || 0) / r.cards : 0), show: (r) => cell(r, t) })),
        { k: 'gold', n: 'Golden · rainbow', hide: true, by: (r) => (r.m.gold || 0) + (r.m.rainbow || 0), show: (r) => (r.m.gold || r.m.rainbow ? `${num(r.m.gold || 0)} · ${num(r.m.rainbow || 0)}` : '–') }] })}
    <p class="quiet">Each rarity's share of the cards out of a pack, and in brackets what the pack says. Junk counts the extra cards and materials.${ups.length ? ` Turned into the pack above as they opened: ${ups.map((p) => `${esc(p.name)} ${num(p.up)}`).join(' · ')}.` : ''}</p>
    <p class="sub">The cards that came out most</p>${grid('packtop', { by: 'n', first: 10, cls: 'cards', list: top, cols: [{ k: 'name', n: 'Card', show: (r) => pic(r.id, esc(r.name)) },
        { k: 'pack', n: 'Pack', hide: true, show: (r) => esc(r.pack) }, { k: 'n', n: 'How many', show: (r) => num(r.n) }] })}`;
};

const treasures = (c) => (c.b.finds.length ? grid('finds', { by: 'at', first: 6, cls: 'cards', list: c.b.finds.map(([i, id, n, at]) => ({ i, id, n, at, name: N.nameOf(id) })), cols: [
    { k: 'name', n: 'Treasure', show: (r) => pic(r.id, `${esc(r.name)} <small>#${r.n}</small>`) }, { k: 'who', n: 'Found by', by: (r) => c.p[r.i]?.name || '', show: (r) => who(c, r.i) }, { k: 'at', n: 'When', show: (r) => ago(r.at, c.b.now) }] }) : empty('No treasure was found yet.'));

// ---- the server
const DID = { none: 'opening the game', tick: 'time passing', finishBattle: 'ending a fight', openPack: 'opening packs', marketGot: 'the Market’s post', other: 'something else' };
const speed = (c) => {
    if (!c.b.live) return empty(FROM_LIVE);
    const t = c.b.todaySums, row = c.b.daily.find((d) => d[0] === c.b.today) || [], half = N.usualMs(t), slow = N.slowest(t), errs = c.b.daily.filter((d) => d[6] > 0).at(-1);
    return tiles([
        [null, 'Usual move', half == null ? '–' : msecs(half), 'or faster, half of them'], [null, 'Slowest today', slow ? msecs(slow[1]) : '–', slow ? esc(DID[slow[0]] || N.words(slow[0])) : 'nothing yet'],
        [null, 'Moves today', num(t['move.n'] || 0), `${num(t['move.slow'] || 0)} took over 2,000 ms`], [null, 'Errors today', num(row[6] || 0), errs ? (errs[0] === c.b.today ? 'the logs in Supabase say why' : `the last on ${shortDay(errs[0])}`) : 'none so far'],
    ]) + (hours(c) ? `<p class="sub">Moves over 2,000 ms, by the hour</p>${plot(hours(c), [{ name: 'slow moves', short: 'Slow moves', color: A, values: N.hourSeries(c.b.hours, 5, hours(c)) }], { fmt: num, hours: true })}`
        : `<p class="sub">Moves over 2,000 ms, by the day</p>${plot(N.countedDays(c.b), [{ name: 'slow moves', short: 'Slow moves', color: A, values: N.series(c.b.daily, 5, c.b.live, c.b.today) }], { fmt: num })}`);
};

// ---- since the game began
const start = (c) => [...c.p.map((p) => p.joined && N.dayOf(p.joined)), c.b.made[0]?.[0]].filter(Boolean).sort()[0] || c.b.today;
const began = (c) => {
    const { b, p } = c, most = (k) => { const x = best(p, (q) => q[k]); return x ? `most by ${esc(x.name)}, ${num(x[k])}` : 'none yet'; }, t = (k) => num(sum(p.map((x) => x[k])));
    const made = sum(b.made.map((m) => m[1])), held = sum(b.held.map((h) => h[1])), gone = sum(b.daily.map((d) => d[3])), inn = sum(b.daily.map((d) => d[1])), out = sum(b.daily.map((d) => d[2])), bet = sum(b.casino.map((x) => x.allBet)), kept = -sum(b.casino.map((x) => x.allNet));
    const since = b.live ? `since ${shortDay(b.live)}` : 'not counted yet', first = start(c);
    return `<p class="lead"><b>${num(N.daysBetween(first, b.today).length)}</b> days, since ${longDay(first)}</p>${tiles([
        ['people', 'Players', num(p.length), 'have joined', 'players'], ['dmg', 'Fights', t('fights'), most('fights')], ['pack', 'Packs opened', t('packs'), most('packs')], ['fish', 'Fish caught', t('caught'), most('caught')],
        ['star', 'Cards created', num(made), `${num(held)} in bags now`], ['splat', 'Cards removed', num(gone), since], ['coin', 'Coins earned', brief(inn), b.live ? `${brief(out)} spent, ${since}` : since], ['cup', 'Coins traded', brief(sum(b.traded.map((x) => x[1] + x[2]))), 'at the Market'],
        ['chip', 'Chips bet', brief(bet), `${brief(Math.abs(kept))} ${kept < 0 ? 'lost' : 'kept'} by the house`], ['compass-arrow', 'Expeditions', t('trips'), most('trips')], ['anvil', 'Crafted', t('crafts'), most('crafts')], ['crown', 'Treasures', t('treasures'), most('treasures')],
    ], 'life')}`;
};
const records = (c) => {
    const { b, p } = c, l = [], heavy = best(p, (x) => x.heavy?.[1] || 0), win = b.casino.reduce((a, x) => (x.win > (a?.win || 0) ? x : a), null), busy = best(b.played, (d) => d[1]), rich = best(b.daily, (d) => d[1]);
    if (b.topSale) l.push(item(icon('cup'), `Biggest sale: ${num(b.topSale.price)} coins`, `${cardWords(b.topSale.card)}, ${name(c, b.topSale.seller)} to ${name(c, b.topSale.buyer)}`, day(c, N.dayOf(b.topSale.at))));
    if (win) l.push(item(icon('chip'), `Biggest casino win: ${num(win.win)} chips`, `${name(c, win.user)}${GAME[win.game] ? `, at ${GAME[win.game]}` : ''}`));
    if (heavy?.heavy) l.push(item(icon('fish'), `Heaviest fish: ${kgText(heavy.heavy[1])}`, `${esc(heavy.name)}, ${esc(N.nameOf(heavy.heavy[0]))}`));
    if (b.mostPacks) l.push(item(icon('pack'), `Most packs in a day: ${num(b.mostPacks[2])}`, name(c, b.mostPacks[1]), day(c, b.mostPacks[0])));
    if (busy) l.push(item(icon('people'), `Busiest day: ${many(busy[1], 'player')}`, `Of ${num(p.length)} who have joined`, day(c, busy[0])));
    if (rich) l.push(item(icon('coin'), `Most coins earned in a day: ${num(rich[1])}`, 'By everyone together', day(c, rich[0])));
    return (l.length ? `<div class="list">${l.join('')}</div>` : empty('None yet.')) + (b.live ? `<p class="quiet">Packs, players and coins in a day are counted since ${shortDay(b.live)}.</p>` : '');
};
const joined = (c) => {
    const from = start(c), days = N.daysBetween(from, c.b.today), n = {};
    for (const p of c.p) if (p.joined) n[N.dayOf(p.joined)] = (n[N.dayOf(p.joined)] || 0) + 1;
    let all = 0;
    return plot(days, [{ name: 'players', short: 'Players', color: A, last: true, values: Object.fromEntries(days.map((d) => [d, all += n[d] || 0])) }], { fmt: num });
};

// ---- the owner's rules for Claude (rules.md, copied into admin/rules.js by tools/admin-rules.mjs)
const ruleText = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>');
const rulesPart = () => `<ol class="rules">${RULES.map((r) => `<li class="rule${r.removed ? ' gone' : ''}"><span class="rn">${r.n}</span><div><b>${ruleText(r.text)}</b><p>${[`Given ${longDay(r.given)}`, ...r.changed.map((d) => `changed ${longDay(d)}`), ...(r.removed ? [`removed ${longDay(r.removed)}`] : [])].join(', ')}</p></div></li>`).join('')}</ol>
    <p class="quiet">Claude follows every one. A rule keeps its number for good: one taken back stays, marked as removed. When two rules clash, or something you ask clashes with a rule, Claude tells you.</p>`;

/** The headings: [id, picture, name, what it is for, its parts, whether the day buttons change it]. A part's fifth: its number (see the top of this file). */
export const CATS = [
    ['overview', 'star', 'Overview', 'What to look at first.', [['Right now', 12, rightNow, 0, 1], ['Looks unusual', 12, unusual, 0, 2]]],
    ['players', 'people', 'Players', 'Who plays, and how far they are, and what they do together.', [['Players per day', 12, playersDay, 1, 3], ['What people play', 12, whatPlayed, 1, 4], ['Players together', 12, together, 0, 72],
        ['Where players get stuck', 12, stuck, 1, 5], ['Every player', 12, everyPlayer, 0, 6]], 1],
    ['coins', 'coin', 'Coins', 'Whether the game gives out too many or too few.', [['Coins earned and spent', 12, coins, 1, 7]], 1],
    ['market', 'cup', 'Market', 'What players sell to each other, and for how much.', [['Market at a glance', 12, glance, 0, 8], ['Coins traded per day', 7, perDay, 0, 9], ['Prices far from worth', 5, farFrom, 0, 10], ['Most traded', 7, mostTraded, 0, 11], ['Bazaar: what waits', 5, book, 0, 12], ['For sale now', 7, forSale, 0, 13], ['Who trades', 5, traders, 0, 14], ['Last sales', 12, lastSales, 0, 15]], 1],
    ['trades', 'trade', 'Trades', 'What players give each other: swaps and gifts, live or by the post box.', [['Trades at a glance', 12, tradeGlance, 0, 41], ['Trades per day', 7, tradesPerDay, 0, 42],
        ['One-way trades', 5, oneWayPart, 0, 43], ['Who gives, who gets', 5, tradeFolkPart, 0, 44], ['Most swapped and given', 7, tradedThingsPart, 0, 45], ['Last trades', 12, lastTrades, 0, 46]], 1],
    ['cards', 'pack', 'Cards and packs', 'What is opened, and what is out there.', [['Packs bought, won, opened', 12, packsPart, 1, 16], ['What packs give', 12, packGive, 1, 17], ['Cards that exist', 12, exist, 0, 18], ['Where bag worth comes from', 12, worthFrom, 0, 19], ['Created and removed', 12, madeGone, 'Removed cards', 20], ['Most created, most removed', 12, mostMade, 'Removed cards, fish and materials', 21]], 1],
    ['all', 'kind-creature', 'All cards', 'Every card of the game, and everything about it; the clothes too, and where each comes from.', [['Every card there is', 12, gallery, 0, 31]]],
    ['drops', 'luck', 'Drop chances', 'What everything gives, and how often, worked out from the game itself.', [['Drop chances', 12, dropsPart, 0, 35]]],
    ['power', 'dmg', 'Card power', 'Which cards win, and which are left unused.', [['Every card in fights', 12, everyCard, 1, 22], ['Fair test', 12, fairPart, 0, 23], ['Cards worth a look', 12, worthLook, 1, 24], ['How used and how strong', 12, usedStrong, 1, 25]], 1],
    ['games', 'chip', 'Casino, fishing, shaking', 'Chips won and lost, the rarest finds, and what falls from what is shaken.', [['Casino today', 6, casino, 0, 26], ['Treasures found', 6, treasures, 0, 27], ['Shaking', 12, shakePart, 1, 28], ['Every casino table', 12, perTable, 1, 30]], 1],
    ...FEATURE_CATS([['Townsfolk', 12, folkPart, 1, 56], ['Townsfolk trades', 12, folkTradesPart, 0, 70]]),
    ['mountains', 'spade', 'Mountains', 'How far the mine is dug each day (is it the right size?), who mines, and every trade there: orders, the cart, recipes.', MOUNTAIN_PARTS],
    ['polls', 'bottle', 'Polls', 'Ask the players something. It waits in their mailboxes.', [['New poll', 5, pollForm, 0, 32], ['Polls sent', 7, pollList, 0, 33]]],
    ['loading', 'moon', 'Loading screens', 'Every loading screen of the game, moving as in the game, and when each one shows.', [['Loading screens', 12, loadingPart, 0, 71]]],
    ['switches', 'gear', 'Switches', 'The next update shown to the players; shut a part of the game for a while, and open it again.', [['Next update', 12, updatePart, 0, 69], ['Switches', 12, switchList, 0, 36], ['Town buildings', 12, townList, 0, 37]]],
    ['messages', 'feedback', 'Messages', 'What the players write with the button under the bell. Your answer goes to their mailbox.', [['Messages', 12, msgList, 0, 34]]],
    ['server', 'bell', 'Server', 'Whether the game answers fast.', [['Server speed', 12, speed, 1, 54]], 1],
    ['rules', 'rules', 'Rules', 'The rules you gave Claude, each with the day you gave it.', [['Rules for Claude', 12, rulesPart, 0, 55]]],
    ['lifetime', 'crown', 'Lifetime', 'Everything since the game began.', [['Since the game began', 12, began, 0, 38], ['Records', 7, records, 0, 39], ['Players who joined', 5, joined, 0, 40]]],
];
/** The categories over the headings: [id, picture, name, its headings' ids]. The address keeps the heading (#power), so an old link opens its category too;
 *  a category's own id (#economy) opens its first heading. Each heading is in one category. */
export const GROUPS = [
    ['overview', 'star', 'Overview', ['overview', 'lifetime']],
    ['players', 'people', 'Players', ['players']],
    ['cards', 'pack', 'Cards', ['all', 'cards', 'power', 'drops']],
    ['economy', 'coin', 'Economy', ['coins', 'market', 'trades', 'games', 'mountains']],
    ['places', 'compass-arrow', 'Places', ['fights', 'water', 'shops', 'town', 'extras']],          // (each feature its part: rule 15)
    ['messages', 'feedback', 'Messages', ['messages', 'polls']],
    ['settings', 'gear', 'Settings', ['switches', 'loading', 'server', 'rules']],
];

/** What the box says about one player. */
export function playerBox(c, i) {
    const p = c.p[i], bets = c.b.casino.find((x) => x.user === i), t = c.b.traders.find((x) => x[0] === i), sw = c.b.swaps && N.tradeFolk(c.b).find((x) => x.i === i);
    const dear = p.dearest.map(([id, m, coins]) => `${m ? `${m === 'gold' ? 'Golden' : 'Rainbow'} ` : ''}${esc(N.nameOf(id))} (${brief(coins)})`).join(', ');
    const bag = p.worthBy ? `<p class="sub">Bag worth <b>${brief(p.worth)}</b> coins, where it comes from</p>${byKind(p.worthBy)}${dear ? `<p class="quiet">Dearest cards: ${dear}</p>` : ''}` : '';
    return `<h3>${esc(p.name)}</h3><p>Last seen: ${ago(p.seen, c.b.now).toLowerCase()}${p.joined ? ` · joined ${longDay(N.dayOf(p.joined))}` : ''}</p><dl>${[['Level', num(p.level)], ['Cave stage beaten', num(p.stage)], ['Coins', num(p.coins)], ['Cards', num(p.cards)], ['Packs opened', num(p.packs)], ['Fights', num(p.fights)], ['Expeditions', num(p.trips)], ['Crafted', num(p.crafts)],
        ['Fishing level', num(p.fishing)], ['Fish caught', num(p.caught)], ...(p.heavy ? [['Heaviest fish', `${kgText(p.heavy[1])} ${esc(N.nameOf(p.heavy[0]))}`]] : []), ['Treasures', num(p.treasures)], ['Mining level', num(p.mining)], ['Rocks broken in the mine', num(p.mined)], [`Sold at the Auction House, ${per(c.b)}`, num(t?.[1] || 0)], [`Bought there, ${per(c.b)}`, num(t?.[2] || 0)],
        ...(c.b.swaps ? [[`Trades, ${per(c.b)}`, sw ? `${num(sw.n)}: gave ${brief(sw.gave)}, got ${brief(sw.got)} in worth` : 'none']] : []),
        ['Casino, in all', bets ? `${signed(bets.allNet)} chips` : 'never played'], ['Squad now', p.squad.length ? [...new Set(p.squad)].map((id) => esc(N.nameOf(id))).join(', ') : 'empty']].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>${bag}<p class="quiet">This page only shows things. It cannot change a player’s game.</p><button type="button" class="btn" data-shut>Close</button>`;
}
/** What the box says about one card. */
export function cardBox(c, id) {
    const kind = CARDS[id].kind, x = used(c, kind).find((y) => y.id === id), farm = c.ui.mode === 'farm';
    const each = Object.entries(N.MODES).map(([m, n]) => { const y = N.power(c.b, { kind, mode: m, even: false }).find((z) => z.id === id); return [`Won, ${n.toLowerCase()} (all fights)`, y.n ? `${pct(y.won)} of ${num(y.n)}` : 'no fights']; });
    const f = fairRead(c.fair.total).find((y) => y.id === id);
    return `<div class="boxhead">${art(id)}<div><h3>${esc(x.name)}</h3><p>${tierName(x.rarity)} · ${c.ui.even && !farm ? 'even ' : ''}${modeWords(c)}, ${per(c.b)}</p></div></div><dl>${[['In how many squads', pct(x.pick)], ['Used by', `${x.use} of the ${x.own} who own it`],
        ...(farm ? [] : [['Against expected', x.vs == null ? 'no even fights' : `${points(x.vs)} points, give or take ${few(x.off)}`]]), ...(x.each != null && kind === 'creature' ? [['Total damage', num(x.dmg)], ['Damage a fight', num(x.each)], ['Share of its squad’s damage', dash(x.share, pct)], ['Damage taken a fight', num(x.taken)], ['Healed or shielded a fight', num(x.heal)], ['Survives to the end', pct(x.alive)]] : []),
        ...each, ...(f ? [['Fair test, simple and careful', `${pct(f.simple)} and ${dash(f.careful, pct)}`]] : [])].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><button type="button" class="btn" data-shut>Close</button>`;
}
