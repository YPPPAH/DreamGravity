// A stand-in for the cloud that lives in this browser, for the walk-through (index.html?debug&fakecloud).
// It keeps the same promises as the real one: one save per player, and a write only goes through
// against the revision it was based on. "Sending a link" signs the player in at once.
const KEY = 'dreamgravity.fakecloud';

export function fakeBackend() {
    const read = () => JSON.parse(localStorage.getItem(KEY) || '{"user":null,"saves":{}}');
    const write = (db) => localStorage.setItem(KEY, JSON.stringify(db));
    const listeners = new Set();
    const user = () => { const email = read().user; return email ? { id: `id-${email}`, email } : null; };
    const tell = () => { for (const f of listeners) f(user()); };
    return {
        user,
        onChange(f) { listeners.add(f); },
        async sendLink(email) { write({ ...read(), user: email }); tell(); },
        async signOut() { write({ ...read(), user: null }); tell(); },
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
