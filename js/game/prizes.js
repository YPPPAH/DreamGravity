// The leaderboards' prizes (their numbers: js/data/tuning/prizes.js). A place's pack is drawn among the packs
// of its band, by the board, the day (or week) and the place, so it is the same for everybody and can be shown
// before it is won; a pack added to the game joins the draw by itself. A quiet day pays smaller.
import { T, RARITY } from '../data/tuning.js';
import { hashSeed, makeRng } from './rng.js';

const P = () => T.prizes;

/** How good a pack is: the average rarity order of its cards (a Mutated Pack one more; a Pack of Packs the
 * average of the packs it can hold). */
export function packRank(id) {
    const p = T.packs[id];
    if (!p) return 0;
    if (Number.isFinite(p.rank)) return p.rank;          // (one given its place: the fishing and mining packs)
    if (p.contains === 'pack') {
        const others = Object.keys(T.packs).filter((k) => T.packs[k].contains !== 'pack' && !T.packs[k].given && !T.packs[k].board);
        return others.reduce((a, k) => a + packRank(k), 0) / others.length;
    }
    const odds = Object.entries(p.odds || {});
    const all = odds.reduce((a, [, n]) => a + n, 0) || 1;
    return odds.reduce((a, [r, n]) => a + (RARITY[r]?.order ?? 0) * n, 0) / all + (p.mutation ? 1 : 0);
}

/** The packs a band can draw (none above the best allowed yet). */
// (a pack `given` by one thing only, the Lucky Pack by Luck levels, is never a prize; one of a board's own, `board`, only
// that board's: ownInBand) (js/game/uses.js reads the bands too)
export const inBand = (from, to) => Object.keys(T.packs).filter((id) => { const r = packRank(id); return !T.packs[id].given && !T.packs[id].board && r >= from && r <= to && r <= P().most; });
/** A board's own packs of a band (`family`: the board's first word, 'fishing' or 'mine'; null: every board's). */
export const ownInBand = (family, from, to) => Object.keys(T.packs).filter((id) => { const r = packRank(id); return T.packs[id].board && (family === null || T.packs[id].board === family) && !T.packs[id].given && r >= from && r <= to; });

/**
 * A place's prize: { packs: { id: 1 }, ...its chips or Stardust }.
 * @param kind 'daily' or 'weekly'; `board` the board and tab ('fishing.best', 'casino.win', 'deep'); `key` the day or week
 *   it is paid for; `place` 1..3; `of` how many were on it (null: not known, paid in full); `base` the place's fixed part
 */
export function prizeFor(kind, board, key, place, of = null, base = {}) {
    const bands = P()[kind];
    const quiet = of != null && of < P().quiet;
    const band = bands[Math.min(place - 1 + (quiet ? 1 : 0), bands.length - 1)];
    const rng = makeRng(hashSeed('prize', board, key, place));
    const up = inBand(band.to + 1e-9, band.to + 1);
    let pool = rng.next() * 100 < P().upPct && up.length ? up : inBand(band.from, band.to);
    if (!pool.length) {                    // (nothing in the band: the pack nearest to it)
        const mid = (band.from + band.to) / 2;
        pool = [Object.keys(T.packs).filter((id) => !T.packs[id].given && !T.packs[id].board && packRank(id) <= P().most).sort((a, b) => Math.abs(packRank(a) - mid) - Math.abs(packRank(b) - mid))[0]];
    }
    let pack = rng.pick(pool);
    // a board with packs of its own (the fishing and mining packs): one of them instead, in ownPct of a hundred (a draw of
    // its own, so the other packs come as they did)
    const own = ownInBand(String(board).split('.')[0], band.from, band.to);
    let mine = false;
    if (own.length) { const r = makeRng(hashSeed('prize-own', board, key, place)); if (r.next() * 100 < P().ownPct) { pack = r.pick(own); mine = true; } }
    // any board (its own not drawn): one of the fishing and mining packs of its band, in anyPct of a hundred (a draw of its own too)
    const any = mine ? [] : ownInBand(null, band.from, band.to);
    if (any.length) { const r = makeRng(hashSeed('prize-any', board, key, place)); if (r.next() * 100 < (P().anyPct || 0)) pack = r.pick(any); }
    const half = (n) => (quiet ? Math.ceil(n / 2) : n);
    return {
        packs: { [pack]: 1 },
        ...(base.chips ? { chips: half(base.chips) } : {}),
        ...(base.dust ? { dust: half(base.dust) } : {}),
        ...(base.coins ? { coins: half(base.coins) } : {}),
    };
}

/** The day whose prizes are given at the next midnight (UTC): what a daily board shows now. */
export const nextDayKey = (now) => new Date(Math.floor(now / 86400000) * 86400000 + 86400000).toISOString().slice(0, 10);
