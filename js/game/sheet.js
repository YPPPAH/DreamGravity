// A player's profile sheet: what another player sees on right-clicking them (Profile), and the player
// on right-clicking themselves. It is worked out from the save by the game of the player it is about,
// sent over the outpost's live channel (js/ui/lobby.js 'pr') and checked again on arrival by cleanSheet:
// a sheet from elsewhere is believed no further than drawing it, and nothing in it changes a save.
//
//   { v, name, look, hat?, lv, st, since,      the outfit, the player level, the Cave stage beaten, the day they started
//     b: [badge ids],                           the badges they have (BADGES)
//     w?: badge id,                             the one they wear by their name (wornBadge)
//     col: { element: creatures found },        the monster collection, by element
//     s: { fights, packs, fish, mastery, mining?, luck?, trips, crafts, hearts, best? },   their numbers (best: the dearest fish of the
//                                               rarest rarity caught; hearts: from gifts between friends, the post box; mining, luck:
//                                               the Mining and Luck levels, since 0.48.30: none in a sheet from an older game)
//     sq: [[creature, equipment, blessing]],    the squad they fight with: cards, or null for an empty slot
//     tr: [{ id, n, by? }] }                    the treasures they hold
import { HAT_NAMES } from '../data/looks.js';
import { T, RARITY } from '../data/tuning.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { profileOf, isLook, PLAIN_LOOK } from './profile.js';
import { playerLevel } from './player.js';
import { isPerfect, statKeys, isShownTreasure } from './cards.js';
import { heartsOf } from './trade.js';
import { masteryLevel, boardStats, FISH_IDS, setKey } from './fishing.js';
import { miningInfo } from './mine.js';
import { luckLevel } from './luck.js';
import { FAMILY_IDS, hasCrest } from './book.js';
import { FAMILIES } from '../data/families.js';
import { liveOff } from '../data/features.js';

export const SHEET_VERSION = 1;
const DAY = 86400000;
const HATS = Object.keys(HAT_NAMES);

const ever = (s, m) => Object.values(s.index || {}).some((ix) => ix?.[m] > 0);

// each family's crest plate
export const CREST_PLATES = { hunters: '#e0702a', wings: '#7ab8e8', sea: '#2f7fd0', shells: '#c8905a', bugs: '#6ab84a', scales: '#3a9a6a', beasts: '#8a5a30' };

/**
 * The badges, in the order they are shown: { id, name, icon, plate (its colour), has(save) }. Every one
 * is read from what the save keeps (those read from what lasts one season are kept for good in save.badges).
 */
export const BADGES = [
    { id: 'cave-boss', group: 'Bosses', name: 'Beat a Cave boss', icon: 'elder', plate: '#8a94b0', has: (s) => s.progress.cleared >= T.stage.areaSize },
    { id: 'forest-boss', group: 'Bosses', name: 'Beat a Forest boss', icon: 'elder', plate: '#4a9a3a', has: (s) => (s.forest?.claimed || []).length > 0 },
    // every fish of a water, Common to Epic (its sets: save.fishing.sets, js/game/fishing.js setKey)
    { id: 'fish-lake', group: 'Fishing', name: 'Every Lake fish', icon: 'fish', plate: '#4aa8ff', has: (s) => Object.keys(T.fishing.sets).every((r) => (s.fishing?.sets || []).includes(setKey('lake', r))) },
    { id: 'fish-river', group: 'Fishing', name: 'Every River fish', icon: 'fish', plate: '#3ab89a', has: (s) => Object.keys(T.fishing.river.sets).every((r) => (s.fishing?.sets || []).includes(setKey('river', r))) },
    // (one of the Treasure rarity or a Giant's relic, here and on the profile's shelf: not the Swift Boots, js/game/cards.js)
    { id: 'treasure', group: 'Treasure', name: 'Holds a treasure', icon: 'crown', plate: '#c9a24e', has: (s) => Object.values(s.cards).some((c) => isShownTreasure(c.id)) },
    { id: 'perfect', group: 'Collection', name: 'A perfect card', icon: 'star', plate: '#e8ecf4', has: (s) => Object.values(s.cards).some((c) => CARDS[c.id] && isPerfect(c)) },
    { id: 'golden', group: 'Collection', name: 'Found a golden card', icon: 'star', plate: '#ffd24a', has: (s) => ever(s, 'gold') },
    { id: 'rainbow', group: 'Collection', name: 'Found a rainbow card', icon: 'star', plate: 'rainbow', has: (s) => ever(s, 'rainbow') },
    { id: 'advent', group: 'Event', name: 'Every advent door', icon: 'gift-0', plate: '#c8382a', has: (s) => (s.badges || []).includes('advent') || (s.advent?.days || []).length >= T.advent.days },
    { id: 'first-winter', group: 'Event', name: 'First Winter', icon: 'edition-first-winter', plate: '#6fc3ff', has: (s) => (s.badges || []).includes('first-winter') || s.event?.id === 'winter-2026' },
    { id: 'champion', group: 'Leaderboard', name: 'First on the fishing leaderboard', icon: 'cup', plate: '#ffd24a', has: (s) => s.fishing?.first === true },
    { id: 'high-roller', group: 'Leaderboard', name: 'First on the casino leaderboard', icon: 'chip', plate: '#8a4fc8', has: (s) => s.casino?.first === true },
    { id: 'deepest', group: 'Leaderboard', name: 'Deepest of a week in the Deep', icon: 'cup', plate: '#3a6ae8', has: (s) => s.deep?.first === true },
    { id: 'deep-three', group: 'Leaderboard', name: 'Among the first three of a week in the Deep', icon: 'star', plate: '#7a8ac8', has: (s) => s.deep?.podium === true },
    // a family's page of the Library's Index all found (and its Stardust paid: js/game/book.js): the family's crest
    ...FAMILY_IDS.map((f) => ({ id: `family-${f}`, group: 'Families', name: `Every ${FAMILIES[f].name} creature`, icon: `crest-${f}`, plate: CREST_PLATES[f] || '#8a94b0', has: (s) => hasCrest(s, f) })),
    // (these came with the badges worn by the name: js/ui/badges.js. The Giant's and the town's are kept for good once
    // paid, js/game/ops.js keepBadge; before that, their letters say so)
    { id: 'giant', group: 'Bosses', name: 'Helped fell the Giant', icon: 'elder', plate: '#1f6f66', has: (s) => (s.badges || []).includes('giant') || (s.letters || []).some((l) => l?.kind === 'giantWon') },
    { id: 'forged', group: 'Collection', name: `An item at +${T.upgrade.max}`, icon: 'anvil', plate: '#5f677d', has: (s) => Object.values(s.cards).some((c) => (c.u || 0) >= T.upgrade.max) },
    { id: 'museum-first', group: 'Plaza', name: 'First to give a find to the Museum', icon: 'star', plate: '#a8406a', has: (s) => (s.museum?.firsts || []).length > 0 },
    { id: 'town-gold', group: 'Plaza', name: 'Built a town project to its gold mark', icon: 'star', plate: '#b8742a',
        has: (s) => (s.badges || []).includes('town-gold') || (s.town?.paid || 0) >= T.town.marks.length || (s.letters || []).some((l) => l?.kind === 'townMark' && l.board === T.town.marks.at(-1).id) },
];
/** The badges' groups, in the order they are shown. */
export const BADGE_GROUPS = ['Bosses', 'Fishing', 'Treasure', 'Collection', 'Families', 'Event', 'Leaderboard', 'Plaza'];
const BADGE_IDS = BADGES.map((b) => b.id);
const BADGE_BY_ID = new Map(BADGES.map((b) => [b.id, b]));
/** Whether this is a badge's id. */
export const isBadge = (id) => typeof id === 'string' && BADGE_BY_ID.has(id);
/** Whether the player of this save has the badge `id`. */
export const hasBadge = (s, id) => !!BADGE_BY_ID.get(id)?.has(s);
/**
 * The badge the player of this save wears by their name (save.badge, the wearBadge move: js/game/ops.js), while they
 * still have it and while the owner has badges on (js/data/features.js 'badges'); null for none.
 */
export const wornBadge = (s) => (isBadge(s?.badge) && !liveOff('badges') && hasBadge(s, s.badge) ? s.badge : null);

/** The creatures there are, by element: what a collection is counted out of. */
export const CREATURES_BY_ELEMENT = Object.fromEntries(T.elements.map((el) => [el, CARD_IDS.filter((id) => CARDS[id].kind === 'creature' && CARDS[id].element === el)]));

/** A card as it goes in a sheet: only what drawing it needs. */
const slim = (c) => {
    if (!c) return null;
    const out = { id: c.id, n: c.n, q: { ...c.q }, xp: Math.floor(c.xp) };
    if (c.m) out.m = c.m;
    if (c.u) out.u = c.u;
    if (c.st) out.st = c.st;                 // (a creature's stars: its level cap and stats)
    return out;
};

/** The sheet of the player of this save. */
export function sheetOf(save) {
    const p = profileOf(save);
    const s = save;
    const board = boardStats(s);
    return {
        v: SHEET_VERSION,
        name: p.name, look: p.look, ...(p.hat ? { hat: p.hat } : {}),
        lv: playerLevel(s), st: s.progress.cleared,
        since: Math.floor((s.createdAt || 0) / DAY) * DAY,          // (the day only)
        b: BADGES.filter((b) => b.has(s)).map((b) => b.id),
        ...(wornBadge(s) ? { w: wornBadge(s) } : {}),
        col: Object.fromEntries(Object.entries(CREATURES_BY_ELEMENT).map(([el, ids]) => [el, ids.filter((id) => s.index[id]?.n > 0).length])),
        s: {
            fights: (s.counters.farm || 0) + (s.counters.battle || 0) + (s.counters.forest || 0),
            packs: s.counters.pack || 0, fish: board.fish, mastery: masteryLevel(s.fishing?.xp || 0),
            mining: miningInfo(s.mining?.xp || 0).level, luck: luckLevel(s),
            trips: s.counters.expedition || 0, crafts: s.counters.craft || 0, ...(heartsOf(s) ? { hearts: heartsOf(s) } : {}),
            ...(board.bestFish ? { best: board.bestFish } : {}),
        },
        sq: s.squad.map((slot) => [slot.c, slot.e, slot.b].map((uid) => slim(uid ? s.cards[uid] : null))),
        // (the treasures and the relics alike: the profile puts each on its own shelf, js/ui/profile.js)
        tr: Object.values(s.cards).filter((c) => CARDS[c.id]?.kind === 'treasure').sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : a.n - b.n)
            .map((c) => ({ id: c.id, n: c.n, ...(c.by ? { by: c.by } : {}) })),
    };
}

// ---- reading a sheet that came from someone else: every field checked, the rest dropped
const int = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : null);
const text = (v, most) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, most) : null);
const KINDS = ['creature', 'equipment', 'blessing'];

function cleanCard(raw, kind) {
    if (!raw || typeof raw !== 'object') return null;
    const def = CARDS[raw.id];
    if (!def || def.kind !== kind) return null;
    const n = int(raw.n, 1, 1e9);
    const xp = typeof raw.xp === 'number' && Number.isFinite(raw.xp) && raw.xp >= 0 && raw.xp <= 1e12 ? Math.floor(raw.xp) : null;
    if (n === null || xp === null || !raw.q || typeof raw.q !== 'object') return null;
    const q = {};
    for (const key of statKeys(raw.id)) q[key] = int(raw.q[key], 0, 100) ?? 50;
    const out = { id: raw.id, n, q, xp, at: 0 };
    if (raw.m === 'gold' || raw.m === 'rainbow') out.m = raw.m;
    const u = int(raw.u, 1, T.upgrade.max);
    if (u && kind !== 'creature') out.u = u;
    const st = int(raw.st, 1, 1000);
    if (st && kind === 'creature') out.st = st;
    return out;
}

/** A sheet from elsewhere, made safe to draw; null when it is not a sheet at all. */
export function cleanSheet(raw) {
    if (!raw || typeof raw !== 'object' || raw.v !== SHEET_VERSION) return null;
    const name = text(raw.name, T.profile.nameMax);
    if (!name) return null;
    const stats = raw.s && typeof raw.s === 'object' ? raw.s : {};
    const count = (v) => int(v, 0, 1e12) ?? 0;
    return {
        name,
        look: isLook(raw.look) ? raw.look : PLAIN_LOOK,
        ...(HATS.includes(raw.hat) ? { hat: raw.hat } : {}),
        lv: int(raw.lv, 1, 100000) ?? 1,
        st: int(raw.st, 0, 1e6) ?? 0,
        since: int(raw.since, 0, 1e15) ?? 0,
        b: Array.isArray(raw.b) ? BADGE_IDS.filter((id) => raw.b.includes(id)) : [],
        ...(isBadge(raw.w) && Array.isArray(raw.b) && raw.b.includes(raw.w) ? { w: raw.w } : {}),
        col: Object.fromEntries(Object.entries(CREATURES_BY_ELEMENT).map(([el, ids]) => [el, Math.min(ids.length, count(raw.col?.[el]))])),
        s: {
            fights: count(stats.fights), packs: count(stats.packs), fish: count(stats.fish),
            mastery: int(stats.mastery, 1, 10000) ?? 1, trips: count(stats.trips), crafts: count(stats.crafts),
            ...(int(stats.mining, 1, 10000) ? { mining: stats.mining } : {}), ...(int(stats.luck, 1, 1e6) ? { luck: stats.luck } : {}),
            ...(count(stats.hearts) ? { hearts: count(stats.hearts) } : {}),
            ...(FISH_IDS.includes(stats.best) ? { best: stats.best } : {}),
        },
        sq: (Array.isArray(raw.sq) ? raw.sq.slice(0, 3) : []).map((slot) => KINDS.map((kind, i) => cleanCard(Array.isArray(slot) ? slot[i] : null, kind))),
        tr: (Array.isArray(raw.tr) ? raw.tr.slice(0, 60) : []).map((t) => {
            // (every treasure: the Lake's, the River's and those shaken out; only the Lake's were kept before 0.47.121)
            if (!t || CARDS[t.id]?.kind !== 'treasure' || int(t.n, 1, 1e9) === null) return null;
            const by = text(t.by, 40);
            return { id: t.id, n: t.n, ...(by ? { by } : {}) };
        }).filter(Boolean),
    };
}
