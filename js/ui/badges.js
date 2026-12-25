// Badges worn by the name. A player picks one of the badges they have (js/game/sheet.js BADGES) on their own profile
// (js/ui/profile.js), or none; it is the wearBadge move (js/game/ops.js), and wornBadge (sheet.js) says what is worn.
// Its plate (assets/badge/<id>.png, tools/art/badges.py) shows by their name over their head in the world
// (js/ui/world.js), by their lines in the chat (js/ui/chat.js) and by their name on their profile. Others' badges come
// with their look over the live channel (js/ui/lobby.js wornLook). Nothing shows while the owner has badges switched
// off (js/data/features.js 'badges').
import { BADGES } from '../game/sheet.js';
import { featureOn } from '../data/features.js';
import { pix } from './dom.js';
import { tr } from '../lang/index.js';

const BY_ID = new Map(BADGES.map((b) => [b.id, b]));

/** A badge's plate, its picture. */
export const plateSrc = (id) => `assets/badge/${id}.png`;

/** Whether badges show now (the owner's switch). */
export const badgesOn = () => featureOn('badges');

/** The badge `id` as it shows: its id, or null (none, not a badge, or badges switched off). */
export const shownBadge = (id) => (id && BY_ID.has(id) && badgesOn() ? id : null);

/** A badge's plate as a picture, its name said (`cls`: where it is), or null when there is none to show. */
export function plateEl(id, cls = '') {
    const b = shownBadge(id) ? BY_ID.get(id) : null;
    if (!b) return null;
    const el = pix(plateSrc(b.id), b.name, `badge-plate ${cls}`);
    el.title = tr(b.name);
    return el;
}
