// The museum on the Plaza (its room: js/data/museum.js; the rules: js/game/museum.js). No menu: one walks up to a thing.
//   the Lake's and the River's tank, the stone desk, the gem case   a wing: every find of it, given or not; one given from there
//   the curator      at her desk: everything that can be given, at one go
//   the dragon       a bone for every ten finds, each with a pack
//   Hall of Firsts   who gave each find first, of everybody (the server's)
//   the visitor      wants one find a day
//   the coin box     what visitors left
// What is given shows in the room: each find over the thing that holds it (world.setWhen).
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { MUSEUM, MUSEUM_FINDS } from '../data/museum.js';
import { WINGS, BONES, given, findDust, bonesOf, wingDone, wishOf, boxCoins, boxLevel } from '../game/museum.js';
import { heldOf } from '../game/cards.js';
import { h, icon, num, pix, button } from './dom.js';
import { dustIcon } from './screens/magic.js';
import { packImg } from './screens/packs.js';
import { heroPicture } from './hero.js';
import { now } from './platform.js';

export const MUSEUM_ROOMS = ['museum'];
const FACE = 'buns.auburn.fair.waistcoat.black.none.leather.roundglasses.none.none';   // the curator (as drawn: tools/art/museumart.py KEEPER)
const AWAY = 24;                                                 // art pixels from a place at which its panel closes
const WING_AT = { lake_tank: 'lake', river_tank: 'river', stone_desk: 'stones', gem_case: 'gems' };
const WING_NAME = { lake: 'Lake fish', river: 'River fish', stones: 'Stones', gems: 'Gems' };
const THINGS = [...Object.keys(WING_AT), 'curator', 'dragon', 'hall_firsts', 'visitor', 'coin_box'];
const ASK_MS = 30000;
const art = (id, cls = 'mu-art') => pix(`assets/art/${id}.png`, CARDS[id].name, cls);
const packName = (id) => T.packs[id]?.name || id;
const dateKey = () => new Date(now()).toISOString().slice(0, 10);
/** What a player has to give now: finds they hold one of and have not given (of a wing, or all). */
const giveable = (save, wing = null) => (wing ? MUSEUM_FINDS[wing] : WINGS.flatMap((w) => MUSEUM_FINDS[w])).filter((id) => !given(save, id) && heldOf(save, id) > 0);

/** Whether a place of the museum is one of its things (they open no menu: they sparkle never). */
export const isMuseumThing = (place) => THINGS.includes(place);

/** The plates and words of the museum's things for a save. */
export function museumInfo(save) {
    const out = { museum: { status: 'Go in' } };
    if (!save.museum) return out;
    for (const [place, wing] of Object.entries(WING_AT)) {
        const all = MUSEUM_FINDS[wing], n = all.filter((id) => given(save, id)).length, can = giveable(save, wing).length;
        out[place] = { status: `${n} of ${all.length} given`, plate: can ? { text: `${can} to give` } : null };
    }
    const can = giveable(save).length;
    out.curator = { status: can ? `${can} finds to give` : 'Give one of each find', plate: can ? { text: `${can} to give` } : null };
    out.dragon = { status: `${bonesOf(save)} of ${BONES} bones` };
    out.hall_firsts = { status: 'Who gave each find first' };
    const wish = wishOf(dateKey());
    out.visitor = save.museum.wish === dateKey() ? { status: 'Thanked you today' }
        : { status: `Wants a ${CARDS[wish].name}`, plate: heldOf(save, wish) > 0 ? { mark: 'alert' } : null };
    const coins = boxCoins(save, now());
    out.coin_box = { status: coins ? `${num(coins)} coins` : 'Empty', plate: coins ? { text: num(coins), icon: 'coin' } : null };
    return out;
}

/** @param {{ ui: object, store: object, world: () => object, onChange: () => void }} opts */
export function createMuseum({ ui, store, world, onChange }) {
    let here = false, talk = 0, shown = null, busy = false;
    let hall = { at: 0, data: null, asking: false, failed: false };
    const save = () => store.save;

    /** What shows in the room: each find given, a whole wing's light, the dragon's bones, the coins in the box. */
    function dress() {
        if (!here) return;
        const s = save(), m = s.museum, keys = new Set(m.given.map((id) => `m:${id}`));
        for (const w of WINGS) if (wingDone(s, w)) keys.add(`m:${w}`).add(`m:${w}-floor`);
        keys.add(`m:bones${bonesOf(s)}`);
        const lvl = boxLevel(s, now());
        if (lvl) keys.add(`m:coins${lvl}`);
        world().setWhen(keys);
    }
    function hush() { clearInterval(talk); talk = 0; shown = null; world().setPanel(null); }
    /** A panel that stays while the hero stands by `place`. */
    function panel(el, place) {
        world().setPanel(el, hush);
        shown = place;
        clearInterval(talk);
        const [x, y] = MUSEUM.places[place].spot;
        talk = setInterval(() => { const me = world().hero; if (!here || Math.hypot(me.x - x, me.y - y) > AWAY) hush(); }, 200);
    }
    const again = () => { if (here && shown) visitAgain(shown); };
    const says = (said, face = FACE) => h('div', { class: 'smith-top' }, h('span', { class: 'tailor-face' }, heroPicture(face)), h('div', { class: 'tailor-says' }, ...[].concat(said).map((t) => (typeof t === 'string' ? h('p', null, t) : t))));
    const dustLine = (n) => h('span', { class: 'mu-dust' }, dustIcon(), ` ${num(n)}`);

    /** Gives finds one by one; says what they brought. */
    function give(ids) {
        if (busy || !ids.length) return;
        busy = true;
        let dust = 0;
        const packs = {}, wings = [], bones = [];
        for (const id of ids) {
            const out = ui.act({ type: 'museumGive', find: id });
            if (!out) break;
            dust += out.dust;
            for (const [p, n] of Object.entries(out.packs || {})) packs[p] = (packs[p] || 0) + n;
            if (out.wing) wings.push(out.wing);
            if (out.bone) bones.push(out.bone);
        }
        busy = false;
        const bits = [dust ? `+${num(dust)} Stardust` : null, ...Object.entries(packs).map(([p, n]) => `+${n > 1 ? `${n} ` : ''}${packName(p)}`)].filter(Boolean);
        if (bits.length) ui.toast(`${bones.length ? 'A new bone for the dragon! ' : ''}${wings.length ? `${wings.map((w) => WING_NAME[w]).join(', ')}: all given! ` : ''}${bits.join(', ')}`);
        dress();
        onChange();
        again();
    }

    // ------------------------------------------------------------ a wing: its finds
    function wing(place) {
        const s = save(), w = WING_AT[place], all = MUSEUM_FINDS[w];
        const n = all.filter((id) => given(s, id)).length, can = giveable(s, w);
        const tile = (id) => {
            const g = given(s, id), have = heldOf(s, id);
            return h('div', { class: `mu-find${g ? ' is-given' : have ? ' is-ready' : ' is-missing'}`, title: CARDS[id].name },
                art(id), h('b', null, CARDS[id].name),
                g ? h('i', null, 'Given') : have ? button(['Give ', dustIcon(), ` ${findDust(id)}`], () => give([id]), { cls: 'btn--go mu-give', disabled: busy })
                    : h('i', null, 'Not found yet'));
        };
        panel(h('div', { class: 'tailor mu', role: 'dialog', 'aria-label': WING_NAME[w] },
            h('div', { class: 'mu-head' }, h('b', null, WING_NAME[w]), h('span', null, `${n} of ${all.length} given`)),
            h('p', { class: 'mu-soft' }, wingDone(s, w) ? 'All given. It shines.' : `Give one of each, for good. All of them: +${T.museum.wingDust} Stardust.`),
            can.length > 1 ? button(`Give all ${can.length} you can`, () => give(can), { cls: 'btn--go mu-all', disabled: busy }) : null,
            h('div', { class: 'mu-grid' }, all.map(tile))), place);
    }

    // ------------------------------------------------------------ the curator: everything at one go
    function curator() {
        const s = save(), can = giveable(s), total = can.reduce((a, id) => a + findDust(id), 0);
        const rows = WINGS.map((w) => {
            const all = MUSEUM_FINDS[w], n = all.filter((id) => given(s, id)).length;
            return h('li', { class: 'mu-row' }, h('b', null, WING_NAME[w]), h('span', { class: 'mu-bar', style: { '--p': n / all.length } }), h('i', null, `${n}/${all.length}`));
        });
        panel(h('div', { class: 'tailor mu', role: 'dialog', 'aria-label': 'Curator' },
            says(can.length ? `You have ${can.length} finds the museum hasn't got from you.` : 'Bring me one of each fish, stone and gem. Each stays here for good.'),
            h('ul', { class: 'mu-rows' }, rows),
            can.length ? button(['Give all ', String(can.length), ' · ', dustIcon(), ` ${num(total)}`], () => give(can), { cls: 'btn--go mu-all', disabled: busy }) : null), 'curator');
    }

    // ------------------------------------------------------------ the dragon: its bones
    function dragon() {
        const s = save(), b = bonesOf(s), n = s.museum.given.length;
        const left = b < BONES ? (b + 1) * T.museum.boneEvery - n : 0;
        panel(h('div', { class: 'tailor mu', role: 'dialog', 'aria-label': 'The dragon' },
            h('div', { class: 'mu-head' }, h('b', null, 'The dragon'), h('span', null, `${b} of ${BONES} bones`)),
            h('p', { class: 'mu-soft' }, b < BONES ? `A bone for every ${T.museum.boneEvery} finds given. Next bone: ${left} more.` : 'Whole at last.'),
            h('ol', { class: 'mu-bones' }, T.museum.bones.map((p, i) => h('li', { class: i < b ? 'is-done' : '' }, packImg(p, 'mu-pack'), h('span', null, `${(i + 1) * T.museum.boneEvery} finds`))))), 'dragon');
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
                h('ul', null, MUSEUM_FINDS[w].map((id) => {
                    const r = by[id];
                    return h('li', { class: r?.me ? 'is-me' : r ? '' : 'is-none' }, art(id, 'mu-art mu-art--small'), h('span', null, CARDS[id].name), h('i', null, r ? r.name : 'Nobody yet'));
                }))));
        panel(h('div', { class: 'tailor mu mu--hall', role: 'dialog', 'aria-label': 'Hall of Firsts' },
            h('div', { class: 'mu-head' }, h('b', null, 'Hall of Firsts'), h('span', null, 'The first of everybody to give each find')),
            hall.data && !hall.data.verified ? h('p', { class: 'mu-soft' }, 'Add an email in Settings to have your name here.') : null,
            body), 'hall_firsts');
    }

    // ------------------------------------------------------------ the visitor: one find a day
    function visitor(said = null) {
        const s = save(), id = wishOf(dateKey()), have = heldOf(s, id), done = s.museum.wish === dateKey();
        const face = 'short.black.brown.teal.grey.none';
        const pay = h('span', { class: 'mu-pay' }, icon('coin', 'coins'), ` ${num(T.museum.wish.coins)} `, dustIcon(), ` ${T.museum.wish.dust}`);
        panel(h('div', { class: 'tailor mu', role: 'dialog', 'aria-label': 'Visitor' },
            says(said || (done ? 'Thank you! Come back tomorrow, I\'ll want something else.' : `I'd love a ${CARDS[id].name} for my own collection!`), face),
            done ? null : h('div', { class: 'mu-wish' }, art(id), h('span', null, h('b', null, CARDS[id].name), h('i', null, `You have ${num(have)}`)), pay,
                button('Give one', () => {
                    const out = ui.act({ type: 'museumWish' });
                    if (!out) return;
                    ui.toast(`+${num(out.coins)} coins, +${out.dust} Stardust`);
                    onChange();
                    visitor('Oh, wonderful! Thank you!');
                }, { cls: have ? 'btn--go' : '', disabled: !have })),
            done ? null : h('p', { class: 'mu-soft' }, 'It goes to them, not to your museum. A new wish every day.')), 'visitor');
    }

    // ------------------------------------------------------------ the coin box
    function coinBox() {
        const s = save(), coins = boxCoins(s, now()), n = s.museum.given.length;
        panel(h('div', { class: 'tailor mu', role: 'dialog', 'aria-label': 'Coin box' },
            h('div', { class: 'mu-head' }, h('b', null, 'Coin box'), h('span', null, icon('coin', 'coins'), ` ${num(coins)}`)),
            h('p', { class: 'mu-soft' }, n ? `Visitors leave ${num(n * T.museum.box.perFind)} coins an hour (${T.museum.box.perFind} for each find on show), ${T.museum.box.hours} hours' worth at most.`
                : 'Visitors leave coins once there is something to see.'),
            button(coins ? `Take ${num(coins)} coins` : 'Empty', () => {
                const out = ui.act({ type: 'museumBox' });
                if (!out) return;
                ui.toast(`+${num(out.coins)} coins`);
                dress();
                onChange();
                coinBox();
            }, { cls: coins ? 'btn--go' : '', disabled: !coins })), 'coin_box');
    }

    function visitAgain(place) {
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
            return visitAgain(place);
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
