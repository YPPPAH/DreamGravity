// Pinned notes, in place of a tutorial: a short note pinned on a place in the world, saying what it is for.
// A place's note is there while the place is open (the player's level, js/game/player.js) and not used yet
// (save.seen), shown from anywhere on the map (js/ui/world.js setNotes): once used, it goes.
// A new player's next thing to do has a green note: the Chest first ("Open your first pack here"), then the Cave,
// the Farm and the expeditions' signpost: each till it has been opened.
// A place not open yet says nothing: the Forge's note comes at level 7.
// The Christmas present's note is there while it can be claimed (25 and 26 December, till this save opened it), used or not.
import { isOpen, playerLevel } from '../game/player.js';
import { featureOn } from '../data/features.js';
import { T } from '../data/tuning.js';
import { presentReady } from '../game/present.js';

/** Each place's note: a title and a few words (only places of the world that open something have one). */
const NOTES = {
    // the outpost
    chest: ['Chest', 'Your packs and cards'],
    cave: ['Cave', 'Fight for packs'],
    farm: ['Farm', 'Trains your squad, even while away'],
    trips: ['Expeditions', 'Send cards out for loot'],
    shop: ['Shop', 'Packs, new stock each week'],
    map: ['World map', 'Other places'],
    mail: ['Mailbox', 'Gifts and news'],
    forge: ['Forge', 'Craft and upgrade equipment'],
    // the Plaza
    library: ['Library', 'Every card, and how things work'],
    magic: ['Magic shop', 'Stars, Stardust and blessings'],
    market: ['Market', 'Buy and sell with other players'],
    ranks: ['Leaderboards', 'Every leaderboard in one place'],
    smithy: ['Blacksmith', 'Equipment upgrades and rerolls'],
    jeweler: ['Jeweler', 'Gems and jewellery'],
    museum: ['Museum', 'Give one of everything'],
    petshop: ['Pet shop', 'A pet that follows you'],
    clothes: ['Clothes shop', 'A new look'],
    casino: ['Casino', 'Games for chips'],
    nightshop: ['Night market', 'Rare packs, at night'],
    town: ['Town project', 'Built together'],                         // (the Plaza's lot, or the first poster on the board in the town hall)
    townhall: ['Town hall', 'The town\'s projects, and bingo'],       // (once a town project built it: js/ui/townbuilt.js; its room: js/data/townhall.js)
    town2: ['Town project', 'Built together'],                       // (the board's other posters: js/ui/town.js)
    town3: ['Town project', 'Built together'],
    bingo: ['Bingo', 'A bingo card each week, for everybody'],
    deep: ['The Deep', 'A new challenge each week'],
    deepboard: ['Deepest', 'Leaderboard: this week (prizes) and all time'],
    advent: ['Advent', 'A gift each day'],
    present: ['Christmas present', `Claim ${T.present.each} of every pack`],        // (only while it can be claimed: WHILE)
    // the Magic shop's room
    altar: ['Star altar', 'A star: one level more for a creature'],
    cauldron: ['Cauldron', 'Spare creatures into Stardust'],
    font: ['Blessing font', 'Upgrade blessings'],
    event: ['Event Shop', 'Spend the event\'s Snowflakes'],
    // the Cave and the Forest
    tent: ['Camp', 'Choose your squad'],
    camp: ['Camp', 'Pick the creature that fights with you'],
    // the Lake
    rod: ['Pier', 'Fish here'],
    fishshop: ['Fishing shop', 'Bait and rods'],
    fishlog: ['Fish log', 'Every fish you caught'],
    tackle: ['Fishing level', 'What each level gives'],
    fishboard: ['Fishing leaderboard', 'The top fishers'],
    // the River
    mill: ['Mill', 'Bait, rods, and fish sold'],
    hut: ['Old fisher', 'Three orders a day'],
    riverlog: ['River fish log', 'Every River fish caught'],
    workshop: ['Rod workshop', 'Build a rod from its parts'],
    otters: ['Otter house', 'Otters that fish for you'],
    basket: ['Otter basket', 'What your otters caught'],
    campfire: ['Campfire', 'Cook River fish into dishes'],
    dam: ['Beaver dam', 'Help the beavers for a find'],
    fireup: ['Cook', 'Unlock more dishes'],
    shedup: ['Shed upgrade', 'Unlock better wood'],
    shed: ['Drying shed', 'Dry wood into better wood'],
    // the Mountains
    smelter: ['Smelter', 'Ore and coal into ingots'],
    toolshed: ['Tool shed', 'Supplies for the mine'],
    orders: ['Order board', 'Three orders a day'],
    cart: ['Cart', 'Sells any material'],
    geodes: ['Geode cutter', 'Opens geodes for coins'],
    minelog: ['Mine log', 'Every find from the mine'],
    mineboard: ['Mining leaderboard', 'The top miners'],
    picks: ['Mining level', 'What each level gives'],
    // Giant's Hollow
    catapult: ['Catapult', 'Build it together: a boulder with every swing'],
    // the Library
    wiki: ['Wiki', 'How things work'],
    book: ['Index', 'Every creature found'],
    forgebook: ['Forge index', 'Equipment and blessings found'],
    matbook: ['Materials', 'Every material found'],
    orb: ['Crystal ball', 'What anybody has found'],
    // the Blacksmith
    anvil: ['Smith', 'Upgrade equipment'],
    grind: ['Grindstone', 'Reroll equipment stats'],
    furnace: ['Furnace', 'Smelt equipment into materials'],
    // the Jeweler
    bench: ['Jeweler', 'Order at the displays, pay here'],
    polish_wheel: ['Polishing wheel', 'Polish found gems'],
    jewel_mirror: ['Mirror', 'Wear a piece for a bonus'],
    jewel_chest: ['Jewellery chest', 'Your pieces, to wear'],
    // the Museum
    curator: ['Curator', 'How far each wing is'],
    lake_tank: ['Lake fish', 'Give one of each'],
    river_tank: ['River fish', 'Give one of each'],
    stone_desk: ['Stones', 'Give one of each'],
    gem_case: ['Gems', 'Give one of each'],
    creatures_case: ['Creatures', 'Give one of each'],
    equipment_case: ['Equipment', 'Give one of each'],
    blessings_case: ['Blessings', 'Give one of each'],
    nature_case: ['Nature', 'Give one of each'],
    curios_case: ['Curios', 'Food and boosts, one of each'],
    dragon: ['The dragon', 'Claim your rewards here'],
    hall_firsts: ['Hall of Firsts', 'Who gave each thing first'],
    visitor: ['Visitor', 'Wants one find a day'],
    visitor2: ['Visitor', 'Wants one find a day'],
    visitor3: ['Visitor', 'Wants one find a day'],
    // the Pet shop
    keeper: ['Keeper', 'Try a pet from its pen, pay here'],
    mixer: ['Mixing table', 'Make pet food'],
    food: ['Pet food', 'Meals for your pet'],
    // the Clothes shop
    tailor: ['Tailor', 'Try on from the stands, pay here'],
    mirror: ['Mirror', 'Your wardrobe'],
    backroom: ['Back room', 'The season\'s and the week\'s clothes'],
    // the Casino (one note a game: its tables are one screen)
    cashier: ['Cashier', 'Coins into chips, and back'],
    slots: ['Slot machine', 'Spin for chips'],
    wheel: ['Wheel of Fortune', 'Spin for chips'],
    shell: ['Shell game', 'Find the ball'],
    coinflip: ['Coin flip', 'Call it for chips'],
    stairs: ['Upper floor', 'More games'],
    roulette: ['Roulette', 'Bet on numbers and colours'],
    twentyone: ['Twenty-One', 'Get close to 21'],
    hilo: ['High or low', 'Guess the next card'],
    dice: ['Dice', 'Roll for chips'],
    duel: ['Creature duel', 'Bet on a creature fight'],
    bar: ['Bar', 'A drink, just for fun'],
    casinoboard: ['Casino leaderboard', 'The day\'s best, a prize for the top 3'],
};
/** Whether a place has a note (a thing in a shop's room that opens no menu is still marked used for it: js/ui/main.js). */
export const hasNote = (id) => id in NOTES;
/** Places whose note is there while something holds, used or not (by the save and the game's date, 'YYYY-MM-DD'). */
const WHILE = {
    present: (save, day) => presentReady(save, day),          // (the Christmas present: only while it can be claimed)
};
/** Places whose note points at where their name plate sits, not at their middle (js/ui/world.js setNotes): the Town
 *  project's lot is wide, its board on the left, and the note under its middle would be on the tree's Advent note. */
const AT_PLATE = new Set(['town']);
/** A new player's next things, in order (the green note): each until it has been opened. */
const FIRST = ['chest', 'cave', 'farm', 'trips'];
const NEW_UP_TO = 3;                         // a player up to this level gets the green note

/**
 * The notes for a scene: [{ id, title, text, tone }] for world.setNotes.
 * @param save the save
 * @param places the scene's places (js/ui/scenes.js SCENES[id].places)
 * @param scene the scene's id
 * @param day the game's date, 'YYYY-MM-DD' (js/ui/platform.js dateKey): for the notes that come and go by it (WHILE)
 */
export function notesFor(save, places, scene, day = '') {
    const seen = new Set(save.seen || []);
    const open = (id) => places[id] && !places[id].soon && featureOn(id) && isOpen(save, id);
    const fresh = (id) => open(id) && (WHILE[id] ? WHILE[id](save, day) : !seen.has(id));
    // the first pack: the Chest's note is about it till a card is had (even after a look in the Chest)
    const firstPack = scene === 'outpost' && places.chest && !Object.keys(save.cards || {}).length && Object.values(save.packs || {}).some((n) => n > 0);
    const next = firstPack ? 'chest' : scene === 'outpost' && playerLevel(save) <= NEW_UP_TO ? FIRST.find(fresh) : null;
    return Object.keys(NOTES).filter((id) => fresh(id) || id === next).map((id) => {
        const [title, text] = NOTES[id];
        if (AT_PLATE.has(id)) return { id, title, text, plate: true };
        if (id !== next) return { id, title, text };
        // the next thing to do: green
        if (firstPack) return { id, title: 'Open your first pack here', text: '', tone: 'now' };
        return { id, title, text, tone: 'now' };
    });
}
