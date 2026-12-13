// The Plaza's jeweler (js/game/jeweler.js, js/ui/jeweler.js): a found gem polished at the wheel, and jewellery made of polished
// gems and gold at the bench. What is made is kept as a count; it has no use yet.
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
    jewels: {                                   // a piece of jewellery: coins and cards
        quartz_bracelet: { coins: 2000, needs: { cut_quartz: 2, gold_nugget: 1 } },
        amber_amulet: { coins: 2000, needs: { cut_amber: 2, gold_nugget: 1 } },
        ruby_ring: { coins: 5000, needs: { cut_ruby: 1, gold_nugget: 2 } },
        sapphire_pendant: { coins: 5000, needs: { cut_sapphire: 1, gold_nugget: 2 } },
        emerald_brooch: { coins: 5000, needs: { cut_emerald: 1, gold_nugget: 2 } },
        amethyst_studs: { coins: 5000, needs: { cut_amethyst: 1, gold_nugget: 2 } },
        jewel_crown: { coins: 25000, needs: { cut_ruby: 1, cut_sapphire: 1, cut_emerald: 1, cut_amethyst: 1, gold_nugget: 5 } },
    },
};
