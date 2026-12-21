// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.

// The museum on the Plaza (the rules: js/game/museum.js; the moves: js/game/ops.js museumGive, museumWish,
// museumBox; the room: tools/art/museum.py). One of each find is given for good: the Lake's and the River's fish
// fill the aquarium, stones the glass desk, gems the lit shelves. What can be given: MUSEUM_FINDS (js/data/museum.js).
export const museum = {
    // Stardust for each find given, by its rarity: three times a spare creature's at the Magic shop (T.magic.dust)
    dust: { junk: 2, common: 3, basic: 6, uncommon: 12, rare: 24, superior: 48, epic: 96 },
    boneEvery: 10,          // the dragon gets a bone for every ten finds given (8 bones),
    bones: ['beginner', 'beginner', 'beginner', 'advanced', 'advanced', 'advanced', 'advanced', 'epic'],   // and each its pack
    wingDust: 300,          // Stardust for a wing given whole (the Lake's fish, the River's, the stones, the gems)
    // the visitor wants one find a day, the same for everybody (of these rarities); given (it does not go in the
    // museum), it pays this
    wish: { rarities: ['junk', 'common', 'uncommon'], coins: 300, dust: 10 },
    // visitors leave coins in the box by the door: this many an hour for each find given, kept for this many hours at most
    box: { perFind: 1, hours: 24 },
};
