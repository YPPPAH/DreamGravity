// What the owner's stats page works out from the server's answer (server/admin.js): no page in here, so that the
// tests can run it. Days are UTC, as the game's own day is.
import { CARDS } from '../js/data/cards.js';
import { T } from '../js/data/tuning.js';
import { coinsOf, isStack } from '../js/game/cards.js';
import { playerLevelInfo } from '../js/game/player.js';
import { masteryLevel } from '../js/game/fishing.js';
import { miningInfo } from '../js/game/mine.js';
import { stageInfo } from '../js/game/stages.js';
import { returnOf } from '../js/game/casino.js';
import { isGiantRelic } from '../js/game/giantrelics.js';

export const DAY = 86400000;
export const sum = (list) => list.reduce((a, b) => a + b, 0);
export const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
export const addDays = (day, n) => dayOf(Date.parse(day) + n * DAY);
/** The days from `from` to `to`, both with them. */
export function daysBetween(from, to) {
    const out = [];
    for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
    return out;
}

/** The days a chart shows: the last body.days, or all since `first` (the game's first day). */
export function shown(body) {
    const first = [body.made[0]?.[0], body.live, ...body.players.map((p) => p.created && dayOf(p.created))].filter(Boolean).sort()[0] || body.today;
    const from = body.days ? addDays(body.today, 1 - body.days) : first;
    return daysBetween(from < first ? first : from, body.today);
}
/** Those of them something was counted on (counting began on body.live). */
export const countedDays = (body) => (body.live ? shown(body).filter((d) => d >= body.live) : []);
export const counted = (body) => countedDays(body).length;

/** One line of a chart: { day: value } for every day since `from`, 0 where nothing was counted. */
export function series(rows, at, from, to) {
    if (!from) return {};
    const out = Object.fromEntries(daysBetween(from, to).map((d) => [d, 0]));
    for (const r of rows) if (r[0] in out) out[r[0]] = r[at] ?? 0;          // (a column the database does not give yet: 0)
    return out;
}
// ---- the last 24 hours, by the hour
export const HOUR = 3600000;
/** Is the page showing the last day alone (the span 1)? Then its charts go by the hour. */
export const byHour = (body) => body.days === 1;
/** The last 24 hours, the one going on now the last: each its start, in ms. */
export function lastHours(body) {
    const now = Math.floor(body.now / HOUR) * HOUR;
    return Array.from({ length: 24 }, (_, i) => now - (23 - i) * HOUR);
}
/** One line of an hourly chart: { hour: value }, 0 where nothing was counted. */
export function hourSeries(rows, at, hours) {
    const out = Object.fromEntries(hours.map((x) => [x, 0]));
    for (const r of rows || []) if (r[0] in out) out[r[0]] = r[at];
    return out;
}
/** The average of the seven days up to each day. Today is not over: it shows the seven before it. */
export function weekly(values, today) {
    const days = Object.keys(values).sort();
    const full = days.filter((d) => d < today);
    return Object.fromEntries(days.map((d) => {
        const from = addDays(d, d === today ? -7 : -6);
        const list = full.filter((x) => x >= from && x <= d);
        return [d, list.length ? sum(list.map((x) => values[x])) / list.length : values[d]];
    }));
}

// ---- cards
export const designOf = (uid) => (uid ? uid.split('#')[0].split('__')[0] : null);
export const nameOf = (id) => CARDS[id]?.name || String(id);
export const cardName = (card) => `${card.m === 'gold' ? 'Golden ' : card.m === 'rainbow' ? 'Rainbow ' : ''}${nameOf(card.id)}`;
/** What a card is worth in coins by the game's own count, or null for one the game does not know. */
export function worthOf(card) { try { return coinsOf({ q: {}, xp: 0, ...card }); } catch { return null; } }

// ---- players
export function people(body) {
    return body.players.map((p, i) => ({
        i, name: p.name, me: p.me, level: playerLevelInfo(p.xp || 0).level, stage: p.cleared || 0, coins: p.coins || 0,
        fishing: masteryLevel((p.fish || 0) * (p.v != null && p.v < 26 ? 4 : 1)),          // (a save from before v26 holds a quarter of the XP: js/game/save.js)
        mining: miningInfo(p.mine || 0).level, mined: p.mineCells || 0, cards: p.cards || 0, packs: p.counters?.pack || 0, worth: (p.worth || 0) + (p.stackWorth || 0), cardWorth: p.worth || 0, stackWorth: p.stackWorth || 0, worthBy: p.worthBy || null, dearest: p.dearest || [],
        fights: (p.counters?.battle || 0) + (p.counters?.farm || 0) + (p.counters?.forest || 0),
        trips: p.counters?.expedition || 0, crafts: p.counters?.craft || 0, shakes: p.counters?.shake || 0,
        caught: sum(Object.entries(p.index || {}).filter(([id]) => CARDS[id]?.kind === 'fish').map(([, n]) => n || 0)),
        treasures: sum(Object.entries(p.index || {}).filter(([id]) => CARDS[id]?.rarity === 'treasure').map(([, n]) => n || 0)),      // (not the Swift Boots: Epic)
        today: p.today?.d === body.today ? p.today : null, heavy: p.heavy,
        joined: p.created || null, seen: p.seen || 0, squad: (p.squad || []).flatMap((s) => [s?.c, s?.e, s?.b]).map(designOf).filter(Boolean),
    }));
}
export const ONLINE_MS = 5 * 60000;          // (an open page is heard from once a minute)

export const STUCK_DAYS = 7;
const GONE_DAYS = 21;                        // not seen for longer than this: they left, they are not stuck
/** Who has not beaten a new stage for a week, longest first: { i, name, stage, days, more (it may be longer), tries }. */
export function stuck(body) {
    const at = {};
    for (const [i, stage, tries, won] of body.stages) (at[i] ||= {})[stage] = { tries, won };
    return people(body).filter((p) => p.seen > body.now - GONE_DAYS * DAY).map((p) => {
        const won = at[p.i]?.[p.stage]?.won;
        const since = won ?? Math.max(body.live ? Date.parse(body.live) : body.now, p.joined || 0);
        return { i: p.i, name: p.name, stage: p.stage + 1, days: Math.floor((body.now - since) / DAY), more: won == null, tries: at[p.i]?.[p.stage + 1]?.tries || 0 };
    }).filter((p) => p.days >= STUCK_DAYS).sort((a, b) => b.days - a.days || b.tries - a.tries);
}
/** The stages that took the most fights to beat the first time: { stage, boss, tries (on average), lost (players who did not win at once) }. */
export function hardest(body, n = 6) {
    const by = {};
    for (const [, stage, tries, won] of body.stages) (by[stage] ||= []).push({ tries, won });
    return Object.entries(by).map(([stage, l]) => {
        const beat = l.filter((x) => x.won != null);
        return { stage: Number(stage), boss: stageInfo(Number(stage)).boss, tries: beat.length ? sum(beat.map((x) => x.tries)) / beat.length : null,
            lost: l.filter((x) => x.tries > 1 || x.won == null).length };
    }).filter((s) => s.tries > 2).sort((a, b) => b.tries - a.tries).slice(0, n);
}

// ---- shaking and packs: what fell and what came out (server/record.js shake. and pk.), in the days shown
/** { n, scenes: { scene: shakes }, kinds: { kind: { tier: n } }, tiers: { tier: n }, got: { card: n } } (tier `none`: nothing fell). */
export function shaking(body) {
    const scenes = {}, kinds = {}, tiers = {}, got = {};
    for (const [k, v] of Object.entries(body.sums)) {
        let m;
        if ((m = /^shake\.n\.([a-z_]+)\.([a-z_]+)$/.exec(k))) scenes[m[1]] = (scenes[m[1]] || 0) + v;
        else if ((m = /^shake\.tier\.([a-z_]+)\.([a-z_]+)$/.exec(k))) { (kinds[m[1]] ||= {})[m[2]] = v; tiers[m[2]] = (tiers[m[2]] || 0) + v; }
        else if (k.startsWith('shake.got.')) got[k.slice(10)] = v;
    }
    return { n: sum(Object.values(scenes)), scenes, kinds, tiers, got };
}
// ---- each feature's own counts (server/record.js features(): rule 15, every feature tracked)
/** The day totals under a key's beginning, by the rest of the key: keyed('fish.cast.') -> { lake: n, river: n }. */
export function keyed(body, start) {
    const out = {};
    for (const [k, v] of Object.entries(body.sums)) if (k.startsWith(start) && k.length > start.length) out[k.slice(start.length)] = (out[k.slice(start.length)] || 0) + v;
    return out;
}
/** One day total, or 0. */
export const one = (body, key) => body.sums[key] || 0;
/** Tries and successes kept as `<start><x>.try` / `<start><x>.ok` (or .n / .won): [{ x, n, ok }], by x. */
export function tries(body, start, tryWord = 'try', okWord = 'ok') {
    const by = {};
    for (const [k, v] of Object.entries(keyed(body, start))) {
        const i = k.lastIndexOf('.'), x = k.slice(0, i), what = k.slice(i + 1);
        const row = (by[x] ||= { x, n: 0, ok: 0 });
        if (what === tryWord) row.n += v;
        else if (what === okWord) row.ok += v;
    }
    return Object.values(by);
}

/** The gifts jobs paid (server/record.js gift.<src>.: 'folk' the townsfolk's, 'order' the order board's): [{ kind: 'pack'
 *  | 'card' | 'dust', id, n }], the most first. */
export function gifts(body, src) {
    const out = [];
    for (const [k, v] of Object.entries(keyed(body, `gift.${src}.`))) {
        if (k === 'dust') out.push({ kind: 'dust', id: 'dust', n: v });
        else if (k.startsWith('p.')) out.push({ kind: 'pack', id: k.slice(2), n: v });
        else if (k.startsWith('c.')) out.push({ kind: 'card', id: k.slice(2), n: v });
    }
    return out.sort((a, b) => b.n - a.n);
}

// ---- the townsfolk (server/record.js folk.): the jobs drawn for players and those done, and what they paid
/** { offered, done, xp, coins, people: [{ id, offered, done }], tasks: [{ id, offered, done }], packs: { pack: n }, took: { id: n },
 *  asked: { id: { times, n } } (the requests drawn), pay: { cards: { id: n }, packs: { pack: n } } (what the requests done paid) }. */
export function townsfolk(body) {
    const people = {}, tasks = {}, packs = {}, took = {}, asked = {}, pay = { cards: {}, packs: {} };
    let xp = 0, coins = 0;
    for (const [k, v] of Object.entries(body.sums)) {
        let m;
        if ((m = /^folk\.(offer|done)\.([a-z_]+)$/.exec(k))) (people[m[2]] ||= { id: m[2], offered: 0, done: 0 })[m[1] === 'offer' ? 'offered' : 'done'] += v;
        else if ((m = /^folk\.task\.(offer|done)\.([a-z_]+)$/.exec(k))) (tasks[m[2]] ||= { id: m[2], offered: 0, done: 0 })[m[1] === 'offer' ? 'offered' : 'done'] += v;
        else if (k === 'folk.xp') xp += v;
        else if (k === 'coin+.folkGive' || k === 'coin+.folkClaim') coins += v;
        else if ((m = /^pack\+\.([a-z_]+)\.folk(Give|Claim)$/.exec(k))) packs[m[1]] = (packs[m[1]] || 0) + v;
        else if ((m = /^out\.folkGive\.(.+)$/.exec(k))) took[m[1]] = (took[m[1]] || 0) + v;
        else if ((m = /^folk\.asked(n?)\.(.+)$/.exec(k))) (asked[m[2]] ||= { times: 0, n: 0 })[m[1] ? 'n' : 'times'] += v;
        else if ((m = /^folk\.pay\.([cp])\.(.+)$/.exec(k))) { const of = pay[m[1] === 'c' ? 'cards' : 'packs']; of[m[2]] = (of[m[2]] || 0) + v; }
    }
    const list = Object.values(people);
    return { offered: sum(list.map((p) => p.offered)), done: sum(list.map((p) => p.done)), xp, coins, people: list, tasks: Object.values(tasks), packs, took, asked, pay };
}
/** Each pack opened: [{ id, name, n, cards, r: { rarity: n }, m: { gold, rainbow }, up (turned into the one above), bonus, packs, c: { card: n } }], the most opened first. */
export function packsGive(body) {
    const by = {};
    const of = (id) => (by[id] ||= { id, name: T.packs[id]?.name || id, n: 0, cards: 0, r: {}, m: {}, up: 0, bonus: 0, packs: 0, c: {} });
    for (const [k, v] of Object.entries(body.sums)) {
        const [pk, what, id, x] = k.split('.');
        if (pk !== 'pk' || !id) continue;
        const p = of(id);
        if (what === 'n') p.n += v;
        else if (what === 'r') { p.r[x] = (p.r[x] || 0) + v; p.cards += v; }
        else if (what === 'm') p.m[x] = (p.m[x] || 0) + v;
        else if (what === 'up') p.up += v;
        else if (what === 'b') p.bonus += v;
        else if (what === 'p') p.packs += v;
        else if (what === 'c') p.c[x] = (p.c[x] || 0) + v;
    }
    return Object.values(by).filter((p) => p.n || p.up || p.packs).sort((a, b) => b.n - a.n);
}

// ---- what people play: the places server/record.js counts (PLACE), with their names and pictures here
export const PLACES = { cave: ['dmg', 'Cave'], water: ['fish', 'Lake and River'], shop: ['pack', 'Shop'], market: ['cup', 'Market'], expeditions: ['compass-arrow', 'Expeditions'],
    forest: ['splat', 'Forest'], casino: ['chip', 'Casino'], forge: ['anvil', 'Forge'], night: ['star', 'Night market'], merchant: ['bell', 'Merchants'], folk: ['people', 'Townsfolk'], giant: ['fury', 'Giant'], deep: ['mark-fight', 'The Deep'],
    museum: ['type-relic', 'Museum'], magic: ['type-magic', 'Magic tower'], smith: ['type-metal', 'Blacksmith and Jeweler'], pets: ['heart', 'Pets'], clothes: ['kind-equipment', 'Clothes'], forage: ['basket', 'Shaking and gifts'], mine: ['spade', 'Mine and Mountains'] };
/** Each place on an average day: { id, pic, name, players, times, users, change (% more or fewer players than the same days before; null when those were not all counted) }. */
export function places(body) {
    const n = counted(body);
    if (!n) return [];
    const before = body.days > 0 && body.live <= addDays(body.today, 1 - 2 * body.days);
    return Object.entries(PLACES).map(([id, [pic, name]]) => {
        const [, days = 0, users = 0, times = 0, prev = 0] = body.did.find((d) => d[0] === id) || [];
        return { id, pic, name, players: days / n, times: times / n, users, change: before && prev ? Math.round((days / prev - 1) * 100) : null };
    }).sort((a, b) => b.players - a.players || b.times - a.times);
}

// ---- what may be a cheat or a bug
const ODD = { packs: 60, coins: 30000, refused: 25, times: 4 };          // (worth a look from so many on, and that many times the player's usual)
/** Sales at a price far from the card's worth: { l, worth, times (how many times too much or too little) }, the farthest first. */
export const FAR = 5;
export function farPrices(body) {
    return body.sold.map((l) => ({ l, worth: worthOf(l.card) })).filter((x) => x.worth > 0 && x.l.price > 0)
        .map((x) => ({ ...x, times: Math.max(x.l.price / x.worth, x.worth / x.l.price) })).filter((x) => x.times >= FAR).sort((a, b) => b.times - a.times || b.l.at - a.l.at);
}
/** The last week's: [{ kind: packs | coins | refused | price | trade | errors, who, n, usual, day, l (a sale), x (a one-way trade: oneWay) }]. */
export function unusual(body) {
    const out = [];
    const name = { opened: 'packs', 'max.coins': 'coins', refused: 'refused' };
    for (const [k, day, who, n, usual] of body.odd) {
        const kind = name[k];
        if (n >= ODD[kind] && (usual == null || n >= ODD.times * usual)) out.push({ kind, who, n, usual, day });
    }
    for (const x of farPrices(body).filter((f) => f.l.at > body.now - 7 * DAY && Math.max(f.l.price, f.worth) >= 1000).slice(0, 3)) out.push({ kind: 'price', who: x.l.seller, n: x.l.price, usual: x.worth, day: dayOf(x.l.at), l: x.l });
    // (a trade between players that went one way, by ONE_WAY coins' worth or more: a gift too)
    for (const x of oneWay(body).filter((f) => f.t.at > body.now - 7 * DAY && f.big - f.small >= ONE_WAY).slice(0, 3)) out.push({ kind: 'trade', who: x.by, n: x.big, usual: x.small, day: dayOf(x.t.at), x });
    for (const d of body.daily) if (d[0] > addDays(body.today, -7) && d[6] > 0) out.push({ kind: 'errors', who: null, n: d[6], usual: null, day: d[0] });
    return out.sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : b.n - a.n));
}

// ---- packs
const BOUGHT = new Set(['buyPack', 'nightBuy']);
const SOURCE = { finishBattle: 'Cave stages', dailyHunt: 'Daily Hunt', fishReel: 'Fishing', fishAuto: 'Fishing', otterBasket: 'River', riverBottle: 'River', riverDig: 'River', hutGive: 'River',
    openAdvent: 'Advent calendar', claimLetter: 'Prizes in letters', boardPrize: 'Prizes in letters', casinoPrize: 'Prizes in letters', minePrize: 'Prizes in letters', orderFill: 'Order board', forestFight: 'Forest', forestClaim: 'Forest boss',
    merchantTrade: 'Merchants', folkGive: 'Townsfolk', folkClaim: 'Townsfolk', eventBuy: 'Event shop', casinoWheel: 'Casino', bookClaim: 'Library Index', openPack: 'Out of other packs' };
/** { list: [{ id, name, bought, won, opened }], from: [{ lab, v }] }: the span's packs, and where the won ones came from. */
export function packs(body) {
    const list = Object.entries(T.packs).map(([id, p]) => ({ id, name: p.name.replace(/ Pack$/, ''), bought: 0, won: 0, opened: body.sums[`pack-.${id}`] || 0 }));
    const from = {};
    for (const [k, v] of Object.entries(body.sums)) {
        const [what, id, move] = k.split('.');
        const p = what === 'pack+' && list.find((x) => x.id === id);
        if (!p) continue;
        if (BOUGHT.has(move)) p.bought += v;
        else { p.won += v; const s = SOURCE[move] || 'Everything else'; from[s] = (from[s] || 0) + v; }
    }
    return { list: list.filter((p) => p.bought || p.won || p.opened), from: Object.entries(from).map(([lab, v]) => ({ lab, v })).sort((a, b) => b.v - a.v) };
}

// ---- cards and stacks made and used up
const HOW = { folkGive: 'given to townsfolk', feed: 'fed to others', craft: 'crafted', upgrade: 'upgrades', cook: 'cooked', sellFish: 'sold', merchantTrade: 'given to merchants', hutGive: 'given to the hut', damTap: 'used on the dam',
    hutTake: 'given to the hut', openGeode: 'opened', fishCast: 'used as bait', useItem: 'used', buildRod: 'built into rods', shedPut: 'put in the shed', dry: 'dried in the shed', rackAdd: 'shed upgrades', panAdd: 'campfire upgrades', stoneMake: 'made into the Fortune Stone' };
/** A move's name as words: 'openPack' -> 'open pack'. */
export const words = (move) => move.replace(/([A-Z])/g, (c) => ` ${c.toLowerCase()}`);
/** The most made and the most used up in the span: { made: [{ id, n }], gone: [{ id, n, how }] }. `stacks`: fish and materials, or cards. */
export function flow(body, stacks, n = 8) {
    const made = stacks ? Object.entries(body.sums).filter(([k]) => k.startsWith('in.')).map(([k, v]) => [k.slice(3), v]) : Object.entries(body.madeOf);
    const used = {};
    for (const [k, v] of Object.entries(body.sums)) {
        const [what, move, id] = k.split('.');
        if (what !== (stacks ? 'out' : 'gone') || !id) continue;
        const u = (used[id] ||= { id, n: 0, by: {} });
        u.n += v;
        const how = HOW[move] || words(move);
        u.by[how] = (u.by[how] || 0) + v;
    }
    const tell = ({ id, n: all, by }) => {
        const l = Object.entries(by).sort((a, b) => b[1] - a[1]);
        return { id, n: all, how: l.length === 1 ? `all ${l[0][0]}` : l.slice(0, 2).map(([h, v]) => `${Math.round((v / all) * 100)}% ${h}`).join(' · ') };
    };
    const top = (l) => l.sort((a, b) => b.n - a.n || (a.id < b.id ? -1 : 1)).slice(0, n);
    return { made: top(made.map(([id, v]) => ({ id, n: v }))), gone: top(Object.values(used)).map(tell) };
}

// ---- how cards do in fights
export const ENOUGH = 100;                   // even fights a card needs before it is judged
export const MODES = { hand: 'By hand', farm: 'Farm', forest: 'Forest' };
/**
 * Every card of a kind in the span's fights of `mode` ('all': every mode). `even`: the fights, wins and picks of even
 * fights alone (the Farm's are not judged: it nearly always wins). Each: { id, n, w, pick (% of squads), won (%),
 * vs (points won above what average cards would have, 0 for the average card; null when never in an even fight),
 * off (how far off `vs` may be), en, few, dmg, share, each, taken, heal, alive, own, use }.
 */
export function power(body, { kind, mode, even }) {
    const modes = mode === 'all' ? Object.keys(MODES) : [mode];
    const judge = even && mode !== 'farm';
    const of = (m) => body.fights.filter((f) => f[0] === m && CARDS[f[1]]?.kind === kind);
    const squads = sum(modes.map((m) => body.sums[`${judge ? 'even' : 'fights'}.${m}`] || 0));
    const held = Object.fromEntries(body.held.map(([id, , users]) => [id, users]));
    const using = {};
    for (const p of people(body)) for (const id of new Set(p.squad)) using[id] = (using[id] || 0) + 1;
    const got = {};
    for (const m of modes) {
        const rows = of(m);
        const all = sum(rows.map((f) => f[4]));
        const usual = all ? sum(rows.map((f) => f[5] - f[6])) / all : 0;        // (players do better than the game playing for them: taken off)
        for (const [, id, n, w, en, ew, ex, dn, dmg, team, taken, heal, alive] of rows) {
            const c = (got[id] ||= { n: 0, w: 0, en: 0, over: 0, dn: 0, dmg: 0, team: 0, taken: 0, heal: 0, alive: 0, total: 0 });
            c.n += judge ? en : n; c.w += judge ? ew : w; c.en += en; c.over += ew - ex - usual * en;
            c.dn += dn; c.dmg += dmg; c.team += team; c.taken += taken; c.heal += heal; c.alive += alive;
            c.total += dn ? (dmg / dn) * n : 0;                                  // (of a Farm's fights a few are looked at: the rest did as they did)
        }
    }
    return Object.values(CARDS).filter((c) => c.kind === kind).map((c) => {
        const g = got[c.id];
        const base = { id: c.id, name: c.name, rarity: c.rarity, own: held[c.id] || 0, use: using[c.id] || 0 };
        if (!g) return { ...base, n: 0, w: 0, en: 0, pick: 0, won: null, vs: null, off: null, few: true, dmg: 0, share: null, each: null, taken: null, heal: null, alive: null };
        return { ...base, n: g.n, w: g.w, en: g.en, pick: squads ? (g.n / squads) * 100 : 0, won: g.n ? (g.w / g.n) * 100 : null,
            vs: g.en ? (g.over / g.en) * 100 : null, off: g.en ? 100 / Math.sqrt(g.en) : null, few: g.en < ENOUGH,
            dmg: g.total, share: g.team ? (g.dmg / g.team) * 100 : null,
            each: g.dn ? g.dmg / g.dn : null, taken: g.dn ? g.taken / g.dn : null, heal: g.dn ? g.heal / g.dn : null, alive: g.dn ? (g.alive / g.dn) * 100 : null };
    });
}
const SURE = 1.5;                            // times `off` (about 1 in 400 by luck: with 120 creatures, `off` alone would cry wolf every time)
/** What stands out: { strong, weak (cards whose `vs` is more than chance), bag (owned by many, used by few), none (creatures in no fight) }. */
export function looks(list) {
    const sure = list.filter((c) => !c.few && Math.abs(c.vs) >= Math.max(3, SURE * c.off)).sort((a, b) => b.vs - a.vs);
    const bag = list.filter((c) => c.own >= 3).sort((a, b) => a.use / a.own - b.use / b.own || b.own - a.own)[0];
    return { judged: list.filter((c) => !c.few).length, strong: sure.filter((c) => c.vs > 0).slice(0, 2), weak: sure.filter((c) => c.vs < 0).slice(-2).reverse(),
        bag: bag && bag.use / bag.own < 0.25 ? bag : null, none: list.filter((c) => !c.n) };
}

// ---- the casino's tables
const bet100 = (game) => 1 - returnOf(game, 100);
/** Each table: its name, and the share of the chips bet the house keeps in the long run ([least, most]; most null: more when played badly or on and on). */
export const TABLES = {
    slots: ['Slot machines', () => [bet100('slots')]], wheel: ['Fortune wheel', () => [1 - returnOf('wheel', T.casino.wheel.cost)]], shell: ['Shell game', () => [bet100('shell')]], flip: ['Coin flip', () => [bet100('flip'), null]],
    roulette: ['Roulette', () => [1 - returnOf('roulette', 36)]], twentyone: ['Twenty-One', () => [bet100('twentyOne'), null]], hilo: ['High or low', () => [bet100('hilo'), null]],
    dice: ['Dice', () => [bet100('diceBeat'), bet100('diceDoubles')]], duel: ['Creature duel', () => [bet100('duel')]],
};
let shares = null;
/** The span's numbers of every table: { id, name, n, bet, back, kept, share (of the chips bet, 0..1, null: none), should, win, users, free, gift, packs }, the most bet on first. */
export function tables(body) {
    const s = body.sums;
    shares ||= Object.fromEntries(Object.entries(TABLES).map(([id, [, f]]) => [id, f()]));
    return Object.entries(TABLES).map(([id, [name]]) => {
        const v = (k) => s[`chip.${id}.${k}`] || 0;
        const bet = v('bet'), back = v('back');
        return { id, name, n: v('n'), bet, back, kept: bet - back, share: bet ? (bet - back) / bet : null, should: shares[id], win: s[`max.win.${id}`] || 0,
            users: body.did.find((d) => d[0] === `casino.${id}`)?.[2] || 0, free: v('free'), gift: v('gift'),
            packs: id === 'wheel' ? sum(Object.entries(s).filter(([k]) => /^pack\+\..*\.casinoWheel$/.test(k)).map(([, n]) => n)) : 0 };
    }).sort((a, b) => b.bet - a.bet || b.n - a.n);
}

// ---- the server
/** How long half the requests of a day took at most, in ms (from its counts by steps), or null. */
export function usualMs(sums) {
    const steps = Object.entries(sums).map(([k, v]) => [/^move\.(\d+)$/.exec(k)?.[1], v]).filter(([s]) => s).map(([s, v]) => [Number(s), v]).sort((a, b) => a[0] - b[0]);
    const all = sum(steps.map((s) => s[1]));
    let n = 0;
    for (const [ms, v] of steps) { n += v; if (n >= all / 2) return ms; }
    return null;
}
/** The slowest request of a day: [its first move, ms] or null. */
export const slowest = (sums) => Object.entries(sums).filter(([k]) => k.startsWith('max.ms.')).map(([k, v]) => [k.slice(7), v]).sort((a, b) => b[1] - a[1])[0] || null;

// ---- the Market
/** What an item is worth: a fish or material its set sum, a card the average of those sold (their levels differ). */
export function itemWorth(body, id) {
    if (!CARDS[id]) return null;
    if (isStack(id)) return worthOf({ id });
    const l = body.sold.filter((x) => x.card.id === id).map((x) => worthOf(x.card)).filter((x) => x != null);
    return l.length ? Math.round(sum(l) / l.length) : null;
}
/** The last sales of both, newest first: { card, n, how, bids, from, to, price, worth, at }. */
export function lastSales(body) {
    return [...body.sold.map((l) => ({ card: l.card, n: 1, how: l.auction ? 'Auction' : 'Buy now', bids: l.auction ? l.bids : 0, from: l.seller, to: l.buyer, price: l.price, worth: worthOf(l.card), at: l.at })),
        ...body.bz.map(([id, n, coins, at]) => ({ card: { id }, n, how: 'Bazaar', bids: 0, from: undefined, to: undefined, price: coins, worth: worthOf({ id }) * n, at }))].sort((a, b) => b.at - a.at);
}

// ---- trades between players (the post box, live trades too: server/admin.js swaps). A trade: the sender (`from`) gave
// `give`, the taker (`to`) gave `took` back (nothing, a gift); each { cards: [card], stacks: { id: n } }.
/** What one side of a trade holds: [{ id, n (how many), card (a numbered one; { id } for fish and materials) }], cards first. */
export function sideThings(side) {
    const cards = Array.isArray(side?.cards) ? side.cards.filter((c) => c && typeof c.id === 'string') : [];
    const stacks = Object.entries(side?.stacks && typeof side.stacks === 'object' ? side.stacks : {}).filter(([, n]) => Number.isFinite(n) && n > 0);
    return [...cards.map((card) => ({ id: card.id, n: 1, card })), ...stacks.map(([id, n]) => ({ id, n, card: { id } }))];
}
/** The Giant's relics that changed hands in the span: in trades (swaps and gifts, live or by the post box) and sold at the
 *  Auction House. Each then rests T.giantRelics.tradeDays before it can go again (js/game/giantrelics.js). */
export const relicMoves = (body) => ({
    traded: sum((body.swaps || []).flatMap((o) => [...sideThings(o.give), ...sideThings(o.took)]).filter((t) => isGiantRelic(t.id)).map((t) => t.n)),
    sold: (body.sold || []).filter((l) => isGiantRelic(l.card?.id)).length,
});
/** A side's worth in coins: each card's (worthOf), each fish or material's set sum times how many. */
export const sideWorth = (side) => sum(sideThings(side).map((t) => (worthOf(t.card) || 0) * t.n));
/** The trades of the span, newest first (as the server sends them): each with `gave` and `got`, the worth of what its
 *  sender gave and got back, and `n`, the things that moved both ways. */
export const trades = (body) => (body.swaps || []).map((o) => ({ ...o, gave: sideWorth(o.give), got: sideWorth(o.took),
    n: sum([...sideThings(o.give), ...sideThings(o.took)].map((t) => t.n)) }));
/** Trades where one side gave FAR times what it got back or more (a gift: for nothing), the most worth one way first:
 *  [{ t (the trade), by (who gave more), to, big, small (the worth of each side) }]. */
export function oneWay(body) {
    return trades(body).filter((t) => Math.max(t.gave, t.got) > 0 && Math.max(t.gave, t.got) >= FAR * Math.min(t.gave, t.got))
        .map((t) => (t.gave >= t.got ? { t, by: t.from, to: t.to, big: t.gave, small: t.got } : { t, by: t.to, to: t.from, big: t.got, small: t.gave }))
        .sort((a, b) => b.big - b.small - (a.big - a.small) || b.t.at - a.t.at);
}
/** How much worth (coins) gone one way the page points out: in a trade of the last week, or between two players in all. */
export const ONE_WAY = 1000;
/** The pair with the most worth gone one way in one-way trades, when they made more than one and ONE_WAY or more went:
 *  { by, to, n, worth } or null. */
export function oneWayPair(body) {
    const pairs = new Map();
    for (const x of oneWay(body)) {
        const k = `${x.by}>${x.to}`, p = pairs.get(k) || pairs.set(k, { by: x.by, to: x.to, n: 0, worth: 0 }).get(k);
        p.n++; p.worth += x.big - x.small;
    }
    return [...pairs.values()].filter((p) => p.n > 1 && p.worth >= ONE_WAY).sort((a, b) => b.worth - a.worth || b.n - a.n)[0] || null;
}
/** Each player's trades: [{ i, n (trades), gifts (given), gave, got (worth) }], the most worth both ways first. */
export function tradeFolk(body) {
    const by = new Map(), of = (i) => by.get(i) || by.set(i, { i, n: 0, gifts: 0, gave: 0, got: 0 }).get(i);
    for (const t of trades(body)) {
        const a = of(t.from), b = of(t.to);
        a.n++; b.n++; a.gave += t.gave; a.got += t.got; b.gave += t.got; b.got += t.gave;
        if (t.kind === 'gift') a.gifts++;
    }
    return [...by.values()].filter((x) => x.i != null).sort((x, y) => y.gave + y.got - (x.gave + x.got) || x.i - y.i);
}
/** What moved in trades, the most first: [{ id, n (how many), trades (in how many), worth (one, on average) }]. */
export function tradedThings(body) {
    const by = new Map();
    for (const t of trades(body)) {
        const seen = new Set();
        for (const x of [...sideThings(t.give), ...sideThings(t.took)]) {
            const r = by.get(x.id) || by.set(x.id, { id: x.id, n: 0, trades: 0, all: 0, priced: 0 }).get(x.id), w = worthOf(x.card);
            r.n += x.n;
            if (w != null) { r.all += w * x.n; r.priced += x.n; }
            if (!seen.has(x.id)) { seen.add(x.id); r.trades++; }
        }
    }
    return [...by.values()].map(({ all, priced, ...r }) => ({ ...r, worth: priced ? Math.round(all / priced) : null })).sort((a, b) => b.n - a.n || b.trades - a.trades || (a.id < b.id ? -1 : 1));
}
