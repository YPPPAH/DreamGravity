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
export const HAT_NAMES = {
    santa: 'Santa hat', beanie: 'Beanie', straw: 'Straw hat', tophat: 'Top hat', wizard: 'Wizard hat', crown: 'Crown', cap: 'Cap',
    cowboy: 'Cowboy hat', viking: 'Viking helmet', flowers: 'Flower crown', beehat: 'Bee beanie', nest: 'Bird’s nest', sunhat: 'Sun hat',
    melon: 'Watermelon helmet', nightcap: 'Nightcap', paperhat: 'Paper hat', witch: 'Witch hat', leafwreath: 'Autumn wreath',
    scarecrow: 'Scarecrow hat', earmuffs: 'Earmuffs', trapper: 'Trapper hat', antlers: 'Reindeer antlers', frostcrown: 'Frost crown',
    polarbear: 'Polar bear hat', laurel: 'Laurel wreath', spacehelmet: 'Space helmet', beret: 'Beret', bowler: 'Bowler hat', fedora: 'Fedora',
    tricorn: 'Pirate hat', toque: 'Chef hat', partyhat: 'Party hat', propeller: 'Propeller cap', bandana: 'Bandana', headphones: 'Headphones',
    halo: 'Halo', bunnyears: 'Bunny ears', froghat: 'Frog hat', fez: 'Fez', sombrero: 'Sombrero', jester: 'Jester hat', mushroom: 'Mushroom hat',
    miner: 'Miner helmet', captain: 'Captain’s cap', bow: 'Big bow', goggles: 'Goggles', knight: 'Knight helmet',
    sharkhat: 'Shark hat', gradcap: 'Graduation cap', catears1: 'Cat ears', catears2: 'Soft cat ears', catears4: 'Lynx ears', catears5: 'Black cat ears',
    catears6: 'Calico ears', catears3: 'Pink cat ears', candlecrown: 'Candle crown', gingerhat: 'Gingerbread hat', treehat: 'Christmas tree hat',
    snowbeanie: 'Snowflake beanie', horns: 'Devil horns',
};
/** A hat that is not sold: it is worn by who holds a card. The crown, by who has fished up the Sunken Crown treasure. */
export const HAT_NEEDS = { crown: 'sunken_crown' };
export const CAPES = {
    striped: { name: 'Striped cape', cloth: ['#f0704a', '#c8382a', '#7a1c1c'] },
    trimmed: { name: 'Gold-trimmed cape', cloth: ['#4c8a6a', '#24543f', '#143226'] },
    starry: { name: 'Starry cape', cloth: ['#5468d0', '#2b3590', '#191f5c'] },
    royal: { name: 'Royal cape', cloth: ['#e2465a', '#a81c34', '#6a1024'] },
    leafy: { name: 'Leaf cape', cloth: ['#8fd066', '#4a9a3a', '#245c2a'] },
    flame: { name: 'Flame cape', cloth: ['#f0704a', '#c8382a', '#6a1410'] },
    blossom: { name: 'Blossom cape', cloth: ['#ffc6dc', '#ef8ab4', '#b8507e'] },
    butterfly: { name: 'Butterfly cape', cloth: ['#ffb04a', '#f07a1a', '#a84a10'] },
    tropical: { name: 'Palm cape', cloth: ['#9ae6ff', '#4ab4e8', '#2a6fb8'] },
    mermaid: { name: 'Mermaid cape', cloth: ['#9ef0e0', '#40b8c0', '#2a6a9e'] },
    cowprint: { name: 'Cow cape', cloth: ['#ffffff', '#e2e4ee', '#aeb2c6'] },
    maple: { name: 'Maple cape', cloth: ['#b0464e', '#7e2a36', '#4c1624'] },
    owl: { name: 'Owl cape', cloth: ['#b08a60', '#806040', '#503a26'] },
    snowflake: { name: 'Snowflake cape', cloth: ['#8cc8ff', '#4a86dc', '#2d559e'] },
    aurora: { name: 'Aurora cape', cloth: ['#3a4a8a', '#232c5e', '#141a3a'] },
    melody: { name: 'Music cape', cloth: ['#4a4858', '#2a2834', '#16141c'] },
    checker: { name: 'Checkered cape', cloth: ['#ffffff', '#dfe2ee', '#a9aec4'] },
    rainbow: { name: 'Rainbow cape', cloth: ['#ff7a6a', '#e0383a', '#a01c2a'] },
    polka: { name: 'Polka-dot cape', cloth: ['#ff8ac0', '#e04c98', '#9a2a68'] },
    galaxy: { name: 'Galaxy cape', cloth: ['#5a4aa8', '#2e2266', '#170f3a'] },
    tiger: { name: 'Tiger cape', cloth: ['#ffb850', '#e87a1c', '#9a4a10'] },
    waves: { name: 'Wave cape', cloth: ['#6fb8ff', '#2f72c8', '#1b3f86'] },
    storm: { name: 'Storm cape', cloth: ['#9a9ec0', '#5f6388', '#34365a'] },
    peacock: { name: 'Peacock cape', cloth: ['#5ed0a0', '#1f8a6a', '#0f4f40'] },
    patchwork: { name: 'Patchwork cape', cloth: ['#e8c890', '#c49a5e', '#7a5a34'] },
    hearts: { name: 'Heart cape', cloth: ['#fff6dd', '#ecdcbc', '#b9a67c'] },
    sunset: { name: 'Sunset cape', cloth: ['#ffe08a', '#ffc040', '#d08a20'] },
    superhero: { name: 'Hero cape', cloth: ['#ff6a5a', '#d82a2a', '#801418'] },
};
export const TOPS = {
    breton: { name: 'Striped shirt', cloth: ['#ffffff', '#e6e6ee', '#b8bccc'] },
    sailor: { name: 'Sailor top', cloth: ['#ffffff', '#e6e6ee', '#b8bccc'] },
    tux: { name: 'Tuxedo', cloth: ['#565470', '#34324a', '#211f33'] },
    argyle: { name: 'Argyle vest', cloth: ['#b8d4ff', '#7aa0e8', '#4a6ab8'] },
    raincoat: { name: 'Raincoat', cloth: ['#fff3a8', '#ffd24a', '#d0961c'] },
    daisy: { name: 'Daisy blouse', cloth: ['#c8f5d8', '#86d8a8', '#4a9a70'] },
    hawaiian: { name: 'Hawaiian shirt', cloth: ['#ff8a5a', '#e8503a', '#a02a2a'] },
    tanktop: { name: 'Tank top', cloth: ['#9ef0e0', '#4cc8b8', '#2a8a86'] },
    swimring: { name: 'Duck float', cloth: ['#8cd8ff', '#4aa8e8', '#2a6fb8'] },
    jersey: { name: 'Football jersey', cloth: ['#ff7a7a', '#d02a3a', '#861a2a'] },
    rainjacket: { name: 'Rain jacket', cloth: ['#fff08a', '#f0c420', '#b08410'] },
    jacko: { name: 'Pumpkin sweater', cloth: ['#ffb050', '#e8761e', '#a84a14'] },
    cardigan: { name: 'Cardigan', cloth: ['#f0c866', '#c8922c', '#8a5f12'] },
    nordic: { name: 'Nordic sweater', cloth: ['#f0605a', '#c0283a', '#7a1424'] },
    puffer: { name: 'Puffer jacket', cloth: ['#c8a0ff', '#8a5ae0', '#5a30a8'] },
    scarfcoat: { name: 'Winter coat', cloth: ['#8f93b5', '#5f6388', '#3d3f60'] },
    kitty: { name: 'Kitty sweater', cloth: ['#ffc8e0', '#f088b8', '#b8508a'] },
    hoodie: { name: 'Hoodie', cloth: ['#ffe27a', '#e8ae30', '#9a6a18'] },
    overalls: { name: 'Overalls', cloth: ['#f0704a', '#c8382a', '#7a1c1c'] },
    varsity: { name: 'Varsity jacket', cloth: ['#5aa878', '#2f7a50', '#1a4a30'] },
    plaid: { name: 'Plaid shirt', cloth: ['#f06a5a', '#c8302a', '#7a1a1a'] },
    labcoat: { name: 'Lab coat', cloth: ['#ffffff', '#e2e4ee', '#aeb2c6'] },
    tabard: { name: 'Knight tabard', cloth: ['#6fa0f0', '#3460b8', '#1e3a78'] },
    bomber: { name: 'Bomber jacket', cloth: ['#c88a58', '#8e5432', '#5a301a'] },
    waistcoat: { name: 'Waistcoat', cloth: ['#e2f0ff', '#b0cce8', '#7090b8'] },
    apron: { name: 'Smith’s apron', cloth: ['#fff6dd', '#e9dcb8', '#b9a67c'] },
    chef: { name: 'Chef jacket', cloth: ['#ffffff', '#e2e4ee', '#aeb2c6'] },
    armour: { name: 'Armour', cloth: ['#f0704a', '#c8382a', '#7a1c1c'] },
    kimono: { name: 'Kimono', cloth: ['#7a8ad8', '#3a4a9a', '#202a60'] },
    bandtee: { name: 'Band tee', cloth: ['#5a5868', '#34323e', '#1c1a24'] },
};
/** The cloth a cape is cut from (its three tones), plain or bought; none: undefined. */
export const capeCloth = (id) => CLOTHS[id] || CAPES[id]?.cloth;
/** The cloth of a top, plain or bought. */
export const topCloth = (id) => CLOTHS[id] || TOPS[id]?.cloth;

/** Boots: the leather ones everybody's, and a pair in each colour of cloth (CLOTHS) bought at the clothes shop. */
export const BOOTS = ['leather', ...Object.keys(CLOTHS).map((c) => `${c}boots`)];
/** The colours boots are drawn in (f F G of js/data/hero.js), light to dark. */
export const bootCloth = (id) => (id === 'leather' ? ['#8a5a34', '#5f3b22', '#4a2f1c'] : CLOTHS[id.slice(0, -5)]);
const bootName = (id) => (id === 'leather' ? 'Leather boots' : `${id[0].toUpperCase()}${id.slice(1, -5)} boots`);

/** Worn with whatever else, one in each place: on the face, round the neck, on the back (how each is drawn: js/data/hero-clothes.js). */
export const ACCESSORIES = {
    face: { roundglasses: 'Round glasses', shades: 'Sunglasses', mask: 'Masquerade mask', snorkel: 'Snorkel' },
    neck: { scarf: 'Knitted scarf', bowtie: 'Bow tie', pearls: 'Pearl necklace', medal: 'Gold medal', neckerchief: 'Neckerchief' },
    back: { angelwings: 'Angel wings', batwings: 'Bat wings', quiver: 'Quiver of arrows', backpacksmall: 'Small daypack', backpack: 'Backpack', backpackbig: 'Hiking pack', guitar: 'Guitar' },
};
/** What the shop shows of the accessories but does not sell yet. */
export const NOT_SOLD_YET = ['back'];

/** When the clothes shop has what (js/game/stock.js); what it sells that is in neither list, it always has. In their season's three months (UTC): */
export const SEASONAL = {
    spring: ['beehat', 'nest', 'blossom', 'butterfly', 'argyle', 'raincoat', 'daisy'],
    summer: ['sunhat', 'melon', 'tropical', 'mermaid', 'hawaiian', 'tanktop', 'swimring'],
    autumn: ['witch', 'leafwreath', 'scarecrow', 'maple', 'owl', 'rainjacket', 'jacko', 'cardigan'],
    winter: ['earmuffs', 'trapper', 'antlers', 'polarbear', 'snowflake', 'aurora', 'nordic', 'puffer', 'scarfcoat', 'frostcrown', 'gingerhat', 'treehat', 'snowbeanie'],
};
/** A few of these each week (T.clothes.weekly of each kind), every one in its turn. */
export const WEEKLY = [
    'nightcap', 'paperhat', 'laurel', 'spacehelmet', 'beret', 'bowler', 'fedora', 'tricorn', 'toque', 'partyhat', 'propeller', 'bandana', 'headphones', 'halo',
    'bunnyears', 'froghat', 'fez', 'sombrero', 'jester', 'mushroom', 'bow', 'goggles', 'sharkhat', 'gradcap', 'horns',
    'cowprint', 'melody', 'checker', 'rainbow', 'polka', 'tiger', 'waves', 'storm', 'peacock', 'patchwork', 'hearts', 'sunset', 'superhero',
    'jersey', 'kitty', 'hoodie', 'overalls', 'varsity', 'plaid', 'labcoat', 'tabard', 'bomber', 'waistcoat', 'apron', 'chef', 'armour', 'kimono', 'bandtee',
];
/** Never sold: earned, and the player's for good (js/game/rewards.js). How: */
export const REWARDS = {
    captain: 'Reach fishing level 21.',
    miner: 'Beat the Cave boss.',
    knight: 'Win a party boss fight in the Forest.',
    candlecrown: 'Open all 24 doors of the advent calendar.',
    galaxy: 'Reach player level 30.',
};
/** The rewards for finding the hidden cats, when there are any: drawn, never sold, nobody's yet. */
export const CAT_EARS = ['catears1', 'catears2', 'catears3', 'catears4', 'catears5', 'catears6'];

/**
 * What a thing that is not everybody's is: 'hat', 'cape', 'top', 'hair' (a hairstyle), 'hairc' (a hair dye), 'boots', or an
 * accessory's place ('face', 'neck', 'back'); null: nothing of the kind. Its name; and whether the clothes shop ever sells it
 * (the Santa hat is the Event Shop's, the crown the treasure's, REWARDS are earned; NOT_SOLD_YET).
 */
export const kindOf = (id) => (Object.hasOwn(HAT_NAMES, id) ? 'hat' : Object.hasOwn(CAPES, id) ? 'cape' : Object.hasOwn(TOPS, id) ? 'top'
    : Object.hasOwn(HAIRS, id) && !FREE_HAIRS.includes(id) ? 'hair' : Object.hasOwn(DYES, id) ? 'hairc' : BOOTS.includes(id) && id !== 'leather' ? 'boots'
        : Object.keys(ACCESSORIES).find((place) => Object.hasOwn(ACCESSORIES[place], id)) || null);
export const clothName = (id) => ({ hat: HAT_NAMES[id], cape: CAPES[id]?.name, top: TOPS[id]?.name, hair: `${HAIRS[id]} hair`, hairc: `${DYES[id]} hair dye`, boots: bootName(id),
    face: ACCESSORIES.face[id], neck: ACCESSORIES.neck[id], back: ACCESSORIES.back[id] })[kindOf(id)];
export const forSale = (id) => kindOf(id) !== null && id !== 'santa' && !Object.hasOwn(HAT_NEEDS, id) && !Object.hasOwn(REWARDS, id) && !CAT_EARS.includes(id) && !NOT_SOLD_YET.includes(kindOf(id));

/** The cloaks there were before hair came (0.46.0): a look was one of these words. */
export const OLD_CLOAKS = ['teal', 'red', 'blue', 'green', 'purple', 'gold'];
