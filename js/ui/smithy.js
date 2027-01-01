// The blacksmith (its room: js/data/smithy.js; the rules: js/game/smithy.js). No menu: one walks up to a thing.
//   the smith       at the anvil: upgrades an equipment as the Forge does (+1 to +10, a better chance), a Forge Charm
//                   for more, the hammer going
//   the grindstone  rolls an equipment's stats again
//   the furnace     smelts equipment not in use nor locked into materials, one piece or several tapped on the rack (as at
//                   the Magic shop's cauldron): a game at the fire first (js/ui/smeltgames.js, one of three at random),
//                   each point of it one more material from each piece
// Each opens a panel in the work layout (js/ui/work.js's classes, css/smithy.css): what goes in, the thing up close
// (assets/smithy/work: tools/art/smithwork.py), what comes out; the price and the button on a plate; the equipment on a
// rack below to pick from.
// The two fine tables on the floor are for the crafting to come: for now they only stand there (props).
import { T, RARITY } from '../data/tuning.js';
import { CARDS } from '../data/cards.js';
import { SMITHY } from '../data/smithy.js';
import { rerollPrice, payState, smeltOdds } from '../game/smithy.js';
import { luckPts } from '../game/luck.js';
import { uidOf, upgradeOf, upgradeCost, upgradeChance, statKeys, heldOf, qualityOf, gotCard, isPerfect } from '../game/cards.js';
import { upgradeMaterial, busyUids } from '../game/ops.js';
import { h, icon, num, pix, button } from './dom.js';
import { heroPicture } from './hero.js';
import { cardEl, designEl, overNext } from './card.js';
import { workSlot, workThing } from './work.js';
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
    let talk = 0, shown = null, shownEl = null, busy = false;
    let charm = false;                           // a Forge Charm to be used on the next strike
    let guard = false;                           // Forge Charms on the next grind: one a stat, none falls
    const picked = { anvil: null, grind: null };      // the equipment picked at each, kept while in the room
    const chosen = new Set();                         // the furnace's: the pieces to go in, kept while in the room
    const save = () => store.save;
    const gear = () => Object.values(save().cards).filter((c) => CARDS[c.id].kind === 'equipment')
        .sort((a, b) => upgradeOf(b) - upgradeOf(a) || qualityOf(b) - qualityOf(a) || (CARDS[a.id].name < CARDS[b.id].name ? -1 : 1));

    function hush() { clearInterval(talk); talk = 0; shown = null; shownEl = null; if (!busy) stopHeat(); world().setPanel(null); }
    /** A panel that stays while the hero stands by `place`. */
    function panel(el, place) {
        world().setPanel(el, hush);
        shown = place;
        shownEl = el;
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

    // ------------------------------------------------------------ the work layout (js/ui/work.js's classes), in a panel
    // what goes in, the thing up close (assets/smithy/work: tools/art/smithwork.py), what comes out; under it the
    // price and the button on an iron plate; under that the equipment as small cards to pick.
    /** The panel of thing `at`: its name on a plank (the smith's face at the anvil), then its rows. */
    function room(at, label, ...rows) {
        panel(h('div', { class: 'tailor smith work smith-work', data: { at }, role: 'dialog', 'aria-label': label },
            h('div', { class: 'smith-bar' }, at === 'anvil' ? face() : null, h('b', { class: 'smith-title' }, SMITHY.places[at].name)),
            ...rows.filter(Boolean)), at);
    }
    const arrow = () => h('i', { class: 'work-arrow', 'aria-hidden': 'true' });
    /** The thing up close: its picture, its moment (`hot`: the strike, the wheel turning, the bellows roaring). */
    const picOf = (at, hot = false) => h('i', { class: `work-pic smith-pic smith-pic--${at}${hot ? ' is-hot' : ''}`, 'aria-hidden': 'true' });
    function row(ins, pic, outs, outCls = '') {
        const inEl = h('div', { class: 'work-in' }, ...ins.filter(Boolean));
        inEl.style.setProperty('--n', inEl.childElementCount || 1);
        const outEl = h('div', { class: `work-out ${outCls}`.trim() }, ...outs.filter(Boolean));
        outEl.style.setProperty('--n', Math.min(2, outEl.childElementCount || 1));
        return h('div', { class: 'work-row' }, inEl, arrow(), pic, arrow(), outEl);
    }
    const none = (at, words) => h('div', { class: 'work-row work-row--none' }, picOf(at), h('p', { class: 'smith-none' }, words));
    const plate = (...kids) => h('div', { class: 'work-go' }, ...kids.filter(Boolean));
    const coins = (have, need) => h('span', { class: `smith-pay smith-coins${have < need ? ' is-short' : ''}`, title: 'Coins' }, icon('coin', ''), h('b', null, num(need)));
    /** The equipment as small cards on a rack, the ones shown lifted (`on`: a uid, or a Set of them: tapped on and off). */
    function picks(list, on, onPick) {
        const many = on instanceof Set, isOn = (uid) => (many ? on.has(uid) : uid === on);
        const el = h('div', { class: 'work-picks smith-grid' }, list.map((c) => {
            const uid = uidOf(c);
            return h('button', { class: `work-pick is-ok${isOn(uid) ? ' is-on' : ''}`, type: 'button', 'aria-pressed': String(isOn(uid)), disabled: busy,
                data: { uid }, onclick: () => { if ((many || uid !== on) && !busy) onPick(uid); } }, cardEl(c));
        }));
        overNext(el);                                               // (a padlock not under the next card's frame)
        // (rows that scroll up and down, as the panel does: one row sliding sideways till 0.49.0 took the mouse's wheel
        // from the panel, the owner, 2027-01-01: "the grindstone inventory part has horizontal scroll so it does not allow
        // vertical scroll")
        if (!many) {
            requestAnimationFrame(() => {                            // (the picked one in sight; the panel itself stays put)
                const on_ = el.querySelector('.is-on');
                if (on_) el.scrollTop = on_.offsetTop - el.offsetTop - (el.clientHeight - on_.offsetHeight) / 2;
            });
        }
        return el;
    }
    /** The card picked at `at` among `list` (the one kept, else the first). */
    function pickOf(at, list, uid) {
        const s = save();
        const card = (uid && s.cards[uid] && list.find((c) => uidOf(c) === uid)) || list[0] || null;
        picked[at] = card ? uidOf(card) : null;
        return card;
    }
    /** The Forge Charm as one more card among what goes in, tapped to use it (`on`), its count and what it does under it. */
    const charmCard = (s, on, note, tag, onTap, { short = false, title = '' } = {}) => h('button', {
        type: 'button', class: `work-need smith-charm${on ? ' is-on is-ok' : ''}${short ? ' is-short' : ''}`, 'aria-pressed': String(on),
        disabled: short || busy, title, onClick: () => { if (!busy) onTap(); } }, workThing(s, T.upgrade.charm, note), h('i', null, tag));

    // ------------------------------------------------------------ the smith: upgrades
    function upgrade(uid = picked.anvil, result = null) {
        const s = save(), all = gear();
        const card = pickOf('anvil', all, uid);
        if (!card) { room('anvil', 'The smith', none('anvil', 'You have no equipment yet.')); return; }
        uid = uidOf(card);
        const cost = upgradeCost(card);
        const mat = cost ? upgradeMaterial(s, cost.element, cost.material) : null;
        const charms = heldOf(s, T.upgrade.charm);
        if (!charms) charm = false;
        const chance = cost ? Math.round(Math.min(100, upgradeChance(cost.to, charm, 'anvil', CARDS[card.id].rarity) + luckPts(s, 'upgrade'))) : 0;      // (a Luck level's on top)
        const can = cost && s.coins >= cost.coins && mat && !busy;
        // out: the card at +n (after a strike: as it came out, the burst over it)
        const win = result?.ok;
        const outCard = win || !cost ? card : { ...card, u: cost.to };
        const out = h('div', { class: `work-need is-ok smith-card${result ? (win ? ' is-win' : ' is-fail') : ''}` }, cardEl(outCard),
            result ? h('b', { class: `smith-burst${result.two ? ' is-two' : ''}` }, win ? (result.two ? `+${result.to}! Two at once!` : `+${result.to}!`) : 'Not this time') : null);
        room('anvil', 'The smith',
            row([workSlot(true, cardEl(card)),
                cost ? (mat ? workSlot(heldOf(s, mat.id) >= 1, workThing(s, mat.id, `${num(heldOf(s, mat.id))}/1`))
                    : cost.material ? workSlot(false, workThing(s, cost.material, '0/1'))          // (an event's card: its event's own material)
                    : workSlot(false, h('span', { class: 'smith-want' }, cost.element === 'any' ? 'a material' : `a ${T.elementNames[cost.element].toLowerCase()} material`))) : null,
                cost && charms ? charmCard(s, charm, `${num(charms)}${charm ? '/1' : ''}`, `+${T.upgrade.charmPct}%`, () => { charm = !charm; upgrade(uid); },
                    { title: `${CARDS[T.upgrade.charm].name}: +${T.upgrade.charmPct}% (tap to use one)` }) : null],
            picOf('anvil', busy), [out], result && !win ? 'is-missed' : result ? 'is-new' : ''),
            plate(cost ? coins(s.coins, cost.coins) : null,
                cost ? h('b', { class: 'smith-chance' }, `${chance}% it takes`) : h('b', { class: 'smith-chance' }, `At its highest: +${T.upgrade.max}`),
                cost ? button('Strike!', () => strike(uid), { cls: 'btn--go btn--big', disabled: !can }) : null),
            picks(all, uid, (id) => upgrade(id)));
    }
    async function strike(uid) {
        if (busy) return;
        busy = true;
        upgrade(uid);
        const [out] = await Promise.all([ui.ask({ type: 'upgrade', uid, at: 'anvil', ...(charm ? { charm: true } : {}) }), swing(1)]);
        busy = false;
        if (here && shown === 'anvil') upgrade(uid, out);
        onChange();
    }

    // ------------------------------------------------------------ the grindstone
    function grind(uid = picked.grind, result = null) {
        const s = save(), all = gear();
        const plain = all.find((c) => !isPerfect(c));                // (first shown: one that may be ground)
        // (the card kept from before only while it is still held: one smelted at the furnace since falls back to `plain`)
        const card = pickOf('grind', all, uid && s.cards[uid] ? uid : (plain ? uidOf(plain) : null));
        if (!card) { room('grind', 'Grindstone', none('grind', 'You have no equipment yet.')); return; }
        uid = uidOf(card);
        const price = rerollPrice(card), st = payState(s, price);
        // Forge Charms: one for each stat, so that none falls below what it is (tapped to use them)
        const charmsHeld = heldOf(s, T.upgrade.charm), charmsNeed = statKeys(card.id).length;
        if (charmsHeld < charmsNeed) guard = false;
        // (a perfect card, every stat at 100, is not ground again: it could only come out worse)
        const perfect = isPerfect(card);
        const ok = !perfect && st.ok && (!guard || charmsHeld >= charmsNeed);
        const stats = statKeys(card.id).map((key) => {
            const was = result?.from?.[key], q = card.q[key];
            const d = was === undefined ? 0 : q - was;
            return h('li', { class: d > 0 ? 'is-up' : d < 0 ? 'is-down' : '' }, h('span', null, STAT[key] || CARDS[card.id].short || key),
                was !== undefined ? h('span', { class: 'smith-was' }, `was ${was}%`) : null, h('b', null, `${q}%`));
        });
        room('grind', 'Grindstone',
            row([workSlot(true, cardEl(card)),
                ...st.needs.map((n) => workSlot(n.have >= n.need, workThing(s, n.id, `${num(n.have)}/${num(n.need)}`))),
                charmsHeld ? charmCard(s, guard, guard ? `${num(charmsHeld)}/${charmsNeed}` : num(charmsHeld), `${charmsNeed} keep`, () => { guard = !guard; grind(uid, result); },
                    { short: charmsHeld < charmsNeed, title: `${CARDS[T.upgrade.charm].name}: ${charmsNeed} used, and no stat falls (tap to use them)` }) : null],
            picOf('grind', busy),
            [h('div', { class: 'work-need is-ok smith-ground' }, h('div', { class: 'smith-card' }, cardEl(card)),
                h('ul', { class: 'smith-stats', title: 'Stat quality (0–100%)' }, stats))], result ? 'is-new' : ''),
            plate(perfect ? h('b', { class: 'smith-chance' }, 'A perfect card') : price.coins ? coins(s.coins, price.coins) : null,
                guard && !perfect ? h('b', { class: 'smith-guard' }, 'No stat will fall.') : null,
                button('Grind', () => regrind(uid), { cls: 'btn--go btn--big', disabled: !ok || busy })),
            picks(all, uid, (id) => grind(id)));
    }
    async function regrind(uid) {
        if (busy) return;
        busy = true;
        grind(uid);                                                 // (the wheel turning in the panel)
        world().setSprite('grind', 'grind', 50);                    // (the wheel spins fast while it grinds)
        const [out] = await Promise.all([ui.ask({ type: 'smithReroll', uid, ...(guard ? { charm: true } : {}) }), wait(900)]);
        world().setSprite('grind', 'grind', SMITHY.places.grind.ms);
        busy = false;
        if (here && shown === 'grind') grind(uid, out);
        onChange();
    }

    // ------------------------------------------------------------ the furnace: smelting, and its heat game
    let heat = null;                             // the game going (js/ui/smeltgames.js startGame)
    let heatPic = null;                          // the forge's picture in the panel while it plays (roars when blown)
    const pic = (id, cls = 'smith-ore') => pix(`assets/art/${id}.png`, CARDS[id].name, cls);
    /** What may come out of `cards`: the number of materials, then a line a tier: its chance (each piece's, on average)
     *  and its materials. */
    const odds = (cards) => {
        const S = T.smithy.smelt, n = cards.length;
        const tiers = Object.entries(S.pool).map(([tier, ids]) => ({ tier, ids, pct: 0 }));          // (every tier: a rarity's odds may leave some out)
        for (const c of cards) for (const o of smeltOdds(CARDS[c.id].rarity)) tiers.find((t) => t.tier === o.tier).pct += o.pct / n;
        return h('div', { class: 'smelt-may' },
            h('b', { class: 'work-count' }, `x${num(S.base * n)}–${num((S.base + S.rounds) * n)}`),
            h('ul', { class: 'smelt-odds' }, tiers.filter((o) => o.pct > 0).map((o) => h('li', { data: { tier: o.tier }, title: TIER[o.tier] },
                h('b', null, `${Math.round(o.pct)}%`), h('span', { class: 'smelt-ids' }, o.ids.map((id) => pic(id)))))));
    };
    /** Not locked, in no team, not on an expedition: what may go in (the plainest first). */
    const smeltable = () => {
        const busyNow = busyUids(save());
        return gear().filter((c) => !c.lock && !busyNow.has(uidOf(c))).reverse();
    };
    /** The chosen pieces still held and free, as cards (in the rack's order). */
    const chosenCards = () => smeltable().filter((c) => chosen.has(uidOf(c)));
    /** What goes in: the one piece, or the first few as a pile and how many (none yet: an empty place saying what). */
    function smeltIn(cards) {
        if (!cards.length) return workSlot(false, h('span', { class: 'smith-want smith-want--pick' }, 'Equipment to smelt'));
        if (cards.length === 1) return workSlot(true, cardEl(cards[0]));
        return h('div', { class: 'work-need is-ok smith-pile', style: { '--k': Math.min(3, cards.length) } }, cards.slice(0, 3).map((c) => cardEl(c)),
            h('b', { class: 'work-count' }, `x${num(cards.length)}`));
    }
    const furnaceRow = (cards) => row([smeltIn(cards)], picOf('furnace'), [cards.length ? odds(cards) : null]);
    const furnacePlate = (cards) => plate(cards.length > 1 ? h('b', { class: 'smith-count' }, `${num(cards.length)}/${num(T.smithy.smelt.most)}`) : null,
        button('Fire it up', () => startHeat(), { cls: 'btn--go btn--big', disabled: !cards.length || busy }));
    function furnace(result = null) {
        stopHeat();
        const s = save(), all = smeltable();
        for (const uid of [...chosen]) if (!all.some((c) => uidOf(c) === uid)) chosen.delete(uid);
        if (result) {
            const counts = {};
            for (const id of result.got) counts[id] = (counts[id] || 0) + 1;
            const gone = (result.all || [result]).map((x) => x.item);
            const kinds = Object.keys(counts).length;
            const got = row([gone.length > 1
                    ? h('div', { class: 'work-need smelt-gone smith-pile', style: { '--k': Math.min(3, gone.length) } }, gone.slice(0, 3).map((id) => designEl(CARDS[id], { named: true })),
                        h('b', { class: 'work-count' }, `x${num(gone.length)}`))
                    : h('div', { class: 'work-need smelt-gone' }, designEl(CARDS[result.item], { named: true }))], picOf('furnace'),
                    Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([id, n]) => workSlot(true, workThing(s, id, `x${num(n)}`))), `is-new smelt-got${kinds > 4 ? ' is-many' : ''}`);
            // (what came out side by side, two a line; many kinds, from many pieces: smaller, three a line)
            got.querySelector('.work-out').style.setProperty('--n', Math.min(kinds > 4 ? 3 : 2, kinds));
            room('furnace', 'Furnace', got,
                plate(h('span', { class: 'smelt-work', title: `${result.hits} of ${T.smithy.smelt.rounds}` }, 'Your work',
                    h('span', { class: 'heat-pips' }, Array.from({ length: T.smithy.smelt.rounds }, (_, i) => h('i', { class: i < result.hits ? 'is-on' : 'is-off' })))),
                button('Smelt another', () => furnace(), { cls: 'btn--go btn--big' })),
                all.length ? quick(all) : null,
                all.length ? picks(all, chosen, tap) : null);
            return;
        }
        if (!all.length) { room('furnace', 'Furnace', none('furnace', 'You have no equipment free to smelt.')); return; }
        const cards = chosenCards();
        room('furnace', 'Furnace', furnaceRow(cards), furnacePlate(cards), quick(all), picks(all, chosen, tap));
    }
    /** A piece tapped on the rack: in, or out again. */
    function tap(uid) {
        if (chosen.has(uid)) chosen.delete(uid); else if (chosen.size < T.smithy.smelt.most) chosen.add(uid);
        choiceChanged();
    }
    /** The quick picks: every free piece of a rarity, or none. */
    function quick(all) {
        const rarities = [...new Set(all.map((c) => CARDS[c.id].rarity))].sort((a, b) => RARITY[a].valuePct - RARITY[b].valuePct);
        const pickAll = (r) => { for (const c of all) if (CARDS[c.id].rarity === r && chosen.size < T.smithy.smelt.most) chosen.add(uidOf(c)); choiceChanged(); };
        return h('div', { class: 'smith-quick' },
            rarities.map((r) => h('button', { type: 'button', class: 'chip', style: { '--c': RARITY[r].colors.tag }, disabled: busy, onClick: () => pickAll(r) }, `All ${RARITY[r].name}`)),
            h('button', { type: 'button', class: 'chip smith-clear', disabled: busy || !chosen.size, onClick: () => { chosen.clear(); choiceChanged(); } }, 'None'));
    }
    /** The furnace's choice changed (a piece tapped, All, None): the panel brought up to it where it is, its rack kept as
     *  it is (where it was slid to, and no card drawn again). After a smelt's result: drawn whole, as a choice anew. */
    function choiceChanged() {
        const el = shown === 'furnace' && shownEl?.isConnected ? shownEl : null;
        const top = el?.querySelector(':scope > .work-row'), go = el?.querySelector(':scope > .work-go');
        const cards = chosenCards();
        if (!top || !go || top.querySelector('.smelt-gone') || cards.length !== chosen.size) { furnace(); return; }
        top.replaceWith(furnaceRow(cards));
        go.replaceWith(furnacePlate(cards));
        const clear = el.querySelector('.smith-clear');
        if (clear) clear.disabled = busy || !chosen.size;
        for (const b of el.querySelectorAll('.work-picks .work-pick')) {
            const on = chosen.has(b.dataset.uid);
            b.classList.toggle('is-on', on);
            b.setAttribute('aria-pressed', String(on));
        }
    }
    function blow(ms = BLOW_MS) {
        world().setSprite('furnace', 'furnace-blow', SMITHY.places.furnace.ms / 2);
        heatPic?.classList.add('is-hot');
        clearTimeout(blow.t);
        blow.t = setTimeout(() => { world().setSprite('furnace', 'furnace', SMITHY.places.furnace.ms); heatPic?.classList.remove('is-hot'); }, ms);
    }
    async function startHeat() {
        if (busy || heat) return;
        const cards = chosenCards();
        if (!cards.length || cards.length !== chosen.size) { furnace(); return; }      // (one locked or gone since its panel opened)
        if (cards.length > 1) {
            const yes = await ui.confirm(`Smelt ${cards.length} pieces of equipment?`, 'Smelt them');
            if (!yes || busy || heat || !here || shown !== 'furnace') return;
            if (chosenCards().length !== cards.length) { furnace(); return; }
        }
        stopHeat();
        const uids = cards.map(uidOf), S = T.smithy.smelt;
        const game = startGame(pickGame(), {
            hard: Math.max(...cards.map((c) => S.hard[CARDS[c.id].rarity] ?? S.hard.event)),      // (the hardest piece's)
            blow: (big) => blow(big ? BLOW_MS * 2 : BLOW_MS),
            done: (hits) => { if (heat === game) smelt(uids, hits); },
        });
        heat = game;
        heatPic = picOf('furnace');
        // (the game plays under the forge, in the place of the button and the rack)
        room('furnace', game.name,
            row([smeltIn(cards)], heatPic, [odds(cards)]),
            h('div', { class: 'smith-heat heat' }, h('b', { class: 'smith-game' }, game.name), h('p', { class: 'smith-step' }, game.how), game.el));
    }
    function stopHeat() {
        heatPic = null;
        if (!heat) return;
        heat.stop();
        heat = null;
    }
    async function smelt(uids, hits) {
        busy = true;
        const [out] = await Promise.all([ui.ask({ type: 'smithSmelt', ...(uids.length > 1 ? { uids } : { uid: uids[0] }), hits }), wait(700)]);
        if (out) chosen.clear();
        busy = false;
        heat = null;
        onChange();
        if (here && shown === 'furnace') furnace(out || null);
    }

    return {
        /** Walked up to a place of the blacksmith. @returns whether it was one of its own (not the door) */
        visit(place) {
            hush();
            if (place === 'furnace') { furnace(); return true; }
            if (place === 'anvil') { upgrade(); return true; }
            if (place === 'grind') { grind(); return true; }
            return false;
        },
        /** Came into the blacksmith, or left it. */
        setHere(yes) {
            if (yes === here) return;
            if (!yes) { clearInterval(talk); talk = 0; shown = null; shownEl = null; if (!busy) stopHeat(); picked.anvil = picked.grind = null; chosen.clear(); }   // (the furnace game stops with the hero gone)
            here = yes;
            charm = false;
            guard = false;
            onChange();
        },
    };
}
