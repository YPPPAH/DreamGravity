// Where the River's campfire and drying shed are upgraded: the cook beside the campfire (the place `fireup`, named
// Cook) and the sawhorse beside the shed (tools/art/riverups.py). A tap there opens a small menu (js/ui/profile.js openMenu): what the next
// upgrade unlocks (under Unlocks, on green), each card it takes (under Costs, held/needed), and Upgrade. The rules: js/game/river.js panNext / rackNext.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { panNext, rackNext } from '../game/river.js';
import { openMenu } from './profile.js';
import { num } from './dom.js';

const R = () => T.fishing.river;
const PLACES = {
    fireup: { name: 'Campfire', next: panNext, op: 'panAdd', ups: () => R().cookUps.length, done: (s) => s.river?.panUp || 0, opens: (id) => T.items[id].name, pic: (id) => `assets/art/gear-${id}.png` },
    shedup: { name: 'Drying shed', next: rackNext, op: 'rackAdd', ups: () => R().shed.ups.length, done: (s) => s.river?.rackUp || 0, opens: (id) => CARDS[R().shed.dry[id].to].name, pic: (id) => `assets/art/${R().shed.dry[id].to}.png` },
};
export const isRiverUp = (id) => Object.hasOwn(PLACES, id);

/** The place's line under its name on the map: how far it is upgraded; ready (the alert mark) when the next can be paid. */
export function riverUpStatus(save, id) {
    const p = PLACES[id];
    const nx = p.next(save);
    if (!nx) return { status: 'Upgraded all the way' };
    return nx.ok ? { status: 'Upgrade ready', plate: { mark: 'alert' } } : { status: `${p.done(save)}/${p.ups()} upgrades` };
}

/** The small menu, by the place's picture on the screen. */
export function riverUpMenu(ui, id) {
    const p = PLACES[id];
    const s = ui.store.save;
    const nx = p.next(s);
    const at = document.querySelector(`.place[data-place="${id}"]`)?.getBoundingClientRect();
    const x = at ? at.right + 4 : innerWidth / 2, y = at ? at.top : innerHeight / 3;
    if (!nx) { openMenu(x, y, [{ label: 'Upgraded all the way' }], p.name, 'pmenu--big'); return; }
    const pic = (cid) => (s.index[cid] ? `assets/art/${cid}.png` : `assets/sil/${cid}.png`);
    openMenu(x, y, [
        { head: 'Unlocks', kind: 'unlock' },
        ...nx.opens.map((oid) => ({ label: p.opens(oid), pic: p.pic(oid), note: 'New', ok: true, kind: 'unlock' })),
        { head: 'Costs', kind: 'cost' },
        ...nx.needs.map((n) => ({ label: CARDS[n.id].name, pic: pic(n.id), note: `${num(n.have)}/${num(n.need)}`, ok: n.have >= n.need, kind: 'cost' })),
        { label: 'Upgrade', go: true, off: !nx.ok, run: () => ui.act({ type: p.op }) },
    ], `${p.name} upgrade ${p.done(s) + 1}/${p.ups()}`, 'pmenu--big');
}
