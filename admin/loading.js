// The stats page's "Loading screens" (part 71): every loading screen of the game, moving as in the game (loading.html,
// the loading screen alone: tools/loading-scenes.mjs writes it), and when each shows (js/data/loading.js). The owner,
// 2026-12-30: "add a loading screens on the admin just to see them and write when they appear".
import { LOADING_SCENES, LOADING_SEASONAL, LOADING_ZONES } from '../js/data/loading.js';
import { T } from '../js/data/tuning.js';
import { WORLDMAP } from '../js/data/worldmap.js';
import { esc, switcher } from './view.js';

/** What each scene is, for the page: { id: [name, what it shows] } (the scenes' own drawers say more:
 *  tools/art/loading_<id>.py). */
const ABOUT = {
    snow: ['Snowy night at the Outpost', 'The hero beside the snowman; a robin lands on its hat, then the northern lights.'],
    road: ['Dawn on the road', 'The hero walks the road to the Outpost as the sun comes up.'],
    lake: ['Night fishing on the Lake', 'The hero fishes from a boat under the moon; the float dips, a shooting star.'],
    camp: ['The Forest campfire', 'The hero and creatures round a fire; a hare hops in, the fox falls asleep.'],
    plaza: ['The Plaza at dusk', 'The shop fronts at dusk; the street lamps come on one by one.'],
    mine: ['The mine', 'The hero picks at the rock face until it cracks and a geode pops out.'],
    river: ['The River at dusk', 'An otter dives up with a trout; a salmon leaps over the beaver dam.'],
    forest: ['The Forest\u2019s tall grass', 'Eyes glow in the grass, then a wolf leaps out at the hero.'],
    hollow: ['Giant\u2019s Hollow', 'The Moss Giant wakes; the catapult fires a boulder at it.'],
};

/** The size the scenes are shown at: [the screen's size, shown this much smaller]. */
const SIZES = { desk: [1280, 800, 0.25], phone: [390, 844, 0.4] };
const ROOMS = { library: 'Library', museum: 'Museum', townhall: 'Town hall', mine: 'the mine', cave: 'the Cave', deep: 'the Deep',
    casino: 'Casino', casinoup: 'Casino', clothes: 'Clothes shop', clothesback: 'Clothes shop', petshop: 'Pet shop', smithy: 'Blacksmith',
    jeweler: 'Jeweler', magicroom: 'Magic shop' };
const placeName = (id) => (/^mine\d$/.test(id) ? null : WORLDMAP.places[id]?.name || ROOMS[id] || id);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dayOf = ([m, d]) => `${d} ${MONTHS[m - 1]}`;

/** When a scene shows, in a few lines (js/data/loading.js scenesFor). */
function whenOf(id) {
    const season = LOADING_SEASONAL[id], span = season && T.seasons[season];
    const zones = [...new Set(Object.entries(LOADING_ZONES).filter(([, list]) => list.includes(id)).map(([z]) => placeName(z)).filter(Boolean))];
    if (season) {
        const when = `in ${esc(season)} only (${dayOf(span.from)} to ${dayOf(span.to)})`;
        return [`<b>Opening the game:</b> at random, ${when}.`, `<b>Between places:</b> at random on the way anywhere, ${when}: beside each place's own scenes.`];
    }
    return [`<b>Opening the game:</b> at random, all year.`,
        `<b>Between places:</b> ${zones.length ? `on the way to ${esc(zones.join(', '))}` : 'on the way to no place of its own'}; and at random on the way to a place with no scene of its own (the Cave, the Deep).`];
}

/** The part: each scene in a frame, its name, what it shows and when. */
export const loadingPart = (c) => {
    const size = c.ui.lsize === 'phone' ? 'phone' : 'desk', [w, hgt, k] = SIZES[size];
    const card = (id) => { const [name, what] = ABOUT[id] || [id, '']; return `<figure class="ls-card">
        <div class="ls-frame" style="width:${Math.round(w * k)}px;height:${Math.round(hgt * k)}px"><iframe src="loading.html?scene=${id}" title="${esc(name)}" loading="lazy" tabindex="-1" style="width:${w}px;height:${hgt}px;transform:scale(${k})"></iframe></div>
        <figcaption><b>${esc(name)}</b> <small>?scene=${id}</small><p>${esc(what)}</p>${whenOf(id).map((l) => `<p class="quiet">${l}</p>`).join('')}</figcaption></figure>`; };
    return `<div class="bar">${switcher('Screen', 'lsize', [['desk', 'Computer'], ['phone', 'Phone']], size)}</div>
    <div class="ls-cards">${LOADING_SCENES.map(card).join('')}</div>
    <p class="quiet">Each one goes round its three steps as the game loads: the page opening, the server answering, the game there. Between places only the last two show, for a second; going through a shop's door, none. In the game, <code>?scene=lake</code> after the address always shows that one.</p>`;
};
