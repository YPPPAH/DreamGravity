// For the mine's tests (not a test itself): a way dug from a floor's start to its way down's room (js/game/mine.js
// mineLayout: the ladder in a small room of its own, hidden in the rock, since 2026-12-30).
import { reachedFloor, sides, isRock, hpAt } from '../js/game/mine.js';

/**
 * The way down's room of a day's floor and a way to it: { room, path, wall }. `room`: the open floor joined to the
 * ladder; `path`: the cells from the floor reached at the start to the room, the start's side first (rock to break,
 * perhaps a hidden cave on the way); `wall`: the last of them, the rock between the way and the room.
 */
export function wayToGate(lay) {
    const { g } = lay;
    const room = new Set();
    const todo = [lay.gate];
    while (todo.length) for (const j of sides(todo.pop(), g)) if (!room.has(j) && lay.kinds[j] === 'open') { room.add(j); todo.push(j); }
    const start = reachedFloor(lay, new Map());
    const prev = new Map([...start].map((i) => [i, -1]));
    const queue = [...start];
    let end = null;
    while (queue.length && end === null) {
        const i = queue.shift();
        for (const j of sides(i, g)) {
            if (prev.has(j) || lay.kinds[j] === 'wall') continue;
            prev.set(j, i);
            if (room.has(j) || j === lay.gate) { end = j; break; }
            queue.push(j);
        }
    }
    const path = [];
    for (let i = prev.get(end); i !== -1 && !start.has(i); i = prev.get(i)) path.unshift(i);
    return { room, path, wall: path[path.length - 1] };
}

/** Everybody's hits that break these cells (their rock), as the rules read them: a Map of cell -> hits. */
export const dug = (lay, cells) => new Map(cells.filter((i) => isRock(lay.kinds[i])).map((i) => [i, hpAt(lay, i)]));
