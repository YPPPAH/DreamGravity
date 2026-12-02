// A stand-in for the cloud that lives in this browser, for the walk-through (tools/e2e/serve.mjs puts it in).
// It keeps the same promises as the real one: one save per player, and a write only goes through
// against the revision it was based on. "Sending a link" signs the player in at once.
const KEY = 'dreamgravity.fakecloud';

export function fakeBackend() {
    const read = () => ({ user: null, saves: {}, serials: {}, ...JSON.parse(localStorage.getItem(KEY) || '{}') });
    const write = (db) => localStorage.setItem(KEY, JSON.stringify(db));
    const listeners = new Set();
    const user = () => { const email = read().user; return email ? { id: `id-${email}`, email } : null; };
    const tell = () => { for (const f of listeners) f(user()); };
    return {
        user,
        onChange(f) { listeners.add(f); },
        async sendLink(email) { write({ ...read(), user: email }); tell(); },
        async signOut() { write({ ...read(), user: null }); tell(); },
        async takeSerials(ids) {
            const db = read();
            const out = ids.map((id) => (db.serials[id] = (db.serials[id] || 0) + 1));
            write(db);
            return out;
        },
        async pull() { return read().saves[user().id] || null; },
        async push(data, rev) {
            const db = read();
            const mine = db.saves[user().id];
            if ((mine ? mine.rev : null) !== rev) return { conflict: true };
            db.saves[user().id] = { data: JSON.parse(JSON.stringify(data)), rev: (rev || 0) + 1 };
            write(db);
            return { rev: (rev || 0) + 1 };
        },
    };
}
