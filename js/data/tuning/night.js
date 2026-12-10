// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// Night (js/game/night.js): from `from` o'clock to `to` o'clock in `zone` (Paris), the same for every player. The
// outdoor maps go dark and their lamps and fires glow. The Plaza's night market opens then, with
// `offers` things of `pool` for coins, new every night (picked by `weight`), `limit` of each a night.
// kind: pack (the pack `pack`), item (one of T.items), card (one `card`).
export const night = {
    zone: 'Europe/Paris',
    from: 20,
    to: 6,
    // the night market: 1 to 5 things a night (`count`, by `countWeights`), each one of a kind and dear,
    // one of each per player a night. A thing with `pick` is tonight's card of that kind and rarity, the same
    // for everybody (and `m`: golden or rainbow). (No treasure: one sells for a million coins.) The Epic things
    // cost several days of a player's coins (about 5,000 a day by level 20), never more than a week.
    market: {
        count: [1, 2, 3, 4, 5],
        countWeights: [1, 2, 3, 2, 1],
        pool: [
            { id: 'mutated_epic', kind: 'pack', pack: 'mutated_epic', coins: 15000, limit: 1, weight: 3 },
            { id: 'pack_of_packs', kind: 'pack', pack: 'pack_of_packs', coins: 9000, limit: 1, weight: 2 },
            { id: 'golden_epic', kind: 'card', pick: { kind: 'creature', rarity: 'epic' }, m: 'gold', coins: 20000, limit: 1, weight: 2 },
            { id: 'rainbow_epic', kind: 'card', pick: { kind: 'creature', rarity: 'epic' }, m: 'rainbow', coins: 35000, limit: 1, weight: 1 },
            { id: 'epic_material', kind: 'card', pick: { kind: 'material', rarity: 'epic' }, coins: 5000, limit: 1, weight: 2 },
            { id: 'feast', kind: 'item', item: 'feast', coins: 4000, limit: 1, weight: 2 },
            { id: 'mutated_advanced', kind: 'pack', pack: 'mutated_advanced', coins: 6000, limit: 1, weight: 2 },
            // (a Superior sells for more than an Epic: a rainbow one up to 21,185 coins at its top level)
            { id: 'golden_superior', kind: 'card', pick: { kind: 'creature', rarity: 'superior' }, m: 'gold', coins: 10000, limit: 1, weight: 2 },
            { id: 'rainbow_superior', kind: 'card', pick: { kind: 'creature', rarity: 'superior' }, m: 'rainbow', coins: 24000, limit: 1, weight: 1 },
            { id: 'hunters_stew', kind: 'item', item: 'hunters_stew', coins: 2500, limit: 1, weight: 2 },
        ],
    },
};
