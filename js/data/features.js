// Features still being built, merged into main while they are not finished: each is switched off here
// (`id: false`) until it is ready, and switching it on is its release. The id is the place's or the
// scene's id (as in js/data/worldmap.js, js/data/outpost.js, js/data/plaza.js...): while it is off, the
// world map shows the scene as coming soon, a place in a scene says "coming soon" and opens nothing, and
// the server refuses to take a player there (js/game/ops.js sceneCheck). The feature's own rules and
// moves stay in the code meanwhile: only the way in is shut.
//
// To see a switched-off feature while building it: local play with ?features=on (all of them) or
// ?features=river,casino (tools/play-local.mjs). Its tests switch it on themselves (setFeature).
//
// Example, while the Mountains are built:   mountains: false,
export const FEATURES = {
};
// (the Mountains and their mine, js/game/mine.js: open since 0.47.138, the owner's word of 2026-12-26; their SQL is run
// with the publish)
// (the weekly Giant, js/game/giant.js: open since 0.47.138, with its Hollow, the owner's pick of 2026-12-26. Its SQL is run
// with the publish; then the owner switches the Hollow on, on the stats page: the 'hollow' switch, below, starts off)

/** Whether a feature (a scene or a place, by id) is open to players: anything not switched off here, nor by the owner for a while (below), is. */
export const featureOn = (id) => FEATURES[id] !== false && !liveOff(id);

// ---- switched off for a while by the owner, live: on the stats page ('Switches', admin/switches.js), kept in the
// database (`switches`), and told to every page with each of the server's answers (server/play.js). While one is
// off, its places and scenes say "temporarily unavailable", a player in one is sent out of it (js/ui/main.js), and
// its moves are refused (js/game/ops.js applyOp: the server and the page alike).
// `covers`: the scenes and places (their ids) it shuts; `ops`: whether a move is one of it.
// `start: 'off'`: a part that needs SQL of its own is off till the owner first switches it on (after running that SQL):
// STARTS_OFF, below; the server counts it off till the `switches` table has a row with it on (server/play.js offNow).
// (the water a fishing move is at: a cast says it; the rod by itself and the reel go by the save's auto water and cast)
const water = (op, save) => {
    const w = op.water ?? (op.type === 'fishAuto' ? save?.fishing?.autoWater : op.type === 'fishReel' ? save?.fishing?.pending?.water : undefined);
    return w === 'river' ? 'river' : 'lake';
};
// (the fishing shop's moves: at the Lake's shop, or at the River's mill with `water` 'river')
const SHOP = ['buyRod', 'buyBait'];
/** Where an upgrade is made (as js/game/ops.js reads it): the Forge, the blacksmith's anvil or the Magic shop. */
const upgradeAt = (op) => (op.at === 'anvil' || op.at === 'magic' ? op.at : 'forge');
/** A move down the mine's shaft, or on a floor below the first (js/game/mine.js): the 'minedeep' bench's. */
const deepOp = (op) => op.type === 'mineDown' || (/^mine/.test(op.type) && Number.isInteger(op.floor) && op.floor > 1);
/** A place's benches, each a switch of its own: [id, name, covers, ops, are]. */
const benches = (parent, rows) => rows.map(([id, name, covers, ops, are = false]) => ({ id, name, covers, ops, parent, are }));
// (the pet shop's pens and tags: their places are pen_<id>, tag_<id>, js/data/petshop.js)
const PENS = ['puppy', 'kitten', 'bunny', 'hamster', 'parrot', 'chick', 'fox', 'turtle', 'frog', 'hedgehog', 'piglet', 'penguin', 'dragon', 'slime', 'phoenix'];
const TAGS = ['coin', 'xp', 'rare', 'auto', 'sell', 'forage', 'dmg', 'hp'];
export const SWITCHES = [
    { id: 'casino', name: 'The Casino', covers: ['casino', 'casinoup'], ops: (op) => /^casino/.test(op.type) && op.type !== 'casinoPrize' },
    { id: 'market', name: 'The Market', covers: ['market'], ops: (op) => /^(trade|bazaar)/.test(op.type) },
    { id: 'forest', name: 'The Forest', covers: ['forest'], ops: (op) => /^forest/.test(op.type) && op.type !== 'forestBuddy' && op.type !== 'forestClaim' },   // (loot already won is paid: the server pays it before any move)
    { id: 'lake', name: 'Fishing at the Lake', covers: ['lake'], ops: (op, save) => (/^fish/.test(op.type) || SHOP.includes(op.type)) && water(op, save) === 'lake' },
    { id: 'river', name: 'The River', covers: ['river'], ops: (op, save) => ((/^fish/.test(op.type) || SHOP.includes(op.type)) && water(op, save) === 'river') || /^(otter|river|hut|dam|shed|rack|pan|cook|dry|buildRod|buyOtterRod)/.test(op.type) },
    { id: 'deep', name: 'The Deep', covers: ['deep'], ops: (op) => op.type === 'startBattle' && op.mode === 'deep' },
    { id: 'museum', name: 'The Museum', covers: ['museum'], ops: (op) => /^museum(Give|Wish)$/.test(op.type) },        // (what the dragon holds is still paid: museumClaim)
    { id: 'magic', name: 'The Magic tower', covers: ['magic', 'magicroom'], ops: (op) => /^magic/.test(op.type) || (op.type === 'upgrade' && upgradeAt(op) === 'magic') },
    { id: 'smithy', name: 'The Blacksmith', covers: ['smithy'], ops: (op) => /^smith/.test(op.type) || (op.type === 'upgrade' && upgradeAt(op) === 'anvil') },
    { id: 'jeweler', name: 'The Jeweler', covers: ['jeweler'], ops: (op) => /^jewel/.test(op.type) },
    { id: 'clothes', name: 'The Clothes shop', covers: ['clothes', 'clothesback'], ops: (op) => ['clothesBuy', 'outfitBuy'].includes(op.type) },
    { id: 'petshop', name: 'The Pet shop', covers: ['petshop'], ops: (op) => ['petBuy', 'petTagBuy', 'petFoodBuy', 'petFoodMake'].includes(op.type) },
    { id: 'nightshop', name: 'The Night market', covers: ['nightshop'], ops: (op) => op.type === 'nightBuy' },
    { id: 'forge', name: 'The Forge', covers: ['forge'], ops: (op) => op.type === 'craft' || (op.type === 'upgrade' && upgradeAt(op) === 'forge') },
    { id: 'trips', name: 'Expeditions', covers: ['trips'], ops: (op) => op.type === 'startExpedition' },
    { id: 'mine', name: 'The mine (Mountains)', covers: ['mine', 'smelter', 'toolshed', 'orders', 'cart', 'geodes'], ops: (op) => /^mine|^(smelt|kitMake|pickMake|stoneMake|orderFill|orderReroll|scrapSell|openGeode)$/.test(op.type) },
    { id: 'merchants', name: 'Travelling merchants', covers: [], ops: (op) => op.type === 'merchantTrade' },
    { id: 'folk', name: 'Townsfolk', covers: [], ops: (op) => op.type === 'folkGive' || op.type === 'folkClaim' },        // (off: nobody walks about, no jobs: js/ui/folk.js)
    { id: 'town', name: 'Town projects', covers: ['town', 'town2', 'town3'], ops: (op) => op.type === 'townGive' },        // (the Plaza's lot, or the posters on the board in the town hall: js/game/town.js; marks reached are still paid)
    // (trading with another player: no trade made or taken while it is off; an offer still waiting can be taken back or
    // declined, its things come back)
    { id: 'swap', name: 'Trading', covers: ['swap'], ops: (op) => op.type === 'swapOffer' || op.type === 'swapAccept' },
    { id: 'giant', name: 'The Giant', covers: [], ops: (op) => op.type === 'giantHit' },        // (a fallen Giant's loot is paid: by letter)
    // (Giant's Hollow: the Giant's own map under the River, its catapult, swings together: js/game/giant.js. Off, the Giant
    // stands in the Forest as before. It needs its SQL: tools/supabase/schema.sql "Giant's Hollow". Switched on by the owner
    // with the publish (their pick, 2026-12-26); local play has it on: tools/play-local.mjs)
    { id: 'hollow', name: 'Giant\u2019s Hollow', covers: ['hollow', 'catapult'], ops: (op) => op.type === 'giantBuild', start: 'off' },
    // (Luck levels: no move of its own; while off no Luck XP is given, no level's prize paid, and no luck counts: js/game/luck.js)
    { id: 'luck', name: 'Luck levels', covers: [], ops: () => false },
    // (a badge worn by the name: none is put on, and none shows, by a name or on a profile, while it is off: js/game/sheet.js wornBadge)
    { id: 'badges', name: 'Badges by the name', are: true, covers: [], ops: (op) => op.type === 'wearBadge' },
    // (helpers lent to friends: js/game/lend.js. `start: 'off'`: off until the owner switches it on, once its SQL is run.
    // While off nothing is lent or taken, and a fight has no friend's helper; what a helper won is still paid)
    { id: 'lend', name: 'Helpers lent to friends', are: true, covers: [], ops: (op) => op.type === 'lendSet' || op.type === 'lendTake', start: 'off' },
    // (`start: 'off'`: off until the owner switches it on on the stats page, a part whose SQL is run first: while the
    // switches table has no row for it, the server counts it off. Town buildings: a project's building stands in town for
    // good once a week of it reached its last mark (js/game/townbuilt.js); off, none stands, and none is looked for.
    // Town bingo: the town hall's weekly card (js/game/bingo.js), once the town hall is built; it has no move of its own
    // (the server tells the squares a player did, and pays the lines): off, none is told or paid, and its board in the hall
    // is shut (the hall stays open while it stands: the town's projects are posted in it).)
    { id: 'buildings', name: 'Town buildings', covers: [], ops: () => false, start: 'off' },
    { id: 'bingo', name: 'Town bingo', covers: ['bingo'], ops: () => false, start: 'off' },
    // (the game in another language than English, js/lang/index.js: while off every page is in English, whatever was chosen,
    // and the Settings have no Language row. No move of its own, no SQL: a page sees it at the server's next answer)
    { id: 'lang', name: 'Languages', are: true, covers: [], ops: () => false },
    // ---- a bench of a place, shut by itself (the owner's ask, 2026-12-25: "in the smith three inside it, one for each
    // bench"): `parent` the place's switch, which shuts it too; its `covers` are the places inside (the room's benches),
    // its `ops` some of the place's. `are`: a name said in the plural. Ids: small letters only (the switches table).
    ...benches('smithy', [
        ['smithyanvil', 'The anvil', ['anvil'], (op) => op.type === 'upgrade' && upgradeAt(op) === 'anvil'],
        ['smithygrind', 'The grindstone', ['grind'], (op) => op.type === 'smithReroll'],
        ['smithyfurnace', 'The furnace', ['furnace'], (op) => op.type === 'smithSmelt'],
    ]),
    ...benches('jeweler', [
        ['jewelermake', 'The jeweler\u2019s counter', ['bench', ...['quartz_bracelet', 'amber_amulet', 'emerald_brooch', 'amethyst_studs', 'sapphire_pendant', 'ruby_ring'].map((k) => `case_${k}`)], (op) => op.type === 'jewelMake'],
        ['jewelerpolish', 'The polishing wheel', ['polish_wheel'], (op) => op.type === 'jewelPolish'],
    ]),
    ...benches('magic', [
        ['magicaltar', 'The star altar', ['altar'], (op) => op.type === 'magicStar'],
        ['magiccauldron', 'The cauldron', ['cauldron'], (op) => op.type === 'magicDust'],
        ['magicfont', 'The blessing font', ['font'], (op) => op.type === 'upgrade' && upgradeAt(op) === 'magic'],
    ]),
    ...benches('petshop', [
        ['petpets', 'Pets', PENS.map((k) => `pen_${k}`), (op) => op.type === 'petBuy', true],
        ['pettags', 'Pet tags', TAGS.map((k) => `tag_${k}`), (op) => op.type === 'petTagBuy', true],
        ['petfood', 'Pet food', ['food'], (op) => op.type === 'petFoodBuy'],
        ['petmixer', 'The mixing table', ['mixer'], (op) => op.type === 'petFoodMake'],
    ]),
    // (the Cashier has none: chips can always be cashed while the Casino is open)
    ...benches('casino', [
        ['casinoslots', 'The slot machines', ['slots_purple', 'slots', 'slots_blue', 'slots_gold'], (op) => op.type === 'casinoSlots', true],
        ['casinowheel', 'The Wheel of Fortune', ['wheel'], (op) => op.type === 'casinoWheel'],
        ['casinoshell', 'The shell games', ['shell', 'shell_blue', 'shell_gold'], (op) => op.type === 'casinoShell', true],
        ['casinoflip', 'The coin flips', ['coinflip_green', 'coinflip', 'coinflip_teal'], (op) => op.type === 'casinoFlip', true],
        ['casinoroulette', 'Roulette', ['roulette'], (op) => op.type === 'casinoRoulette'],
        ['casinotwentyone', 'Twenty-One', ['twentyone'], (op) => ['casinoDeal', 'casinoHit', 'casinoStand'].includes(op.type)],
        ['casinohilo', 'High or low', ['hilo'], (op) => op.type === 'casinoHiLo'],
        ['casinodice', 'Dice', ['dice'], (op) => op.type === 'casinoDice'],
        ['casinoduel', 'Creature duels', ['duel'], (op) => op.type === 'casinoDuel', true],
        ['casinobar', 'The bar', ['bar'], (op) => op.type === 'casinoDrink'],
    ]),
    ...benches('lake', [
        ['lakefishing', 'The Lake\u2019s fishing spot', ['rod'], (op, save) => /^fish/.test(op.type) && water(op, save) === 'lake'],
        ['lakeshop', 'The fishing shop', ['fishshop'], (op, save) => SHOP.includes(op.type) && water(op, save) === 'lake'],
    ]),
    ...benches('river', [
        ['riverfishing', 'Fishing at the River', [], (op, save) => /^fish/.test(op.type) && water(op, save) === 'river'],
        ['rivermill', 'The mill', ['mill'], (op, save) => SHOP.includes(op.type) && water(op, save) === 'river'],
        ['riverworkshop', 'The rod workshop', ['workshop'], (op) => op.type === 'buildRod'],
        ['riverotters', 'The otters', ['otters', 'basket'], (op) => /^otter/.test(op.type) || op.type === 'buyOtterRod', true],
        ['riverhut', 'The old fisher\u2019s hut', ['hut'], (op) => /^hut/.test(op.type)],
        ['rivercampfire', 'The campfire', ['campfire', 'fireup'], (op) => /^(cook|pan)/.test(op.type)],
        ['riverdam', 'The beaver dam', ['dam'], (op) => op.type === 'damTap'],
        ['rivershed', 'The drying shed', ['shed', 'shedup'], (op) => /^(dry|shed|rack)/.test(op.type)],
    ]),
    ...benches('museum', [
        ['museumgive', 'Giving to the Museum', ['lake_tank', 'river_tank', 'stone_desk', 'gem_case', 'creatures_case', 'equipment_case', 'blessings_case', 'nature_case', 'curios_case'], (op) => op.type === 'museumGive'],
        ['museumwish', 'The visitors', ['visitor', 'visitor2', 'visitor3'], (op) => op.type === 'museumWish', true],
    ]),
    // (the Mountains: the mine and the stands by it; the geode cutter's is a move of the whole game's, there. The mine's
    // floors below the first are a bench of their own: the way down and every move on them, js/game/mine.js)
    ...benches('mine', [
        ['minedig', 'The mine', ['mine'], (op) => /^mine/.test(op.type) && !deepOp(op)],
        ['minedeep', 'The mine\u2019s lower floors', [], deepOp],
        ['minesmelter', 'The smelter', ['smelter'], (op) => op.type === 'smelt'],
        ['minetoolshed', 'The tool shed', ['toolshed'], (op) => op.type === 'kitMake'],
        ['minepicks', 'Pickaxes at the tool shed', [], (op) => op.type === 'pickMake', true],      // (their rack in the shed's window, hidden while off: the pickaxes held still dig)
        ['minestone', 'The Fortune Stone at the tool shed', [], (op) => op.type === 'stoneMake'],     // (its rack hidden while off: a Stone held still works, js/game/fortune.js)
        ['mineorders', 'The order board', ['orders'], (op) => /^order(Fill|Reroll)$/.test(op.type)],
        ['minecart', 'The cart', ['cart'], (op) => op.type === 'scrapSell'],
        ['minegeodes', 'The geode cutter', ['geodes'], (op) => op.type === 'openGeode'],
    ]),
    // (the Forge's are tabs of its menu: their moves are refused, the menu stays)
    ...benches('forge', [
        ['forgecraft', 'Crafting at the Forge', [], (op) => op.type === 'craft'],
        ['forgeupgrade', 'Upgrades at the Forge', [], (op) => op.type === 'upgrade' && upgradeAt(op) === 'forge', true],
    ]),
];
// ---- a town building locked by the owner (the stats page's Town buildings, admin/town.js; the owner, 2026-12-31: "if a
// building is built by ending the project its take down should change for a lock instead"): it still stands, with every
// gift to it kept, but nobody goes in or uses it till it is unlocked. Kept as a row of the `switches` table under the
// building's id (off: locked), and told with the switches, so it works as one: its place says "temporarily
// unavailable", a player inside is sent out, its moves are refused. Only a building its project finished is locked
// (server/admin.js adminTown); one the owner built for a test is taken down instead. Each town project has its lock
// here (js/data/tuning/town.js `projects`; a test checks it), never a switch of the Switches part.
export const LOCKS = [
    // (the town hall: its door, and the board inside it, where the projects are given while it stands; its bingo goes on
    // being counted and paid, as a switched-off place's prizes are)
    { id: 'townhall', name: 'The Town hall', covers: [], ops: (op) => op.type === 'townGive' && featureOn('buildings') },
    { id: 'clocktower', name: 'The Clock tower', covers: [], ops: () => false },
    { id: 'garden', name: 'The Flower garden', covers: [], ops: () => false },
];

/** The switches that start off (`start: 'off'`, a feature whose SQL is to be run first): off until the owner switches them on
 * on the stats page (a row of the `switches` table with off false), when the server lists what is off (server/play.js). */
/** The switches' row that holds the next update's time the owner set (off while set; never a switch of the game):
 *  server/admin.js adminSwitches, server/play.js. */
export const NEXT_UPDATE = 'nextupdate';
export const STARTS_OFF = SWITCHES.filter((w) => w.start === 'off').map((w) => w.id);
const LIVE = new Set(STARTS_OFF);        // the switches off now, and the buildings locked (those that start off, till the server says otherwise)
let READ = false;                        // (whether the server said yet which are off: a page before its first answer does not know)
/** Whether the switches off were told yet (by the server's answer on a page; on the server, by its own read). */
export const switchesRead = () => READ;
const ALL = [...SWITCHES, ...LOCKS];
const COVERED = new Map(SWITCHES.flatMap((w) => w.covers.map((id) => [id, w])));
const BY_ID = new Map(ALL.map((w) => [w.id, w]));
/** The switch that shuts `w` now: its place's (a bench's parent) first, then its own; or null. */
const shutBy = (w) => (w.parent && LIVE.has(w.parent) ? BY_ID.get(w.parent) : LIVE.has(w.id) ? w : null);

/** Whether a scene or place (or a switch, by its id) is switched off for a while. */
export function liveOff(id) {
    return !!offSwitch(id);
}
/** The switch a scene or place (or a switch, by its id) is shut by now, or null. */
export const offSwitch = (id) => (BY_ID.has(id) ? shutBy(BY_ID.get(id)) : COVERED.has(id) ? shutBy(COVERED.get(id)) : null);
/** The switch, off now, that a move belongs to, or null. */
export const offFor = (op, save = null) => (LIVE.size ? ALL.find((w) => LIVE.has(w.id) && w.ops(op, save)) || null : null);
/** What a player is told of a switch that is off. */
export const offWords = (w) => `${w.name} ${w.are ? 'are' : 'is'} temporarily unavailable.`;
/** The switches off now, and the buildings locked, as the server said (ids it does not know are left out). @returns whether that changed anything */
export function setLiveOff(ids) {
    READ = true;
    const next = new Set((Array.isArray(ids) ? ids : []).filter((id) => BY_ID.has(id)));
    if (next.size === LIVE.size && [...next].every((id) => LIVE.has(id))) return false;
    LIVE.clear();
    for (const id of next) LIVE.add(id);
    return true;
}
/** The switches off now. */
export const liveOffList = () => [...LIVE];

/** Switches a feature on or off (local play and tests). */
export function setFeature(id, on) { FEATURES[id] = !!on; }
