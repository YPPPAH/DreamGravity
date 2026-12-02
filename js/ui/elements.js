// The element wheel: who beats whom, drawn instead of written.
import { T } from '../data/tuning.js';
import { elementLine, beatenBy } from '../game/describe.js';
import { h, pix, icon } from './dom.js';

const SPOTS = ['left', 'top', 'right', 'bottom'];     // going round clockwise, each beats the next
const ARROWS = ['ne', 'se', 'sw', 'nw'];              // the arrow from each spot to the next one

/** The elements in the order they beat each other. */
function cycle() {
    const order = [T.elements[0]];
    while (!order.includes(T.beats[order.at(-1)])) order.push(T.beats[order.at(-1)]);
    return order;
}

const times = (pct) => `x${pct / 100}`;

/**
 * A diamond of the four elements with an arrow from each one to the one it beats. `me` is ringed:
 * the arrow to what it beats is green, the arrow from what beats it is red, and the key beside the
 * diamond gives the damage it deals to those two.
 */
export function elementWheel(me) {
    const order = cycle();
    if (order.length !== SPOTS.length || order.length !== T.elements.length) return h('p', { class: 'plain soft' }, elementLine(me));
    const prey = T.beats[me];
    const threat = beatenBy(me);
    const ring = h('div', { class: 'wheel-ring' });
    order.forEach((el, i) => {
        const role = el === me ? 'is-me' : el === prey || el === threat ? '' : 'is-off';
        const arrow = el === me ? 'arrow-strong' : el === threat ? 'arrow-weak' : 'arrow';
        ring.append(
            pix(`assets/icon/el-${el}-lg.png`, '', `wheel-el wheel-el--${SPOTS[i]} ${role}`),
            pix(`assets/icon/${arrow}.png`, '', `wheel-arrow wheel-arrow--${ARROWS[i]} ${arrow === 'arrow' ? 'is-off' : ''}`));
    });
    const row = (cls, pct, el) => h('span', { class: `wheel-row ${cls}` }, 'vs ', icon(`el-${el}-lg`, ''), ` ${times(pct)}`);
    return h('div', { class: 'wheel', role: 'img', 'aria-label': elementLine(me) },
        ring,
        h('div', { class: 'wheel-key', 'aria-hidden': 'true' }, row('wheel-row--strong', T.strongPct, prey), row('wheel-row--weak', T.weakPct, threat)));
}

/** A row of element symbols, for where a sentence would otherwise list their names. */
export const elementIcons = (elements) => elements.map((el) => icon(`el-${el}-lg`, T.elementNames[el]));
