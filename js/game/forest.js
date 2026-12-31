// The Forest: wild creatures in spots that every player shares, fought 1 against 1 with one creature
// the player brings, and now and then a boss in the middle that a party of players fights together.
//
// Shared things are decided so that every browser and the server agree without asking each other:
//   - the creature in a spot comes from the spot's number and `gen`, how often that spot has been
//     fought (the server keeps `gen` and when the spot was last fought: js/game/forest.js knows nothing
//     of the database);
//   - when a boss is out is kept by the server: one record { n, start, cut } of the last boss (its number,
//     when it came, and how much the wins since took off the wait for the next: bossTurn);
//   - a boss fight comes from the boss, the attempt and the units of the party, in the order they joined.
// Numbers are in T.forest (js/data/tuning.js).
import { T, RARITY } from '../data/tuning.js';
import { CARDS, CARD_IDS } from '../data/cards.js';
import { hashSeed, makeRng } from './rng.js';
import { wildUnit, unitOf, mint, serialGiver, countOf, cardLevel } from './cards.js';
import { playOut } from './battle.js';
import { autoAction } from './ai.js';
import { stageInfo } from './stages.js';
import { playerLevel } from './player.js';
import { withTreasures } from './event.js';
import { shopLevel } from './shop.js';


/** The spots, in order: [{ spot, ring }]. Spot numbers count from 0, the outer ring first. */
export const SPOTS = T.forest.rings.flatMap((ring, r) => Array.from({ length: ring.spots }, () => r)).map((ring, spot) => ({ spot, ring }));

const byTier = {};
for (const id of CARD_IDS) {
    const def = CARDS[id];
    if (def.kind === 'creature' && !def.run) (byTier[def.rarity] ||= []).push(id);          // (the fish run's own are not wild here)
}

/** How much stronger than fresh cards a wild creature of level L is (the inverse of wildUnit's level). */
export const levelMult = (L) => 1 + (L - 1) * T.level.statPct / 100;

/** The first stage whose enemies are at least level L: what a fight at that level is worth. */
export function stageOfLevel(L) {
    let n = 1;
    while (n < 500 && stageInfo(n).level < L) n++;
    return n;
}

function pickTier(rng, tiers) {
    const names = Object.keys(tiers).filter((r) => byTier[r]?.length);
    return names[rng.weighted(names.map((r) => tiers[r]))];
}

/**
 * The wild creature that stands in a spot at its `gen`: { spot, gen, ring, id, level, unit }.
 * The same for everybody.
 */
export function wildAt(spot, gen) {
    const at = SPOTS[spot];
    if (!at || !Number.isInteger(gen) || gen < 0) return null;
    const ring = T.forest.rings[at.ring];
    const rng = makeRng(hashSeed('forest', spot, gen));
    const tier = pickTier(rng, ring.tiers);
    const id = rng.pick(byTier[tier]);
    const [lo, hi] = ring.levels;
    const level = lo + Math.floor(rng.next() * (hi - lo + 1));
    return { spot, gen, ring: at.ring, id, level, unit: wildUnit(id, levelMult(level)) };
}

/** The creatures of the night of a tier (T.night.life.forest.pool): those of them that are wild creatures of that tier. */
export const nightPool = (tier) => (T.night.life?.forest.pool[tier] || []).filter((id) => byTier[tier]?.includes(id));

/**
 * The levels [lo, hi] of a ring's wild creatures for a player whose Forest creature is level `L` (0: none, or not known):
 * the ring's `levels`, or for a ring that `follow`s the creature, from `under` below it to `over` above it, never lower.
 */
export function ringLevels(ring, L = 0) {
    const r = T.forest.rings[ring];
    if (!r) return null;
    const [lo, hi] = r.levels, f = r.follow;
    return f && L > 0 ? [Math.max(lo, L - f.under), Math.max(hi, L + f.over)] : [lo, hi];
}

/**
 * The wild creature that jumps out of the tall grass at a save's `no`-th Forest fight, in a ring:
 * { spot: null, gen: no, ring, id, level, unit }, or null. Only the save's own: nobody else sees it.
 * At `night` (js/game/night.js nightLife) it is one of the night's creatures of its tier, and says so (`night`).
 * `L`: the level of the creature the player brings (buddyLevel), for a ring that follows it (ringLevels).
 */
export function grassWild(seed, no, ring, night = false, L = 0) {
    const r = T.forest.rings[ring];
    if (!r || !Number.isInteger(no) || no < 0) return null;
    const rng = makeRng(hashSeed(seed, 'forest-grass', no));
    const tier = pickTier(rng, r.tiers);
    const dark = night ? nightPool(tier) : [];
    const id = rng.pick(dark.length ? dark : byTier[tier]);
    const [lo, hi] = ringLevels(ring, L);
    const level = lo + Math.floor(rng.next() * (hi - lo + 1));
    return { spot: null, gen: no, ring, id, level, unit: wildUnit(id, levelMult(level)), ...(dark.length ? { night: true } : {}) };
}

/**
 * What a spot holds now, from the shared record of it: `rec` is { gen, back } (back: when its creature
 * stands again; 0 when it never was fought), or nothing for a spot never fought.
 * @returns the wild creature, or null while the spot is empty
 */
export function standing(spot, rec, now) {
    const gen = rec?.gen ?? 0;
    if ((rec?.back ?? 0) > now) return null;
    return wildAt(spot, gen);
}

/** The creature a save brings to the Forest, with what it carries: { c, e, b } (uids), or null. */
export function buddyOf(save, away = []) {
    const owned = (uid) => uid && save.cards[uid] && CARDS[save.cards[uid].id].kind === 'creature' && !away.includes(uid);
    const c = owned(save.forest?.buddy) ? save.forest.buddy : save.squad.map((slot) => slot.c).find(owned) || null;
    if (!c) return null;
    // what it carries: as in the squad, or else as in the first team that has it
    const teams = [save.squad, ...save.teams.filter(Boolean)];
    const slot = teams.flat().find((x) => x.c === c);
    const has = (uid) => (uid && save.cards[uid] ? uid : null);
    return { c, e: has(slot?.e), b: has(slot?.b) };
}

/** The level of the creature a save brings to the Forest (cardLevel), or 0 with none. */
export function buddyLevel(save, away = []) {
    const b = buddyOf(save, away);
    return b ? cardLevel(save.cards[b.c]) : 0;
}

/** The battle unit of a save's Forest creature, or null. */
export function buddyUnit(save, away = []) {
    const b = buddyOf(save, away);
    return b ? withTreasures(unitOf(save.cards[b.c], save.cards[b.e] || null, save.cards[b.b] || null), save) : null;
}

/** A chance in % ({ pct, perLevel, min }) for a creature `over` levels above the wild one it beat (below it: as even). */
export const fallingPct = (rule, over) => Math.max(rule.min, rule.pct - rule.perLevel * Math.max(0, over));

// (the material a win over a creature of an element may give, and those a boss win gives: js/game/uses.js reads them too)
export const materialOf = (element) => CARD_IDS.find((id) => CARDS[id].kind === 'material' && !CARDS[id].wild && CARDS[id].element === element);
export const MATERIALS = CARD_IDS.filter((id) => CARDS[id].kind === 'material' && CARDS[id].rarity === 'junk' && !CARDS[id].wild);      // (an event's material comes from its shop only)

/** The pack chance of a win over a creature of the night: the day's times T.night.life.forest.packPct %. */
export const nightPack = () => { const k = T.night.life.forest.packPct / 100, P = T.forest.pack; return { pct: P.pct * k, perLevel: P.perLevel * k, min: P.min * k }; };

/** The pack a win over a wild creature of `level` gives by day (T.forest.packs): the name of its band at night too. */
export const dayPackOf = (level) => T.forest.packs.find((p) => level < p.below).pack;

/**
 * Which pack a win at night gives, as weights (the owner's word 2026-12-25: spread over all the creature packs, by the
 * player's level and the wild creature's): T.night.life.forest.packOdds of the band whose day pack is `day`; a pack the
 * Shop does not sell yet at the player's `level` (T.shop.from; a mutated pack goes with its plain one) is left out, and
 * its share goes to the day pack, which is always there. @returns [[pack, weight]], the band's order
 */
export function nightPackOdds(day, level) {
    const odds = T.night.life?.forest.packOdds?.[day] || {};
    const out = new Map([[day, 0]]);
    let left = 0;
    for (const [id, w] of Object.entries(odds)) {
        if (!(w > 0) || !T.packs[id]) continue;
        if (id === day || level >= shopLevel(T.packs[id].of || id)) out.set(id, (out.get(id) || 0) + w);
        else left += w;
    }
    out.set(day, out.get(day) + left);
    const list = [...out].filter(([, w]) => w > 0);
    return list.length ? list : [[day, 1]];
}

/** The pack a won fight at night gives a save (its `no`-th Forest fight): one of nightPackOdds by its level, with
 *  dice of its own, so what else the fight gives is as by day. */
function nightPackFor(save, day, no, base = save.seed) {
    const odds = nightPackOdds(day, playerLevel(save));
    return odds[makeRng(hashSeed(base, 'forest-night-pack', no)).weighted(odds.map(([, w]) => w))][0];
}

/**
 * A fight with the wild creature in a spot: who fought and what it won. Pure: it is the same on the
 * server and here. `no` is the save's own count of Forest fights, so a save never sees the same dice twice.
 * `seed`: what its dice come from (the save's seed; a fight in the tall grass, the move's dice: diceSeed in
 * js/game/ops.js, so that a page cannot work out which grass to walk in).
 * @returns {{ seed, sides, won, coins, pack, charm, junk: string[], cards: object[], serials, xp, stage }}
 */
export function forestFight({ save, wild, unit, no, serials, given = null, now, seed: base = save.seed }) {
    const seed = hashSeed(base, 'forest', no);
    const sides = [[unit], [wild.unit]];
    const { state } = playOut({ seed, sides, policies: [autoAction, autoAction] });
    const won = state.winner === 0;
    const out = { seed, sides, won, coins: 0, pack: null, charm: false, junk: [], cards: [], serials, xp: 0, stage: stageOfLevel(wild.level) };
    if (!won) return out;
    const F = T.forest;
    const rng = makeRng(hashSeed(base, 'forest-loot', no));
    const over = unit.level - wild.level;
    out.coins = Math.round(F.coinBase + F.coinPerLevel * wild.level);
    if (rng.next() * 100 < fallingPct(F.junk, over)) out.junk.push(materialOf(CARDS[wild.id].element));
    if (rng.next() * 100 < fallingPct(wild.night ? nightPack() : F.pack, over)) {
        const day = dayPackOf(wild.level);
        out.pack = wild.night ? nightPackFor(save, day, no, base) : day;          // (at night: any creature pack, nightPackOdds)
    }
    // a Forge Charm card: dice of its own, so what else a fight gives is as it was before charms
    out.charm = makeRng(hashSeed(base, 'forest-charm', no)).next() * 100 < fallingPct(F.charm, over);
    const giver = serialGiver(serials, given);
    out.cards = [...out.junk, ...(out.charm ? [T.upgrade.charm] : [])].map((id) => mint(id, rng, giver.next(countOf(id)), now));
    out.serials = giver.counters;
    return out;
}

/** The designs a Forest fight will create, in order, so their numbers can be fetched first. */
export const forestCounts = (args) => forestFight({ ...args, serials: {}, given: null, now: 0 }).cards.map((c) => countOf(c.id, c.m));

// ------------------------------------------------------------------ the boss

/** A boss by its id ('b' and its number): { id, cardId }, or null. Which creature it is comes from the number. */
export function bossById(id) {
    const m = /^b(\d{1,9})$/.exec(String(id));
    if (!m) return null;
    const rng = makeRng(hashSeed('forest-boss', Number(m[1])));
    return { id: String(id), cardId: rng.pick(byTier[pickTier(rng, T.forest.boss.tiers)]) };
}

/** When the boss after the record's is due: `gapMs` after it went, less what wins cut, `minGapMs` at least. */
export function bossDue(rec) {
    const B = T.forest.boss;
    return rec.start + B.ms + Math.max(B.minGapMs, B.gapMs - rec.cut);
}

/**
 * The server's record of the last boss ({ n, start, cut }, or null before the first) as it stands at
 * `now`: when the next is due, it comes (at the time it was due, or now when nobody looked for all the
 * time it would have stood), with nothing cut yet. tools/supabase/schema.sql's forest_boss_turn does
 * the same.
 */
export function bossTurn(rec, now) {
    const B = T.forest.boss;
    const r = rec || { n: 0, start: now - B.ms - B.gapMs, cut: 0 };
    const due = bossDue(r);
    if (now < due) return r;
    return { n: r.n + 1, start: now < due + B.ms ? due : now, cut: 0 };
}

/** The boss of a record: { id, cardId, start, end }; null before the first. */
export const bossOf = (rec) => (rec?.n > 0 ? { ...bossById(`b${rec.n}`), start: rec.start, end: rec.start + T.forest.boss.ms } : null);

/** The boss to tell about at `now`: out, or gone less than `lingerMs` ago (its last fight is still to be seen), or null. */
export function bossShown(rec, now) {
    const b = bossOf(rec);
    return b && now >= b.start && now < b.end + T.forest.boss.lingerMs ? b : null;
}

/** The boss that is out at `now` by the record (already turned to `now`), or null. */
export function bossAt(rec, now) {
    const b = bossOf(rec);
    return b && now >= b.start && now < b.end ? b : null;
}

/** The boss as a battle unit: an Elder, made stronger still so it takes a party. */
export function bossUnit(boss) {
    const B = T.forest.boss;
    const unit = wildUnit(boss.cardId, levelMult(B.level), { elder: true });
    unit.maxHp = Math.round(unit.maxHp * B.healthPct / 100);
    unit.dmg = Math.round(unit.dmg * B.damagePct / 100);
    unit.level = B.level;
    return unit;
}

/**
 * How the attempts on a boss stand, from who joined: `joins` is [{ attempt, user, name, unit, at }] in
 * any order. Each attempt: { attempt, members (in the order they joined), startsAt (null: not yet
 * settled), started, won (null until started) }. A party still gathering when the boss's time is up
 * (`boss.end`; unknown for a boss looked up by its id alone) starts then, if it is two at least: one alone never
 * fights the boss.
 * @returns {{ attempts: object[], beaten: boolean, open: number }} `open` is the attempt a player who
 *   joins now goes into
 */
export function bossState(boss, joins, now) {
    const B = T.forest.boss;
    const by = {};
    for (const j of joins) (by[j.attempt] ||= []).push(j);
    const attempts = Object.keys(by).map(Number).sort((a, b) => a - b).map((attempt) => {
        const members = by[attempt].sort((a, b) => a.at - b.at || (a.user < b.user ? -1 : 1)).slice(0, B.party);
        let startsAt = members.length >= B.party ? members[B.party - 1].at : members.length >= 2 ? members[1].at + B.waitMs : null;
        if (members.length >= 2 && boss.end != null && startsAt > boss.end) startsAt = boss.end;
        const started = startsAt != null && now >= startsAt;
        const won = started ? bossFight(boss, attempt, members.map((m) => m.unit)).won : null;
        return { attempt, members, startsAt, started, won };
    });
    const beaten = attempts.some((a) => a.won);
    const last = attempts[attempts.length - 1];
    const open = !last ? 0 : last.started ? last.attempt + 1 : last.attempt;
    return { attempts, beaten, open };
}

/** The fight of one attempt on a boss: the same for everybody who looks. */
export function bossFight(boss, attempt, units) {
    const seed = hashSeed('forest-boss', boss.id, attempt);
    const sides = [units.slice(0, T.forest.boss.party), [bossUnit(boss)]];
    const r = playOut({ seed, sides, policies: [autoAction, autoAction] });
    return { seed, sides, won: r.state.winner === 0, events: r.events };
}

/** What a won boss fight gives one of its party. Pure. @returns {{ pack, coins, cards, serials, xp, stage }} */
export function bossLoot({ save, boss, attempt, serials, given = null, now }) {
    const B = T.forest.boss;
    const rng = makeRng(hashSeed(save.seed, 'forest-boss-loot', boss.id, attempt));
    const pack = rng.next() * 100 < B.rarerPct ? B.rarer : B.pack;
    const giver = serialGiver(serials, given);
    const ids = Array.from({ length: B.junk }, () => rng.pick(MATERIALS));
    const cards = ids.map((id) => mint(id, rng, giver.next(countOf(id)), now));
    return { pack, coins: B.coins, cards, serials: giver.counters, stage: stageOfLevel(B.level) };
}

export const bossCounts = (args) => bossLoot({ ...args, serials: {}, given: null, now: 0 }).cards.map((c) => countOf(c.id, c.m));

/** Whether a rarity has creatures to stand in the Forest (for the checks). */
export const tierHasCreatures = (r) => Boolean(byTier[r]?.length) && Boolean(RARITY[r]);
