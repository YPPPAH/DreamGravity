// Written out of js/data/tuning.js (it puts it back together as T): change the numbers here.

// The player level's track (T.player.track, in the shape of T.fishing.track): what reaching a level gives, for the
// levels after 20, where nothing opens any more (owner's pick 2026-12-24, balance item 11). Paid once for each level,
// after any move (js/game/player.js earnTrack); a player already past a level when it came is paid at the next move.
// Odd levels: an Advanced Materials Pack (a Materials Pack till 2026-12-25: the owner's pick, B24); even levels: an
// Advanced Pack; every fifth: a Mutated Advanced Pack and a Pack of Packs as well; 35, 40, 45, 50: an Epic Pack on top.
export const playerTrack = {};
for (let lv = 21; lv <= 50; lv++) {
    const packs = lv % 2 ? { materials_advanced: 1 } : { advanced: 1 };
    if (lv % 5 === 0) Object.assign(packs, { mutated_advanced: 1, pack_of_packs: 1 });
    if (lv >= 35 && lv % 5 === 0) packs.epic = 1;
    playerTrack[lv] = { packs };
}
