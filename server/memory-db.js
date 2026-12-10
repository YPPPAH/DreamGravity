// A stand-in for the database, for the tests and the browser walk-through. `store` is any object with
// get() and set(value) that keeps one plain value: { saves: {}, serials: {}, cards: [], spots: {}, joins: [], gifts: {}, boss: null }.
// It does what tools/supabase/schema.sql does, the Forest's and the gifts' functions included.
import { LOCK_MS } from './play.js';
import { bossTurn } from '../js/game/forest.js';
import { BOARDS, boardRanks } from '../js/game/fishing.js';
import { CASINO_BOARDS, casinoRanks } from '../js/game/casino.js';

export function memoryDb(store) {
    const read = () => ({ saves: {}, serials: {}, cards: [], spots: {}, joins: [], gifts: {}, board: {}, prizes: {}, casino: {}, casinoPrizes: {}, trade: [], finds: [], shakes: {}, seen: {}, ...(store.get() || {}) });
    return {
        async lock(user, now, fresh) {
            const db = read();
            let row = db.saves[user];
            if (!row) row = db.saves[user] = { data: fresh(), rev: 1, lockUntil: 0 };
            if (row.lockUntil > now) return null;
            row.lockUntil = now + LOCK_MS;
            store.set(db);
            return { data: structuredClone(row.data), rev: row.rev };
        },
        async mint(user, counts) {
            // (as the real one, tools/supabase/schema.sql mint_cards)
            if (!Array.isArray(counts) || counts.length < 1 || counts.length > 12) throw new Error('mint_cards: between 1 and 12 cards at a time');
            const db = read();
            const out = counts.map((id) => {
                const n = db.serials[id] = (db.serials[id] || 0) + 1;
                db.cards.push({ card: id, n, owner: user });
                return n;
            });
            store.set(db);
            return out;
        },
        async write(user, data, rev) {
            const db = read();
            db.saves[user] = { data: structuredClone(data), rev: rev + 1, lockUntil: 0 };
            store.set(db);
        },
        async forestSpots() {
            const db = read();
            return Object.fromEntries(Object.entries(db.spots).map(([spot, r]) => [spot, { gen: r.gen, gone: r.gone }]));
        },
        async forestTake(spot, gen, now, respawnMs) {
            const db = read();
            const r = db.spots[spot] || { gen: 0, gone: null };
            if (r.gen !== gen || (r.gone != null && r.gone + respawnMs > now)) return false;
            db.spots[spot] = { gen: gen + 1, gone: now };
            store.set(db);
            return true;
        },
        async giftSpots(event) {
            const db = read();
            return Object.fromEntries(Object.entries(db.gifts).filter(([slot]) => slot.startsWith(`${event}/`)).map(([slot, r]) => [slot.slice(event.length + 1), { gen: r.gen, gone: r.gone }]));
        },
        async giftTake(slot, gen, now, respawnMs) {
            const db = read();
            const r = db.gifts[slot] || { gen: 0, gone: null };
            if (r.gen !== gen || (r.gone != null && r.gone + respawnMs > now)) return false;
            db.gifts[slot] = { gen: gen + 1, gone: now };
            store.set(db);
            return true;
        },
        // the sparkles of trees, bushes and stones (js/game/forage.js): { 'scene.kind.slot': { gen, gone } }
        async shakeSpots() {
            return Object.fromEntries(Object.entries(read().shakes).map(([k, r]) => [k, { gen: r.gen, gone: r.gone }]));
        },
        async shakeTake(key, gen, now, respawnMs) {
            const db = read();
            const r = db.shakes[key] || { gen: 0, gone: null };
            if (r.gen !== gen || (r.gone != null && r.gone + respawnMs > now)) return false;
            db.shakes[key] = { gen: gen + 1, gone: now };
            store.set(db);
            return true;
        },
        // who is online: when each player's page last asked
        async seen(user, now) {
            const db = read();
            db.seen = { ...(db.seen || {}), [user]: now };
            store.set(db);
        },
        async onlineSince(since) {
            return Object.values(read().seen || {}).filter((t) => t >= since).length;
        },
        async forestBoss(now) {
            const db = read();
            const rec = bossTurn(db.boss || null, now);
            if (rec !== db.boss) { db.boss = rec; store.set(db); }
            return { ...rec };
        },
        async forestBossCut(ms) {
            const db = read();
            if (!db.boss) return;
            db.boss = { ...db.boss, cut: db.boss.cut + ms };
            store.set(db);
        },
        async forestJoins(boss) {
            return read().joins.filter((j) => j.boss === boss).map(({ attempt, user, name, unit, at }) => ({ attempt, user, name, unit: structuredClone(unit), at }));
        },
        async forestJoin({ boss, attempt, user, name, unit, now, party, waitMs }) {
            const db = read();
            db.joins = db.joins.filter((j) => j.at >= now - 2 * 86400000);
            const these = db.joins.filter((j) => j.boss === boss && j.attempt === attempt).sort((a, b) => a.at - b.at || (a.user < b.user ? -1 : 1));
            if (these.some((j) => j.user === user)) return true;
            if (these.length >= party) return false;
            if (these.length >= 2 && these[1].at + waitMs <= now) return false;
            db.joins.push({ boss, attempt, user, name: String(name).slice(0, 20), unit: structuredClone(unit), at: now });
            store.set(db);
            return true;
        },
        // treasures fished up, told to everybody: { user, name, card, n, at }; the last day's, newest first
        async findAdd(e) {
            const db = read();
            db.finds = [...db.finds, { id: (db.finds.at(-1)?.id || 0) + 1, ...e }].slice(-200);
            store.set(db);
        },
        async findsSince(since) {
            return read().finds.filter((f) => f.at >= since).reverse().slice(0, 20);
        },
        // the fishing leaderboard: one row a player ({ day, name, best, bestFish, bestN, fish, xp }: their
        // numbers of that day); none without a fish
        async boardSet(user, e) {
            const db = read();
            if (!e.fish) delete db.board[user];
            else db.board[user] = { day: e.day, name: e.name, best: e.best, bestFish: e.bestFish, bestN: e.bestN || 0, fish: e.fish, xp: e.xp };
            store.set(db);
        },
        // the first n rows of each tab of `day` ({ ..., k: its place, rows even sharing one }), and where `user` stands
        async boardTop(user, n, day) {
            const rows = Object.entries(read().board).filter(([, r]) => r.day === day).map(([u, { day: _, ...r }]) => ({ user: u, bestN: 0, ...r }));
            const out = { mine: {} };
            for (const tab of Object.keys(BOARDS)) {
                const ranked = boardRanks(rows, tab);
                out[tab] = ranked.slice(0, n).map(({ user: u, ...r }) => ({ ...r, me: u === user }));
                out.mine[tab] = ranked.find((r) => r.user === user)?.k ?? null;
            }
            return out;
        },
        // a day's first look decides who was first on each tab of the day before; a player is told the
        // prizes of theirs from the last 30 days (the save keeps which it was paid)
        async boardPrizes(user, day) {
            const db = read();
            if (!db.prizes[day]) {
                const before = new Date(Date.parse(day) - 86400000).toISOString().slice(0, 10);
                const rows = Object.entries(db.board).filter(([, r]) => r.day === before).map(([u, r]) => ({ user: u, ...r }));
                // (every row first on a tab: rows even share the prize)
                db.prizes[day] = rows.length ? Object.fromEntries(Object.keys(BOARDS).map((tab) => [tab, boardRanks(rows, tab).filter((r) => r.k === 1).map((r) => r.user)])) : {};
                store.set(db);
            }
            const from = new Date(Date.parse(day) - 30 * 86400000).toISOString().slice(0, 10);
            return Object.entries(db.prizes).filter(([d]) => d >= from && d <= day)
                .flatMap(([d, tabs]) => Object.entries(tabs).filter(([, u]) => [].concat(u).includes(user)).map(([board]) => ({ day: d, board })));
        },
        // the casino's leaderboard: one row a player ({ date, name, day: that date's { bet, net, win, game } or
        // null, ever: all time's })
        async casinoSet(user, e) {
            const db = read();
            db.casino[user] = { date: e.date, name: e.name, day: e.day || null, ever: e.ever || null };
            store.set(db);
        },
        // the first n rows of each tab, of the day `date` (`day`) and of all time (`ever`), and where `user` stands on each
        async casinoTop(user, n, date) {
            const all = Object.entries(read().casino);
            const out = {};
            for (const when of ['day', 'ever']) {
                const rows = all.filter(([, r]) => r[when] && (when === 'ever' || r.date === date)).map(([u, r]) => ({ user: u, name: r.name, ...r[when] }));
                out[when] = { mine: {} };
                for (const tab of Object.keys(CASINO_BOARDS)) {
                    const ranked = casinoRanks(rows, tab);
                    out[when][tab] = ranked.slice(0, n).map(({ user: u, ...r }) => ({ ...r, me: u === user }));
                    out[when].mine[tab] = ranked.find((r) => r.user === user)?.k ?? null;
                }
            }
            return out;
        },
        // a day's first look decides the first three on each tab of the day before; a player is told theirs
        // of the last 30 days ([{ day, board, place }]; the save keeps which it was paid)
        async casinoPrizes(user, day) {
            const db = read();
            if (!db.casinoPrizes[day]) {
                const before = new Date(Date.parse(day) - 86400000).toISOString().slice(0, 10);
                const rows = Object.entries(db.casino).filter(([, r]) => r.date === before && r.day).map(([u, r]) => ({ user: u, ...r.day }));
                // (a prize for a win, or chips won, only above nothing)
                const counts = { win: (r) => r.win > 0, net: (r) => r.net > 0, bet: (r) => r.bet > 0 };
                db.casinoPrizes[day] = Object.fromEntries(Object.keys(CASINO_BOARDS).map((tab) => [tab, casinoRanks(rows.filter(counts[tab]), tab).filter((r) => r.k <= 3).map((r) => [r.user, r.k])]));
                store.set(db);
            }
            const from = new Date(Date.parse(day) - 30 * 86400000).toISOString().slice(0, 10);
            return Object.entries(db.casinoPrizes).filter(([d]) => d >= from && d <= day)
                .flatMap(([d, tabs]) => Object.entries(tabs).flatMap(([board, list]) => list.filter(([u]) => u === user).map(([, place]) => ({ day: d, board, place }))));
        },
        // ---- the Market (as the real one, tools/supabase/schema.sql market_listings): a listing is
        // { id, seller, name, count, uid, id_, kind, rarity, price, card, listed, ends, state, buyer }; state open,
        // sold (until the seller is paid: paid), back (its time up, until given back: returned), cancelled
        async tradeAdd(l) {
            const db = read();
            const id = (db.trade.at(-1)?.id || 0) + 1;
            db.trade.push({ id, seller: l.seller, name: l.name, count: l.count, card: l.card, kind: l.kind, rarity: l.rarity, price: l.price, listed: l.listed, ends: l.ends, state: 'open', buyer: null });
            store.set(db);
            return id;
        },
        async tradeGet(id, now) {
            const l = read().trade.find((x) => x.id === id && x.state === 'open' && x.ends > now);
            return l ? { id: l.id, seller: l.seller, price: l.price } : null;
        },
        async tradeBuy(id, buyer, now, buyerName = '') {
            const db = read();
            const l = db.trade.find((x) => x.id === id && x.state === 'open' && x.ends > now && x.seller !== buyer);
            if (!l) return null;
            l.state = 'sold';
            l.buyer = buyer;
            l.buyerName = buyerName;
            l.soldAt = now;
            const c = db.cards.find((x) => x.card === l.count && x.n === l.card.n);
            if (c) c.owner = buyer;                       // (the ledger: the card is the buyer's now)
            store.set(db);
            return { id: l.id, card: l.card, price: l.price, seller: l.seller };
        },
        async tradeUnbuy(id, buyer) {
            const db = read();
            const l = db.trade.find((x) => x.id === id && x.state === 'sold' && x.buyer === buyer);
            if (!l) return;
            l.state = 'open';
            l.buyer = null;
            l.buyerName = '';
            l.soldAt = null;
            const c = db.cards.find((x) => x.card === l.count && x.n === l.card.n);
            if (c) c.owner = l.seller;
            store.set(db);
        },
        async tradeCancel(id, seller) {
            const db = read();
            const l = db.trade.find((x) => x.id === id && x.seller === seller && x.state === 'open');
            if (!l) return false;
            l.state = 'cancelled';
            store.set(db);
            return true;
        },
        // a seller's listings bought, and whose time is up (marked: back), not yet settled: { sold: [id], back: [id] }
        async tradeSettle(seller, now) {
            const db = read();
            for (const l of db.trade) if (l.seller === seller && l.state === 'open' && l.ends <= now) l.state = 'back';
            store.set(db);
            const mine = db.trade.filter((l) => l.seller === seller);
            const sold = mine.filter((l) => l.state === 'sold');
            return { sold: sold.map((l) => l.id), back: mine.filter((l) => l.state === 'back').map((l) => l.id), names: Object.fromEntries(sold.map((l) => [l.id, l.buyerName || ''])) };
        },
        async tradeDone(seller, ids) {
            const db = read();
            for (const l of db.trade) if (l.seller === seller && ids.includes(l.id)) l.state = { sold: 'paid', back: 'returned' }[l.state] || l.state;
            store.set(db);
        },
        // what each card sold for in the last day and the last week: { id: { d1, n1, d7, n7 } } (d: the average price)
        async tradePrices(now) {
            const out = {};
            for (const l of read().trade) {
                if (!['sold', 'paid'].includes(l.state) || !(l.soldAt > now - 7 * 86400000)) continue;
                const p = (out[l.card.id] ||= { s1: 0, n1: 0, s7: 0, n7: 0 });
                p.s7 += l.price; p.n7++;
                if (l.soldAt > now - 86400000) { p.s1 += l.price; p.n1++; }
            }
            return Object.fromEntries(Object.entries(out).map(([id, p]) => [id, { d1: p.n1 ? Math.round(p.s1 / p.n1) : 0, n1: p.n1, d7: Math.round(p.s7 / p.n7), n7: p.n7 }]));
        },
        // every card up (its time not up), newest first: { id, seller, name, card, price, ends }
        async tradeBrowse(now, n) {
            return read().trade.filter((l) => l.state === 'open' && l.ends > now).reverse().slice(0, n)
                .map((l) => ({ id: l.id, seller: l.seller, name: l.name, card: l.card, price: l.price, ends: l.ends }));
        },
        async unlock(user) {
            const db = read();
            if (db.saves[user]) db.saves[user].lockUntil = 0;
            store.set(db);
        },
    };
}
