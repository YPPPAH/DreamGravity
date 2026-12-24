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
    mountains: false,            // the mining update (branch mountain): step 1, the Mountains map
    giant: false,          // the weekly Giant in the Forest (js/game/giant.js): on once its SQL is run
};

/** Whether a feature (a scene or a place, by id) is open to players: anything not switched off here, nor by the owner for a while (below), is. */
export const featureOn = (id) => FEATURES[id] !== false && !liveOff(id);

// ---- switched off for a while by the owner, live: on the stats page ('Switches', admin/switches.js), kept in the
// database (`switches`), and told to every page with each of the server's answers (server/play.js). While one is
// off, its places and scenes say "temporarily unavailable", a player in one is sent out of it (js/ui/main.js), and
// its moves are refused (js/game/ops.js applyOp: the server and the page alike).
// `covers`: the scenes and places (their ids) it shuts; `ops`: whether a move is one of it.
// (the water a fishing move is at: a cast says it; the rod by itself and the reel go by the save's auto water and cast)
const water = (op, save) => {
    const w = op.water ?? (op.type === 'fishAuto' ? save?.fishing?.autoWater : op.type === 'fishReel' ? save?.fishing?.pending?.water : undefined);
    return w === 'river' ? 'river' : 'lake';
};
// (the fishing shop's moves: at the Lake's shop, or at the River's mill with `water` 'river')
const SHOP = ['buyRod', 'buyBait'];
/** Where an upgrade is made (as js/game/ops.js reads it): the Forge, the blacksmith's anvil or the Magic shop. */
const upgradeAt = (op) => (op.at === 'anvil' || op.at === 'magic' ? op.at : 'forge');
export const SWITCHES = [
    { id: 'casino', name: 'The Casino', covers: ['casino', 'casinoup'], ops: (op) => /^casino/.test(op.type) && op.type !== 'casinoPrize' },
    { id: 'market', name: 'The Market', covers: ['market'], ops: (op) => /^(trade|bazaar)/.test(op.type) },
    { id: 'forest', name: 'The Forest', covers: ['forest'], ops: (op) => /^forest/.test(op.type) && op.type !== 'forestBuddy' && op.type !== 'forestClaim' },   // (loot already won is paid: the server pays it before any move)
    { id: 'lake', name: 'Fishing at the Lake', covers: ['lake'], ops: (op, save) => (/^fish/.test(op.type) || SHOP.includes(op.type)) && water(op, save) === 'lake' },
    { id: 'river', name: 'The River', covers: ['river'], ops: (op, save) => ((/^fish/.test(op.type) || SHOP.includes(op.type)) && water(op, save) === 'river') || /^(otter|river|hut|dam|shed|rack|pan|cook|buildRod|buyOtterRod)/.test(op.type) },
    { id: 'deep', name: 'The Deep', covers: ['deep'], ops: (op) => op.type === 'startBattle' && op.mode === 'deep' },
    { id: 'museum', name: 'The Museum', covers: ['museum'], ops: (op) => /^museum(Give|Wish)/.test(op.type) },
    { id: 'magic', name: 'The Magic tower', covers: ['magic', 'magicroom'], ops: (op) => /^magic/.test(op.type) || (op.type === 'upgrade' && upgradeAt(op) === 'magic') },
    { id: 'smithy', name: 'The Blacksmith', covers: ['smithy'], ops: (op) => /^smith/.test(op.type) || (op.type === 'upgrade' && upgradeAt(op) === 'anvil') },
    { id: 'jeweler', name: 'The Jeweler', covers: ['jeweler'], ops: (op) => /^jewel/.test(op.type) },
    { id: 'clothes', name: 'The Clothes shop', covers: ['clothes', 'clothesback'], ops: (op) => ['clothesBuy', 'outfitBuy'].includes(op.type) },
    { id: 'petshop', name: 'The Pet shop', covers: ['petshop'], ops: (op) => ['petBuy', 'petTagBuy', 'petFoodBuy', 'petFoodMake'].includes(op.type) },
    { id: 'nightshop', name: 'The Night market', covers: ['nightshop'], ops: (op) => op.type === 'nightBuy' },
    { id: 'forge', name: 'The Forge', covers: ['forge'], ops: (op) => op.type === 'craft' || (op.type === 'upgrade' && upgradeAt(op) === 'forge') },
    { id: 'trips', name: 'Expeditions', covers: ['trips'], ops: (op) => op.type === 'startExpedition' },
    { id: 'mine', name: 'The mine (Mountains)', covers: ['mine', 'smelter', 'toolshed', 'orders', 'cart', 'geodes'], ops: (op) => /^mine|^(smelt|kitMake|orderFill|orderReroll|scrapSell|openGeode)$/.test(op.type) },
    { id: 'merchants', name: 'Travelling merchants', covers: [], ops: (op) => op.type === 'merchantTrade' },
    { id: 'town', name: 'Town projects', covers: ['town'], ops: (op) => op.type === 'townGive' },        // (the Plaza's lot: js/game/town.js; marks reached are still paid)
    // (trading with another player: no trade made or taken while it is off; an offer still waiting can be taken back or
    // declined, its things come back)
    { id: 'swap', name: 'Trading', covers: ['swap'], ops: (op) => op.type === 'swapOffer' || op.type === 'swapAccept' },
    { id: 'giant', name: 'The Giant', covers: [], ops: (op) => op.type === 'giantHit' },        // (a fallen Giant's loot is paid: by letter)
    // (Luck levels: no move of its own; while off no Luck XP is given, no level's prize paid, and no luck counts: js/game/luck.js)
    { id: 'luck', name: 'Luck levels', covers: [], ops: () => false },
];
const LIVE = new Set();                  // the switches off now
const COVERED = new Map(SWITCHES.flatMap((w) => w.covers.map((id) => [id, w])));

/** Whether a scene or place (or a switch, by its id) is switched off for a while. */
export function liveOff(id) {
    return LIVE.has(id) || (COVERED.has(id) && LIVE.has(COVERED.get(id).id));
}
/** The switch a scene or place is shut by now, or null. */
export const offSwitch = (id) => (LIVE.has(id) ? SWITCHES.find((w) => w.id === id) || null : COVERED.has(id) && LIVE.has(COVERED.get(id).id) ? COVERED.get(id) : null);
/** The switch, off now, that a move belongs to, or null. */
export const offFor = (op, save = null) => (LIVE.size ? SWITCHES.find((w) => LIVE.has(w.id) && w.ops(op, save)) || null : null);
/** What a player is told of a switch that is off. */
export const offWords = (w) => `${w.name} is temporarily unavailable.`;
/** The switches off now, as the server said (ids it does not know are left out). @returns whether that changed anything */
export function setLiveOff(ids) {
    const next = new Set((Array.isArray(ids) ? ids : []).filter((id) => SWITCHES.some((w) => w.id === id)));
    if (next.size === LIVE.size && [...next].every((id) => LIVE.has(id))) return false;
    LIVE.clear();
    for (const id of next) LIVE.add(id);
    return true;
}
/** The switches off now. */
export const liveOffList = () => [...LIVE];

/** Switches a feature on or off (local play and tests). */
export function setFeature(id, on) { FEATURES[id] = !!on; }
