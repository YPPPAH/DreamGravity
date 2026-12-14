// The jeweler's pieces as the player's character wears them (one at a time: the look's `jewel`, js/game/profile.js), drawn
// the way js/data/hero.js draws its own: a layer for each view, [the first row, rows...], in front of everything but a hat.
// `body`: worn on the body (stretched with it on a tall one).

const GOLD = { y: '#ffd24a', Y: '#c8922c' };

export const JEWEL_ART = {
    amber_amulet: {
        body: true, colours: { ...GOLD, a: '#f6a832', A: '#b8621c' },
        down: [17, '.......Y....Y', '........Y..Y', '.........aA', '.........AA'],
        up: [16, '......YyYyyYyY'],
        side: [16, '.......Y', '........YY', '..........aA', '..........AA'],
    },
    sapphire_pendant: {
        body: true, colours: { ...GOLD, b: '#5a96f0', B: '#2a4aa0' },
        down: [17, '.......y....y', '........y..y', '.........yy', '.........bB', '.........BB'],
        up: [16, '......yYyYYyYy'],
        side: [16, '.......y', '........y', '.........yy', '..........bB'],
    },
    emerald_brooch: {
        body: true, colours: { ...GOLD, g: '#3ad07a', G: '#1e7a40' },
        down: [18, '...........yg', '...........gG'],
        side: [18, '..........gG'],
    },
    amethyst_studs: {
        colours: { v: '#c07af0', V: '#6a3a9a' },
        down: [15, '....v..........v'],
        up: [15, '....V..........V'],
        side: [15, '........v'],
    },
    ruby_ring: {
        body: true, colours: { ...GOLD, r: '#ff4a62' },
        down: [21, '..............r'],
        up: [21, '.....r'],
        side: [21, '..........r'],
    },
    quartz_bracelet: {
        body: true, colours: { w: '#e8f8ff', W: '#5aa8e8' },
        down: [20, '.....wW'],
        up: [20, '.............wW'],
        side: [20, '.........wW'],
    },
};
