// A job's gift as shown in its pay (js/game/bonus.js): a pack with its name, some of a material (its picture, x how
// many, its name), or Stardust. The townsfolk's windows (js/ui/folk.js) and the Mountains' order board use it. (The count
// and the name are apart, so that the name is said in the player's language: one text, 'x1 Copper Ingot', was not.)
import { CARDS } from '../data/cards.js';
import { h, pix, num } from './dom.js';
import { packImg, packName } from './screens/packs.js';
import { dustIcon } from './screens/magic.js';

export function giftEl(g) {
    const [id, n] = Object.entries(g?.packs || g?.cards || {})[0] || [];
    if (g?.packs) return h('span', { class: 'mtn-order-pack', title: packName(id) }, packImg(id, 'mtn-pack-pic'), n > 1 ? `x${num(n)} ` : '', packName(id));
    if (g?.cards && CARDS[id]) return h('span', { class: 'mtn-order-pack', title: CARDS[id].name }, pix(`assets/art/${id}.png`, CARDS[id].name, 'mtn-gift-pic'), h('span', null, `x${num(n)} `, CARDS[id].name));
    if (g?.dust > 0) return h('span', { class: 'mtn-order-pack', title: 'Stardust' }, dustIcon(), h('span', null, `+${num(g.dust)}`));
    return null;
}
