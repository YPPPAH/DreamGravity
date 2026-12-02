// A stand-in for the database, for the tests and the browser walk-through. `store` is any object with
// get() and set(value) that keeps one plain value: { saves: {}, serials: {}, cards: [] }.
import { LOCK_MS } from './play.js';

export function memoryDb(store) {
    const read = () => ({ saves: {}, serials: {}, cards: [], ...(store.get() || {}) });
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
        async mint(user, designs) {
            const db = read();
            const out = designs.map((id) => {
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
        async unlock(user) {
            const db = read();
            if (db.saves[user]) db.saves[user].lockUntil = 0;
            store.set(db);
        },
    };
}
