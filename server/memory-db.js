// A stand-in for the database, for the tests and the browser walk-through. `store` is any object with
// get() and set(value) that keeps one plain value: { saves: {}, serials: {}, cards: [], spots: {}, joins: [], gifts: {}, boss: null }.
// It does what tools/supabase/schema.sql does, the Forest's and the gifts' functions included.
import { LOCK_MS } from './play.js';
import { bossTurn } from '../js/game/forest.js';

export function memoryDb(store) {
    const read = () => ({ saves: {}, serials: {}, cards: [], spots: {}, joins: [], gifts: {}, ...(store.get() || {}) });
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
        async unlock(user) {
            const db = read();
            if (db.saves[user]) db.saves[user].lockUntil = 0;
            store.set(db);
        },
    };
}
