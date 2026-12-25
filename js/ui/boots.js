// The Swift Boots on screen (the rules: js/game/boots.js): worn, the hero walks faster on every map (js/ui/world.js asks
// heroPace at each step, so a change shows at once) and the others are told how fast with each walk (js/ui/lobby.js go),
// so that their figure of this player keeps up. The player takes them off and puts them on again in the chest's Items,
// under Treasures, on the pair worn (js/ui/screens/chest.js): kept on this device, as the Gift Compass's arrow is
// (js/ui/gifts.js). On unless the player took them off.
import { bootsPace } from '../game/boots.js';

const KEY = 'dreamgravity.boots';
let worn = null;                         // (read once, then kept: asked at every step of a walk)

/** Whether the Swift Boots are worn (on unless the player took them off on this device). */
export function bootsOn() {
    if (worn === null) {
        try { worn = localStorage.getItem(KEY) !== 'off'; } catch { worn = true; }
    }
    return worn;
}
export function setBootsOn(on) {
    worn = !!on;
    try { localStorage.setItem(KEY, worn ? 'on' : 'off'); } catch { /* (on again next time) */ }
}
/** How much faster the hero walks now (1: as anyone): the save's boots (a pair held), worn or taken off. */
export const heroPace = (save) => bootsPace(save, bootsOn());
