// The Mining level (the rack of pickaxes by the mine: 'picks' in js/data/mountains.js): its level and how far to the
// next, what the next level gives, and every level's rewards down a timeline (T.mining.track, paid as the level is
// reached: js/game/minelog.js gainMiningXp), with the pickaxes the tool shed makes from their levels and the floor
// below at its level. Its tabs and rows are the Fishing level's (js/ui/screens/fishing.js fishMasteryScreen); mining
// has no perks to show (no big numbers).
import { T } from '../../data/tuning.js';
import { CARDS } from '../../data/cards.js';
import { miningInfo } from '../../game/mine.js';
import { PICK_IDS } from '../../game/pickaxes.js';
import { designEl } from '../card.js';
import { h, icon, num } from '../dom.js';
import { packImg, packName } from './packs.js';
import { pickCard } from './mountains.js';

/** The Mining level stand. */
export function miningLevelScreen(ui) {
    const s = ui.store.save;
    const m = miningInfo(s.mining?.xp);
    const tab = ui.route[1] === 'all' ? 'all' : 'now';
    const levels = rewardLevels();
    const next = levels.find((lv) => lv > m.level);
    const pct = (x) => `${Math.round(x)}%`;
    // where the player stands on the timeline; the tab opens scrolled to it (not when it is only drawn anew)
    const you = h('div', { class: 'mr-you' }, h('span', { class: 'mr-dot' }), h('span', { class: 'mr-you-tag' }, icon('mxp', ''), ` You: Level ${num(m.level)}`));
    if (tab === 'all') {
        if (!allLive) requestAnimationFrame(() => you.isConnected && you.scrollIntoView({ block: 'center' }));
        allLive++;
    }
    const seg = (id, label) => h('button', { type: 'button', class: `seg-b ${tab === id ? 'is-on' : ''}`, onClick: () => ui.go(id === 'all' ? 'picks/all' : 'picks') }, label);
    return {
        el: h('section', { class: 'screen fishmastery minelevel' },
            h('div', { class: 'seg' }, seg('now', 'Level'), seg('all', 'All rewards')),
            tab === 'all'
                // every level that brings something, down a timeline: green up to the player, who is marked on it
                ? h('div', { class: 'mr-line' }, levels.flatMap((lv, i) => [
                    m.level >= (levels[i - 1] || 0) && m.level < lv ? you : null,
                    levelRow(lv, m.level)]), m.level >= levels[levels.length - 1] ? you : null)
                : [
                    h('div', { class: 'panel mastery-top' },
                        h('span', { class: 'mastery-lv' }, h('small', null, 'Level'), h('b', null, num(m.level))),
                        h('div', { class: 'mastery-bar' }, h('div', { class: 'xp-bar' }, h('div', { class: 'xp-fill', style: { width: m.max ? '100%' : pct(m.into * 100 / m.need) } })),
                            h('span', { class: 'mastery-n' }, m.max ? 'Max' : `${num(m.into)} / ${num(m.need)}`))),
                    // the next level that brings something: all of it
                    next ? h('div', { class: 'mastery-next' }, levelRow(next, m.level, 'Next')) : null,
                ]),
        unmount() { if (tab === 'all') allLive--; },
    };
}
let allLive = 0;               // (timeline screens on the page: one drawn anew while another shows does not scroll)

/** The floor below the first that opens at a level (T.mining.floors), or null. */
const floorAt = (lv) => Object.entries(T.mining.floors || {}).find(([, f]) => f.level === lv)?.[0] ?? null;

/** The Mining levels that bring something: a reward (T.mining.track), a pickaxe the tool shed makes from then on, or a
 *  floor below. */
function rewardLevels() {
    const M = T.mining;
    return [...new Set([...Object.keys(M.track || {}).map(Number), ...PICK_IDS.map((id) => T.pickaxes.tiers[id].level || 1), ...Object.values(M.floors || {}).map((f) => f.level)])]
        .filter((lv) => lv > 1).sort((a, b) => a - b);
}

/** What a Mining level brings, as cards: its packs and materials (x how many), then the pickaxe it opens at the tool shed. */
function levelThings(lv) {
    const r = T.mining.track?.[lv] || {};
    const out = [];
    for (const [p, n] of Object.entries(r.packs || {})) {
        out.push(h('div', { class: 'mr-pack', title: packName(p) }, packImg(p), n > 1 ? h('span', { class: 'held-n' }, `x${n}`) : null, h('span', { class: 'held-name' }, packName(p))));
    }
    for (const [id, n] of Object.entries(r.cards || {})) out.push(designEl(CARDS[id], { note: n > 1 ? `x${n}` : '' }));
    for (const id of PICK_IDS) if ((T.pickaxes.tiers[id].level || 1) === lv) out.push(pickCard(id));
    return out;
}

/** A level's row: its tag, the floor it opens (the mine's own mark of a floor: a little shaft and its number) and a
 *  tick once reached, over the cards it brings. */
function levelRow(lv, level, label = '') {
    const got = lv <= level;
    const floor = floorAt(lv);
    const things = levelThings(lv);
    return h('div', { class: `fish-row mr-row ${got ? 'is-got' : ''} ${things.length ? '' : 'is-coins'}`.trim(), data: { level: lv } },
        h('span', { class: 'mr-dot' }),
        h('div', { class: 'mr-body' },
        h('div', { class: 'fish-row-head' },
            h('span', { class: 'odds-tag fish-row-tag mr-tag' }, label ? `${label}: Level ${lv}` : `Level ${lv}`),
            floor ? h('span', { class: 'fish-set mine-hud-floor' }, h('span', { class: 'mine-hud-shaft', 'aria-hidden': 'true' }), `Floor ${floor}`) : null,
            got ? h('b', { class: 'fish-set-tick' }, '✓') : null),
        things.length ? h('div', { class: 'fish-cards' }, things) : null));
}
