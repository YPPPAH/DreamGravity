// The Plaza's jeweler (js/game/jeweler.js, js/ui/jeweler.js): a found gem polished at the wheel, and jewellery made of polished
// gems and gold at the bench. What is made is kept as a count; one piece is worn (put on at the jeweler's mirror) for a bonus.
export const jeweler = {
    polish: {                                   // a polished gem: one rough gem and coins
        cut_quartz: { from: 'quartz', coins: 500 },
        cut_amber: { from: 'amber', coins: 500 },
        cut_ruby: { from: 'ruby', coins: 1500 },
        cut_sapphire: { from: 'sapphire', coins: 1500 },
        cut_emerald: { from: 'emerald', coins: 1500 },
        cut_amethyst: { from: 'amethyst', coins: 1500 },
    },
    polishMost: 99,                             // at one go
    // a piece of jewellery: coins and cards. Dear, as worn it is a bonus for good (the user's word: "make it expensive";
    // the numbers mine: 30,000 coins for a +3% piece, 80,000 for a +5% one)
    // `shut`: what a jewel takes in place of its Gold Ingot while the Mountains are shut (js/data/features.js
    // mountains, or the owner's live switch): the ingot is smelted only there, so till they open a jewel takes the Gold
    // Nuggets it took before (js/game/jeweler.js jewelPrice). Once they open, the ingot (the owner's ask, 2026-12-24).
    jewels: {
        quartz_bracelet: { coins: 30000, needs: { cut_quartz: 2, gold_ingot: 1 }, shut: { gold_nugget: 3 } },
        amber_amulet: { coins: 30000, needs: { cut_amber: 2, gold_ingot: 1 }, shut: { gold_nugget: 3 } },
        ruby_ring: { coins: 80000, needs: { cut_ruby: 1, gold_ingot: 1 }, shut: { gold_nugget: 5 } },
        sapphire_pendant: { coins: 80000, needs: { cut_sapphire: 1, gold_ingot: 1 }, shut: { gold_nugget: 5 } },
        emerald_brooch: { coins: 80000, needs: { cut_emerald: 1, gold_ingot: 1 }, shut: { gold_nugget: 5 } },
        amethyst_studs: { coins: 80000, needs: { cut_amethyst: 1, gold_ingot: 1 }, shut: { gold_nugget: 5 } },
    },
    // the piece worn (one at a time, while it is held): the % more it gives, like a treasure's (T.fishing.treasureBonus keys,
    // js/game/event.js treasurePct). The cheap two less. (Mine: the user chose "wear one, small bonus".) The Jewelled Crown is
    // decoration for now (the user's word): not made, not worn.
    wear: {
        quartz_bracelet: { coinPct: 3 },        // more coins from fights and the Farm
        amber_amulet: { xpPct: 3 },             // more XP
        ruby_ring: { dmgPct: 5 },               // more damage in every fight
        sapphire_pendant: { hpPct: 5 },         // more health for every creature
        emerald_brooch: { rarePct: 5 },         // rarer fish (as the Tide Pearl's)
        amethyst_studs: { sellPct: 5 },         // more coins for fish sold
    },
};
