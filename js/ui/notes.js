// Pinned notes, in place of a tutorial: a short note pinned on a place in the world, saying what it is for.
// A place's note is there while the place is open (the player's level, js/game/player.js) and not used yet
// (save.seen), shown from anywhere on the map (js/ui/world.js setNotes): once used, it goes.
// A new player's next thing to do has a green note: the Chest first ("Open your first pack here"), then the Cave,
// the Farm and the expeditions' signpost: each till it has been opened.
// A place not open yet says nothing: the Forge's note comes at level 7.
import { isOpen, playerLevel } from '../game/player.js';
import { featureOn } from '../data/features.js';

/** Each place's note: a title and a few words (only places of the world that open something have one). */
const NOTES = {
    // the outpost
    chest: ['Chest', 'Your packs and cards'],
    cave: ['Cave', 'Fight for packs'],
    farm: ['Farm', 'Trains your squad, even while away'],
    trips: ['Expeditions', 'Send cards out for loot'],
    shop: ['Shop', 'Starter Packs'],
    map: ['World map', 'Other places'],
    mail: ['Mailbox', 'Gifts and news'],
    forge: ['Forge', 'Craft and upgrade equipment'],
    // the Plaza
    library: ['Library', 'Every card, and how things work'],
    magic: ['Magic shop', 'Stars, Stardust and blessings'],
    market: ['Market', 'Buy and sell with other players'],
    smithy: ['Blacksmith', 'Equipment upgrades and rerolls'],
    jeweler: ['Jeweler', 'Gems and jewellery'],
    petshop: ['Pet shop', 'A pet that follows you'],
    clothes: ['Clothes shop', 'A new look'],
    casino: ['Casino', 'Games for chips'],
    nightshop: ['Night market', 'Rare packs, at night'],
    advent: ['Advent', 'A gift each day'],
    // the Magic shop's room
    altar: ['Star altar', 'A star: one level more for a creature'],
    cauldron: ['Cauldron', 'Spare creatures into Stardust'],
    font: ['Blessing font', 'Upgrade blessings'],
    event: ['Event Shop', 'Spend the event\'s Candy Canes'],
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
    hut: ['Old fisher', 'A daily fish request'],
    riverlog: ['River fish log', 'Every River fish caught'],
    workshop: ['Rod workshop', 'Build a rod from its parts'],
    otters: ['Otter house', 'Otters that fish for you'],
    basket: ['Otter basket', 'What your otters caught'],
    campfire: ['Campfire', 'Cook River fish into dishes'],
    dam: ['Beaver dam', 'Help the beavers for a find'],
    shed: ['Drying shed', 'Dry wood into better wood'],
};
/** A new player's next things, in order (the green note): each until it has been opened. */
const FIRST = ['chest', 'cave', 'farm', 'trips'];
const NEW_UP_TO = 3;                         // a player up to this level gets the green note

/**
 * The notes for a scene: [{ id, title, text, tone }] for world.setNotes.
 * @param save the save
 * @param places the scene's places (js/ui/scenes.js SCENES[id].places)
 * @param scene the scene's id
 */
export function notesFor(save, places, scene) {
    const seen = new Set(save.seen || []);
    const open = (id) => places[id] && !places[id].soon && featureOn(id) && isOpen(save, id);
    const fresh = (id) => open(id) && !seen.has(id);
    // the first pack: the Chest's note is about it till a card is had (even after a look in the Chest)
    const firstPack = scene === 'outpost' && places.chest && !Object.keys(save.cards || {}).length && Object.values(save.packs || {}).some((n) => n > 0);
    const next = firstPack ? 'chest' : scene === 'outpost' && playerLevel(save) <= NEW_UP_TO ? FIRST.find(fresh) : null;
    return Object.keys(NOTES).filter((id) => fresh(id) || id === next).map((id) => {
        const [title, text] = NOTES[id];
        if (id !== next) return { id, title, text };
        // the next thing to do: green
        if (firstPack) return { id, title: 'Open your first pack here', text: '', tone: 'now' };
        return { id, title, text, tone: 'now' };
    });
}
