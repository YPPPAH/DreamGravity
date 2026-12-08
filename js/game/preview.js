// What the battle screen shows before a move is made: what the move would do to each creature, and
// who acts next. Both only read the battle; the move is tried on the copy applyAction makes, so the
// preview is exactly what will happen, the dice included (the dice are the battle's own seed).
import { applyAction } from './battle.js';

/**
 * What `action` would do, creature by creature, up to the start of the next creature's turn:
 * { [id]: { lost, healed, shield, statuses: [id], ko, strong, weak } }. Creatures it does not touch are left out.
 */
export function previewAction(state, action) {
    const { events } = applyAction(state, action);
    const out = {};
    const at = (id) => (out[id] ||= { lost: 0, healed: 0, shield: 0, statuses: [], ko: false, strong: false, weak: false });
    for (const e of events) {
        if (e.t === 'turn' || e.t === 'end') break;
        switch (e.t) {
            case 'damage': {
                const o = at(e.unit);
                o.lost += e.lost + e.absorbed;
                if (e.strong) o.strong = true;
                if (e.weak) o.weak = true;
                break;
            }
            case 'heal': at(e.unit).healed += e.amount; break;
            case 'shield': at(e.unit).shield = e.shield; break;
            case 'status': if (!at(e.unit).statuses.includes(e.id)) at(e.unit).statuses.push(e.id); break;
            case 'death': at(e.unit).ko = true; break;
            default: break;
        }
    }
    return out;
}

/** The ids of the next `n` creatures to act, the one acting now first. The fallen are skipped. */
export function upcoming(state, n = 6) {
    if (state.winner != null || !state.order?.length) return [];
    const out = [];
    const len = state.order.length;
    const start = Math.max(0, state.ptr);
    for (let i = 0; out.length < n && i < len * n; i++) {
        const id = state.order[(start + i) % len];
        if (state.units[id]?.hp > 0) out.push(id);
    }
    return out;
}
