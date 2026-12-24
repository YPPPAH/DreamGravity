// Where fireflies may hover at night (js/game/night.js nightLife, T.night.life.fireflies), by map: [x, y, standX, standY]
// as the shake spots (js/data/shake-spots.js), the point walked into both times. On open ground by the Plaza's trees,
// 40 px apart at least (picked from its walk grid, js/data/plaza.js). In an order that gives each slot (every n-th) places
// far apart: the top right corner, the left, the right, the bottom.
export const FIREFLY_SPOTS = {
    plaza: [[479, 92, 479, 92], [247, 172, 247, 172], [453, 172, 453, 172], [441, 420, 441, 420], [184, 416, 184, 416],
        [520, 85, 520, 85], [247, 284, 247, 284], [442, 110, 442, 110], [453, 284, 453, 284], [542, 416, 542, 416]],
};
