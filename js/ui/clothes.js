// The clothes shop (the room: js/data/clothes.js): hats, capes, tops and hairstyles. No menu: one walks up to a stand and has on what was on it, the
// stand left empty; walks up to it again and it is back. The tailor at the counter adds up what is tried on and
// takes the coins; whoever leaves without paying leaves it on the stands. What is the player's already says so,
// and is put on and off there for good. The mirror opens the wardrobe. What is tried on shows on this screen only.
import { T } from '../data/tuning.js';
import { HAT_NEEDS, clothName } from '../data/looks.js';
import { CLOTHES } from '../data/clothes.js';
import { defaultProfile, needs, needsSay, profileOf, readLook, writeLook } from '../game/profile.js';
import { h, icon, num, short, button } from './dom.js';
import { heroPicture, wearing } from './hero.js';
import { openWardrobe } from './screens/wardrobe.js';

const AWAY = 22;                                 // art pixels from the counter at which the talk with the tailor ends
const TAILOR = 'buns.white.tan.purple.grey.none';        // (as she is drawn: tools/art/clothesshop.py TAILOR)
const nameOf = clothName;
const PARTS = ['cape', 'top', 'hair'];          // (what of the shop's is part of a look; a hat is worn over it)
/** What is on a stand of the room: { kind: 'hat', 'cape', 'top' or 'hair', id }, or null for a place that is none. */
export const onStand = (place) => { const m = /^(hat|cape|top|hair)_([a-z]+)$/.exec(place); return m && { kind: m[1], id: m[2] }; };
const STANDS = Object.keys(CLOTHES.places).filter(onStand);

/** How the stands stand, for their plates: the price, or that it is the player's. */
export const standInfo = (save) => Object.fromEntries(STANDS.map((place) => {
    const { id } = onStand(place);
    // (a hat for treasure holders only has a crown on its plate in place of the coin: js/data/looks.js HAT_NEEDS)
    const icon = HAT_NEEDS[id] ? 'crown' : 'coin';
    return [place, save.closet.includes(id) ? { status: 'Yours', plate: { text: 'Yours', icon: HAT_NEEDS[id] ? icon : '' } }
        : { status: `${num(T.clothes.prices[id])} coins${HAT_NEEDS[id] ? `, ${needsSay(id).replace(/^The \S+ is o/, 'o').replace(/\.$/, '')}` : ''}`, plate: { text: short(T.clothes.prices[id]).replace('.0', ''), icon } }];
}));

/** @param {{ ui: object, store: object, world: () => object, onChange: () => void }} opts */
export function createClothes({ ui, store, world, onChange }) {
    let here = false;
    let on = {};                                 // what is tried on and not paid: { hat, cape, top, hair } (ids)
    let talk = 0;                                // the timer that ends the talk at the counter once one walks off
    const unpaid = () => Object.values(on);
    const bill = () => unpaid().reduce((sum, id) => sum + T.clothes.prices[id], 0);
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
            h('ul', { class: 'tailor-bill' }, items.map((id) => h('li', null, h('span', null, nameOf(id)), h('span', null, icon('coin', 'Coins'), ` ${num(T.clothes.prices[id])}`)))),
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
            if (needs(store.save, id)) { ui.toast(needsSay(id)); return true; }       // (the crown: not even tried on without the treasure)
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
