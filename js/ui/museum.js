// The museum on the Plaza (its room: js/data/museum.js; the rules: js/game/museum.js). No menu: one walks up to a thing.
//   a tank, the stone desk, the gem case,     a wing: every thing of it, given or not; each given there, one at a time,
//   the five cases of the lower gallery       for its reward
//   the curator      how far each wing is
//   the dragon       its bones go up as the whole museum fills
//   Hall of Firsts   who gave each thing first, of everybody (the server's)
//   the visitor      wants one find a day
//   the coin box     what visitors left
// What is given shows in the room (world.setWhen): each fish, stone and gem over its place; the cases fill by quarters.
import { T } from '../data/tuning.js';
import { MUSEUM, MUSEUM_CASES } from '../data/museum.js';
import { WINGS, WING_THINGS, BONES, THINGS, given, givenIn, bonesOf, wingDone, caseLevel, wishOf, boxCoins, boxLevel,
    isItem, thingName, rewardOf, spareOf, spareCopies, holds } from '../game/museum.js';
import { heldOf, isStack, uidOf, cardLevel } from '../game/cards.js';
import { cardEl } from './card.js';
import { busyUids } from '../game/ops.js';
import { h, icon, num, pix, button } from './dom.js';
import { dustIcon } from './screens/magic.js';
import { heroPicture } from './hero.js';
import { now } from './platform.js';

export const MUSEUM_ROOMS = ['museum'];
const FACE = 'buns.auburn.fair.waistcoat.black.none.leather.roundglasses.none.none';   // the curator (as drawn: tools/art/museumart.py KEEPER)
const VISITOR = 'short.black.brown.teal.grey.none';
const AWAY = 24;                                                 // art pixels from a place at which its panel closes
const WING_AT = { lake_tank: 'lake', river_tank: 'river', stone_desk: 'stones', gem_case: 'gems', ...Object.fromEntries(MUSEUM_CASES.map((w) => [`${w}_case`, w])) };
const WING_NAME = { lake: 'Lake fish', river: 'River fish', stones: 'Stones', gems: 'Gems', creatures: 'Creatures', equipment: 'Equipment', blessings: 'Blessings', nature: 'Nature', curios: 'Curios' };
const THINGS_AT = [...Object.keys(WING_AT), 'curator', 'dragon', 'hall_firsts', 'visitor', 'coin_box'];
const ASK_MS = 30000;
const dateKey = () => new Date(now()).toISOString().slice(0, 10);
/** A thing's picture: its card's, a boost's icon, a dish's drawing. */
export function thingPic(id, cls = 'mu-art') {
    if (!isItem(id)) return pix(`assets/art/${id}.png`, thingName(id), cls);
    return T.items[id].dish ? pix(`assets/art/gear-${id}.png`, thingName(id), cls) : pix(`assets/icon/${id}.png`, thingName(id), `${cls} mu-art--icon`);
}
/** What a thing given pays, in words and pictures: "Rewards: 25 coins, 1 Stardust". */
const rewards = (coins, dust) => h('span', { class: 'mu-gets' }, h('span', null, 'Rewards:'), h('span', { class: 'mu-get', title: 'Coins' }, icon('coin', 'coins'), num(coins)),
    dust ? h('span', { class: 'mu-get', title: 'Stardust' }, dustIcon(), String(dust)) : null);
const getsLine = (id) => rewards(rewardOf(id).coins, rewardOf(id).dust);

/** Whether a place of the museum is one of its things (they open no menu: they sparkle never). */
export const isMuseumThing = (place) => THINGS_AT.includes(place);

/** The plates and words of the museum's things for a save. */
export function museumInfo(save) {
    const out = { museum: { status: 'Go in' } };
    if (!save.museum) return out;
    const busy = busyUids(save);
    for (const [place, wing] of Object.entries(WING_AT)) {
        const all = WING_THINGS[wing], can = all.filter((id) => !given(save, id) && spareOf(save, id, busy) > 0).length;
        out[place] = { status: `${givenIn(save, wing)} of ${all.length} given`, plate: can ? { text: `${can} to give` } : null };
    }
    out.curator = { status: `${save.museum.given.length} of ${THINGS.length} given` };
    out.dragon = { status: `${bonesOf(save)} of ${BONES} bones` };
    out.hall_firsts = { status: 'Who gave each thing first' };
    const wish = wishOf(dateKey());
    out.visitor = save.museum.wish === dateKey() ? { status: 'Thanked you today' }
        : { status: `Wants a ${thingName(wish)}`, plate: heldOf(save, wish) > 0 ? { mark: 'alert' } : null };
    const coins = boxCoins(save, now());
    out.coin_box = { status: coins ? `${num(coins)} coins` : 'Empty', plate: coins ? { text: num(coins), icon: 'coin' } : null };
    return out;
}

/** @param {{ ui: object, store: object, world: () => object, onChange: () => void }} opts */
export function createMuseum({ ui, store, world, onChange }) {
    let here = false, talk = 0, shown = null;
    let hall = { at: 0, data: null, asking: false, failed: false };
    const save = () => store.save;

    /** What shows in the room: each fish, stone and gem given, a whole wing's light, the cases' fill, the dragon, the coins. */
    function dress() {
        if (!here) return;
        const s = save(), keys = new Set(s.museum.given.map((id) => `m:${id}`));
        for (const w of ['lake', 'river', 'stones', 'gems']) if (wingDone(s, w)) keys.add(`m:${w}`).add(`m:${w}-floor`);
        for (const w of MUSEUM_CASES) { const lv = caseLevel(s, w); if (lv) keys.add(`m:${w}-${lv}`); }
        keys.add(`m:bones${bonesOf(s)}`);
        const lvl = boxLevel(s, now());
        if (lvl) keys.add(`m:coins${lvl}`);
        world().setWhen(keys);
    }
    function hush() { clearInterval(talk); talk = 0; shown = null; world().setPanel(null); }
    /** A panel that stays while the hero stands by `place`. */
    function panel(el, place) {
        const scroll = shown === place ? document.querySelector('.tailor.mu')?.scrollTop : 0;      // (given from a long list: it stays where it was)
        world().setPanel(el, hush);
        if (scroll) el.scrollTop = scroll;
        shown = place;
        clearInterval(talk);
        const [x, y] = MUSEUM.places[place].spot;
        talk = setInterval(() => { const me = world().hero; if (!here || Math.hypot(me.x - x, me.y - y) > AWAY) hush(); }, 200);
    }
    const says = (said, face = FACE) => h('div', { class: 'smith-top' }, h('span', { class: 'tailor-face' }, heroPicture(face)), h('div', { class: 'tailor-says' }, ...[].concat(said).map((t) => (typeof t === 'string' ? h('p', null, t) : t))));

    /** One thing given, for its reward (shown under the top bar's money: js/ui/purse.js). A card with a number: the copy picked. */
    function give(id, place, uid = null) {
        const out = ui.act({ type: 'museumGive', find: id, ...(uid ? { uid } : {}) });
        if (!out) return;
        dress();
        onChange();
        if (here && shown === place) wing(place);
    }
    /** Which copy of a numbered card goes to the museum: each one that may go, the plainest first. */
    function pick(id, place) {
        const copies = spareCopies(save(), id, busyUids(save()));
        const close = ui.modal(h('div', { class: 'mu-pick' },
            h('div', { class: 'mu-head' }, h('b', null, `Give which ${thingName(id)}?`), getsLine(id)),
            h('p', { class: 'mu-soft' }, 'It goes to the museum for good. Locked cards, cards in a team or out, and cards with stars are kept.'),
            h('div', { class: 'mu-copies' }, copies.map((c) => h('div', { class: 'mu-copy' },
                cardEl(c, { size: 'tile', onClick: () => { close(); give(id, place, uidOf(c)); } }),
                h('span', { class: 'mu-copy-n' }, `#${c.n}${c.m === 'gold' ? ' · golden' : c.m === 'rainbow' ? ' · rainbow' : ''} · Lv ${cardLevel(c)}`),
                button('Give', () => { close(); give(id, place, uidOf(c)); }, { cls: 'btn--go mu-give' }))))), { cls: 'sheet--wide' });
    }

    // ------------------------------------------------------------ a wing: its things, each given on its own
    function wing(place) {
        const s = save(), w = WING_AT[place], all = WING_THINGS[w], busy = busyUids(s);
        const tile = (id) => {
            const g = given(s, id), spare = g ? 0 : spareOf(s, id, busy), held = !g && holds(s, id);
            const state = g ? 'is-given' : spare ? 'is-ready' : held ? 'is-held' : 'is-missing';
            return h('div', { class: `mu-find ${state}`, title: thingName(id) },
                thingPic(id), h('b', null, thingName(id)),
                g ? h('i', null, 'Given')
                    : spare ? [button('Give', () => (isStack(id) || isItem(id) ? give(id, place) : pick(id, place)), { cls: 'btn--go mu-give' }), getsLine(id)]
                        : held ? h('i', { title: 'Every one you have is locked, in a team, out on an expedition or has stars.' }, 'All in use')
                            : h('i', null, 'Not found yet'));
        };
        panel(h('div', { class: 'tailor mu', role: 'dialog', 'aria-label': WING_NAME[w] },
            h('div', { class: 'mu-head' }, h('b', null, WING_NAME[w]), h('span', null, `${givenIn(s, w)} of ${all.length} given`)),
            h('p', { class: 'mu-soft' }, 'One of each, given for good. The first player to give a thing is named in the Hall of Firsts, and gets its rewards twice more.'),
            h('div', { class: 'mu-grid' }, all.map(tile))), place);
    }

    // ------------------------------------------------------------ the curator: how far each wing is
    function curator() {
        const s = save();
        const rows = WINGS.map((w) => {
            const all = WING_THINGS[w].length, n = givenIn(s, w);
            return h('li', { class: 'mu-row' }, h('b', null, WING_NAME[w]), h('span', { class: 'mu-bar', style: { '--p': n / all } }), h('i', null, `${n}/${all}`));
        });
        panel(h('div', { class: 'tailor mu', role: 'dialog', 'aria-label': 'Curator' },
            says(['Bring me one of everything: creatures, equipment, blessings, fish, materials, food.', 'Give each at its case. Every one has a reward.']),
            h('ul', { class: 'mu-rows' }, rows)), 'curator');
    }

    // ------------------------------------------------------------ the dragon
    function dragon() {
        const s = save(), b = bonesOf(s);
        panel(h('div', { class: 'tailor mu', role: 'dialog', 'aria-label': 'The dragon' },
            h('div', { class: 'mu-head' }, h('b', null, 'The dragon'), h('span', null, `${b} of ${BONES} bones`)),
            h('p', { class: 'mu-soft' }, b < BONES ? `Its bones go up as the museum fills: ${num(s.museum.given.length)} of ${num(THINGS.length)} things given.` : 'Whole at last: everything is given.')), 'dragon');
    }

    // ------------------------------------------------------------ the Hall of Firsts
    async function askHall() {
        if (hall.asking) return;
        hall.asking = true;
        try {
            const [r] = await store.look([{ type: 'museumLook' }]);
            hall = { at: Date.now(), data: r?.result || hall.data, asking: false, failed: !r?.result };
        } catch {
            hall = { ...hall, asking: false, failed: true, at: Date.now() };
        }
        if (here && shown === 'hall_firsts') firsts();
    }
    function firsts() {
        if (!hall.asking && Date.now() - hall.at > ASK_MS) askHall();
        const by = Object.fromEntries((hall.data?.firsts || []).map((r) => [r.find, r]));
        const body = !hall.data ? h('p', { class: 'mu-soft' }, hall.failed ? 'The Hall of Firsts cannot be read now.' : 'Reading the names…')
            : WINGS.map((w) => h('div', { class: 'mu-hall' }, h('b', { class: 'mu-hall-wing' }, WING_NAME[w]),
                h('ul', null, WING_THINGS[w].map((id) => {
                    const r = by[id];
                    return h('li', { class: r?.me ? 'is-me' : r ? '' : 'is-none' }, thingPic(id, 'mu-art mu-art--small'), h('span', null, thingName(id)), h('i', null, r ? r.name : 'Nobody yet'));
                }))));
        panel(h('div', { class: 'tailor mu mu--hall', role: 'dialog', 'aria-label': 'Hall of Firsts' },
            h('div', { class: 'mu-head' }, h('b', null, 'Hall of Firsts'), h('span', null, 'The first of everybody to give each thing')),
            hall.data && !hall.data.verified ? h('p', { class: 'mu-soft' }, 'Add an email in Settings to have your name here.') : null,
            body), 'hall_firsts');
    }

    // ------------------------------------------------------------ the visitor: one find a day
    function visitor(said = null) {
        const s = save(), id = wishOf(dateKey()), have = heldOf(s, id), done = s.museum.wish === dateKey();
        const pay = rewards(T.museum.wish.coins, T.museum.wish.dust);
        panel(h('div', { class: 'tailor mu', role: 'dialog', 'aria-label': 'Visitor' },
            says(said || (done ? 'Thank you! Come back tomorrow, I\'ll want something else.' : `I'd love a ${thingName(id)} for my own collection!`), VISITOR),
            done ? null : h('div', { class: 'mu-wish' }, thingPic(id), h('span', null, h('b', null, thingName(id)), h('i', null, `You have ${num(have)}`)), pay,
                button('Give one', () => {
                    const out = ui.act({ type: 'museumWish' });
                    if (!out) return;
                    onChange();
                    visitor('Oh, wonderful! Thank you!');
                }, { cls: have ? 'btn--go' : '', disabled: !have })),
            done ? null : h('p', { class: 'mu-soft' }, 'It goes to them, not to your museum. A new wish every day.')), 'visitor');
    }

    // ------------------------------------------------------------ the coin box
    function coinBox() {
        const s = save(), coins = boxCoins(s, now()), n = s.museum.given.length;
        const rate = n * T.museum.box.perFind;
        panel(h('div', { class: 'tailor mu', role: 'dialog', 'aria-label': 'Coin box' },
            h('div', { class: 'mu-head' }, h('b', null, 'Coin box'), h('span', null, icon('coin', 'coins'), ` ${num(coins)}`)),
            h('p', { class: 'mu-soft' }, n ? `Visitors leave about ${num(Math.round(rate * 10) / 10)} coins an hour for your ${num(n)} things on show, ${T.museum.box.hours} hours' worth at most.`
                : 'Visitors leave coins once there is something to see.'),
            button(coins ? `Take ${num(coins)} coins` : 'Empty', () => {
                const out = ui.act({ type: 'museumBox' });
                if (!out) return;
                dress();
                onChange();
                coinBox();
            }, { cls: coins ? 'btn--go' : '', disabled: !coins })), 'coin_box');
    }

    function open(place) {
        if (WING_AT[place]) wing(place);
        else if (place === 'curator') curator();
        else if (place === 'dragon') dragon();
        else if (place === 'hall_firsts') firsts();
        else if (place === 'visitor') visitor();
        else if (place === 'coin_box') coinBox();
        else return false;
        return true;
    }

    return {
        /** Walked up to a place of the museum. @returns whether it was one of its own (not the door) */
        visit(place) {
            hush();
            return open(place);
        },
        /** Came into the museum, or left it. */
        setHere(yes) {
            if (!yes) { clearInterval(talk); talk = 0; shown = null; }
            here = yes;
            dress();
        },
        /** The save changed (or a minute went by): the room follows (main.js). */
        refresh() { dress(); },
    };
}
