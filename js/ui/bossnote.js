// The Forest's boss is out: every player hears of it, wherever they are. The page asks the server
// (bossLook, a read that changes nothing) once a minute while the game is looked at (in sight, the player
// not away: js/ui/looks.js) and the Forest is open to the player, and sooner when the next boss is due in under a minute. A boss is told of once,
// as a big banner at the top of the screen with the boss's picture and a Go button to the Forest; a
// player in the Forest already sees it there.
// The same look asks for the treasures fished up (findLook): one found by anybody else in the last ten
// minutes, not told yet on this device, is told as a gold banner (who, which, its number).
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { isRelic } from '../game/cards.js';
import { bossById } from '../game/forest.js';
import { h, button, pix } from './dom.js';
import { SEASON } from './scenes.js';
import { awake, onWake } from './looks.js';
import { t } from '../lang/index.js';

const LOOK_MS = 60 * 1000;
const SHOW_MS = 12 * 1000;                   // (counted only while it can be seen: under an open window the banners wait, as the
const TICK_MS = 500;                         //  Town's Built! banner's, js/ui/townnews.js; TICK_MS: how often that is looked at)
const FIND_NEW_MS = 10 * 60 * 1000;          // a find older than this when first seen is not told
const FIND_KEEP_MS = 24 * 3600 * 1000;       // a find is kept with the notices (js/ui/inbox.js) this long, or until put away
const TOLD_KEY = 'dreamgravity.finds';       // the finds told on this device (their ids)

const toldFinds = () => { try { return new Set(JSON.parse(localStorage.getItem(TOLD_KEY) || '[]')); } catch { return new Set(); } };
const keepTold = (set) => { try { localStorage.setItem(TOLD_KEY, JSON.stringify([...set].slice(-60))); } catch { /* (private mode: told again next time) */ } };

/**
 * @param {{ store, ui, open: () => boolean, here: () => boolean, go: () => void, el: HTMLElement, onFind?: (f) => void }} o
 *   open: the Forest is open to the player; here: the player is in it; go: travel there; el: where notices go;
 *   onFind: told every treasure another player found ({ name, card, n }), for the chat; onNote: every notice, to keep (js/ui/inbox.js); onGone: a notice's key, when what it told of is over early (a boss beaten)
 */
export function bossNotice({ store, open, here, go, el, onFind = () => {}, onNote = () => {}, onGone = () => {} }) {
    const told = new Set();
    let timer = 0;
    let stopped = false;
    /** A banner goes after SHOW_MS of being seen (not while a window hides the banners), or at `until` (this page's clock). */
    const shown = (note, gone, until = Infinity) => {
        let left = SHOW_MS;
        const look = setInterval(() => {
            if (!note.isConnected) clearInterval(look);
            else if (Date.now() >= until || (el.offsetParent !== null && (left -= TICK_MS) <= 0)) { clearInterval(look); gone(); }
        }, TICK_MS);
    };

    /** The boss, kept with the other notices until it leaves (js/ui/inbox.js): in the Forest too, where no banner comes. */
    function note(boss) {
        const cardId = bossById(boss.id)?.cardId;
        const name = SEASON === 'winter' ? 'Frost Elder' : `Elder ${CARDS[cardId]?.name || ''}`.trim();
        onNote({ key: `boss:${boss.id}`, pic: cardId ? `assets/art/${cardId}.png` : null, icon: 'elder', title: 'Forest boss!', text: t('{name} · Lv {n}', { name, n: T.forest.boss.level }), until: boss.end, go: 'forest' });
    }

    function tell(boss, serverNow) {
        const mins = Math.max(1, Math.round((boss.end - serverNow) / 60000));
        const cardId = bossById(boss.id)?.cardId;
        const frozen = SEASON === 'winter';
        const name = frozen ? 'Frost Elder' : `Elder ${CARDS[cardId]?.name || ''}`.trim();
        el.querySelector('.notice--boss')?.remove();
        const gone = () => { note.classList.add('is-going'); setTimeout(() => note.remove(), 400); };
        const note = h('div', { class: `notice notice--boss ${frozen ? 'is-frozen' : ''}`.trim(), role: 'alert', data: { boss: boss.id } },
            cardId ? h('span', { class: 'notice-pic' }, pix(`assets/art/${cardId}.png`, '')) : null,
            h('span', { class: 'notice-text' },
                h('b', null, 'Forest boss!'),
                h('span', null, t('{name} · Lv {n}', { name, n: T.forest.boss.level })),
                h('span', { class: 'notice-time' }, `${mins} min left`)),
            button('Go', () => { if (go() !== false) gone(); }, { cls: 'btn--go btn--big notice-go' }),
            h('button', { type: 'button', class: 'notice-x', 'aria-label': 'Hide this notice', onClick: gone }, '×'));
        el.append(note);
        shown(note, gone, Date.now() + (boss.end - serverNow));
    }

    /** A treasure fished up, shaken out or dug up by someone: a gold banner with its picture, who and its number (a relic:
     *  "Relic!", not "Treasure!": relics are not treasures). */
    function tellFind(f) {
        const card = CARDS[f.card];
        if (!card) return;
        const gone = () => { note.classList.add('is-going'); setTimeout(() => note.remove(), 400); };
        const note = h('div', { class: 'notice notice--treasure', role: 'status', data: { find: f.id } },
            h('span', { class: 'notice-pic' }, pix(`assets/art/${f.card}.png`, '')),
            h('span', { class: 'notice-text' },
                h('b', null, isRelic(f.card) ? 'Relic!' : 'Treasure!'),
                h('span', null, h('b', { translate: 'no' }, f.name), card.source === 'water' ? ' fished up' : card.source === 'mine' ? [' ', t('dug up', null, 'news')] : ' found'),
                h('span', { class: 'notice-find' }, `${card.name} #${f.n}`)),
            h('button', { type: 'button', class: 'notice-x', 'aria-label': 'Hide this notice', onClick: gone }, '×'));
        el.append(note);
        shown(note, gone);
    }

    function finds(res) {
        const told = toldFinds();
        const fresh = (res?.finds || []).filter((f) => !told.has(f.id) && res.now - f.at < FIND_NEW_MS && !f.me);
        // every find not yet seen goes with the notices, for a day: also one made while this player was away (no banner then)
        for (const f of (res?.finds || []).slice().reverse()) {
            const card = CARDS[f.card];
            if (card && !told.has(f.id) && !f.me) onNote({ key: `find:${f.id}`, pic: `assets/art/${f.card}.png`, title: isRelic(f.card) ? 'Relic!' : 'Treasure!', text: `${f.name} ${card.source === 'water' ? 'fished up' : card.source === 'mine' ? 'dug up' : 'found'} ${card.name} #${f.n}`, until: f.at + FIND_KEEP_MS });
        }
        for (const f of res?.finds || []) told.add(f.id);          // (old ones too: never told later)
        keepTold(told);
        fresh.slice(0, 2).reverse().forEach((f, i) => setTimeout(() => tellFind(f), i * 1500));
        for (const f of fresh.slice().reverse()) if (CARDS[f.card]) onFind(f);          // (and in the chat, every one, oldest first)
    }

    async function look(woke = false) {
        clearTimeout(timer);
        if (stopped) return;
        let wait = LOOK_MS;
        const at = woke ? !document.hidden : awake();          // (woken: asked now, though the player may still count as away)
        if (at && !open()) {
            try {
                const [f] = await store.look([{ type: 'findLook' }]);
                finds(f?.result);
            } catch { /* asked again in a while */ }
        } else if (at) {
            try {
                const [r, f] = await store.look([{ type: 'bossLook' }, { type: 'findLook' }]);
                finds(f?.result);
                const res = r?.result;
                if (res?.boss?.beaten) {
                    beaten(res.boss.id);
                } else if (res?.boss && !told.has(res.boss.id)) {
                    told.add(res.boss.id);
                    note(res.boss);
                    if (!here()) tell(res.boss, res.now);
                }
                // the next one due soon: ask just after it comes
                const soon = !res?.boss && res?.next?.start ? res.next.start - res.now + 1000 : Infinity;
                wait = Math.max(5000, Math.min(LOOK_MS, soon));
            } catch { /* offline or the server busy: asked again in a while */ }
        }
        if (!stopped) timer = setTimeout(look, wait);
    }

    /** The boss `id` was beaten: nothing more to join. Its notice goes (the bell's and the banner), and none comes. */
    function beaten(id) {
        told.add(id);
        onGone(`boss:${id}`);
        el.querySelector(`.notice--boss[data-boss="${CSS.escape(id)}"]`)?.remove();
    }

    onWake(() => look(true));           // (the tab shown again, or the player back)
    look();
    return { look, beaten, finds, stop() { stopped = true; clearTimeout(timer); }, told };
}
