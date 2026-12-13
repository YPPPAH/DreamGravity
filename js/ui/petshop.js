// The pet shop (its room: js/data/petshop.js; the rules: js/game/pets.js). No menu: one walks up to a thing.
//   a pen         a pet not yet the player's comes out and follows them, on trial (walked up to again, it goes back); one of
//                 theirs is called out to follow them, or sent back to its pen; an earned one not yet earned says how
//   a tag         one not yet theirs goes on the bill (again: back on its hook); one of theirs goes on the collar of the pet
//                 following them, or comes off it
//   the sacks     five meals more on the bill each time (back to none after the most)
//   a bowl        pet food made of what it takes (fish and fruit), if the player has it; if not, it says what it takes
//   the keeper    adds up the bill and takes the coins. Whoever leaves without paying leaves it all behind.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { PETS } from '../data/pets.js';
import { PETSHOP } from '../data/petshop.js';
import { profileOf } from '../game/profile.js';
import { EARNED_PETS, TAG_NAMES, foodState, following } from '../game/pets.js';
import { h, icon, num, short, button } from './dom.js';
import { now } from './platform.js';
import { heroPicture } from './hero.js';

export const PETSHOP_ROOMS = ['petshop'];
const KEEPER = 'pigtails.auburn.fair.overalls.grey.none';        // (as she is drawn: tools/art/petshop.py KEEPER)
const AWAY = 22;                                                 // art pixels from the counter at which the talk ends
const MEALS_STEP = 5, MEALS_MOST = 50;
const PEN = /^pen_([a-z]+)$/, TAG = /^tag_([a-z]+)$/, MIX = /^mix_([a-z_]+)$/;
const PENS = Object.keys(PETSHOP.places).filter((p) => PEN.test(p)).map((p) => p.slice(4));
const TAGS = Object.keys(PETSHOP.places).filter((p) => TAG.test(p)).map((p) => p.slice(4));
const coins = (n) => short(n).replace('.0', '');
const FOOD_NAMES = { kibble: 'Kibble', berry_mash: 'Berry mash', apple_crunch: 'Apple crunch', honey_treat: 'Honey treat' };
const RARITY = { common: 'common', basic: 'basic', uncommon: 'uncommon', rare: 'rare' };

/** Whether a place of the shop is one of its things (no menu is seen there: it sparkles never). */
export const isPetThing = (place) => PEN.test(place) || TAG.test(place) || MIX.test(place) || place === 'food';

/** What a recipe takes, in words: "2 common fish + 1 Seeds". */
const takes = (recipe) => { const r = T.pets.food[recipe]; return [`${r.fish[1]} ${RARITY[r.fish[0]]} fish`, ...Object.entries(r.needs).map(([id, n]) => `${n} ${CARDS[id].name}`)].join(' + '); };

/** The plates and words of the shop's things for a save at `t`. */
export function petShopInfo(save, t = now()) {
    const p = save.pets, out = { petshop: { status: 'Go in' }, keeper: { status: 'Pay here' } };
    for (const id of PENS) {
        const mine = !!p.have[id];
        if (PETS[id].special && !mine) out[`pen_${id}`] = { status: EARNED_PETS[id].how, plate: { text: '?' } };
        else if (mine) out[`pen_${id}`] = p.with === id ? { status: 'With you: walk up to send it back', plate: { text: 'With you', tone: 'own' } }
            : { status: 'Yours: walk up to call it', plate: { text: 'Yours', tone: 'own' } };
        else out[`pen_${id}`] = { status: `${num(T.pets.price)} coins`, plate: { text: coins(T.pets.price), icon: 'coin' } };
    }
    const pet = following(save);
    for (const k of TAGS) {
        const worn = !!pet && p.have[pet].tag === k;
        out[`tag_${k}`] = { name: `Tag: ${TAG_NAMES[k]}`,
            ...(worn ? { status: `On your ${PETS[pet].name}: walk up to take it off`, plate: { text: 'On pet', tone: 'own' } }
                : p.tags.includes(k) ? { status: pet ? `Yours: walk up to put it on your ${PETS[pet].name}` : 'Yours', plate: { text: 'Yours', tone: 'own' } }
                    : { status: `${num(T.pets.tagPrice)} coins`, plate: { text: coins(T.pets.tagPrice), icon: 'coin' } }) };
    }
    for (const recipe of Object.keys(T.pets.food)) {
        out[`mix_${recipe}`] = { name: FOOD_NAMES[recipe], status: `${takes(recipe)}: ${T.pets.food[recipe].makes} meals`, plate: { text: `+${T.pets.food[recipe].makes}` } };
    }
    out.food = { status: `${num(T.pets.foodPrice)} coins a meal; you have ${num(p.food)}`,
        plate: p.food > 0 ? { text: `${num(p.food)} meals`, tone: 'own' } : { text: coins(T.pets.foodPrice), icon: 'coin' } };
    return out;
}

/** @param {{ ui: object, store: object, world: () => object, onChange: () => void }} opts */
export function createPetShop({ ui, store, world, onChange }) {
    let here = false;
    let trial = null;                            // the pet out of its pen on trial, not paid for
    let tags = [];                               // tags off their hooks, not paid for
    let meals = 0;                               // meals on the bill
    let talk = 0;
    const save = () => store.save;
    // (each line knows how it comes off the bill: back in its pen, on its hook, in the sack)
    const lines = () => [
        ...(trial ? [{ name: `${PETS[trial].name} (a baby)`, price: T.pets.price, drop: () => { trial = null; } }] : []),
        ...tags.map((k) => ({ name: `Tag: ${TAG_NAMES[k]}`, price: T.pets.tagPrice, drop: () => { tags = tags.filter((t) => t !== k); } })),
        ...(meals ? [{ name: `${meals} meals`, price: meals * T.pets.foodPrice, drop: () => { meals = 0; } }] : []),
    ];
    const bill = () => lines().reduce((sum, l) => sum + l.price, 0);

    /** A profile with the pet on trial following (on this screen only). */
    function over(me) {
        return here && trial ? { ...me, animal: `${trial}.b.f` } : me;
    }
    function pens() {
        const p = save().pets;
        for (const id of PENS) {
            const special = PETS[id].special;
            const out = p.with === id || trial === id;
            world().setSprite(`pen_${id}`, out ? (special ? 'pen-gold' : 'pen-none') : special && !p.have[id] ? 'pen-locked' : `pen-${id}`);
        }
        for (const k of TAGS) world().setSprite(`tag_${k}`, tags.includes(k) ? 'tag-none' : `tag-${k}`);
    }
    function dress() {
        pens();
        world().setMe(over(profileOf(save(), now())));
        onChange();
    }
    function hush() { clearInterval(talk); talk = 0; world().setPanel(null); }
    function says(...kids) {
        world().setPanel(h('div', { class: 'tailor', role: 'status' }, h('span', { class: 'tailor-face' }, heroPicture(KEEPER)), h('div', { class: 'tailor-says' }, ...kids)));
        clearInterval(talk);
        const [x, y] = PETSHOP.places.keeper.spot;
        talk = setInterval(() => { const me = world().hero; if (!here || Math.hypot(me.x - x, me.y - y) > AWAY) hush(); }, 200);
    }
    function pay() {
        const total = bill();
        if (save().coins < total) return;
        const pet = trial, bought = [...tags], food = meals;
        if (trial) { if (!ui.act({ type: 'petBuy', pet: trial })) return; trial = null; }
        for (const k of [...tags]) { if (!ui.act({ type: 'petTagBuy', tag: k })) break; tags = tags.filter((t) => t !== k); }
        if (meals) { if (ui.act({ type: 'petFoodBuy', n: meals })) meals = 0; }
        dress();
        // where each thing went, in a line each
        const s = save(), now_ = following(s), worn = now_ && s.pets.have[now_].tag;
        says(h('ul', { class: 'tailor-bill' },
            pet ? h('li', null, `${PETS[pet].name} follows you.`) : null,
            ...bought.map((k) => h('li', null, worn === k ? `${TAG_NAMES[k]}: on your ${PETS[now_].name}.` : `${TAG_NAMES[k]}: on the wall, yours.`)),
            food ? h('li', null, `${food} meals. Tap your pet to feed it.`) : null));
    }
    function counter() {
        const items = lines();
        if (!items.length) { says(h('p', null, 'Walk up to a pen, a tag or the sacks. Then come to me.')); return; }
        const shortBy = bill() - save().coins;
        says(
            h('ul', { class: 'tailor-bill' }, items.map((l) => h('li', null, h('span', null, l.name), h('span', null, icon('coin', 'Coins'), ` ${num(l.price)}`),
                h('button', { type: 'button', class: 'tailor-x', 'aria-label': `Put back ${l.name}`, title: 'Put back', onclick: () => { l.drop(); dress(); counter(); } }, icon('remove', ''))))),
            h('div', { class: 'row' },
                button([`Pay `, icon('coin', 'coins'), ` ${num(bill())}`], pay, { cls: shortBy > 0 ? '' : 'btn--go', disabled: shortBy > 0 }),
                button('Put back', () => { trial = null; tags = []; meals = 0; dress(); hush(); })),
            shortBy > 0 ? h('p', { class: 'tailor-short' }, `You are ${num(shortBy)} coins short.`) : null);
    }

    function pen(id) {
        const p = save().pets;
        if (PETS[id].special && !p.have[id]) { ui.toast(`${PETS[id].name}: never sold. ${EARNED_PETS[id].how}`); return; }
        if (p.have[id]) {                                      // one of theirs: out to follow them, or back in
            trial = null;
            const back = p.with === id;
            if (ui.act({ type: 'petFollow', pet: back ? null : id })) ui.toast(back ? `Your ${PETS[id].name} is back in its pen.` : `Your ${PETS[id].name} follows you.`);
            return;
        }
        trial = trial === id ? null : id;                       // on trial, or back in its pen
    }
    function tag(k) {
        const s = save(), pet = following(s);
        if (!s.pets.tags.includes(k)) { tags = tags.includes(k) ? tags.filter((t) => t !== k) : [...tags, k]; return; }
        if (!pet) { ui.toast('No pet is with you. Walk up to its pen to call it.'); return; }
        const off = s.pets.have[pet].tag === k;
        if (ui.act({ type: 'petTag', pet, tag: off ? null : k })) ui.toast(off ? `The tag is off your ${PETS[pet].name}.` : `Your ${PETS[pet].name} wears it: ${TAG_NAMES[k].toLowerCase()}.`);
    }
    function mix(recipe) {
        const st = foodState(save(), recipe);
        if (!st.ok) {
            ui.toast(`${FOOD_NAMES[recipe]} takes ${takes(recipe)}. You have ${num(st.fish.have)} ${st.fish.rarity} fish${st.needs.map((n) => `, ${num(n.have)} ${CARDS[n.id].name}`).join('')}.`);
            return;
        }
        const r = ui.act({ type: 'petFoodMake', recipe });
        if (r) ui.toast(`Made ${r.made} meals of ${FOOD_NAMES[recipe].toLowerCase()}. You have ${num(r.food)}.`);
    }

    return {
        over,
        /** Walked up to a place of the shop. @returns whether it was one of its own (not the door) */
        visit(place) {
            hush();
            if (place === 'keeper') { counter(); return true; }
            let m;
            if ((m = PEN.exec(place))) pen(m[1]);
            else if ((m = TAG.exec(place))) tag(m[1]);
            else if ((m = MIX.exec(place))) { mix(m[1]); return true; }
            else if (place === 'food') {
                const room = Math.min(MEALS_MOST, T.pets.foodMost - save().pets.food);
                meals = meals + MEALS_STEP > room ? 0 : meals + MEALS_STEP;
            } else return false;
            dress();
            return true;
        },
        /** The line under the room: what is on the bill. */
        hint() {
            const items = lines();
            return items.length ? `${items.map((l) => l.name).join(' + ')}: ${num(bill())} coins. Pay the keeper.` : 'Walk up to a pen, a tag or the sacks. Pay the keeper.';
        },
        /** Came into the shop, or left it: what was not paid for stays behind. */
        setHere(yes) {
            if (yes === here) { if (yes) dress(); return; }
            if (!yes && lines().length) ui.toast(`Not paid for, so it stayed in the shop: ${lines().map((l) => l.name).join(', ')}.`);
            if (!yes) { clearInterval(talk); talk = 0; }
            here = yes;
            trial = null; tags = []; meals = 0;
            if (yes) dress();
        },
        /** The save changed: the pens and hooks follow. */
        refresh() {
            if (!here) return;
            if (trial && save().pets.have[trial]) trial = null;
            tags = tags.filter((k) => !save().pets.tags.includes(k));
            pens();
        },
        get trial() { return trial; },
        get bill() { return lines(); },
    };
}
