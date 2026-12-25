// The jeweler (its room: js/data/jeweler.js; the rules: js/game/jeweler.js). No menu: one walks up to a thing.
//   a pedestal        holds a piece of jewellery under glass: walked up to, an order for one goes in the basket (again: out)
//   the jeweler       at the counter: adds up the basket and makes each piece of polished gems, gold and coins
//   the wheel         polishes found gems (a tab a gem, as many at a go as there are)
//   the mirror        one piece of the player's is put on (or taken off): worn, it gives a small bonus (T.jeweler.wear);
//   the chest         of gem drawers: the same
// What is made is kept as a count (Items).
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { JEWELER } from '../data/jeweler.js';
import { payState } from '../game/smithy.js';
import { jewelPrice, polishable } from '../game/jeweler.js';
import { heldOf } from '../game/cards.js';
import { profileOf, readLook, writeLook, jewelOf } from '../game/profile.js';
import { h, icon, num, pix, short, button } from './dom.js';
import { heroPicture } from './hero.js';
import { createBasket } from './basket.js';
import { tr, said } from '../lang/index.js';

export const JEWELER_ROOMS = ['jeweler'];
const FACE = 'buns.white.fair.waistcoat.black.none';            // (as drawn: tools/art/jeweler.py JEWELER)
const AWAY = 24;                                                 // art pixels from a place at which its panel closes
const CASE = /^case_(\w+)$/;
const WORK_MS = 260;                                             // a frame of the jeweler at work (4 frames)
const coins = (n) => short(n).replace('.0', '');
// (each name in the player's language: the list is no text of the dictionary's, it is put together here)
const needsText = (needs) => Object.entries(needs).map(([id, n]) => `${n > 1 ? `${n} ` : ''}${tr(CARDS[id].name)}`).join(' + ');
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const art = (id, cls = 'smith-ore') => pix(`assets/art/${id}.png`, '', cls);
const GIVES = { coinPct: 'coins', xpPct: 'XP', dmgPct: 'damage', hpPct: 'health', rarePct: 'rarer fish', sellPct: 'for fish sold' };
/** What a piece gives worn, in words ("+5% damage"). */
export const givesText = (id) => Object.entries(T.jeweler.wear[id] || {}).map(([k, n]) => `+${n}% ${GIVES[k] || k}`).join(', ');

/** Whether a place of the jeweler is one of its things (no menu is seen there: it sparkles never). */
// (its places' names are its own: the outpost has a chest, the clothes shop a mirror, the casino a wheel)
export const isJewelThing = (place) => CASE.test(place) || ['bench', 'polish_wheel', 'jewel_mirror', 'jewel_chest'].includes(place);

/** The plates and words of the jeweler's things for a save. */
export function jewelInfo(save) {
    const out = { jeweler: { status: 'Go in' }, bench: { status: 'The jeweler: pay here' }, polish_wheel: { status: 'Polish gems' }, jewel_mirror: { status: 'Put on jewellery' }, jewel_chest: { status: 'Your jewellery' } };
    const on = jewelOf(save);
    if (on) out.jewel_mirror.plate = { text: CARDS[on].name, tone: 'own' };
    for (const id of Object.keys(T.jeweler.jewels)) {
        const j = jewelPrice(id);
        const have = heldOf(save, id);
        out[`case_${id}`] = { name: CARDS[id].name, status: `${num(j.coins)} coins + ${needsText(j.needs)}`,
            status: `${num(j.coins)} coins + ${needsText(j.needs)}. Worn: ${givesText(id)}`,
            plate: have ? { text: `have ${have}`, tone: 'own' } : { text: coins(j.coins), icon: 'coin' } };
    }
    const ready = Object.keys(T.jeweler.polish).reduce((sum, g) => sum + polishable(save, g), 0);
    if (ready) out.polish_wheel.plate = { text: `${ready} to polish` };
    return out;
}

/** @param {{ ui: object, store: object, world: () => object, onChange: () => void }} opts */
export function createJeweler({ ui, store, world, onChange }) {
    let here = false;
    let taken = [];                              // jewels ordered (ids), not paid for
    let talk = 0, shown = null, busy = false, pick = null;
    const many = {};                             // how many of each gem to polish at a go
    const basket = createBasket({ world });
    const save = () => store.save;
    const lines = () => taken.map((id) => {
        const j = jewelPrice(id);
        return { id, name: said(`${tr(CARDS[id].name)} (${needsText(j.needs)})`), price: j.coins, needs: j.needs, drop: () => { taken = taken.filter((x) => x !== id); } };
    });

    function cases() {
        // (a piece on its pedestal, in miniature; while it is ordered, the pedestal bare)
        for (const id of Object.keys(T.jeweler.jewels)) world().setSprite(`case_${id}`, taken.includes(id) ? `show-${id}-empty` : `show-${id}`);
    }
    function dress() {
        cases();
        if (here) basket.show(lines().map((l) => ({ ...l, drop: () => { l.drop(); dress(); if (shown === 'bench') bench(); } })), 'Pay the jeweler at the counter.');
        onChange();
    }
    function hush() { clearInterval(talk); talk = 0; shown = null; world().setPanel(null); }
    /** A panel that stays while the hero stands by `place`. */
    function panel(el, place) {
        world().setPanel(el, hush);
        shown = place;
        clearInterval(talk);
        const [x, y] = JEWELER.places[place].spot;
        talk = setInterval(() => { const me = world().hero; if (!here || Math.hypot(me.x - x, me.y - y) > AWAY) hush(); }, 200);
    }
    const pay = (have, need, pic, label) => h('span', { class: `smith-pay${have < need ? ' is-short' : ''}`, title: label }, pic, h('b', null, `${num(have)}/${num(need)}`));
    /** The jeweler works `n` times over. */
    async function work(n = 1) {
        world().setSprite('bench', 'bench-work', WORK_MS);
        await wait(WORK_MS * 4 * n);
        world().setSprite('bench', 'bench', JEWELER.places.bench.ms);
    }
    const owned = () => {
        const s = save(), have = Object.keys(T.jeweler.jewels).filter((id) => heldOf(s, id) > 0);
        return have.length ? [h('p', { class: 'smith-head' }, 'Your jewellery'),
            h('div', { class: 'jewel-have' }, have.map((id) => h('span', { title: CARDS[id].name }, art(id, 'jewel-art'), h('b', null, `x${heldOf(s, id)}`))))] : [];
    };

    // ------------------------------------------------------------ the jeweler: the bill
    function bench(said = null) {
        const items = lines(), s = save();
        const total = items.reduce((sum, l) => sum + l.price, 0);
        const needs = {};
        for (const l of items) for (const [id, n] of Object.entries(l.needs)) needs[id] = (needs[id] || 0) + n;
        const st = payState(s, { coins: total, needs });
        const bill = items.length ? [
            h('ul', { class: 'tailor-bill' }, items.map((l) => h('li', null, h('span', null, l.name), h('span', null, icon('coin', 'Coins'), ` ${num(l.price)}`)))),
            h('div', { class: 'smith-pays' }, pay(s.coins, total, icon('coin', ''), 'Coins'),
                ...st.needs.map((x) => pay(x.have, x.need, art(x.id), CARDS[x.id].name))),
            h('div', { class: 'row' },
                button(['Make it ', icon('coin', 'coins'), ` ${num(total)}`], () => make(), { cls: st.ok && !busy ? 'btn--go' : '', disabled: !st.ok || busy }),
                button('Put back', () => { taken = []; dress(); bench(); })),
            st.ok ? null : h('p', { class: 'smith-none' }, 'Polished gems come from the wheel; gold ingots from the smelter in the Mountains.'),
        ] : [];
        panel(h('div', { class: 'tailor smith', role: 'dialog', 'aria-label': 'The jeweler' },
            h('div', { class: 'smith-top' }, h('span', { class: 'tailor-face' }, heroPicture(FACE)), h('div', { class: 'tailor-says' },
                said || h('p', null, items.length ? 'Lovely choice. I\'ll make it for you.' : 'Pick a piece from the cases. Rough gems are polished at the wheel.'))),
            ...bill, ...owned()), 'bench');
    }
    async function make() {
        if (busy) return;
        busy = true;
        const ids = [...taken], made = [];
        const hands = work(2);
        for (const id of ids) {
            const out = ui.act({ type: 'jewelMake', item: id });
            if (!out) break;
            made.push(id);
            taken = taken.filter((x) => x !== id);
        }
        await hands;
        busy = false;
        dress();
        if (!here || shown !== 'bench') return;          // (walked off to the mirror or the chest meanwhile: left there)
        bench(made.length ? h('div', null, h('p', null, made.length > 1 ? 'There. Each one a beauty.' : 'There. A beauty, isn\'t it?'),
            h('div', { class: 'jewel-have' }, made.map((id) => h('span', { title: CARDS[id].name }, art(id, 'jewel-art'), h('b', null, CARDS[id].name))))) : null);
    }

    // ------------------------------------------------------------ the wheel: polishing
    function wheel(made = null) {
        const s = save(), gems = Object.keys(T.jeweler.polish);
        if (!pick || !T.jeweler.polish[pick]) pick = gems.find((g) => polishable(s, g) > 0) || gems[0];
        const gem = pick, p = T.jeweler.polish[gem], most = polishable(s, gem);
        const n = Math.max(1, Math.min(many[gem] || 1, most || 1));
        many[gem] = n;
        const step = (by) => () => { many[gem] = Math.max(1, Math.min(most, n + by)); wheel(); };
        const have = heldOf(s, p.from);
        const tabs = h('div', { class: 'mix-tabs', role: 'tablist' }, gems.map((g) => h('button', {
            type: 'button', role: 'tab', class: `mix-tab${g === gem ? ' is-on' : ''}${polishable(s, g) > 0 ? ' is-ready' : ''}`, 'aria-selected': String(g === gem),
            title: CARDS[g].name, onclick: () => { pick = g; wheel(); },
        }, pix(`assets/art/${g}.png`, CARDS[g].name), h('span', null, CARDS[T.jeweler.polish[g].from].name))));
        panel(h('div', { class: 'tailor mixer', role: 'dialog', 'aria-label': 'Polishing wheel' },
            h('div', { class: 'mixer-head' }, h('b', null, 'Polishing wheel'), h('span', null, `You have ${num(heldOf(s, gem))} ${CARDS[gem].name}`)),
            tabs,
            made ? h('p', { class: 'mixer-made' }, made) : null,
            h('div', { class: 'mix-food' },
                h('div', { class: 'mix-title' }, h('b', null, `Polish ${CARDS[p.from].name}`), h('span', null, icon('coin', ''), ` ${num(p.coins)} each`)),
                h('ul', { class: 'mix-needs' },
                    h('li', { class: `mix-need${have < n ? ' is-short' : ''}` }, art(p.from, 'mix-art'), h('b', { class: 'mix-what' }, `${num(n)} × ${CARDS[p.from].name}`),
                        h('span', { class: 'mix-have' }, have >= n ? `have ${num(have)}` : `have ${num(have)} · need ${num(n - have)}`)),
                    h('li', { class: `mix-need${s.coins < p.coins * n ? ' is-short' : ''}` }, icon('coin', '', 'mix-art'), h('b', { class: 'mix-what' }, `${num(p.coins * n)} coins`),
                        h('span', { class: 'mix-have' }, `have ${num(s.coins)}`))),
                h('div', { class: 'mix-row' },
                    h('button', { type: 'button', class: 'mix-step', 'aria-label': 'One less', disabled: n <= 1, onclick: step(-1) }, '-'),
                    h('b', { class: 'mix-n' }, `x${n}`),
                    h('button', { type: 'button', class: 'mix-step', 'aria-label': 'One more', disabled: n >= most, onclick: step(1) }, '+'),
                    h('button', { type: 'button', class: 'mix-step mix-all', 'aria-label': 'As many as you can', disabled: n >= most, onclick: step(most) }, 'All'),
                    button(most ? `Polish ${n}` : (have ? 'Not enough coins' : `No ${CARDS[p.from].name} yet`), () => polish(gem, n),
                        { cls: most && !busy ? 'btn--go mix-make' : 'mix-make', disabled: !most || busy })))), 'polish_wheel');
    }
    // ------------------------------------------------------------ the mirror: one piece worn
    function mirror(at = shown === 'jewel_chest' ? 'jewel_chest' : 'jewel_mirror') {
        const s = save(), me = profileOf(s), on = jewelOf(s);
        const wear = (id) => {
            ui.act({ type: 'setProfile', look: writeLook({ ...readLook(profileOf(save()).look), jewel: on === id ? 'none' : id }) });
            onChange();
            if (here && (shown === 'jewel_mirror' || shown === 'jewel_chest')) mirror(shown);
        };
        const rows = Object.keys(T.jeweler.wear).map((id) => {
            const have = heldOf(s, id) > 0, worn = on === id;
            return h('button', { type: 'button', class: `jewel-wear${worn ? ' is-on' : ''}${have ? '' : ' is-off'}`, disabled: !have, 'aria-pressed': String(worn), onclick: () => wear(id) },
                art(id, 'jewel-art'), h('span', null, h('b', null, CARDS[id].name), h('i', null, givesText(id))),
                h('em', null, worn ? 'Take off' : have ? 'Put on' : 'Not made'));
        });
        panel(h('div', { class: 'tailor smith', role: 'dialog', 'aria-label': at === 'jewel_chest' ? 'Jewellery chest' : 'Mirror' },
            h('div', { class: 'smith-top' }, h('span', { class: 'tailor-face' }, heroPicture(me.hat ? `${me.look}-${me.hat}` : me.look)), h('div', { class: 'tailor-says' },
                h('p', null, on ? `Wearing the ${CARDS[on].name}: ${givesText(on)}.` : 'One piece at a time. Worn, it gives a little more.'))),
            h('div', { class: 'jewel-wears' }, rows)), at);
    }

    async function polish(gem, n) {
        if (busy) return;
        busy = true;
        world().setSprite('polish_wheel', 'wheel', 40);                    // (the wheel whirs while it polishes)
        const out = ui.act({ type: 'jewelPolish', gem, n });
        await wait(700);
        world().setSprite('polish_wheel', 'wheel', JEWELER.places.polish_wheel.ms);
        busy = false;
        if (out) many[gem] = 1;
        onChange();
        if (here && shown === 'polish_wheel') wheel(out ? `+${num(out.n)} ${CARDS[gem].name}` : null);
    }

    return {
        /** Walked up to a place of the jeweler. @returns whether it was one of its own (not the door) */
        visit(place) {
            hush();
            if (place === 'bench') { bench(); return true; }
            if (place === 'polish_wheel') { wheel(); return true; }
            if (place === 'jewel_mirror' || place === 'jewel_chest') { mirror(place); return true; }
            const m = CASE.exec(place);
            if (!m || !T.jeweler.jewels[m[1]]) return false;
            const id = m[1];
            taken = taken.includes(id) ? taken.filter((x) => x !== id) : [...taken, id];
            dress();
            return true;
        },
        /** Came into the jeweler, or left it: what was not paid for is not made. */
        setHere(yes) {
            if (yes === here) { if (yes) dress(); return; }
            if (!yes && taken.length) ui.toast(`Not paid for, so not made: ${taken.map((id) => CARDS[id].name).join(', ')}.`);
            if (!yes) { clearInterval(talk); talk = 0; shown = null; basket.hide(); }
            here = yes;
            taken = [];
            if (yes) dress();
        },
        /** The save changed: the plates follow (main.js). */
        refresh() { if (here) cases(); },
        get taken() { return [...taken]; },
    };
}
