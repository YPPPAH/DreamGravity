// The clothes shop (the room: js/data/clothes.js): hats, capes, tops, hairstyles and hair dyes. No menu: one walks up to a stand
// and has on what was on it, the stand left empty; walks up to it again and it is back. The tailor at the counter adds up what
// is tried on and takes the coins; whoever leaves without paying leaves it on the stands. What is the player's has no price
// on its stand, and is put on and off there for good. The mirror opens the wardrobe. What is tried on shows on this screen only.
import { T } from '../data/tuning.js';
import { clothName, kindOf } from '../data/looks.js';
import { CLOTHES } from '../data/clothes.js';
import { defaultProfile, profileOf, readLook, writeLook } from '../game/profile.js';
import { h, icon, num, short, button } from './dom.js';
import { heroPicture, wearing } from './hero.js';
import { openWardrobe } from './screens/wardrobe.js';

const AWAY = 22;                                 // art pixels from the counter at which the talk with the tailor ends
const TAILOR = 'buns.white.tan.purple.grey.none';        // (as she is drawn: tools/art/clothesshop.py TAILOR)
const nameOf = clothName;
const PARTS = ['cape', 'top', 'hair', 'hairc'];         // (what of the shop's is part of a look; a hat is worn over it)
const priceOf = (id) => T.clothes.prices[kindOf(id)];
/** What is on a stand of the room: { kind: 'hat', 'cape', 'top', 'hair' or 'hairc', id }, or null for a place that is none. */
export const onStand = (place) => { const m = /^(hat|cape|top|hair|hairc)_([a-z]+)$/.exec(place); return m && { kind: m[1], id: m[2] }; };
const STANDS = Object.keys(CLOTHES.places).filter(onStand);

// (the dye bottles stand close on one cabinet: one plate for all of them, over the middle one, "each")
const DYES_ON_SHELF = STANDS.filter((place) => onStand(place).kind === 'hairc').sort((a, b) => CLOTHES.places[a].spot[0] - CLOTHES.places[b].spot[0]);
const SHELF_PLATE = DYES_ON_SHELF[DYES_ON_SHELF.length >> 1];
const coins = (id) => short(priceOf(id)).replace('.0', '');

/** How the stands stand, for their plates: the price, or nothing once it is the player's. */
export const standInfo = (save) => {
    const dyesLeft = DYES_ON_SHELF.map((place) => onStand(place).id).filter((id) => !save.closet.includes(id));
    return Object.fromEntries(STANDS.map((place) => {
        const { kind, id } = onStand(place);
        const status = save.closet.includes(id) ? 'Yours' : `${num(priceOf(id))} coins`;
        if (kind === 'hairc') return [place, { status, ...(place === SHELF_PLATE && dyesLeft.length ? { plate: { text: `${coins(dyesLeft[0])} each`, icon: 'coin' } } : {}) }];
        return [place, save.closet.includes(id) ? { status } : { status, plate: { text: coins(id), icon: 'coin' } }];
    }));
};

/** @param {{ ui: object, store: object, world: () => object, onChange: () => void }} opts */
export function createClothes({ ui, store, world, onChange }) {
    let here = false;
    let on = {};                                 // what is tried on and not paid: { hat, cape, top, hair } (ids)
    let talk = 0;                                // the timer that ends the talk at the counter once one walks off
    const unpaid = () => Object.values(on);
    const bill = () => unpaid().reduce((sum, id) => sum + priceOf(id), 0);
    /** What the player has on, as others see it: { hat, cape, top, hair }. */
    const worn = () => { const me = profileOf(store.save); return { hat: me.hat || null, ...readLook(me.look) }; };
    /** A profile with what is tried on over it. */
    function over(me) {
        if (!here || !unpaid().length) return me;
        const parts = readLook(me.look);
        for (const part of PARTS) if (on[part]) parts[part] = on[part];
        return { ...me, hat: on.hat || me.hat, look: writeLook(parts) };
    }
    /** What one of the player's own comes off for: no hat, no cape, the plain top and hair made for the game. */
    const bare = (kind) => ({ hat: null, cape: 'none', ...readLook(defaultProfile(store.save.seed).look) })[kind];

    function stands() {
        const now = { ...worn(), ...on };
        for (const place of STANDS) {
            const { kind, id } = onStand(place);
            world().setSprite(place, now[kind] === id ? `${kind}-none` : CLOTHES.places[place].sprite);
        }
    }
    function dress() {
        stands();
        world().setMe(over(profileOf(store.save)));
        onChange();
    }
    function hush() { clearInterval(talk); talk = 0; world().setPanel(null); }

    /** The tailor says something, at the bottom of the screen, for as long as one stands at the counter. */
    function says(...kids) {
        world().setPanel(h('div', { class: 'tailor', role: 'status' }, h('span', { class: 'tailor-face' }, heroPicture(TAILOR)), h('div', { class: 'tailor-says' }, ...kids)));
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
    function counter() {
        const items = unpaid();
        if (!items.length) { says(h('p', null, 'Walk up to a stand to try something on. Then come to me.')); return; }
        const short = bill() - store.save.coins;
        says(
            h('ul', { class: 'tailor-bill' }, items.map((id) => h('li', null, h('span', null, nameOf(id)), h('span', null, icon('coin', 'Coins'), ` ${num(priceOf(id))}`)))),
            h('div', { class: 'row' },
                button([`Pay `, icon('coin', 'coins'), ` ${num(bill())}`], pay, { cls: short > 0 ? '' : 'btn--go', disabled: short > 0 }),
                button('Put back', () => { on = {}; dress(); hush(); })),
            short > 0 ? h('p', { class: 'tailor-short' }, `You are ${num(short)} coins short.`) : null);
    }

    return {
        over,
        /** Walked up to a place of the shop. @returns whether it was one of its own (not the door) */
        visit(place) {
            hush();
            if (place === 'mirror') { openWardrobe(ui); return true; }
            if (place === 'tailor') { counter(); return true; }
            const stand = onStand(place);
            if (!stand) return false;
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
        hint() {
            const items = unpaid();
            return items.length ? `${items.map(nameOf).join(' + ')}: ${num(bill())} coins. Pay at the counter.` : 'Walk up to a stand to try on what is on it.';
        },
        /** Came into the shop, or left it: what was not paid for stays behind. */
        setHere(yes) {
            if (!yes && !here) return;
            if (here && !yes && unpaid().length) ui.toast(`Not paid for, so it went back: ${unpaid().map(nameOf).join(', ')}.`);
            if (!yes) { clearInterval(talk); talk = 0; }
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
