// Finding a way across the outpost. Pure: no page and no clock, so it can be tested on its own.
//
// The outpost's `walk` grid says which squares the character's feet may be on. Positions are in art
// pixels; a square is `cell` pixels wide.

/** @returns a grid to ask about: open(cx, cy) for a square, openAt(x, y) for a point in art pixels */
export function makeGrid({ cell, walk }) {
    const rows = walk.length;
    const cols = walk[0].length;
    const open = (cx, cy) => cx >= 0 && cy >= 0 && cx < cols && cy < rows && walk[cy][cx] === '1';
    return {
        cell, cols, rows, open,
        openAt: (x, y) => open(Math.floor(x / cell), Math.floor(y / cell)),
        centre: (cx, cy) => [cx * cell + cell / 2, cy * cell + cell / 2],
    };
}

/** The open point nearest to (x, y): the point itself when it is open, else the middle of the closest open square. */
export function nearestOpen(grid, x, y) {
    if (grid.openAt(x, y)) return [x, y];
    const cx = Math.floor(x / grid.cell);
    const cy = Math.floor(y / grid.cell);
    let best = null;
    let bestD = Infinity;
    // look at growing rings of squares; the first ring with an open square holds the nearest one or nearly so
    for (let r = 1; r < grid.cols + grid.rows && (best === null || r <= Math.sqrt(bestD) / grid.cell + 1); r++) {
        for (let dy = -r; dy <= r; dy++) {
            for (let dx = -r; dx <= r; dx++) {
                if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !grid.open(cx + dx, cy + dy)) continue;
                const [px, py] = grid.centre(cx + dx, cy + dy);
                const d = (px - x) ** 2 + (py - y) ** 2;
                if (d < bestD) { bestD = d; best = [px, py]; }
            }
        }
    }
    return best;
}

/**
 * The point nearest to `to` that can be walked to from `from`: `to` itself (or its nearest open point) when a
 * way leads there, else the middle of the closest square of the open ground `from` stands on (a pocket of
 * open squares no way reaches, as a strip between a field and the water, is never chosen). Null off the grid.
 */
export function nearestReachable(grid, from, to) {
    const start = nearestOpen(grid, from[0], from[1]);
    const goal = nearestOpen(grid, to[0], to[1]);
    if (!start || !goal) return null;
    const cellOf = ([x, y]) => [Math.floor(x / grid.cell), Math.floor(y / grid.cell)];
    const [sx, sy] = cellOf(start);
    const [gx, gy] = cellOf(goal);
    const key = (x, y) => y * grid.cols + x;
    const seen = new Set([key(sx, sy)]);
    const todo = [[sx, sy]];
    let best = [sx, sy];
    let bestD = Infinity;
    for (let i = 0; i < todo.length; i++) {
        const [x, y] = todo[i];
        if (x === gx && y === gy) return goal;
        const [px, py] = grid.centre(x, y);
        const d = (px - to[0]) ** 2 + (py - to[1]) ** 2;
        if (d < bestD) { bestD = d; best = [x, y]; }
        for (const [dx, dy] of NEIGHBOURS) {
            const nx = x + dx;
            const ny = y + dy;
            if (seen.has(key(nx, ny)) || !grid.open(nx, ny) || (dx && dy && (!grid.open(x + dx, y) || !grid.open(x, y + dy)))) continue;
            seen.add(key(nx, ny));
            todo.push([nx, ny]);
        }
    }
    return grid.centre(...best);
}

/** Whether the straight line from a to b stays on open squares. */
export function lineOpen(grid, a, b) {
    const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        if (!grid.openAt(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)) return false;
    }
    return true;
}

/** A queue that always hands out its smallest entry first (by the entry's [0]): a binary heap. The Forest's grid is large. */
function heap() {
    const a = [];
    return {
        get size() { return a.length; },
        push(item) {
            a.push(item);
            let i = a.length - 1;
            while (i > 0) {
                const up = (i - 1) >> 1;
                if (a[up][0] <= a[i][0]) break;
                [a[up], a[i]] = [a[i], a[up]];
                i = up;
            }
        },
        pop() {
            const top = a[0];
            const last = a.pop();
            if (a.length) {
                a[0] = last;
                let i = 0;
                for (;;) {
                    const l = i * 2 + 1;
                    const r = l + 1;
                    let m = i;
                    if (l < a.length && a[l][0] < a[m][0]) m = l;
                    if (r < a.length && a[r][0] < a[m][0]) m = r;
                    if (m === i) break;
                    [a[m], a[i]] = [a[i], a[m]];
                    i = m;
                }
            }
            return top;
        },
    };
}

const NEIGHBOURS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];

/**
 * The way from `from` to `to`, as the points to walk through in order (the last one is the goal).
 * `to` is moved to the nearest open point when it is closed. Returns [] when already there and null
 * when there is no way.
 */
export function findPath(grid, from, to) {
    const start = nearestOpen(grid, from[0], from[1]);
    const goal = nearestOpen(grid, to[0], to[1]);
    if (!start || !goal) return null;
    const cellOf = ([x, y]) => [Math.floor(x / grid.cell), Math.floor(y / grid.cell)];
    const [sx, sy] = cellOf(start);
    const [gx, gy] = cellOf(goal);
    if (sx === gx && sy === gy) return Math.hypot(goal[0] - from[0], goal[1] - from[1]) < 0.5 ? [] : [goal];

    // A* over the squares, eight ways, never cutting a closed corner
    const key = (x, y) => y * grid.cols + x;
    const cost = new Map([[key(sx, sy), 0]]);
    const cameFrom = new Map();
    const guess = (x, y) => { const dx = Math.abs(x - gx); const dy = Math.abs(y - gy); return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy); };
    const queue = heap();
    queue.push([guess(sx, sy), sx, sy]);
    let found = false;
    while (queue.size) {
        const [f, x, y] = queue.pop();
        if (x === gx && y === gy) { found = true; break; }
        const here = cost.get(key(x, y));
        if (f > here + guess(x, y) + 1e-9) continue;             // a better way to this square was found after this entry was queued
        for (const [dx, dy, step] of NEIGHBOURS) {
            const nx = x + dx;
            const ny = y + dy;
            if (!grid.open(nx, ny) || (dx && dy && (!grid.open(x + dx, y) || !grid.open(x, y + dy)))) continue;
            const next = here + step;
            if (next >= (cost.get(key(nx, ny)) ?? Infinity)) continue;
            cost.set(key(nx, ny), next);
            cameFrom.set(key(nx, ny), [x, y]);
            queue.push([next + guess(nx, ny), nx, ny]);
        }
    }
    if (!found) return null;

    const squares = [[gx, gy]];
    while (cameFrom.has(key(...squares[0]))) squares.unshift(cameFrom.get(key(...squares[0])));
    const points = squares.map(([x, y]) => grid.centre(x, y));
    points[0] = [from[0], from[1]];
    points[points.length - 1] = goal;

    // pull the string tight: from each point go straight to the farthest one that can be seen
    const out = [];
    let i = 0;
    while (i < points.length - 1) {
        let j = points.length - 1;
        while (j > i + 1 && !lineOpen(grid, points[i], points[j])) j--;
        out.push(points[j]);
        i = j;
    }
    return out;
}

/** Whether `to` can be reached from `from` at all. */
export const reachable = (grid, from, to) => findPath(grid, from, to) !== null;
