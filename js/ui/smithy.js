// The blacksmith (its room: js/data/smithy.js; the rules: js/game/smithy.js). No menu: one walks up to a thing.
//   a stand         holds one of the day's pieces in miniature (js/game/smithy.js stockOf): walked up to, it goes in the
//                   basket (again: back on its stand)
//   the smith       at the anvil: adds up the basket and makes each piece, the hammer going; and upgrades an equipment as the
//                   Forge does (+1 to +10), the hammer going
//   the grindstone  rolls an equipment's stats again
//   the furnace     smelts an equipment not in use into materials: a heat game first (the needle of fishing's, in the
//                   furnace's colours): each round the bellows are pumped with the needle in the white heat is one more
// What is taken and not paid for is in the hero's basket (js/ui/basket.js), its list in the room's corner.
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { SMITHY } from '../data/smithy.js';
import { stockOf, smithPrice, rerollPrice, payState, smeltOdds, heatOf } from '../game/smithy.js';
import { uidOf, upgradeOf, upgradeCost, upgradeChance, statKeys, heldOf, qualityOf, gotCard } from '../game/cards.js';
import { upgradeMaterial, busyUids } from '../game/ops.js';
import { h, icon, num, pix, short, button } from './dom.js';
import { now } from './platform.js';
import { heroPicture } from './hero.js';
import { cardEl } from './card.js';
import { createBasket } from './basket.js';
import { touchy } from './hints.js';

export const SMITHY_ROOMS = ['smithy'];
const SMITH = 'buzz.black.brown.apron.black.none';               // (as he is drawn: tools/art/smithy.py SMITH)
const AWAY = 24;                                                 // art pixels from a place at which its panel closes
const RACK = /^rack_(\d+)$/;
const SWING_MS = 210;                                            // a frame of the hammer's swing (4 frames: up, hit, after, down)
const coins = (n) => short(n).replace('.0', '');
const oresOf = (needs) => Object.entries(needs).map(([id, n]) => `${n} ${CARDS[id].name}`).join(' + ');
const STAT = { damage: 'Damage', health: 'Health' };
const TIER = { junk: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic' };
const BLOW_MS = 420;                                             // the bellows pumped hard, the fire roaring, after a pump
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** Whether a place of the blacksmith is one of its things (no menu is seen there: it sparkles never). */
export const isSmithThing = (place) => RACK.test(place) || place === 'anvil' || place === 'grind' || place === 'furnace';

/** The plates and words of the blacksmith's things for a save at `t`. */
export function smithInfo(save, t = now()) {
    const out = { smithy: { status: 'Go in' }, anvil: { status: 'The smith: pay here, upgrades' }, grind: { status: 'Grind stats again' },
        furnace: { status: 'Smelt equipment into materials' } };
    stockOf(t).forEach((id, k) => {
        const p = smithPrice(id);
        out[`rack_${k}`] = { name: CARDS[id].name, status: `${num(p.coins)} coins + ${oresOf(p.needs)}`, plate: { text: coins(p.coins), icon: 'coin' } };
    });
    return out;
}

/** @param {{ ui: object, store: object, world: () => object, onChange: () => void }} opts */
export function createSmithy({ ui, store, world, onChange }) {
    let here = false;
    let taken = [];                              // the cases emptied into the basket (their numbers), not paid for
    let talk = 0, shown = null, busy = false;
    const basket = createBasket({ world });
    const save = () => store.save;
    const stock = () => stockOf(now());
    const lines = () => taken.map((k) => {
        const id = stock()[k], p = smithPrice(id);
        return { name: `${CARDS[id].name} (+ ${oresOf(p.needs)})`, price: p.coins, needs: p.needs, drop: () => { taken = taken.filter((x) => x !== k); } };
    });
    const gear = () => Object.values(save().cards).filter((c) => CARDS[c.id].kind === 'equipment')
        .sort((a, b) => upgradeOf(b) - upgradeOf(a) || qualityOf(b) - qualityOf(a) || (CARDS[a.id].name < CARDS[b.id].name ? -1 : 1));

    function cases() {
        // (a piece on its stand, in miniature; once taken, the stand empty: js/data/smithy.js gear says which stand)
        stock().forEach((id, k) => world().setSprite(`rack_${k}`, taken.includes(k) ? `stand-${SMITHY.gear[id] || 'rack'}` : `gear-${id}`));
    }
    function dress() {
        cases();
        if (here) basket.show(lines().map((l) => ({ ...l, drop: () => { l.drop(); dress(); if (shown === 'anvil') smith(); } })), 'Pay the smith.');
        onChange();
    }
    function hush() { clearInterval(talk); talk = 0; shown = null; if (!busy) stopHeat(); world().setPanel(null); }
    /** A panel that stays while the hero stands by `place`. */
    function panel(el, place) {
        world().setPanel(el);
        shown = place;
        clearInterval(talk);
        const [x, y] = SMITHY.places[place].spot;
        talk = setInterval(() => { const me = world().hero; if (!here || Math.hypot(me.x - x, me.y - y) > AWAY) hush(); }, 200);
    }
    const face = () => h('span', { class: 'tailor-face' }, heroPicture(SMITH));
    /** The smith swings the hammer `n` times. */
    async function swing(n = 1) {
        world().setSprite('anvil', 'anvil-hit', SWING_MS);
        await wait(SWING_MS * 4 * n);
        world().setSprite('anvil', 'anvil', SMITHY.places.anvil.ms);
    }
    const tile = (card, onClick, on = false) => h('div', { class: `smith-pick${on ? ' is-on' : ''}` }, cardEl(card, { onClick }),
        upgradeOf(card) ? h('b', { class: 'smith-plus' }, `+${upgradeOf(card)}`) : null);
    const pickGrid = (onPick, empty, all = gear()) => {
        return all.length ? h('div', { class: 'smith-grid' }, all.map((c) => tile(c, () => onPick(uidOf(c)))))
            : h('p', { class: 'smith-none' }, empty);
    };
    const pay = (have, need, pic, label) => h('span', { class: `smith-pay${have < need ? ' is-short' : ''}`, title: label }, pic, h('b', null, `${num(have)}/${num(need)}`));

    // ------------------------------------------------------------ the smith: the bill, and upgrades
    function smith(said = null) {
        const items = lines(), s = save();
        const total = items.reduce((sum, l) => sum + l.price, 0);
        const ores = {};
        for (const l of items) for (const [id, n] of Object.entries(l.needs)) ores[id] = (ores[id] || 0) + n;
        const st = payState(s, { coins: total, needs: ores });
        const bill = items.length ? [
            h('ul', { class: 'tailor-bill' }, items.map((l) => h('li', null, h('span', null, l.name), h('span', null, icon('coin', 'Coins'), ` ${num(l.price)}`)))),
            h('div', { class: 'smith-pays' }, pay(s.coins, total, icon('coin', ''), 'Coins'),
                ...st.needs.map((n) => pay(n.have, n.need, pix(`assets/art/${n.id}.png`, '', 'smith-ore'), CARDS[n.id].name))),
            h('div', { class: 'row' },
                button(['Make it ', icon('coin', 'coins'), ` ${num(total)}`], () => make(), { cls: st.ok && !busy ? 'btn--go' : '', disabled: !st.ok || busy }),
                button('Put back', () => { taken = []; dress(); smith(); })),
        ] : [];
        panel(h('div', { class: 'tailor smith', role: 'dialog', 'aria-label': 'The smith' },
            h('div', { class: 'smith-top' }, face(), h('div', { class: 'tailor-says' },
                said || h('p', null, items.length ? 'I\'ll make these for you.' : 'Pick a piece from the cases, or bring me one of yours to upgrade.'))),
            ...bill,
            h('p', { class: 'smith-head' }, 'Upgrade at the anvil'),
            pickGrid((uid) => upgrade(uid), 'You have no equipment yet.')), 'anvil');
    }
    async function make() {
        if (busy) return;
        busy = true;
        const ks = [...taken], made = [];
        const hammer = swing(2);
        for (const k of ks) {
            const out = await ui.ask({ type: 'smithBuy', item: stock()[k] });
            if (!out) break;
            made.push(...(out.cards || []));
            taken = taken.filter((x) => x !== k);
        }
        await hammer;
        busy = false;
        dress();
        if (!here) return;
        smith(made.length ? h('div', null, h('p', null, made.length > 1 ? 'Here they are. Fresh off the anvil!' : 'Here it is. Fresh off the anvil!'),
            h('div', { class: 'smith-made' }, made.map((c) => gotCard(save(), c)).filter(Boolean).map((c) => cardEl(c)))) : null);
    }
    function upgrade(uid, result = null) {
        const s = save(), card = s.cards[uid];
        if (!card) { smith(); return; }
        const u = upgradeOf(card), cost = upgradeCost(card);
        const mat = cost ? upgradeMaterial(s, cost.element) : null;
        const chance = cost ? Math.round(upgradeChance(cost.to, false, 'anvil')) : 0;
        const can = cost && s.coins >= cost.coins && mat && !busy;
        panel(h('div', { class: 'tailor smith', role: 'dialog', 'aria-label': 'Upgrade' },
            h('div', { class: 'smith-up' },
                h('div', { class: `smith-card${result ? (result.ok ? ' is-win' : ' is-fail') : ''}` }, cardEl(card),
                    result ? h('b', { class: 'smith-burst' }, result.ok ? `+${result.to}!` : 'Not this time') : null),
                h('div', { class: 'smith-upinfo' },
                    h('b', { class: 'smith-name' }, `${CARDS[card.id].name}${u ? ` +${u}` : ''}`),
                    !cost ? h('p', null, `At its highest: +${T.upgrade.max}`) : [
                        h('p', { class: 'smith-step' }, `+${u} to +${cost.to}`),
                        h('p', { class: 'smith-chance' }, `${chance}% it takes`),
                        h('div', { class: 'smith-pays' }, pay(s.coins, cost.coins, icon('coin', ''), 'Coins'),
                            mat ? pay(heldOf(s, mat.id), 1, pix(`assets/art/${mat.id}.png`, '', 'smith-ore'), CARDS[mat.id].name)
                                : h('span', { class: 'smith-pay is-short' }, cost.element === 'any' ? 'a material' : `a ${T.elementNames[cost.element].toLowerCase()} material`)),
                    ],
                    h('div', { class: 'row' },
                        cost ? button('Strike!', () => strike(uid), { cls: can ? 'btn--go' : '', disabled: !can }) : null,
                        button('Back', () => smith()))))), 'anvil');
    }
    async function strike(uid) {
        if (busy) return;
        busy = true;
        upgrade(uid);
        const [out] = await Promise.all([ui.ask({ type: 'upgrade', uid, at: 'anvil' }), swing(1)]);
        busy = false;
        if (here) upgrade(uid, out);
        onChange();
    }

    // ------------------------------------------------------------ the grindstone
    function grind(uid = null, result = null) {
        const s = save(), card = uid && s.cards[uid];
        if (!card) {
            panel(h('div', { class: 'tailor smith', role: 'dialog', 'aria-label': 'Grindstone' },
                h('p', { class: 'smith-head' }, 'Grindstone: roll an equipment\'s stats again'),
                pickGrid((id) => grind(id), 'You have no equipment yet.')), 'grind');
            return;
        }
        const price = rerollPrice(card), st = payState(s, price);
        const stats = statKeys(card.id).map((key) => {
            const was = result?.from?.[key], q = card.q[key];
            const d = was === undefined ? 0 : q - was;
            return h('li', { class: d > 0 ? 'is-up' : d < 0 ? 'is-down' : '' }, h('span', null, STAT[key] || CARDS[card.id].short || key),
                was !== undefined ? h('span', { class: 'smith-was' }, `was ${was}%, now`) : null, h('b', null, `${q}%`));
        });
        panel(h('div', { class: 'tailor smith', role: 'dialog', 'aria-label': 'Grindstone' },
            h('div', { class: 'smith-up' },
                h('div', { class: 'smith-card' }, cardEl(card)),
                h('div', { class: 'smith-upinfo' },
                    h('b', { class: 'smith-name' }, CARDS[card.id].name),
                    h('p', { class: 'smith-step' }, 'Stat quality (0–100%)'),
                    h('ul', { class: 'smith-stats' }, stats),
                    h('div', { class: 'smith-pays' }, pay(s.coins, price.coins, icon('coin', ''), 'Coins'),
                        ...st.needs.map((n) => pay(n.have, n.need, pix(`assets/art/${n.id}.png`, '', 'smith-ore'), CARDS[n.id].name))),
                    h('div', { class: 'row' },
                        button('Grind', () => regrind(uid), { cls: st.ok && !busy ? 'btn--go' : '', disabled: !st.ok || busy }),
                        button('Back', () => grind()))))), 'grind');
    }
    async function regrind(uid) {
        if (busy) return;
        busy = true;
        world().setSprite('grind', 'grind', 50);                    // (the wheel spins fast while it grinds)
        const [out] = await Promise.all([ui.ask({ type: 'smithReroll', uid }), wait(900)]);
        world().setSprite('grind', 'grind', SMITHY.places.grind.ms);
        busy = false;
        if (here) grind(uid, out);
        onChange();
    }

    // ------------------------------------------------------------ the furnace: smelting, and its heat game
    let heat = null;                             // the game going: { uid, need, rounds, hits, at(), zoneAt, zonePct, ... }
    const pic = (id, cls = 'smith-ore') => pix(`assets/art/${id}.png`, CARDS[id].name, cls);
    function furnace(uid = null, result = null) {
        stopHeat();
        const s = save(), card = uid && s.cards[uid];
        if (result) {
            const counts = {};
            for (const id of result.got) counts[id] = (counts[id] || 0) + 1;
            panel(h('div', { class: 'tailor smith', role: 'dialog', 'aria-label': 'Furnace' },
                h('p', { class: 'smith-head' }, `${CARDS[result.item].name}: smelted`),
                h('p', null, `${result.hits} of ${heatOf(CARDS[result.item].rarity).rounds} pumps in the white heat. Out of the fire:`),
                h('div', { class: 'smelt-got' }, Object.entries(counts).map(([id, n]) => h('span', null, pic(id, 'smelt-art'), h('b', null, `${CARDS[id].name}${n > 1 ? ` x${n}` : ''}`)))),
                h('div', { class: 'row' }, button('Smelt another', () => furnace(), { cls: 'btn--go' }))), 'furnace');
            return;
        }
        if (!card) {
            const busyNow = busyUids(s);
            const free = gear().filter((c) => !busyNow.has(uidOf(c)));
            panel(h('div', { class: 'tailor smith', role: 'dialog', 'aria-label': 'Furnace' },
                h('p', { class: 'smith-head' }, 'Furnace: smelt an equipment into materials'),
                h('p', { class: 'smith-step' }, 'It is gone for good. What is in a team or on an expedition is not shown.'),
                pickGrid((id) => furnace(id), 'You have no equipment out of use.', free)), 'furnace');
            return;
        }
        const rarity = CARDS[card.id].rarity, game = heatOf(rarity);
        panel(h('div', { class: 'tailor smith', role: 'dialog', 'aria-label': 'Furnace' },
            h('div', { class: 'smith-up' },
                h('div', { class: 'smith-card' }, cardEl(card)),
                h('div', { class: 'smith-upinfo' },
                    h('b', { class: 'smith-name' }, `${CARDS[card.id].name}${upgradeOf(card) ? ` +${upgradeOf(card)}` : ''}`),
                    h('p', { class: 'smith-step' }, `${T.smithy.smelt.base} to ${T.smithy.smelt.base + game.rounds} materials: one more for each pump in the white heat`),
                    h('ul', { class: 'smelt-odds' }, smeltOdds(rarity).map((o) => h('li', { data: { tier: o.tier } },
                        h('b', null, `${o.pct}%`), h('span', null, TIER[o.tier]), h('span', { class: 'smelt-ids' }, o.ids.map((id) => pic(id)))))),
                    h('div', { class: 'row' },
                        button('Fire it up', () => startHeat(uidOf(card)), { cls: 'btn--go' }),
                        button('Back', () => furnace()))))), 'furnace');
    }
    function blow(ms = BLOW_MS) {
        world().setSprite('furnace', 'furnace-blow', SMITHY.places.furnace.ms / 2);
        clearTimeout(blow.t);
        blow.t = setTimeout(() => world().setSprite('furnace', 'furnace', SMITHY.places.furnace.ms), ms);
    }
    function startHeat(uid) {
        const card = save().cards[uid];
        if (!card || busy) return;
        const { zonePct, sweepMs, rounds } = heatOf(CARDS[card.id].rarity);
        const zone = h('span', { class: 'heat-zone' }, 'white heat');
        const hand = h('span', { class: 'heat-hand' });
        const pips = h('span', { class: 'heat-pips' });
        const bar = h('div', { class: 'heat-bar', onPointerdown: (e) => { e.preventDefault(); e.stopPropagation(); pump(); } }, zone, hand);
        const t0 = performance.now();
        heat = { uid, rounds, round: 0, hits: 0, marks: [], zonePct, zoneAt: 0, bar, zone, hand, pips, raf: 0, done: false,
            at: () => { const t = ((performance.now() - t0) / sweepMs) % 2; return (t < 1 ? t : 2 - t) * 100; } };
        panel(h('div', { class: 'tailor smith heat', role: 'dialog', 'aria-label': 'Heat' },
            h('p', { class: 'smith-head' }, `Smelting ${CARDS[card.id].name}`),
            h('p', { class: 'smith-step' }, touchy() ? 'Tap to pump the bellows while the needle is in the white heat.' : 'Space or tap to pump the bellows while the needle is in the white heat.'),
            bar, pips,
            h('div', { class: 'row' }, button('Pump!', () => pump(), { cls: 'btn--go heat-pump' }))), 'furnace');
        placeZone();
        const frame = () => { if (!heat || heat.done) return; heat.hand.style.left = `${heat.at()}%`; heat.raf = requestAnimationFrame(frame); };
        heat.raf = requestAnimationFrame(frame);
        window.addEventListener('keydown', onKey, true);
    }
    function placeZone() {
        const n = heat;
        n.zoneAt = 5 + Math.random() * (90 - n.zonePct);
        n.zone.style.left = `${n.zoneAt}%`;
        n.zone.style.width = `${n.zonePct}%`;
        n.pips.replaceChildren(...Array.from({ length: n.rounds }, (_, i) => h('i', { class: i < n.round ? (n.marks[i] ? 'is-on' : 'is-off') : '' })));
    }
    function onKey(e) {
        if (!heat || heat.done || (e.key !== ' ' && e.key !== 'Enter')) return;
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) pump();
    }
    function pump() {
        const n = heat;
        if (!n || n.done) return;
        const x = n.at(), ok = x >= n.zoneAt && x <= n.zoneAt + n.zonePct;
        n.marks.push(ok);
        n.round++;
        if (ok) n.hits++;
        blow(ok ? BLOW_MS * 2 : BLOW_MS);
        n.bar.classList.remove('is-hit', 'is-miss');
        void n.bar.offsetWidth;
        n.bar.classList.add(ok ? 'is-hit' : 'is-miss');
        if (n.round < n.rounds) { placeZone(); return; }
        placeZone();
        n.done = true;
        smelt(n.uid, n.hits);
    }
    function stopHeat() {
        if (!heat) return;
        heat.done = true;
        cancelAnimationFrame(heat.raf);
        window.removeEventListener('keydown', onKey, true);
        heat = null;
    }
    async function smelt(uid, hits) {
        busy = true;
        window.removeEventListener('keydown', onKey, true);
        const [out] = await Promise.all([ui.ask({ type: 'smithSmelt', uid, hits }), wait(700)]);
        busy = false;
        heat = null;
        onChange();
        if (here && shown === 'furnace') { if (out) furnace(null, out); else furnace(); }
    }

    return {
        /** Walked up to a place of the blacksmith. @returns whether it was one of its own (not the door) */
        visit(place) {
            hush();
            if (place === 'furnace') { furnace(); return true; }
            if (place === 'anvil') { smith(); return true; }
            if (place === 'grind') { grind(); return true; }
            const m = RACK.exec(place);
            if (!m) return false;
            const k = Number(m[1]);
            taken = taken.includes(k) ? taken.filter((x) => x !== k) : [...taken, k];
            dress();
            return true;
        },
        /** The line under the room (what is taken is in the basket). */
        hint() { return 'Walk up to a stand to take a piece. Pay the smith at the anvil.'; },
        /** Came into the blacksmith, or left it: what was not paid for stays behind. */
        setHere(yes) {
            if (yes === here) { if (yes) dress(); return; }
            if (!yes && taken.length) ui.toast(`Not paid for, so it stayed on its stand: ${lines().map((l) => CARDS[stock()[taken[0]]] && l.name.replace(/ \(\+.*$/, '')).join(', ')}.`);
            if (!yes) { clearInterval(talk); talk = 0; shown = null; basket.hide(); }
            here = yes;
            taken = [];
            if (yes) dress();
        },
        /** The save changed: the cases follow. */
        refresh() { if (here) cases(); },
        get taken() { return [...taken]; },
    };
}
