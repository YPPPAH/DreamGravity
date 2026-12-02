// Keeps the save in this browser and the one in the cloud in step, for a signed-in player.
import { migrate, newSave, saveSummary, syncPlan } from '../game/save.js';
import { h, button, num } from './dom.js';
import { backupText, now, randomSeed, STORE } from './platform.js';

const LINK = `${STORE}.cloud`;         // what this device remembers of its last sync: { user, rev }
const EVERY_MS = 60 * 1000;

export function createSync(ui, backend) {
    const store = ui.store;
    const listeners = new Set();
    // status: 'out' (not signed in), 'busy', 'ok', 'error'
    const state = { status: backend.user() ? 'busy' : 'out', email: backend.user()?.email || null, savedAt: null, error: null, sent: null };
    let working = false;

    const readLink = () => { try { return JSON.parse(localStorage.getItem(LINK)); } catch { return null; } };
    const writeLink = (rev) => { try { localStorage.setItem(LINK, JSON.stringify({ user: backend.user().id, rev })); } catch { /* the next sync will ask */ } };
    const tell = (patch) => { Object.assign(state, patch); for (const f of listeners) f(state); };

    function take(cloud) {
        const next = migrate(cloud.data);                 // throws if the cloud copy cannot be used
        backupText(JSON.stringify(store.save));
        store.replace(next);
        writeLink(cloud.rev);
    }

    const line = (label, save) => {
        const s = saveSummary(save);
        return h('p', { class: 'plain' }, h('strong', null, `${label}: `), `stage ${num(s.stage)}, ${num(s.cards)} cards, last played ${new Date(s.lastSeen).toLocaleString()}.`);
    };

    /** Both sides have a game: the player says which one goes on. @returns 'cloud' or 'device' */
    function ask(cloud) {
        return new Promise((answer) => {
            let other;
            try { other = migrate(cloud.data); } catch { answer('device'); return; }
            const pick = (which) => { close(); answer(which); };
            const close = ui.modal(h('div', { class: 'confirm' },
                h('h2', { class: 'head' }, 'Two saves'),
                h('p', { class: 'plain' }, 'Your account already has a save, and it is not the same as the one on this device. Which one do you want to keep playing? The other is replaced.'),
                line('In the cloud', other), line('On this device', store.save),
                h('div', { class: 'row row--wrap' }, button('Keep the cloud save', () => pick('cloud'), { cls: 'btn--go' }), button('Keep this device\'s', () => pick('device')))),
            { cls: 'sheet--small', dismissable: false });
        });
    }

    async function upload(rev) {
        store.flush();
        const r = await backend.push(store.save, rev);
        if (r.conflict) return false;
        writeLink(r.rev);
        return true;
    }

    /** Brings the two saves together. Safe to call at any time; does nothing while one is already running. */
    async function sync() {
        if (working || !backend.user() || store.frozen) return;
        working = true;
        tell({ status: 'busy', error: null, email: backend.user().email, sent: null });
        try {
            for (let round = 0; round < 3; round++) {
                const found = await backend.pull();
                // a cloud copy from before the shared card numbers is just replaced
                const usable = found && (() => { try { migrate(found.data); return true; } catch { return false; } })();
                if (found && !usable) { if (await upload(found.rev)) break; continue; }
                const cloud = found;
                const plan = syncPlan({ local: store.save, cloud, link: readLink(), user: backend.user().id });
                if (plan === 'download' || (plan === 'ask' && await ask(cloud) === 'cloud')) { take(cloud); break; }
                if (await upload(cloud ? cloud.rev : null)) break;       // otherwise the cloud moved while we looked: look again
            }
            tell({ status: 'ok', savedAt: Date.now() });
        } catch (e) {
            tell({ status: 'error', error: e.message });
        } finally {
            working = false;
        }
    }

    backend.onChange((user) => {
        if (user) sync();
        else tell({ status: 'out', email: null, savedAt: null, error: null });
    });
    setInterval(() => { if (!ui.busy) sync(); }, EVERY_MS);
    document.addEventListener('visibilitychange', () => { if (document.hidden) sync(); });
    if (backend.user()) sync();

    return {
        state,
        subscribe(f) { listeners.add(f); return () => listeners.delete(f); },
        sync,
        async sendLink(email) {
            try {
                await backend.sendLink(email);
                if (!backend.user()) tell({ sent: email, error: null });
            } catch (e) {
                tell({ error: e.message });
            }
        },
        /** Signs out and gives this device a new game: the one just played stays in the cloud. */
        async signOut() {
            await sync();                                  // leave the cloud with the latest
            if (state.status !== 'ok') return false;       // not safely in the cloud: keep it here
            try {
                await backend.signOut();
                localStorage.removeItem(LINK);
                store.replace(newSave(randomSeed(), now()));
                return true;
            } catch (e) {
                tell({ error: e.message });
                return false;
            }
        },
        takeSerials: (ids) => backend.takeSerials(ids),
    };
}
