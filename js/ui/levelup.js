// A Mining level reached, as the page tells it: 'Mining level N!' and the pictures of what it gave (T.mining.track, paid
// by js/game/minelog.js gainMiningXp), as a fishing level's is told (js/ui/waterfish.js): a bubble over the hero in the
// world (the mine, a star caught), or a toast where there is none to stand over (the order board, an answer that came
// after the player left).
import { CARDS } from '../data/cards.js';
import { h, icon, pix, num } from './dom.js';
import { packImg, packName } from './screens/packs.js';

/** Several levels' `key` ('packs' or 'cards') added up: { id: n }. */
const sumOf = (rewards, key) => {
    const out = {};
    for (const r of rewards || []) for (const [id, n] of Object.entries(r[key] || {})) out[id] = (out[id] || 0) + n;
    return out;
};

/** What levels reached gave (`rewards`: [{ packs?, cards?, coins? }]), as pictures: the packs, the cards (x how many), the
 *  coins. `cards: false` when its cards are told apart (a fishing level's are numbered: the move's own cards). */
export function rewardParts(rewards, { cards = true } = {}) {
    return [
        ...Object.entries(sumOf(rewards, 'packs')).map(([p, n]) => h('span', { title: packName(p) }, packImg(p, 'loot-pack'), n > 1 ? `x${n}` : '')),
        ...(cards ? Object.entries(sumOf(rewards, 'cards')).filter(([id]) => CARDS[id]).map(([id, n]) => h('span', { title: CARDS[id].name }, pix(`assets/art/${id}.png`, CARDS[id].name, 'loot-art'), n > 1 ? `x${n}` : '')) : []),
        ...(rewards || []).filter((r) => r.coins).map((r) => h('span', null, icon('coin', 'Coins'), ` +${num(r.coins)}`)),
    ];
}

/** A Mining level reached: its words, then what it gave. */
export const miningLevelParts = (level, rewards) => [h('span', null, `Mining level ${level}!`), ...rewardParts(rewards)];
/** The same for a toast (ui.toast takes pieces: css/mine.css .toast-loot sizes its pictures as a bubble's). */
export const miningLevelToast = (level, rewards) => [h('span', { class: 'toast-loot' }, miningLevelParts(level, rewards))];
