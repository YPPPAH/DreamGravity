// The stats page's clothes, beside the cards in "All cards" (admin/cards.js): every hat, cape, top, hairstyle, dye, pair of
// boots and accessory of the game, each on a player, with where it comes from and how many have it and wear it. Where
// from is read from the game's own lists (js/data/looks.js, js/game/stock.js, the events' shops), so it is never out of date.
import { T } from '../js/data/tuning.js';
import { CARDS } from '../js/data/cards.js';
import { HAT_NAMES, HAT_NEEDS, CAPES, TOPS, HAIRS, FREE_HAIRS, DYES, BOOTS, ACCESSORIES, NOT_SOLD_YET, SEASONAL, WEEKLY, REWARDS, CAT_EARS, clothName, forSale } from '../js/data/looks.js';
import { readLook, writeLook } from '../js/game/profile.js';
import { stockAt, seasonalAt, weeklyAt } from '../js/game/stock.js';
import { esc, empty, num, pressed } from './view.js';

/** The kinds, in the order they are shown: [kind, heading, its pieces]. */
export const KINDS = [
    ['hat', 'Hats', Object.keys(HAT_NAMES)],
    ['cape', 'Capes', Object.keys(CAPES)],
    ['top', 'Tops', Object.keys(TOPS)],
    ['hair', 'Hairstyles', Object.keys(HAIRS)],
    ['hairc', 'Hair dyes', Object.keys(DYES)],
    ['boots', 'Boots', BOOTS],
    ['face', 'Face', Object.keys(ACCESSORIES.face)],
    ['neck', 'Neck', Object.keys(ACCESSORIES.neck)],
    ['back', 'Back', Object.keys(ACCESSORIES.back)],
];
const KIND = Object.fromEntries(KINDS.flatMap(([kind, , ids]) => ids.map((id) => [id, kind])));
const FREE = new Set([...FREE_HAIRS, 'leather']);
const SEASON_MONTHS = { spring: 'March to May', summer: 'June to August', autumn: 'September to November', winter: 'December to February' };
const first = (x) => x.replace(/^./, (c) => c.toUpperCase());
const nameOf = (id) => (FREE.has(id) ? { leather: 'Leather boots' }[id] || `${HAIRS[id]} hair` : clothName(id));

// ---------------------------------------------------------------- where it comes from
/**
 * How a piece is had: { how (a short word for its card), tone (its colour's name), lines: [[where, what]] }.
 * `how`: 'Everybody', 'Shop', 'Season', 'Weekly', 'Earned', 'Event', 'Not yet'.
 */
export function sourceOf(id) {
    const kind = KIND[id], price = T.clothes.prices[kind];
    if (FREE.has(id)) return { how: 'Everybody', lines: [['Everybody has it', 'from the start']] };
    if (REWARDS[id]) return { how: 'Earned', lines: [['Earned', REWARDS[id].replace(/\.$/, '')], ['Kept', 'for good, once earned']] };
    if (HAT_NEEDS[id]) return { how: 'Earned', lines: [['Worn while holding', `the ${CARDS[HAT_NEEDS[id]].name}, a treasure`]] };
    const event = Object.values(T.event).flatMap((e) => (e?.shop || []).filter((x) => x.hat === id).map((x) => [`${e.name} event’s shop`, `${num(x.price)} ${(e.currency || 'coins').toLowerCase()}`]));
    if (event.length) return { how: 'Event', lines: event };
    if (CAT_EARS.includes(id)) return { how: 'Not yet', lines: [['Nobody can have it yet', 'for finding the hidden cats, when there are any']] };
    if (NOT_SOLD_YET.includes(kind)) return { how: 'Not yet', lines: [['Not sold yet', 'shown on the wall of the clothes shop’s back room']] };
    if (!forSale(id)) return { how: 'Not yet', lines: [['Nowhere', '']] };
    const cost = `${num(price)} coins (${Math.round(T.clothes.sale.off * 100)}% less on a day it is on sale)`;
    const season = Object.keys(SEASONAL).find((s) => SEASONAL[s].includes(id));
    if (season) {
        const turns = SEASONAL[season].length > T.clothes.season;
        return { how: 'Season', lines: [['Clothes shop, back room', `the season’s corner, ${first(season)} (${SEASON_MONTHS[season]})${turns ? ', taking turns week by week' : ''}`], ['Price', cost]] };
    }
    if (WEEKLY.includes(id)) {
        const n = T.clothes.weekly[kind], pool = WEEKLY.filter((x) => KIND[x] === kind).length;
        return { how: 'Weekly', lines: [['Clothes shop, back room', `this week’s stands: ${n} of ${pool} ${kind === 'hat' ? 'hats' : `${kind}s`} at a time, every week others`], ['Price', cost]] };
    }
    const room = ['boots', 'face', 'neck'].includes(kind) ? 'Clothes shop, back room' : 'Clothes shop';
    return { how: 'Shop', lines: [[room, 'always'], ['Price', kind === 'boots' || kind === 'hairc' ? `${num(price)} coins` : cost]] };
}
const TONE = { Everybody: '#b4b9d8', Shop: '#8ae89a', Season: '#9fe8ff', Weekly: '#86c0ff', Earned: '#ffd24a', Event: '#ff9ec8', 'Not yet': '#6a7090' };

// ---------------------------------------------------------------- who has it
/**
 * How many have and wear each piece: { id: { has, wears } }, or null when the numbers do not say (the server's stats from
 * before players' closets were counted). Who wears a hat is its own field; the rest is in the look.
 */
export function owners(b) {
    if (!b.players.some((p) => Array.isArray(p.closet))) return null;
    const out = Object.fromEntries(Object.keys(KIND).map((id) => [id, { has: 0, wears: 0 }]));
    for (const p of b.players) {
        for (const id of p.closet || []) if (out[id]) out[id].has++;
        const look = readLook(p.look || '') || {};
        for (const id of new Set([look.hair, look.hairc, look.cape, look.top, look.boots, look.face, look.neck, look.back, p.hat])) if (out[id]) out[id].wears++;
    }
    for (const id of FREE) out[id].has = b.players.length;
    for (const [id, card] of Object.entries(HAT_NEEDS)) out[id].has = b.held.find((h) => h[0] === card)?.[2] || 0;          // (whoever holds the treasure may wear it)
    return out;
}

// ---------------------------------------------------------------- pictures
const SHOWN_ON = 'short.brown.light.cream.grey.none';          // (the plain look the pieces are shown on)
/** A player wearing it (a plain look besides): the outfit's word (js/ui/hero.js). */
export function outfitOf(id) {
    const kind = KIND[id], parts = readLook(SHOWN_ON);
    if (kind === 'hat') return `${writeLook(parts)}-${id}`;
    return writeLook({ ...parts, [kind]: id });
}
/** Where a picture goes: admin.js draws it in (fillPics), on the page only. */
const pic = (id, view = KIND[id] === 'back' ? 'up' : 'down', big = false) => `<span class="cpic${big ? ' big' : ''}" data-look="${esc(outfitOf(id))}" data-view="${view}"></span>`;
/** Draws the players into every empty picture place under `root` (from the game's own drawing: js/ui/hero.js). */
export async function fillPics(root) {
    const spots = [...root.querySelectorAll('.cpic:empty')];
    if (!spots.length) return;
    const { heroSheet } = await import('../js/ui/hero.js');
    const { HERO } = await import('../js/data/hero.js');
    const [w, h] = HERO.frame;
    for (const el of spots) {
        if (el.firstChild) continue;
        const sheet = heroSheet(el.dataset.look), c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        c.getContext('2d').drawImage(sheet, 0, HERO.rows.indexOf(el.dataset.view) * h, w, h, 0, 0, w, h);
        el.append(c);
    }
}

// ---------------------------------------------------------------- the gallery
/** c.ui: q (the words looked for), only ('none': nobody has it). */
export function clothGallery(c) {
    const q = (c.ui.q || '').trim().toLowerCase(), who = owners(c.b);
    const words = (id) => `${nameOf(id)} ${sourceOf(id).how} ${KINDS.find(([k]) => k === KIND[id])[1]}`.toLowerCase();
    const shown = (id) => (!q || words(id).includes(q)) && (c.ui.only !== 'none' || (who && !who[id].has));
    const all = Object.keys(KIND), got = who ? all.filter((id) => who[id].has > 0).length : null;
    const sections = KINDS.map(([kind, head, ids]) => {
        const list = ids.filter(shown);
        return list.length ? `<h3 class="ghead">${head} <small>${list.length}</small></h3><div class="gallery">${list.map((id) => {
            const s = sourceOf(id), n = who?.[id];
            return `<button type="button" class="gcard ccard${n && !n.has ? ' nobody' : ''}" data-cloth="${id}" style="--t:${TONE[s.how]}">${pic(id)}<b>${esc(nameOf(id))}</b><small>${s.how}</small>${n ? `<span class="pips"><span class="pip" title="Have it">${num(n.has)}</span><span class="pip worn" title="Wear it now">${num(n.wears)}</span></span>` : ''}</button>`;
        }).join('')}</div>` : '';
    }).join('');
    return `<div class="gbar"><input class="find" type="search" autocomplete="off" id="seek" placeholder="Name, kind or where from" aria-label="Find a piece" value="${esc(c.ui.q || '')}">${who ? `<button type="button" class="btn" data-set="only" data-to="${c.ui.only === 'none' ? 'all' : 'none'}" ${pressed(c.ui.only === 'none')}>Nobody has it</button>` : ''}</div>
    <p class="lead">${who ? `<b>${got} of ${all.length}</b> are in somebody’s wardrobe` : `<b>${all.length}</b> pieces`}</p>
    <div class="key">${Object.entries(TONE).map(([how, colour]) => `<span style="--c:${colour}">${how}</span>`).join('')}</div>
    ${sections || empty('No piece is like that.')}
    <p class="quiet">${who ? 'The numbers: players who have it, and who wear it now. ' : 'How many have it is counted once the new stats query is in (tools/supabase/schema.sql). '}Press a piece for where it comes from.</p>`;
}

// ---------------------------------------------------------------- one piece
const dl = (list) => `<dl>${list.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
/** What the box says about one piece. */
export function clothBox(c, id, now = c.b.now) {
    const kind = KIND[id], s = sourceOf(id), n = owners(c.b)?.[id], head = KINDS.find(([k]) => k === kind)[1];
    const today = FREE.has(id) ? null : stockAt(now).has(id) ? 'On the stands now' : forSale(id) ? 'Not on the stands now' : null;
    const turns = SEASONAL[Object.keys(SEASONAL).find((x) => SEASONAL[x].includes(id))]?.length > T.clothes.season && seasonalAt(now).includes(id);
    const week = Object.values(weeklyAt(now)).flat().includes(id);
    return `<div class="boxhead big cloth"><span class="cviews">${['down', 'side', 'up'].map((v) => pic(id, v, true)).join('')}</span><div><h3>${esc(nameOf(id))}</h3><p><small class="tier"><i class="sw" style="background:${TONE[s.how]}"></i>${s.how}</small> · ${head}</p></div></div>
    <h4>Where it comes from</h4>${dl(s.lines.map(([a, b]) => [esc(a), esc(b) || 'yes']))}
    ${today ? `<p>${today}${week ? ', this week' : turns ? ', its turn this week' : ''}.</p>` : ''}
    <h4>In the game now</h4>${n ? dl([['Players who have it', `${num(n.has)} of ${num(c.b.players.length)}`], ['Wear it now', num(n.wears)]]) : empty('Counted once the new stats query is in.')}
    <button type="button" class="btn" data-shut>Close</button>`;
}
