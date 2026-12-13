// What a player can look like: colours and a few hairstyles to choose from, free for everybody, and the hats, capes, tops and
// hairstyles that are bought at the clothes shop. How they are drawn is
// js/data/hero.js; how a look is written down and read, js/game/profile.js.

/** The hairstyles: id -> its name. FREE_HAIRS (one) is everybody's; the others are bought at the clothes shop. */
export const HAIRS = {
    short: 'Short', bob: 'Round', long: 'Long', buzz: 'Buzz cut', hood: 'Hood',
    pony: 'Ponytail', spiky: 'Spiky', curly: 'Curly', buns: 'Buns', braids: 'Braids', pigtails: 'Pigtails', topknot: 'Top knot', afro: 'Afro', mohawk: 'Mohawk',
};
export const FREE_HAIRS = ['short'];

/** Hair, light to dark. FREE_HAIR_COLOURS are everybody's; the others are dyes bought at the clothes shop (DYES: their names). */
export const HAIR_COLOURS = {
    brown: ['#a06a3c', '#74462a', '#4c2c1e'],
    black: ['#565470', '#34324a', '#211f33'],
    blond: ['#ffe58a', '#e8b84a', '#b07f2c'],
    ginger: ['#f79a4e', '#d0622a', '#94401c'],
    sandy: ['#ecc893', '#c49a5e', '#87643a'],
    auburn: ['#c46a4e', '#8e3e2c', '#5c241a'],
    ash: ['#c4c4d0', '#8e8ea2', '#5c5c70'],
    white: ['#ffffff', '#d3d8ea', '#989fc0'],
    pink: ['#ffb3d2', '#ec74a8', '#b04580'],
    cherry: ['#ff7a7a', '#d02a3a', '#861a2a'],
    violet: ['#d0a2ff', '#9a5ae0', '#5e2f9e'],
    sky: ['#8cc8ff', '#4a86dc', '#2d559e'],
    ocean: ['#7ae0d8', '#2fa0a8', '#1a5f6e'],
    mint: ['#a2e08a', '#58a858', '#2f6d48'],
};
// (the free ones: the colours hair has; the dyes: those it has not)
export const FREE_HAIR_COLOURS = ['brown', 'black', 'blond', 'sandy', 'ginger', 'auburn', 'ash'];
export const DYES = { white: 'White', pink: 'Pink', cherry: 'Cherry red', violet: 'Violet', sky: 'Sky blue', ocean: 'Ocean', mint: 'Mint' };

/** How tall the character is (js/data/hero.js HERO.tall): free for everybody. */
export const BODIES = { normal: 'Usual', tall: 'Tall' };

/** Skin, its shade, and the cheeks. */
export const SKINS = {
    light: ['#f4cfa6', '#dba67c', '#eda58a'],
    fair: ['#ffe0c4', '#e8b494', '#f5a59a'],
    tan: ['#d9a06a', '#b87c4a', '#d08058'],
    brown: ['#a8693f', '#84492a', '#a85a3a'],
    dark: ['#8c5a3c', '#683f29', '#994f3c'],
};

/** Cloth (tops, trousers, capes), light to dark. (White and black are hair colours' words too: a look's word says which part.) */
export const CLOTHS = {
    teal: ['#6fd0c8', '#2f8a8a', '#1a5a62'],
    red: ['#f0704a', '#c8382a', '#7a1c1c'],
    blue: ['#6fb0ff', '#2f6fc8', '#1b3f86'],
    green: ['#8fd066', '#4a9a3a', '#245c2a'],
    purple: ['#b08ae0', '#7a4fb0', '#3d2a6b'],
    gold: ['#ffd76b', '#d9a52c', '#8a5f12'],
    cream: ['#fff6dd', '#e9dcb8', '#b9a67c'],
    grey: ['#8f93b5', '#5f6388', '#3d3f60'],
    white: ['#ffffff', '#e2e4ee', '#aeb2c6'],
    black: ['#4a4858', '#2a2834', '#16141c'],
};

/** What is bought, and then worn whenever one likes: the hats there are, and the capes and tops better than plain cloth (T.clothes has the clothes shop's prices). */
export const HAT_NAMES = { santa: 'Santa hat', beanie: 'Beanie', straw: 'Straw hat', tophat: 'Top hat', wizard: 'Wizard hat', crown: 'Crown', cap: 'Cap', cowboy: 'Cowboy hat', viking: 'Viking helmet', flowers: 'Flower crown' };
/** A hat that is not sold: it is worn by who holds a card. The crown, by who has fished up the Sunken Crown treasure. */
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

/**
 * What a thing that is not everybody's is: 'hat', 'cape', 'top', 'hair' (a hairstyle) or 'hairc' (a hair dye); null: nothing
 * of the kind. Its name; and whether the clothes shop sells it (the Santa hat is the Event Shop's, the crown the treasure's).
 */
export const kindOf = (id) => (Object.hasOwn(HAT_NAMES, id) ? 'hat' : Object.hasOwn(CAPES, id) ? 'cape' : Object.hasOwn(TOPS, id) ? 'top'
    : Object.hasOwn(HAIRS, id) && !FREE_HAIRS.includes(id) ? 'hair' : Object.hasOwn(DYES, id) ? 'hairc' : null);
export const clothName = (id) => ({ hat: HAT_NAMES[id], cape: CAPES[id]?.name, top: TOPS[id]?.name, hair: `${HAIRS[id]} hair`, hairc: `${DYES[id]} hair dye` })[kindOf(id)];
export const forSale = (id) => kindOf(id) !== null && id !== 'santa' && !Object.hasOwn(HAT_NEEDS, id);

/** The cloaks there were before hair came (0.46.0): a look was one of these words. */
export const OLD_CLOAKS = ['teal', 'red', 'blue', 'green', 'purple', 'gold'];
