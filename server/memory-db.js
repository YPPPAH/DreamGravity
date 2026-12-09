// A stand-in for the database, for the tests and the browser walk-through. `store` is any object with
// get() and set(value) that keeps one plain value: { saves: {}, serials: {}, cards: [], spots: {}, joins: [], gifts: {}, boss: null }.
// It does what tools/supabase/schema.sql does, the Forest's and the gifts' functions included.
import { LOCK_MS } from './play.js';
import { bossTurn } from '../js/game/forest.js';
import { BOARDS, boardRanks } from '../js/game/fishing.js';

export function memoryDb(store) {
    const read = () => ({ saves: {}, serials: {}, cards: [], spots: {}, joins: [], gifts: {}, board: {}, prizes: {}, finds: [], shakes: {}, seen: {}, otters: {}, ...(store.get() || {}) });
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
        // the fisher otters at work at the River, one a player: { name, rarity, skin, since, fullAt }
        async otterSet(user, row) {
            const db = read();
            if (row) db.otters[user] = { ...row };
            else delete db.otters[user];
            store.set(db);
        },
        async ottersAt(since) {
            return Object.entries(read().otters).filter(([, o]) => o.fullAt >= since).map(([user, o]) => ({ user, ...o })).slice(0, 50);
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
        async unlock(user) {
            const db = read();
            if (db.saves[user]) db.saves[user].lockUntil = 0;
            store.set(db);
        },
    };
}
