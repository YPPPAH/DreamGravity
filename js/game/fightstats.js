// What each creature did in a fight, read from the fight's events; and how even a fight was. Used by the
// server's record of how cards do (server/record.js) and by the owner's stats page (its fair test).
// Nothing here changes a fight or a save.
import { CARDS } from '../data/cards.js';
import { playOut } from './battle.js';
import { autoAction } from './ai.js';
import { evenQuality } from './cards.js';

/**
 * What every unit of a fight did: { [unit id]: { dmg, taken, heal, alive } }. dmg: health it took from the
 * other side, a burn it lit included (a burn lit by two: the last one's); taken: health it lost; heal: health
 * given back and shields put up, its own included.
 */
export function fightTally({ state, events }) {
    const units = state.units.filter(Boolean);
    const side = Object.fromEntries(units.map((u) => [u.id, u.side]));
    const out = Object.fromEntries(units.map((u) => [u.id, { dmg: 0, taken: 0, heal: 0, alive: u.hp > 0 }]));
    const shield = {};
    const burner = {};
    for (const e of events) {
        switch (e.t) {
            case 'damage': {
                const by = e.kind === 'burn' ? burner[e.unit] : e.from;
                out[e.unit].taken += e.lost;
                if (by != null && side[by] !== side[e.unit]) out[by].dmg += e.lost;
                shield[e.unit] = e.shield;
                break;
            }
            case 'heal': out[e.by].heal += e.amount; break;
            case 'shield':
                out[e.by].heal += Math.max(0, e.shield - (shield[e.unit] || 0));
                shield[e.unit] = e.shield;
                break;
            case 'status': if (e.id === 'burn') burner[e.unit] = e.by; break;
            default:
        }
    }
    return out;
}

const alike = {};
/** The designs a card is compared with: those of its kind and tier, itself among them. */
export function alikeOf(id) {
    const { kind, rarity } = CARDS[id];
    return (alike[`${kind}.${rarity}`] ||= Object.keys(CARDS).filter((x) => CARDS[x].kind === kind && CARDS[x].rarity === rarity));
}

/** A save in which each of `uids` is another card of its kind and tier, drawn by `rng`, as good, as high in level and as upgraded. */
export function swapped(save, uids, rng) {
    const cards = { ...save.cards };
    for (const uid of uids) {
        const card = cards[uid];
        if (!card) continue;
        const id = rng.pick(alikeOf(card.id));
        const q = Object.values(card.q || {});
        cards[uid] = { ...card, id, q: evenQuality(id, q.length ? q.reduce((a, b) => a + b, 0) / q.length : 50) };
    }
    return { ...save, cards };
}

/**
 * How often a side like this one wins, from 0 to 1: the fight played out `times` times by the game, each time
 * with other cards of the same kinds, tiers, levels and upgrades in their places. What a card wins above this
 * is the card's own doing, not its level's or its enemies'.
 * @param {{ save: object, uids: string[], build: (save: object) => object[], enemies: object[], rng: object, times?: number }} fight
 */
export function evenChance({ save, uids, build, enemies, rng, times = 24 }) {
    let won = 0;
    for (let i = 0; i < times; i++) {
        const sides = [build(swapped(save, uids, rng)), enemies];
        if (playOut({ seed: rng.int(0x7fffffff), sides, policies: [autoAction, autoAction] }).state.winner === 0) won++;
    }
    return won / times;
}
