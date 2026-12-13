// The pet shop (its room: js/data/petshop.js; the rules: js/game/pets.js). No menu: one walks up to a thing.
//   a pen         a pet not yet the player's comes out and follows them, on trial (walked up to again, it goes back); one of
//                 theirs is called out to follow them, or sent back to its pen; an earned one not yet earned says how
//   a tag         one not yet theirs goes on the bill (again: back on its hook); one of theirs goes on the collar of the pet
//                 following them, or comes off it
//   the sacks     five meals more on the bill each time (back to none after the most)
//   the table     a panel of its four foods: what each takes (and how much of it the player has), how many batches to make
//   the keeper    adds up the bill and takes the coins. Whoever leaves without paying leaves it all behind.
// What is taken and not paid for is in the hero's basket (js/ui/basket.js), its list in the room's corner.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { PETS } from '../data/pets.js';
import { PETSHOP } from '../data/petshop.js';
import { profileOf } from '../game/profile.js';
import { EARNED_PETS, TAG_NAMES, batchesOf, foodState, following } from '../game/pets.js';
import { h, icon, num, pix, short, button } from './dom.js';
import { createBasket } from './basket.js';
import { now } from './platform.js';
import { heroPicture } from './hero.js';

export const PETSHOP_ROOMS = ['petshop'];
const KEEPER = 'pigtails.auburn.fair.overalls.grey.none';        // (as she is drawn: tools/art/petshop.py KEEPER)
const AWAY = 22;                                                 // art pixels from the counter at which the talk ends
const MEALS_STEP = 5, MEALS_MOST = 50;
const PEN = /^pen_([a-z]+)$/, TAG = /^tag_([a-z]+)$/;
const PENS = Object.keys(PETSHOP.places).filter((p) => PEN.test(p)).map((p) => p.slice(4));
const TAGS = Object.keys(PETSHOP.places).filter((p) => TAG.test(p)).map((p) => p.slice(4));
const coins = (n) => short(n).replace('.0', '');
const FOOD_NAMES = { kibble: 'Kibble', berry_mash: 'Berry mash', apple_crunch: 'Apple crunch', honey_treat: 'Honey treat' };
const RARITY = { common: 'common', basic: 'basic', uncommon: 'uncommon', rare: 'rare' };

/** Whether a place of the shop is one of its things (no menu is seen there: it sparkles never). */
export const isPetThing = (place) => PEN.test(place) || TAG.test(place) || place === 'mixer' || place === 'food';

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
    const ready = Object.keys(T.pets.food).filter((r) => batchesOf(save, r) > 0).length;
    out.mixer = { status: 'Make pet food of fish and fruit', ...(ready ? { plate: { text: `${ready} ready`, tone: 'own' } } : {}) };
    out.food = { status: `${num(T.pets.foodPrice)} coins a meal; you have ${num(p.food)}`,
        plate: p.food > 0 ? { text: `You have ${num(p.food)} meals`, tone: 'own' } : { text: coins(T.pets.foodPrice), icon: 'coin' } };
    return out;
}

/** @param {{ ui: object, store: object, world: () => object, onChange: () => void }} opts */
export function createPetShop({ ui, store, world, onChange }) {
    let here = false;
    let trial = null;                            // the pet out of its pen on trial, not paid for
    let tags = [];                               // tags off their hooks, not paid for
    let meals = 0;                               // meals on the bill
    let talk = 0, shown = null;                  // (the panel open: 'counter', 'mixer' or none)
    const batches = {};                          // how many batches of each food the table's panel is set to make
    let pick = null;                             // the food the table's panel shows
    const basket = createBasket({ world });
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
        // (in the basket: the tags and the meals; the pet on trial follows on its own)
        const items = lines();
        if (here) basket.show(items.map((l) => ({ ...l, drop: () => { l.drop(); dress(); if (shown === 'counter') counter(); } })), 'Pay the keeper.');
        onChange();
    }
    function hush() { clearInterval(talk); talk = 0; shown = null; world().setPanel(null); }
    /** A panel that stays while the hero stands by `place`. */
    function panel(el, place) {
        world().setPanel(el);
        shown = place === 'keeper' ? 'counter' : place;
        clearInterval(talk);
        const [x, y] = PETSHOP.places[place].spot;
        talk = setInterval(() => { const me = world().hero; if (!here || Math.hypot(me.x - x, me.y - y) > AWAY) hush(); }, 200);
    }
    function says(...kids) {
        panel(h('div', { class: 'tailor', role: 'status' }, h('span', { class: 'tailor-face' }, heroPicture(KEEPER)), h('div', { class: 'tailor-says' }, ...kids)), 'keeper');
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
            food ? h('li', null, `You have ${num(s.pets.food)} meals. Tap your pet to feed it.`) : null));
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
    /**
     * The mixing table's panel: its four bowls on top (one picked; a green dot on those the player can make), and under them
     * the picked food spelled out: a line for each thing it takes, a picture, how many, how many the player has (a tick, or
     * red and how many more) and where it is found; then how many batches (- n + All) and a button that makes them.
     */
    function mixer(made = null) {
        const s = save(), foods = Object.keys(T.pets.food);
        if (!pick || !T.pets.food[pick]) pick = foods.find((f) => batchesOf(s, f) > 0) || foods[0];
        const recipe = pick, r = T.pets.food[recipe], st = foodState(s, recipe), most = batchesOf(s, recipe);
        const n = Math.max(1, Math.min(batches[recipe] || 1, most || 1));
        batches[recipe] = n;
        const step = (by) => () => { batches[recipe] = Math.max(1, Math.min(most, n + by)); mixer(); };
        // (a fish of the rarity: the one they hold most of, else the first there is)
        const fishOf = (rarity) => Object.keys(s.stacks || {}).filter((id) => CARDS[id]?.kind === 'fish' && CARDS[id].rarity === rarity && s.stacks[id] > 0)
            .sort((a, b) => s.stacks[b] - s.stacks[a])[0] || Object.values(CARDS).find((c) => c.kind === 'fish' && c.rarity === rarity).id;
        const examples = (rarity) => Object.values(CARDS).filter((c) => c.kind === 'fish' && c.rarity === rarity).slice(0, 3).map((c) => c.name).join(', ');
        const need = (id, label, have, want, where) => h('li', { class: `mix-need${have < want ? ' is-short' : ''}` },
            pix(`assets/art/${id}.png`, '', 'mix-art'),
            h('span', { class: 'mix-what' }, h('b', null, `${num(want)} × ${label}`), h('small', null, where)),
            h('span', { class: 'mix-have' }, have >= want ? `have ${num(have)}` : `have ${num(have)} · need ${num(want - have)}`));
        const FROM = { bush: 'Shake bushes', tree: 'Shake trees' };
        const tabs = h('div', { class: 'mix-tabs', role: 'tablist' }, foods.map((f) => h('button', {
            type: 'button', role: 'tab', class: `mix-tab${f === recipe ? ' is-on' : ''}${batchesOf(s, f) > 0 ? ' is-ready' : ''}`, 'aria-selected': String(f === recipe),
            title: FOOD_NAMES[f], onclick: () => { pick = f; mixer(); },
        }, pix(`assets/petshop/bowl-${f}.png`, FOOD_NAMES[f]), h('span', null, FOOD_NAMES[f]))));
        panel(h('div', { class: 'tailor mixer', role: 'dialog', 'aria-label': 'Mixing table' },
            h('div', { class: 'mixer-head' }, h('b', null, 'Mixing table'), h('span', null, icon('food', ''), ` You have ${num(s.pets.food)} meals`)),
            tabs,
            made ? h('p', { class: 'mixer-made' }, made) : null,
            h('div', { class: 'mix-food' },
                h('div', { class: 'mix-title' }, h('b', null, FOOD_NAMES[recipe]), h('span', null, icon('food', ''), ` ${r.makes} meals a batch`)),
                h('ul', { class: 'mix-needs' },
                    need(fishOf(r.fish[0]), `${RARITY[r.fish[0]]} fish`, st.fish.have, r.fish[1] * n, `Any ${RARITY[r.fish[0]]} fish: ${examples(r.fish[0])}…`),
                    ...st.needs.map((x) => need(x.id, CARDS[x.id].name, x.have, x.need * n, FROM[CARDS[x.id].source] || 'Found outside'))),
                h('div', { class: 'mix-row' },
                    h('button', { type: 'button', class: 'mix-step', 'aria-label': 'One batch less', disabled: n <= 1, onclick: step(-1) }, '-'),
                    h('b', { class: 'mix-n' }, `x${n}`),
                    h('button', { type: 'button', class: 'mix-step', 'aria-label': 'One batch more', disabled: n >= most, onclick: step(1) }, '+'),
                    h('button', { type: 'button', class: 'mix-step mix-all', 'aria-label': 'As many as you can', disabled: n >= most, onclick: step(most) }, 'All'),
                    button(most ? ['Make ', icon('food', ''), ` +${num(r.makes * n)}`] : 'Not enough yet', () => {
                        const res = ui.act({ type: 'petFoodMake', recipe, n });
                        if (res) { batches[recipe] = 1; mixer(`+${num(res.made)} meals of ${FOOD_NAMES[recipe].toLowerCase()}.`); onChange(); }
                    }, { cls: most ? 'btn--go mix-make' : 'mix-make', disabled: !most })))), 'mixer');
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
            else if (place === 'mixer') { mixer(); return true; }
            else if (place === 'food') {
                const room = Math.min(MEALS_MOST, T.pets.foodMost - save().pets.food);
                meals = meals + MEALS_STEP > room ? 0 : meals + MEALS_STEP;
            } else return false;
            dress();
            return true;
        },
        /** The line under the room (what is taken is in the basket). */
        hint() { return 'Walk up to a pen, a tag or the sacks. Pay the keeper.'; },
        /** Came into the shop, or left it: what was not paid for stays behind. */
        setHere(yes) {
            if (yes === here) { if (yes) dress(); return; }
            if (!yes && lines().length) ui.toast(`Not paid for, so it stayed in the shop: ${lines().map((l) => l.name).join(', ')}.`);
            if (!yes) { clearInterval(talk); talk = 0; basket.hide(); }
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
