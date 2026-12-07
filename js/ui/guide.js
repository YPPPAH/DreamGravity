// A first look round for a new player: a small box at the bottom of the Outpost, a step at a time, with
// a bouncing arrow over the place each step is about. Going into that place (or Next) moves it on; Skip
// ends it. It is shown only to a player of a low level who has not finished or skipped it on this device,
// and only in the Outpost (elsewhere it waits). Settings can start it again.
import { h, button } from './dom.js';
import { T } from '../data/tuning.js';
import { playerLevel } from '../game/player.js';

const KEY = 'dreamgravity.guide';            // 'done' once finished or skipped
const NEW_UP_TO = 3;                         // shown to players up to this level

const STEPS = [
    { title: 'Welcome!', text: 'Tap the ground to walk. Tap a place to go in.' },
    { place: 'chest', title: 'Chest', text: 'Your cards, squad and packs. Open your first pack here.' },
    { place: 'farm', title: 'Farm', text: 'Your squad fights here for coins and XP, even while you are away.' },
    { place: 'shop', title: 'Shop', text: 'More packs, for coins.' },
    { place: 'map', title: 'World map', text: 'Other places: the Plaza, and more as you level up.' },
    { title: 'Levels', text: () => `Your level opens new places: the Forest at ${T.player.unlocks.forest}, the Lake at ${T.player.unlocks.lake}.` },
];

const isDone = () => { try { return localStorage.getItem(KEY) === 'done'; } catch { return false; } };
const setDone = (done) => { try { if (done) localStorage.setItem(KEY, 'done'); else localStorage.removeItem(KEY); } catch { /* (private mode) */ } };

/**
 * @param {{ world: () => object, scene: () => string, places: () => object, save: () => object }} o
 *   places: the current scene's places (for where the arrow goes)
 * @returns {{ el, visited(id), place(), restart(), get step(): number }}
 */
export function createGuide({ world, scene, places, save }) {
    let step = isDone() || playerLevel(save()) > NEW_UP_TO ? -1 : 0;
    let unpin = null;
    const el = h('div', { class: 'guide', role: 'dialog', 'aria-label': 'Tutorial', hidden: true });

    function end() {
        step = -1;
        setDone(true);
        place();
    }
    function next() {
        if (step < 0) return;
        if (++step >= STEPS.length) end();
        else place();
    }
    /** Draws the box and the arrow as they stand (after a step, and after the world is drawn anew). */
    function place() {
        unpin?.();
        unpin = null;
        const s = STEPS[step];
        el.hidden = !s || scene() !== 'outpost';
        if (el.hidden) return;
        const dots = h('span', { class: 'guide-dots', 'aria-label': `Step ${step + 1} of ${STEPS.length}` },
            STEPS.map((_, i) => h('i', { class: i === step ? 'is-on' : i < step ? 'is-past' : '' })));
        el.replaceChildren(
            h('div', { class: 'guide-head' }, h('b', null, s.title), dots),
            h('p', { class: 'guide-text' }, typeof s.text === 'function' ? s.text() : s.text),
            h('div', { class: 'guide-row' },
                button('Skip', () => end(), { cls: 'guide-skip' }),
                button(step === STEPS.length - 1 ? 'Done' : 'Next', () => next(), { cls: 'btn--go guide-next' })));
        const p = s.place && places()[s.place];
        if (p?.label) unpin = world().pin([p.label[0], p.label[1] - 24], h('span', { class: 'guide-arrow', 'aria-hidden': 'true' }));
    }

    place();
    return {
        el,
        get step() { return step; },
        /** The player went into a place: the step about it is done. */
        visited(id) { if (step >= 0 && STEPS[step].place === id) next(); },
        place,
        /** From the start again (Settings). */
        restart() { setDone(false); step = 0; place(); },
    };
}
