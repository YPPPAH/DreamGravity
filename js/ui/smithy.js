// The blacksmith (its room: js/data/smithy.js; the rules: js/game/smithy.js). No menu: one walks up to a thing.
//   the smith       at the anvil: upgrades an equipment as the Forge does (+1 to +10, a better chance), a Forge Charm
//                   for more, the hammer going
//   the grindstone  rolls an equipment's stats again
//   the furnace     smelts an equipment not in use nor locked into materials: a game at the fire first (js/ui/smeltgames.js, one of
//                   three at random): each point of it is one more material
// The two fine tables on the floor are for the crafting to come: for now they only stand there (props).
import { T } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { SMITHY } from '../data/smithy.js';
import { rerollPrice, payState, smeltOdds } from '../game/smithy.js';
import { uidOf, upgradeOf, upgradeCost, upgradeChance, statKeys, heldOf, qualityOf, gotCard } from '../game/cards.js';
import { upgradeMaterial, busyUids } from '../game/ops.js';
import { h, icon, num, pix, button } from './dom.js';
import { heroPicture } from './hero.js';
import { cardEl } from './card.js';
import { startGame, pickGame } from './smeltgames.js';

export const SMITHY_ROOMS = ['smithy'];
const SMITH = 'buzz.black.brown.apron.black.none';               // (as he is drawn: tools/art/smithy.py SMITH)
const AWAY = 24;                                                 // art pixels from a place at which its panel closes
const SWING_MS = 210;                                            // a frame of the hammer's swing (4 frames: up, hit, after, down)
const STAT = { damage: 'Damage', health: 'Health' };
const TIER = { junk: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic' };
const BLOW_MS = 420;                                             // the bellows pumped hard, the fire roaring, after a pump
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** Whether a place of the blacksmith is one of its things (no menu is seen there: it sparkles never). */
export const isSmithThing = (place) => place === 'anvil' || place === 'grind' || place === 'furnace';

/** The plates and words of the blacksmith's things for a save at `t`. */
export function smithInfo() {
    return { smithy: { status: 'Go in' }, anvil: { status: 'The smith: upgrades' }, grind: { status: 'Grind stats again' },
        furnace: { status: 'Smelt equipment into materials' } };
}

/** @param {{ ui: object, store: object, world: () => object, onChange: () => void }} opts */
export function createSmithy({ ui, store, world, onChange }) {
    let here = false;
    let talk = 0, shown = null, busy = false;
    let charm = false;                           // a Forge Charm to be used on the next strike
    let guard = false;                           // Forge Charms on the next grind: one a stat, none falls
    const save = () => store.save;
    const gear = () => Object.values(save().cards).filter((c) => CARDS[c.id].kind === 'equipment')
        .sort((a, b) => upgradeOf(b) - upgradeOf(a) || qualityOf(b) - qualityOf(a) || (CARDS[a.id].name < CARDS[b.id].name ? -1 : 1));

    function hush() { clearInterval(talk); talk = 0; shown = null; if (!busy) stopHeat(); world().setPanel(null); }
    /** A panel that stays while the hero stands by `place`. */
    function panel(el, place) {
        world().setPanel(el, hush);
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

    // ------------------------------------------------------------ the smith: upgrades
    function smith(said = null) {
        panel(h('div', { class: 'tailor smith', role: 'dialog', 'aria-label': 'The smith' },
            h('div', { class: 'smith-top' }, face(), h('div', { class: 'tailor-says' },
                said || h('p', null, 'Bring me one of yours and I\'ll upgrade it.'))),
            h('p', { class: 'smith-head' }, 'Upgrade at the anvil'),
            pickGrid((uid) => upgrade(uid), 'You have no equipment yet.')), 'anvil');
    }
    /** The Forge Charm as one more thing among what it costs: its picture and how many there are, tapped to use one. */
    const charmChip = (s) => {
        const n = heldOf(s, T.upgrade.charm);
        if (!n) { charm = false; return null; }
        return h('button', { type: 'button', class: `smith-pay smith-charm${charm ? ' is-on' : ''}`, 'aria-pressed': String(charm),
            title: `${CARDS[T.upgrade.charm].name}: +${T.upgrade.charmPct}% (tap to use one)`, onClick: () => { charm = !charm; upgrade(shownUid); } },
        pix(`assets/art/${T.upgrade.charm}.png`, '', 'smith-ore'), h('b', null, `${num(n)}${charm ? '/1' : ''}`), h('i', null, `+${T.upgrade.charmPct}%`));
    };
    let shownUid = null;
    function upgrade(uid, result = null) {
        const s = save(), card = s.cards[uid];
        if (!card) { smith(); return; }
        shownUid = uid;
        const u = upgradeOf(card), cost = upgradeCost(card);
        const mat = cost ? upgradeMaterial(s, cost.element) : null;
        const chip = charmChip(s);
        const chance = cost ? Math.round(upgradeChance(cost.to, charm, 'anvil', CARDS[card.id].rarity)) : 0;
        const can = cost && s.coins >= cost.coins && mat && !busy;
        panel(h('div', { class: 'tailor smith', role: 'dialog', 'aria-label': 'Upgrade' },
            h('div', { class: 'smith-up' },
                h('div', { class: `smith-card${result ? (result.ok ? ' is-win' : ' is-fail') : ''}` }, cardEl(card),
                    result ? h('b', { class: `smith-burst${result.two ? ' is-two' : ''}` }, result.ok ? (result.two ? `+${result.to}! Two at once!` : `+${result.to}!`) : 'Not this time') : null),
                h('div', { class: 'smith-upinfo' },
                    h('b', { class: 'smith-name' }, `${CARDS[card.id].name}${u ? ` +${u}` : ''}`),
                    !cost ? h('p', null, `At its highest: +${T.upgrade.max}`) : [
                        h('p', { class: 'smith-step' }, `+${u} to +${cost.to}`),
                        h('p', { class: 'smith-chance' }, `${chance}% it takes`),
                        h('div', { class: 'smith-pays' }, pay(s.coins, cost.coins, icon('coin', ''), 'Coins'),
                            mat ? pay(heldOf(s, mat.id), 1, pix(`assets/art/${mat.id}.png`, '', 'smith-ore'), CARDS[mat.id].name)
                                : h('span', { class: 'smith-pay is-short' }, cost.element === 'any' ? 'a material' : `a ${T.elementNames[cost.element].toLowerCase()} material`),
                            chip),
                    ],
                    h('div', { class: 'row' },
                        cost ? button('Strike!', () => strike(uid), { cls: can ? 'btn--go' : '', disabled: !can }) : null,
                        button('Back', () => smith()))))), 'anvil');
    }
    async function strike(uid) {
        if (busy) return;
        busy = true;
        upgrade(uid);
        const [out] = await Promise.all([ui.ask({ type: 'upgrade', uid, at: 'anvil', ...(charm ? { charm: true } : {}) }), swing(1)]);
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
        // Forge Charms: one for each stat, so that none falls below what it is (tapped to use them)
        const charmsHeld = heldOf(s, T.upgrade.charm), charmsNeed = statKeys(card.id).length;
        if (charmsHeld < charmsNeed) guard = false;
        const guardChip = charmsHeld ? h('button', { type: 'button', class: `smith-pay smith-charm${guard ? ' is-on' : ''}${charmsHeld < charmsNeed ? ' is-short' : ''}`, 'aria-pressed': String(guard), disabled: charmsHeld < charmsNeed,
            title: `${CARDS[T.upgrade.charm].name}: ${charmsNeed} used, and no stat falls (tap to use them)`, onClick: () => { guard = !guard; grind(uid, result); } },
        pix(`assets/art/${T.upgrade.charm}.png`, '', 'smith-ore'), h('b', null, guard ? `${num(charmsHeld)}/${charmsNeed}` : num(charmsHeld)), h('i', null, `${charmsNeed} keep`)) : null;
        const ok = st.ok && (!guard || charmsHeld >= charmsNeed);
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
                    h('div', { class: 'smith-pays' }, price.coins ? pay(s.coins, price.coins, icon('coin', ''), 'Coins') : null,
                        ...st.needs.map((n) => pay(n.have, n.need, pix(`assets/art/${n.id}.png`, '', 'smith-ore'), CARDS[n.id].name)), guardChip),
                    guard ? h('p', { class: 'smith-guard' }, 'No stat will fall.') : null,
                    h('div', { class: 'row' },
                        button('Grind', () => regrind(uid), { cls: ok && !busy ? 'btn--go' : '', disabled: !ok || busy }),
                        button('Back', () => grind()))))), 'grind');
    }
    async function regrind(uid) {
        if (busy) return;
        busy = true;
        world().setSprite('grind', 'grind', 50);                    // (the wheel spins fast while it grinds)
        const [out] = await Promise.all([ui.ask({ type: 'smithReroll', uid, ...(guard ? { charm: true } : {}) }), wait(900)]);
        world().setSprite('grind', 'grind', SMITHY.places.grind.ms);
        busy = false;
        if (here) grind(uid, out);
        onChange();
    }

    // ------------------------------------------------------------ the furnace: smelting, and its heat game
    let heat = null;                             // the game going (js/ui/smeltgames.js startGame)
    const pic = (id, cls = 'smith-ore') => pix(`assets/art/${id}.png`, CARDS[id].name, cls);
    function furnace(uid = null, result = null) {
        stopHeat();
        const s = save(), card = uid && s.cards[uid];
        if (result) {
            const counts = {};
            for (const id of result.got) counts[id] = (counts[id] || 0) + 1;
            panel(h('div', { class: 'tailor smith', role: 'dialog', 'aria-label': 'Furnace' },
                h('p', { class: 'smith-head' }, `${CARDS[result.item].name}: smelted`),
                h('p', null, `Your work: ${result.hits} of ${T.smithy.smelt.rounds}. Out of the fire:`),
                h('div', { class: 'smelt-got' }, Object.entries(counts).map(([id, n]) => h('span', null, pic(id, 'smelt-art'), h('b', null, `${CARDS[id].name}${n > 1 ? ` x${n}` : ''}`)))),
                h('div', { class: 'row' }, button('Smelt another', () => furnace(), { cls: 'btn--go' }))), 'furnace');
            return;
        }
        if (!card) {
            const busyNow = busyUids(s);
            const free = gear().filter((c) => !c.lock && !busyNow.has(uidOf(c)));
            panel(h('div', { class: 'tailor smith', role: 'dialog', 'aria-label': 'Furnace' },
                h('p', { class: 'smith-head' }, 'Furnace: smelt an equipment into materials'),
                h('p', { class: 'smith-step' }, 'It is gone for good. What is locked, in a team or on an expedition is not shown.'),
                pickGrid((id) => furnace(id), 'You have no equipment free to smelt.', free)), 'furnace');
            return;
        }
        const rarity = CARDS[card.id].rarity;
        panel(h('div', { class: 'tailor smith', role: 'dialog', 'aria-label': 'Furnace' },
            h('div', { class: 'smith-up' },
                h('div', { class: 'smith-card' }, cardEl(card)),
                h('div', { class: 'smith-upinfo' },
                    h('b', { class: 'smith-name' }, `${CARDS[card.id].name}${upgradeOf(card) ? ` +${upgradeOf(card)}` : ''}`),
                    h('p', { class: 'smith-step' }, `${T.smithy.smelt.base} to ${T.smithy.smelt.base + T.smithy.smelt.rounds} materials: a game at the fire first, one more for each point of it`),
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
        if (card.lock) { furnace(); return; }                       // (locked since its panel opened)
        stopHeat();
        const rarity = CARDS[card.id].rarity, S = T.smithy.smelt;
        const game = startGame(pickGame(), {
            hard: S.hard[rarity] ?? S.hard.event,
            blow: (big) => blow(big ? BLOW_MS * 2 : BLOW_MS),
            done: (hits) => { if (heat === game) smelt(uid, hits); },
        });
        heat = game;
        panel(h('div', { class: 'tailor smith heat', role: 'dialog', 'aria-label': game.name },
            h('p', { class: 'smith-head' }, `${game.name}: smelting ${CARDS[card.id].name}`),
            h('p', { class: 'smith-step' }, game.how),
            game.el), 'furnace');
    }
    function stopHeat() {
        if (!heat) return;
        heat.stop();
        heat = null;
    }
    async function smelt(uid, hits) {
        busy = true;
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
            return false;
        },
        /** Came into the blacksmith, or left it. */
        setHere(yes) {
            if (yes === here) return;
            if (!yes) { clearInterval(talk); talk = 0; shown = null; }
            here = yes;
            charm = false;
            guard = false;
            onChange();
        },
    };
}
