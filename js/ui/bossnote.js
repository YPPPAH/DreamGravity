// The Forest's boss is out: every player hears of it, wherever they are. The page asks the server
// (bossLook, a read that changes nothing) once a minute while the game is in sight and the Forest is
// open to the player, and sooner when the next boss is due in under a minute. A boss is told of once,
// as a big banner at the top of the screen with the boss's picture and a Go button to the Forest; a
// player in the Forest already sees it there.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { bossById } from '../game/forest.js';
import { h, button, pix } from './dom.js';
import { SEASON } from './scenes.js';

const LOOK_MS = 60 * 1000;
const SHOW_MS = 12 * 1000;

/**
 * @param {{ store, ui, open: () => boolean, here: () => boolean, go: () => void, el: HTMLElement }} o
 *   open: the Forest is open to the player; here: the player is in it; go: travel there; el: where notices go
 */
export function bossNotice({ store, open, here, go, el }) {
    const told = new Set();
    let timer = 0;
    let stopped = false;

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
                h('span', null, `${name} · Lv ${T.forest.boss.level}`),
                h('span', { class: 'notice-time' }, `${mins} min left`)),
            button('Go', () => { gone(); go(); }, { cls: 'btn--go btn--big notice-go' }),
            h('button', { type: 'button', class: 'notice-x', 'aria-label': 'Hide this notice', onClick: gone }, '×'));
        el.append(note);
        setTimeout(gone, SHOW_MS);
    }

    async function look() {
        clearTimeout(timer);
        if (stopped) return;
        let wait = LOOK_MS;
        if (!document.hidden && open()) {
            try {
                const [r] = await store.request([{ type: 'bossLook' }]);
                const res = r?.result;
                if (res?.boss && !told.has(res.boss.id)) {
                    told.add(res.boss.id);
                    if (!here()) tell(res.boss, res.now);
                }
                // the next one due soon: ask just after it comes
                const soon = !res?.boss && res?.next?.start ? res.next.start - res.now + 1000 : Infinity;
                wait = Math.max(5000, Math.min(LOOK_MS, soon));
            } catch { /* offline or the server busy: asked again in a while */ }
        }
        if (!stopped) timer = setTimeout(look, wait);
    }

    document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); });
    look();
    return { look, stop() { stopped = true; clearTimeout(timer); }, told };
}
