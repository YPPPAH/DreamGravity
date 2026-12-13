// What a player can look like: hairstyles and colours to choose from, free for everybody, and the hats and capes that are bought. How they are drawn is
// js/data/hero.js; how a look is written down and read, js/game/profile.js.

/** The hairstyles: id -> its name. */
export const HAIRS = { short: 'Short', bob: 'Round', long: 'Long', pony: 'Ponytail', spiky: 'Spiky', curly: 'Curly', buns: 'Buns', buzz: 'Buzz cut', hood: 'Hood' };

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

/** What is bought, and then worn whenever one likes: the hats there are and the capes better than plain cloth (T.clothes has the clothes shop's prices). */
export const HAT_NAMES = { santa: 'Santa hat', beanie: 'Beanie', straw: 'Straw hat', tophat: 'Top hat', wizard: 'Wizard hat', crown: 'Crown' };
export const CAPES = {
    striped: { name: 'Striped cape', cloth: ['#f0704a', '#c8382a', '#7a1c1c'] },
    trimmed: { name: 'Gold-trimmed cape', cloth: ['#4c8a6a', '#24543f', '#143226'] },
    starry: { name: 'Starry cape', cloth: ['#5468d0', '#2b3590', '#191f5c'] },
    royal: { name: 'Royal cape', cloth: ['#e2465a', '#a81c34', '#6a1024'] },
};
/** The cloth a cape is cut from (its three tones), plain or bought; none: undefined. */
export const capeCloth = (id) => CLOTHS[id] || CAPES[id]?.cloth;

/** The cloaks there were before hair came (0.46.0): a look was one of these words. */
export const OLD_CLOAKS = ['teal', 'red', 'blue', 'green', 'purple', 'gold'];
