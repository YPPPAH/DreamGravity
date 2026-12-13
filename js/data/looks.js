// What a player can look like: colours and a few hairstyles to choose from, free for everybody, and the hats, capes, tops and
// hairstyles that are bought at the clothes shop. How they are drawn is
// js/data/hero.js; how a look is written down and read, js/game/profile.js.

/** The hairstyles: id -> its name. FREE_HAIRS are everybody's; the others are bought at the clothes shop. */
export const HAIRS = {
    short: 'Short', bob: 'Round', long: 'Long', buzz: 'Buzz cut', hood: 'Hood',
    pony: 'Ponytail', spiky: 'Spiky', curly: 'Curly', buns: 'Buns', braids: 'Braids', pigtails: 'Pigtails', topknot: 'Top knot', afro: 'Afro', mohawk: 'Mohawk',
};
export const FREE_HAIRS = ['short', 'bob', 'long', 'buzz', 'hood'];

/** Hair, light to dark. */
export const HAIR_COLOURS = {
    brown: ['#a06a3c', '#74462a', '#4c2c1e'],
    black: ['#565470', '#34324a', '#211f33'],
    blond: ['#ffe58a', '#e8b84a', '#b07f2c'],
    ginger: ['#f79a4e', '#d0622a', '#94401c'],
    white: ['#ffffff', '#d3d8ea', '#989fc0'],
    pink: ['#ffb3d2', '#ec74a8', '#b04580'],
    blue: ['#8cc8ff', '#4a86dc', '#2d559e'],
    green: ['#a2e08a', '#58a858', '#2f6d48'],
};

/** Skin, its shade, and the cheeks. */
export const SKINS = {
    light: ['#f4cfa6', '#dba67c', '#eda58a'],
    fair: ['#ffe0c4', '#e8b494', '#f5a59a'],
    tan: ['#d9a06a', '#b87c4a', '#d08058'],
    brown: ['#a8693f', '#84492a', '#a85a3a'],
    dark: ['#8c5a3c', '#683f29', '#994f3c'],
};

/** Cloth (tops, trousers, capes), light to dark. */
export const CLOTHS = {
    teal: ['#6fd0c8', '#2f8a8a', '#1a5a62'],
    red: ['#f0704a', '#c8382a', '#7a1c1c'],
    blue: ['#6fb0ff', '#2f6fc8', '#1b3f86'],
    green: ['#8fd066', '#4a9a3a', '#245c2a'],
    purple: ['#b08ae0', '#7a4fb0', '#3d2a6b'],
    gold: ['#ffd76b', '#d9a52c', '#8a5f12'],
    cream: ['#fff6dd', '#e9dcb8', '#b9a67c'],
    grey: ['#8f93b5', '#5f6388', '#3d3f60'],
};

/** What is bought, and then worn whenever one likes: the hats there are, and the capes and tops better than plain cloth (T.clothes has the clothes shop's prices). */
export const HAT_NAMES = { santa: 'Santa hat', beanie: 'Beanie', straw: 'Straw hat', tophat: 'Top hat', wizard: 'Wizard hat', crown: 'Crown', cap: 'Cap', cowboy: 'Cowboy hat', viking: 'Viking helmet', flowers: 'Flower crown' };
/** A hat only worn (and bought) by who holds a card: the crown, by who has fished up the Sunken Crown treasure. */
export const HAT_NEEDS = { crown: 'sunken_crown' };
export const CAPES = {
    striped: { name: 'Striped cape', cloth: ['#f0704a', '#c8382a', '#7a1c1c'] },
    trimmed: { name: 'Gold-trimmed cape', cloth: ['#4c8a6a', '#24543f', '#143226'] },
    starry: { name: 'Starry cape', cloth: ['#5468d0', '#2b3590', '#191f5c'] },
    royal: { name: 'Royal cape', cloth: ['#e2465a', '#a81c34', '#6a1024'] },
    leafy: { name: 'Leaf cape', cloth: ['#8fd066', '#4a9a3a', '#245c2a'] },
    flame: { name: 'Flame cape', cloth: ['#f0704a', '#c8382a', '#6a1410'] },
};
export const TOPS = {
    breton: { name: 'Striped shirt', cloth: ['#ffffff', '#e6e6ee', '#b8bccc'] },
    sailor: { name: 'Sailor top', cloth: ['#ffffff', '#e6e6ee', '#b8bccc'] },
    tux: { name: 'Tuxedo', cloth: ['#565470', '#34324a', '#211f33'] },
};
/** The cloth a cape is cut from (its three tones), plain or bought; none: undefined. */
export const capeCloth = (id) => CLOTHS[id] || CAPES[id]?.cloth;
/** The cloth of a top, plain or bought. */
export const topCloth = (id) => CLOTHS[id] || TOPS[id]?.cloth;

/** What a thing of the clothes shop is ('hat', 'cape', 'top' or 'hair'; null: nothing that is sold), and its name. */
export const kindOf = (id) => (Object.hasOwn(HAT_NAMES, id) ? 'hat' : Object.hasOwn(CAPES, id) ? 'cape' : Object.hasOwn(TOPS, id) ? 'top'
    : Object.hasOwn(HAIRS, id) && !FREE_HAIRS.includes(id) ? 'hair' : null);
export const clothName = (id) => ({ hat: HAT_NAMES[id], cape: CAPES[id]?.name, top: TOPS[id]?.name, hair: `${HAIRS[id]} hair` })[kindOf(id)];

/** The cloaks there were before hair came (0.46.0): a look was one of these words. */
export const OLD_CLOAKS = ['teal', 'red', 'blue', 'green', 'purple', 'gold'];
