// The clothes shop (its rooms: js/data/clothes.js, and the back room through the arch, js/data/clothesback.js): hats, capes,
// tops, hairstyles, hair dyes, boots and accessories. No menu: one walks up to a stand and has on what was on it, the stand left
// empty; walks up to it again and it is back. The tailor at the counter adds up what is tried on and takes the coins; whoever
// leaves the shop without paying leaves it on the stands (going from one room to the other is not leaving). What is the player's
// has no price on its stand, and is put on and off there for good. The mirror opens the wardrobe. What is tried on shows on this
// screen only. In the back room some stands change with the date (js/game/stock.js): the season's, and the week's.
import { T } from '../data/tuning.js';
import { clothName, kindOf } from '../data/looks.js';
import { CLOTHES } from '../data/clothes.js';
import { CLOTHESBACK } from '../data/clothesback.js';
import { defaultProfile, profileOf, readLook, writeLook } from '../game/profile.js';
import { priceAt, saleAt, seasonalAt, seasonOf, weeklyAt } from '../game/stock.js';
import { h, icon, num, short, button } from './dom.js';
import { now } from './platform.js';
import { heroPicture, wearing } from './hero.js';
import { openWardrobe } from './screens/wardrobe.js';
import { createBasket } from './basket.js';

/** The shop's rooms (js/ui/scenes.js). */
export const CLOTHES_ROOMS = ['clothes', 'clothesback'];
const AWAY = 22;                                 // art pixels from the counter at which the talk with the tailor ends
const TAILOR = 'buns.white.tan.purple.grey.none';        // (as she is drawn: tools/art/clothesshop.py TAILOR)
const WINTER_HAT = 'antlers';                            // (and what she wears in winter: WINTER_HAT there)
const nameOf = clothName;
const PARTS = ['cape', 'top', 'hair', 'hairc', 'boots', 'face', 'neck'];         // (what of the shop's is part of a look; a hat is worn over it)
const KINDS = 'hat|cape|top|hair|hairc|boots|face|neck';
/** What is on a stand that always has the same: { kind, id }, or null for a place that is none. */
export const onStand = (place) => { const m = new RegExp(`^(${KINDS})_([a-z]+)$`).exec(place); return m && { kind: m[1], id: m[2] }; };
const SLOT = /^(season|weekhat|weekcape|weektop)_(\d+)$/;
/** What is on a stand at `t`, whether it always has the same or what it has changes (the back room's): { kind, id }, or null. */
export function standing(place, t) {
    const fixed = onStand(place);
    if (fixed) return fixed;
    const m = SLOT.exec(place);
    if (!m) return null;
    const id = m[1] === 'season' ? seasonalAt(t)[m[2] - 1] : weeklyAt(t)[m[1].slice(4)]?.[m[2] - 1];
    return id ? { kind: kindOf(id), id } : null;
}
/** Whether a place of the shop is one of its stands (or the season's sign): walked up to, it is no menu that was seen. */
export const isStand = (place) => !!onStand(place) || SLOT.test(place) || place === 'seasonsign';

const ROOM_PLACES = { ...CLOTHES.places, ...CLOTHESBACK.places };
const STANDS = Object.keys(ROOM_PLACES).filter((place) => onStand(place) || SLOT.test(place));
// (things that stand close on one cabinet, case or shelf, as the dyes: one plate for all of them, over the middle one, "each")
const ROWS_OF = Object.values(STANDS.filter((place) => ['hairc', 'boots', 'face', 'neck'].includes(onStand(place)?.kind)).reduce((rows, place) => {
    const [x, y] = ROOM_PLACES[place].spot;
    const key = `${onStand(place).kind}@${y}${x < 216 ? '<' : '>'}`;            // (one case or shelf: the same row, the same side of the runner)
    (rows[key] ||= []).push(place);
    return rows;
}, {})).map((row) => row.sort((a, b) => ROOM_PLACES[a].spot[0] - ROOM_PLACES[b].spot[0]));
const PLATE_OF = new Map(ROWS_OF.map((row) => [row[row.length >> 1], row]));
const IN_A_ROW = new Set(ROWS_OF.flat());
const coins = (n) => short(n).replace('.0', '');
const SEASON_NAMES = { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' };

/** How the stands stand at `t`, for their plates: the price (the day's sale marked), or nothing once it is the player's; in a
 * row under one plate (the dyes, the back room's shelves) a green tick on each of the player's own (`own`: js/ui/world.js). */
export const standInfo = (save, t = now()) => {
    const sale = saleAt(save, t);
    const me = profileOf(save);
    const worn = { hat: me.hat || null, ...readLook(me.look) };
    const season = seasonOf(t);
    const out = {
        backroom: { status: `${SEASON_NAMES[season]} clothes, this week's, boots and more` },
        seasonsign: { status: `${SEASON_NAMES[season]}: what the shop has until the season ends` },
    };
    for (const place of STANDS) {
        const thing = standing(place, t);
        if (!thing) { out[place] = { name: 'Something of the season', status: '' }; continue; }
        const { id } = thing;
        const mine = save.closet.includes(id);
        const on = mine && worn[thing.kind] === id;
        const price = priceAt(save, id, t);
        const status = on ? 'Wearing: walk up to take it off' : mine ? 'Yours: walk up to put it on' : `${num(price)} coins${sale.includes(id) ? `, ${Math.round(T.clothes.sale.off * 100)}% off today` : ''}`;
        const named = SLOT.test(place) ? { name: nameOf(id) } : {};
        if (IN_A_ROW.has(place)) {
            const row = PLATE_OF.get(place);
            const left = row?.filter((p) => !save.closet.includes(onStand(p).id));
            out[place] = { ...named, status, own: on ? 'worn' : mine ? 'yours' : '', ...(left?.length ? { plate: { text: `${coins(priceAt(save, onStand(left[0]).id, t))} each`, icon: 'coin' } } : {}) };
        } else if (mine) out[place] = { ...named, status };
        else out[place] = { ...named, status, plate: { ...(sale.includes(id) ? { was: coins(T.clothes.prices[kindOf(id)]) } : {}), text: coins(price), icon: 'coin' } };
    }
    return out;
};

/** @param {{ ui: object, store: object, world: () => object, onChange: () => void }} opts */
export function createClothes({ ui, store, world, onChange }) {
    let here = false;
    let on = {};                                 // what is tried on and not paid: { hat, cape, top, hair, hairc, boots, face, neck } (ids)
    let talk = 0;                                // the timer that ends the talk at the counter once one walks off
    const basket = createBasket({ world, carry: false });
    const unpaid = () => Object.values(on);
    const priceOf = (id) => priceAt(store.save, id, now());
    const bill = () => unpaid().reduce((sum, id) => sum + priceOf(id), 0);
    /** What the player has on, as others see it: { hat, cape, top, hair, ... }. */
    const worn = () => { const me = profileOf(store.save); return { hat: me.hat || null, ...readLook(me.look) }; };
    /** A profile with what is tried on over it. */
    function over(me) {
        if (!here || !unpaid().length) return me;
        const parts = readLook(me.look);
        for (const part of PARTS) if (on[part]) parts[part] = on[part];
        return { ...me, hat: on.hat || me.hat, look: writeLook(parts) };
    }
    /** What one of the player's own comes off for: no hat, cape or accessory, the leather boots, the plain top and hair made for the game. */
    const bare = (kind) => ({ hat: null, cape: 'none', face: 'none', neck: 'none', boots: 'leather', ...readLook(defaultProfile(store.save.seed).look) })[kind];

    function stands() {
        const t = now(), season = seasonOf(t);
        const now_ = { ...worn(), ...on };
        world().setSprite('seasonsign', `sign-${season}`);
        world().setSprite('tailor', season === 'winter' ? 'counter-winter' : 'counter');          // (reindeer antlers on, in winter)
        for (const place of STANDS) {
            const thing = standing(place, t);
            world().setSprite(place, !thing ? `season-${season}` : now_[thing.kind] === thing.id ? `${thing.kind}-none` : `${thing.kind}-${thing.id}`);
        }
    }
    function dress() {
        stands();
        world().setMe(over(profileOf(store.save)));
        // (what is tried on is worn: the basket's list in the corner says what it comes to, and puts a thing back)
        if (here) basket.show(unpaid().map((id) => {
            const [full, price] = [T.clothes.prices[kindOf(id)], priceOf(id)];
            return { name: nameOf(id), price, ...(price < full ? { was: full } : {}), drop: () => drop(id) };
        }), 'Pay at the counter.');
        onChange();
    }
    function hush() { clearInterval(talk); talk = 0; world().setPanel(null); }

    /** The tailor says something, at the bottom of the screen, for as long as one stands at the counter. */
    function says(...kids) {
        world().setPanel(h('div', { class: 'tailor', role: 'status' }, h('span', { class: 'tailor-face' }, heroPicture(wearing(TAILOR, seasonOf(now()) === 'winter' ? WINTER_HAT : null))), h('div', { class: 'tailor-says' }, ...kids)));
        clearInterval(talk);
        const [x, y] = CLOTHES.places.tailor.spot;
        talk = setInterval(() => { const me = world().hero; if (!here || Math.hypot(me.x - x, me.y - y) > AWAY) hush(); }, 200);
    }
    function pay() {
        const items = unpaid();
        if (!ui.act({ type: 'clothesBuy', items })) return;
        on = {};
        dress();
        says(h('p', null, items.length > 1 ? 'Thank you! They suit you.' : 'Thank you! It suits you.'));
    }
    /** One thing taken off the bill: back on its stand. */
    function drop(id) {
        for (const [kind, on_] of Object.entries(on)) if (on_ === id) delete on[kind];
        dress();
        if (talk) counter();
    }
    function counter() {
        const items = unpaid();
        if (!items.length) { says(h('p', null, 'Walk up to a stand to try something on. Then come to me.')); return; }
        const short = bill() - store.save.coins;
        says(
            h('ul', { class: 'tailor-bill' }, items.map((id) => {
                const [full, price] = [T.clothes.prices[kindOf(id)], priceOf(id)];
                // (on sale: the old price crossed out on its line, and how much off)
                const cut = price < full ? [h('s', { class: 'tailor-was' }, num(full)), h('b', { class: 'tailor-off' }, `-${Math.round(T.clothes.sale.off * 100)}%`)] : [];
                return h('li', { class: cut.length ? 'is-sale' : '' }, h('span', null, nameOf(id)), h('span', null, ...cut, icon('coin', 'Coins'), ` ${num(price)}`),
                    h('button', { type: 'button', class: 'tailor-x', 'aria-label': `Put back ${nameOf(id)}`, title: 'Put back', onclick: () => drop(id) }, icon('remove', '')));
            })),
            h('div', { class: 'row' },
                button([`Pay `, icon('coin', 'coins'), ` ${num(bill())}`], pay, { cls: short > 0 ? '' : 'btn--go', disabled: short > 0 }),
                button('Put back', () => { on = {}; dress(); hush(); })),
            short > 0 ? h('p', { class: 'tailor-short' }, `You are ${num(short)} coins short.`) : null);
    }

    return {
        over,
        /** Walked up to a place of the shop. @returns whether it was one of its own (not a door) */
        visit(place) {
            hush();
            if (place === 'mirror') { openWardrobe(ui, { mirror: true }); return true; }
            if (place === 'tailor') { counter(); return true; }
            if (place === 'seasonsign') { ui.toast(standInfo(store.save).seasonsign.status); return true; }
            const stand = standing(place, now());
            if (!stand) return SLOT.test(place);             // (a stand the season leaves empty: nothing to try on)
            const { kind, id } = stand;
            if (store.save.closet.includes(id)) {                // the player's own: put on, or taken off
                delete on[kind];
                const next = worn()[kind] === id ? bare(kind) : id;
                ui.act({ type: 'setProfile', ...(kind === 'hat' ? { hat: next } : { look: writeLook({ ...readLook(profileOf(store.save).look), [kind]: next }) }) });
            } else if (on[kind] === id) delete on[kind];         // put back on its stand
            else on[kind] = id;
            dress();
            return true;
        },
        /** The line under the room: what is tried on and what it comes to. */
        hint() { return 'Walk up to a stand to try on what is on it. Pay at the counter.'; },
        /** Came into the shop, went from one of its rooms to the other, or left it: what was not paid for stays behind. */
        setHere(yes) {
            if (!yes && !here) return;
            if (yes && here) { dress(); return; }            // (the other room: what is tried on comes along)
            if (here && !yes && unpaid().length) ui.toast(`Not paid for, so it went back: ${unpaid().map(nameOf).join(', ')}.`);
            if (!yes) { clearInterval(talk); talk = 0; basket.hide(); }
            here = yes;
            on = {};
            if (yes) dress();
        },
        /** The save changed (the wardrobe, the server): the stands follow. */
        refresh() {
            if (!here) return;
            for (const [kind, id] of Object.entries(on)) if (store.save.closet.includes(id)) delete on[kind];
            stands();
        },
        get trying() { return { ...on }; },
    };
}
