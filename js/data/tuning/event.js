// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.
// One file a feature, so that features built side by side do not change the same lines.

// The event of a season (js/game/event.js): its currency, gifts, shop and what is left at its end.
//   gifts     lie about in `slots` places of each scene at once, shared by every player: the first to
//             reach one takes it, and `respawnMs` later another lies in that slot, somewhere else.
//             Each holds `flakes` (from, to) of the currency.
//   boss      the currency each winner of the Forest boss gets on top of its loot, in the event
//   coinsPer  what each one left at the event's end becomes, in coins
//   dealPct   the day's deal: one thing of the shop at this % of its price, the same for everyone
//   shop      in order: `price` in the currency, `limit` how many one player may buy in one week of the
//             event (a week starts on Monday at midnight UTC, as the day's deal: none, any number); no level is asked for, not even for packs. kind: pack (the pack `pack`), card (one `card`), material (one of
//             an element the player picks), item (one of T.items), hat (the Santa hat, worn at once)
export const event = {
    winter: {
        name: 'Winter',
        currency: 'Snowflakes',
        gifts: { slots: { outpost: 3, plaza: 4, forest: 8, lake: 4, river: 4, mountains: 3 }, respawnMs: 10 * 60 * 1000, flakes: [3, 7] },
        boss: 60,
        coinsPer: 3,
        dealPct: 50,
        shop: [
            { id: 'mutated', kind: 'pack', pack: 'mutated', price: 60, limit: 5 },
            { id: 'mutated_beginner', kind: 'pack', pack: 'mutated_beginner', price: 100, limit: 3 },
            { id: 'mutated_advanced', kind: 'pack', pack: 'mutated_advanced', price: 200, limit: 2 },
            { id: 'mutated_epic', kind: 'pack', pack: 'mutated_epic', price: 400, limit: 1 },
            { id: 'starter', kind: 'pack', pack: 'starter', price: 20 },
            { id: 'beginner', kind: 'pack', pack: 'beginner', price: 30 },
            { id: 'advanced', kind: 'pack', pack: 'advanced', price: 60 },
            { id: 'epic', kind: 'pack', pack: 'epic', price: 120 },
            { id: 'materials', kind: 'pack', pack: 'materials', price: 40 },
            { id: 'candy_cane', kind: 'card', card: 'candy_cane', price: 25 },
            { id: 'hat', kind: 'hat', hat: 'santa', price: 150, limit: 1 },
            { id: 'compass', kind: 'item', item: 'compass', price: 250, limit: 1 },
            { id: 'cocoa', kind: 'item', item: 'cocoa', price: 30 },
            { id: 'fury', kind: 'item', item: 'fury', price: 40 },
            { id: 'luck', kind: 'item', item: 'luck', price: 40 },
            { id: 'study', kind: 'item', item: 'study', price: 40 },
        ],
    },
};

// The advent calendar, open while the season is winter: each of the first `days` days of `month` has
// a door, which can be opened on its day or any later day of the season: after the last door, missed doors stay open
// until the winter season ends (the user, 2026-12-24); from level 10, as the Market (T.player.unlocks). It holds one of `packs`:
// in how many doors of a hundred each pack is: every pack of creatures as likely (the user's wish,
// 2026-12-10). The calendar does not show them.
export const advent = {
    month: 12,
    days: 24,
    packs: { starter: 12.5, beginner: 12.5, advanced: 12.5, epic: 12.5, mutated: 12.5, mutated_beginner: 12.5, mutated_advanced: 12.5, mutated_epic: 12.5 },
};

// The big present in front of the Plaza's Christmas tree (the owner's ask, 2026-12-25; js/game/present.js): it opens
// from `day` of `month` for `days` days (the 25th to the 31st: the owner, 2027-01-01, "last day to claim tree presents is
// the 31 dec"; the 25th and the 26th till then, their word of 2026-12-25; the game's date, UTC, as the advent's doors),
// once a year, for every player whatever their level; not there on the Plaza while it cannot be claimed (js/ui/places.js).
// It holds `each` of every pack the game has (T.packs: a pack added later is in it too).
export const present = { month: 12, day: 25, days: 7, each: 5 };
